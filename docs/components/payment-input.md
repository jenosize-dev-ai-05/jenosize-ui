# Payment input

> A card-number field that auto-detects the brand from the digits and shows its logo as a leading mark, grouping the number as you type. Built on Base UI Field.

- **Status:** draft
- **Primitive:** Base UI `Field` wrapping a native `<input>` — the brand logo is absolutely positioned over the padded input; detection/formatting are pure functions.
- **Import:** `import { PaymentInput } from "jenosizeui"`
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

Also exported: `detectCardType(raw)`, `formatCardNumber(raw, maxDigits?)` (default cap 19 digits), `DEFAULT_MAX_DIGITS`, the `CardType` type, and `CARD_ICON` (the brand marks — useful for "detected brand" readouts next to the field).

## Usage

```tsx
import { PaymentInput } from "jenosizeui";

export function Checkout() {
  return <PaymentInput label="Card number" onValueChange={(value, { cardType }) => console.log(value, cardType)} />;
}
```

## Props

| Prop                    | Type                                              | Default                            | Description                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"`                            | `"md"`                             | Control height/padding/text size.                                                                                                                                                             |
| `value`                 | `string`                                          | —                                  | Controlled card number (re-grouped on render).                                                                                                                                                |
| `defaultValue`          | `string`                                          | —                                  | Uncontrolled initial number.                                                                                                                                                                  |
| `onValueChange`         | `(value, { cardType, digits, accepted }) => void` | —                                  | Fires with the formatted value + detected brand/digits/accept flag.                                                                                                                           |
| `label`                 | `string`                                          | —                                  | Visible label; auto-associated.                                                                                                                                                               |
| `tooltip`               | `string`                                          | —                                  | Help-circle tooltip after the label (title line).                                                                                                                                             |
| `tooltipDescription`    | `string`                                          | —                                  | Secondary line under `tooltip` in the tooltip surface.                                                                                                                                        |
| `hint`                  | `ReactNode`                                       | —                                  | Helper text. Hidden while an `error` shows.                                                                                                                                                   |
| `invalid`               | `boolean`                                         | `false`                            | Error state + `aria-invalid`.                                                                                                                                                                 |
| `error`                 | `string`                                          | `undefined`                        | Error message; truthy `error` implies `invalid`. **Wins over the `acceptedBrands` error.**                                                                                                    |
| `acceptedBrands`        | `CardType[]`                                      | `undefined`                        | Restrict brands; a detected brand outside the set marks the field invalid.                                                                                                                    |
| `defaultBrand`          | `CardType`¹                                       | `"unknown"`                        | Resting logo while no brand is detected (display only; auto-detect still wins while typing).                                                                                                  |
| `brandError`            | `string`                                          | `"This card type isn't accepted."` | Message shown when the brand is outside `acceptedBrands`.                                                                                                                                     |
| `maxDigits`             | `number`                                          | `19`                               | Digit cap (UUI's overridable `maxLength` parity); the default fits 17–19-digit UnionPay PANs.                                                                                                 |
| `required`              | `boolean`                                         | `false`                            | Required; label shows `*` (brand, red when invalid).                                                                                                                                          |
| `hideRequiredIndicator` | `boolean`                                         | `false`                            | Hide the visual `*` while keeping `required` semantics (UUI parity).                                                                                                                          |
| `disabled`              | `boolean`                                         | `false`                            | Disables the field.                                                                                                                                                                           |
| `fullWidth`             | `boolean`                                         | `false`                            | Stretch to `w-full`.                                                                                                                                                                          |
| `scrollFade`            | `boolean`                                         | `false`                            | Fade the overflowing edge of the value as a scroll hint instead of a hard clip (border stays on the shell). Uses the shared `useControlScrollFade` / `useScrollFade` (`src/lib/scroll-fade`). |
| `placeholder`           | `string`                                          | `"1234 1234 1234 1234"`            | Placeholder.                                                                                                                                                                                  |
| `name` / `id`           | `string`                                          | —                                  | Form name / input id.                                                                                                                                                                         |
| `className`             | `string`                                          | —                                  | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                   |

¹ When `acceptedBrands` is passed as a literal tuple, `defaultBrand` is type-constrained to `acceptedBrands[number] | "unknown"` (a `const` generic) — e.g. `acceptedBrands={["visa","mastercard"]}` rejects `defaultBrand="amex"` at compile time. Without `acceptedBrands` (or with a widened `CardType[]`), it accepts any `CardType`.

## Variants

- **size** — `"sm"` (`h-9`) · **`"md"`** (`h-10`) · `"lg"` (`h-11`); the logo offset (`left-1.5/2/2.5`) and the input's left padding (`pl-12/12.5/13`) are bumped per size to clear the ~34px logo (UUI 1:1). All corners `--radius-md`.
- **brand** — auto-detected: `visa` · `mastercard` · `amex` · `discover` · `unionpay` · `unknown` (unrecognized numbers fall back to the Mastercard mark, matching Untitled UI). The marks are Untitled UI's real MIT vector artwork (34×24) on a white card face with a theme-aware `--color-border` hairline. `defaultBrand` overrides the icon **only while undetected**; `acceptedBrands` restricts which brands validate.
- **state** — **`"default"`** · `"error"`.

## States

- **focus-within** — 2px ring `--color-ring` (`--color-ring-error` in error).
- **disabled** — fades via `opacity-50` + `cursor-not-allowed`.
- **brand detected** — the leading logo swaps live as the number is typed; every brand groups in blocks of 4, capped at `maxDigits` (matching Untitled UI's detection + formatting 1:1).
- **autofill** — browser autofill (common for `cc-number`) keeps our radius/foreground via `autofill:rounded-md autofill:text-fg` (UUI parity).
- **error** — red border/ring; `Field.Error` uses `--color-fg-error`; required `*` turns red. Error precedence: parent `error` → `acceptedBrands` mismatch (`brandError`); a still-`unknown`/partial number is never auto-flagged.

## Tokens used

- `--color-bg`
- `--color-fg`
- `--color-fg-secondary`
- `--color-fg-subtle`
- `--color-fg-quaternary`
- `--color-fg-brand`
- `--color-fg-error`
- `--color-border` (card-mark hairline)
- `--color-border-strong`
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-md`
- `--shadow-xs`
- `--font-sans`
- `--text-sm` / `--text-md`
- `--font-weight-medium`

Brand logos are multi-color trademarks and are the **only** place literal brand hex is used (a sanctioned exception to the token rule); the card frame's hairline uses the theme-aware `stroke-border` class (`unknown` falls back to the Mastercard mark, UUI parity).

## Accessibility

- Real native `<input>` with `inputMode="numeric"` and `autoComplete="cc-number"` (browser autofill works).
- Without a `label`, the input takes `aria-label` from the `placeholder` (UUI parity), so an unlabeled field still has an accessible name.
- `Field.Label`/`Field.Description`/`Field.Error` wired via Base UI Field; `aria-invalid` when invalid.
- The brand logo is `aria-hidden` + `pointer-events-none` (decorative); the number is announced from the input value.

## Fixed by design

- **No expiry/CVC fields** — this is the card-number field only.
- **No brand override prop** — the brand is always detected from the digits.
- **Caret on mid-string edits** may jump to the end after reformatting (known v1 limitation).
- **No `color`/style props**; error coloring comes only from `invalid`/`error`/validity.
