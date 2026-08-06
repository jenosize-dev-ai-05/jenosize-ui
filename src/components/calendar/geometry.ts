/**
 * **Pure** calendar geometry — grids, slots, snapping, and the three drag drafts.
 *
 * Two rules hold for every function in this file, and they are what make the whole component
 * testable:
 *
 * 1. **No DOM.** A function that needs a box takes a {@link Rect} as an *argument*.
 *    `getBoundingClientRect()` returns all zeros in jsdom, so a function that called it could only
 *    ever be verified in a real browser.
 * 2. **No React.** No hooks, no elements — just values in, values out.
 *
 * And two rules about the values themselves:
 *
 * - **Snap in MINUTES, derive pixels.** Never the reverse. That inversion is the entire reason no drag
 *   library was adopted (`src/lib/drag.ts` explains it at length): a library that snaps the visual
 *   transform leaves the domain value to be computed a second time, in different units, in another
 *   file, and the two must agree.
 * - **Every calendar step happens in `cfg.timeZone`**, through the zoned helpers in `src/lib/date.ts`
 *   — never through bare date-fns. Plain `startOfWeek(focused)` computes in the RUNTIME's zone while
 *   `dayKey` reads in the configured one, so a week starting Sunday Aug 2 came out keyed
 *   `"2026-08-01"`. Cell counts were right, which is why it took a key assertion to see it.
 */
import {
  addDaysIn,
  addMonthsIn,
  dayKey,
  differenceInDaysIn,
  laterOf,
  minutesFromMidnight,
  monthOf,
  startOfDayIn,
  startOfLastDayOfMonthIn,
  startOfMonthIn,
  startOfWeekIn,
} from "../../lib/date";
import { devWarn } from "../../lib/dev-warn";
import { snapToStep } from "../../lib/drag";

import type { CalendarConfig, CalendarDay, CalendarEvent, CalendarView, Rect, ResizeEdge } from "./types";

/** Month view is **always 6 rows**, so navigating a 5-row month → a 6-row one never jumps the height. */
export const MONTH_ROWS = 6;
export const DAYS_PER_WEEK = 7;

/** Minutes in the visible window. Not always `24 * 60` — `hours` narrows it. */
export function windowMinutes(cfg: CalendarConfig): number {
  const [from, to] = cfg.hours;
  return (to - from) * 60;
}

/** How many `slotDuration` rows the window draws. */
export function slotCount(cfg: CalendarConfig): number {
  return Math.round(windowMinutes(cfg) / cfg.slotDuration);
}

/** Build one {@link CalendarDay} from the instant of its local midnight in the configured zone. */
function day(midnight: Date, cfg: CalendarConfig, monthAnchor: Date | null): CalendarDay {
  const key = dayKey(midnight, cfg.timeZone);
  let outside = false;
  if (monthAnchor !== null) {
    const cell = monthOf(midnight, cfg.timeZone);
    const anchor = monthOf(monthAnchor, cfg.timeZone);
    outside = cell.month !== anchor.month || cell.year !== anchor.year;
  }
  return { key, date: midnight, outside, today: key === dayKey(cfg.now, cfg.timeZone) };
}

/**
 * The month grid: **6 × 7**, always, from `cfg.weekStartsOn`.
 *
 * The fixed row count is deliberate. A month can span 4, 5 or 6 week rows, so a grid that sized to
 * its content would change height as you navigate — the cells jump under the pointer mid-click.
 * Padding to 6 costs one extra row of outside days in the common case and buys a stable box.
 */
export function monthGrid(month: Date, cfg: CalendarConfig): CalendarDay[][] {
  const first = startOfWeekIn(startOfMonthIn(month, cfg.timeZone), cfg.timeZone, cfg.locale, cfg.weekStartsOn);
  const rows: CalendarDay[][] = [];
  for (let r = 0; r < MONTH_ROWS; r += 1) {
    const row: CalendarDay[] = [];
    for (let c = 0; c < DAYS_PER_WEEK; c += 1) {
      row.push(day(addDaysIn(first, cfg.timeZone, r * DAYS_PER_WEEK + c), cfg, month));
    }
    rows.push(row);
  }
  return rows;
}

/** The 7 days of `focused`'s week, from `cfg.weekStartsOn`. */
export function weekDays(focused: Date, cfg: CalendarConfig): CalendarDay[] {
  const first = startOfWeekIn(focused, cfg.timeZone, cfg.locale, cfg.weekStartsOn);
  return Array.from({ length: DAYS_PER_WEEK }, (_, i) => day(addDaysIn(first, cfg.timeZone, i), cfg, null));
}

