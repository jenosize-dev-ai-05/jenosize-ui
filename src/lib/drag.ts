/**
 * The shared pointer/touch **drag layer** — threshold arbitration, listener lifetime, the draft
 * lifecycle, `Escape`, and edge autoscroll. It knows **nothing** about calendars, times or trees.
 *
 * ## Why this is hand-rolled and not a library
 *
 * The honest count of drag libraries that fit both the calendar and the tree is **zero**, so a
 * unifying layer is ours either way. Two facts decided it:
 *
 * 1. **dnd-kit's `createSnapModifier` snaps the visual TRANSFORM only.** A modifier receives
 *    `{ transform }` and returns a transform; it cannot alter reported coordinates or collision
 *    results. So the ghost snaps to a pixel grid while `onDragEnd` hands back the raw `event.delta`
 *    — the domain value gets computed a **second** time, in different units, in a different file,
 *    and the two must agree. That is exactly the *"the event landed at 14:03"* bug class. This layer
 *    inverts it: **the caller snaps in domain units and derives pixels.** One source of truth.
 * 2. **There is no stable dnd-kit to adopt.** `@dnd-kit/core@6.3.1` last published ~2 years ago and
 *    its docs repo is archived read-only; the `@dnd-kit/react` rewrite is pre-1.0 (v0.5.0) with a
 *    breaking event-type redesign one minor ago. Pragmatic's element adapter *is* native HTML5 DnD,
 *    which is broken on touch — the reason the tree plan rejected HTML5 DnD in the first place.
 *
 * For continuous time geometry, dnd-kit also reduces to a sensor library: all four of its collision
 * algorithms work on *registered droppable rects*, and a week grid means either 336 droppables (7 ×
 * 48, measured and collision-tested per move) or zero, which switches off its core feature.
 *
 * ## Mouse and touch are SEPARATE paths — not unified PointerEvents
 *
 * The one non-obvious design decision here, and it is evidence-based. From dnd-kit's own
 * PointerSensor docs: *"For Pointer Events, there is no way to prevent the default behaviour of the
 * browser on touch devices when interacting with a draggable element from the pointer event
 * listeners"*, and *"using `touch-action: none;` is the only way to reliably prevent scrolling for
 * pointer events"* — which, once a `pointerdown` has fired, cannot be changed. Their own
 * recommendation is Mouse ＋ Touch sensors, because *"touch events do not suffer the same
 * limitations … it is possible to prevent the page from scrolling in `touchmove` events."*
 *
 * Why it bites here specifically: a week grid is a **vertically scrolling** container whose surface
 * is mostly covered by draggable event blocks. `touch-action: none` on every block would kill
 * scroll-by-touch over that surface. So mouse activates on a 4px **threshold** (a click is never a
 * drag) and touch activates on a 250ms **long-press** (a quick swipe still scrolls), with
 * `preventDefault()` in `touchmove` only **after** the drag is confirmed.
 *
 * Lives in `src/lib/` beside `scrollport.ts` for the same reason that one does: it is invisible to
 * the dependency-graph gate, so two components can share a foundation without importing each other.
 */
import * as React from "react";

import { nearestScrollableOn, nearestScrollport, scrollportScrolls } from "./scrollport";

export interface Point {
  x: number;
  y: number;
}

export interface DragConfig<T> {
  /** Mouse movement, in px, before a drag starts — so a click is never a drag. @default 4 */
  threshold?: number;
  /** Touch hold, in ms, before a drag starts — so a quick swipe still scrolls. @default 250 */
  longPressMs?: number;
  /**
   * Build the initial draft. Return `null` to abort (e.g. the target is disabled).
   *
   * `pt` is the **ORIGIN** — where the pointer went down — not where the threshold was crossed. That
   * distinction is load-bearing: a caller measures its delta from this point, so anchoring it at the
   * activation instead would silently swallow the first 4px of travel and leave the dragged thing
   * lagging the cursor by the threshold distance for the whole gesture. It also makes the mouse and
   * touch paths agree, since a long-press activates at its origin by definition.
   */
  onStart: (pt: Point, ev: MouseEvent | TouchEvent) => T | null;
  /** Advance the draft. The caller owns all domain geometry — snap in domain units, derive pixels. */
  onMove: (draft: T, pt: Point) => T;
  /** Commit. Fires exactly once per drag, never after a cancel. */
  onEnd: (draft: T) => void;
  /** `Escape`, `touchcancel`, or unmount mid-drag. */
  onCancel?: () => void;
}

