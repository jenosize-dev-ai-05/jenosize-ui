# Checkbox

> A single boolean/tri-state checkbox with fixed brand styling, optional label and supporting description.

- **Status:** draft
- **Primitive:** Base UI `Checkbox.Root` + `Checkbox.Indicator` — _gives us correct role, `aria-checked` (incl. `mixed`), Space-toggle, hidden form input, and indeterminate handling for free; we only own the look._
- **Import:** `import { Checkbox } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

A single styled component. Internally it wraps the Base UI primitive parts and a text column inside one `<label>` so the whole row is clickable and associated.

```
Checkbox                      (our wrapper = <label>, owns layout + size)
 ├─ Checkbox.Root             (Base UI — the 16/20px square control)
 │   └─ Checkbox.Indicator    (Base UI — check ✓ when checked, dash – when indeterminate)
 └─ text column               (rendered only when label/description provided)
     ├─ label                 (Label text style)
     └─ description           (optional supporting text)
```

No compound sub-components are exported — `Checkbox.Root` etc. stay internal.

## Usage

```tsx
import { useState } from "react";
import { Checkbox } from "jenosizeui";

export function Example() {
  const [checked, setChecked] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      {/* Label + description, controlled */}
      <Checkbox checked={checked} onCheckedChange={setChecked} label="Email notifications" description="Get notified when someone mentions you." />

      {/* Small, uncontrolled */}
      <Checkbox size="sm" defaultChecked label="Remember me" />

      {/* Tri-state header checkbox */}
      <Checkbox indeterminate label="Select all" />

      {/* Bare control (no visible label) — must pass aria-label */}
      <Checkbox aria-label="Accept row" name="row-1" value="1" />

      {/* Invalid (form validation) */}
      <Checkbox invalid required label="I agree to the terms" />
    </div>
  );
}
```

## Props

### `Checkbox`

| Prop              | Type                                       | Default     | Description                                                                                                                          |
| ----------------- | ------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `size`            | `"sm" \| "md"`                             | `"md"`      | Control + text size. `sm` = 16px box, `md` = 20px box.                                                                               |
| `label`           | `ReactNode`                                | `undefined` | Visible label text. Renders the text column; clicking it toggles the box.                                                            |
| `description`     | `ReactNode`                                | `undefined` | Optional supporting text under the label. Linked via `aria-describedby`.                                                             |
| `checked`         | `boolean`                                  | `undefined` | Controlled checked state. Pair with `onCheckedChange`.                                                                               |
| `defaultChecked`  | `boolean`                                  | `false`     | Initial checked state when uncontrolled.                                                                                             |
| `indeterminate`   | `boolean`                                  | `false`     | Tri-state "mixed" visual (dash). Independent of `checked`; sets `aria-checked="mixed"`.                                              |
| `onCheckedChange` | `(checked: boolean, event: Event) => void` | `undefined` | Fires on toggle with the next checked value.                                                                                         |
| `disabled`        | `boolean`                                  | `false`     | Non-interactive + muted styling.                                                                                                     |
| `required`        | `boolean`                                  | `false`     | Marks the field required for form submission (`aria-required`).                                                                      |
| `invalid`         | `boolean`                                  | `false`     | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                  |
| `error`           | `string`                                   | `undefined` | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`. |
| `name`            | `string`                                   | `undefined` | Form field name for the hidden native input.                                                                                         |
| `value`           | `string`                                   | `"on"`      | Submitted value when checked.                                                                                                        |
| `id`              | `string`                                   | auto        | Input id; auto-generated for label association if omitted.                                                                           |
| `inputRef`        | `Ref<HTMLInputElement>`                    | `undefined` | Ref forwarded to the hidden native input (Base UI passthrough).                                                                      |
| `className`       | `string`                                   | `undefined` | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                           |

`aria-label` / `aria-labelledby` are accepted (standard input attrs) for the bare, no-visible-label case.

## Variants

- **`size`** — **`md`** (default) | `sm`
  - `md`: 20px box (`size-5`), `--radius-sm` corners, 14px check icon, gap-3 to text, label `--color-fg` / `--text-sm` / `--font-weight-medium`, description `--text-sm` / `--font-weight-normal` / `--color-fg-muted`.
  - `sm`: 16px box (`size-4`), `--radius-xs` corners, 12px check icon, gap-2 to text, label `--color-fg` / `--text-sm` / `--font-weight-medium`, description `--text-sm` / `--font-weight-normal` / `--color-fg-muted`.

