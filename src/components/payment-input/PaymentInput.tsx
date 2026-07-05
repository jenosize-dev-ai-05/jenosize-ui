import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

import { CARD_ICON } from "./card-icons";
import { type CardType, DEFAULT_MAX_DIGITS, detectCardType, formatCardNumber } from "./detect-card-type";

// Public: the brand marks are useful for "detected brand" readouts next to the field.
export { CARD_ICON } from "./card-icons";

export type PaymentInputSize = "sm" | "md" | "lg";

/** Fallback message when the typed brand is not in `acceptedBrands`. */
const DEFAULT_BRAND_ERROR = "This card type isn't accepted.";

export interface PaymentInputChangeMeta {
  cardType: CardType;
  /** Digits only (no spaces). */
  digits: string;
  /** `false` only when `acceptedBrands` is set and a concrete brand outside it is detected. */
  accepted: boolean;
}

export interface PaymentInputProps<A extends readonly CardType[] = readonly CardType[]> {
  /** Control height/padding/text size. @default "md" */
  size?: PaymentInputSize;
  /** Controlled card number (any format; re-grouped on render). */
  value?: string;
  /** Uncontrolled initial card number. */
  defaultValue?: string;
  /** Fires with the formatted value + detected brand/digits on every edit. */
  onValueChange?: (value: string, meta: PaymentInputChangeMeta) => void;
  /** Visible label (`Field.Label`), auto-associated with the control. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`.
   *  Takes precedence over any `acceptedBrands` brand error. */
  error?: string;
  /** Restrict accepted card brands. When set and the detected brand is not in the
   *  list, the field becomes invalid and shows `brandError`. A parent-supplied
   *  `error` always wins. @default undefined (accept all) */
  acceptedBrands?: A;
  /** Leading logo shown while no brand is detected (empty field or a number that
   *  hasn't matched yet). Display only — auto-detection still wins once a brand is
   *  identified while typing. Constrained to `acceptedBrands` (+ `"unknown"`) when that
   *  is passed as a literal; otherwise any `CardType`. @default "unknown" */
  defaultBrand?: A[number] | "unknown";
  /** Message shown when the detected brand is not in `acceptedBrands`.
   *  @default "This card type isn't accepted." */
  brandError?: string;
  /** Maximum number of digits accepted/formatted. @default 19 — UUI's overridable
   *  `maxLength` parity; the default covers 17–19-digit UnionPay PANs. */
  maxDigits?: number;
  /** Marks the field required for form submission. @default false */
  required?: boolean;
  /** Suppress the visual `*` while keeping `required` semantics (UUI parity). @default false */
  hideRequiredIndicator?: boolean;
  /** Disables the field. @default false */
  disabled?: boolean;
  /** Stretch to `w-full` of the container. @default false */
  fullWidth?: boolean;
  /** Fade the overflowing edge of the number as a scroll hint instead of a hard clip. @default false */
  scrollFade?: boolean;
  /** Placeholder shown when empty. @default "1234 1234 1234 1234" */
  placeholder?: string;
  /** Name of the input (form integration). */
  name?: string;
  /** Id of the underlying input. */
  id?: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// No horizontal padding on the shell — the brand logo is absolutely positioned and
// the input owns its own padding (bumped on the left to clear the ~34px logo).
const SIZE: Record<PaymentInputSize, string> = {
  sm: `h-9 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `h-10 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `h-11 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};
// UUI input-payment.tsx overrides the icon offset per size: sm left-1.5 / md left-2 / lg left-2.5.
const LOGO_POS: Record<PaymentInputSize, string> = { sm: "left-1.5", md: "left-2", lg: "left-2.5" };
const INPUT_PAD: Record<PaymentInputSize, string> = { sm: "pl-12 pr-3", md: "pl-12.5 pr-3", lg: "pl-13 pr-3.5" };

export function PaymentInput<const A extends readonly CardType[] = readonly CardType[]>(props: PaymentInputProps<A>) {
  const {
    size = "md",
    value,
    defaultValue,
    onValueChange,
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    defaultBrand,
    acceptedBrands,
    brandError,
    maxDigits = DEFAULT_MAX_DIGITS,
    required = false,
    hideRequiredIndicator = false,
    disabled = false,
    fullWidth = false,
    scrollFade = false,
    placeholder = "1234 1234 1234 1234",
    name,
    id,
    className,
  } = props;

  // Border/ring is on the shell (below), so masking the input is border-safe.
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade);

  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState(() => formatCardNumber(defaultValue ?? "", maxDigits));
  const current = isControlled ? formatCardNumber(value, maxDigits) : internal;
  const cardType = detectCardType(current);

  // Icon: real brand wins once identified; otherwise fall back to the chosen default.
  const iconBrand = cardType === "unknown" ? (defaultBrand ?? "unknown") : cardType;

  // A concrete detected brand outside the accepted set is rejected. A still-unknown
  // number (empty / mid-typing) is never flagged here — completeness is the caller's job.
  const brandRejected = acceptedBrands != null && cardType !== "unknown" && !acceptedBrands.includes(cardType);
  const parentHasError = error != null && error !== "";
  const effectiveError = parentHasError ? error : brandRejected ? (brandError ?? DEFAULT_BRAND_ERROR) : undefined;
  const { isInvalid, showError } = useFieldValidity(invalid, effectiveError);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const formatted = formatCardNumber(e.target.value, maxDigits);
    if (!isControlled) setInternal(formatted);
    const ct = detectCardType(formatted);
    const accepted = acceptedBrands == null || ct === "unknown" || acceptedBrands.includes(ct);
    onValueChange?.(formatted, { cardType: ct, digits: formatted.replaceAll(/\D/g, ""), accepted });
  }

  const shell = cn(
    "relative w-full bg-bg font-sans text-fg shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset",
    "focus-within:ring-2",
    SIZE[size],
    isInvalid ? "ring-border-error focus-within:ring-ring-error" : "ring-border-strong focus-within:ring-ring",
    disabled && "cursor-not-allowed opacity-50"
  );

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={effectiveError}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      name={name}
      fullWidth={fullWidth}
      className={className}
    >
      <div className={shell}>
        <span aria-hidden="true" className={cn("pointer-events-none absolute top-1/2 h-6 w-8.5 -translate-y-1/2 text-fg-quaternary", LOGO_POS[size])}>
          {CARD_ICON[iconBrand]}
        </span>
        <Field.Control
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="cc-number"
          // UUI parity: an unlabeled field takes its accessible name from the placeholder.
          aria-label={label ? undefined : placeholder}
          required={required}
          placeholder={placeholder}
          value={current}
          onChange={handleChange}
          render={<input ref={fadeRef} />}
          style={fadeStyle}
          // UUI: `autofill:rounded-lg autofill:text-primary` — keep browser autofill
          // (common for cc-number) on our radius/foreground instead of UA defaults.
          className={cn(
            "h-full w-full bg-transparent outline-none placeholder:text-fg-subtle autofill:rounded-md autofill:text-fg disabled:cursor-not-allowed",
            INPUT_PAD[size]
          )}
        />
      </div>
    </FieldFrame>
  );
}