export interface DragHandlers {
  onMouseDown: (e: React.MouseEvent) => void;
  onTouchStart: (e: React.TouchEvent) => void;
}

export interface DragState<T> {
  handlers: DragHandlers;
  /** The live draft while dragging, else `null`. Render the ghost from this. */
  draft: T | null;
}

/**
 * The **one snap**, rounding to NEAREST rather than flooring.
 *
 * Flooring biases every gesture one step backwards: dragging an event down by 29 of a 30-minute
 * step would report no movement at all, which reads as a dead drag. Used in **minutes** by the
 * calendar and in **pixels** by the tree — the unit is the caller's, the arithmetic is not.
 *
 * `step <= 0` returns the value untouched: a zero step means "no snapping", and dividing by it
 * would yield `NaN`, which then propagates into a position and silently unmounts a ghost.
 */
export function snapToStep(value: number, step: number): number {
  if (!Number.isFinite(step) || step <= 0) return value;
  return Math.round(value / step) * step;
}

/** Reads a `MouseEvent` / the FIRST touch of a `TouchEvent` as a viewport point. */
function pointOf(ev: MouseEvent | TouchEvent): Point | null {
  if ("touches" in ev) {
    // `touches` on a `touchend`/`touchcancel` is empty — the finger that left is in
    // `changedTouches`. Reading only `touches` reported (0, 0) on release, which snapped the
    // committed value to the top-left of the grid.
    const touch = ev.touches[0] ?? ev.changedTouches[0];
    return touch ? { x: touch.clientX, y: touch.clientY } : null;
  }
  return { x: ev.clientX, y: ev.clientY };
}

/**
 * A pointer/touch drag whose draft type and geometry are entirely the caller's.
 *
 * Owns: threshold / long-press arbitration, listener attach + detach (including on unmount
 * mid-drag), the draft lifecycle, and `Escape`. It never calls `getBoundingClientRect()` — rect
 * reads belong to the caller's `onStart` / `onMove` closures, which is both what keeps the domain
 * geometry pure and what makes this layer testable at all (jsdom returns all zeros from that call).
 */
