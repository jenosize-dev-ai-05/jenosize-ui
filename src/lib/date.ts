/**
 * The shared **date kernel** — timezone resolution, day bucketing, DST-aware arithmetic helpers, and
 * the two wire serializers.
 *
 * Lives in `src/lib/` beside `drag.ts` and `scrollport.ts` for the same reason those do: it is
 * invisible to the dependency-graph gate, so `Calendar` and a future date-picker can share a
 * foundation without either importing the other. `Era` / `BE_OFFSET` are **imported** from
 * `date-input/date-utils.ts` rather than redeclared, so the Buddhist-era offset has one home.
 *
 * ## The containment rule
 *
 * `TZDate` from `@date-fns/tz` is used **inside this file and nowhere else** — the same contract
 * `use-table.ts` holds with TanStack and `src/form/` holds with react-hook-form:
 *
 * ```bash
 * grep -rn "TZDate\|@date-fns/tz" src/ playground/ docs/ \
 *   --include='*.ts' --include='*.tsx' --include='*.md' | grep -v "src/lib/date.ts"
 * # must return nothing
 * ```
 *
 * Public values stay plain `Date` instants. A `TZDate` is a `Date` subclass whose *local* accessors
 * read in a fixed zone; letting one escape means a caller's `getHours()` silently answers in a zone
 * they never asked about, and `@date-fns/tz` is 1.x-but-young, so a swap should be one file.
 *
 * ## Two value semantics wearing one `Date` type
 *
 * The single most likely bug in anything built on this file. A `Date` is a UTC **instant**, but a
 * calendar carries two different meanings in that one type:
 *
 * | | an event's `start` | an ALL-DAY event's `start`, or a date picker's value |
 * |---|---|---|
 * | Means | an instant | a calendar **date** |
 * | Correct wire form | `toISOString()` | `format(d, "yyyy-MM-dd")` |
 * | The other one gives | — | `"2026-08-04T17:00Z"` → renders **Aug 4** 🔴 |
 *
 * Hence {@link toWireInstant} and {@link toWireDate} as a named pair, and `serializeEvent` (in
 * `components/calendar/serialize.ts`) choosing between them so a caller never has to.
 */
import { TZDate } from "@date-fns/tz";
import {
  addDays as dfAddDays,
  addMonths as dfAddMonths,
  differenceInCalendarDays as dfDifferenceInCalendarDays,
  endOfMonth as dfEndOfMonth,
  format as dfFormat,
  startOfDay as dfStartOfDay,
  startOfMonth as dfStartOfMonth,
  startOfWeek as dfStartOfWeek,
  type Day,
  type Locale,
} from "date-fns";

import { BE_OFFSET, type Era } from "../components/date-input/date-utils";

import { devWarn } from "./dev-warn";

/**
 * The runtime's IANA zone — **a real value, not an absence.**
 *
 * This is what makes `timeZone` default to something nameable instead of to "whatever the machine
 * happens to be", which is the difference between an SSR render that matches the client and one that
 * silently disagrees by a day.
 */
export function localTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Zones already validated, so a per-render `resolveTimeZone` costs one Map hit instead of building
 *  a throwaway `Intl.DateTimeFormat`. Also the memo that keeps the warning to once per bad value. */
const zoneCache = new Map<string, string>();

/**
 * Resolve and validate an IANA zone identifier, falling back to the local zone.
 *
 * A bad zone makes `Intl.DateTimeFormat` throw a `RangeError`, which would otherwise surface as a
 * blank calendar with a stack trace in the console and no hint about which prop caused it. Swallowing
 * it silently would be worse — AGENTS §4's tripwire rule verbatim: *a clamp hides the mistake; a
 * warning reports it.* So: warn once per distinct bad value, then fall back.
 */
export function resolveTimeZone(tz?: string): string {
  if (tz == null || tz === "") return localTimeZone();
  const cached = zoneCache.get(tz);
  if (cached !== undefined) return cached;
  let resolved: string;
  try {
    // Constructing with the zone is the only reliable validation; `Intl.supportedValuesOf`
    // ("timeZone") exists but omits the many legacy aliases engines still accept.
    resolved = new Intl.DateTimeFormat("en-US", { timeZone: tz }).resolvedOptions().timeZone;
  } catch {
    devWarn(`\`timeZone\` "${tz}" is not a valid IANA zone identifier — falling back to the local zone.`);
    resolved = localTimeZone();
  }
  zoneCache.set(tz, resolved);
  return resolved;
}

/**
 * The calendar **day** an instant falls on, in `tz`, as `"YYYY-MM-DD"`.
 *
 * The bucketing key for every grid: two instants land in the same cell iff their `dayKey`s match.
 * A string, not a `Date`, deliberately — it is a `Map` key and an equality test, and a `Date` is
 * neither (object identity) nor cheap to compare.
 */
