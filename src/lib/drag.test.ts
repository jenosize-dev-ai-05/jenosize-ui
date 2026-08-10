import { act, cleanup, render } from "@testing-library/react";
import * as React from "react";
import { describe, it, expect, vi, afterEach, beforeEach, type Mock } from "vitest";

import { snapToStep, useAutoScroll, useDrag, type DragConfig, type Point } from "./drag";

/* -------------------------------------------------------------------------- */
/*  Tier 1 — pure, no DOM                                                     */
/* -------------------------------------------------------------------------- */

describe("snapToStep", () => {
  it("rounds to NEAREST, not floor — a flooring snap reads as a dead drag", () => {
    expect(snapToStep(14, 30)).toBe(0);
    expect(snapToStep(16, 30)).toBe(30);
    // The exact midpoint goes up (Math.round's rule), asserted so a change is deliberate.
    expect(snapToStep(15, 30)).toBe(30);
  });

  it("is the identity on an exact boundary", () => {
    expect(snapToStep(30, 30)).toBe(30);
    expect(snapToStep(0, 30)).toBe(0);
    expect(snapToStep(90, 30)).toBe(90);
  });

  it("handles negatives — dragging up past the origin", () => {
    expect(snapToStep(-14, 30)).toBe(-0);
    expect(snapToStep(-16, 30)).toBe(-30);
    expect(snapToStep(-30, 30)).toBe(-30);
    expect(snapToStep(-45, 30)).toBe(-30); // Math.round(-1.5) === -1
  });

  it("does not divide by zero — a NaN here silently unmounts a ghost", () => {
    expect(snapToStep(17, 0)).toBe(17);
    expect(snapToStep(17, -30)).toBe(17);
    expect(snapToStep(17, NaN)).toBe(17);
    expect(snapToStep(17, Infinity)).toBe(17);
  });

  it("works in PIXELS as well as minutes — the unit is the caller's", () => {
    expect(snapToStep(23, 8)).toBe(24);
    expect(snapToStep(2.4, 0.5)).toBe(2.5);
  });
});

/* -------------------------------------------------------------------------- */
/*  Tier 2 — jsdom event sequences                                            */
/*                                                                             */
/*  `useDrag` never calls getBoundingClientRect() (which returns all zeros in   */
/*  jsdom) — rect reads belong to the caller's closures. That is what makes     */
/*  this tier possible at all.                                                 */
/* -------------------------------------------------------------------------- */

/** The draft this suite drags around: just the latest point, plus a start marker. */
interface Draft {
  from: Point;
  at: Point;
}

/** The four callbacks as spies, typed to `DragConfig<Draft>`'s signatures so a `{...spies}` spread
 *  still satisfies it — `ReturnType<typeof vi.fn>` widens to a constructable and does not. */
interface Spies {
  onStart: Mock<(pt: Point, ev: MouseEvent | TouchEvent) => Draft | null>;
  onMove: Mock<(draft: Draft, pt: Point) => Draft>;
  onEnd: Mock<(draft: Draft) => void>;
  onCancel: Mock<() => void>;
}

function makeSpies(startReturns: "draft" | "null" = "draft"): Spies {
  return {
    onStart: vi.fn((pt: Point) => (startReturns === "null" ? null : { from: pt, at: pt })),
    onMove: vi.fn((draft: Draft, pt: Point) => ({ ...draft, at: pt })),
    onEnd: vi.fn(),
    onCancel: vi.fn(),
  };
}

/** Mounts a single draggable `<div data-testid="target">` wired to `useDrag`, and reports the
 *  live `draft` through a mutable box so a test can read it without a re-render dance. */
function mount(spies: Spies, cfg?: Partial<DragConfig<Draft>>) {
  const seen: { draft: Draft | null } = { draft: null };

  function Harness() {
    const { handlers, draft } = useDrag<Draft>({ ...spies, ...cfg });
    seen.draft = draft;
    return React.createElement("div", { "data-testid": "target", ...handlers });
  }

  const view = render(React.createElement(Harness));
  // Scoped to THIS render's container, not `document.body`: a test that mounts two harnesses
  // (touchend vs touchcancel) would otherwise hit RTL's "found multiple elements".
  const target = view.container.querySelector<HTMLElement>('[data-testid="target"]')!;
  return { view, target, seen };
}

