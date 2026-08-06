import { act, cleanup, render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { axe } from "vitest-axe";

import { Calendar } from "./Calendar";
import { resetHoursWarnings } from "./geometry";
import { useCalendar, type UseCalendarOptions } from "./use-calendar";

import type { CalendarEvent, CalendarView } from "./types";

/* ────────────────────────────────────────────────────────────────────────────
 * Tier 2 — jsdom wiring. The rect is STUBBED, because jsdom lays nothing out
 * and `getBoundingClientRect()` returns all zeros. Restored in a `finally`
 * every time: `vi.spyOn` hands back the EXISTING spy, so one leaked call reads
 * as three failures in the next test (`vitest-spyon-returns-existing-spy`).
 *
 * Tier 3 (the real gate for FEEL — the ghost snapping, the invalid tint,
 * autoscroll, a real touch drag) is Playwright's, and is listed as
 * hand-verification in `.claude/plans/calendar/06-drag.md`.
 * ──────────────────────────────────────────────────────────────────────────── */

const NOW = new Date("2026-08-05T14:30:00Z");

/** The grid box every gesture measures against: hours [8,18] over 600px → 1px per minute. */
const GRID = { top: 0, left: 0, width: 700, height: 600 };

const timed = (id: string, day: number, fromHour: number, toHour: number, over?: Partial<CalendarEvent>): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, day, fromHour)),
  end: new Date(Date.UTC(2026, 7, day, toHour)),
  ...over,
});

const allDay = (id: string, from: number, toExclusive: number): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, from)),
  end: new Date(Date.UTC(2026, 7, toExclusive)),
  allDay: true,
});

interface HarnessProps extends Partial<UseCalendarOptions<CalendarEvent>> {
  view?: CalendarView;
}

function Harness({ view = "week", events = [], ...rest }: HarnessProps) {
  const cal = useCalendar({ events, view, now: NOW, timeZone: "UTC", hours: [8, 18], slotDuration: 30, ...rest });
  return <Calendar instance={cal} />;
}

/**
 * Stub the rects a gesture reads, and route `elementFromPoint` to the day column a test names.
 *
 * `drag.ts` resolves the day under the pointer via `[data-cal-day]` rather than by rect maths (a month
 * row's height is a minimum, so y→row would be wrong on a busy row), which means a test drives the
 * column by saying which one the pointer is over.
 */
function stubGeometry(dayKeyForX: (x: number) => string | null) {
  const rect = vi
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockReturnValue({ ...GRID, right: GRID.left + GRID.width, bottom: GRID.top + GRID.height, x: GRID.left, y: GRID.top, toJSON: () => ({}) } as DOMRect);

  // jsdom does not implement `elementFromPoint` AT ALL, so it cannot be spied — `vi.spyOn` throws
  // "the property is not defined on the object". It has to be DEFINED, then removed again. (`drag.ts`
  // guards on `typeof … !== "function"` precisely because of this, which is why the other suites,
  // which never install it, still resolve a day: they fall back to the origin column.)
  const had = "elementFromPoint" in document;
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    writable: true,
    value: (x: number) => {
      const key = dayKeyForX(x);
      return key === null ? null : document.querySelector(`[data-cal-day="${CSS.escape(key)}"]`);
    },
  });

  return {
    restore: () => {
      rect.mockRestore();
      if (!had) Reflect.deleteProperty(document, "elementFromPoint");
    },
  };
}

/** A single day column, so every x resolves to it. */
const oneColumn = (key: string) => () => key;

/** jsdom has no usable `Touch` constructor — the same hand-built shape `src/lib/drag.test.ts` uses. */
function touchEvent(type: string, touches: Array<{ id: number; x: number; y: number }>): TouchEvent {
  const list = touches.map((t) => ({ identifier: t.id, clientX: t.x, clientY: t.y, target: document.body }) as unknown as Touch);
  const asList = Object.assign(list, { item: (i: number) => list[i] ?? null }) as unknown as TouchList;
  const ev = new Event(type, { bubbles: true, cancelable: true }) as unknown as TouchEvent;
  const ended = type === "touchend" || type === "touchcancel";
  Object.defineProperties(ev, {
    touches: { value: ended ? (Object.assign([], { item: () => null }) as unknown as TouchList) : asList },
    changedTouches: { value: asList },
  });
  return ev;
}