/** The single day of day view — an array of 1, so week/day share one code path. */
export function dayColumns(focused: Date, cfg: CalendarConfig): CalendarDay[] {
  return [day(startOfDayIn(focused, cfg.timeZone), cfg, null)];
}

/** The days a view shows, in order. Month is flattened; agenda lists its week. */
export function viewDays(view: CalendarView, focused: Date, cfg: CalendarConfig): CalendarDay[] {
  switch (view) {
    case "month": {
      return monthGrid(focused, cfg).flat();
    }
    case "week":
    case "agenda": {
      return weekDays(focused, cfg);
    }
    case "day": {
      return dayColumns(focused, cfg);
    }
  }
}

/**
 * The instant range a view covers — what `visibleEvents` filters by and what the period label reads.
 *
 * `end` is **exclusive**: the instant of midnight after the last visible day. A half-open range is
 * what makes the overlap test (`event.start < end && event.end > start`) correct for an event that
 * ends exactly at midnight, which would otherwise appear in two views at once.
 */
export function visibleRange(view: CalendarView, focused: Date, cfg: CalendarConfig): { start: Date; end: Date } {
  const days = viewDays(view, focused, cfg);
  const first = days[0];
  const last = days.at(-1);
  // A view always has at least one day, but `noUncheckedIndexedAccess` cannot know that.
  if (!first || !last) {
    const only = startOfDayIn(focused, cfg.timeZone);
    return { start: only, end: addDaysIn(only, cfg.timeZone, 1) };
  }
  return { start: first.date, end: addDaysIn(last.date, cfg.timeZone, 1) };
}

/** Step the focused date by one view-unit, in the configured zone. */
export function step(view: CalendarView, focused: Date, delta: 1 | -1, cfg: CalendarConfig): Date {
  switch (view) {
    case "month": {
      return addMonthsIn(focused, cfg.timeZone, delta);
    }
    case "week":
    case "agenda": {
      return addDaysIn(focused, cfg.timeZone, delta * DAYS_PER_WEEK);
    }
    case "day": {
      return addDaysIn(focused, cfg.timeZone, delta);
    }
  }
}

/** The month grid's full span, including the outside days of the 6-row pad. */
export function monthGridRange(month: Date, cfg: CalendarConfig): { start: Date; end: Date } {
  const first = startOfWeekIn(startOfMonthIn(month, cfg.timeZone), cfg.timeZone, cfg.locale, cfg.weekStartsOn);
  const naturalLast = startOfLastDayOfMonthIn(month, cfg.timeZone);
  const padded = addDaysIn(first, cfg.timeZone, MONTH_ROWS * DAYS_PER_WEEK - 1);
  // The 6-row pad usually reaches past the month's own last day, but not for a 6-row February.
  // `laterOf`, never `Math.max`: that returns a NUMBER for two Dates, and the autofixer has reached
  // for it twice. See the note on `laterOf` in `src/lib/date.ts`.
  const last = laterOf(padded, naturalLast);
  return { start: first, end: addDaysIn(last, cfg.timeZone, 1) };
}

/* -------------------------------------------------------------------------- */
/*  Point ⇄ time — the rect is always an ARGUMENT                              */
/* -------------------------------------------------------------------------- */

/**
 * A viewport `y` → minutes from the window start, **clamped** to the window.
 *
 * Clamping rather than warning here is right: a pointer above or below the grid during a drag is an
 * ordinary part of the gesture (that is what autoscroll is for), not a caller mistake. The value
 * returned is unsnapped — {@link snapMinutes} is a separate step so a caller can snap once, at the
 * end, in minutes.
 */
export function slotFromPoint(y: number, rect: Rect, cfg: CalendarConfig): number {
  if (rect.height <= 0) return 0;
  const total = windowMinutes(cfg);
  const ratio = (y - rect.top) / rect.height;
  return Math.max(0, Math.min(total, ratio * total));
}

/** A viewport `x` → day-column index, clamped to `[0, dayCount - 1]`. */
export function dayFromPoint(x: number, rect: Rect, dayCount: number): number {
  if (dayCount <= 0 || rect.width <= 0) return 0;
  const ratio = (x - rect.left) / rect.width;
  return Math.max(0, Math.min(dayCount - 1, Math.floor(ratio * dayCount)));
}

/** **The one snap, in minutes.** Wraps `snapToStep` from the shared drag layer. */
export function snapMinutes(minutes: number, cfg: CalendarConfig): number {
  return snapToStep(minutes, cfg.slotDuration);
}

