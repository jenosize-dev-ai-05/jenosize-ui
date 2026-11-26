import * as React from 'react';
import { a as DateCommonProps, b as DateRangeValue } from './date-types-BB7cGmVM.js';
export { D as DateCalendarSize } from './date-types-BB7cGmVM.js';
export { D as DatePickerLabels } from './labels-CXcnT2wJ.js';
export { E as Era } from './date-utils-7hTFTXNK.js';
export { W as WeekStart } from './date-vMJBKAFK.js';
import 'date-fns';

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

export { DateCalendar, type DateCalendarProps, DateCommonProps, DateRangeCalendar, type DateRangeCalendarProps, DateRangeValue };
