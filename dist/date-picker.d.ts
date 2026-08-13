import * as React from 'react';
import { e as DatePickerLabels } from './labels-DPrh0se9.js';
import { W as WeekStart } from './date-vMJBKAFK.js';
import { E as Era } from './date-utils-7hTFTXNK.js';
import { Locale } from 'date-fns';
import { b as PopoverSide, P as PopoverAlign } from './shared-BYXJPnsN.js';

/**
 * The public type surface of the date family — `DateCalendar`, `DateRangeCalendar`, `DatePicker`,
 * `DateRangePicker`. No JSX here, so it can be imported by the adapter, the class map and the docs
 * tooling without pulling a component in.
 *
 * ## The containment rule
 *
 * `react-day-picker` is the hidden engine (the same posture `use-table.ts` holds with TanStack and
 * `src/form/` holds with react-hook-form), and **only `day-picker.tsx` may name it**:
 *
 * ```bash
 * grep -rn "react-day-picker" src/ --include='*.ts' --include='*.tsx' \
 *   | grep -v "src/components/date-picker/day-picker.tsx"
 * # must return nothing
 * ```
 *
 * So rdp's `DateRange` (`{ from, to }`) never leaves that file: our range is {@link DateRangeValue}
 * with `start`/`end`, matching every other range concept in the library, adapted at the boundary
 * (`adapter.ts`).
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

/**
 * A date range as the library spells it — `start` / `end`.
 *
 * The members are nullable rather than the range itself being `| null` because a half-open range is
 * a real state (the first click of a two-click selection) and so is "all time"
 * (`{ start: null, end: null }`, which is what the `All time` preset resolves to).
 */
interface DateRangeValue {
    start: Date | null;
    end: Date | null;
}
/** Grid density. `sm` 32px cells · **`md` 40px (default)** · `lg` 44px. */
type DateCalendarSize = "sm" | "md" | "lg";
/**
 * Every prop shared by all four components.
 *
 * Note `disabledDates`, not `disabled`: `disabled` is already the library-wide "this control is
 * inert" boolean, which the two pickers need for their field. Two meanings on one name is how a
 * prop becomes unreadable.
 */
interface DateCommonProps {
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

interface DateCalendarProps extends DateCommonProps {
    /** Controlled selection. `null` = nothing selected. */
    value?: Date | null;
    /** Uncontrolled initial selection. @default null */
    defaultValue?: Date | null;
    /** Fires on every day click — this grid is always instant. `null` when the selected day is clicked
     *  again, which clears it. The `Date` is always **local midnight**. */
    onValueChange?: (value: Date | null) => void;
    /** Accessible name for the grid container. @default "Calendar" */
    "aria-label"?: string;
}
declare function DateCalendar(props: DateCalendarProps): React.JSX.Element;
declare namespace DateCalendar {
    var displayName: string;
}

interface DateRangeCalendarProps extends DateCommonProps {
    /** Controlled selection. Both members nullable — `{ start, end: null }` is the half-open state
     *  after the first click, and `{ start: null, end: null }` is nothing selected. */
    value?: DateRangeValue | null;
    /** Uncontrolled initial selection. */
    defaultValue?: DateRangeValue | null;
    /** Fires on every day click. **Total** — never `null`; an empty selection is `{ start: null,
     *  end: null }`. Both `Date`s are local midnight. */
    onValueChange?: (value: DateRangeValue) => void;
    /** Months rendered side by side. @default 2 */
    months?: 1 | 2;
    /** Minimum nights a selectable range may span. A second click closer than this restarts the range
     *  from the clicked day rather than silently accepting a too-short stay. */
    minNights?: number;
    /** Maximum nights a selectable range may span. */
    maxNights?: number;
    /** Accessible name for the grid container. @default "Date range calendar" */
    "aria-label"?: string;
}
declare function DateRangeCalendar(props: DateRangeCalendarProps): React.JSX.Element;
declare namespace DateRangeCalendar {
    var displayName: string;
}

/** How a change reaches the caller. ONE union rather than two booleans: the "neither" state gets a
 *  name, the default is a real member, and there is no way to spell a contradiction. */
type DateCommit = "instant" | "confirm";
interface DatePickerProps extends DateCommonProps {
    /** Controlled selection. `null` = nothing selected. */
    value?: Date | null;
    /** Uncontrolled initial selection. @default null */
    defaultValue?: Date | null;
    /** Fires when the value COMMITS — on every grid click under `commit="instant"`, on Apply under
     *  `commit="confirm"`. The `Date` is always local midnight (plus the typed clock, if any). */
    onValueChange?: (value: Date | null) => void;
    /** The trigger's formatted label, in **date-fns** display tokens (`MMM`, `EEEE`, `do`, …).
     *  @default derived from `dateInputFormat` → `"MMM d, yyyy"` */
    format?: string;
    /** The popover's typed row, in the **segment** token table `<DateInput>` speaks
     *  (`yyyy MM dd HH hh a mm ss` only — `MMM` is not a segment). Also the single source for whether
     *  this picker has a TIME part. @default "MM/dd/yyyy" */
    dateInputFormat?: string;
    /** `"instant"` commits on each grid click and closes. `"confirm"` stages a draft and commits only on
     *  Apply, rendering the Cancel/Apply footer; Esc and outside-press then behave as Cancel.
     *  @default "instant" */
    commit?: DateCommit;
    /** Text shown in the trigger when there is no value. @default "Select date" */
    placeholder?: string;
    /** Side of the trigger the popover opens on. @default "bottom" */
    side?: PopoverSide;
    /** Alignment along that side. @default "start" */
    align?: PopoverAlign;
    /** Visible label (`Field.Label`), associated with the trigger via `aria-labelledby`. */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Marks the field required for form submission. @default false */
    required?: boolean;
    /** Suppress the visual required `*` while keeping `required` semantics. @default false */
    hideRequiredIndicator?: boolean;
    /** Error state: red edge + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A non-empty `error` also implies `invalid`. */
    error?: string;
    /** Disables the trigger; the popover cannot open. @default false */
    disabled?: boolean;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`w-56`). @default true */
    fullWidth?: boolean;
    /** Start slot: a **node** renders as an icon; a **string** as a muted text affix. */
    leading?: React.ReactNode;
    /** End slot: a node renders as an icon; a string as a muted text affix. Sits outside the trigger's
     *  own calendar glyph. */
    trailing?: React.ReactNode;
    /** Bordered/interactive segment flush to the START edge. @see InputAddon */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge (a "Today" button, a timezone select, …). */
    trailingAddon?: React.ReactNode;
    /** Name of the hidden ISO input, for uncontrolled form submission. */
    name?: string;
    /** Id of the field group. */
    id?: string;
}
declare function DatePicker(props: DatePickerProps): React.JSX.Element;
declare namespace DatePicker {
    var displayName: string;
}

