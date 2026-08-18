"use client";

/**
 * `ColorInput` — a field, a swatch-and-value trigger, and `<ColorPicker>` in a popover.
 *
 * ```tsx
 * <ColorInput label="Brand color" value={v} onValueChange={setV} commit="confirm" />
 * ```
 *
 * ## One owner per fact (AGENTS §11)
 *
 * | Fact | The single owner | Why nowhere else |
 * | --- | --- | --- |
 * | popover open | `usePickerDraft.open` (here) | `Popover` is CONTROLLED from it |
 * | the staged value | `usePickerDraft.draft` (here) | `ColorPicker` is a controlled view; under `"instant"` draft === committed |
 * | the active tab | **derived** from `draft.kind` | any tab state can disagree with the value |
 * | the other tab's payload | the `stash` ref (ColorPicker) | dies with the panel; never reaches `onValueChange` |
 * | thumb geometry | `useColorState.hsva` (ColorPicker) | a string cannot hold a hue at S=0 / V=0 |
 * | value-row text while typing | the buffer in `ValueRow` | canonical value, non-canonical typing |
 * | the selected format | `useState` in ColorPicker | exposing it would be a second channel for the output shape |
 * | saved swatches | the **caller** | a persisted preference is a cookie and arrives as a prop |
 *
 * ## There is no `onValueCommit`
 *
 * Under `"instant"` a drag emits ~60–120 `onValueChange` calls a second, which looks like a reason to
 * add a "commit" callback beside it. It is not: that prop would be DEAD under `"confirm"`, where
 * Apply *is* the commit. `commit` is already the prop that answers "when does a change reach me".
 * Throttling, if an app needs it, is the app's — the same answer the charts and `Table` give.
 */

import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { parseColor, toCss, toHex, type ColorFormat, type ColorKind, type ColorPickerValue } from "../../lib/color-value";
import { LabelsContext, useLabels, usePublishedLabels } from "../../lib/labels";
import { usePickerDraft, type CommitMode } from "../../lib/picker-draft";
import { useControllable } from "../../lib/use-controllable";
import { Button } from "../button/Button";
import { ColorPicker } from "../color-picker/ColorPicker";
import { COLOR_PICKER_LABELS } from "../color-picker/labels";
import { SWATCH_INNER, swatchPaint } from "../color-picker/shared";
import { type ControlSize } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { Popover, type PopoverAlign, type PopoverSide } from "../popover/Popover";

import type { GradientValue } from "../color-picker/GradientPicker";
import type { ColorPickerLabels } from "../color-picker/labels";
import type { ColorSwatch, GradientSwatch } from "../color-picker/swatches";

export interface ColorInputProps {
  /** The committed value. A solid today; a gradient once `modes` includes one. */
  value?: ColorPickerValue;
  defaultValue?: ColorPickerValue;
  /**
   * Fires when the value COMMITS — live under `commit="instant"`, on Apply under `"confirm"`.
   *
   * **No pick `meta` here, unlike `<ColorPicker>`'s.** Under `"confirm"` the emission belongs to Apply
   * rather than to the pick, so a "which swatch" report would arrive attached to a different gesture
   * than the one that produced it; under `"instant"` it would arrive once per drag frame. A caller who
   * needs the token a swatch came from uses `<ColorPicker>` directly, where the emission IS the pick.
   */
  onValueChange?: (value: ColorPickerValue) => void;

  /**
   * `"instant"` commits every drag frame. `"confirm"` stages a draft and commits only on Apply,
   * rendering the Cancel/Apply footer; Esc and outside-press then behave as Cancel.
   * @default "instant"
   */
  commit?: CommitMode;

  /** Text shown in the trigger when there is no value. @default "Select color" */
  placeholder?: string;
  /** Side of the trigger the popover opens on. @default "bottom" */
  side?: PopoverSide;
  /** Alignment along that side. @default "start" */
  align?: PopoverAlign;

  /* ── passed straight through to the panel ─────────────────────────────────────────────────── */

  formats?: readonly ColorFormat[];
  alpha?: boolean;
  modes?: readonly ColorKind[];
  eyedropper?: boolean;
  /** A CSS colour, or a `{ color, label }` whose `color` may be a `var()` — `token("brand-600")` for a house one. See `ColorPicker`. */
  swatches?: readonly (string | ColorSwatch)[];
  onAddSwatch?: (color: string) => void;
  /** Saved GRADIENTS, on the Gradient tab — a whole value, or a `{ gradient, label }`. See `ColorPicker`. */
  gradientSwatches?: readonly (GradientValue | GradientSwatch)[];
  onAddGradientSwatch?: (gradient: GradientValue) => void;
  /* No `addingSwatch` / `addingGradientSwatch` here, matching what this component already forwarded:
   * the in-flight affordance belongs to whoever owns the request, and under `commit="confirm"` this
   * bar's own footer is what a caller is watching. `<ColorPicker>` direct is where the spinner lives. */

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
  /** Whether the field column takes `w-full`. Bound the field with a width in `className` instead of
   *  reading this as a hug switch. @default true */
  fullWidth?: boolean;

  /* ── the FieldShell contract — all four caller slots (AGENTS §6) ───────────────────────────── */

  /** Start slot: a **node** renders as an icon; a **string** as a muted text affix. */
  leading?: React.ReactNode;
  /** End slot: a node renders as an icon; a string as a muted text affix. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. */
  trailingAddon?: React.ReactNode;

