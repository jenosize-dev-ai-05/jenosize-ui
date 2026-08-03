export type CardType = "visa" | "mastercard" | "amex" | "unionpay" | "jcb" | "unknown";

/** Default digit cap — mirrors UUI's public, overridable `maxLength = 19` default.
 *  19 digits covers the longest real PANs (17–19-digit UnionPay); override per call
 *  (or via `PaymentInput`'s `maxDigits` prop) for stricter caps. */
export const DEFAULT_MAX_DIGITS = 19;

/**
 * Card brands in match order. Each pattern tests the WHOLE sanitized number (anchored), and
 * the first match wins; anything unmatched falls back to `unknown`.
 *
 * The set is four of Untitled UI's five plus JCB — two deliberate deviations from their table:
 *
 * **JCB (3528–3589) is ours, not UUI's.** It is the one brand outside their five with a real
 * market case here — JCB is ~80% of Japan's domestic market and widely issued/acquired in
 * Thailand (Bangkok Bank acquires it). Its prefix range collides with nothing above it —
 * Amex is 34/37, so 35xx was previously `unknown`.
 *
 * **Discover is dropped.** ~2% of global card purchase volume with essentially US-only
 * acceptance, so in a Thailand-first library it never earns its row: JCB and UnionPay both
 * outrank it. Consequence to know about: `6011`/`65xx`/`644–649` numbers now detect as
 * `unknown`, which — because {@link CARD_LENGTHS} has no entry for `unknown` — also means they
 * are never Luhn-checked. A mistyped Discover digit goes unflagged rather than misreported.
 */
const CARD_PATTERNS: { card: CardType; pattern: RegExp }[] = [
  { card: "visa", pattern: /^4[0-9]{3,}$/ },
  { card: "mastercard", pattern: /^5[1-5][0-9]{2,}$/ },
  { card: "amex", pattern: /^3[47][0-9]{2,}$/ },
  { card: "jcb", pattern: /^35(2[89]|[3-8][0-9])[0-9]*$/ },
  { card: "unionpay", pattern: /^(62|88)[0-9]{14,17}$/ },
];

/**
 * Digit grouping per brand — the spacing **printed on the physical card**, so someone
 * copying a number can compare it group-for-group (the single biggest source of mistyped
 * PANs). Source: Baymard Institute, "Credit Card IIN Ranges and Spacing Patterns".
 *
 * Amex is the outlier at 4-6-5 (`3782 822463 10005`). Everything else is 4-4-4-4, and past
 * the listed groups the formatter keeps chunking by 4 — which is what makes a 19-digit
 * UnionPay PAN read 4-4-4-4-3.
 *
 * NOTE this is a deliberate deviation from Untitled UI, which groups every brand as 4-4-4-x
 * and therefore renders Amex as `3782 8224 6310 005` — spacing the card itself never shows.
 * The visual contract is 1:1 on chrome, not on a formatter bug.
 */
const CARD_GROUPS: Record<CardType, readonly number[]> = {
  visa: [4, 4, 4, 4],
  mastercard: [4, 4, 4, 4],
  amex: [4, 6, 5],
  unionpay: [4, 4, 4, 4],
  jcb: [4, 4, 4, 4],
  unknown: [4, 4, 4, 4],
};

/**
 * Known-good total digit counts per brand — the lengths at which a number is **complete**
 * and therefore worth checksumming (see {@link hasChecksumError}).
 *
 * Under-listing just means less validation. An empty list (`unknown`) means "never checksum" —
 * we don't know when such a number is done.
 *
 * Over-listing is safe for {@link isCompleteCardNumber} — a 19-digit Visa really is complete — but
 * it is NOT safe for a checksum verdict, and this comment used to claim it was ("an extra entry can
 * only add validation, never a false error"). A brand with several valid lengths has SHORTER ones
 * that a longer number passes THROUGH while being typed: digit 13 of a 16-digit Visa is a valid
 * Visa length, and its Luhn all but certainly fails (4 of the 5 standard test Visas do), so the
 * field turned red mid-typing and green again at 16. The list is right; the inference from it was
 * wrong. {@link isLengthSettled} is what separates the two questions.
 */
const CARD_LENGTHS: Record<CardType, readonly number[]> = {
  visa: [13, 16, 19],
  mastercard: [16],
  amex: [15],
  unionpay: [16, 17, 18, 19],
  jcb: [16, 17, 18, 19],
  unknown: [],
};

/** Brands whose PANs are NOT guaranteed to satisfy Luhn, so a failed checksum means nothing.
 *  Baymard: "Luhn validation applies to all cards except some China UnionPay cards" — for
 *  UnionPay a checksum is a warning signal at best, never a validity verdict, so we never
 *  fail the field on it. (There is no "warning" state in the Field contract by design.) */