/** The two 6px edge zones a block renders, in DOM order: `[start, end]`. */
const edges = () => [...document.querySelectorAll(".cursor-ns-resize")] as HTMLElement[];

const mouse = (type: string, x: number, y: number, init?: MouseEventInit) =>
  new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, ...init });

const fire = (el: Element | Document, ev: Event) =>
  act(() => {
    el.dispatchEvent(ev);
  });

/** A complete mouse drag: down on `el`, across `path`, then up. */
function drag(el: Element, from: { x: number; y: number }, path: Array<{ x: number; y: number }>) {
  fire(el, mouse("mousedown", from.x, from.y));
  for (const pt of path) fire(document, mouse("mousemove", pt.x, pt.y));
  const last = path.at(-1) ?? from;
  fire(document, mouse("mouseup", last.x, last.y));
}

const chip = (name: RegExp | string) => screen.getByRole("button", { name });
const ghost = () => document.querySelector('[class*="ring-border-brand"][aria-hidden="true"]') as HTMLElement | null;
const anyGhost = () => document.querySelector('[aria-hidden="true"][class*="shadow-lg"]') as HTMLElement | null;

afterEach(() => {
  cleanup();
  resetHoursWarnings();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*  Threshold                                                                 */
/* -------------------------------------------------------------------------- */

describe("threshold", () => {
  it("a 3px move does not start a drag; 5px does", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      const el = chip(/Standup/);

      fire(el, mouse("mousedown", 100, 100));
      fire(document, mouse("mousemove", 102, 102)); // ~2.8px
      expect(anyGhost()).toBeNull();
      fire(document, mouse("mouseup", 102, 102));
      expect(onEventChange).not.toHaveBeenCalled();

      fire(el, mouse("mousedown", 100, 100));
      fire(document, mouse("mousemove", 100, 105)); // 5px
      expect(anyGhost()).not.toBeNull();
      fire(document, mouse("mouseup", 100, 105));
    } finally {
      g.restore();
    }
  });

  it("a plain click never becomes a drag — it stays an onEventClick", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      const el = chip(/Standup/);
      fire(el, mouse("mousedown", 100, 100));
      fire(document, mouse("mouseup", 100, 100));
      expect(onEventChange).not.toHaveBeenCalled();
      expect(anyGhost()).toBeNull();
    } finally {
      g.restore();
    }
  });
});

/* -------------------------------------------------------------------------- */
/*  Move                                                                      */
/* -------------------------------------------------------------------------- */

