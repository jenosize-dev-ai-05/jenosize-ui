/**
 * The **grid** half of the date family's boundary — the conversions `DayGrid` and the two bare
 * calendars need, in one pure, unit-tested module.
 *
 * Two jobs:
 *
 * 1. **`DateRangeValue` ⇄ react-day-picker's `{ from, to }`** — the shape adaptation that keeps rdp's
 *    vocabulary inside `day-grid.tsx`.
 * 2. **The Buddhist-era formatters**, which are the WHOLE BE implementation: three of rdp's
 *    `formatters`/`labels` hooks cover the caption, the year dropdown and the accessible day name,
 *    so no component override is needed.
 *
 * Plus `toCalendarDate`, the normalizer every one of the four components runs its incoming value
 * through.
 *
 * **The other half stayed put.** `src/components/date-picker/adapter.ts` keeps everything facing
 * `<DateInput>` — `toDateInputValue`, `fromDateInputValue`, `toDateInputBound`, `formatDateValue`,
 * the `format` derivation and its dev-warn — because that half is the only one needing
 * `date-input/date-utils`' `fromISO` / `parseFormat`, and dragging a 527-line segment parser into
 * every calendar-only bundle would buy nothing. It re-exports this module's names so the picker
 * family (and `adapter.test.ts`) still has one import site.
 *
 * Lives in `src/lib/` for the reason `day-grid.tsx` does: both component folders need it, and
 * `scripts/build-graph.mjs` walks only `src/components/*`, so neither has to name the other.
 *
 * ## The `toISOString()` ban
 *
 * The single most important line in this family. Every value here is a calendar **date** held as
 * local midnight, so the wire form is `toWireDate(d)` = `format(d, "yyyy-MM-dd")`. At Bangkok's +07,
 * `new Date(2026, 7, 5).toISOString()` is `"2026-08-04T17:00:00.000Z"` — the field would read Aug 4
 * for a value the grid highlights as Aug 5. (The mirror rule applies to a calendar EVENT's
 * `start`/`end`, which are instants and REQUIRE `toISOString()`; `src/lib/date.ts` holds both as a
 * named pair for exactly this reason.)
 */
import { format as dfFormat, isValid, startOfDay } from "date-fns";

import { BE_OFFSET, type Era } from "./date";

import type { DateRangeValue } from "./date-types";
import type { Locale } from "date-fns";

/* ── 1. DateRangeValue ⇄ rdp's DateRange ───────────────────────────────────────────────────────── */

/** The rdp range shape, spelled STRUCTURALLY so this file never imports react-day-picker (the
 *  containment grep is the point). `day-grid.tsx` passes it straight through to `selected`. */
export interface RdpRange {
  from: Date | undefined;
  to?: Date | undefined;
}

/** `{ start, end }` → `{ from, to }`. `undefined` when there is no start, which is rdp's "nothing
 *  selected" — our `null` and its `undefined` are the same state spelled differently. */
export function toRdpRange(v: DateRangeValue | null | undefined): RdpRange | undefined {
  if (v == null || v.start == null) return undefined;
  return { from: v.start, to: v.end ?? undefined };
}

/** `{ from, to }` → `{ start, end }`. Total in both directions: a missing range is `{ start: null,
 *  end: null }`, so a caller's `onValueChange` always receives a `DateRangeValue` and never `null`. */
export function fromRdpRange(r: { from?: Date | undefined; to?: Date | undefined } | undefined): DateRangeValue {
  if (r == null) return { start: null, end: null };
  return { start: r.from ?? null, end: r.to ?? null };
}

/* ── 2. The era — the whole BE implementation ──────────────────────────────────────────────────── */

/**
 * The rdp `formatters` overrides that print a Buddhist-era year, or `undefined` for `"ce"` (so no
 * override is installed at all and rdp's own locale-aware defaults run).
 *
 * Only the printed glyphs move. Every emitted `Date` stays CE — exactly `DateInput`'s contract.
 *
 * Spelled structurally (a plain object of two functions) rather than as rdp's `Partial<Formatters>`,
 * because this file must not name react-day-picker.
 */
export function eraFormatters(era: Era, locale: Locale): { formatCaption: (month: Date) => string; formatYearDropdown: (year: Date) => string } | undefined {
  if (era === "ce") return undefined;
  return {
    formatCaption: (month: Date) => `${dfFormat(month, "LLLL", { locale })} ${month.getFullYear() + BE_OFFSET}`,
    // rdp v10 hands the year as a `Date`, not a number (v9 passed a number) — read it from the date.
    formatYearDropdown: (year: Date) => String(year.getFullYear() + BE_OFFSET),
  };
}

/**
 * The rdp `labels` overrides that put the Buddhist year in a day button's accessible name, plus the
 * month grid's own name. `undefined` for `"ce"`.
 *
 * Without this the caption reads พ.ศ. and the screen reader reads ค.ศ. — the two disagreeing on the
 * same cell, which is worse than either alone.
 */
export function eraLabels(era: Era, locale: Locale): { labelDayButton: (date: Date) => string; labelGrid: (date: Date) => string } | undefined {
  if (era === "ce") return undefined;
  return {
    labelDayButton: (date: Date) => `${dfFormat(date, "d LLLL", { locale })} ${date.getFullYear() + BE_OFFSET}`,
    labelGrid: (date: Date) => `${dfFormat(date, "LLLL", { locale })} ${date.getFullYear() + BE_OFFSET}`,
  };
}

/* ── the normalizer ───────────────────────────────────────────────────────────────────────────── */

/** Normalize a caller-supplied `Date` to local midnight — what "a calendar date" means here. Keeps a
 *  `value` that arrived with a clock (a server timestamp) from making `isSameDay` comparisons and the
 *  hidden input disagree with the grid. */
export function toCalendarDate(d: Date | null | undefined): Date | null {
  if (d == null || !isValid(d)) return null;
  return startOfDay(d);
}
