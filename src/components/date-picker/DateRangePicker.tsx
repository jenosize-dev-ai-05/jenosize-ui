/**
 * `DateRangePicker` — {@link DatePicker}'s shape with a range value, two typed rows and an optional
 * preset rail.
 *
 * ```tsx
 * <DateRangePicker label="Reporting period" presets={DATE_PRESETS} commit="confirm"
 *                  value={range} onValueChange={setRange} />
 * ```
 *
 * Everything `DatePicker`'s header explains applies verbatim: the two format props, time derived from
 * `dateInputFormat`, and local-midnight `Date` values. Read that file first.
 *
 * ## Why `presets` lives HERE and not on `DatePicker`
 *
 * A single date has no "last 7 days". `Today` alone is a button, not a rail — so the concept only
 * exists once there are two ends to fill, and the prop only exists on the component that has them.
 */
import { Field } from "@base-ui/react/field";
import { enUS } from "date-fns/locale";
import * as React from "react";

import { cn } from "../../lib/cn";
import { DEFAULT_WEEK_START } from "../../lib/date";
import { DayGrid } from "../../lib/day-grid";
import { useLabels, LabelsContext, usePublishedLabels } from "../../lib/labels";
import { useLocaleConfig } from "../../lib/locale";
import { useControllable } from "../../lib/use-controllable";
import { DEFAULT_FORMAT } from "../date-input/date-utils";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { Popover } from "../popover/Popover";

import { defaultDisplayFormat, hasTimeSegments, toFormValue, warnFormatMismatch } from "./adapter";
import { DATE_PICKER_LABELS } from "./labels";
import {
  ApplyRow,
  BODY,
  BODY_ROW,
  clampToBounds,
  normalizeValue,
  PresetRail,
  rangeLabel,
  TRIGGER_CLASS,
  TriggerGlyph,
  TypedRow,
  usePickerDraft,
  withTimeOf,
} from "./picker-shared";

import type { DatePickerProps } from "./DatePicker";
import type { DatePreset } from "./presets";
import type { DateRangeValue } from "./types";

const EMPTY_RANGE: DateRangeValue = { start: null, end: null };

export interface DateRangePickerProps extends Omit<DatePickerProps, "value" | "defaultValue" | "onValueChange" | "placeholder"> {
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

export function DateRangePicker(props: DateRangePickerProps) {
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
    className,
  } = props;

  /* `prop ?? provider ?? the shipped default`. NOT a default parameter: `= enUS` fires on
   * `undefined`, which is what an unset prop is, so it would shadow the app-wide setting. */
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const publishedLabels = usePublishedLabels("datePicker", labels);
  const placeholder = placeholderProp ?? t.rangePlaceholder;
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;

  const hasTime = hasTimeSegments(dateInputFormat);
  const displayFormat = formatProp ?? defaultDisplayFormat(dateInputFormat);

  const [rawCommitted, setCommitted] = useControllable<DateRangeValue | null>(value, defaultValue, (next) => onValueChange?.(next ?? EMPTY_RANGE));
  const committed = React.useMemo<DateRangeValue>(
    () => ({ start: normalizeValue(rawCommitted?.start, hasTime), end: normalizeValue(rawCommitted?.end, hasTime) }),
    [rawCommitted?.start, rawCommitted?.end, hasTime]
  );

  React.useEffect(() => {
    warnFormatMismatch("DateRangePicker", formatProp, dateInputFormat);
  }, [formatProp, dateInputFormat]);

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const reactId = React.useId();
  const base = id ?? reactId;
  const labelId = label == null ? undefined : `${base}-label`;
  const valueId = `${base}-value`;
  const requiredId = `${base}-required`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : undefined;

  const [month, setMonth] = React.useState<Date | undefined>(committed.start ?? defaultMonth);
  const picker = usePickerDraft<DateRangeValue>(committed, commit, setCommitted, (seeded) => setMonth(seeded.start ?? defaultMonth));

