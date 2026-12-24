import { DATE_PICKER_LABELS, DayGrid } from './chunk-X3WHHMRH.js';
import { DEFAULT_WEEK_START_INDEX, DEFAULT_WEEK_START, toWireDate } from './chunk-GOWIFVXY.js';
import { DateInput, DateInputReport } from './chunk-IDFF2KEG.js';
import { DEFAULT_FORMAT, parseFormat, fromISO, BE_OFFSET } from './chunk-A75AHPZO.js';
import { usePickerDraft } from './chunk-KBQJIVUB.js';
import { useControllable } from './chunk-WJB5GWAZ.js';
import { Popover } from './chunk-XNXBO44X.js';
import { INTRINSIC_CELL, INTRINSIC_STACK, IntrinsicWidth } from './chunk-7S2TBALK.js';
import { useLocaleConfig } from './chunk-YIHKQ63K.js';
import { Button } from './chunk-3ZZZPT5G.js';
import { FieldShell } from './chunk-A36W77MQ.js';
import { useFieldValidity, FieldFrame, CONTROL_ICON } from './chunk-HB6UA6EF.js';
import { CalendarIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels, usePublishedLabels, LabelsContext } from './chunk-ZIEGUI25.js';
import { devWarn } from './chunk-SF3HCW4G.js';
import { startOfDay, subDays, endOfWeek, startOfWeek, endOfMonth, startOfMonth, subMonths, endOfYear, startOfYear, subYears, format, isValid } from 'date-fns';
import { Field } from '@base-ui/react/field';
import { enUS } from 'date-fns/locale';
import * as React2 from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var HOUSE_WEEK = { weekStartsOn: DEFAULT_WEEK_START_INDEX };
function resolvePreset(preset) {
  return typeof preset.range === "function" ? preset.range() : preset.range;
}
var DATE_PRESETS = [
  {
    label: "Today",
    range: () => {
      const today = startOfDay(/* @__PURE__ */ new Date());
      return { start: today, end: today };
    }
  },
  {
    label: "Yesterday",
    range: () => {
      const yesterday = subDays(startOfDay(/* @__PURE__ */ new Date()), 1);
      return { start: yesterday, end: yesterday };
    }
  },
  {
    label: "This week",
    range: () => {
      const now = /* @__PURE__ */ new Date();
      return { start: startOfDay(startOfWeek(now, HOUSE_WEEK)), end: startOfDay(endOfWeek(now, HOUSE_WEEK)) };
    }
  },
  {
    label: "Last week",
    range: () => {
      const lastWeek = subDays(/* @__PURE__ */ new Date(), 7);
      return { start: startOfDay(startOfWeek(lastWeek, HOUSE_WEEK)), end: startOfDay(endOfWeek(lastWeek, HOUSE_WEEK)) };
    }
  },
  {
    label: "This month",
    range: () => {
      const now = /* @__PURE__ */ new Date();
      return { start: startOfDay(startOfMonth(now)), end: startOfDay(endOfMonth(now)) };
    }
  },
  {
    label: "Last month",
    range: () => {
      const lastMonth = subMonths(/* @__PURE__ */ new Date(), 1);
      return { start: startOfDay(startOfMonth(lastMonth)), end: startOfDay(endOfMonth(lastMonth)) };
    }
  },
  {
    label: "This year",
    range: () => {
      const now = /* @__PURE__ */ new Date();
      return { start: startOfDay(startOfYear(now)), end: startOfDay(endOfYear(now)) };
    }
  },
  {
    label: "Last year",
    range: () => {
      const lastYear = subYears(/* @__PURE__ */ new Date(), 1);
      return { start: startOfDay(startOfYear(lastYear)), end: startOfDay(endOfYear(lastYear)) };
    }
  },
  { label: "All time", range: { start: null, end: null } }
];
function toDateInputValue(d, hasTime) {
  if (d == null || !isValid(d)) return null;
  return format(d, hasTime ? "yyyy-MM-dd'T'HH:mm" : "yyyy-MM-dd");
}
function fromDateInputValue(iso) {
  if (iso == null || iso === "") return null;
  const parts = fromISO(iso);
  if (parts.year == null || parts.month == null || parts.day == null) return null;
  const d = new Date(2e3, 0, 1, parts.hour ?? 0, parts.minute ?? 0, parts.second ?? 0, 0);
  d.setFullYear(parts.year, parts.month - 1, parts.day);
  if (!isValid(d)) return null;
  return d.getFullYear() === parts.year && d.getMonth() === parts.month - 1 && d.getDate() === parts.day ? d : null;
}
function toDateInputBound(d) {
  return d == null || !isValid(d) ? void 0 : toWireDate(d);
}
function hasTimeSegments(dateInputFormat) {
  return parseFormat(dateInputFormat).hasTime;
}
function defaultDisplayFormat(dateInputFormat) {
  return hasTimeSegments(dateInputFormat) ? "MMM d, yyyy HH:mm" : "MMM d, yyyy";
}
var DISPLAY_TIME_TOKEN = /[HhKk]/;
function stripQuoted(pattern) {
  return pattern.replaceAll(/'([^']*)'/g, "");
}
function displayFormatHasTime(format) {
  return DISPLAY_TIME_TOKEN.test(stripQuoted(format));
}
function warnFormatMismatch(component, format, dateInputFormat) {
  if (format == null) return;
  const typed = hasTimeSegments(dateInputFormat);
  const printed = displayFormatHasTime(format);
  if (typed === printed) return;
  devWarn(
    printed ? `<${component}> \`format="${format}"\` prints a time, but \`dateInputFormat="${dateInputFormat}"\` has no time segment to type one \u2014 the trigger will show a time the popover cannot change. Add \`HH:mm\` to \`dateInputFormat\`, or drop it from \`format\`.` : `<${component}> \`dateInputFormat="${dateInputFormat}"\` types a time, but \`format="${format}"\` never prints one \u2014 the trigger will hide the value the user just typed. Add a time token to \`format\`, or drop it from \`dateInputFormat\`.`
  );
}
var YEAR_RUN = /([yYRu])\1*/g;
function beYearPattern(pattern, ceYear) {
  const beYear = ceYear + BE_OFFSET;
  return pattern.split(/('[^']*')/).map(
    (chunk, index) => (
      // Odd chunks are the captured quoted literals — pass them through untouched.
      index % 2 === 1 ? chunk : chunk.replaceAll(YEAR_RUN, (run) => run.length === 2 ? String(beYear).slice(-2) : String(beYear).padStart(run.length, "0"))
    )
  ).join("");
}
function formatDateValue(d, pattern, locale, era) {
  return format(d, era === "be" ? beYearPattern(pattern, d.getFullYear()) : pattern, { locale });
}
function toFormValue(d, hasTime) {
  if (d == null) return "";
  return toDateInputValue(d, hasTime) ?? "";
}
var TRIGGER_CLASS = cn(
  "flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 self-stretch bg-transparent text-left outline-none",
  "disabled:cursor-not-allowed"
);
function TriggerGlyph({ size }) {
  return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex shrink-0 text-fg-quaternary", CONTROL_ICON[size]), children: /* @__PURE__ */ jsx(CalendarIcon, {}) });
}
function singleLabel(value, pattern, locale, era) {
  return value == null ? null : formatDateValue(value, pattern, locale, era);
}
function rangeLabel(value, pattern, locale, era) {
  const start = value?.start == null ? null : formatDateValue(value.start, pattern, locale, era);
  const end = value?.end == null ? null : formatDateValue(value.end, pattern, locale, era);
  if (start == null && end == null) return null;
  if (start == null) return `\u2013 ${end}`;
  if (end == null) return `${start} \u2013`;
  if (sameDay(value?.start ?? null, value?.end ?? null) && start === end) return start;
  return `${start} \u2013 ${end}`;
}
function sameDay(a, b) {
  if (a == null || b == null) return a === b;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function clampToBounds(d, min, max, disabledDates) {
  if (d == null) return null;
  const day = startOfDay(d).getTime();
  if (min && day < startOfDay(min).getTime()) return null;
  if (max && day > startOfDay(max).getTime()) return null;
  if (typeof disabledDates === "function") return disabledDates(d) ? null : d;
  if (disabledDates?.some((x) => sameDay(x, d))) return null;
  return d;
}
function normalizeValue(d, hasTime) {
  if (d == null || Number.isNaN(d.getTime())) return null;
  return hasTime ? d : startOfDay(d);
}
function withTimeOf(day, previous, hasTime) {
  if (day == null || !hasTime || previous == null) return day;
  const merged = new Date(day);
  merged.setHours(previous.getHours(), previous.getMinutes(), previous.getSeconds(), 0);
  return merged;
}
function TypedRow({ label, value, onValueChange, format, hasTime, era, size, min, max, onImpossibleChange, onCleared }) {
  const input = /* @__PURE__ */ jsx(
    DateInput,
    {
      size,
      format,
      era,
      value: toDateInputValue(value, hasTime),
      onValueChange: (iso) => onValueChange(fromDateInputValue(iso)),
      min: toDateInputBound(min),
      max: toDateInputBound(max),
      fullWidth: true,
      leading: /* @__PURE__ */ jsx(CalendarIcon, {})
    }
  );
  const field = /* @__PURE__ */ jsx(DateInputReport.Provider, { value: { onImpossibleChange: onImpossibleChange ?? null, onCleared: onCleared ?? null }, children: input });
  return label == null ? field : /* @__PURE__ */ jsx("div", { role: "group", "aria-label": label, className: "min-w-0 flex-1", children: field });
}
function activePresetLabel(presets, value) {
  for (const preset of presets) {
    const resolved = resolvePreset(preset);
    if (sameDay(resolved.start, value?.start ?? null) && sameDay(resolved.end, value?.end ?? null)) return preset.label;
  }
  return null;
}
function PresetRail({ presets, value, onPick }) {
  const active = activePresetLabel(presets, value);
  return /* @__PURE__ */ jsx("div", { className: cn("flex shrink-0 flex-col gap-0.5 border-secondary pr-3 sm:border-r"), children: presets.map((preset) => /* @__PURE__ */ jsx(
    Button,
    {
      type: "button",
      variant: preset.label === active ? "secondary" : "tertiary",
      color: "neutral",
      size: "sm",
      className: "w-full shrink-0 justify-start whitespace-nowrap",
      onClick: () => onPick(resolvePreset(preset)),
      children: preset.label
    },
    preset.label
  )) });
}
function ApplyRow({ onCancel, onApply, disabled }) {
  const t = useLabels("datePicker", DATE_PICKER_LABELS, void 0);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Button, { type: "button", variant: "secondary", color: "neutral", size: "sm", onClick: onCancel, children: t.cancel }),
    /* @__PURE__ */ jsx(Button, { type: "button", variant: "primary", size: "sm", onClick: onApply, disabled, children: t.apply })
  ] });
}
var BODY = "flex flex-col gap-3";
var BODY_ROW = "flex flex-wrap gap-3";
function DatePicker(props) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    format: formatProp,
    dateInputFormat = DEFAULT_FORMAT,
    commit = "instant",
    placeholder: placeholderProp,
    side = "bottom",
    align = "start",
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    name,
    id,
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
  const publishedLabels = usePublishedLabels("datePicker", labels);
  const placeholder = placeholderProp ?? t.placeholder;
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const hasTime = hasTimeSegments(dateInputFormat);
  const displayFormat = formatProp ?? defaultDisplayFormat(dateInputFormat);
  const [rawCommitted, setCommitted] = useControllable(value, defaultValue, onValueChange);
  const committed = React2.useMemo(() => normalizeValue(rawCommitted, hasTime), [rawCommitted, hasTime]);
  React2.useEffect(() => {
    warnFormatMismatch("DatePicker", formatProp, dateInputFormat);
  }, [formatProp, dateInputFormat]);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const reactId = React2.useId();
  const base = id ?? reactId;
  const labelId = label == null ? void 0 : `${base}-label`;
  const valueId = `${base}-value`;
  const requiredId = `${base}-required`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : void 0;
  const [month, setMonth] = React2.useState(committed ?? defaultMonth);
  const picker = usePickerDraft(committed, commit, setCommitted, (seeded) => setMonth(seeded ?? defaultMonth));
  function onGridSelect(next) {
    const merged = withTimeOf(next, picker.draft, hasTime);
    picker.setDraft(merged);
    if (merged != null) setMonth(merged);
    if (commit === "instant") picker.close();
  }
  const [typedImpossible, setTypedImpossible] = React2.useState(false);
  function onTypedChange(next) {
    if (next == null) return;
    const allowed = clampToBounds(next, min, max, disabledDates);
    if (allowed == null) return;
    picker.setDraft(allowed);
    setMonth(allowed);
  }
  const onTypedCleared = () => picker.setDraft(null);
  const printed = singleLabel(committed, displayFormat, locale, era);
  const sizingCandidates = React2.useMemo(() => {
    if (fullWidth) return [];
    const out = /* @__PURE__ */ new Set();
    for (let month2 = 0; month2 < 12; month2++) {
      for (let day = 21; day <= 27; day++) {
        const label2 = singleLabel(new Date(2026, month2, day), displayFormat, locale, era);
        if (label2 != null) out.add(label2);
      }
    }
    if (placeholder) out.add(placeholder);
    return [...out];
  }, [fullWidth, displayFormat, locale, era, placeholder]);
  const valueNode = /* @__PURE__ */ jsx("span", { id: valueId, className: cn(sizingCandidates.length > 0 && INTRINSIC_CELL, "truncate", printed == null ? "text-quaternary" : "font-medium"), children: printed ?? placeholder });
  const trigger = /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      disabled,
      "aria-labelledby": labelId == null ? void 0 : [labelId, valueId, required && !hideRequiredIndicator ? requiredId : null].filter(Boolean).join(" "),
      "aria-describedby": describedBy,
      "aria-invalid": isInvalid || void 0,
      className: TRIGGER_CLASS,
      children: [
        sizingCandidates.length > 0 ? /* @__PURE__ */ jsxs("span", { className: INTRINSIC_STACK, children: [
          valueNode,
          /* @__PURE__ */ jsx(IntrinsicWidth, { candidates: sizingCandidates, className: "font-medium" })
        ] }) : valueNode,
        required && !hideRequiredIndicator ? /* @__PURE__ */ jsx("span", { id: requiredId, className: "sr-only", children: t.required }) : null,
        /* @__PURE__ */ jsx(TriggerGlyph, { size })
      ]
    }
  );
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      messageId: { hint: hintId, error: errorId },
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      required,
      hideRequiredIndicator,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        FieldShell,
        {
          size,
          invalid: isInvalid,
          disabled,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          className: cn(
            // The open state lives on the TRIGGER (Base UI puts `data-popup-open` there), so the shell
            // reads it with `has-*` rather than owning a variant it can never match. `focus-within`
            // already covers plain focus; this keeps the ring lit while the popover is open.
            "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
            isInvalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring"
          ),
          onMouseDown: (event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            event.currentTarget.querySelector("button")?.click();
          },
          children: [
            /* @__PURE__ */ jsx(
              Popover,
              {
                open: picker.open,
                onOpenChange: picker.onOpenChange,
                trigger,
                side,
                align,
                size: "panel",
                dividers: commit === "confirm" ? "line" : "none",
                "aria-label": label ?? t.openCalendar,
                footer: commit === "confirm" ? () => /* @__PURE__ */ jsx(ApplyRow, { onCancel: picker.close, onApply: picker.apply, disabled: typedImpossible }) : void 0,
                children: /* @__PURE__ */ jsxs("div", { className: BODY, children: [
                  /* @__PURE__ */ jsx(
                    TypedRow,
                    {
                      value: picker.draft,
                      onValueChange: onTypedChange,
                      onImpossibleChange: setTypedImpossible,
                      onCleared: onTypedCleared,
                      format: dateInputFormat,
                      hasTime,
                      era,
                      size,
                      min,
                      max
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    DayGrid,
                    {
                      mode: "single",
                      selected: picker.draft,
                      onSelect: (next) => onGridSelect(next),
                      month,
                      onMonthChange: setMonth,
                      min,
                      max,
                      disabledDates,
                      locale,
                      weekStartsOn,
                      era,
                      size,
                      defaultMonth
                    }
                  )
                ] })
              }
            ),
            /* @__PURE__ */ jsx(Field.Control, { type: "hidden", name, required, value: toFormValue(committed, hasTime), readOnly: true })
          ]
        }
      )
    }
  ) });
}
DatePicker.displayName = "DatePicker";
var EMPTY_RANGE = { start: null, end: null };
function DateRangePicker(props) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    presets,
    months = 2,
    minNights,
    maxNights,
    format: formatProp,
    dateInputFormat = DEFAULT_FORMAT,
    commit = "instant",
    placeholder: placeholderProp,
    side = "bottom",
    align = "start",
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    name,
    id,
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
  const publishedLabels = usePublishedLabels("datePicker", labels);
  const placeholder = placeholderProp ?? t.rangePlaceholder;
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const hasTime = hasTimeSegments(dateInputFormat);
  const displayFormat = formatProp ?? defaultDisplayFormat(dateInputFormat);
  const [rawCommitted, setCommitted] = useControllable(value, defaultValue, (next) => onValueChange?.(next ?? EMPTY_RANGE));
  const committed = React2.useMemo(
    () => ({ start: normalizeValue(rawCommitted?.start, hasTime), end: normalizeValue(rawCommitted?.end, hasTime) }),
    [rawCommitted?.start, rawCommitted?.end, hasTime]
  );
  React2.useEffect(() => {
    warnFormatMismatch("DateRangePicker", formatProp, dateInputFormat);
  }, [formatProp, dateInputFormat]);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const reactId = React2.useId();
  const base = id ?? reactId;
  const labelId = label == null ? void 0 : `${base}-label`;
  const valueId = `${base}-value`;
  const requiredId = `${base}-required`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : void 0;
  const [month, setMonth] = React2.useState(committed.start ?? defaultMonth);
  const picker = usePickerDraft(committed, commit, setCommitted, (seeded) => setMonth(seeded.start ?? defaultMonth));
  function onGridSelect(next) {
    const merged = {
      start: withTimeOf(next.start, picker.draft.start, hasTime),
      end: withTimeOf(next.end, picker.draft.end ?? picker.draft.start, hasTime)
    };
    picker.setDraft(merged);
    if (merged.start != null) setMonth(merged.start);
    if (commit === "instant" && merged.start != null && merged.end != null) picker.close();
  }
  const [startImpossible, setStartImpossible] = React2.useState(false);
  const [endImpossible, setEndImpossible] = React2.useState(false);
  function onTypedChange(edge, next) {
    if (next == null) return;
    const allowed = clampToBounds(next, min, max, disabledDates);
    if (allowed == null) return;
    picker.setDraft({ ...picker.draft, [edge]: allowed });
    setMonth(edge === "start" ? allowed : picker.draft.start ?? allowed);
  }
  function onTypedCleared(edge) {
    picker.setDraft({ ...picker.draft, [edge]: null });
  }
  function onPresetPick(range) {
    picker.setDraft(range);
    if (range.start != null) setMonth(range.start);
    if (commit === "instant") picker.close();
  }
  const printed = rangeLabel(committed, displayFormat, locale, era);
  const trigger = /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      disabled,
      "aria-labelledby": labelId == null ? void 0 : [labelId, valueId, required && !hideRequiredIndicator ? requiredId : null].filter(Boolean).join(" "),
      "aria-describedby": describedBy,
      "aria-invalid": isInvalid || void 0,
      className: TRIGGER_CLASS,
      children: [
        /* @__PURE__ */ jsx("span", { id: valueId, className: cn("truncate", printed == null ? "text-quaternary" : "font-medium"), children: printed ?? placeholder }),
        required && !hideRequiredIndicator ? /* @__PURE__ */ jsx("span", { id: requiredId, className: "sr-only", children: t.required }) : null,
        /* @__PURE__ */ jsx(TriggerGlyph, { size })
      ]
    }
  );
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      messageId: { hint: hintId, error: errorId },
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      required,
      hideRequiredIndicator,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        FieldShell,
        {
          size,
          invalid: isInvalid,
          disabled,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          className: cn(
            "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
            isInvalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring"
          ),
          onMouseDown: (event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            event.currentTarget.querySelector("button")?.click();
          },
          children: [
            /* @__PURE__ */ jsx(
              Popover,
              {
                open: picker.open,
                onOpenChange: picker.onOpenChange,
                trigger,
                side,
                align,
                size: "panel",
                dividers: commit === "confirm" ? "line" : "none",
                "aria-label": label ?? t.openRange,
                footer: commit === "confirm" ? () => /* @__PURE__ */ jsx(ApplyRow, { onCancel: picker.close, onApply: picker.apply, disabled: startImpossible || endImpossible }) : void 0,
                children: /* @__PURE__ */ jsxs("div", { className: BODY, children: [
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsx(
                      TypedRow,
                      {
                        label: t.startDate,
                        value: picker.draft.start,
                        onValueChange: (next) => onTypedChange("start", next),
                        onImpossibleChange: setStartImpossible,
                        onCleared: () => onTypedCleared("start"),
                        format: dateInputFormat,
                        hasTime,
                        era,
                        size,
                        min,
                        max
                      }
                    ),
                    /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "shrink-0 text-fg-quaternary", children: "\u2013" }),
                    /* @__PURE__ */ jsx(
                      TypedRow,
                      {
                        label: t.endDate,
                        value: picker.draft.end,
                        onValueChange: (next) => onTypedChange("end", next),
                        onImpossibleChange: setEndImpossible,
                        onCleared: () => onTypedCleared("end"),
                        format: dateInputFormat,
                        hasTime,
                        era,
                        size,
                        min,
                        max
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: BODY_ROW, children: [
                    presets != null && presets.length > 0 ? /* @__PURE__ */ jsx(PresetRail, { presets, value: picker.draft, onPick: onPresetPick }) : null,
                    /* @__PURE__ */ jsx(
                      DayGrid,
                      {
                        mode: "range",
                        selected: picker.draft,
                        onSelect: (next) => onGridSelect(next),
                        months,
                        minNights,
                        maxNights,
                        month,
                        onMonthChange: setMonth,
                        min,
                        max,
                        disabledDates,
                        locale,
                        weekStartsOn,
                        era,
                        size,
                        defaultMonth
                      }
                    )
                  ] })
                ] })
              }
            ),
            /* @__PURE__ */ jsx(Field.Control, { type: "hidden", name, required, value: toFormValue(committed.start, hasTime), readOnly: true }),
            name == null ? null : /* @__PURE__ */ jsx("input", { type: "hidden", name: `${name}End`, value: toFormValue(committed.end, hasTime), readOnly: true })
          ]
        }
      )
    }
  ) });
}
DateRangePicker.displayName = "DateRangePicker";

export { DATE_PRESETS, DatePicker, DateRangePicker, resolvePreset };
//# sourceMappingURL=chunk-ZJGZQMMS.js.map
//# sourceMappingURL=chunk-ZJGZQMMS.js.map