/** Document-listener count, read through a spy on `document.addEventListener`. Counting the REAL
 *  listeners is the only way to catch a leak: jsdom exposes no registry. */
function trackDocumentListeners() {
  const live = new Map<string, number>();
  const add = document.addEventListener.bind(document);
  const remove = document.removeEventListener.bind(document);
  const addSpy = vi.spyOn(document, "addEventListener").mockImplementation(((type: string, ...rest: unknown[]) => {
    live.set(type, (live.get(type) ?? 0) + 1);
    return add(type, ...(rest as [EventListenerOrEventListenerObject]));
  }) as typeof document.addEventListener);
  const removeSpy = vi.spyOn(document, "removeEventListener").mockImplementation(((type: string, ...rest: unknown[]) => {
    live.set(type, (live.get(type) ?? 0) - 1);
    return remove(type, ...(rest as [EventListenerOrEventListenerObject]));
  }) as typeof document.removeEventListener);
  return {
    /** Net count of still-installed listeners for the drag's three document event types. */
    net: () => (live.get("mousemove") ?? 0) + (live.get("mouseup") ?? 0) + (live.get("keydown") ?? 0),
    restore: () => {
      addSpy.mockRestore();
      removeSpy.mockRestore();
    },
  };
}

const mouse = (type: string, x: number, y: number, init?: MouseEventInit) =>
  new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, ...init });

/** jsdom's `TouchEvent` constructor exists but `Touch` does not accept a bare object, so build the
 *  touch lists by hand. `identifier` is what `useDrag` uses to ignore a second finger. */
function touchEvent(type: string, touches: Array<{ id: number; x: number; y: number }>, cancelable = true): TouchEvent {
  const list = touches.map((t) => ({ identifier: t.id, clientX: t.x, clientY: t.y, target: document.body }) as unknown as Touch);
  const asList = Object.assign(list, {
    item: (i: number) => list[i] ?? null,
  }) as unknown as TouchList;
  const ev = new Event(type, { bubbles: true, cancelable }) as unknown as TouchEvent & {
    touches: TouchList;
    changedTouches: TouchList;
  };
  // `touchend`/`touchcancel` report the finger that LEFT in changedTouches and an empty `touches`.
  const ended = type === "touchend" || type === "touchcancel";
  Object.defineProperties(ev, {
    touches: { value: ended ? (Object.assign([], { item: () => null }) as unknown as TouchList) : asList },
    changedTouches: { value: asList },
  });
  return ev as TouchEvent;
}

/** React's synthetic `onTouchStart` reads `touches` off the native event, so a plain
 *  `dispatchEvent` of the hand-built event above drives the component correctly. */