describe("move", () => {
  it("fires onEventChange EXACTLY once, with snapped bounds and a preserved duration", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      const event = timed("Standup", 5, 9, 10);
      render(<Harness view="day" events={[event]} onEventChange={onEventChange} />);

      // Grab at minute 60 (09:00 in a [8,18] window, 1px/min) and drop at minute 143 → +83 min,
      // which SNAPS to +90 at slotDuration 30.
      drag(chip(/Standup/), { x: 100, y: 60 }, [
        { x: 100, y: 100 },
        { x: 100, y: 143 },
      ]);

      expect(onEventChange).toHaveBeenCalledTimes(1);
      const [committed, next] = onEventChange.mock.calls[0]!;
      expect(committed).toBe(event);
      expect(next.start.toISOString()).toBe("2026-08-05T10:30:00.000Z");
      // Duration preserved — the whole point of `moveDraft`.
      expect(next.end.getTime() - next.start.getTime()).toBe(60 * 60_000);
    } finally {
      g.restore();
    }
  });

  it("moving across columns changes the DAY and keeps the time", () => {
    // x < 350 is Aug 5, x >= 350 is Aug 7 — two columns of a real week.
    const g = stubGeometry((x) => (x < 350 ? "2026-08-05" : "2026-08-07"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="week" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);

      drag(chip(/Standup/), { x: 100, y: 60 }, [
        { x: 200, y: 60 },
        { x: 500, y: 60 },
      ]);

      expect(onEventChange).toHaveBeenCalledTimes(1);
      const next = onEventChange.mock.calls[0]![1];
      expect(next.start.toISOString()).toBe("2026-08-07T09:00:00.000Z");
      expect(next.end.toISOString()).toBe("2026-08-07T10:00:00.000Z");
    } finally {
      g.restore();
    }
  });

  it("the source chip goes opacity-50 while dragging, and a ghost appears", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
      const el = chip(/Standup/);
      fire(el, mouse("mousedown", 100, 60));
      fire(document, mouse("mousemove", 100, 120));

      // Point 2 of the 9-point spec: the source STAYS PUT at opacity-50 — the same treatment the
      // tree's reorder uses, so the library has ONE drag idiom.
      expect(chip(/Standup/).className.split(/\s+/)).toContain("opacity-50");
      const gh = ghost();
      expect(gh).not.toBeNull();
      // Point 5: no transition on a snapping element, or it reads as lag.
      expect(gh!.className.split(/\s+/)).toContain("transition-none");
      expect(gh).toHaveAttribute("aria-hidden", "true");

      fire(document, mouse("mouseup", 100, 120));
      expect(chip(/Standup/).className.split(/\s+/)).not.toContain("opacity-50");
      expect(anyGhost()).toBeNull();
    } finally {
      g.restore();
    }
  });

  it("an unchanged drop (out and back) commits NOTHING", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      drag(chip(/Standup/), { x: 100, y: 60 }, [
        { x: 100, y: 140 },
        { x: 100, y: 60 },
      ]);
      // A no-op reschedule would still round-trip through a caller's API for nothing.
      expect(onEventChange).not.toHaveBeenCalled();
    } finally {
      g.restore();
    }
  });

  it("an ALL-DAY move steps by whole days, never by minutes", () => {
    const g = stubGeometry((x) => (x < 350 ? "2026-08-05" : "2026-08-07"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="week" events={[allDay("Offsite", 5, 6)]} onEventChange={onEventChange} />);

      // A big VERTICAL travel as well as the horizontal one — the minutes must be ignored entirely.
      drag(chip(/Offsite/), { x: 100, y: 60 }, [
        { x: 300, y: 300 },
        { x: 500, y: 480 },
      ]);

      expect(onEventChange).toHaveBeenCalledTimes(1);
      const next = onEventChange.mock.calls[0]![1];
      expect(next.start.toISOString()).toBe("2026-08-07T00:00:00.000Z");
      expect(next.end.toISOString()).toBe("2026-08-08T00:00:00.000Z");
    } finally {
      g.restore();
    }
  });

  it("a DISABLED event is not draggable", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Locked", 5, 9, 10, { disabled: true })]} onEventChange={onEventChange} />);
      drag(chip(/Locked/), { x: 100, y: 60 }, [{ x: 100, y: 200 }]);
      expect(onEventChange).not.toHaveBeenCalled();
      expect(anyGhost()).toBeNull();
    } finally {
      g.restore();
    }
  });
});

/* -------------------------------------------------------------------------- */
/*  Resize                                                                    */
/* -------------------------------------------------------------------------- */

