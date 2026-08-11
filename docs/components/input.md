# Input

> Single-line text field with label, hint, and error wiring, plus optional icon/text affixes. Built on Base UI Field.

- **Status:** ready
- **Primitive:** Base UI `Field` (`Field.Root` / `Field.Label` / `Field.Control` / `Field.Description` / `Field.Error`) wrapping a native `<input>` — best-in-slot because Field gives us label/description/error a11y wiring and validity state for free while the control stays a real native input.
- **Import:** `import { Input } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Public surface is a **single** `<Input>` component. Label, hint, and error are props — not exposed sub-parts. Internally it composes Base UI Field:

```
<Input>                       ← single public component (renders Field.Root)
 ├─ Field.Label               ← from `label` prop (required `*`: brand-tertiary → red when invalid;
 │                               optional help-circle tooltip from `tooltip`/`tooltipDescription`)
 ├─ control row (our styled wrapper)
 │   ├─ leadingAddon          ← optional bordered/interactive segment (InputAddon, <select>, <Button>)
 │   ├─ leading               ← optional start slot (node = icon fg-quaternary; string = text affix fg-muted)
 │   ├─ Field.Control         ← native <input>, receives all native props
 │   ├─ trailing              ← optional end slot (node = icon; string = text affix; password type owns this slot)
 │   └─ trailingAddon         ← optional bordered/interactive segment
 ├─ Field.Description         ← from `hint` prop (accepts rich ReactNode)
 └─ Field.Error               ← from `error` prop / Field validity
```

## Usage

```tsx
import { Input, Button } from "jenosize-ui";
import { MailIcon, CopyIcon } from "lucide-react";

