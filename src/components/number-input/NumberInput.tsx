import { NumberField, type NumberFieldRootProps } from "@base-ui/react/number-field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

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
  /** Stretch to `w-full` of the container. @default false */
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
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// Group shell mirrors Input's wrapper recipe, but `items-stretch` + `overflow-hidden`
// so the stepper segments butt flush and clip to the rounded corners. Icon sizing lives
// on the buttons (not the group) so the chevron column can shrink without a specificity war.
const SIZE: Record<NumberInputSize, string> = {
  sm: `h-9 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `h-10 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `h-11 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

// Horizontal Minus/Plus buttons: UUI's icon-only `tertiary` Button look (no border/fill
// at rest — NO divider between button and input; hover reveals a subtle fill). Icons pin
// to size-5 like UUI's sm/md/lg Buttons; padding is the icon-only p-2/p-2.5/p-3 scale.
// Base UI steppers are tabIndex={-1} (useNumberFieldButton), so they can never be
// keyboard-focused — the Group's focus-within outline is the only focus affordance,
// matching pointer reality; a per-button focus-visible outline would be dead code.
const STEP_BTN =
  "inline-flex shrink-0 cursor-pointer items-center justify-center self-stretch text-fg-muted outline-none " +
  "transition-colors duration-100 ease-linear hover:bg-bg-subtle hover:text-fg-secondary disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5";
const STEP_PX: Record<NumberInputSize, string> = { sm: "px-2", md: "px-2.5", lg: "px-3" };

// Vertical chevron column buttons (UUI: quaternary text, thick chevrons — the stroke
// thins as the glyph grows at lg). Same tabIndex={-1} note as STEP_BTN above.
const CHEVRON_BTN =
  "flex flex-1 cursor-pointer items-center justify-center text-fg-quaternary outline-none transition-colors duration-100 ease-linear " +
  "hover:bg-bg-subtle hover:text-fg-quaternary-hover disabled:cursor-not-allowed disabled:opacity-50";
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

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14" />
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

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function NumberInput(props: NumberInputProps) {
  const {
    size = "md",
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
    fullWidth = false,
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

  const { isInvalid, showError } = useFieldValidity(invalid, error);
  // Border is an outline on the Group (below), so masking the input is border-safe.
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade);

  // Untitled UI draws the number-field edge with an INSET OUTLINE (not a ring). An
  // outline paints on top of children, so the full-height stepper buttons can't cover
  // it (a ring is an inset box-shadow that child backgrounds paint over — the "eaten
  // border" bug). Focus widens it to 2px brand, matching every other field visually.
  const group = cn(
    "flex w-full items-stretch overflow-hidden bg-bg font-sans text-fg shadow-xs outline-1 -outline-offset-1 transition-all duration-100 ease-linear",
    "focus-within:outline-2 focus-within:-outline-offset-2",
    SIZE[size],
    isInvalid ? "outline-border-error focus-within:outline-ring-error" : "outline-border-strong focus-within:outline-ring",
    disabled && "cursor-not-allowed opacity-50"
  );

  const input = cn(
    "min-w-0 flex-1 bg-transparent outline-none placeholder:text-fg-subtle autofill:rounded-md autofill:text-fg disabled:cursor-not-allowed",
    size === "lg" ? "px-3.5" : "px-3"
  );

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
        <NumberField.Group className={group}>
          {variant === "horizontal" ? (
            <>
              <NumberField.Decrement aria-label="Decrease" className={cn(STEP_BTN, STEP_PX[size])}>
                <MinusIcon />
              </NumberField.Decrement>
              <NumberField.Input
                ref={fadeRef}
                style={fadeStyle}
                placeholder={placeholder}
                aria-label={ariaLabel}
                aria-invalid={isInvalid || undefined}
                className={input}
              />
              <NumberField.Increment aria-label="Increase" className={cn(STEP_BTN, STEP_PX[size])}>
                <PlusIcon />
              </NumberField.Increment>
            </>
          ) : (
            <>
              <NumberField.Input
                ref={fadeRef}
                style={fadeStyle}
                placeholder={placeholder}
                aria-label={ariaLabel}
                aria-invalid={isInvalid || undefined}
                className={input}
              />
              <div className={cn("flex shrink-0 flex-col self-stretch border-l border-border-strong", size === "lg" ? "w-7.5" : "w-7")}>
                <NumberField.Increment aria-label="Increase" className={cn(CHEVRON_BTN, CHEVRON_ICON[size])}>
                  <ChevronUpIcon />
                </NumberField.Increment>
                <NumberField.Decrement aria-label="Decrease" className={cn(CHEVRON_BTN, "border-t border-border-strong", CHEVRON_ICON[size])}>
                  <ChevronDownIcon />
                </NumberField.Decrement>
              </div>
            </>
          )}
        </NumberField.Group>
      </NumberField.Root>
    </FieldFrame>
  );
}