describe("resize", () => {
  it("renders both edge zones on a block, and none on a disabled one", () => {
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
    expect(edges()).toHaveLength(2);
    cleanup();
    render(<Harness view="day" events={[timed("Locked", 5, 9, 10, { disabled: true })]} />);
    expect(edges()).toHaveLength(0);
  });

  it("dragging the END edge down extends the event, snapped", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      // Grab the bottom edge at minute 120 (10:00) and pull to 173 → +53, snapping to +60.
      drag(edges()[1]!, { x: 100, y: 120 }, [{ x: 100, y: 173 }]);

      expect(onEventChange).toHaveBeenCalledTimes(1);
      const next = onEventChange.mock.calls[0]![1];
      expect(next.start.toISOString()).toBe("2026-08-05T09:00:00.000Z");
      expect(next.end.toISOString()).toBe("2026-08-05T11:00:00.000Z");
    } finally {
      g.restore();
    }
  });

  it("dragging the START edge up extends it backwards", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      drag(edges()[0]!, { x: 100, y: 60 }, [{ x: 100, y: 4 }]);
      const next = onEventChange.mock.calls[0]![1];
      expect(next.start.toISOString()).toBe("2026-08-05T08:00:00.000Z");
      expect(next.end.toISOString()).toBe("2026-08-05T10:00:00.000Z");
    } finally {
      g.restore();
    }
  });

  it("FLOORS at one slotDuration, and dragging past the opposite edge SWAPS", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      const { unmount } = render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      // Bottom edge dragged exactly onto the top: zero length → floored open to one slot.
      drag(edges()[1]!, { x: 100, y: 120 }, [{ x: 100, y: 60 }]);
      let next = onEventChange.mock.calls[0]![1];
      expect(next.end.getTime() - next.start.getTime()).toBe(30 * 60_000);
      unmount();

      onEventChange.mockClear();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      // …and well PAST it: a swap, never a negative-height block.
      drag(edges()[1]!, { x: 100, y: 120 }, [{ x: 100, y: 0 }]);
      next = onEventChange.mock.calls[0]![1];
      expect(next.end.getTime()).toBeGreaterThan(next.start.getTime());
      expect(next.start.toISOString()).toBe("2026-08-05T08:00:00.000Z");
      expect(next.end.toISOString()).toBe("2026-08-05T09:00:00.000Z");
    } finally {
      g.restore();
    }
  });

  it("month view has NO resize — there is no minute axis for an edge to move", () => {
    render(<Harness view="month" events={[timed("Standup", 5, 9, 10)]} />);
    expect(document.querySelectorAll(".cursor-ns-resize")).toHaveLength(0);
  });
});

/* -------------------------------------------------------------------------- */
/*  Create                                                                    */
/* -------------------------------------------------------------------------- */

describe("create", () => {
  it("a downward sweep emits a snapped range", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onSlotClick = vi.fn();
      render(<Harness view="day" onSlotClick={onSlotClick} />);
      // Press the 09:00 slot and sweep to minute 178 (≈10:58) → snaps to 11:00.
      drag(screen.getByRole("button", { name: /Wednesday 5 August, 09:00/ }), { x: 100, y: 60 }, [
        { x: 100, y: 120 },
        { x: 100, y: 178 },
      ]);
      expect(onSlotClick).toHaveBeenCalledTimes(1);
      expect(onSlotClick.mock.calls[0]![0].start.toISOString()).toBe("2026-08-05T09:00:00.000Z");
      expect(onSlotClick.mock.calls[0]![0].end.toISOString()).toBe("2026-08-05T11:00:00.000Z");
    } finally {
      g.restore();
    }
  });

  it("an UPWARD sweep normalises rather than inverting", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onSlotClick = vi.fn();
      render(<Harness view="day" onSlotClick={onSlotClick} />);
      // Press 12:00 and sweep UP to minute 120 (10:00). Direction is not part of the meaning.
      drag(screen.getByRole("button", { name: /Wednesday 5 August, 12:00/ }), { x: 100, y: 240 }, [{ x: 100, y: 120 }]);
      const range = onSlotClick.mock.calls[0]![0];
      expect(range.start.toISOString()).toBe("2026-08-05T10:00:00.000Z");
      expect(range.end.toISOString()).toBe("2026-08-05T12:00:00.000Z");
      expect(range.allDay).toBe(false);
    } finally {
      g.restore();
    }
  });

  it("a month sweep across cells emits whole DAYS, flagged allDay", () => {
    const g = stubGeometry((x) => (x < 350 ? "2026-08-05" : "2026-08-07"));
    try {
      const onSlotClick = vi.fn();
      render(<Harness view="month" onSlotClick={onSlotClick} />);
      drag(screen.getByRole("button", { name: "Wednesday, 5 August" }), { x: 100, y: 100 }, [
        { x: 300, y: 100 },
        { x: 500, y: 100 },
      ]);
      expect(onSlotClick).toHaveBeenCalledTimes(1);
      const range = onSlotClick.mock.calls[0]![0];
      expect(range.start.toISOString()).toBe("2026-08-05T00:00:00.000Z");
      expect(range.end.toISOString()).toBe("2026-08-08T00:00:00.000Z");
      expect(range.allDay).toBe(true);
    } finally {
      g.restore();
    }
  });
});

