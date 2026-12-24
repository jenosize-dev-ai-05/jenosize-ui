/**
 * `DatePicker` — a field, a read-only trigger, and a popover holding a typed row above the grid.
 *
 * ```tsx
 * <DatePicker label="Check in" value={date} onValueChange={setDate} min={new Date()} />
 * ```
 *
 * ## The two format props, and why one string cannot be both
 *
 * `format` is **date-fns display tokens** — the full vocabulary (`MMM`, `EEEE`, `do`) — and it is what
 * the trigger prints. `dateInputFormat` is the **closed segment table** `<DateInput>` speaks
 * (`yyyy MM dd HH hh a mm ss` and literal punctuation), and it is what the popover types. They cannot
 * merge, because `MMM` is a legal display token and an illegal segment: a month NAME would be a
 * listbox, not a spinbutton. So the prop names the component it feeds.
 *
 * `format`'s default is DERIVED from `dateInputFormat` (`"MMM d, yyyy"`, plus `" HH:mm"` when the
 * segments carry time), and a caller-supplied pair that disagrees about time **devWarns** — one of
 * them would otherwise print a clock the other cannot edit.
 *
 * ## Time has no prop
 *
 * It is derived from `dateInputFormat`. `"dd/MM/yyyy HH:mm"` gives a picker with time, in the same
 * typed row, with no extra control — there is no `time`, no `showTime`, no `timeStep`.
 *
 * ## Values are LOCAL-MIDNIGHT `Date`s
 *
 * `onValueChange` and the hidden form input both use the local calendar fields, never
 * `toISOString()`: at Bangkok's +07 that is the previous day. See `adapter.ts`'s header.
 */
import { Field } from "@base-ui/react/field";
import { enUS } from "date-fns/locale";
import * as React from "react";

import { cn } from "../../lib/cn";
import { DEFAULT_WEEK_START } from "../../lib/date";
import { DayGrid } from "../../lib/day-grid";
import { INTRINSIC_CELL, INTRINSIC_STACK, IntrinsicWidth } from "../../lib/intrinsic-width";
import { useLabels, LabelsContext, usePublishedLabels } from "../../lib/labels";
import { useLocaleConfig } from "../../lib/locale";
import { useControllable } from "../../lib/use-controllable";
import { DEFAULT_FORMAT } from "../date-input/date-utils";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { Popover, type PopoverAlign, type PopoverSide } from "../popover/Popover";

import { defaultDisplayFormat, hasTimeSegments, toFormValue, warnFormatMismatch } from "./adapter";
import { DATE_PICKER_LABELS } from "./labels";
import { ApplyRow, BODY, clampToBounds, normalizeValue, singleLabel, TRIGGER_CLASS, TriggerGlyph, TypedRow, usePickerDraft, withTimeOf } from "./picker-shared";

import type { DateCommonProps } from "./types";
import type { CommitMode } from "../../lib/picker-draft";

/** How a change reaches the caller. ONE union rather than two booleans: the "neither" state gets a
 *  name, the default is a real member, and there is no way to spell a contradiction.
 *
 *  An ALIAS of `CommitMode` since the draft engine moved to `src/lib/picker-draft.ts` and the colour
 *  family started sharing it. The published name stays `DateCommit` so no consumer's import breaks. */
export type DateCommit = CommitMode;

export interface DatePickerProps extends DateCommonProps {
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

  /* ── the FieldFrame contract — all ten, non-negotiable (AGENTS §6) ─────────────────────────── */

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

  /* ── the FieldShell contract — all four caller slots (AGENTS §6) ───────────────────────────── */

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

export function DatePicker(props: DatePickerProps) {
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
    className,
  } = props;

  /* `prop ?? provider ?? the shipped default`. NOT a default parameter: `= enUS` fires on
   * `undefined`, which is what an unset prop is, so it would shadow the app-wide setting. */
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const publishedLabels = usePublishedLabels("datePicker", labels);
  const placeholder = placeholderProp ?? t.placeholder;
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;

  const hasTime = hasTimeSegments(dateInputFormat);
  const displayFormat = formatProp ?? defaultDisplayFormat(dateInputFormat);

  const [rawCommitted, setCommitted] = useControllable<Date | null>(value, defaultValue, onValueChange);
  // Local midnight for a date-only picker, clock preserved when the format types one.
  const committed = React.useMemo(() => normalizeValue(rawCommitted, hasTime), [rawCommitted, hasTime]);

