# Input

> Single-line text field with label, hint, and error wiring, plus optional icon/text affixes. Built on Base UI Field.

- **Status:** draft
- **Primitive:** Base UI `Field` (`Field.Root` / `Field.Label` / `Field.Control` / `Field.Description` / `Field.Error`) wrapping a native `<input>` — best-in-slot because Field gives us label/description/error a11y wiring and validity state for free while the control stays a real native input.
- **Import:** `import { Input } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Public surface is a **single** `<Input>` component. Label, hint, and error are props — not exposed sub-parts. Internally it composes Base UI Field:

```
<Input>                       ← single public component (renders Field.Root)
 ├─ Field.Label               ← from `label` prop
 ├─ control row (our styled wrapper)
 │   ├─ leadingIcon | prefix  ← optional start affix
 │   ├─ Field.Control         ← native <input>, receives all native props
 │   └─ trailingIcon | suffix ← optional end affix (password type owns this slot)
 ├─ Field.Description         ← from `hint` prop
 └─ Field.Error               ← from `error` prop / Field validity
```

## Usage

```tsx
import { Input } from "jenosizeui";
import { MailIcon } from "lucide-react";

export function SignUpFields() {
  return (
    <>
      <Input label="Email" type="email" name="email" placeholder="you@example.com" hint="We’ll never share your email." leadingIcon={<MailIcon />} required />

      <Input label="Password" type="password" /* auto-renders a show/hide toggle in the trailing slot */ name="password" autoComplete="new-password" />

      <Input label="Website" type="text" prefix="https://" /* static text affix */ placeholder="acme.com" />

      <Input label="Workspace" defaultValue="acme!" error="Only letters, numbers, and dashes are allowed." />
    </>
  );
}
```

## Props

### `<Input>` (the only public part)

| Prop                                                          | Type                                          | Default     | Description                                                                                                                                      |
| ------------------------------------------------------------- | --------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `size`                                                        | `"sm" \| "md" \| "lg"`                        | `"md"`      | Control height, padding, text size, and affix icon size.                                                                                         |
| `fullWidth`                                                   | `boolean`                                     | `false`     | Stretches the control to `w-full` of its container.                                                                                              |
| `type`                                                        | `"text" \| "email" \| "password" \| "number"` | `"text"`    | Native input type (fixed allow-list). `"password"` auto-adds a reveal toggle.                                                                    |
| `label`                                                       | `string`                                      | —           | Visible label text. Rendered as `Field.Label`, auto-associated with the control. Omit only for inputs labelled elsewhere (provide `aria-label`). |
| `hint`                                                        | `ReactNode`                                   | —           | Helper text under the field (`Field.Description`). Hidden while an `error` is shown.                                                             |
| `invalid`                                                     | `boolean`                                     | `false`     | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                              |
| `error`                                                       | `string`                                      | `undefined` | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.             |
| `leadingIcon`                                                 | `ReactNode`                                   | —           | Icon rendered at the start of the control. Sized + colored by us; not a button.                                                                  |
| `trailingIcon`                                                | `ReactNode`                                   | —           | Icon rendered at the end. Ignored when `type="password"` (reveal toggle owns that slot).                                                         |
| `prefix`                                                      | `string`                                      | —           | Static text affix at the start (e.g. `"https://"`). Mutually exclusive with `leadingIcon`.                                                       |
| `suffix`                                                      | `string`                                      | —           | Static text affix at the end (e.g. `"USD"`). Mutually exclusive with `trailingIcon`.                                                             |
| `placeholder`                                                 | `string`                                      | —           | Native placeholder. Colored with `--color-fg-subtle`.                                                                                            |
| `disabled`                                                    | `boolean`                                     | `false`     | Disables the control via Field (propagates to label + control).                                                                                  |
| `required`                                                    | `boolean`                                     | `false`     | Marks the field required; Field wires `aria-required` and the label shows a decorative `*`.                                                      |
| `value` / `defaultValue`                                      | `string \| number`                            | —           | Controlled / uncontrolled value, passed to `Field.Control`.                                                                                      |
| `onChange` / `onBlur` / `onFocus`                             | `(e) => void`                                 | —           | Native input handlers, passed through.                                                                                                           |
| `name` / `id` / `autoComplete` / `inputMode` / `readOnly` / … | native `<input>` attrs                        | —           | Spread onto `Field.Control`.                                                                                                                     |
| `className`                                                   | `string`                                      | —           | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                       |

> Native input props are forwarded to `Field.Control`. There is no `style`-on-control or per-part `className` escape hatch.

## Variants

Two visual axes. `type` and the affix slots are configuration, not visual variants.

- **size** — `"sm"` · **`"md"`** · `"lg"`
  - `sm`: `h-9`, `px-3`, `text-sm`, 16px icon, `gap-2`, `--radius-md`.
  - `md` (**default**): `h-10`, `px-3`, `text-md`, 20px icon, `gap-2`, `--radius-md`.
  - `lg`: `h-11`, `px-3.5`, `text-md`, 20px icon, `gap-2`, `--radius-lg`.
- **state** — **`"default"`** · `"error"`
  - `default`: background `--color-bg`, border `--color-border`, text `--color-fg`, `--shadow-xs`.
  - `error`: border `--color-border-error`, error text/icon `--color-fg-error`, focus ring `--color-ring-error`. Set via the `invalid` prop (or a truthy `error`) or Field validity — never styled directly.

## States

- **hover** — border darkens to `--color-border-strong` (no change in error state).
- **focus-visible** — 2px ring `--color-ring` + border `--color-border-brand`; in error state the ring is `--color-ring-error`. Shadow stays `--shadow-xs`.
- **disabled** — the whole control fades via `opacity-50` (resting colors retained) with `cursor-not-allowed` — matching Untitled UI, **not** a gray `bg-bg-muted` / `text-fg-disabled` swap. Driven by Field.
- **read-only** — visually identical to default (no ring on focus removal); value not editable.
- **error** — see error variant above; `Field.Error` text uses `--color-fg-error`.
- **label** — `Field.Label` uses `--font-sans`, `--font-weight-medium`, and `--text-sm`. When `required`, a decorative `*` (`--color-fg-brand`, `aria-hidden`) follows the label text.
- **hint** — `Field.Description` text uses `--color-fg-muted` at `--text-sm`.
- **placeholder** — placeholder text uses `--color-fg-subtle`.

(No loading, active, open, or selected states — not applicable to a text input.)

## Tokens used

- `--color-bg`
- `--color-fg`
- `--color-fg-muted`
- `--color-fg-subtle`
- `--color-fg-brand`
- `--color-fg-error`
- `--color-border`
- `--color-border-strong`
- `--color-border-brand`
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-md`
- `--radius-lg`
- `--shadow-xs`
- `--font-sans`
- `--text-sm` (+ `--text-sm--line-height`)
- `--text-md` (+ `--text-md--line-height`)
- `--font-weight-medium`