function fire(el: HTMLElement | Document, ev: Event) {
  act(() => {
    el.dispatchEvent(ev);
  });
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useDrag — mouse", () => {
  it("mousedown alone does not start a drag", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, mouse("mousedown", 100, 100));
    expect(spies.onStart).not.toHaveBeenCalled();
    expect(spies.onMove).not.toHaveBeenCalled();
  });

  it("a 3px move never starts a drag; a 5px move does — both directions asserted", () => {
    const under = makeSpies();
    const a = mount(under);
    fire(a.target, mouse("mousedown", 100, 100));
    fire(document, mouse("mousemove", 102, 102)); // ~2.8px
    expect(under.onStart).not.toHaveBeenCalled();
    fire(document, mouse("mouseup", 102, 102));

    const over = makeSpies();
    const b = mount(over);
    fire(b.target, mouse("mousedown", 100, 100));
    fire(document, mouse("mousemove", 105, 100)); // 5px
    expect(over.onStart).toHaveBeenCalledTimes(1);
    // The ORIGIN, not the activation point: a caller measures its delta from here, so anchoring at
    // the activation would leave the dragged thing lagging the cursor by the threshold for the whole
    // gesture. It also makes mouse agree with touch, where a long-press activates at its origin.
    expect(over.onStart.mock.calls[0]?.[0]).toEqual({ x: 100, y: 100 });
    // …and the 5px already travelled is applied immediately, so nothing starts out behind.
    expect(over.onMove).toHaveBeenCalledTimes(1);
    expect(over.onMove.mock.calls[0]?.[1]).toEqual({ x: 105, y: 100 });
  });

  it("the threshold is configurable", () => {
    const spies = makeSpies();
    const { target } = mount(spies, { threshold: 20 });
    fire(target, mouse("mousedown", 0, 0));
    fire(document, mouse("mousemove", 10, 0));
    expect(spies.onStart).not.toHaveBeenCalled();
    fire(document, mouse("mousemove", 25, 0));
    expect(spies.onStart).toHaveBeenCalledTimes(1);
  });

  it("onMove receives monotonically updated points across a multi-step drag", () => {
    const spies = makeSpies();
    const { target, seen } = mount(spies);
    fire(target, mouse("mousedown", 100, 100));
    fire(document, mouse("mousemove", 110, 100)); // crosses the threshold → onStart
    fire(document, mouse("mousemove", 110, 130));
    fire(document, mouse("mousemove", 110, 160));
    fire(document, mouse("mousemove", 110, 190));

    expect(spies.onStart).toHaveBeenCalledTimes(1);
    const ys = spies.onMove.mock.calls.map((c) => (c[1] as Point).y);
    // The first entry is the activation frame's own travel, applied straight away.
    expect(ys).toEqual([100, 130, 160, 190]);
    // `from` is the mousedown ORIGIN; the draft the caller renders its ghost from tracks the last point.
    expect(seen.draft).toEqual({ from: { x: 100, y: 100 }, at: { x: 110, y: 190 } });
  });

  it("mouseup calls onEnd EXACTLY once, with the final draft", () => {
    const spies = makeSpies();
    const { target, seen } = mount(spies);
    fire(target, mouse("mousedown", 0, 0));
    fire(document, mouse("mousemove", 0, 40));
    fire(document, mouse("mousemove", 0, 80));
    fire(document, mouse("mouseup", 0, 80));

    expect(spies.onEnd).toHaveBeenCalledTimes(1);
    expect(spies.onEnd.mock.calls[0]?.[0]).toEqual({ from: { x: 0, y: 0 }, at: { x: 0, y: 80 } });
    expect(spies.onCancel).not.toHaveBeenCalled();
    // Draft cleared, so the ghost unmounts.
    expect(seen.draft).toBeNull();
  });

  it("a click (down + up, no move) fires neither onEnd nor onCancel", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, mouse("mousedown", 50, 50));
    fire(document, mouse("mouseup", 50, 50));
    expect(spies.onStart).not.toHaveBeenCalled();
    expect(spies.onEnd).not.toHaveBeenCalled();
    expect(spies.onCancel).not.toHaveBeenCalled();
  });

  it("a secondary mouse button never starts a gesture", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, mouse("mousedown", 0, 0, { button: 2 }));
    fire(document, mouse("mousemove", 0, 50));
    expect(spies.onStart).not.toHaveBeenCalled();
  });

  it("onStart returning null aborts: no onMove, no onEnd, listeners removed", () => {
    const tracker = trackDocumentListeners();
    try {
      const spies = makeSpies("null");
      const { target } = mount(spies);
      fire(target, mouse("mousedown", 0, 0));
      fire(document, mouse("mousemove", 0, 50));
      expect(spies.onStart).toHaveBeenCalled();
      expect(spies.onMove).not.toHaveBeenCalled();

      fire(document, mouse("mouseup", 0, 50));
      expect(spies.onEnd).not.toHaveBeenCalled();
      expect(spies.onCancel).not.toHaveBeenCalled();
      expect(tracker.net()).toBe(0);
    } finally {
      // `vi.spyOn` hands back the EXISTING spy, so a throw before restore leaks this test's
      // instrumentation into the next one and ONE failure reads as three.
      tracker.restore();
    }
  });

  it("Escape mid-drag calls onCancel and NOT onEnd", () => {
    const spies = makeSpies();
    const { target, seen } = mount(spies);
    fire(target, mouse("mousedown", 0, 0));
    fire(document, mouse("mousemove", 0, 50));
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(spies.onCancel).toHaveBeenCalledTimes(1);
    expect(spies.onEnd).not.toHaveBeenCalled();
    expect(seen.draft).toBeNull();

    // And the drag is genuinely over — a later mouseup cannot resurrect a commit.
    fire(document, mouse("mouseup", 0, 50));
    expect(spies.onEnd).not.toHaveBeenCalled();
  });

  it("Escape BEFORE the threshold cancels the gesture without an onCancel (nothing had started)", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, mouse("mousedown", 0, 0));
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(spies.onCancel).not.toHaveBeenCalled();
    fire(document, mouse("mousemove", 0, 90));
    expect(spies.onStart).not.toHaveBeenCalled();
  });
});