  // In an effect, not at render: a devWarn per render would bury the console, and the browser is the
  // one place this warning has to actually fire (`isDev()` was a no-op in Vite until recently).
  React.useEffect(() => {
    warnFormatMismatch("DatePicker", formatProp, dateInputFormat);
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

  // The grid's month is CONTROLLED, so typing a complete date can move it. Seeded on every open.
  const [month, setMonth] = React.useState<Date | undefined>(committed ?? defaultMonth);
  const picker = usePickerDraft<Date | null>(committed, commit, setCommitted, (seeded) => setMonth(seeded ?? defaultMonth));

  /** A day click. Under `commit="instant"` this is also the close — the pick IS the whole interaction. */
  function onGridSelect(next: Date | null) {
    // A grid click carries a day at midnight; on a datetime picker the clock already in the draft has
    // to survive it (picking a different day is not a reset to 00:00).
    const merged = withTimeOf(next, picker.draft, hasTime);
    picker.setDraft(merged);
    if (merged != null) setMonth(merged);
    if (commit === "instant") picker.close();
  }

  /**
   * The typed row. Never closes the popover — someone mid-way through typing a year has not finished.
   *
   * **An incomplete field is IGNORED, not written.** `DateInput` emits `null` for every keystroke until
   * every segment it renders is filled, so writing that through would deselect the grid on the first
   * digit and, under `commit="instant"`, fire `onValueChange(null)` two or three times per typed date.
   * Leaving the draft alone is also what keeps the field showing the digits already typed (`DateInput`
   * advances its own display buffer even while controlled).
   *
   * **An EMPTIED field is a cleared value.** Its `null` looks exactly like the incomplete one, so the
   * row says so separately (`onCleared`, fired from the keystroke that emptied the last date segment)
   * and the draft goes to `null` — Apply then commits `null`, `instant` emits it at once. Before that
   * channel existed, `DD/MM/YYYY` ＋ Apply closed the popover and kept the old date, with nothing to
   * say it had (0.3.3). The grid — click the selected day — and `value={null}` still clear too.
   *
   * An out-of-bounds or disabled date is REFUSED rather than absorbed (see `clampToBounds`).
   */
  // The typed row is reporting something (29/02/2027, month 13, a date past `max`). It emits `null`,
  // so the draft stays where it was — and Apply would then confirm THAT under a row that is visibly red.
  const [typedImpossible, setTypedImpossible] = React.useState(false);

  function onTypedChange(next: Date | null) {
    if (next == null) return;
    const allowed = clampToBounds(next, min, max, disabledDates);
    if (allowed == null) return;
    picker.setDraft(allowed);
    setMonth(allowed);
  }
  const onTypedCleared = () => picker.setDraft(null);

  const printed = singleLabel(committed, displayFormat, locale, era);

  /* Widest-content sizing (hug mode only — see `src/lib/intrinsic-width.tsx`). A date picker's
   * content is a CLOSED SET the same way a Select's is, just enumerated differently: the value is
   * whatever the active `format` can print, so the candidates are that format rendered against
   * every month and every weekday. 12 months × 7 consecutive days covers both axes (the widest
   * month name, the widest weekday name, a two-digit day) in one pass; `IntrinsicWidth` then keeps
   * only the longest of them. Memoized on the formatting inputs, so a re-render from a new VALUE —
   * the common case — costs nothing. */
  const sizingCandidates = React.useMemo(() => {
    if (fullWidth) return [];
    const out = new Set<string>();
    for (let month = 0; month < 12; month++) {
      for (let day = 21; day <= 27; day++) {
        const label = singleLabel(new Date(2026, month, day), displayFormat, locale, era);
        if (label != null) out.add(label);
      }
    }
    if (placeholder) out.add(placeholder);
    return [...out];
  }, [fullWidth, displayFormat, locale, era, placeholder]);

  const valueNode = (
    <span id={valueId} className={cn(sizingCandidates.length > 0 && INTRINSIC_CELL, "truncate", printed == null ? "text-quaternary" : "font-medium")}>
      {printed ?? placeholder}
    </span>
  );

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
      {sizingCandidates.length > 0 ? (
        <span className={INTRINSIC_STACK}>
          {valueNode}
          {/* `font-medium` is the SELECTED value's weight — the wider of the two states this span
              renders, and weight changes glyph advance. */}
          <IntrinsicWidth candidates={sizingCandidates} className="font-medium" />
        </span>
      ) : (
        valueNode
      )}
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
            // The open state lives on the TRIGGER (Base UI puts `data-popup-open` there), so the shell
            // reads it with `has-*` rather than owning a variant it can never match. `focus-within`
            // already covers plain focus; this keeps the ring lit while the popover is open.
            "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
            isInvalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring"
          )}
          onMouseDown={(event) => {
            // The trigger fills the shell's CONTENT box, so the h-padding strip is not inside the
            // button. Forward a press there to the trigger, or the bar would have dead edges.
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
            // `panel`, not a rung on the `sm`/`md`/`lg` ladder: those cap width at 16–24rem and height
            // at 24rem, which is tuned for a listbox, and a calendar is neither narrow nor short. A
            // 7-column grid at `lg` is 308px plus the panel's gutters (and a bounded `min`/`max` span
            // adds a year dropdown beside the caption), while the height cap made the BODY scroll,
            // clipping the month's last week row behind a scroll fade — a week you have to scroll to
            // reach is not a calendar. `panel` bounds both axes by Base UI's real measurement instead,
            // so a genuinely short viewport still scrolls rather than overflowing.
            size="panel"
            dividers={commit === "confirm" ? "line" : "none"}
            aria-label={label ?? t.openCalendar}
            footer={commit === "confirm" ? () => <ApplyRow onCancel={picker.close} onApply={picker.apply} disabled={typedImpossible} /> : undefined}
          >
            <div className={BODY}>
              <TypedRow
                value={picker.draft}
                onValueChange={onTypedChange}
                onImpossibleChange={setTypedImpossible}
                onCleared={onTypedCleared}
                format={dateInputFormat}
                hasTime={hasTime}
                era={era}
                size={size}
                min={min}
                max={max}
              />
              <DayGrid
                mode="single"
                selected={picker.draft}
                onSelect={(next) => onGridSelect(next as Date | null)}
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
          </Popover>

          {/* The form value. LOCAL midnight, never `toISOString()`. Hidden, so `Field` registers it for
              validity and form submission while the trigger stays the thing a user focuses. */}
          <Field.Control type="hidden" name={name} required={required} value={toFormValue(committed, hasTime)} readOnly />
        </FieldShell>
      </FieldFrame>
    </LabelsContext.Provider>
  );
}

DatePicker.displayName = "DatePicker";
