# Payment input

> A card-number field that auto-detects the brand from the digits, shows its logo as a leading mark, and groups the number the way that brand prints it — with the caret staying put on mid-number edits and a Luhn check that catches a mistyped digit. Built on Base UI Field.

- **Status:** ready
- **Primitive:** Base UI `Field` wrapping a native `<input>` — the brand logo is absolutely positioned over the padded input; detection/formatting are pure functions.
- **Import:** `import { PaymentInput } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Public surface is a **single** `<PaymentInput>` component:

```
<PaymentInput>                  ← renders Field.Root
 ├─ Field.Label                 ← from `label` prop (required `*`: brand → red when invalid)
 ├─ field shell (relative)
 │   ├─ brand logo              ← absolutely positioned leading mark (Visa/MC/Amex/…)
 │   └─ Field.Control           ← native <input inputMode="numeric" autoComplete="cc-number">
 ├─ Field.Description           ← from `hint`
 └─ Field.Error                 ← from `error` / Field validity
```

Also exported, so a caller can reuse the field's own logic instead of re-deriving it:

| Export                                                        | What                                                                                                  |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `detectCardType(raw)`                                         | `CardType` from the digits (first anchored pattern wins).                                             |
| `formatCardNumber(raw, maxDigits?)`                           | Strip → cap (default 19) → group by the **detected brand's printed spacing**.                         |
| `luhnValid(raw)`                                              | The mod-10 checksum every real PAN satisfies.                                                         |
| `isCompleteCardNumber(raw, maxDigits?)`                       | Has the number reached a valid length for its brand?                                                  |
| `hasChecksumError(raw, maxDigits?)`                           | `true` only when **complete** and the checksum is wrong, and never for a Luhn-exempt brand.           |
| `isLengthSettled(raw, maxDigits?)`                            | Is the number at a valid length with **no longer one reachable** — so a checksum verdict is final?    |
| `applyCardNumberEdit(rawValue, caret, previous, max?, type?)` | `{ value, caret }` — the re-masked value plus where the caret belongs. The caret-stability primitive. |
| `onlyDigits(raw)`                                             | Digits only.                                                                                          |
| `DEFAULT_MAX_DIGITS`                                          | `19`.                                                                                                 |
| `CardType`, `CardNumberEdit`                                  | Types.                                                                                                |
| `CARD_ICON`                                                   | The brand marks, keyed by `CardType` — for "card on file" rows, receipts and detected-brand readouts. |

## Usage

```tsx
import { PaymentInput } from "jenosize-ui";