  /** Control density: `sm` (h-9) · `md` (h-10, default) · `lg` (h-11). @default "md" */
  size?: ControlSize;
  /** Name of the hidden input, for uncontrolled form submission. */
  name?: string;
  /** Id of the field group. */
  id?: string;
  labels?: ColorPickerLabels;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

/** The bar ladder every Field control shares. Spelled out rather than re-exported so the public type
 *  is this component's own, the way `InputSize` and `SelectSize` are. */
export type ColorInputSize = ControlSize;

const TRIGGER_CLASS = cn(
  "flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch bg-transparent text-left outline-none",
  "disabled:cursor-not-allowed"
);

const DEFAULT_VALUE: ColorPickerValue = { kind: "solid", color: "#000000" };

/** The Cancel/Apply row. Copy is per component, which is why it does not travel with the draft hook. */
function ColorApplyRow({ onCancel, onApply, labels }: { onCancel: () => void; onApply: () => void; labels?: ColorPickerLabels }) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  return (
    // The footer node owns its own gutter, on the same 16px as the panel's rows — `padding="none"`
    // hands ALL spacing to the caller, and that is what gives the seam above it no overhang.
    <div className="flex w-full items-center justify-end gap-3 px-4 py-3">
      <Button type="button" variant="secondary" color="neutral" size="sm" onClick={onCancel}>
        {t.cancel}
      </Button>
      <Button type="button" size="sm" onClick={onApply}>
        {t.apply}
      </Button>
    </div>
  );
}

export function ColorInput(props: ColorInputProps) {
  const {
    value,
    defaultValue = DEFAULT_VALUE,
    onValueChange,
    commit = "instant",
    placeholder: placeholderProp,
    side = "bottom",
    align = "start",
    formats,
    alpha,
    modes,
    eyedropper,
    swatches,
    onAddSwatch,
    gradientSwatches,
    onAddGradientSwatch,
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
    size = "md",
    name,
    id,
    labels,
    className,
  } = props;

  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const publishedLabels = usePublishedLabels("colorPicker", labels);
  const placeholder = placeholderProp ?? t.placeholder;

  const [committed, setCommitted] = useControllable(value, defaultValue, onValueChange);
  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const reactId = React.useId();
  const base = id ?? reactId;
  const labelId = label == null ? undefined : `${base}-label`;
  const valueId = `${base}-value`;
  const requiredId = `${base}-required`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : undefined;

  const picker = usePickerDraft<ColorPickerValue>(committed, commit, setCommitted);

  const css = toCss(committed);
  const printed = committed.kind === "solid" ? toHex(parseColor(committed.color, { quiet: true }) ?? { r: 0, g: 0, b: 0, a: 1 }) : css;
  const empty = committed.kind === "solid" && committed.color === "";

  const trigger = (
    <button
      type="button"
      disabled={disabled}
      // The label AND the current value, in that order: `aria-labelledby` REPLACES the button's own
      // text, so pointing it at the label alone would announce the field and never say which colour
      // is selected — the one thing a user tabbing past a picker needs.
      aria-labelledby={labelId == null ? undefined : [labelId, valueId, required && !hideRequiredIndicator ? requiredId : null].filter(Boolean).join(" ")}
      // The hint/error live on ids the frame was told to mint, because the control `Field` registered
      // is the HIDDEN input — Base UI's automatic `aria-describedby` lands there, which no screen
      // reader ever visits.
      aria-describedby={describedBy}
      aria-invalid={isInvalid || undefined}
      className={TRIGGER_CLASS}
    >
      {/* The component's OWN chrome, not a caller slot: `aria-hidden`, and it does not go through
          `<Slot>`. The value beside it already says the colour. */}
      <span aria-hidden className={cn(SWATCH_INNER, "size-4 shrink-0")} style={{ background: swatchPaint(css) }} />
      <span id={valueId} className={cn("truncate", empty ? "text-quaternary" : "font-medium")}>
        {empty ? placeholder : printed}
      </span>
      {/* `aria-required` is NOT legal on `role="button"`, so the requirement travels in the
          accessible NAME. The hidden input still carries the real `required` for form validity. */}
      {required && !hideRequiredIndicator ? (
        <span id={requiredId} className="sr-only">
          {t.required}
        </span>
      ) : null}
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
            // reads it with `has-*` rather than owning a variant it can never match.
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
            // The panel pads its own rows so each of them is full-bleed; a gutter here would inset
            // every row twice and stop the mode strip's rule at both edges.
            padding="none"
            // `panel`, for the reason `DatePicker` already documented: the `sm`/`md`/`lg` ladder is tuned
            // for a listbox-shaped surface. A 280px content column plus swatches exceeds `lg`'s 24rem
            // width, and the 24rem height cap would make the BODY scroll — which under a live drag moves
            // the track's rect MID-GESTURE, so the thumb jumps. `panel` bounds both axes by Base UI's own
            // measurement instead; the popup is `w-max`, so it still hugs its content.
            size="panel"
            dividers={commit === "confirm" ? "line" : "none"}
            aria-label={label ?? t.openPicker}
            footer={commit === "confirm" ? () => <ColorApplyRow onCancel={picker.close} onApply={picker.apply} labels={labels} /> : undefined}
          >
            <ColorPicker
              value={picker.draft}
              onValueChange={picker.setDraft}
              formats={formats}
              alpha={alpha}
              modes={modes}
              eyedropper={eyedropper}
              swatches={swatches}
              onAddSwatch={onAddSwatch}
              gradientSwatches={gradientSwatches}
              onAddGradientSwatch={onAddGradientSwatch}
              labels={labels}
            />
          </Popover>

          {/* The form value, as CSS — hidden, so `Field` registers it for validity and submission
              while the trigger stays the thing a user focuses. */}
          <Field.Control type="hidden" name={name} required={required} value={empty ? "" : css} readOnly />
        </FieldShell>
      </FieldFrame>
    </LabelsContext.Provider>
  );
}

ColorInput.displayName = "ColorInput";