const LUHN_EXEMPT: ReadonlySet<CardType> = new Set(["unionpay"]);

/** Strip everything that isn't a digit. */
export function onlyDigits(raw: string): string {
  return raw.replaceAll(/\D/g, "");
}

/** Detect the card brand by testing the whole number against the brand patterns. */
export function detectCardType(raw: string): CardType {
  const d = onlyDigits(raw);
  return CARD_PATTERNS.find((c) => c.pattern.test(d))?.card ?? "unknown";
}

/** Group `digits` by the given pattern, repeating 4s once the pattern runs out. */
function groupDigits(digits: string, groups: readonly number[]): string {
  const out: string[] = [];
  for (let i = 0, g = 0; i < digits.length; g++) {
    const size = Math.max(1, groups[g] ?? 4);
    out.push(digits.slice(i, i + size));
    i += size;
  }
  return out.join(" ");
}

/** Strip to digits, cap to `maxDigits` (default 19), and group by the DETECTED brand's
 *  printed spacing (Amex 4-6-5, everything else 4-4-4-4 — see {@link CARD_GROUPS}). */
export function formatCardNumber(raw: string, maxDigits: number = DEFAULT_MAX_DIGITS): string {
  const digits = onlyDigits(raw).slice(0, Math.max(0, maxDigits));
  return groupDigits(digits, CARD_GROUPS[detectCardType(digits)]);
}

/** The Luhn (mod-10) checksum every real card number satisfies. Digits only; a string with
 *  fewer than two digits is never valid. */
export function luhnValid(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length < 2) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = (digits.codePointAt(i) ?? 0) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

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
export function isLengthSettled(raw: string, maxDigits: number = DEFAULT_MAX_DIGITS): boolean {
  const cap = Math.max(0, maxDigits);
  const digits = onlyDigits(raw).slice(0, cap);
  const lengths = CARD_LENGTHS[detectCardType(digits)];
  if (!lengths.includes(digits.length)) return false;
  return lengths.every((l) => l <= digits.length || l > cap);
}

/** `true` when the number has reached a complete length for its detected brand. Mid-typing
 *  numbers — and any `unknown` brand, whose length we can't know — are never "complete". */
export function isCompleteCardNumber(raw: string, maxDigits: number = DEFAULT_MAX_DIGITS): boolean {
  const digits = onlyDigits(raw).slice(0, Math.max(0, maxDigits));
  return CARD_LENGTHS[detectCardType(digits)].includes(digits.length);
}

/** `true` only when a number is COMPLETE for its brand and its Luhn checksum is wrong — the
 *  "you mistyped a digit" signal. Never true mid-typing, and never for a {@link LUHN_EXEMPT}
 *  brand, so it can drive `invalid` without false positives. */
export function hasChecksumError(raw: string, maxDigits: number = DEFAULT_MAX_DIGITS): boolean {
  const digits = onlyDigits(raw).slice(0, Math.max(0, maxDigits));
  const brand = detectCardType(digits);
  if (LUHN_EXEMPT.has(brand)) return false;
  if (!CARD_LENGTHS[brand].includes(digits.length)) return false;
  return !luhnValid(digits);
}

/** Index in `formatted` just after its `n`th digit — where a caret sitting after `n` digits
 *  belongs once the separators have moved. */
function caretAfterDigits(formatted: string, n: number): number {
  if (n <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    const c = formatted.codePointAt(i) ?? 0;
    if (c >= 48 && c <= 57 && ++seen === n) return i + 1;
  }
  return formatted.length;
}

export interface CardNumberEdit {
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
export function applyCardNumberEdit(
  rawValue: string,
  caret: number,
  previous: string,
  maxDigits: number = DEFAULT_MAX_DIGITS,
  inputType?: string
): CardNumberEdit {
  let digits = onlyDigits(rawValue).slice(0, Math.max(0, maxDigits));
  let before = onlyDigits(rawValue.slice(0, caret)).length;

  // Characters were removed but no digit was: the edit hit a separator only.
  const separatorOnlyDelete = rawValue.length < previous.length && digits.length === onlyDigits(previous).slice(0, Math.max(0, maxDigits)).length;
  if (separatorOnlyDelete) {
    if (inputType === "deleteContentBackward" && before > 0) {
      digits = digits.slice(0, before - 1) + digits.slice(before);
      before -= 1;
    } else if (inputType === "deleteContentForward" && before < digits.length) {
      digits = digits.slice(0, before) + digits.slice(before + 1);
    }
  }

  const value = groupDigits(digits, CARD_GROUPS[detectCardType(digits)]);
  return { value, caret: caretAfterDigits(value, before) };
}