describe("useDrag — listener lifetime", () => {
  it("removes document listeners after mouseup", () => {
    const tracker = trackDocumentListeners();
    try {
      const spies = makeSpies();
      const { target } = mount(spies);
      fire(target, mouse("mousedown", 0, 0));
      expect(tracker.net()).toBe(3); // mousemove + mouseup + keydown
      fire(document, mouse("mousemove", 0, 50));
      fire(document, mouse("mouseup", 0, 50));
      expect(tracker.net()).toBe(0);
    } finally {
      tracker.restore();
    }
  });

  it("removes document listeners after Escape", () => {
    const tracker = trackDocumentListeners();
    try {
      const spies = makeSpies();
      const { target } = mount(spies);
      fire(target, mouse("mousedown", 0, 0));
      fire(document, mouse("mousemove", 0, 50));
      act(() => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      });
      expect(tracker.net()).toBe(0);
    } finally {
      tracker.restore();
    }
  });

  it("removes document listeners on unmount MID-drag, and fires no callback", () => {
    const tracker = trackDocumentListeners();
    try {
      const spies = makeSpies();
      const { view, target } = mount(spies);
      fire(target, mouse("mousedown", 0, 0));
      fire(document, mouse("mousemove", 0, 50));
      expect(tracker.net()).toBe(3);

      act(() => view.unmount());
      expect(tracker.net()).toBe(0);
      // Unmount is teardown, not cancel: there is no component left to hear it, and a caller's
      // restore would run against an unmounted tree.
      expect(spies.onCancel).not.toHaveBeenCalled();
      expect(spies.onEnd).not.toHaveBeenCalled();

      // The dead closure must not still be driving anything. Asserted as "does not GROW" rather than
      // "never called": activation applies the frame's own travel, so one call is expected by then.
      const before = spies.onMove.mock.calls.length;
      fire(document, mouse("mousemove", 0, 200));
      expect(spies.onMove).toHaveBeenCalledTimes(before);
    } finally {
      tracker.restore();
    }
  });

  it("a second mousedown while a gesture is in flight does not install a second listener set", () => {
    const tracker = trackDocumentListeners();
    try {
      const spies = makeSpies();
      const { target } = mount(spies);
      fire(target, mouse("mousedown", 0, 0));
      fire(target, mouse("mousedown", 5, 5));
      expect(tracker.net()).toBe(3);
      fire(document, mouse("mouseup", 5, 5));
      expect(tracker.net()).toBe(0);
    } finally {
      tracker.restore();
    }
  });
});