export function SignUpFields() {
  return (
    <>
      <Input label="Email" type="email" name="email" placeholder="you@example.com" hint="We’ll never share your email." leading={<MailIcon />} required />

      <Input label="Password" type="password" /* auto-renders a show/hide toggle in the trailing slot */ name="password" autoComplete="new-password" />

      <Input label="Website" type="text" leading="https://" /* static text affix */ placeholder="acme.com" />

      <Input
        label="Copy link"
        defaultValue="https://acme.com/i/abc"
        trailingAddon={<Button variant="secondary" iconOnly seamless leading={<CopyIcon />} aria-label="Copy" /* flush add-on — see seamless-policy.md */ />}
      />

      <Input label="Workspace" defaultValue="acme!" required error="Only letters, numbers, and dashes are allowed." /* the required * turns red */ />
    </>
  );
}
```

## Props

### `<Input>` (the only public part)

| Prop                                                          | Type                              | Default     | Description                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------- | --------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                                                        | `"sm" \| "md" \| "lg"`            | `"md"`      | Control height, padding, text size, and affix icon size.                                                                                                                                                                                                                |
| `fullWidth`                                                   | `boolean`                         | `true`      | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`). |
| `type`                                                        | `"text" \| "email" \| "password"` | `"text"`    | Native input type (fixed allow-list). `"password"` auto-adds a reveal toggle. For numeric entry use `NumberInput`.                                                                                                                                                      |
| `label`                                                       | `string`                          | —           | Visible label text. Rendered as `Field.Label`, auto-associated with the control. Omit only for inputs labelled elsewhere (provide `aria-label`).                                                                                                                        |
| `tooltip`                                                     | `string`                          | —           | Help-circle tooltip trigger after the label (the tooltip's title line). Stays reachable even when the field is `disabled`.                                                                                                                                              |
| `tooltipDescription`                                          | `string`                          | —           | Optional secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                         |
| `hint`                                                        | `ReactNode`                       | —           | Helper text under the field (`Field.Description`, rendered as a `<div>` so rich content like a validation checklist is valid). Hidden while an `error` is shown.                                                                                                        |
| `invalid`                                                     | `boolean`                         | `false`     | Error state: red border (`--color-border-error_subtle`) + error focus ring (`--color-focus-ring-error`) and sets `aria-invalid`.                                                                                                                                        |
| `error`                                                       | `string`                          | `undefined` | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                    |
| `leading`                                                     | `ReactNode`                       | —           | Start slot. A **node** renders as an icon (sized + `fg-quaternary`); a **string** renders as a muted text affix (e.g. `"https://"`, `"$"`).                                                                                                                             |
| `trailing`                                                    | `ReactNode`                       | —           | End slot. A **node** renders as an icon; a **string** as a muted text affix (`"USD"`). Ignored when `type="password"` (reveal toggle owns that slot).                                                                                                                   |
| `leadingAddon`                                                | `ReactNode`                       | —           | Bordered/interactive segment flush to the **start** edge — a unit, a `<select>`, or an icon `<Button>`. Wrap static content in `<InputAddon>`.                                                                                                                          |
| `trailingAddon`                                               | `ReactNode`                       | —           | Bordered/interactive segment flush to the **end** edge (Copy button, currency `<select>`, …). See `InputAddon`.                                                                                                                                                         |
| `placeholder`                                                 | `string`                          | —           | Native placeholder. Colored with `--color-text-quaternary`.                                                                                                                                                                                                             |
| `disabled`                                                    | `boolean`                         | `false`     | Disables the control via Field (propagates to label + control).                                                                                                                                                                                                         |
| `required`                                                    | `boolean`                         | `false`     | Marks the field required; Field wires `aria-required` and the label shows a decorative `*` (`--color-text-brand-tertiary`, turning `--color-text-error-primary` red when invalid).                                                                                      |
| `hideRequiredIndicator`                                       | `boolean`                         | `false`     | Suppresses the visual `*` while keeping `required` semantics — for forms where every field is required and the asterisks become noise.                                                                                                                                  |
| `scrollFade`                                                  | `boolean`                         | `false`     | Fades the overflowing edge of the text horizontally as a scroll hint instead of a hard clip (border is on the wrapper, so it stays crisp). Uses `useScrollFade` (`src/lib/scroll-fade`).                                                                                |
| `value` / `defaultValue`                                      | `string \| number`                | —           | Controlled / uncontrolled value, passed to `Field.Control`.                                                                                                                                                                                                             |
| `onChange` / `onBlur` / `onFocus`                             | `(e) => void`                     | —           | Native input handlers, passed through.                                                                                                                                                                                                                                  |
| `name` / `id` / `autoComplete` / `inputMode` / `readOnly` / … | native `<input>` attrs            | —           | Spread onto `Field.Control`.                                                                                                                                                                                                                                            |
| `labels`                                                      | `InputLabels`                     | —           | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                     |
| `className`                                                   | `string`                          | —           | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                                                                                                              |

> Native input props are forwarded to `Field.Control`. There is no `style`-on-control or per-part `className` escape hatch.

### `<InputAddon>` (helper for static add-on segments)

A bordered, full-height segment that butts flush against an `<Input>` edge — the "input group" pattern.
Corners are clipped by the Input wrapper's `overflow-hidden`. `InputAddon` is for **static** content
(a unit/currency label, short text). The edge it sits on, its divider, and its bleed are owned by the
host add-on slot (never a prop on the addon), and `size` defaults from that slot too — so a bare
`<InputAddon>USD</InputAddon>` needs no props at all. For an **interactive** add-on (a picker or button), pass a
`<NativeSelect seamless>` / `<Button seamless>` — the `seamless` prop drops the control's own box and
self-derives the divider + bleed from the same slot context (never a hand-rolled className). See
[seamless policy](../seamless-policy.md).

| Prop        | Type                   | Default            | Description                                                                                       |
| ----------- | ---------------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| `size`      | `"sm" \| "md" \| "lg"` | host slot / `"md"` | Matches the sibling `<Input size>` so the bleed cancels its padding. Defaults from the host slot. |
| `children`  | `ReactNode`            | —                  | A unit/currency label, icon, or short static text (rendered `--color-text-tertiary`).             |
| `className` | `string`               | —                  | Layout/spacing only, merged via `cn()`.                                                           |

## Variants

Two visual axes. `type` and the affix slots are configuration, not visual variants.

- **size** — `"sm"` · **`"md"`** · `"lg"`
  - `sm`: `h-9`, `px-3`, `text-sm`, 16px icon at `stroke-[2.25px]`, `gap-1.5`, `rounded-lg` (8px).
  - `md` (**default**): `h-10`, `px-3`, `text-md`, 20px icon, `gap-2`, `rounded-lg` (8px).
  - `lg`: `h-11`, `px-3.5`, `text-md`, 20px icon (icons never grow past md), `gap-2`, `rounded-lg` (8px).
- **state** — **`"default"`** · `"error"`
  - `default`: background `--color-bg-primary`, edge `--color-border-primary` (the inset outline — see States), text `--color-text-primary`, `--shadow-xs`.
  - `error`: border `--color-border-error_subtle`, error text/icon `--color-text-error-primary`, focus ring `--color-focus-ring-error`. Set via the `invalid` prop (or a truthy `error`) or Field validity — never styled directly.

## States

- **resting** — the edge is a 1px **inset outline** `--color-border-primary` (`outline-1 -outline-offset-1`). Untitled UI: the resting border IS the focus ring widened, so there is no separate hover state. It is an _outline_ rather than a ring/inset box-shadow because an outline paints **above** children — a full-height add-on divider therefore cannot cover it (the "eaten border" bug). Same treatment as NumberInput.
- **focus-within** — the outline widens to 2px and recolors to `--color-focus-ring` (brand): `focus-within:outline-2 focus-within:-outline-offset-2`; in error state it is `--color-focus-ring-error`. Animated via `transition-all duration-100 ease-linear`; shadow stays `--shadow-xs`.
- **disabled** — the whole control fades via `opacity-50` (resting colors retained) with `cursor-not-allowed` — matching Untitled UI, **not** a gray `bg-tertiary` / `text-fg-disabled` swap. Driven by Field.
- **read-only** — visually identical to default; value not editable.
- **error** — see error variant above; `Field.Error` text uses `--color-text-error-primary`.
- **label** — `Field.Label` uses `--font-sans`, `--font-weight-medium`, and `--text-sm`. When `required`, a decorative `*` (`aria-hidden`) follows the label text: `--color-text-brand-tertiary` normally (grays out in dark mode, matching UUI), switching to `--color-text-error-primary` when the field is invalid.
- **hint** — `Field.Description` text uses `--color-text-tertiary` at `--text-sm` (`--text-xs` at `sm`).
- **placeholder** — placeholder text uses `--color-text-quaternary`.
- **autofill** — Chrome's autofill overlay keeps the 8px radius and `--color-text-primary` text (`autofill:rounded-lg autofill:text-primary`), mirroring UUI's `autofill:rounded-lg autofill:text-primary`.
- **password reveal toggle** — resting `--color-fg-quaternary`, hover/focus-visible `--color-fg-quaternary_hover` (`transition duration-100 ease-linear`, no outline). The eye glyph is pinned to 16px / 2.25 stroke at every size.

(No loading, active, open, or selected states — not applicable to a text input.)

## Tokens used

- `--color-bg-primary`
- `--color-text-primary`
- `--color-text-tertiary`
- `--color-text-quaternary`
- `--color-fg-quaternary` (+ `--color-fg-quaternary_hover`)
- `--color-text-brand-tertiary`
- `--color-text-error-primary`
- `--color-text-secondary` (label, via `FieldFrame`)
- `--color-border-secondary` (shortcut chip ring)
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

**Handled for free by Base UI Field:**

- `Field.Label` is auto-associated with `Field.Control` (`htmlFor` ↔ generated `id`) — clicking the label focuses the input.
- `Field.Description` (hint) is linked via `aria-describedby`.
- `Field.Error` is linked via `aria-describedby` and the control gets `aria-invalid` when invalid.
- `required` / `disabled` propagate to the correct ARIA attributes and to the label/error parts.
- The control is a real native `<input>`, so caret, selection, typing, IME, and form submission are all native.

**What we add:**

- Visible focus ring via `:focus-visible` (token-driven), distinct from the always-on border.
- `leading` / `trailing` are wrapped by tone, not blanket-hidden. A **string** affix (`"https://"`, `"USD"`) is decorative: the wrapper gets `aria-hidden` and `--color-text-tertiary`, so it is never announced — meaningful context must live in `label` or `hint`. A **node** slot is neither `aria-hidden` nor pointer-inert: a bare `<svg>` has no accessible name so AT ignores it anyway, while an **interactive** node (a search-clear `<button aria-label="Clear search">`) stays reachable — that is the supported way to carry an inline control without a bordered add-on.
- The `type="password"` reveal toggle is a real `<button type="button">` with `aria-label` "Show password" / "Hide password", reachable in tab order after the input (matching UUI's focusable AriaButton); its focus affordance is the quaternary→quaternary-hover text recolor, not an outline.
- A `<Badge variant="outline" size="sm" className="pointer-events-none">` chip in `trailing` is decorative (`pointer-events-none`, `select-none`) and never announced as interactive; the real key binding is the app's responsibility.
- The label `tooltip` help-circle is a focusable button that stays enabled even when the field is `disabled`, so the hint remains reachable. (House decision: the tooltip lives at the **label** level — UUI's alternative in-field trailing HelpCircle was declined family-wide.)

## Fixed by design (what we deliberately do NOT expose)

- **No style variants** beyond size — single outlined look only (no filled / underline / ghost).
- **No `color` or arbitrary color props**; error coloring comes only from the `invalid` / `error` prop / validity.
- **Only 3 `type` values** (`text` / `email` / `password`). No `tel` / `url` / `search` / `date` / `file` / `number` — use a dedicated component (`NumberInput`, `DateInput`, …).
- **Not a compound API** — `label` / `hint` / `error` are props; the internal Field parts are not exported and cannot be individually restyled.
- **No polymorphic `as`** and **no per-part `className`/`style`**; `className` only adjusts outer wrapper layout.
- **Affixes are constrained** — one `leading`/`trailing` slot per side (an icon node or a text string). Interactive/bordered segments go through `leadingAddon`/`trailingAddon` instead.
- **No built-in number stepper UI** — `type="number"` is not supported; use `NumberInput`.
- **No multiline** — use `Textarea`.

## Do / Don't

- ✅ Use `label` + `hint` + `error` props and let Field own the a11y wiring.
- ✅ Pass native input props (`name`, `autoComplete`, `inputMode`, `onChange`) straight through.
- ✅ Let the field stretch — `fullWidth` is the default — and use `className` to BOUND it (`w-64`, `max-w-56`) or place it (`col-span-2`).
- ℹ️ There is no declared min-width: `min-width: auto` already floors the column at its own min-content (~205px here). Don't add a flat `min-w-*` — an explicit one **replaces** that floor and makes the field _more_ collapsible.
- ✅ Use `leading` for context (mail, search) and a `leading`/`trailing` string for static units (`https://`, `USD`).
- ❌ Don't hand-build your own `<label>`/error markup around `<Input>` — you'll break the auto-association.
- ❌ Don't use `className` (or any prop) to recolor the border, background, or text.
- ❌ Don't reach for `type` values outside the allow-list, or fake a textarea/select with this component.
- ❌ Don't put interactive controls in a `leading`/`trailing` string — those are decorative text only.