## Accessibility

**Handled for free by Base UI Field:**

- `Field.Label` is auto-associated with `Field.Control` (`htmlFor` ↔ generated `id`) — clicking the label focuses the input.
- `Field.Description` (hint) is linked via `aria-describedby`.
- `Field.Error` is linked via `aria-describedby` and the control gets `aria-invalid` when invalid.
- `required` / `disabled` propagate to the correct ARIA attributes and to the label/error parts.
- The control is a real native `<input>`, so caret, selection, typing, IME, and form submission are all native.

**What we add:**

- Visible focus ring via `:focus-visible` (token-driven), distinct from the always-on border.
- Decorative `leadingIcon` / `trailingIcon` are wrapped with `aria-hidden` and `pointer-events-none` so they aren't announced and don't steal focus.
- The `type="password"` reveal toggle is a real `<button type="button">` with `aria-label` "Show password" / "Hide password" and `aria-pressed`, reachable in tab order after the input.
- `prefix` / `suffix` text is decorative (`aria-hidden`); meaningful context must live in `label` or `hint`.

## Fixed by design (what we deliberately do NOT expose)

- **No style variants** beyond size — single outlined look only (no filled / underline / ghost).
- **No `color` or arbitrary color props**; error coloring comes only from the `invalid` / `error` prop / validity.
- **Only 4 `type` values** (`text` / `email` / `password` / `number`). No `tel` / `url` / `search` / `date` / `file` — use a dedicated component.
- **Not a compound API** — `label` / `hint` / `error` are props; the internal Field parts are not exported and cannot be individually restyled.
- **No polymorphic `as`** and **no per-part `className`/`style`**; `className` only adjusts outer wrapper layout.
- **Affixes are constrained** — one slot per side, `prefix`/`suffix` are plain strings only, icons are decorative (no clickable trailing-button slot besides the built-in password toggle).
- **No built-in number stepper UI** — native browser controls only.
- **No multiline** — use `Textarea`. **No select/dropdown addon** — use the relevant Select/InputGroup component.

## Do / Don't

- ✅ Use `label` + `hint` + `error` props and let Field own the a11y wiring.
- ✅ Pass native input props (`name`, `autoComplete`, `inputMode`, `onChange`) straight through.
- ✅ Use `fullWidth` to stretch the control, and `className` for grid placement (`col-span-2`).
- ✅ Use `leadingIcon` for context (mail, search) and `prefix`/`suffix` for static units (`https://`, `USD`).
- ❌ Don't hand-build your own `<label>`/error markup around `<Input>` — you'll break the auto-association.
- ❌ Don't use `className` (or any prop) to recolor the border, background, or text.
- ❌ Don't reach for `type` values outside the allow-list, or fake a textarea/select with this component.
- ❌ Don't put interactive controls inside `prefix`/`suffix` — they're decorative text only.