/* -------------------------------------------------------------------------- */
/*  canPlace + Escape + listener lifetime                                     */
/* -------------------------------------------------------------------------- */

describe("canPlace", () => {
  it("false → no onEventChange, and the ghost carries the invalid state", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      // Refuse anything at or past 11:00.
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} canPlace={({ start }) => start.getUTCHours() < 11} />);
      const el = chip(/Standup/);
      fire(el, mouse("mousedown", 100, 60));
      fire(document, mouse("mousemove", 100, 240)); // → 12:00, refused

      const gh = ghost() ?? anyGhost();
      expect(gh).not.toBeNull();
      // Never draw a valid-looking ghost for a drop that will be refused.
      expect(gh).toHaveAttribute("data-invalid", "true");
      expect(gh!.className.split(/\s+/)).toContain("cursor-not-allowed");

      fire(document, mouse("mouseup", 100, 240));
      expect(onEventChange).not.toHaveBeenCalled();
    } finally {
      g.restore();
    }
  });

  it("a refused create does not fire onSlotClick either", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onSlotClick = vi.fn();
      render(<Harness view="day" onSlotClick={onSlotClick} canPlace={({ end }) => end.getUTCHours() <= 10} />);
      drag(screen.getByRole("button", { name: /Wednesday 5 August, 09:00/ }), { x: 100, y: 60 }, [{ x: 100, y: 300 }]);
      expect(onSlotClick).not.toHaveBeenCalled();
    } finally {
      g.restore();
    }
  });
});

describe("Escape and cleanup", () => {
  it("Escape mid-drag restores, fires nothing, and clears the ghost", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      fire(chip(/Standup/), mouse("mousedown", 100, 60));
      fire(document, mouse("mousemove", 100, 200));
      expect(anyGhost()).not.toBeNull();

      act(() => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      });
      expect(onEventChange).not.toHaveBeenCalled();
      expect(anyGhost()).toBeNull();
      expect(chip(/Standup/).className.split(/\s+/)).not.toContain("opacity-50");

      // And the drag is genuinely over — a later mouseup cannot resurrect a commit.
      fire(document, mouse("mouseup", 100, 200));
      expect(onEventChange).not.toHaveBeenCalled();
    } finally {
      g.restore();
    }
  });

  it("unmounting mid-drag removes the document listeners and fires nothing", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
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
    const net = () => (live.get("mousemove") ?? 0) + (live.get("mouseup") ?? 0) + (live.get("keydown") ?? 0);
    try {
      const onEventChange = vi.fn();
      const view = render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      fire(chip(/Standup/), mouse("mousedown", 100, 60));
      fire(document, mouse("mousemove", 100, 200));
      expect(net()).toBeGreaterThan(0);

      act(() => view.unmount());
      expect(net()).toBe(0);
      expect(onEventChange).not.toHaveBeenCalled();
    } finally {
      addSpy.mockRestore();
      removeSpy.mockRestore();
      g.restore();
    }
  });
});

/* -------------------------------------------------------------------------- */
/*  Touch                                                                     */
/* -------------------------------------------------------------------------- */