/** Minutes from the window start → a pixel offset within `rect`. Pixels are **derived**, never the source. */
export function minutesToOffset(minutes: number, rect: Rect, cfg: CalendarConfig): number {
  const total = windowMinutes(cfg);
  if (total <= 0) return 0;
  return (minutes / total) * rect.height;
}

/** An instant → minutes from the window start, in the configured zone. May be negative or past the end. */
export function instantToWindowMinutes(instant: Date, cfg: CalendarConfig): number {
  return minutesFromMidnight(instant, cfg.timeZone) - cfg.hours[0] * 60;
}

/**
 * Clamp an event's minute range into the visible window, and **warn** when it falls outside.
 *
 * A `hours: [8, 18]` window with an 06:00 event is a caller mistake: the event exists and cannot be
 * seen. The clamp keeps the render sane, and the warning is what stops the clamp from *hiding* the
 * mistake — AGENTS §4's rule verbatim. `key` de-dupes so the warning fires once per event, not once
 * per render.
 */
const warnedOutside = new Set<string>();

export function clampToHours(range: { start: number; end: number }, cfg: CalendarConfig, key?: string): { start: number; end: number } {
  const total = windowMinutes(cfg);
  const outside = range.end <= 0 || range.start >= total;
  const partly = range.start < 0 || range.end > total;
  if ((outside || partly) && key != null && !warnedOutside.has(key)) {
    warnedOutside.add(key);
    const [from, to] = cfg.hours;
    devWarn(
      `<Calendar> event "${key}" falls ${outside ? "entirely" : "partly"} outside the visible \`hours\` window [${from}, ${to}] — ` +
        `it is ${outside ? "not rendered" : "clipped"}. Widen \`hours\` or move the event.`
    );
  }
  return { start: Math.max(0, Math.min(total, range.start)), end: Math.max(0, Math.min(total, range.end)) };
}

/** Test-only: forget which events have already warned, so a test can assert the warning fires. */
export function resetHoursWarnings(): void {
  warnedOutside.clear();
}

/**
 * The now-line's pixel offset, or `null` when it should not draw.
 *
 * `null` in two cases, both real: `now` is outside the `hours` window (a 22:00 "now" under
 * `hours: [8, 18]`), or outside the visible date range (you navigated to next month).
 */
export function nowOffset(cfg: CalendarConfig, rect: Rect, visibleDays: readonly CalendarDay[]): number | null {
  const todayKey = dayKey(cfg.now, cfg.timeZone);
  if (visibleDays.every((d) => d.key !== todayKey)) return null;
  const minutes = instantToWindowMinutes(cfg.now, cfg);
  if (minutes < 0 || minutes > windowMinutes(cfg)) return null;
  return minutesToOffset(minutes, rect, cfg);
}

/**
 * The scrollport box `initialScrollTop` needs. Three numbers the view measures and hands in, so the
 * arithmetic stays pure.
 */
export interface ScrollBox {
  /** The scroller's `clientHeight` — how much is on screen at once. */
  viewportHeight: number;
  /** The scroller's `scrollHeight` — the all-day row PLUS the time grid, not the grid alone. */
  contentHeight: number;
  /**
   * The time grid's own top, in the scroller's content coordinates. **Not zero:** the all-day row
   * scrolls above the grid, and it grows with the number of all-day lanes. Ignoring it pushed the
   * line a whole all-day-row lower than asked for, so a week with several stacked all-day events in
   * a short box drifted it back toward the fold.
   */
  gridTop: number;
}

/**
 * Where the time grid's scrollport **opens**, in pixels.
 *
 * The now-line when there is one, parked a third of the way down so the next couple of hours are in
 * view; otherwise the window's own start, or 08:00 on the default `[0, 24]` window (a full-day grid
 * opened at midnight shows nothing but empty night).
 *
 * **Opening on the line is the whole point.** A bounded grid — the shape week and day view are
 * documented to want — is routinely shorter than its content: a 10-hour window at `md` is 800px of
 * grid inside a ~350px box, so a mid-afternoon now-line sat ~200px below the fold and was never
 * seen. Drawing a rule nobody scrolls to is the same as not drawing it.
 *
 * Deterministic despite the name: `cfg.now` is a config value, and a story/test/SSR render is
 * required to pin it. Only an unpinned `now` moves, and then only for a caller who asked for the
 * live clock.
 *
 * @param nowPx `nowOffset(…)`'s result — an offset within the GRID, `null` when no line is drawn.
 */
