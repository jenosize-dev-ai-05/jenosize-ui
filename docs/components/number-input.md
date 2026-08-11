# Number input

> Numeric field with custom stepper buttons — vertical (a stacked chevron column, the default) or horizontal (Minus/Plus flanking). Built on Base UI NumberField inside Field.

- **Status:** ready
- **Primitive:** Base UI `NumberField` (`NumberField.Root` / `Group` / `Input` / `Increment` / `Decrement`) wrapped in Base UI `Field` — best-in-slot because NumberField handles parsing, clamping, `Intl` formatting, press-and-hold + arrow-key stepping, and a hidden form input, while Field gives us label/description/error a11y wiring. `NumberField.Input` is a **text input with numeric affordances**, so there are no native browser spinner arrows to suppress.
- **Import:** `import { NumberInput } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Public surface is a **single** `<NumberInput>` component. Label, hint, and error are props — not exposed sub-parts. Internally it composes Field + NumberField:

```
<NumberInput>                  ← single public component (renders Field.Root)
 ├─ Field.Label                ← from `label` prop (required `*`: brand → red when invalid)
 ├─ NumberField.Root
 │   └─ NumberField.Group      ← our styled shell (inset ring, focus-within, overflow-hidden)
 │       ├─ vertical (default): Input · [ Increment (chevron up) / Decrement (chevron down) ] column
 │       └─ horizontal:         Decrement (–) · Input · Increment (+)
 ├─ Field.Description          ← from `hint` prop (accepts rich ReactNode)
 └─ Field.Error                ← from `error` prop / Field validity
```

## Usage

```tsx
import { NumberInput } from "jenosize-ui";