describe("useDrag — touch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("touchstart + a 250ms hold starts a drag, at the origin", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, touchEvent("touchstart", [{ id: 1, x: 100, y: 200 }]));
    expect(spies.onStart).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(spies.onStart).toHaveBeenCalledTimes(1);
    // Activation is IN PLACE — no movement is required, so the draft starts at the touch origin.
    expect(spies.onStart.mock.calls[0]?.[0]).toEqual({ x: 100, y: 200 });
  });

  it("touchstart + a move WITHIN the hold aborts it — the swipe-scrolls case", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, touchEvent("touchstart", [{ id: 1, x: 100, y: 200 }]));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fire(target, touchEvent("touchmove", [{ id: 1, x: 100, y: 240 }]));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(spies.onStart).not.toHaveBeenCalled();
    expect(spies.onMove).not.toHaveBeenCalled();
  });

  it("touchmove does NOT preventDefault before the drag is confirmed, and DOES after", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, touchEvent("touchstart", [{ id: 1, x: 0, y: 0 }]));

    // Before: the scroller must get this gesture, so the default is left alone. (Sub-threshold, so
    // it does not abort either — this is the "finger resting, tiny jitter" frame.)
    const early = touchEvent("touchmove", [{ id: 1, x: 1, y: 1 }]);
    fire(target, early);
    expect(early.defaultPrevented).toBe(false);

    act(() => {
      vi.advanceTimersByTime(250);
    });

    // After: the drag owns the gesture, so scrolling is suppressed.
    const late = touchEvent("touchmove", [{ id: 1, x: 0, y: 60 }]);
    fire(target, late);
    expect(late.defaultPrevented).toBe(true);
    expect(spies.onMove).toHaveBeenCalledTimes(1);
  });

  it("touchend calls onEnd once; touchcancel calls onCancel", () => {
    const ending = makeSpies();
    const a = mount(ending);
    fire(a.target, touchEvent("touchstart", [{ id: 1, x: 0, y: 0 }]));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    fire(a.target, touchEvent("touchmove", [{ id: 1, x: 0, y: 90 }]));
    fire(a.target, touchEvent("touchend", [{ id: 1, x: 0, y: 90 }]));
    expect(ending.onEnd).toHaveBeenCalledTimes(1);
    // The released finger is in `changedTouches`, not `touches` — reading only the latter reported
    // (0, 0) on release and snapped the committed value to the grid origin.
    expect(ending.onEnd.mock.calls[0]?.[0]).toEqual({ from: { x: 0, y: 0 }, at: { x: 0, y: 90 } });
    expect(ending.onCancel).not.toHaveBeenCalled();

    const cancelling = makeSpies();
    const b = mount(cancelling);
    fire(b.target, touchEvent("touchstart", [{ id: 1, x: 0, y: 0 }]));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    fire(b.target, touchEvent("touchcancel", [{ id: 1, x: 0, y: 0 }]));
    expect(cancelling.onCancel).toHaveBeenCalledTimes(1);
    expect(cancelling.onEnd).not.toHaveBeenCalled();
  });

  it("two simultaneous touches do not start two drags", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    // A two-finger touchstart is a pinch/scroll, never a drag.
    fire(
      target,
      touchEvent("touchstart", [
        { id: 1, x: 0, y: 0 },
        { id: 2, x: 40, y: 40 },
      ])
    );
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(spies.onStart).not.toHaveBeenCalled();

    // And a SECOND touchstart arriving after one gesture is live does not spawn another.
    fire(target, touchEvent("touchstart", [{ id: 3, x: 0, y: 0 }]));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(spies.onStart).toHaveBeenCalledTimes(1);
    fire(target, touchEvent("touchstart", [{ id: 4, x: 80, y: 80 }]));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(spies.onStart).toHaveBeenCalledTimes(1);
  });

  it("a move belonging to a DIFFERENT finger is ignored", () => {
    const spies = makeSpies();
    const { target } = mount(spies);
    fire(target, touchEvent("touchstart", [{ id: 7, x: 0, y: 0 }]));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    fire(target, touchEvent("touchmove", [{ id: 99, x: 0, y: 500 }]));
    expect(spies.onMove).not.toHaveBeenCalled();
    fire(target, touchEvent("touchmove", [{ id: 7, x: 0, y: 60 }]));
    expect(spies.onMove).toHaveBeenCalledTimes(1);
  });

  it("onStart returning null at the long-press aborts without an onCancel", () => {
    const spies = makeSpies("null");
    const { target } = mount(spies);
    fire(target, touchEvent("touchstart", [{ id: 1, x: 0, y: 0 }]));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(spies.onStart).toHaveBeenCalledTimes(1);
    fire(target, touchEvent("touchend", [{ id: 1, x: 0, y: 0 }]));
    expect(spies.onEnd).not.toHaveBeenCalled();
    expect(spies.onCancel).not.toHaveBeenCalled();
  });
});