  /** A day click. Under `commit="instant"` the popover closes on the SECOND click — the one that
   *  completes the range — never on the first, which leaves it half-open and nothing to submit. */
  function onGridSelect(next: DateRangeValue) {
    const merged: DateRangeValue = {
      start: withTimeOf(next.start, picker.draft.start, hasTime),
      end: withTimeOf(next.end, picker.draft.end ?? picker.draft.start, hasTime),
    };
    picker.setDraft(merged);
    if (merged.start != null) setMonth(merged.start);
    if (commit === "instant" && merged.start != null && merged.end != null) picker.close();
  }

  // Either typed row showing a day its month does not have blocks Apply — see `DatePicker`.
  const [startImpossible, setStartImpossible] = React.useState(false);
  const [endImpossible, setEndImpossible] = React.useState(false);

  /** One typed row. An incomplete field is ignored and an out-of-bounds date refused — see
   *  `DatePicker`'s `onTypedChange` for both reasons; this is the same rule, per end. */
  function onTypedChange(edge: "start" | "end", next: Date | null) {
    if (next == null) return;
    const allowed = clampToBounds(next, min, max, disabledDates);
    if (allowed == null) return;
    picker.setDraft({ ...picker.draft, [edge]: allowed });
    setMonth(edge === "start" ? allowed : (picker.draft.start ?? allowed));
  }
  /** An EMPTIED row clears ITS end only (see `DatePicker`). Both emptied is `{ start: null, end: null }`,
   *  the empty range; one emptied leaves the other, like the half-open state a single grid click makes
   *  — both members are nullable for exactly that reason, so there is nothing to refuse. */
  function onTypedCleared(edge: "start" | "end") {
    picker.setDraft({ ...picker.draft, [edge]: null });
  }

  /** A rail click fills both ends at once. Committed immediately under `commit="instant"` — a preset IS
   *  a complete answer, so there is no half-open state to wait through. */
  function onPresetPick(range: DateRangeValue) {
    picker.setDraft(range);
    if (range.start != null) setMonth(range.start);
    if (commit === "instant") picker.close();
  }

  const printed = rangeLabel(committed, displayFormat, locale, era);

  const trigger = (
    <button
      type="button"
      disabled={disabled}
      // The label AND the current value, in that order. `aria-labelledby` REPLACES the button's own
      // text, so pointing it at the label alone would announce "Check in, button, collapsed" and never
      // say what is selected — the one thing a user tabbing past a picker needs. With no label the
      // attribute is dropped entirely and the name falls back to the printed value.
      aria-labelledby={labelId == null ? undefined : [labelId, valueId, required && !hideRequiredIndicator ? requiredId : null].filter(Boolean).join(" ")}
      // The hint/error live on ids the frame was told to mint, because the control `Field` registered
      // is the HIDDEN input — Base UI's automatic `aria-describedby` lands there, which no screen
      // reader ever visits. Same fix `DateInput` needed for its segments.
      aria-describedby={describedBy}
      aria-invalid={isInvalid || undefined}
      className={TRIGGER_CLASS}
    >
      <span id={valueId} className={cn("truncate", printed == null ? "text-quaternary" : "font-medium")}>
        {printed ?? placeholder}
      </span>
      {/* `aria-required` is NOT a legal attribute on `role="button"` (axe `aria-allowed-attr`), so the
          requirement has to travel in the accessible NAME — the same channel a required CheckboxGroup
          uses, and for the same reason: no attribute on this role can carry it. The hidden input still
          carries the real `required` for form validity. */}
      {required && !hideRequiredIndicator ? (
        <span id={requiredId} className="sr-only">
          {t.required}
        </span>
      ) : null}
      <TriggerGlyph size={size} />
    </button>
  );