export function useDrag<T>(cfg: DragConfig<T>): DragState<T> {
  const [draft, setDraft] = React.useState<T | null>(null);

  /* Every mutable bit of a drag lives in ONE ref object rather than in state.
   *
   * The listeners are plain document listeners installed once per gesture, so they close over the
   * ref and read the CURRENT values — a `useState` draft would be captured stale by the `mousemove`
   * handler installed on the frame the drag began. `draft` is mirrored into state purely so the
   * caller re-renders its ghost. */
  const run = React.useRef<{
    draft: T | null;
    origin: Point;
    /** Past the threshold / long-press: `onStart` has been called and `onMove` may fire. */
    active: boolean;
    /** The touch identifier that owns this gesture, so a second finger cannot drive it. */
    touchId: number | null;
    longPress: ReturnType<typeof setTimeout> | null;
    /** Undoes every listener + timer this gesture installed. Set on start, cleared on teardown. */
    detach: (() => void) | null;
  }>({ draft: null, origin: { x: 0, y: 0 }, active: false, touchId: null, longPress: null, detach: null });

  // The config is read through a ref so a caller may pass fresh inline closures every render
  // without reinstalling listeners mid-gesture (which would drop the drag on any parent re-render).
  const cfgRef = React.useRef(cfg);
  cfgRef.current = cfg;

  const teardown = React.useCallback(() => {
    const r = run.current;
    if (r.longPress !== null) {
      clearTimeout(r.longPress);
      r.longPress = null;
    }
    r.detach?.();
    r.detach = null;
    r.draft = null;
    r.active = false;
    r.touchId = null;
    setDraft(null);
  }, []);

  const cancel = React.useCallback(() => {
    const wasActive = run.current.active;
    teardown();
    if (wasActive) cfgRef.current.onCancel?.();
  }, [teardown]);

  const commit = React.useCallback(() => {
    const r = run.current;
    // Not active means the gesture never crossed the threshold — that is a click, not a drag, so
    // there is nothing to commit and no cancel to report either.
    if (!r.active || r.draft === null) {
      teardown();
      return;
    }
    const final = r.draft;
    teardown();
    cfgRef.current.onEnd(final);
  }, [teardown]);

  /** Advance (or first activate) the gesture at `pt`. Returns whether the drag is now active. */
  const advance = React.useCallback((pt: Point, ev: MouseEvent | TouchEvent): boolean => {
    const r = run.current;
    if (!r.active) {
      const threshold = cfgRef.current.threshold ?? 4;
      if (Math.hypot(pt.x - r.origin.x, pt.y - r.origin.y) < threshold) return false;
      // `r.origin`, not `pt` — see `onStart`'s note. The anchor is where the pointer went DOWN.
      const started = cfgRef.current.onStart(r.origin, ev);
      if (started === null) return false;
      r.active = true;
      // Then immediately apply the travel already made, so the draft tracks the pointer from the
      // first painted frame instead of starting `threshold` pixels behind it.
      const next = cfgRef.current.onMove(started, pt);
      r.draft = next;
      setDraft(next);
      return true;
    }
    const next = cfgRef.current.onMove(r.draft as T, pt);
    r.draft = next;
    setDraft(next);
    return true;
  }, []);

  const onMouseDown = React.useCallback(
    (e: React.MouseEvent) => {
      // Secondary buttons open context menus; a drag is a primary-button gesture only.
      if (e.button !== 0) return;
      const r = run.current;
      // A gesture already in flight (a stuck listener, a synthetic double-down) must not spawn a
      // second one — the first would leak its listeners.
      if (r.detach !== null) return;

      r.origin = { x: e.clientX, y: e.clientY };
      r.active = false;
      r.draft = null;

      const onMouseMove = (ev: MouseEvent) => {
        const pt = pointOf(ev);
        if (pt) advance(pt, ev);
      };
      const onMouseUp = () => commit();
      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key !== "Escape") return;
        ev.preventDefault();
        cancel();
      };

      // On `document`, not the target: a fast drag outruns the element under the cursor, and
      // `mouseup` routinely lands on a different element entirely (or outside the window).
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
      document.addEventListener("keydown", onKeyDown);
      r.detach = () => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("keydown", onKeyDown);
      };
    },
    [advance, commit, cancel]
  );

  const onTouchStart = React.useCallback(
    (e: React.TouchEvent) => {
      const r = run.current;
      if (r.detach !== null) return;
      // A second finger arriving mid-gesture is a pinch/scroll, not a second drag.
      if (e.touches.length > 1) return;
      const touch = e.touches[0];
      if (!touch) return;

      r.origin = { x: touch.clientX, y: touch.clientY };
      r.active = false;
      r.draft = null;
      r.touchId = touch.identifier;

      // `HTMLElement`, not React's `Element`: only `HTMLElementEventMap` declares the touch events,
      // so an `Element`-typed target has no overload for `touchmove` at all.
      const target = e.currentTarget as HTMLElement;

      const ownTouch = (ev: TouchEvent): Touch | null => {
        const list = ev.touches.length > 0 ? ev.touches : ev.changedTouches;
        for (let i = 0; i < list.length; i += 1) {
          const t = list.item(i);
          if (t && t.identifier === r.touchId) return t;
        }
        return null;
      };

      const onTouchMove = (ev: TouchEvent) => {
        const t = ownTouch(ev);
        if (!t) return;
        const pt = { x: t.clientX, y: t.clientY };
        if (!r.active) {
          // Moving before the long-press fires is a SWIPE: abort so the scroll container gets the
          // gesture. Deliberately no `preventDefault()` on this path — that is the whole point.
          if (Math.hypot(pt.x - r.origin.x, pt.y - r.origin.y) >= (cfgRef.current.threshold ?? 4)) teardown();
          return;
        }
        // Confirmed drag: now, and only now, take the gesture away from the scroller.
        if (ev.cancelable) ev.preventDefault();
        advance(pt, ev);
      };
      const onTouchEnd = (ev: TouchEvent) => {
        if (r.touchId !== null && ownTouch(ev) === null) return;
        commit();
      };
      const onTouchCancel = () => cancel();
      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") cancel();
      };

      // On the TARGET, not the document: touch events auto-retarget every move to the element the
      // gesture started on, so this is where they arrive — and `{ passive: false }` is what makes
      // `preventDefault()` in `touchmove` legal at all.
      target.addEventListener("touchmove", onTouchMove, { passive: false });
      target.addEventListener("touchend", onTouchEnd);
      target.addEventListener("touchcancel", onTouchCancel);
      document.addEventListener("keydown", onKeyDown);

      // The long-press activates the drag *in place*, with no movement — `advance` requires the
      // threshold, so activation here calls `onStart` directly at the origin.
      r.longPress = setTimeout(() => {
        r.longPress = null;
        if (r.active) return;
        const started = cfgRef.current.onStart(r.origin, e.nativeEvent);
        if (started === null) {
          teardown();
          return;
        }
        r.active = true;
        r.draft = started;
        setDraft(started);
      }, cfgRef.current.longPressMs ?? 250);

      r.detach = () => {
        target.removeEventListener("touchmove", onTouchMove);
        target.removeEventListener("touchend", onTouchEnd);
        target.removeEventListener("touchcancel", onTouchCancel);
        document.removeEventListener("keydown", onKeyDown);
      };
    },
    [advance, commit, cancel, teardown]
  );

  // Unmounting mid-drag must not leave document listeners behind holding a dead closure. This is
  // the teardown path, not the cancel path: there is no component left to hear an `onCancel`, and
  // firing one here would run a caller's restore against an unmounted tree.
  React.useEffect(
    () => () => {
      const r = run.current;
      if (r.longPress !== null) clearTimeout(r.longPress);
      r.detach?.();
    },
    []
  );

  const handlers = React.useMemo<DragHandlers>(() => ({ onMouseDown, onTouchStart }), [onMouseDown, onTouchStart]);

  return { handlers, draft };
}