/* -------------------------------------------------------------------------- */
/*  useAutoScroll                                                             */
/* -------------------------------------------------------------------------- */

/** A real scrollport: `overflow-y: auto` on the parent, with a stubbed rect (jsdom lays nothing
 *  out, so `getBoundingClientRect` is all zeros without this). */
function mountAutoScroll(opts?: { edge?: number; maxPx?: number; overflowY?: string }) {
  const controls: { current: { arm: () => void; disarm: () => void } | null } = { current: null };
  const boxRef: { current: HTMLElement | null } = { current: null };

  function Harness() {
    const ref = React.useRef<HTMLElement | null>(null);
    controls.current = useAutoScroll(ref, { edge: opts?.edge, maxPx: opts?.maxPx });
    return React.createElement(
      "div",
      { "data-testid": "port", style: { overflowY: opts?.overflowY ?? "auto" } },
      React.createElement("div", {
        "data-testid": "handle",
        ref: (el: HTMLElement | null) => {
          ref.current = el;
        },
      })
    );
  }

  const view = render(React.createElement(Harness));
  const port = view.container.querySelector<HTMLElement>('[data-testid="port"]')!;
  boxRef.current = port;
  port.style.overflowY = opts?.overflowY ?? "auto";
  vi.spyOn(port, "getBoundingClientRect").mockReturnValue({
    top: 100,
    bottom: 500,
    left: 0,
    right: 300,
    width: 300,
    height: 400,
    x: 0,
    y: 100,
    toJSON: () => ({}),
  } as DOMRect);
  return { view, port, controls };
}

describe("useAutoScroll", () => {
  let frames: Array<FrameRequestCallback> = [];

  beforeEach(() => {
    frames = [];
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Run one animation frame. */
  const tick = () => {
    const pending = frames;
    frames = [];
    act(() => {
      for (const cb of pending) cb(0);
    });
  };

  it("scrolls proportionally past the edge, capped at maxPx", () => {
    const { port, controls } = mountAutoScroll({ edge: 50, maxPx: 10 });
    port.scrollTop = 1000;
    act(() => controls.current?.arm());

    // Pointer 25px into the 50px bottom band → half rate.
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 475));
    });
    tick();
    expect(port.scrollTop).toBeCloseTo(1005, 5);

    // Well past the box → capped at maxPx, never accelerating without bound.
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 900));
    });
    tick();
    expect(port.scrollTop).toBeCloseTo(1015, 5);

    // Into the TOP band → the other direction.
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 100));
    });
    tick();
    expect(port.scrollTop).toBeCloseTo(1005, 5);
  });

  it("does nothing while the pointer is inside the safe middle", () => {
    const { port, controls } = mountAutoScroll({ edge: 50, maxPx: 10 });
    port.scrollTop = 400;
    act(() => controls.current?.arm());
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 300));
    });
    tick();
    expect(port.scrollTop).toBe(400);
  });

  it("disarm stops the loop", () => {
    const { port, controls } = mountAutoScroll({ edge: 50, maxPx: 10 });
    port.scrollTop = 400;
    act(() => controls.current?.arm());
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 900));
    });
    act(() => controls.current?.disarm());
    tick();
    expect(port.scrollTop).toBe(400);

    // And the pointer listener is gone too — a later move must not requeue anything.
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 900));
    });
    tick();
    expect(port.scrollTop).toBe(400);
  });

  it("refuses to arm against an overflow:hidden ancestor — it clips but does not scroll", () => {
    const { port, controls } = mountAutoScroll({ edge: 50, maxPx: 10, overflowY: "hidden" });
    port.scrollTop = 400;
    act(() => controls.current?.arm());
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 900));
    });
    tick();
    // Arming here would have silently done nothing every frame; not arming at all is honest.
    expect(port.scrollTop).toBe(400);
  });

  it("arming twice does not start a second loop", () => {
    const { port, controls } = mountAutoScroll({ edge: 50, maxPx: 10 });
    port.scrollTop = 0;
    act(() => controls.current?.arm());
    act(() => controls.current?.arm());
    act(() => {
      document.dispatchEvent(mouse("mousemove", 10, 900));
    });
    tick();
    // One loop → one maxPx step, not two.
    expect(port.scrollTop).toBeCloseTo(10, 5);
  });
});

