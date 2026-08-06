/**
 * Binds the shared pointer/touch layer (`src/lib/drag.ts`) to the calendar's pure geometry.
 *
 * This file is the **only** place in the component that reads the DOM for a gesture, and that split is
 * the whole reason the geometry is testable: `geometry.ts` takes a {@link Rect} as an argument and
 * never calls `getBoundingClientRect()` (which returns all zeros in jsdom). Here the view hands over an
 * element ref, this hook reads one rect per move, and everything downstream is a pure function.
 *
 * ## The locked 9-point spec, and where each point lives
 *
 * 1. **4px threshold (mouse) / 250ms long-press (touch)** — `src/lib/drag.ts`, not here.
 * 2. **The source block stays in place at `opacity-50`** — {@link CalendarDragState.draggingId} plus
 *    `CHIP_DRAGGING`. Deliberately the same treatment the tree's reorder uses, so the library has ONE
 *    drag idiom.
 * 3. **The ghost renders at the snapped target** — `DragGhost.tsx`, from `instance.draft`.
 * 4. **Snap in MINUTES, derive pixels.** Every delta below is computed in days and minutes and handed
 *    to a pure draft function; the ghost's pixels come back out of `minutesToOffset`. Never the
 *    reverse — that inversion is the entire reason no drag library was adopted.
 * 5. `transition-none` while dragging — `GHOST` in `shared.ts`.
 * 6. **`canPlace` false → the draft is marked invalid and the drop is refused**, so nothing ever lands
 *    somewhere the rules forbid and there is no land-then-snap-back flicker.
 * 7. **`Escape` → restore, no callback** — the layer's `onCancel`.
 * 8. **Autoscroll** near the scrollport edge — `useAutoScroll`, armed on start and disarmed on both
 *    exits.
 * 9. Grab mode reuses all of the above's geometry — `grab.ts`, which calls the same draft functions.
 *
 * ## Why the day under the pointer is resolved by `elementFromPoint`, not by rect maths
 *
 * A month grid's six rows are **not** guaranteed to be equal heights: `min-h-*` is a minimum, so a row
 * holding four chips is taller than an empty one. Mapping `y` to a row from one grid rect would
 * therefore be wrong exactly when a cell is busy. Reading `[data-cal-day]` under the pointer is
 * correct regardless of row heights, costs no per-cell measurement, and handles the sticky gutter's
 * horizontal offset for free.
 *
 * The **vertical** position in a time grid is different, and there rect maths is exact: that grid is one
 * absolutely-positioned box of known height whose rows are uniform by construction.
 */
import * as React from "react";

import { earlierOf, laterOf, startOfDayIn } from "../../lib/date";
import { useAutoScroll, useDrag, type DragHandlers, type Point } from "../../lib/drag";

import { createDraft, dayDelta, moveDraft, resizeDraft, slotFromPoint, snapMinutes, windowMinutesToInstant } from "./geometry";
import { endOfDayExclusive, type UseCalendarResult } from "./use-calendar";

import type { CalendarDay, CalendarEvent, CalendarSize, ResizeEdge } from "./types";

/** The attribute every day column / month cell carries, so a gesture can name the day under a point. */
export const DAY_ATTR = "data-cal-day";

/** Which axes a view's gesture can travel on. `day` has no minute axis, so it cannot resize. */
export type CalendarDragAxis = "time" | "day";

/** What the pointer went down on, recorded before the shared layer's threshold arbitration runs. */
type Pending<E extends CalendarEvent> =
  { kind: "move"; event: E } | { kind: "resize"; event: E; edge: ResizeEdge } | { kind: "create"; day: CalendarDay; minutes: number | null };

/** The live gesture: what it is, where it began, and the snapped range it currently describes. */
interface Live<E extends CalendarEvent> {
  pending: Pending<E>;
  originDayKey: string;
  originMinutes: number;
  start: Date;
  end: Date;
  allDay: boolean;
  valid: boolean;
}

export interface CalendarDragOptions<E extends CalendarEvent> {
  instance: UseCalendarResult<E>;
  size: CalendarSize;
  /** The grid box the VERTICAL position is measured against — one rect read per move. */
  gridRef: React.RefObject<HTMLElement | null>;
  /** The columns this view draws, in order. */
  days: readonly CalendarDay[];
  axis: CalendarDragAxis;
}

