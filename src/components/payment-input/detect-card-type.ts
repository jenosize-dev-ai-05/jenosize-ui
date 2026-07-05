export type CardType = "visa" | "mastercard" | "amex" | "discover" | "unionpay" | "unknown";

/** Default digit cap — mirrors UUI's public, overridable `maxLength = 19` default.
 *  19 digits covers the longest real PANs (17–19-digit UnionPay); override per call
 *  (or via `PaymentInput`'s `maxDigits` prop) for stricter caps. */
export const DEFAULT_MAX_DIGITS = 19;

/**
 * Card brands in match order — ported 1:1 from Untitled UI's `input-payment.tsx`.
 * Each pattern tests the WHOLE sanitized number (anchored), and the first match wins;
 * anything unmatched falls back to `unknown`.
 */
const CARD_PATTERNS: { card: CardType; pattern: RegExp }[] = [
  { card: "visa", pattern: /^4[0-9]{3,}$/ },
  { card: "mastercard", pattern: /^5[1-5][0-9]{2,}$/ },
  { card: "amex", pattern: /^3[47][0-9]{2,}$/ },
  { card: "discover", pattern: /^6(?:011|5[0-9]{2}|4[4-9][0-9])[0-9]{12}$/ },
  { card: "unionpay", pattern: /^(62|88)[0-9]{14,17}$/ },
];

/** Detect the card brand by testing the whole number against the UUI patterns. */
export function detectCardType(raw: string): CardType {
  const d = raw.replaceAll(/\D/g, "");
  return CARD_PATTERNS.find((c) => c.pattern.test(d))?.card ?? "unknown";
}

/** Strip to digits, cap to `maxDigits` (default 19 — UUI `maxLength` parity), and
 *  group as 4-4-4-4 for every brand (UUI parity). */
export function formatCardNumber(raw: string, maxDigits: number = DEFAULT_MAX_DIGITS): string {
  const digits = raw.replaceAll(/\D/g, "").slice(0, Math.max(0, maxDigits));
  return digits.match(/\d{1,4}/g)?.join(" ") ?? "";
}
