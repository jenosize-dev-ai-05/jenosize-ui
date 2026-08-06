/**
 * **Pure** event layout — overlap packing for the timed grid, lane assignment for multi-day bars, and
 * day bucketing for agenda view.
 *
 * Same two rules as `geometry.ts`: no DOM, no React. Every position here is expressed as a fraction
 * or an index; the pixel conversion happens in the view, from a rect it was handed.
 */
import { addDaysIn, dayKey, differenceInDaysIn, startOfDayIn } from "../../lib/date";

import { clampToHours, instantToWindowMinutes, windowMinutes } from "./geometry";

import type { CalendarConfig, CalendarDay, CalendarEvent, DayGroup, LaneResult, LaneSegment, PositionedEvent } from "./types";

/**
 * Deterministic order for everything below: **start, then end, then id**.
 *
 * The `id` tie-break is load-bearing, not defensive. Two events at the same instant with the same
 * duration would otherwise take whatever order the input array happened to have, so a re-fetch that
 * returned them the other way round would silently swap their columns — the layout visibly
 * reshuffling with no data change.
 */
function byStartThenEndThenId<E extends CalendarEvent>(a: E, b: E): number {
  return a.start.getTime() - b.start.getTime() || a.end.getTime() - b.end.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** Timed events only — all-day ones belong to the lane row, never the grid. */
function timedOnly<E extends CalendarEvent>(events: readonly E[]): E[] {
  return events.filter((e) => e.allDay !== true);
}

/**
 * The classic **column algorithm** for a week/day column: overlapping events split the width.
 *
 * Sort by start → walk, growing a cluster while any member is still open → within a cluster, give
 * each event the lowest column index free at its start → the cluster's `columns` count is the width
 * denominator, so `width = 1/columns` and `left = column/columns`.
 *
 * **Touching is not overlapping.** `a.end === b.start` means back-to-back meetings, and those must
 * render full width — a strict `>` on the open test is the whole difference between a clean day and
 * one where every consecutive pair is half-width for no reason.
 */
export function packOverlaps<E extends CalendarEvent>(events: readonly E[], cfg: CalendarConfig, columnKey: string): PositionedEvent<E>[] {
  const total = windowMinutes(cfg);
  // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` needs ES2023; tsconfig targets ES2021 (same call `table/toolbar.tsx` documents). The spread already copies, so `sort` mutates nothing.
  const sorted = [...timedOnly(events)].sort(byStartThenEndThenId);

  const out: PositionedEvent<E>[] = [];
  /** The current cluster, as indices into `out`. */
  let cluster: number[] = [];
  /** Per-column, the end-minute of the last event placed in it — within the current cluster. */
  let columnEnds: number[] = [];

  const closeCluster = () => {
    const width = columnEnds.length;
    for (const i of cluster) {
      const positioned = out[i];
      if (positioned) positioned.columns = width;
    }
    cluster = [];
    columnEnds = [];
  };

  for (const event of sorted) {
    const raw = { start: instantToWindowMinutes(event.start, cfg), end: instantToWindowMinutes(event.end, cfg) };
    // Entirely outside the window → not rendered at all (and `clampToHours` warns about it).
    if (raw.end <= 0 || raw.start >= total) {
      clampToHours(raw, cfg, event.id);
      continue;
    }
    const { start, end } = clampToHours(raw, cfg, event.id);

    // A cluster ends the moment nothing in it is still open at this event's start. Note `<=`: an
    // event starting exactly when every open one ended begins a NEW cluster, which is the
    // touching-is-not-overlapping rule.
    if (cluster.length > 0 && columnEnds.every((columnEnd) => columnEnd <= start)) closeCluster();

    let column = columnEnds.findIndex((columnEnd) => columnEnd <= start);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(end);
    } else {
      columnEnds[column] = end;
    }

    cluster.push(out.length);
    out.push({ event, startMinutes: start, endMinutes: end, column, columns: 1, dayKey: columnKey });
  }
  closeCluster();

  return out;
}