export function QuantityFields() {
  return (
    <>
      <NumberInput label="Quantity" defaultValue={1} min={0} max={99} />

      <NumberInput label="Seats" variant="horizontal" defaultValue={2} min={1} />

      <NumberInput label="Price" defaultValue={19.99} step={0.01} format={{ style: "currency", currency: "USD" }} />

      <NumberInput label="Amount" required error="Enter a value greater than 0." />
    </>
  );
}
```

## Props

| Prop                    | Type                                       | Default      | Description                                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"`                     | `"md"`       | Control height, padding, and text size.                                                                                                                                                                                                                                 |
| `variant`               | `"horizontal" \| "vertical"`               | `"vertical"` | `vertical` = a stacked chevron column at the end; `horizontal` = Minus/Plus flanking the field.                                                                                                                                                                         |
| `label`                 | `string`                                   | —            | Visible label (`Field.Label`), auto-associated. Omit only with an `aria-label`.                                                                                                                                                                                         |
| `hint`                  | `ReactNode`                                | —            | Helper text (`Field.Description`, rendered as a `<div>`). Hidden while an `error` shows.                                                                                                                                                                                |
| `tooltip`               | `string`                                   | —            | Help-circle tooltip trigger after the label (the tooltip's title line). Stays reachable even when the field is `disabled`.                                                                                                                                              |
| `tooltipDescription`    | `string`                                   | —            | Optional secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                         |
| `invalid`               | `boolean`                                  | `false`      | Error state: red border + error ring and `aria-invalid`.                                                                                                                                                                                                                |
| `error`                 | `string`                                   | `undefined`  | Optional error message (`Field.Error`, `aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                                                    |
| `disabled`              | `boolean`                                  | `false`      | Disables the field and both steppers.                                                                                                                                                                                                                                   |
| `readOnly`              | `boolean`                                  | `false`      | Value stays readable but locked.                                                                                                                                                                                                                                        |
| `required`              | `boolean`                                  | `false`      | Marks the hidden input required; label shows a `*` (brand, red when invalid).                                                                                                                                                                                           |
| `hideRequiredIndicator` | `boolean`                                  | `false`      | Suppress the label's visual `*` while keeping `required` semantics (UUI parity).                                                                                                                                                                                        |
| `fullWidth`             | `boolean`                                  | `true`       | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`). |
| `scrollFade`            | `boolean`                                  | `false`      | Fade the overflowing edge of the value as a scroll hint instead of a hard clip (border stays on the shell). Uses the shared `useControlScrollFade` / `useScrollFade` (src/lib/scroll-fade).                                                                             |
| `placeholder`           | `string`                                   | —            | Placeholder shown when empty. Colored `--color-text-quaternary`.                                                                                                                                                                                                        |
| `value`                 | `number \| null`                           | —            | Controlled numeric value (`null` = empty).                                                                                                                                                                                                                              |
| `defaultValue`          | `number`                                   | —            | Uncontrolled initial value.                                                                                                                                                                                                                                             |
| `min` / `max`           | `number`                                   | —            | Clamp bounds for stepping (arrows, buttons). Wheel scrubbing needs Base UI's `allowWheelScrub`, which this component does not expose.                                                                                                                                   |     |
| `step`                  | `number \| "any"`                          | `1`          | Amount per step. `"any"` disables step validation.                                                                                                                                                                                                                      |
| `smallStep`             | `number`                                   | `0.1`        | Step while the Alt key is held.                                                                                                                                                                                                                                         |
| `largeStep`             | `number`                                   | `10`         | Step while the Shift key is held.                                                                                                                                                                                                                                       |
| `format`                | `Intl.NumberFormatOptions`                 | —            | Formatting options (currency, percent, grouping, …).                                                                                                                                                                                                                    |
| `onValueChange`         | `(value: number \| null, details) => void` | —            | Fires when the numeric value changes (same signature as Base UI `NumberField.Root`).                                                                                                                                                                                    |
| `name` / `id`           | `string`                                   | —            | Form name (hidden input) / element id.                                                                                                                                                                                                                                  |
| `aria-label`            | `string`                                   | —            | Accessible name when no visible `label` is provided.                                                                                                                                                                                                                    |
| `labels`                | `NumberInputLabels`                        | —            | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                     |
| `className`             | `string`                                   | —            | **Layout/spacing only**, merged via `cn()`; never restyles internals.                                                                                                                                                                                                   |
| `leading`               | `ReactNode`                                | —            | Start slot: a **node** renders as an icon, a **string** as a muted text affix.                                                                                                                                                                                          |
| `trailing`              | `ReactNode`                                | —            | End slot; sits **outside** the component's own glyph, which shifts inward (the ordering rule — `src/components/field/shell.tsx`).                                                                                                                                       |
| `leadingAddon`          | `ReactNode`                                | —            | Bordered/interactive segment flush to the **start** edge — a unit, a `<NativeSelect seamless>`, or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`.                                                                                                  |
| `trailingAddon`         | `ReactNode`                                | —            | Bordered/interactive segment flush to the **end** edge.                                                                                                                                                                                                                 |

## Variants

- **variant** — **`"vertical"`** (default) · `"horizontal"`
  - `vertical`: the input sits left (left-aligned value); a 28px (`w-7`, `w-7.5` at lg) chevron column on the right (`border-l`) stacks Increment over Decrement (divided by `border-t`), quaternary chevrons (`--color-fg-quaternary`, hover `--color-fg-quaternary_hover`) with a thick 3px stroke (`size-3`; `size-3.5` + 2.57px stroke at lg).
  - `horizontal`: full-height icon-only Minus and Plus buttons flank the left-aligned input with **no divider** — UUI's tertiary look (`--color-text-tertiary`, hover `--color-bg-secondary`), `size-5` icons, size-keyed padding `px-2` / `px-2.5` / `px-3`.
- **size** — `"sm"` (`h-9`, `text-sm`) · **`"md"`** (`h-10`, `text-md`) · `"lg"` (`h-11`, `text-md`, `px-3.5`). All use `rounded-lg` (8px) (8px).
- **state** — **`"default"`** · `"error"` (border `--color-border-error_subtle`, ring `--color-focus-ring-error`; set via `invalid`/`error`).

## States

- **hover** — stepper buttons fill `--color-bg-secondary` and brighten one step (chevrons `--color-fg-quaternary` → `--color-fg-quaternary_hover`; Minus/Plus `--color-text-tertiary` → `--color-text-secondary`), pinned to 100ms linear; the field outline is unchanged.
- **focus-within** — the whole group widens its inset outline to 2px `--color-focus-ring` (`--color-focus-ring-error` in error state). Base UI steppers are `tabIndex={-1}` (never keyboard-focused), so this group affordance is the sole focus treatment.
- **disabled** — the whole control fades via `opacity-50` + `cursor-not-allowed` (resting colors retained), driven by Field.
- **read-only** — value visible but not editable.
- **min/max reached** — Base UI disables the relevant stepper button; it dims via `disabled:opacity-50` and shows `cursor-not-allowed`.
- **error** — red border/ring; `Field.Error` text uses `--color-text-error-primary`; the required `*` turns red.
- **label** — `--font-sans`, `--font-weight-medium`, `--text-sm`; required `*` is `--color-text-brand-tertiary` (→ `--color-text-error-primary` when invalid); `hideRequiredIndicator` suppresses it.
- **hint** — `Field.Description` uses `--color-text-tertiary` at `--text-sm`.

## Tokens used

- `--color-bg-primary`
- `--color-text-primary`
- `--color-text-tertiary`
- `--color-text-secondary`
- `--color-text-quaternary`
- `--color-fg-quaternary`
- `--color-fg-quaternary_hover`
- `--color-text-brand-secondary`
- `--color-text-error-primary`
- `--color-bg-secondary`
- `--color-border-primary`
- `--color-border-error_subtle`
- `--color-focus-ring`
- `--color-focus-ring-error`
- `rounded-lg` (8px)
- `--shadow-xs`
- `--font-sans`
- `--text-sm` (+ `--text-sm--line-height`)
- `--text-md` (+ `--text-md--line-height`)
- `--font-weight-medium`

## Accessibility

**Handled for free by Base UI NumberField + Field:**

- The control is an `<input type="text" inputmode="numeric">` carrying `aria-roledescription="Number field"` —
  deliberately NOT an ARIA `spinbutton`, so there is no `aria-valuenow`/`valuemin`/`valuemax` and the range is not
  announced. Base UI compensates by disabling the steppers at the bounds. (This section previously promised the
  spinbutton contract; a test asserting `getByRole("spinbutton")` will not find one.)
- **Arrow Up/Down** step and clamp. `Home`/`End` jump to `min`/`max`, but only when that bound is set.
  `Page Up`/`Page Down` are explicitly passed through to the browser and do NOT step.
- Increment/Decrement are real `<button>`s; **we** give them their `aria-label` "Increase" / "Decrease" (the
  primitive names nothing). They support press-and-hold and are disabled at the bounds.
- `Field.Label` is auto-associated with the input; `Field.Description` (hint) and `Field.Error` link via `aria-describedby`; the input gets `aria-invalid` when invalid.
- A hidden native input carries the numeric value for standard form submission, honoring `name`, `required`, `min`, `max`, and `step`.

**What we add:**

- A visible 2px focus ring on the whole group via `:focus-within`.
- Decorative stepper icons are `aria-hidden`; the accessible name comes from each button's `aria-label`.

## Fixed by design (what we deliberately do NOT expose)

- **No style variants** beyond size + orientation — single outlined look only.
- **No `color` or arbitrary color props**; error coloring comes only from `invalid` / `error` / validity.
- **No scrub-area cursor UI** — we omit `NumberField.ScrubArea` for a focused, opinionated stepper.
- **Not a compound API** — `label` / `hint` / `error` are props; the internal parts are not exported.
- **No polymorphic `as`** and **no per-part `className`/`style`**; `className` only adjusts outer layout.
