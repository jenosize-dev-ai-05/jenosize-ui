import * as React from 'react';
import { j as PaymentInputLabels } from './labels-DPrh0se9.js';

type CardType = "visa" | "mastercard" | "amex" | "unionpay" | "jcb" | "unknown";
/** Default digit cap — mirrors UUI's public, overridable `maxLength = 19` default.
 *  19 digits covers the longest real PANs (17–19-digit UnionPay); override per call
 *  (or via `PaymentInput`'s `maxDigits` prop) for stricter caps. */
declare const DEFAULT_MAX_DIGITS = 19;
/** Strip everything that isn't a digit. */
declare function onlyDigits(raw: string): string;
/** Detect the card brand by testing the whole number against the brand patterns. */
declare function detectCardType(raw: string): CardType;
/** Strip to digits, cap to `maxDigits` (default 19), and group by the DETECTED brand's
 *  printed spacing (Amex 4-6-5, everything else 4-4-4-4 — see {@link CARD_GROUPS}). */
declare function formatCardNumber(raw: string, maxDigits?: number): string;
/** The Luhn (mod-10) checksum every real card number satisfies. Digits only; a string with
 *  fewer than two digits is never valid. */
declare function luhnValid(raw: string): boolean;
/**
 * `true` when no LONGER valid length is still reachable for this number's brand — so a verdict
 * about it (notably a Luhn failure) is final rather than a guess about a half-typed number.
 *
 * This is the distinction {@link CARD_LENGTHS} alone cannot make. A Mastercard has one length, so
 * at 16 digits it is settled and a checksum error is certain. A Visa has 13/16/19, so at 13 the
 * number may simply be on its way to 16 — the same digits that would be "wrong" are "unfinished".
 * `maxDigits` bounds what is reachable, so a Visa-only checkout with `maxDigits={16}` settles at 16
 * and gets its instant verdict back.
 *
 * A number at no valid length at all is not settled either: there is nothing to be final about.
 */
declare function isLengthSettled(raw: string, maxDigits?: number): boolean;
/** `true` when the number has reached a complete length for its detected brand. Mid-typing
 *  numbers — and any `unknown` brand, whose length we can't know — are never "complete". */
declare function isCompleteCardNumber(raw: string, maxDigits?: number): boolean;
/** `true` only when a number is COMPLETE for its brand and its Luhn checksum is wrong — the
 *  "you mistyped a digit" signal. Never true mid-typing, and never for a {@link LUHN_EXEMPT}
 *  brand, so it can drive `invalid` without false positives. */
declare function hasChecksumError(raw: string, maxDigits?: number): boolean;
interface CardNumberEdit {
    /** The reformatted value. */
    value: string;
    /** Where the caret must be put back — count-of-digits-preserving, not end-of-string. */
    caret: number;
}
/**
 * Reformat after a user edit and say where the caret belongs.
 *
 * Re-masking on every keystroke is what makes a card field usable, and it is also what
 * makes naive implementations throw the caret to the end of the number the moment you edit
 * anywhere but the tail. The fix is to count DIGITS before the caret (separators move, digits
 * don't) and restore the caret after that same digit once the value is regrouped.
 *
 * `inputType` (from the native `InputEvent`) handles the other half of the problem: a
 * Backspace that lands on a separator deletes only that space, which the formatter puts
 * straight back — so the key press appears to do nothing. When we detect that no digit was
 * lost, we remove the adjacent digit instead, which is what the user meant.
 */
declare function applyCardNumberEdit(rawValue: string, caret: number, previous: string, maxDigits?: number, inputType?: string): CardNumberEdit;

type PaymentInputSize = "sm" | "md" | "lg";
interface PaymentInputChangeMeta {
    cardType: CardType;
    /** Digits only (no spaces). */
    digits: string;
    /** `false` only when `acceptedBrands` is set and a concrete brand outside it is detected. */
    accepted: boolean;
}
interface PaymentInputProps<A extends readonly CardType[] = readonly CardType[]> {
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
declare function PaymentInput<const A extends readonly CardType[] = readonly CardType[]>(props: PaymentInputProps<A>): React.JSX.Element;

export { type CardNumberEdit as C, DEFAULT_MAX_DIGITS as D, PaymentInput as P, type CardType as a, type PaymentInputChangeMeta as b, type PaymentInputProps as c, type PaymentInputSize as d, applyCardNumberEdit as e, detectCardType as f, formatCardNumber as g, hasChecksumError as h, isCompleteCardNumber as i, isLengthSettled as j, luhnValid as l, onlyDigits as o };