  return (
    <LabelsContext.Provider value={publishedLabels}>
      <FieldFrame
        label={label}
        labelId={labelId}
        messageId={{ hint: hintId, error: errorId }}
        tooltip={tooltip}
        tooltipDescription={tooltipDescription}
        hint={hint}
        error={error}
        isInvalid={isInvalid}
        showError={showError}
        required={required}
        hideRequiredIndicator={hideRequiredIndicator}
        size={size}
        disabled={disabled}
        fullWidth={fullWidth}
        className={className}
      >
        <FieldShell
          size={size}
          invalid={isInvalid}
          disabled={disabled}
          leading={leading}
          trailing={trailing}
          leadingAddon={leadingAddon}
          trailingAddon={trailingAddon}
          className={cn(
            "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
            isInvalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring"
          )}
          onMouseDown={(event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            event.currentTarget.querySelector<HTMLElement>("button")?.click();
          }}
        >
          <Popover
            open={picker.open}
            onOpenChange={picker.onOpenChange}
            trigger={trigger}
            side={side}
            align={align}
            // Two months plus a rail is well past every rung of the `sm`/`md`/`lg` ladder — see
            // `DatePicker` for why a calendar is `panel`-shaped. The popup is `w-max`, so it still hugs
            // exactly what it holds.
            size="panel"
            dividers={commit === "confirm" ? "line" : "none"}
            aria-label={label ?? t.openRange}
            footer={
              commit === "confirm" ? () => <ApplyRow onCancel={picker.close} onApply={picker.apply} disabled={startImpossible || endImpossible} /> : undefined
            }
          >
            <div className={BODY}>
              {/* Two rows, named — two identical segment triples ("Month, Day, Year" twice) are
                  indistinguishable to a screen reader without saying which END each belongs to. */}
              <div className="flex items-center gap-2">
                <TypedRow
                  label={t.startDate}
                  value={picker.draft.start}
                  onValueChange={(next) => onTypedChange("start", next)}
                  onImpossibleChange={setStartImpossible}
                  onCleared={() => onTypedCleared("start")}
                  format={dateInputFormat}
                  hasTime={hasTime}
                  era={era}
                  size={size}
                  min={min}
                  max={max}
                />
                <span aria-hidden="true" className="shrink-0 text-fg-quaternary">
                  –
                </span>
                <TypedRow
                  label={t.endDate}
                  value={picker.draft.end}
                  onValueChange={(next) => onTypedChange("end", next)}
                  onImpossibleChange={setEndImpossible}
                  onCleared={() => onTypedCleared("end")}
                  format={dateInputFormat}
                  hasTime={hasTime}
                  era={era}
                  size={size}
                  min={min}
                  max={max}
                />
              </div>

              <div className={BODY_ROW}>
                {presets != null && presets.length > 0 ? <PresetRail presets={presets} value={picker.draft} onPick={onPresetPick} /> : null}
                <DayGrid
                  mode="range"
                  selected={picker.draft}
                  onSelect={(next) => onGridSelect(next as DateRangeValue)}
                  months={months}
                  minNights={minNights}
                  maxNights={maxNights}
                  month={month}
                  onMonthChange={setMonth}
                  min={min}
                  max={max}
                  disabledDates={disabledDates}
                  locale={locale}
                  weekStartsOn={weekStartsOn}
                  era={era}
                  size={size}
                  defaultMonth={defaultMonth}
                />
              </div>
            </div>
          </Popover>

          {/* Two hidden inputs, so an uncontrolled form posts both ends. LOCAL midnight, never
              `toISOString()`. Only the START carries `required`: a `Field` registers one control for
              validity, and a range with a start and no end is the half-open state the grid is mid-way
              through — not a second empty field to complain about. */}
          <Field.Control type="hidden" name={name} required={required} value={toFormValue(committed.start, hasTime)} readOnly />
          {name == null ? null : <input type="hidden" name={`${name}End`} value={toFormValue(committed.end, hasTime)} readOnly />}
        </FieldShell>
      </FieldFrame>
    </LabelsContext.Provider>
  );
}

DateRangePicker.displayName = "DateRangePicker";