export function dayKey(instant: Date, tz: string): string {
  return dfFormat(new TZDate(instant, tz), "yyyy-MM-dd");
}

/** Minutes since local midnight in `tz`. DST-aware, because the zoned clock is what it reads. */
export function minutesFromMidnight(instant: Date, tz: string): number {
  const zoned = new TZDate(instant, tz);
  return zoned.getHours() * 60 + zoned.getMinutes();
}

/** The instant of local midnight on the day `instant` falls in, in `tz`. */
export function startOfDayIn(instant: Date, tz: string): Date {
  return new Date(dfStartOfDay(new TZDate(instant, tz)));
}

/**
 * How many hours a calendar day has in `tz`: **23 on spring-forward, 25 on fall-back, else 24.**
 *
 * The DST tell, and the reason nothing in this library advances a day with `+86_400_000`. Verified
 * against `America/New_York` 2026-03-08 (23) and 2026-11-01 (25).
 */
export function dayLength(day: Date, tz: string): 23 | 24 | 25 {
  const zoned = new TZDate(day, tz);
  const from = dfStartOfDay(zoned);
  const to = dfStartOfDay(dfAddDays(zoned, 1));
  const hours = Math.round((to.getTime() - from.getTime()) / 3_600_000);
  return hours === 23 || hours === 25 ? hours : 24;
}

/**
 * The earlier / later of two instants.
 *
 * Spelled out as named functions because `Math.min` / `Math.max` on two `Date`s silently yield a
 * NUMBER — and `unicorn/prefer-math-min-max` has now autofixed a `a <= b ? a : b` into exactly that
 * **twice** in this codebase (in `geometry.ts` and in `calendar/drag.ts`). `pnpm typecheck` caught both,
 * but the point of a named helper is that there is no ternary left for the autofixer to grab.
 */
export function earlierOf(a: Date, b: Date): Date {
  return a.getTime() <= b.getTime() ? a : b;
}

export function laterOf(a: Date, b: Date): Date {
  return a.getTime() >= b.getTime() ? a : b;
}

/* ── Week start ───────────────────────────────────────────────────────────────────────────────── */

/**
 * Which day a week grid starts on — **the house default is Monday**, in every locale.
 *
 * This deliberately does NOT default to the locale's own week start, and the reversal is worth
 * recording because the opposite rule shipped first ("the locale carries `weekStartsOn`, so there is
 * no second knob"). Two things broke it:
 *
 * 1. **Most locales are Sunday-start, and that is not what a work calendar wants.** CLDR puts
 *    `en-US`, `ja` **and `th`** on Sunday (`new Intl.Locale("th").weekInfo.firstDay === 7` — Thai wall
 *    calendars really do lead with อาทิตย์). So "follow the locale" meant "Sunday" for most of this
 *    library's users, and a Sunday column split their working week across two rows.
 * 2. **Language and layout are different questions.** Switching a UI to Thai should change the
 *    weekday NAMES; it should not silently reflow the grid. Tying the two together made the week
 *    start un-settable without also changing the language.
 *
 * `"locale"` hands the decision back for the app that genuinely wants it — an i18n product that
 * follows the user's language everywhere. It is a member rather than the default so that the common
 * case needs no prop and the deferral is a written choice.
 */
export type WeekStart = "locale" | "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

/** The house default, named once so `Calendar` and the date-picker family cannot drift apart. */
export const DEFAULT_WEEK_START = "monday" satisfies WeekStart;

/** The one table mapping a member to the behaviour derived from it (AGENTS §4 — named union). */
const WEEK_START_INDEX: Record<Exclude<WeekStart, "locale">, Day> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

/** The house default already resolved, for the callers that hand date-fns / rdp a raw `0`–`6`. */
export const DEFAULT_WEEK_START_INDEX: Day = WEEK_START_INDEX[DEFAULT_WEEK_START];

/**
 * Resolve a {@link WeekStart} to date-fns' / react-day-picker's `0`–`6`.
 *
 * `"locale"` reads `locale.options.weekStartsOn`, which is what date-fns itself would have used;
 * a locale that omits it falls back to `0`, matching date-fns' own default.
 */
export function weekStartIndex(weekStartsOn: WeekStart, locale: Locale): Day {
  return weekStartsOn === "locale" ? (locale.options?.weekStartsOn ?? 0) : WEEK_START_INDEX[weekStartsOn];
}

/* ── Zoned calendar arithmetic ────────────────────────────────────────────────────────────────────
 *
 * **Why these exist at all**, and it is the bug that produced them: a grid built with plain date-fns
 * (`startOfWeek(focused)`) computes in the RUNTIME's zone, and then bucketing those cells with
 * `dayKey(…, cfg.timeZone)` reads them in the CONFIGURED one. The two disagree for most of the day in
 * any zone off the runtime's, so a week starting Sunday Aug 2 was labelled `"2026-08-01"` — the grid
 * and its own keys, off by one, with every test that only checked cell COUNTS passing.
 *
 * So every calendar step happens in the configured zone and hands back the **instant of local
 * midnight** there. `dayKey` then matches by construction. Each returns a plain `Date`: a `TZDate`
 * escaping this file would mean a caller's `getHours()` silently answering in a zone they never asked
 * about. */

