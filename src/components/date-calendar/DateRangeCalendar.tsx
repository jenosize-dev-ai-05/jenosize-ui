/**
 * `DateRangeCalendar` — a standalone range grid, two months side by side.
 *
 * The same "grid only" contract as {@link DateCalendar}: no box, no footer, no preset rail. See that
 * file's header for why, and for the `<Card>` composition that adds chrome.
 *
 * ## The selection gesture
 *
 * | click | result |
 * |---|---|
 * | 1st | `{ start, end: null }` — half-open, which is the honest state after one click |
 * | 2nd, after the start | `{ start, end }` |
 * | 2nd, BEFORE the start | the two swap, rather than producing an inverted range |
 * | 3rd | starts a new range from that day |
 *
 * ## Two months, and the container query
 *
 * `months={2}` is the default because that is what a range is for. The two grids sit side by side and
 * ONE pair of nav arrows spans both (react-day-picker puts the previous arrow in the first month and
 * the next in the last). Below the `@md` container width the second month wraps below the first — a
 * **container** query, not a viewport one, because the grid can sit in a 320px popover on a 2560px
 * screen. The container is declared on the grid root in `src/lib/day-grid.tsx`; an element cannot
 * container-query itself, so it is read by `months`, which is a descendant.
 */
import { enUS } from "date-fns/locale";
import * as React from "react";

import { DEFAULT_WEEK_START } from "../../lib/date";
import { DATE_PICKER_LABELS } from "../../lib/date-labels";
import { DayGrid } from "../../lib/day-grid";
import { toCalendarDate } from "../../lib/day-grid-adapter";
import { useLabels } from "../../lib/labels";
import { useLocaleConfig } from "../../lib/locale";
import { useControllable } from "../../lib/use-controllable";

import type { DateCommonProps, DateRangeValue } from "../../lib/date-types";

const EMPTY_RANGE: DateRangeValue = { start: null, end: null };

export interface DateRangeCalendarProps extends DateCommonProps {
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

export function DateRangeCalendar(props: DateRangeCalendarProps) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    months = 2,
    minNights,
    maxNights,
    min,
    max,
    disabledDates,
    locale: localeProp,
    weekStartsOn: weekStartsOnProp,
    era: eraProp,
    labels,
    size = "md",
    defaultMonth,
    className,
  } = props;

  /* `prop ?? provider ?? the shipped default`. NOT a default parameter: `= enUS` fires on
   * `undefined`, which is what an unset prop is, so it would shadow the app-wide setting. */
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;

  const [selected, setSelected] = useControllable<DateRangeValue | null>(value, defaultValue, (next) => onValueChange?.(next ?? EMPTY_RANGE));

  /* Normalized to local midnight on both ends — see `DateCalendar`'s note. */
  const normalized = React.useMemo<DateRangeValue>(
    () => ({ start: toCalendarDate(selected?.start), end: toCalendarDate(selected?.end) }),
    [selected?.start, selected?.end]
  );

  return (
    <DayGrid
      mode="range"
      selected={normalized}
      onSelect={(next) => setSelected(next as DateRangeValue)}
      months={months}
      minNights={minNights}
      maxNights={maxNights}
      min={min}
      max={max}
      disabledDates={disabledDates}
      locale={locale}
      weekStartsOn={weekStartsOn}
      era={era}
      size={size}
      defaultMonth={defaultMonth}
      ariaLabel={props["aria-label"] ?? t.rangeCalendarName}
      className={className}
    />
  );
}

DateRangeCalendar.displayName = "DateRangeCalendar";