/**
 * Multi-day and all-day events → **per-week-row segments in vertical lanes**.
 *
 * The fiddliest function here, and it serves **two** consumers — month view's spanning bars and
 * week/day's all-day row — so a bug shows up in two places at once. Three jobs:
 *
 * 1. **Split by row.** An event spanning Tue → next Mon becomes two segments, one per week row, so a
 *    bar is one element per row rather than N day-chips. `isStart`/`isEnd` record which segment holds
 *    the event's real ends, so the view knows which corner to round and which to give a chevron.
 * 2. **Assign lanes.** Within a row, a segment takes the lowest lane no overlapping segment holds, so
 *    bars stack instead of colliding.
 * 3. **Overflow.** Segments past `laneBudget` are dropped from `segments` and counted per day in
 *    `overflow` (with the events themselves in `hidden`), which is what month view's "+N more"
 *    popover renders. Silently hiding them would make the month view lie.
 *
 * `end` is treated as **exclusive**: an event ending at midnight covers the day before, not a sliver
 * of the next one. Without that, every all-day event would draw one day too wide.
 */
export function laneMultiDay<E extends CalendarEvent>(
  events: readonly E[],
  rows: readonly (readonly CalendarDay[])[],
  cfg: CalendarConfig,
  laneBudget = Infinity
): LaneResult<E> {
  const segments: LaneSegment<E>[] = [];
  const overflow = new Map<string, number>();
  const hidden = new Map<string, E[]>();
  let maxLane = -1;

  // Only events that need a bar: all-day, or timed but spanning a day boundary.
  const spanning = [...events]
    .filter((e) => {
      if (e.allDay === true) return true;
      return dayKey(e.start, cfg.timeZone) !== dayKey(exclusiveEnd(e, cfg), cfg.timeZone);
    })
    // eslint-disable-next-line unicorn/no-array-sort -- see the note on `packOverlaps`'s sort.
    .sort(byStartThenEndThenId);

  for (const [rowIndex, row] of rows.entries()) {
    // The per-row work is its own function so its early-outs are plain `return`s: a `continue`
    // inside a nested loop is what `unicorn/no-break-in-nested-loop` objects to, and it is right —
    // three of them in one body made the lane/overflow branches genuinely hard to follow.
    maxLane = Math.max(maxLane, placeRow(row, rowIndex, spanning, cfg, laneBudget, segments, overflow, hidden));
  }

  return { segments, overflow, hidden, maxLane };
}

/**
 * Place every spanning event into ONE week row, appending to the shared accumulators.
 *
 * Extracted from {@link laneMultiDay} so each early-out is a `return` rather than a `continue` from
 * inside a nested loop. Returns the highest lane it used, or `-1` if it placed nothing.
 */
function placeRow<E extends CalendarEvent>(
  row: readonly CalendarDay[],
  rowIndex: number,
  spanning: readonly E[],
  cfg: CalendarConfig,
  laneBudget: number,
  segments: LaneSegment<E>[],
  overflow: Map<string, number>,
  hidden: Map<string, E[]>
): number {
  const first = row[0];
  const last = row.at(-1);
  if (!first || !last) return -1;
  const rowStart = first.date;
  const rowEndExclusive = addDaysIn(last.date, cfg.timeZone, 1);

  /** Per lane, the exclusive day-index the lane is free from — within THIS row. */
  const laneFreeFrom: number[] = [];
  let maxLane = -1;

  for (const event of spanning) {
    const placed = placeEvent(event, row, rowIndex, rowStart, rowEndExclusive, laneFreeFrom, cfg, laneBudget, segments, overflow, hidden);
    if (placed !== null) maxLane = Math.max(maxLane, placed);
  }
  return maxLane;
}