Size is the only variant axis. Checked / indeterminate / invalid are **states**, not variants, and the fill is always brand — there is no color or shape variant.

## States

| State                   | Visual change                                                                | Token(s)                                                    |
| ----------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------- |
| unchecked (rest)        | White box, 1px strong-gray border                                            | `--color-bg`, `--color-border-strong`                       |
| hover (unchecked)       | Border turns brand, faint brand tint fill                                    | `--color-border-brand`, `--color-bg-brand-soft`             |
| checked / indeterminate | Brand fill, brand border, white glyph                                        | `--color-bg-brand`, `--color-fg-on-brand`                   |
| hover (checked)         | Darker brand fill                                                            | `--color-bg-brand-hover`                                    |
| focus-visible           | 2px focus ring offset around the box                                         | `--color-ring`                                              |
| active (pressing)       | Brand tint fill on the box                                                   | `--color-bg-brand-soft`                                     |
| disabled                | Muted fill, soft border, disabled glyph; label + description dim; no pointer | `--color-bg-muted`, `--color-border`, `--color-fg-disabled` |
| invalid (error)         | Red border; focus ring switches to error ring                                | `--color-border-error`, `--color-ring-error`                |

Indeterminate uses the same brand fill as checked but renders a dash glyph instead of the check; toggling clears it to checked.

## Tokens used

- `--color-bg`
- `--color-bg-muted`
- `--color-bg-brand`
- `--color-bg-brand-hover`
- `--color-bg-brand-soft`
- `--color-fg`
- `--color-fg-muted`
- `--color-fg-on-brand`
- `--color-fg-disabled`
- `--color-border`
- `--color-border-strong`
- `--color-border-brand`
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-xs`
- `--radius-sm`
- `--font-weight-medium`
- `--font-weight-normal`
- `--text-sm` (+ `--text-sm--line-height`)

## Accessibility

**From the primitive (Base UI Checkbox):**

- Renders a visually-hidden native `<input type="checkbox">`, so it exposes real checkbox semantics and participates in forms.
- Manages `aria-checked` including `"mixed"` for the indeterminate state.
- Keyboard: <kbd>Space</kbd> toggles; the control is in the natural tab order and receives focus.
- Reflects `disabled`, `required` and emits `data-checked` / `data-unchecked` / `data-indeterminate` / `data-disabled` state attributes used for styling.

**What we add:**

- Wrapping the control + text in a single `<label>` so the visible `label` and `description` are associated and clickable.
- `aria-describedby` wiring the `description` to the input.
- `aria-invalid` driven by the `invalid` prop.
- A `focus-visible` ring (keyboard-only) using `--color-ring` (or `--color-ring-error` when invalid).
- When no `label` is provided, the consumer is expected to pass `aria-label` / `aria-labelledby` (documented, not enforced).

## Fixed by design (what we deliberately do NOT expose)

- **No compound API** — `Checkbox.Root` / `Checkbox.Indicator` stay internal; you cannot recompose the parts.
- **No sizes beyond `sm | md`** — no `lg`, no `xl`.
- **No custom shapes** — always a rounded square; no circle/radio look, no custom radius prop.
- **No color variants** — fill is always brand. No success/warning/neutral checkbox colors; `invalid` is the only state-driven color shift.
- **No custom check icon** — the check and dash glyphs are fixed.
- **No polymorphic `as` / Base UI `render` passthrough** for restyling internals.
- **No built-in checkbox group / select-all logic** — this is a single control; compose groups yourself.
- **`className` is layout-only** — it may adjust outer spacing/placement, never the box, border, or glyph styling.

## Do / Don't

- ✅ Use `label` (and optional `description`) for a self-contained, clickable row.
- ✅ Use `indeterminate` for "select all" headers that reflect a partial selection.
- ✅ Pass `aria-label` when you intentionally render a bare checkbox with no visible label.
- ✅ Use `invalid` + `required` together for form validation feedback.
- ❌ Don't use `className` to recolor or resize the box — pick a `size`, keep the brand fill.
- ❌ Don't fake a radio with this; use the Radio component for single-select groups.
- ❌ Don't render a checkbox with no `label` and no `aria-label` — it will be unlabeled for AT.
