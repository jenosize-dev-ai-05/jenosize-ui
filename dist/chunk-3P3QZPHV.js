import { DATE_PICKER_LABELS, toCalendarDate, DayGrid } from './chunk-P2BGR77C.js';
import { DEFAULT_WEEK_START } from './chunk-4Y32RIC7.js';
import { useControllable } from './chunk-WJB5GWAZ.js';
import { useLocaleConfig } from './chunk-YIHKQ63K.js';
import { useLabels } from './chunk-ZJIY642R.js';
import { enUS } from 'date-fns/locale';
import * as React from 'react';
import { jsx } from 'react/jsx-runtime';

function DateCalendar(props) {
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
    className
  } = props;
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const [selected, setSelected] = useControllable(value, defaultValue, onValueChange);
  const normalized = React.useMemo(() => toCalendarDate(selected), [selected]);
  return /* @__PURE__ */ jsx(
    DayGrid,
    {
      mode: "single",
      selected: normalized,
      onSelect: (next) => setSelected(next),
      min,
      max,
      disabledDates,
      locale,
      weekStartsOn,
      era,
      size,
      defaultMonth,
      ariaLabel: props["aria-label"] ?? t.calendarName,
      className
    }
  );
}
DateCalendar.displayName = "DateCalendar";
var EMPTY_RANGE = { start: null, end: null };
function DateRangeCalendar(props) {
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
    className
  } = props;
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const [selected, setSelected] = useControllable(value, defaultValue, (next) => onValueChange?.(next ?? EMPTY_RANGE));
  const normalized = React.useMemo(
    () => ({ start: toCalendarDate(selected?.start), end: toCalendarDate(selected?.end) }),
    [selected?.start, selected?.end]
  );
  return /* @__PURE__ */ jsx(
    DayGrid,
    {
      mode: "range",
      selected: normalized,
      onSelect: (next) => setSelected(next),
      months,
      minNights,
      maxNights,
      min,
      max,
      disabledDates,
      locale,
      weekStartsOn,
      era,
      size,
      defaultMonth,
      ariaLabel: props["aria-label"] ?? t.rangeCalendarName,
      className
    }
  );
}
DateRangeCalendar.displayName = "DateRangeCalendar";

export { DateCalendar, DateRangeCalendar };
//# sourceMappingURL=chunk-3P3QZPHV.js.map
//# sourceMappingURL=chunk-3P3QZPHV.js.map