/** Local midnight of the week `instant` falls in, in `tz`, from the resolved week start. */
export function startOfWeekIn(instant: Date, tz: string, locale: Locale, weekStartsOn: WeekStart): Date {
  return new Date(dfStartOfWeek(new TZDate(instant, tz), { locale, weekStartsOn: weekStartIndex(weekStartsOn, locale) }));
}

/** Local midnight of the first day of `instant`'s month, in `tz`. */
export function startOfMonthIn(instant: Date, tz: string): Date {
  return new Date(dfStartOfMonth(new TZDate(instant, tz)));
}

/** Local midnight of the LAST day of `instant`'s month, in `tz`. */
export function startOfLastDayOfMonthIn(instant: Date, tz: string): Date {
  const zoned = new TZDate(instant, tz);
  return new Date(dfStartOfDay(dfEndOfMonth(zoned)));
}

/**
 * Add whole calendar days in `tz`, preserving the local clock across a DST transition.
 *
 * The reason nothing here uses `+86_400_000`: a spring-forward day is 23 hours and a fall-back day
 * 25, so millisecond math skips or repeats a day twice a year.
 */
export function addDaysIn(instant: Date, tz: string, amount: number): Date {
  return new Date(dfAddDays(new TZDate(instant, tz), amount));
}

/** Add whole calendar months in `tz`, clamping to the month's length (Jan 31 → Feb 28). */
export function addMonthsIn(instant: Date, tz: string, amount: number): Date {
  return new Date(dfAddMonths(new TZDate(instant, tz), amount));
}

/** Whole calendar days between two instants, as counted in `tz`. */
export function differenceInDaysIn(later: Date, earlier: Date, tz: string): number {
  return dfDifferenceInCalendarDays(new TZDate(later, tz), new TZDate(earlier, tz));
}

/** The month index (0–11) and full year an instant falls in, in `tz` — for the outside-day test. */
export function monthOf(instant: Date, tz: string): { month: number; year: number } {
  const zoned = new TZDate(instant, tz);
  return { month: zoned.getMonth(), year: zoned.getFullYear() };
}

/** `date-fns` `format`, evaluated on the zoned clock — for every label a calendar prints. */
export function formatIn(instant: Date, tz: string, pattern: string, locale: Locale): string {
  return dfFormat(new TZDate(instant, tz), pattern, { locale });
}

/** The weekday index (0 = Sunday) an instant falls on, in `tz`. */
export function weekdayIn(instant: Date, tz: string): number {
  return new TZDate(instant, tz).getDay();
}

/**
 * The year to PRINT for an era. `"be"` adds the Buddhist offset; `"ce"` is unchanged.
 *
 * Display only — exactly `DateInput`'s contract. Every emitted `Date`, every `visibleRange`, and
 * every serialized value stays CE; the era shifts the glyphs and nothing else.
 *
 * `tz` is not optional, and that is deliberate: this is the year a heading PRINTS, so it has to be
 * the year in the zone the grid is drawn in. An instant at 23:00 on Dec 31 is already next year in
 * Bangkok, and a heading reading the runtime's year would disagree with the cells under it.
 */
export function displayYear(d: Date, tz: string, era: Era): number {
  return monthOf(d, tz).year + (era === "be" ? BE_OFFSET : 0);
}

/**
 * An **instant** on the wire: `toISOString()`.
 *
 * Required for a timed event, and banned for a date-only value — see the table in this file's header.
 * Named rather than inlined so the choice between the two is a function call a reviewer can see.
 */
export function toWireInstant(d: Date): string {
  return d.toISOString();
}

/**
 * A **calendar date** on the wire: `"YYYY-MM-DD"`, from the date's own local fields.
 *
 * Deliberately reads the local calendar fields rather than UTC ones: an all-day event stored as local
 * midnight is `…T17:00Z` the previous day in Bangkok, so `toISOString().slice(0, 10)` would ship the
 * wrong date — which is the most-shipped bug in calendar products.
 */
export function toWireDate(d: Date): string {
  return dfFormat(d, "yyyy-MM-dd");
}

/** Re-exported, not redeclared — the Buddhist-era offset and its type have ONE home (see the header).
 *  `BE_OFFSET` rides along so `day-grid-adapter.ts` can print a BE year without naming `date-utils`
 *  itself: this file is already the one place in `src/lib/` that reaches into that folder. */
export { BE_OFFSET, type Era } from "../components/date-input/date-utils";