export function initialScrollTop(nowPx: number | null, box: ScrollBox, cfg: CalendarConfig, slotHeight: number): number {
  const { viewportHeight, contentHeight, gridTop } = box;
  const target =
    nowPx !== null
      ? gridTop + nowPx - viewportHeight / 3
      : // No line: the window's own start. `gridTop` applies here too — the offset is measured from
        // the grid's first row, not from the top of the all-day row above it.
        gridTop + ((cfg.hours[0] === 0 ? 8 : cfg.hours[0]) - cfg.hours[0]) * 60 * (slotHeight / cfg.slotDuration);
  // Both bounds bite: without the upper one a 23:00 line asks to scroll past the content's end,
  // without the lower one an 08:30 line asks for a negative offset.
  return Math.max(0, Math.min(target, contentHeight - viewportHeight));
}

/* -------------------------------------------------------------------------- */
/*  The three gestures, as pure functions                                     */
/* -------------------------------------------------------------------------- */

/**
 * **Move**: shift an event by whole days ＋ snapped minutes, **preserving its duration**.
 *
 * An all-day event moves by whole days only — its minutes are meaningless, and letting a vertical
 * drag nudge them would turn a date range back into an instant range.
 */
export function moveDraft<E extends CalendarEvent>(event: E, delta: { days: number; minutes: number }, cfg: CalendarConfig): { start: Date; end: Date } {
  const minutes = event.allDay === true ? 0 : snapMinutes(delta.minutes, cfg);
  const duration = event.end.getTime() - event.start.getTime();
  const byDay = delta.days === 0 ? event.start : addDaysIn(event.start, cfg.timeZone, delta.days);
  const start = minutes === 0 ? byDay : new Date(byDay.getTime() + minutes * 60_000);
  return { start, end: new Date(start.getTime() + duration) };
}

/**
 * **Resize**: move one edge by snapped minutes, with a floor of one `slotDuration`.
 *
 * Dragging an edge **past** the opposite one **swaps** them rather than inverting the range: an
 * inverted range renders as a negative-height block, and every downstream consumer would then need
 * its own defensive `Math.min`. Normalising here means exactly one place knows about it. Note that a
 * swap can legitimately produce a range LONGER than the floor — the floor only bites when the edge
 * lands on or just short of the opposite one.
 */
export function resizeDraft<E extends CalendarEvent>(event: E, edge: ResizeEdge, deltaMinutes: number, cfg: CalendarConfig): { start: Date; end: Date } {
  const delta = snapMinutes(deltaMinutes, cfg) * 60_000;
  const floor = cfg.slotDuration * 60_000;
  let start = event.start.getTime();
  let end = event.end.getTime();

  if (edge === "start") {
    start += delta;
    if (start > end) [start, end] = [end, start];
    if (end - start < floor) start = end - floor;
  } else {
    end += delta;
    if (end < start) [start, end] = [end, start];
    if (end - start < floor) end = start + floor;
  }
  return { start: new Date(start), end: new Date(end) };
}

/**
 * **Create**: a sweep between an anchor and the current point, normalised.
 *
 * An upward sweep (current above anchor) yields the same range as the equivalent downward one — the
 * gesture's direction is not part of its meaning. Floors at one `slotDuration` so a click-and-twitch
 * still produces a usable slot rather than a zero-length one.
 */
export function createDraft(anchor: Date, current: Date, cfg: CalendarConfig): { start: Date; end: Date } {
  const a = anchor.getTime();
  const b = current.getTime();
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  const floor = cfg.slotDuration * 60_000;
  return { start: new Date(start), end: new Date(end - start < floor ? start + floor : end) };
}

/** Snap an instant to the nearest `slotDuration` boundary within its own day, in the configured zone. */
export function snapInstant(instant: Date, cfg: CalendarConfig): Date {
  const midnight = startOfDayIn(instant, cfg.timeZone).getTime();
  const minutes = (instant.getTime() - midnight) / 60_000;
  return new Date(midnight + snapMinutes(minutes, cfg) * 60_000);
}

/** The instant at `minutes` from the window start on `dayDate`, in the configured zone. */
export function windowMinutesToInstant(dayDate: Date, minutes: number, cfg: CalendarConfig): Date {
  const midnight = startOfDayIn(dayDate, cfg.timeZone).getTime();
  return new Date(midnight + (cfg.hours[0] * 60 + minutes) * 60_000);
}

/** Whole days between two day-cells, counted in the configured zone. */
export function dayDelta(from: Date, to: Date, cfg: CalendarConfig): number {
  return differenceInDaysIn(to, from, cfg.timeZone);
}
