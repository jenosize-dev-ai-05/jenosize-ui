import { NumberField, type NumberFieldRootProps } from "@base-ui/react/number-field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnPositiveNumber } from "../../lib/dev-warn";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { useControlScrollFade } from "../field/use-control-scroll-fade";
import { ChevronDownIcon, PlusIcon } from "../icons";

export type NumberInputSize = "sm" | "md" | "lg";
export type NumberInputVariant = "horizontal" | "vertical";

/** Same signature as Base UI's `NumberField.Root#onValueChange`. */
export type NumberInputOnValueChange = NonNullable<NumberFieldRootProps["onValueChange"]>;

export interface NumberInputProps {
  /** Control height/padding/text size. @default "md" */
  size?: NumberInputSize;
  /** `horizontal` = Minus/Plus flanking the field; `vertical` = a stacked chevron column at the end. @default "vertical" */
  variant?: NumberInputVariant;
  /** Visible label (`Field.Label`), auto-associated with the control. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Accepts rich content; hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Disables the field and both steppers. @default false */
  disabled?: boolean;
  /** Value stays readable but locked. @default false */
  readOnly?: boolean;
  /** Marks the hidden input required for form submission. @default false */
  required?: boolean;
  /** Suppress the label's visual `*` while keeping `required` semantics. @default false */
  hideRequiredIndicator?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-32`). @default true */
  fullWidth?: boolean;
  /** Fade the overflowing edge of the value as a scroll hint instead of a hard clip. @default false */
  scrollFade?: boolean;
  /** Placeholder shown when empty. */
  placeholder?: string;
  /** Name of the hidden input (form integration). */
  name?: string;
  /** Id of the underlying input. */
  id?: string;
  /** Controlled numeric value (`null` = empty). */
  value?: number | null;
  /** Uncontrolled initial value. */
  defaultValue?: number;
  /** Minimum value (clamps stepping). */
  min?: number;
  /** Maximum value (clamps stepping). */
  max?: number;
  /** Amount per step. `"any"` disables step validation. @default 1 */
  step?: number | "any";
  /** Step while the Alt key is held. @default 0.1 */
  smallStep?: number;
  /** Step while the Shift key is held. @default 10 */
  largeStep?: number;
  /** `Intl.NumberFormat` options (e.g. currency, percent). */
  format?: Intl.NumberFormatOptions;
  /** Fires when the numeric value changes. */
  onValueChange?: NumberInputOnValueChange;
  /** Accessible name when no visible `label` is provided. */
  "aria-label"?: string;
  /** Start slot: a **node** renders as an icon, a **string** as a muted text affix (`"$"`). Sits
   *  INSIDE the stepper segment, which stays flush at the edge (the ordering rule). */
  leading?: React.ReactNode;
  /** End slot: a **node** renders as an icon; a **string** as a muted text affix (`"kg"`, `"%"`). */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge. Nests inside the stepper, so its outer
   *  corner stays square. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// Group shell mirrors Input's wrapper recipe, but `items-stretch` + `overflow-hidden`
// so the stepper segments butt flush and clip to the rounded corners. Icon sizing lives
// on the buttons (not the group) so the chevron column can shrink without a specificity war.
// The steppers are `segment*` slots of the shared shell now, so they bleed through its horizontal
// padding to sit flush at the edge, and the digits stand off them by the shell's GAP. UUI's stand-off
// is 12/12/14px (it lived on the input as `px-3`/`px-3.5`), which is wider than the shared bar gap —
// so the gap is overridden per size rather than the padding being re-hand-rolled.
const STEP_GAP: Record<NumberInputSize, string> = { sm: "gap-3", md: "gap-3", lg: "gap-3.5" };

// Horizontal Minus/Plus buttons: UUI's icon-only `tertiary` Button look (no border/fill
// at rest — NO divider between button and input; hover reveals a subtle fill). Icons pin
// to size-5 like UUI's sm/md/lg Buttons; padding is the icon-only p-2/p-2.5/p-3 scale.
// Base UI steppers are tabIndex={-1} (useNumberFieldButton), so they can never be
// keyboard-focused — the Group's focus-within outline is the only focus affordance,
// matching pointer reality; a per-button focus-visible outline would be dead code.
// A disabled stepper fades its GLYPH, never its box: `opacity` on the button makes it a
// composited layer that paints ABOVE the Group's inset outline, so `disabled:opacity-50`
// washed the field's border (and the divider) over the stepper's width at min/max — the
// pale-purple-corner bug. Hover is `enabled:`-guarded too: `:hover` still matches a
// disabled button, so the resting fill used to appear on a dead stepper.
const STEP_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center self-stretch text-fg-muted outline-none " +
  "transition-colors duration-100 ease-linear enabled:hover:bg-bg-subtle enabled:hover:text-fg-secondary " +
  "disabled:cursor-not-allowed disabled:[&_svg]:opacity-50 [&_svg]:size-5";
const STEP_PX: Record<NumberInputSize, string> = { sm: "px-2", md: "px-2.5", lg: "px-3" };

// Vertical chevron column buttons (UUI: quaternary text, thick chevrons — the stroke
// thins as the glyph grows at lg). Same tabIndex={-1} note as STEP_BTN above, and the same
// glyph-only disabled fade — here the box ALSO owns the `border-t` divider, which an opacity
// layer would lift over the Group's outline as a gray notch in the focus ring.
const CHEVRON_BTN =
  "flex flex-1 cursor-pointer items-center justify-center text-fg-quaternary outline-none transition-colors duration-100 ease-linear " +
  "enabled:hover:bg-bg-subtle enabled:hover:text-fg-quaternary-hover disabled:cursor-not-allowed disabled:[&_svg]:opacity-50";
const CHEVRON_ICON: Record<NumberInputSize, string> = {
  sm: "[&_svg]:size-3 [&_svg]:[stroke-width:3px]",
  md: "[&_svg]:size-3 [&_svg]:[stroke-width:3px]",
  lg: "[&_svg]:size-3.5 [&_svg]:[stroke-width:2.57px]",
};

function MinusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
    </svg>
  );
}

function ChevronUpIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

export function NumberInput(props: NumberInputProps) {
  const {
    size = "md",
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    variant = "vertical",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    disabled = false,
    readOnly = false,
    required = false,
    hideRequiredIndicator = false,
    fullWidth = true,
    scrollFade = false,
    placeholder,
    name,
    id,
    value,
    defaultValue,
    min,
    max,
    step,
    smallStep,
    largeStep,
    format,
    onValueChange,
    className,
    "aria-label": ariaLabel,
  } = props;

  // Step SIZES, not counts. The integer guard was the wrong one and fired on this component's OWN
  // documented default: `smallStep` is `@default 0.1`, so spelling it explicitly warned, as did
  // every legitimate fractional step (0.25 hours, 0.001 currency). What is actually broken is a
  // non-positive or non-finite step — the ↑/↓ keys and both steppers then do nothing at all, with
  // no error to explain why. `step` owed the same tripwire and had none: `step={0}` type-checked
  // and made the whole control inert.
  warnPositiveNumber("NumberInput", "step", step === "any" ? undefined : step);
  warnPositiveNumber("NumberInput", "smallStep", smallStep);
  warnPositiveNumber("NumberInput", "largeStep", largeStep);

  const { isInvalid, showError } = useFieldValidity(invalid, error);
  // Border is an outline on the Group (below), so masking the input is border-safe.
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade);

  // No padding of its own — the shell supplies the outer padding and the stepper stand-off (gap).
  const input = "min-w-0 flex-1 bg-transparent outline-none placeholder:text-fg-subtle autofill:rounded-md autofill:text-fg disabled:cursor-not-allowed";

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      <NumberField.Root
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        min={min}
        max={max}
        step={step}
        smallStep={smallStep}
        largeStep={largeStep}
        format={format}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        onValueChange={onValueChange}
      >
        <FieldShell
          // The shell IS Base UI's `Group` (it owns the stepper press/hold behavior), so it comes in
          // through `render` — no `as` prop, AGENTS §4.
          render={<NumberField.Group />}
          size={size}
          invalid={isInvalid}
          disabled={disabled}
          leading={leading}
          trailing={trailing}
          leadingAddon={leadingAddon}
          trailingAddon={trailingAddon}
          // UUI's HORIZONTAL −/＋ are borderless; only the VERTICAL chevron column carries the
          // hairline. The segment slot owns that divider either way, so it is a flag here rather
          // than a `border-l` hand-rolled onto the column (which is what it used to be).
          segmentDivider={variant !== "horizontal"}
          segmentLeading={
            variant === "horizontal" ? (
              <NumberField.Decrement aria-label="Decrease" className={cn(STEP_BTN, STEP_PX[size])}>
                <MinusIcon />
              </NumberField.Decrement>
            ) : null
          }
          segmentTrailing={
            variant === "horizontal" ? (
              <NumberField.Increment aria-label="Increase" className={cn(STEP_BTN, STEP_PX[size])}>
                <PlusIcon />
              </NumberField.Increment>
            ) : (
              <div className={cn("flex flex-col self-stretch", size === "lg" ? "w-7.5" : "w-7")}>
                <NumberField.Increment aria-label="Increase" className={cn(CHEVRON_BTN, CHEVRON_ICON[size])}>
                  <ChevronUpIcon />
                </NumberField.Increment>
                <NumberField.Decrement aria-label="Decrease" className={cn(CHEVRON_BTN, "border-t border-border-strong", CHEVRON_ICON[size])}>
                  <ChevronDownIcon />
                </NumberField.Decrement>
              </div>
            )
          }
          className={STEP_GAP[size]}
        >
          <NumberField.Input
            ref={fadeRef}
            style={fadeStyle}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-invalid={isInvalid || undefined}
            className={input}
          />
        </FieldShell>
      </NumberField.Root>
    </FieldFrame>
  );
}