describe("touch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("a long-press starts a drag; an early move aborts it so the grid still scrolls", () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
      const el = chip(/Standup/);

      // A quick swipe: moves before the 250ms hold → aborted, nothing dragged.
      fire(el, touchEvent("touchstart", [{ id: 1, x: 100, y: 60 }]));
      act(() => {
        vi.advanceTimersByTime(80);
      });
      fire(el, touchEvent("touchmove", [{ id: 1, x: 100, y: 200 }]));
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(anyGhost()).toBeNull();
      fire(el, touchEvent("touchend", [{ id: 1, x: 100, y: 200 }]));
      expect(onEventChange).not.toHaveBeenCalled();

      // A real long-press: holds, then drags.
      fire(el, touchEvent("touchstart", [{ id: 2, x: 100, y: 60 }]));
      act(() => {
        vi.advanceTimersByTime(250);
      });
      expect(anyGhost()).not.toBeNull();
      fire(el, touchEvent("touchmove", [{ id: 2, x: 100, y: 120 }]));
      fire(el, touchEvent("touchend", [{ id: 2, x: 100, y: 120 }]));
      expect(onEventChange).toHaveBeenCalledTimes(1);
      expect(onEventChange.mock.calls[0]![1].start.toISOString()).toBe("2026-08-05T10:00:00.000Z");
    } finally {
      g.restore();
    }
  });

  it("every chip carries touch-action: manipulation, never none", () => {
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
    // `none` would kill scroll-by-touch over the chips, which cover most of the grid.
    const tokens = chip(/Standup/).className.split(/\s+/);
    expect(tokens).toContain("touch-manipulation");
    expect(tokens).not.toContain("touch-none");
  });
});

/* -------------------------------------------------------------------------- */
/*  Grab mode                                                                 */
/* -------------------------------------------------------------------------- */

const key = (el: Element, k: string, init?: KeyboardEventInit) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
  });

