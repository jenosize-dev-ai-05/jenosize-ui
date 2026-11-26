/**
 * The **picker** half of the date family's boundary — every `<DateInput>`-facing conversion, in one
 * pure, unit-tested file.
 *
 * Two jobs:
 *
 * 1. **`Date` ⇄ the ISO string `<DateInput>` speaks**, for the picker's typed row.
 * 2. **Format derivation** — `format`'s default computed from `dateInputFormat`, plus the dev warning
 *    for the one way the two can disagree.
 *
 * The GRID half — the rdp shape adaptation, the era formatters and `toCalendarDate` — moved to
 * `src/lib/day-grid-adapter.ts`; see the stub at the bottom of this file. What stayed is what needs
 * `date-input/date-utils`' `fromISO` / `parseFormat`, which is the whole reason the split is here and
 * not elsewhere.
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
import { format as dfFormat, isValid } from "date-fns";

import { toWireDate } from "../../lib/date";
import { devWarn } from "../../lib/dev-warn";
import { BE_OFFSET, type Era, fromISO, parseFormat } from "../date-input/date-utils";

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
 *
 * `null` too for a day the calendar does not have (`2027-02-29`, `2026-04-31`). The `Date` constructor
 * does not reject those — it ROLLS them forward into the next month, and the result is a perfectly
 * valid Mar 1 — so the only honest check is reading the fields back. And the year goes in through
 * `setFullYear`, never the constructor: `new Date(2, 1, 29)` is 1902, because the constructor maps
 * 0–99 to 1900–1999.
 */
export function fromDateInputValue(iso: string | null | undefined): Date | null {
  if (iso == null || iso === "") return null;
  const parts = fromISO(iso);
  if (parts.year == null || parts.month == null || parts.day == null) return null;
  const d = new Date(2000, 0, 1, parts.hour ?? 0, parts.minute ?? 0, parts.second ?? 0, 0);
  d.setFullYear(parts.year, parts.month - 1, parts.day);
  if (!isValid(d)) return null;
  return d.getFullYear() === parts.year && d.getMonth() === parts.month - 1 && d.getDate() === parts.day ? d : null;
}

/** A `Date` bound → the ISO date string `<DateInput>`'s `min`/`max` take. Same local-fields rule. */
export function toDateInputBound(d: Date | undefined): string | undefined {
  return d == null || !isValid(d) ? undefined : toWireDate(d);
}

/* ── 2. Format derivation, and its tripwire ────────────────────────────────────────────────────── */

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

/** The canonical value the picker's hidden form input posts. LOCAL midnight, never `toISOString()`. */
export function toFormValue(d: Date | null, hasTime: boolean): string {
  if (d == null) return "";
  return toDateInputValue(d, hasTime) ?? "";
}

/* ── the grid boundary ─────────────────────────────────────────────────────────────────────────── */

/* MOVED to `src/lib/day-grid-adapter.ts` — the rdp shape adaptation, the era formatters and the
 * local-midnight normalizer belong with `DayGrid` itself, and both `date-calendar/` and this folder
 * need them without either naming the other. What stayed above is the `<DateInput>` half, the only
 * half that needs `date-input/date-utils`' `fromISO` / `parseFormat`. Re-exported so this file stays
 * the picker family's one import site — and so `adapter.test.ts` keeps its single `from "./adapter"`. */
export { eraFormatters, eraLabels, fromRdpRange, toCalendarDate, toRdpRange, type RdpRange } from "../../lib/day-grid-adapter";
