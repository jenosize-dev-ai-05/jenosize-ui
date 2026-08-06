/**
 * The boundary of the date family — every conversion, in one pure, unit-tested file.
 *
 * Four jobs:
 *
 * 1. **`Date` ⇄ the ISO string `<DateInput>` speaks**, for the picker's typed row.
 * 2. **`DateRangeValue` ⇄ react-day-picker's `{ from, to }`** — the shape adaptation that keeps rdp's
 *    vocabulary inside `day-picker.tsx`.
 * 3. **The Buddhist-era formatters**, which are the WHOLE BE implementation: three of rdp's
 *    `formatters`/`labels` hooks cover the caption, the year dropdown and the accessible day name,
 *    so no component override is needed.
 * 4. **Format derivation** — `format`'s default computed from `dateInputFormat`, plus the dev warning
 *    for the one way the two can disagree.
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

import { toWireDate } from "../../lib/date";
import { devWarn } from "../../lib/dev-warn";
import { BE_OFFSET, type Era, fromISO, parseFormat } from "../date-input/date-utils";

import type { DateRangeValue } from "./types";
import type { Locale } from "date-fns";

/* ── 1. Date ⇄ the DateInput value ─────────────────────────────────────────────────────────────── */

/**
 * A `Date` → the canonical string `<DateInput>` speaks: `"YYYY-MM-DD"`, or `"YYYY-MM-DDTHH:mm"` when
 * the field has time segments.
 *
 * **Local fields, never `toISOString()`** — see the file header. `null` in, `null` out.
 */
export function toDateInputValue(d: Date | null | undefined, hasTime: boolean): string | null {
  if (d == null || !isValid(d)) return null;
  return dfFormat(d, hasTime ? "yyyy-MM-dd'T'HH:mm" : "yyyy-MM-dd");
}

/**
 * `<DateInput>`'s canonical string → a `Date`, at local midnight when the string carries no time.
 *
 * `null` for an incomplete field — which is what makes "typing a partial date does nothing to the
 * grid" fall out rather than needing a rule: `DateInput` emits `null` until every segment it renders
 * is filled, and this passes that through.
 */
export function fromDateInputValue(iso: string | null | undefined): Date | null {
  if (iso == null || iso === "") return null;
  const parts = fromISO(iso);
  if (parts.year == null || parts.month == null || parts.day == null) return null;
  const d = new Date(parts.year, parts.month - 1, parts.day, parts.hour ?? 0, parts.minute ?? 0, parts.second ?? 0, 0);
  return isValid(d) ? d : null;
}

/** A `Date` bound → the ISO date string `<DateInput>`'s `min`/`max` take. Same local-fields rule. */
export function toDateInputBound(d: Date | undefined): string | undefined {
  return d == null || !isValid(d) ? undefined : toWireDate(d);
}

/* ── 2. DateRangeValue ⇄ rdp's DateRange ───────────────────────────────────────────────────────── */

/** The rdp range shape, spelled STRUCTURALLY so this file never imports react-day-picker (the
 *  containment grep is the point). `day-picker.tsx` passes it straight through to `selected`. */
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

/* ── 3. The era — the whole BE implementation ──────────────────────────────────────────────────── */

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

/* ── 4. Format derivation, and its tripwire ────────────────────────────────────────────────────── */

/**
 * Does this **segment** format carry a time?
 *
 * Reads `parseFormat`'s validated structure, never a regex over the raw string: `format` is a closed
 * token table with a devWarn+fallback, so `hasTime` is a fact about a parsed field rather than a
 * guess about a string's shape. (That distinction is the whole reason deriving time presence from a
 * format string is legitimate here and was not for `separators?: string[]`.)
 */
export function hasTimeSegments(dateInputFormat: string): boolean {
  return parseFormat(dateInputFormat).hasTime;
}

/**
 * The default for `format` (the **display** tokens), derived from `dateInputFormat` (the **segment**
 * tokens) so the two cannot silently disagree about whether this picker has a time.
 *
 * `"MMM d, yyyy"`, plus `" HH:mm"` when the segment format carries time.
 */
export function defaultDisplayFormat(dateInputFormat: string): string {
  return hasTimeSegments(dateInputFormat) ? "MMM d, yyyy HH:mm" : "MMM d, yyyy";
}

/** Time tokens in the date-fns DISPLAY vocabulary — an hour token is what makes a format print a
 *  clock. `H`/`HH` (0–23), `h`/`hh` (1–12), `k`/`K`, plus `a`/`b`/`B` day-period markers. Quoted runs
 *  are stripped first, so `"yyyy-MM-dd'T'HH:mm"`'s `'T'` is not read as a token. */
const DISPLAY_TIME_TOKEN = /[HhKk]/;

