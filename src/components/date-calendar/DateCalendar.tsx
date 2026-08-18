/**
 * `DateCalendar` — a standalone single-date month grid.
 *
 * **Grid only.** No box, no footer, no `commit`, no preset rail, no field chrome. It draws no border,
 * no radius, no shadow and no padding: it is content, and whoever places it owns the surface —
 * `<Card>` in flow, `<Popover>` inside a picker. That is exactly what lets ONE grid serve both, and
 * it is why a caller wanting a calendar card writes
 *
 * ```tsx
 * <Card footer={<Button onClick={save}>Save</Button>}>
 *   <DateCalendar value={date} onValueChange={setDate} />
 * </Card>
 * ```
 *
 * rather than expecting a `footer` prop here.
 *
 * **Always instant.** Every day click reports immediately; clicking the selected day clears it to
 * `null`. Staging a draft behind an Apply button is a PICKER concern (`DatePicker`'s `commit`), so
 * this grid has no notion of one.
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

import type { DateCommonProps } from "../../lib/date-types";

export interface DateCalendarProps extends DateCommonProps {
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

export function DateCalendar(props: DateCalendarProps) {
  const {
    value,
    defaultValue = null,
    onValueChange,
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
   * `undefined`, which is what an unset prop is, so it would shadow the app-wide setting.
   *
   * That applies to ALL FOUR locale fields, `weekStartsOn` included — it shipped as
   * `weekStartsOn = DEFAULT_WEEK_START` right here, under this comment, and so ignored the provider
   * entirely while `locale` and `era` obeyed it. Nothing caught it because this file's own
   * `weekStartsOn` test passed the prop directly; see `src/lib/locale.integration.test.tsx`, which
   * is keyed on the FIELD for that reason. */
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;

  const [selected, setSelected] = useControllable<Date | null>(value, defaultValue, onValueChange);

  /* A `value` that arrived with a clock (a server timestamp, `new Date()`) is normalized to local
     midnight, so `isSameDay` highlighting, the hidden form value and the grid can never disagree
     about which cell is selected. */
  const normalized = React.useMemo(() => toCalendarDate(selected), [selected]);

  return (
    <DayGrid
      mode="single"
      selected={normalized}
      onSelect={(next) => setSelected(next as Date | null)}
      min={min}
      max={max}
      disabledDates={disabledDates}
      locale={locale}
      weekStartsOn={weekStartsOn}
      era={era}
      size={size}
      defaultMonth={defaultMonth}
      ariaLabel={props["aria-label"] ?? t.calendarName}
      className={className}
    />
  );
}

DateCalendar.displayName = "DateCalendar";