export function Checkout() {
  return <PaymentInput label="Card number" onValueChange={(value, { cardType }) => console.log(value, cardType)} />;
}
```

## Props

| Prop                    | Type                                              | Default                                          | Description                                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"`                            | `"md"`                                           | Control height/padding/text size.                                                                                                                                                                                                                                       |
| `value`                 | `string`                                          | —                                                | Controlled card number (re-grouped on render).                                                                                                                                                                                                                          |
| `defaultValue`          | `string`                                          | —                                                | Uncontrolled initial number.                                                                                                                                                                                                                                            |
| `onValueChange`         | `(value, { cardType, digits, accepted }) => void` | —                                                | Fires with the formatted value + detected brand/digits/accept flag.                                                                                                                                                                                                     |
| `label`                 | `string`                                          | —                                                | Visible label; auto-associated.                                                                                                                                                                                                                                         |
| `tooltip`               | `string`                                          | —                                                | Help-circle tooltip after the label (title line).                                                                                                                                                                                                                       |
| `tooltipDescription`    | `string`                                          | —                                                | Secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                                  |
| `hint`                  | `ReactNode`                                       | —                                                | Helper text. Hidden while an `error` shows.                                                                                                                                                                                                                             |
| `invalid`               | `boolean`                                         | `false`                                          | Error state + `aria-invalid`.                                                                                                                                                                                                                                           |
| `error`                 | `string`                                          | `undefined`                                      | Error message; truthy `error` implies `invalid`. **Wins over the `acceptedBrands` error.**                                                                                                                                                                              |
| `acceptedBrands`        | `CardType[]`                                      | `undefined`                                      | Restrict brands; a detected brand outside the set marks the field invalid.                                                                                                                                                                                              |
| `defaultBrand`          | `CardType`¹                                       | `"unknown"`                                      | Resting logo while no brand is detected (display only; auto-detect still wins while typing).                                                                                                                                                                            |
| `brandError`            | `string`                                          | `"This card type isn't accepted."`               | Message shown when the brand is outside `acceptedBrands`.                                                                                                                                                                                                               |
| `luhnError`             | `string`                                          | `"Check the card number — a digit looks wrong."` | Message shown when a **complete** number fails its Luhn checksum. Never mid-typing, never for UnionPay; outranked by `error` and `brandError`.                                                                                                                          |
| `maxDigits`             | `number`                                          | `19`                                             | Digit cap (UUI's overridable `maxLength` parity); the default fits 17–19-digit UnionPay PANs.                                                                                                                                                                           |
| `required`              | `boolean`                                         | `false`                                          | Required; label shows `*` (brand, red when invalid).                                                                                                                                                                                                                    |
| `hideRequiredIndicator` | `boolean`                                         | `false`                                          | Hide the visual `*` while keeping `required` semantics (UUI parity).                                                                                                                                                                                                    |
| `disabled`              | `boolean`                                         | `false`                                          | Disables the field.                                                                                                                                                                                                                                                     |
| `fullWidth`             | `boolean`                                         | `true`                                           | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`). |
| `scrollFade`            | `boolean`                                         | `false`                                          | Fade the overflowing edge of the value as a scroll hint instead of a hard clip (border stays on the shell). Uses the shared `useControlScrollFade` / `useScrollFade` (`src/lib/scroll-fade`).                                                                           |
| `placeholder`           | `string`                                          | `"1234 1234 1234 1234"`                          | Placeholder.                                                                                                                                                                                                                                                            |
| `name` / `id`           | `string`                                          | —                                                | Form name / input id.                                                                                                                                                                                                                                                   |
| `labels`                | `PaymentInputLabels`                              | —                                                | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                     |
| `className`             | `string`                                          | —                                                | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                             |
| `leading`               | `ReactNode`                                       | —                                                | Start slot: a **node** renders as an icon, a **string** as a muted text affix.                                                                                                                                                                                          |
| `trailing`              | `ReactNode`                                       | —                                                | End slot; sits **outside** the component's own glyph, which shifts inward (the ordering rule — `src/components/field/shell.tsx`).                                                                                                                                       |
| `leadingAddon`          | `ReactNode`                                       | —                                                | Bordered/interactive segment flush to the **start** edge — a unit, a `<NativeSelect seamless>`, or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`.                                                                                                  |
| `trailingAddon`         | `ReactNode`                                       | —                                                | Bordered/interactive segment flush to the **end** edge.                                                                                                                                                                                                                 |

¹ When `acceptedBrands` is passed as a literal tuple, `defaultBrand` is type-constrained to `acceptedBrands[number] | "unknown"` (a `const` generic) — e.g. `acceptedBrands={["visa","mastercard"]}` rejects `defaultBrand="amex"` at compile time. Without `acceptedBrands` (or with a widened `CardType[]`), it accepts any `CardType`.

## Variants

- **size** — `"sm"` (`h-9`) · **`"md"`** (`h-10`) · `"lg"` (`h-11`); the logo offset (`left-1.5/2/2.5`) and the input's left padding (`pl-12/12.5/13`) are bumped per size to clear the ~34px logo (UUI 1:1). All corners `rounded-lg` (8px).
- **brand** — auto-detected: `visa` · `mastercard` · `amex` · `unionpay` · `jcb` · `unknown`. The five brand marks are Untitled UI's real MIT vector artwork (34×24) on a white card face with a theme-aware `--color-border-secondary` hairline; `unknown` gets a **brandless** card mark of ours (chip ＋ two masked digit groups) on the same frame. `defaultBrand` overrides the icon **only while undetected**; `acceptedBrands` restricts which brands validate.
  - **JCB (3528–3589) is ours, not UUI's** — the one brand outside their five with a market case here (~80% of Japan's domestic market; widely issued/acquired in Thailand). Its prefix range collided with nothing, so adding it changed no existing detection.
  - **Discover is dropped** — ~2% of global card purchase volume and essentially US-only acceptance, so in a Thailand-first library it never earns its row (JCB and UnionPay both outrank it). Know the knock-on effect: `6011` / `65xx` / `644–649` numbers now detect as `unknown`, and an `unknown` brand has no known length, so those numbers are **never Luhn-checked** — a mistyped Discover digit goes unflagged rather than misreported.
  - Brands we deliberately did **not** add: Maestro (Mastercard stopped issuing it in 2023 precisely because its numbering doesn't work for e-commerce), Diners Club (rides the Discover network, negligible volume), Elo (Brazil-only) and RuPay (India-only) — the last two would also need exact-BIN patterns ahead of Visa, changing existing detections.
  - **Spacing is per brand**, matching what the card physically prints so a customer can compare group-for-group: **Amex `4-6-5`** (`3782 822463 10005`), everything else `4-4-4-4` (repeating 4s past the pattern, so a 19-digit UnionPay reads `4-4-4-4-3`). Source: Baymard Institute, "Credit Card IIN Ranges and Spacing Patterns". This is a **deliberate deviation from Untitled UI**, which groups every brand `4-4-4-x` and so renders Amex as `3782 8224 6310 005` — spacing the card never shows.
- **state** — **`"default"`** · `"error"`.

## States

- **focus-within** — 2px ring `--color-focus-ring` (`--color-focus-ring-error` in error).
- **disabled** — fades via `opacity-50` + `cursor-not-allowed`.
- **brand detected** — the leading logo swaps live as the number is typed; the number regroups to that brand's printed spacing, capped at `maxDigits`.
- **mid-number edit** — re-masking on every keystroke is what ejects the caret in naive card fields. We count **digits** before the caret (separators move, digits don't) and restore it after the same digit once the value regroups, so editing at position 2 of `4242 4242 4242 4242` leaves the caret at 2 instead of throwing it to the end. A Backspace/Delete that lands on a **separator** would otherwise appear to do nothing (the formatter puts the space straight back), so we remove the adjacent **digit** instead — the logic lives in `applyCardNumberEdit`, driven by the native `InputEvent.inputType`.
- **autofill** — browser autofill (common for `cc-number`) keeps our radius/foreground via `autofill:rounded-lg autofill:text-primary` (UUI parity).
- **checksum** — a **complete** number (a valid length for its detected brand) whose Luhn checksum fails is flagged with `luhnError`: the "you mistyped a digit" case. Two deliberate silences — nothing is flagged mid-typing, and **UnionPay is exempt** because its PANs are not guaranteed to satisfy Luhn (Baymard), so a checksum there would be a false accusation. An `unknown` brand has no known length and is therefore never checksummed either.

  "Mid-typing" is not just "too short": a brand with several valid lengths passes THROUGH the
  shorter ones. Digit 13 of an ordinary 16-digit Visa is itself a valid Visa length whose checksum
  all but certainly fails, so a length test alone would flag a perfectly good card. A verdict is
  therefore held until the length is **settled** — `isLengthSettled`, i.e. no longer valid length
  is reachable within `maxDigits` — or until the field is blurred. Single-length brands
  (Mastercard, Amex) are settled the moment they are complete and keep their instant feedback, and
  a Visa-only field with `maxDigits={16}` gets it back too.

- **error** — red border/ring; `Field.Error` uses `--color-text-error-primary`; required `*` turns red. Error precedence: parent `error` → `acceptedBrands` mismatch (`brandError`) → failed checksum (`luhnError`); a still-`unknown`/partial number is never auto-flagged.

## Tokens used

- `--color-bg-primary`
- `--color-text-primary`
- `--color-text-secondary`
- `--color-text-quaternary`
- `--color-fg-quaternary`
- `--color-text-brand-secondary`
- `--color-text-error-primary`
- `--color-border-secondary` (card-mark hairline)
- `--color-border-primary`
- `--color-border-error_subtle`
- `--color-focus-ring`
- `--color-focus-ring-error`
- `rounded-lg` (8px)
- `--shadow-xs`
- `--font-sans`
- `--text-sm` / `--text-md`
- `--font-weight-medium`

Brand logos are multi-color trademarks and are the **only** place literal brand hex is used (a sanctioned exception to the token rule); the card frame's hairline uses the theme-aware `stroke-border-secondary` class. The `unknown` mark is ours, not trademarked artwork, so it is the one mark drawn entirely from semantic tokens (`fill-fg-quaternary`).

## Accessibility

- Real native `<input>` with `inputMode="numeric"` and `autoComplete="cc-number"` (browser autofill works).
- Without a `label`, the input takes `aria-label` from the `placeholder` (UUI parity), so an unlabeled field still has an accessible name.
- `Field.Label`/`Field.Description`/`Field.Error` wired via Base UI Field; `aria-invalid` when invalid.
- The brand logo is `aria-hidden` + `pointer-events-none` (decorative); the number is announced from the input value.

## Fixed by design

- **No expiry/CVC fields** — this is the card-number field only.
- **No brand override prop, and no "pick your card type" select** — the brand is always detected from the digits. Asking the user to choose it is a legacy anti-pattern: the BIN already encodes the answer, and every major PSP's own SDK (Stripe Elements, Adyen Drop-in, Braintree Hosted Fields) dropped the field. The one legitimate network chooser is **co-badge selection** (EU IFR Art. 8 — a card carrying two networks), which is a routing choice made _after_ detection and belongs to the payment flow, not this input.
- **No Luhn opt-out** — every real card satisfies it, so a switch would only exist to accommodate fake numbers.
- **No "warning" state** — a checksum that can't be trusted (UnionPay) is simply not surfaced, rather than inventing a third validity tier outside the Field contract.
- **Client-side detection is cosmetic, not authoritative.** BIN ranges are reallocated continuously (and the industry moved from 6- to 8-digit BINs), so a hardcoded table drifts by design; `acceptedBrands` is a fast UX signal, never authorization. The processor is the authority — note that an undetected network stays `unknown` and `unknown` is **never** rejected by the gate.
- **No `color`/style props**; error coloring comes only from `invalid`/`error`/validity.