/* -------------------------------------------------------------------------- */
/*  useAutoScroll — the horizontal axis (added for KanbanBoard)               */
/* -------------------------------------------------------------------------- */

/**
 * A box that scrolls on BOTH axes, with the rect and the scroll extents stubbed — jsdom lays nothing
 * out, so `getBoundingClientRect` is all zeros and `scrollWidth === clientWidth === 0` without this.
 * The width stub matters: `nearestScrollableOn` deliberately skips a box with nothing to scroll.
 */
function mountBiaxial(axis: "y" | "x" | "both" | undefined) {
  const controls: { current: { arm: () => void; disarm: () => void } | null } = { current: null };

  function Harness() {
    const ref = React.useRef<HTMLElement | null>(null);
    controls.current = useAutoScroll(ref, { edge: 50, maxPx: 10, axis });
    return React.createElement(
      "div",
      { "data-testid": "port", style: { overflowY: "auto", overflowX: "auto" } },
      React.createElement("div", {
        "data-testid": "handle",
        ref: (el: HTMLElement | null) => {
          ref.current = el;
        },
      })
    );
  }

  const view = render(React.createElement(Harness));
  const port = view.container.querySelector<HTMLElement>('[data-testid="port"]')!;
  port.style.overflowY = "auto";
  port.style.overflowX = "auto";
  Object.defineProperties(port, {
    scrollWidth: { value: 2000, configurable: true },
    clientWidth: { value: 300, configurable: true },
  });
  vi.spyOn(port, "getBoundingClientRect").mockReturnValue({
    top: 100,
    bottom: 500,
    left: 0,
    right: 300,
    width: 300,
    height: 400,
    x: 0,
    y: 100,
    toJSON: () => ({}),
  } as DOMRect);
  return { view, port, controls };
}

describe("useAutoScroll — axis", () => {
  let frames: Array<FrameRequestCallback> = [];

  beforeEach(() => {
    frames = [];
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const tick = () => {
    const pending = frames;
    frames = [];
    act(() => {
      for (const cb of pending) cb(0);
    });
  };

  it("defaults to VERTICAL only — the Calendar/Tree regression", () => {
    // The default is the whole compatibility promise: neither existing consumer passes `axis`, and
    // neither may start scrolling sideways because a third one wanted to.
    const { port, controls } = mountBiaxial(undefined);
    port.scrollTop = 400;
    port.scrollLeft = 400;
    act(() => controls.current?.arm());
    // Past the RIGHT edge band and inside the safe vertical middle.
    act(() => {
      document.dispatchEvent(mouse("mousemove", 295, 300));
    });
    tick();
    expect(port.scrollLeft).toBe(400);
    expect(port.scrollTop).toBe(400);
  });

  it('scrolls BOTH axes at once under `axis: "both"` — a drag into the corner needs them together', () => {
    const { port, controls } = mountBiaxial("both");
    port.scrollTop = 400;
    port.scrollLeft = 400;
    act(() => controls.current?.arm());
    // Bottom-right corner: 25px into the 50px band on each axis → half rate on each.
    act(() => {
      document.dispatchEvent(mouse("mousemove", 275, 475));
    });
    tick();
    expect(port.scrollLeft).toBeCloseTo(405, 5);
    expect(port.scrollTop).toBeCloseTo(405, 5);
  });

  it('scrolls only horizontally under `axis: "x"`', () => {
    const { port, controls } = mountBiaxial("x");
    port.scrollTop = 400;
    port.scrollLeft = 400;
    act(() => controls.current?.arm());
    act(() => {
      document.dispatchEvent(mouse("mousemove", 275, 475));
    });
    tick();
    expect(port.scrollLeft).toBeCloseTo(405, 5);
    expect(port.scrollTop).toBe(400);
  });
});