interface DatePreset {
    /** The rail button's text. */
    label: string;
    /**
     * A literal range, or a **thunk**.
     *
     * Use a thunk for anything relative to "now": a literal is evaluated when the module is imported,
     * which freezes "today" at the moment the bundle loaded — a tab left open overnight would offer
     * yesterday under the label `Today`. Every member of {@link DATE_PRESETS} is a thunk.
     */
    range: DateRangeValue | (() => DateRangeValue);
}
/** Resolve a preset's range, calling it when it is a thunk. Internal — the components call it at
 *  render, so a relative preset is re-evaluated every time the rail draws. */
declare function resolvePreset(preset: DatePreset): DateRangeValue;
/**
 * The house list: **Today · Yesterday · This week · Last week · This month · Last month ·
 * This year · Last year · All time**.
 *
 * Every range is local-midnight-to-local-midnight (`startOfDay`), because a picker's value is a
 * calendar DATE — see `types.ts`'s header on the two `Date` semantics. `All time` is
 * `{ start: null, end: null }`, which is why {@link DateRangeValue}'s members are the nullable part.
 *
 * The week bounds use the **house week start, Monday** (`DEFAULT_WEEK_START`) — the same default the
 * grid draws with, so "This week" highlights exactly the row a user is looking at. A preset list is
 * data, not a component, so it cannot read a caller's `weekStartsOn`; anyone who overrides that prop
 * and needs the presets to match spells their own two entries, which is the extension point.
 */
declare const DATE_PRESETS: readonly DatePreset[];

interface DateRangePickerProps extends Omit<DatePickerProps, "value" | "defaultValue" | "onValueChange" | "placeholder"> {
    /** Controlled selection. `{ start, end: null }` is the half-open state after one click. */
    value?: DateRangeValue | null;
    /** Uncontrolled initial selection. */
    defaultValue?: DateRangeValue | null;
    /** Fires when the range COMMITS. **Total** — never `null`; an empty range is
     *  `{ start: null, end: null }`. */
    onValueChange?: (value: DateRangeValue) => void;
    /** Quick-range rail. Pass the exported `DATE_PRESETS` for the house list, or extend it:
     *  `presets={[...DATE_PRESETS, myQuarter]}`. Omit it for no rail. */
    presets?: readonly DatePreset[];
    /** Months rendered side by side in the popover. @default 2 */
    months?: 1 | 2;
    /** Minimum nights a selectable range may span. */
    minNights?: number;
    /** Maximum nights a selectable range may span. */
    maxNights?: number;
    /** Text shown in the trigger when there is no range. @default "Select dates" */
    placeholder?: string;
}
declare function DateRangePicker(props: DateRangePickerProps): React.JSX.Element;
declare namespace DateRangePicker {
    var displayName: string;
}

export { DATE_PRESETS, DateCalendar, type DateCalendarProps, type DateCalendarSize, type DateCommit, type DateCommonProps, DatePicker, type DatePickerProps, type DatePreset, DateRangeCalendar, type DateRangeCalendarProps, DateRangePicker, type DateRangePickerProps, type DateRangeValue, Era, WeekStart, resolvePreset };