export interface CalendarDragState<E extends CalendarEvent> {
  /** Handlers for a chip's body — a move gesture. */
  moveHandlers: (event: E) => DragHandlers;
  /** Handlers for one of a block's two resize edges. Empty on the `day` axis. */
  resizeHandlers: (event: E, edge: ResizeEdge) => DragHandlers;
  /** Handlers for an empty slot / day cell — a create sweep. */
  createHandlers: (day: CalendarDay, minutes: number | null) => DragHandlers;
  /** The event currently being dragged, so its source chip can render at `opacity-50`. */
  draggingId: string | null;
}

/** The day key under a viewport point, or `null` when the pointer is off the grid. */
function dayKeyAt(pt: Point): string | null {
  if (typeof document.elementFromPoint !== "function") return null;
  const el = document.elementFromPoint(pt.x, pt.y);
  const cell = el?.closest(`[${CSS.escape(DAY_ATTR)}]`);
  return cell?.getAttribute(DAY_ATTR) ?? null;
}

/** Read the grid's box as a plain {@link Rect}. The one DOM read per move. */
function rectOf(el: HTMLElement | null) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

export function useCalendarDrag<E extends CalendarEvent>(opts: CalendarDragOptions<E>): CalendarDragState<E> {
  const { instance, gridRef, days, axis } = opts;
  const { config, canPlace, setDraft, commit, onSlotClick } = instance;

  /* Set by the element's own handler BEFORE the shared layer's, so `onStart` knows what was pressed.
   * A ref rather than state: the layer's `onStart` runs inside the same event, so a state update would
   * not have landed yet. */
  const pending = React.useRef<Pending<E> | null>(null);

  const [draggingId, setDraggingId] = React.useState<string | null>(null);

  // Latest values, read inside the layer's long-lived closures.
  const latest = React.useRef({ config, days, axis, canPlace, setDraft, commit, onSlotClick });
  latest.current = { config, days, axis, canPlace, setDraft, commit, onSlotClick };

  const autoScroll = useAutoScroll(gridRef);

  /** Where a point sits, in this view's own domain units. */
  const readPoint = React.useCallback(
    (pt: Point): { dayKey: string | null; minutes: number } => {
      const cfg = latest.current.config;
      const rect = rectOf(gridRef.current);
      // No rect (unmounted, or jsdom without a stub) → minute 0; the day still resolves, so a
      // day-axis drag keeps working.
      const minutes = rect ? slotFromPoint(pt.y, rect, cfg) : 0;
      return { dayKey: dayKeyAt(pt), minutes };
    },
    [gridRef]
  );

  /** The `CalendarDay` for a key, or `null` — a gesture that leaves the grid holds its last valid day. */
  const dayOf = React.useCallback((key: string | null): CalendarDay | null => latest.current.days.find((d) => d.key === key) ?? null, []);

  /** Publish a live gesture as the instance's draft, so `DragGhost` can render it. */
  const publish = React.useCallback((live: Live<E>) => {
    const event = live.pending.kind === "create" ? null : live.pending.event;
    latest.current.setDraft({ kind: live.pending.kind, event, start: live.start, end: live.end, allDay: live.allDay, valid: live.valid });
  }, []);

  const { handlers } = useDrag<Live<E>>({
    onStart: (pt) => {
      const p = pending.current;
      if (!p) return null;
      // A disabled event is neither draggable nor resizable.
      if (p.kind !== "create" && p.event.disabled === true) return null;

      const cfg = latest.current.config;
      const { dayKey, minutes } = readPoint(pt);
      const originDay = dayOf(dayKey) ?? latest.current.days[0];
      if (!originDay) return null;

      const base: Omit<Live<E>, "valid"> = p.kind === "create"
        ? latest.current.axis === "day"
          ? { pending: p, originDayKey: originDay.key, originMinutes: 0, start: originDay.date, end: endOfDayExclusive(originDay.date, cfg), allDay: true }
          : (() => {
              // The slot's OWN start is the anchor, not the raw pointer minute: the slot is the snap
              // unit, so a sweep that never leaves it must emit exactly that slot.
              const anchor = windowMinutesToInstant(originDay.date, p.minutes ?? snapMinutes(minutes, cfg), cfg);
              const range = createDraft(anchor, anchor, cfg);
              return { pending: p, originDayKey: originDay.key, originMinutes: minutes, ...range, allDay: false };
            })()
        : { pending: p, originDayKey: originDay.key, originMinutes: minutes, start: p.event.start, end: p.event.end, allDay: p.event.allDay === true };

      const valid = latest.current.canPlace({ event: p.kind === "create" ? null : p.event, start: base.start, end: base.end, allDay: base.allDay });
      const live: Live<E> = { ...base, valid };

      if (p.kind !== "create") setDraggingId(p.event.id);
      publish(live);
      autoScroll.arm();
      return live;
    },

    onMove: (live, pt) => {
      const cfg = latest.current.config;
      const { dayKey, minutes } = readPoint(pt);
      // Off the grid (autoscroll overshoot) → hold the origin column rather than snapping to nothing.
      const currentDay = dayOf(dayKey) ?? dayOf(live.originDayKey);
      const originDay = dayOf(live.originDayKey);
      const dayShift = currentDay && originDay ? dayDelta(originDay.date, currentDay.date, cfg) : 0;
      const minuteShift = latest.current.axis === "time" ? minutes - live.originMinutes : 0;

      let next: { start: Date; end: Date };
      let allDay = live.allDay;

      switch (live.pending.kind) {
        case "move": {
          next = moveDraft(live.pending.event, { days: dayShift, minutes: minuteShift }, cfg);
          break;
        }
        case "resize": {
          next = resizeDraft(live.pending.event, live.pending.edge, minuteShift, cfg);
          break;
        }
        case "create": {
          if (latest.current.axis === "day") {
            // A month sweep is a range of whole DAYS, normalised in either direction.
            const from = originDay?.date ?? live.start;
            const to = currentDay?.date ?? from;
            // `earlierOf`/`laterOf`, never Math.min/max — those yield a NUMBER for two Dates.
            const lo = earlierOf(from, to);
            const hi = laterOf(from, to);
            next = { start: startOfDayIn(lo, cfg.timeZone), end: endOfDayExclusive(hi, cfg) };
            allDay = true;
          } else {
            const anchor = windowMinutesToInstant(originDay?.date ?? live.start, snapMinutes(live.originMinutes, cfg), cfg);
            const current = windowMinutesToInstant(currentDay?.date ?? originDay?.date ?? live.start, snapMinutes(minutes, cfg), cfg);
            next = createDraft(anchor, current, cfg);
            allDay = false;
          }
          break;
        }
      }

      const event = live.pending.kind === "create" ? null : live.pending.event;
      const valid = latest.current.canPlace({ event, start: next.start, end: next.end, allDay });
      const updated: Live<E> = { ...live, ...next, allDay, valid };
      publish(updated);
      return updated;
    },

    onEnd: (live) => {
      autoScroll.disarm();
      setDraggingId(null);
      latest.current.setDraft(null);
      pending.current = null;
      // Never commit a refused drop. The ghost has been rendering invalid the whole time, so this is
      // not a surprise to the reader — it is the same answer they were already being shown.
      if (!live.valid) return;
      if (live.pending.kind === "create") {
        latest.current.onSlotClick({ start: live.start, end: live.end, allDay: live.allDay });
      } else if (live.start.getTime() !== live.pending.event.start.getTime() || live.end.getTime() !== live.pending.event.end.getTime()) {
        // Unchanged means the gesture crossed the threshold and came back — a no-op reschedule would
        // still round-trip through a caller's API for nothing.
        latest.current.commit(live.pending.event, { start: live.start, end: live.end });
      }
    },

    onCancel: () => {
      autoScroll.disarm();
      setDraggingId(null);
      latest.current.setDraft(null);
      pending.current = null;
    },
  });

  /**
   * Arm a gesture, then hand the event to the shared layer.
   *
   * **`stopPropagation` is load-bearing.** These handlers nest — the two resize zones sit INSIDE the
   * chip that carries the move handler — and React's synthetic events bubble, so without it the chip's
   * handler ran second and overwrote `pending` with a move. Every resize silently became a move that
   * dragged the whole event instead of one edge. The innermost armed element is always the specific
   * affordance, so it wins.
   */
  const arm = React.useCallback(
    (p: Pending<E>): DragHandlers => ({
      onMouseDown: (e) => {
        e.stopPropagation();
        pending.current = p;
        handlers.onMouseDown(e);
      },
      onTouchStart: (e) => {
        e.stopPropagation();
        pending.current = p;
        handlers.onTouchStart(e);
      },
    }),
    [handlers]
  );

  const noop = React.useMemo<DragHandlers>(() => ({ onMouseDown: () => {}, onTouchStart: () => {} }), []);

  return {
    moveHandlers: React.useCallback((event: E) => arm({ kind: "move", event }), [arm]),
    // A day-axis view has no minute axis, so there is nothing for an edge to move.
    resizeHandlers: React.useCallback((event: E, edge: ResizeEdge) => (axis === "day" ? noop : arm({ kind: "resize", event, edge })), [arm, axis, noop]),
    createHandlers: React.useCallback((day: CalendarDay, minutes: number | null) => arm({ kind: "create", day, minutes }), [arm]),
    draggingId,
  };
}