describe("grab mode", () => {
  it("Enter → ArrowDown → Enter commits once, with a one-slot shift", () => {
    const onEventChange = vi.fn();
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
    const el = chip(/Standup/);

    key(el, "Enter");
    expect(chip(/Standup/)).toHaveAttribute("data-grabbed", "true");
    key(chip(/Standup/), "ArrowDown");
    key(chip(/Standup/), "Enter");

    expect(onEventChange).toHaveBeenCalledTimes(1);
    const next = onEventChange.mock.calls[0]![1];
    expect(next.start.toISOString()).toBe("2026-08-05T09:30:00.000Z");
    expect(next.end.toISOString()).toBe("2026-08-05T10:30:00.000Z");
    expect(chip(/Standup/)).not.toHaveAttribute("data-grabbed");
  });

  it("Space picks up too, and arrows accumulate", () => {
    const onEventChange = vi.fn();
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
    key(chip(/Standup/), " ");
    key(chip(/Standup/), "ArrowDown");
    key(chip(/Standup/), "ArrowDown");
    key(chip(/Standup/), "Enter");
    expect(onEventChange.mock.calls[0]![1].start.toISOString()).toBe("2026-08-05T10:00:00.000Z");
  });

  it("←/→ move by one DAY", () => {
    const onEventChange = vi.fn();
    render(<Harness view="week" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
    key(chip(/Standup/), "Enter");
    key(chip(/Standup/), "ArrowRight");
    key(chip(/Standup/), "Enter");
    expect(onEventChange.mock.calls[0]![1].start.toISOString()).toBe("2026-08-06T09:00:00.000Z");
  });

  it("Escape fires nothing and restores", () => {
    const onEventChange = vi.fn();
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
    key(chip(/Standup/), "Enter");
    key(chip(/Standup/), "ArrowDown");
    key(chip(/Standup/), "Escape");
    expect(onEventChange).not.toHaveBeenCalled();
    expect(chip(/Standup/)).not.toHaveAttribute("data-grabbed");
  });

  it("Shift+ArrowDown RESIZES the end rather than moving", () => {
    const onEventChange = vi.fn();
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
    key(chip(/Standup/), "Enter");
    key(chip(/Standup/), "ArrowDown", { shiftKey: true });
    key(chip(/Standup/), "Enter");
    const next = onEventChange.mock.calls[0]![1];
    // The start is untouched; only the end moved one slot.
    expect(next.start.toISOString()).toBe("2026-08-05T09:00:00.000Z");
    expect(next.end.toISOString()).toBe("2026-08-05T10:30:00.000Z");
  });

  it("blur while grabbed restores and fires nothing — a mode must not survive losing focus", () => {
    const onEventChange = vi.fn();
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} />);
    key(chip(/Standup/), "Enter");
    act(() => {
      // `focusout`, not `blur`: React delivers `onBlur` from the BUBBLING focusout event, so a
      // dispatched `blur` (which does not bubble) never reaches the handler at all.
      chip(/Standup/).dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    });
    expect(chip(/Standup/)).not.toHaveAttribute("data-grabbed");
    expect(onEventChange).not.toHaveBeenCalled();
  });

  it("a disabled event cannot be grabbed", () => {
    render(<Harness view="day" events={[timed("Locked", 5, 9, 10, { disabled: true })]} />);
    key(chip(/Locked/), "Enter");
    expect(chip(/Locked/)).not.toHaveAttribute("data-grabbed");
  });

  it("a canPlace-refused arrow announces NOTHING and moves nothing — a wall, not an error", () => {
    vi.useFakeTimers();
    try {
      const onEventChange = vi.fn();
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} onEventChange={onEventChange} canPlace={({ start }) => start.getUTCHours() < 10} />);
      key(chip(/Standup/), "Enter");
      const region = document.querySelector('[aria-live="polite"]') as HTMLElement;
      const afterGrab = region.textContent;

      key(chip(/Standup/), "ArrowDown"); // → 09:30, allowed
      key(chip(/Standup/), "ArrowDown"); // → 10:00, REFUSED
      act(() => {
        vi.advanceTimersByTime(400);
      });
      // The last ANNOUNCED position is the allowed one; the refusal said nothing at all.
      expect(region.textContent).toContain("09:30");
      expect(region.textContent).not.toBe(afterGrab);

      key(chip(/Standup/), "Enter");
      expect(onEventChange.mock.calls[0]![1].start.toISOString()).toBe("2026-08-05T09:30:00.000Z");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("the live region", () => {
  it("announces the grab immediately, then ONE debounced message across a held arrow", () => {
    vi.useFakeTimers();
    try {
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
      const region = document.querySelector('[aria-live="polite"]') as HTMLElement;
      expect(region.textContent).toBe("");

      key(chip(/Standup/), "Enter");
      // The pick-up is a response to a deliberate press and must be heard before the arrows mean
      // anything, so it is NOT debounced.
      expect(region.textContent).toContain("Grabbed Standup");

      // Four rapid presses — a held arrow repeats faster than the 300ms window.
      for (let i = 0; i < 4; i += 1) key(chip(/Standup/), "ArrowDown");
      expect(region.textContent).toContain("Grabbed Standup"); // nothing announced yet
      act(() => {
        vi.advanceTimersByTime(400);
      });
      // Exactly one message, describing where it ENDED UP — 4 × 30min from 09:00.
      expect(region.textContent).toBe("Standup moved to Wednesday 11:00");
    } finally {
      vi.useRealTimers();
    }
  });

  it("there is exactly ONE live region per calendar", () => {
    render(<Harness view="week" events={[timed("Standup", 5, 9, 10)]} />);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it("a resize is described as an end change, not a move", () => {
    vi.useFakeTimers();
    try {
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
      key(chip(/Standup/), "Enter");
      key(chip(/Standup/), "ArrowDown", { shiftKey: true });
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe("Standup now ends at 10:30");
    } finally {
      vi.useRealTimers();
    }
  });
});

/* -------------------------------------------------------------------------- */
/*  a11y                                                                      */
/* -------------------------------------------------------------------------- */

describe("accessibility", () => {
  it("axe is clean mid-drag", async () => {
    const g = stubGeometry(oneColumn("2026-08-05"));
    try {
      render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
      fire(chip(/Standup/), mouse("mousedown", 100, 60));
      fire(document, mouse("mousemove", 100, 160));
      expect(anyGhost()).not.toBeNull();
      expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
    } finally {
      g.restore();
    }
  });

  it("axe is clean mid-grab", async () => {
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
    key(chip(/Standup/), "Enter");
    key(chip(/Standup/), "ArrowDown");
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });

  it("the resize zones are aria-hidden — the keyboard path is Shift+arrow, not a third tab stop", () => {
    render(<Harness view="day" events={[timed("Standup", 5, 9, 10)]} />);
    for (const zone of document.querySelectorAll(".cursor-ns-resize")) {
      expect(zone).toHaveAttribute("aria-hidden", "true");
    }
  });
});