/** Strip date-fns' quoted literals (`'T'`, `'at'`) so a letter inside one is never read as a token. */
function stripQuoted(pattern: string): string {
  return pattern.replaceAll(/'([^']*)'/g, "");
}

/** Does this **display** format print a time? */
export function displayFormatHasTime(format: string): boolean {
  return DISPLAY_TIME_TOKEN.test(stripQuoted(format));
}

/**
 * Warn when the two format props disagree about time.
 *
 * AGENTS §4 prescribes exactly this for a genuinely open string prop — "owes a dev-mode warning
 * wherever a bad value is otherwise absorbed silently". And it IS absorbed silently: a `format` that
 * prints `HH:mm` over a date-only `dateInputFormat` renders a trigger showing `00:00` that the
 * popover offers no way to change, which reads as a broken control rather than a mistyped prop.
 *
 * This is not the contradiction-policing smell §4 also names (a warning standing in for a union):
 * neither prop invented the other's state, and both are open by necessity — one is date-fns'
 * display vocabulary, the other our closed segment table. There is no union to collapse them into.
 */
export function warnFormatMismatch(component: string, format: string | undefined, dateInputFormat: string): void {
  if (format == null) return; // derived → cannot disagree
  const typed = hasTimeSegments(dateInputFormat);
  const printed = displayFormatHasTime(format);
  if (typed === printed) return;
  devWarn(
    printed
      ? `<${component}> \`format="${format}"\` prints a time, but \`dateInputFormat="${dateInputFormat}"\` has no time segment to type one — ` +
          `the trigger will show a time the popover cannot change. Add \`HH:mm\` to \`dateInputFormat\`, or drop it from \`format\`.`
      : `<${component}> \`dateInputFormat="${dateInputFormat}"\` types a time, but \`format="${format}"\` never prints one — ` +
          `the trigger will hide the value the user just typed. Add a time token to \`format\`, or drop it from \`dateInputFormat\`.`
  );
}

/* ── shared small helpers ──────────────────────────────────────────────────────────────────────── */

/** Year tokens in the date-fns display vocabulary: calendar year, local week-numbering year,
 *  ISO week-numbering year, extended year. A maximal run of one letter is one token. */
const YEAR_RUN = /([yYRu])\1*/g;

/**
 * Rewrite a display pattern so its YEAR token prints a literal Buddhist year, leaving every other
 * token alone.
 *
 * **The date itself is never shifted, and that is the point.** The obvious implementation — clone the
 * `Date`, `setFullYear(y + 543)`, format that — silently corrupts a leap day: 2024-02-29 shifts to
 * 2567, which is not a leap year, so the setter rolls it to Mar 1 and the trigger prints a date the
 * user never picked. Passing all three parts in one `setFullYear(y, m, d)` call does not help, because
 * Feb 29 is out of range in the target year either way. Substituting the year into the PATTERN has no
 * such failure mode: month and day are still read from the real date.
 *
 * Digits need no quoting — date-fns treats an unrecognised character as a literal, and no digit is a
 * token. A quoted run in the pattern (`d'th'`) is skipped, so a `y` inside one stays literal.
 */
function beYearPattern(pattern: string, ceYear: number): string {
  const beYear = ceYear + BE_OFFSET;
  return pattern
    .split(/('[^']*')/)
    .map((chunk, index) =>
      // Odd chunks are the captured quoted literals — pass them through untouched.
      index % 2 === 1 ? chunk : chunk.replaceAll(YEAR_RUN, (run) => (run.length === 2 ? String(beYear).slice(-2) : String(beYear).padStart(run.length, "0")))
    )
    .join("");
}

/** The printed trigger label for one date, era-shifted when needed.
 *
 *  The era cannot be a `format` token (พ.ศ. has none in date-fns' vocabulary), so `"be"` prints
 *  through {@link beYearPattern} — see its note for why the PATTERN moves and the date does not. */
export function formatDateValue(d: Date, pattern: string, locale: Locale, era: Era): string {
  return dfFormat(d, era === "be" ? beYearPattern(pattern, d.getFullYear()) : pattern, { locale });
}

/** Normalize a caller-supplied `Date` to local midnight — what "a calendar date" means here. Keeps a
 *  `value` that arrived with a clock (a server timestamp) from making `isSameDay` comparisons and the
 *  hidden input disagree with the grid. */
export function toCalendarDate(d: Date | null | undefined): Date | null {
  if (d == null || !isValid(d)) return null;
  return startOfDay(d);
}

/** The canonical value the picker's hidden form input posts. LOCAL midnight, never `toISOString()`. */
export function toFormValue(d: Date | null, hasTime: boolean): string {
  if (d == null) return "";
  return toDateInputValue(d, hasTime) ?? "";
}
