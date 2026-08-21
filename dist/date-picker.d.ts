import * as React from 'react';
import { c as PopoverSide, P as PopoverAlign } from './shared-CGf2D8ZX.js';
import { a as DateCommonProps, b as DateRangeValue } from './date-types-DrDdF6WJ.js';
export { D as DateCalendarSize } from './date-types-DrDdF6WJ.js';
import { C as CommitMode } from './picker-draft-BPV3MUPY.js';
export { E as Era } from './date-utils-7hTFTXNK.js';
export { W as WeekStart } from './date-vMJBKAFK.js';
import '@base-ui/react/popover';
import './labels-C992bt7G.js';
import 'date-fns';

/** How a change reaches the caller. ONE union rather than two booleans: the "neither" state gets a
 *  name, the default is a real member, and there is no way to spell a contradiction.
 *
 *  An ALIAS of `CommitMode` since the draft engine moved to `src/lib/picker-draft.ts` and the colour
 *  family started sharing it. The published name stays `DateCommit` so no consumer's import breaks. */
type DateCommit = CommitMode;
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

export { DATE_PRESETS, type DateCommit, DateCommonProps, DatePicker, type DatePickerProps, type DatePreset, DateRangePicker, type DateRangePickerProps, DateRangeValue, resolvePreset };