export interface AutoScrollOptions {
  /** Distance from the scrollport edge, in px, at which scrolling begins. @default 48 */
  edge?: number;
  /** Maximum scroll per frame, in px, at full overshoot. @default 14 */
  maxPx?: number;
  /**
   * Which axes follow the pointer. @default "y"
   *
   * The default is what keeps Calendar and Tree byte-identical: both drag vertically, both resolve
   * their port through {@link nearestScrollport} exactly as before, and neither passes this option.
   *
   * `"x"` / `"both"` exist for a **board**, whose defining gesture is dragging a card toward an
   * off-screen column. That case also explains why the two axes resolve to two DIFFERENT boxes: a
   * board's columns scroll vertically (each cell's own `<ul>`) while the strip scrolls horizontally
   * (the board root), so one resolver walking one chain can only ever find one of them. A drag into
   * the bottom-right corner needs both at once.
   */
  axis?: "y" | "x" | "both";
}

export interface AutoScrollControls {
  /** Start following the pointer. Call when a drag activates. */
  arm: () => void;
  /** Stop. Call on end and on cancel. */
  disarm: () => void;
}

/**
 * Scroll the nearest ancestor scrollport while a drag hovers near its edge.
 *
 * Takes the **draggable's** ref and resolves the scrollport itself (via `nearestScrollport`), so a
 * caller cannot pass the wrong element. `scrollportScrolls` is the guard that matters: an
 * `overflow: hidden` ancestor **clips but does not scroll**, so arming against it would silently do
 * nothing — and note the trap that helper documents, that `overflow-y: visible` computes to `auto`
 * when the other axis is not visible, so an `overflow-x-auto` month grid *is* a scrollport and would
 * otherwise capture a week view's vertical autoscroll.
 *
 * Rate is proportional to overshoot past `edge`, capped at `maxPx` per frame, on
 * `requestAnimationFrame`.
 */