/** One event in one row: `null` when it does not intersect the row or went to overflow. */
function placeEvent<E extends CalendarEvent>(
  event: E,
  row: readonly CalendarDay[],
  rowIndex: number,
  rowStart: Date,
  rowEndExclusive: Date,
  laneFreeFrom: number[],
  cfg: CalendarConfig,
  laneBudget: number,
  segments: LaneSegment<E>[],
  overflow: Map<string, number>,
  hidden: Map<string, E[]>
): number | null {
  const eventStart = startOfDayIn(event.start, cfg.timeZone);
  const eventEnd = startOfDayIn(exclusiveEnd(event, cfg), cfg.timeZone);
  if (eventEnd < rowStart || eventStart >= rowEndExclusive) return null;

  // `Math.max` on Dates yields a NUMBER — an autofix did exactly that here once.
  const clippedStart = eventStart.getTime() >= rowStart.getTime() ? eventStart : rowStart;
  const clippedEnd = eventEnd >= rowEndExclusive ? addDaysIn(rowEndExclusive, cfg.timeZone, -1) : eventEnd;

  const dayIndex = Math.max(0, differenceInDaysIn(clippedStart, rowStart, cfg.timeZone));
  const span = Math.max(1, differenceInDaysIn(clippedEnd, clippedStart, cfg.timeZone) + 1);

  let lane = laneFreeFrom.findIndex((freeFrom) => freeFrom <= dayIndex);
  if (lane === -1) lane = laneFreeFrom.length;
  laneFreeFrom[lane] = dayIndex + span;

  if (lane >= laneBudget) {
    // Over budget: count it against every day it would have covered, so each cell's "+N more" is
    // honest about that cell rather than about the whole row.
    for (let i = dayIndex; i < Math.min(row.length, dayIndex + span); i += 1) {
      const cell = row[i];
      if (cell) {
        overflow.set(cell.key, (overflow.get(cell.key) ?? 0) + 1);
        const list = hidden.get(cell.key);
        if (list) list.push(event);
        else hidden.set(cell.key, [event]);
      }
    }
    return null;
  }

  segments.push({ event, rowIndex, dayIndex, span, lane, isStart: eventStart >= rowStart, isEnd: eventEnd < rowEndExclusive });
  return lane;
}

/**
 * An event's **exclusive** end, normalised.
 *
 * A zero-length or inverted event would otherwise vanish from every grid — `end <= start` makes the
 * intersection test false everywhere — so it is treated as covering its start day. Callers never see
 * an inverted range because `resizeDraft` swaps rather than inverts, but data arrives from an API too.
 */
function exclusiveEnd<E extends CalendarEvent>(event: E, cfg: CalendarConfig): Date {
  if (event.end.getTime() > event.start.getTime()) {
    // An all-day event ending exactly at midnight covers the day BEFORE — step back one ms so the
    // day bucketing lands on it. Without this every all-day bar is one day too wide.
    const end = event.end;
    const midnight = startOfDayIn(end, cfg.timeZone);
    return end.getTime() === midnight.getTime() ? new Date(end.getTime() - 1) : end;
  }
  return event.start;
}

/**
 * Bucket events by the calendar day they start on, for agenda view.
 *
 * Buckets by `dayKey` in the CONFIGURED zone, not by `startOfDay` in the runtime's — the difference
 * is a whole row of events landing on the wrong date whenever the two disagree.
 */
export function groupByDay<E extends CalendarEvent>(events: readonly E[], days: readonly CalendarDay[], cfg: CalendarConfig): DayGroup<E>[] {
  const buckets = new Map<string, E[]>();
  // eslint-disable-next-line unicorn/no-array-sort -- see the note on `packOverlaps`'s sort.
  for (const event of [...events].sort(byStartThenEndThenId)) {
    const key = dayKey(event.start, cfg.timeZone);
    const list = buckets.get(key);
    if (list) list.push(event);
    else buckets.set(key, [event]);
  }
  return days.map((d) => ({ key: d.key, date: d.date, events: buckets.get(d.key) ?? [] }));
}
