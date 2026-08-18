/**
 * The public type surface of the date family — `DateCalendar`, `DateRangeCalendar`, `DatePicker`,
 * `DateRangePicker`. No JSX here, so it can be imported by the adapter, the class map and the docs
 * tooling without pulling a component in.
 *
 * ## Why it lives in `src/lib/`
 *
 * The two grids ship from `src/components/date-calendar/` and the two pickers from
 * `src/components/date-picker/`, and both need this file. `src/lib/` is where that is expressible:
 * `scripts/build-graph.mjs` walks only `src/components/*`, so a module here is **invisible to the
 * dependency-graph gate** and neither component folder has to name the other. Be honest about what
 * that buys — it hides the edge from `graph.json`, it does not delete it. What it genuinely prevents
 * is the transitive closure: were this file to stay in `date-picker/`, a bare `<DateCalendar>` would
 * publish `popover`, `dialog`, `field`, `button` and `tooltip` in its `transitive` set. Same argument
 * as `src/lib/picker-draft.ts` and `src/lib/scroll-area.tsx`.
 *
 * ## The containment rule
 *
 * `react-day-picker` is the hidden engine (the same posture `use-table.ts` holds with TanStack and
 * `src/form/` holds with react-hook-form), and **only `src/lib/day-grid.tsx` may name it**:
 *
 * ```bash
 * grep -rn "react-day-picker" src/ --include='*.ts' --include='*.tsx' \
 *   | grep -v "src/lib/day-grid.tsx"
 * # must return nothing
 * ```
 *
 * So rdp's `DateRange` (`{ from, to }`) never leaves that file: our range is {@link DateRangeValue}
 * with `start`/`end`, matching every other range concept in the library, adapted at the boundary
 * (`day-grid-adapter.ts`).
 *
 * ## One `Date`, two meanings — and only one of them here
 *
 * Every value in this family is a **calendar date** held as local midnight, so the wire form is
 * `toWireDate(d)` (`"YYYY-MM-DD"`) and **`toISOString()` is banned**: at Bangkok's +07,
 * `new Date(2026, 7, 5).toISOString()` is `"2026-08-04T17:00:00.000Z"` and renders the day before.
 * The mirror rule holds for a calendar EVENT's `start`/`end`, which are instants and therefore
 * REQUIRE `toISOString()` — see `src/lib/date.ts`'s header for the full table. Same `Date` type,
 * opposite serializers, decided by what the value means.
 */
import type { Era, WeekStart } from "./date";
import type { DatePickerLabels } from "../components/date-picker/labels";
import type { Locale } from "date-fns";

/** Re-exported, not redeclared: the Buddhist-era offset and its type have ONE home
 *  (`date-input/date-utils.ts`, reached through `./date`), and the two families must not drift on
 *  what `"be"` means. */
export { type Era, type WeekStart } from "./date";

/**
 * A date range as the library spells it — `start` / `end`.
 *
 * The members are nullable rather than the range itself being `| null` because a half-open range is
 * a real state (the first click of a two-click selection) and so is "all time"
 * (`{ start: null, end: null }`, which is what the `All time` preset resolves to).
 */
export interface DateRangeValue {
  start: Date | null;
  end: Date | null;
}

/** Grid density. `sm` 32px cells · **`md` 40px (default)** · `lg` 44px. */
export type DateCalendarSize = "sm" | "md" | "lg";

/**
 * Every prop shared by all four components.
 *
 * Note `disabledDates`, not `disabled`: `disabled` is already the library-wide "this control is
 * inert" boolean, which the two pickers need for their field. Two meanings on one name is how a
 * prop becomes unreadable.
 */
export interface DateCommonProps {
  /** Earliest selectable date (inclusive). Days before it render disabled **and** navigation stops
   *  at its month — both halves matter, or a user reaches a month where every day is dead. */
  min?: Date;
  /** Latest selectable date (inclusive). Same pair of effects as {@link min}. */
  max?: Date;
  /** Individual days to disable beyond {@link min}/{@link max} — blackout dates as an array, or a
   *  predicate for a rule (`(d) => d.getDay() === 0 || d.getDay() === 6` for weekends). */
  disabledDates?: readonly Date[] | ((date: Date) => boolean);
  /** date-fns locale driving the weekday names, the month caption and the printed formats. It does
   *  **not** drive the week start; that is {@link weekStartsOn}.
   *  `import { th } from "date-fns/locale"`. @default enUS */
  locale?: Locale;
  /** Which day the grid's first column is. `"locale"` defers to the date-fns locale's own week start
   *  (Sunday for `enUS`, `ja` and `th`; Monday for `enGB` and `de`). @default "monday" */
  weekStartsOn?: WeekStart;
  /** Year era shown in the caption, the year dropdown and the typed row: `"ce"` (ค.ศ.) or `"be"`
   *  (พ.ศ. = ค.ศ. + 543). **Display only** — emitted values are always CE, exactly `DateInput`'s
   *  contract. @default "ce" */
  era?: Era;
  /** Cell size / type scale. @default "md" */
  size?: DateCalendarSize;
  /** Month shown when nothing is selected. @default today */
  defaultMonth?: Date;
  /** Override the picker family's own copy — the trigger names, the two typed-row labels, the
   *  confirm footer's buttons, and what `placeholder` defaults to. ONE scope for `DatePicker`,
   *  `DateRangePicker` and both standalone calendars. Merges under
   *  `<JenosizeUIProvider labels={{ datePicker }}>`; see `docs/i18n-policy.md`. */
  labels?: DatePickerLabels;
  /** Layout/spacing only, merged via `cn()`. Never restyles a cell. */
  className?: string;
}