export function useAutoScroll(ref: React.RefObject<HTMLElement | null>, opts?: AutoScrollOptions): AutoScrollControls {
  const optsRef = React.useRef(opts);
  optsRef.current = opts;

  const state = React.useRef<{ frame: number | null; pointer: Point | null; onPointer: ((ev: MouseEvent | TouchEvent) => void) | null }>({
    frame: null,
    pointer: null,
    onPointer: null,
  });

  const disarm = React.useCallback(() => {
    const s = state.current;
    if (s.frame !== null) {
      cancelAnimationFrame(s.frame);
      s.frame = null;
    }
    if (s.onPointer) {
      document.removeEventListener("mousemove", s.onPointer);
      document.removeEventListener("touchmove", s.onPointer);
      s.onPointer = null;
    }
    s.pointer = null;
  }, []);

  const arm = React.useCallback(() => {
    const s = state.current;
    if (s.frame !== null) return;

    const axis = optsRef.current?.axis ?? "y";

    /* The VERTICAL port resolves exactly as it always did — same helper, same guards — so the two
     * existing consumers (Calendar, Tree) are unchanged by the arrival of the horizontal one.
     * `null` means the document is the scrollport, which the browser already autoscrolls; an
     * `overflow: hidden` ancestor clips without scrolling, so there is nothing to drive. */
    let boxY: HTMLElement | null = null;
    if (axis === "y" || axis === "both") {
      const port = nearestScrollport(ref.current);
      if (port !== null && scrollportScrolls(port)) boxY = port.el;
    }
    // The horizontal one is a different box entirely, so it walks its own chain — see the `axis`
    // option's note.
    const boxX = axis === "x" || axis === "both" ? nearestScrollableOn(ref.current, "x") : null;

    if (boxY === null && boxX === null) return;

    const onPointer = (ev: MouseEvent | TouchEvent) => {
      const pt = pointOf(ev);
      if (pt) s.pointer = pt;
    };
    document.addEventListener("mousemove", onPointer);
    document.addEventListener("touchmove", onPointer, { passive: true });
    s.onPointer = onPointer;

    const tick = () => {
      s.frame = requestAnimationFrame(tick);
      const pt = s.pointer;
      if (!pt) return;
      const edge = optsRef.current?.edge ?? 48;
      const maxPx = optsRef.current?.maxPx ?? 14;

      // Proportional to how far PAST the edge band the pointer is, clamped to [0, 1] so a pointer
      // beyond the box entirely scrolls at `maxPx` rather than accelerating without bound.
      if (boxY !== null) {
        const rect = boxY.getBoundingClientRect();
        const overTop = rect.top + edge - pt.y;
        const overBottom = pt.y - (rect.bottom - edge);
        if (overTop > 0) boxY.scrollTop -= maxPx * Math.min(1, overTop / edge);
        else if (overBottom > 0) boxY.scrollTop += maxPx * Math.min(1, overBottom / edge);
      }
      if (boxX !== null) {
        const rect = boxX.getBoundingClientRect();
        const overLeft = rect.left + edge - pt.x;
        const overRight = pt.x - (rect.right - edge);
        if (overLeft > 0) boxX.scrollLeft -= maxPx * Math.min(1, overLeft / edge);
        else if (overRight > 0) boxX.scrollLeft += maxPx * Math.min(1, overRight / edge);
      }
    };
    s.frame = requestAnimationFrame(tick);
  }, [ref]);

  React.useEffect(() => disarm, [disarm]);

  return React.useMemo(() => ({ arm, disarm }), [arm, disarm]);
}
