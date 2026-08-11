import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnPositiveInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

import { CARD_ICON } from "./card-icons";
import {
  applyCardNumberEdit,
  type CardType,
  DEFAULT_MAX_DIGITS,
  detectCardType,
  formatCardNumber,
  hasChecksumError,
  isLengthSettled,
  onlyDigits,
} from "./detect-card-type";
import { PAYMENT_INPUT_LABELS, type PaymentInputLabels } from "./labels";

// Public: the brand marks are useful for "detected brand" readouts next to the field.
export { CARD_ICON } from "./card-icons";

export type PaymentInputSize = "sm" | "md" | "lg";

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
  /** Message shown when a **complete** number fails its Luhn checksum — a mistyped digit.
   *  Never shown mid-typing, and never for UnionPay (whose PANs are not guaranteed to satisfy
   *  Luhn). A parent `error` and an `acceptedBrands` rejection both take precedence.
   *  @default "Check the card number — a digit looks wrong." */
  luhnError?: string;
  /** Override the component's own copy — what `brandError` / `luhnError` default to. Merges under
   *  `<JenosizeUIProvider labels={{ paymentInput }}>`; see `docs/i18n-policy.md`. */
  labels?: PaymentInputLabels;
  /** Maximum number of digits accepted/formatted. @default 19 — UUI's overridable
   *  `maxLength` parity; the default covers 17–19-digit UnionPay PANs. */
  maxDigits?: number;
  /** Marks the field required for form submission. @default false */
  required?: boolean;
  /** Suppress the visual `*` while keeping `required` semantics (UUI parity). @default false */
  hideRequiredIndicator?: boolean;
  /** Disables the field. @default false */
  disabled?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
  fullWidth?: boolean;
  /** Fade the overflowing edge of the number as a scroll hint instead of a hard clip. @default false */
  scrollFade?: boolean;
  /** Placeholder shown when empty. @default "1234 1234 1234 1234" */
  placeholder?: string;
  /** Name of the input (form integration). */
  name?: string;
  /** Id of the underlying input. */
  id?: string;
  /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. Sits to the LEFT
   *  of the brand mark, which shifts right (the ordering rule — `src/components/field/shell.tsx`). */
  leading?: React.ReactNode;
  /** End slot: a **node** renders as an icon; a **string** as a muted text affix. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// The brand plate is a FLOW child of the shared shell (so a caller's `leading` can sit to its LEFT
// and push it right — the ordering rule). Its offset is therefore the shell's own left padding
// rather than an `absolute left-*`, and the 8px logo↔text gap is the shell's `gap`.
//
// UUI input-payment.tsx: logo at 6/8/10px + a 34px (`w-8.5`) plate + 8px ⇒ text at 48/50/52px, which
// is exactly its `pl-12`/`pl-12.5`/`pl-13`. Flow reproduces all three to the pixel — `sm` only needs
// `gap-2`, because the shared bar geometry runs a 6px gap at sm (see BAR_SIZE's note).
const LOGO_PL: Record<PaymentInputSize, string> = { sm: "pl-1.5 gap-2", md: "pl-2", lg: "pl-2.5" };

export function PaymentInput<const A extends readonly CardType[] = readonly CardType[]>(props: PaymentInputProps<A>) {
  const {
    size = "md",
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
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
    luhnError,
    labels,
    maxDigits = DEFAULT_MAX_DIGITS,
    required = false,
    hideRequiredIndicator = false,
    disabled = false,
    fullWidth = true,
    scrollFade = false,
    placeholder = "1234 1234 1234 1234",
    name,
    id,
    className,
  } = props;

  // Border/ring is on the shell (below), so masking the input is border-safe. We own the ref
  // (the caret restore below needs it) and lend it to the fade hook.
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade, "horizontal", inputRef);

  const isControlled = value !== undefined;
  // `formatCardNumber` clamps with `Math.max(0, maxDigits)`, which used to swallow a bad value
  // whole — a `maxDigits={0}` field simply accepted nothing, with no complaint anywhere.
  const t = useLabels("paymentInput", PAYMENT_INPUT_LABELS, labels);

  warnPositiveInt("PaymentInput", "maxDigits", maxDigits);

  const [internal, setInternal] = React.useState(() => formatCardNumber(defaultValue ?? "", maxDigits));
  const [focused, setFocused] = React.useState(false);
  const current = isControlled ? formatCardNumber(value, maxDigits) : internal;
  const cardType = detectCardType(current);

  // Icon: real brand wins once identified; otherwise fall back to the chosen default.
  const iconBrand = cardType === "unknown" ? (defaultBrand ?? "unknown") : cardType;

  // A concrete detected brand outside the accepted set is rejected. A still-unknown
  // number (empty / mid-typing) is never flagged here — completeness is the caller's job.
  const brandRejected = acceptedBrands != null && cardType !== "unknown" && !acceptedBrands.includes(cardType);
  // A wrong checksum on a COMPLETE number means a mistyped digit. Precedence: the caller's own
  // error first (it knows about declines), then "we don't take this card" (more actionable than
  // a checksum), then "check your digits".
  //
  // Suppressed WHILE TYPING when the number can still grow into a longer valid length for its
  // brand. Visa is 13/16/19, so digit 13 of an ordinary 16-digit Visa is itself a valid Visa
  // length whose checksum all but certainly fails — the field flashed "Check the card number" at
  // digit 13 and cleared again at 16, on 4 of the 5 standard test Visas. The digits were not
  // wrong, they were unfinished, and the pure helper cannot tell those apart from length alone.
  //
  // Focus is the missing signal, and only for the ambiguous case: a single-length brand
  // (Mastercard 16, Amex 15) is settled the moment it is complete and keeps its instant verdict,
  // and every brand reports on blur. So this defers a verdict, it never drops one.
  const checksumFailed = hasChecksumError(current, maxDigits) && (!focused || isLengthSettled(current, maxDigits));
  const parentHasError = error != null && error !== "";
  const effectiveError = parentHasError ? error : brandRejected ? (brandError ?? t.brandError) : checksumFailed ? (luhnError ?? t.luhnError) : undefined;
  const { isInvalid, showError } = useFieldValidity(invalid, effectiveError);

  // Where the caret must land after the value is re-masked. Set on every edit, consumed by the
  // layout effect below (and applied eagerly in the handler, for the no-re-render case).
  const caretRef = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || caretRef.current == null) return;
    const pos = caretRef.current;
    caretRef.current = null;
    if (el.selectionStart !== pos || el.selectionEnd !== pos) el.setSelectionRange(pos, pos);
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.target;
    // `inputType` distinguishes a Backspace that only ate a separator (see applyCardNumberEdit).
    const native = e.nativeEvent as Partial<InputEvent>;
    const inputType = typeof native.inputType === "string" ? native.inputType : undefined;
    const edit = applyCardNumberEdit(el.value, el.selectionStart ?? el.value.length, current, maxDigits, inputType);

    // Apply eagerly: when the masked result equals the value we already render, React has no
    // state change to reconcile, so nothing else would move the caret off the end.
    caretRef.current = edit.caret;
    if (el.value !== edit.value) el.value = edit.value;
    el.setSelectionRange(edit.caret, edit.caret);

    if (!isControlled) setInternal(edit.value);
    const ct = detectCardType(edit.value);
    const accepted = acceptedBrands == null || ct === "unknown" || acceptedBrands.includes(ct);
    onValueChange?.(edit.value, { cardType: ct, digits: onlyDigits(edit.value), accepted });
  }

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
      <FieldShell
        size={size}
        invalid={isInvalid}
        disabled={disabled}
        leading={leading}
        trailing={trailing}
        leadingAddon={leadingAddon}
        trailingAddon={trailingAddon}
        // The detected-brand plate is PaymentInput's OWN glyph, so the ordering rule places it
        // inside a caller's `leading` — pass a leading node and the brand slides right of it.
        glyphLeading={
          <span aria-hidden="true" className="pointer-events-none h-6 w-8.5 shrink-0 text-fg-quaternary">
            {CARD_ICON[iconBrand]}
          </span>
        }
        className={LOGO_PL[size]}
      >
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
          // Read only to defer the checksum verdict while a number can still grow — see the note
          // on `checksumFailed`. `PaymentInputProps` exposes no DOM passthrough, so there is no
          // caller handler to merge with here.
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          render={<input ref={fadeRef} />}
          style={fadeStyle}
          // `autofill:rounded-lg autofill:text-primary` — keep browser autofill
          // (common for cc-number) on our radius/foreground instead of UA defaults.
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-quaternary autofill:rounded-lg autofill:text-primary disabled:cursor-not-allowed"
          )}
        />
      </FieldShell>
    </FieldFrame>
  );
}
