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
 ├─ Field.Label               ← from `label` prop (required `*`: brand-tertiary → red when invalid;
 │                               optional help-circle tooltip from `tooltip`/`tooltipDescription`)
 ├─ control row (our styled wrapper)
 │   ├─ leadingAddon          ← optional bordered/interactive segment (InputAddon, <select>, <Button>)
 │   ├─ leadingIcon | prefix  ← optional start affix (icon = fg-quaternary, text = fg-muted)
 │   ├─ Field.Control         ← native <input>, receives all native props
 │   ├─ shortcut chip         ← optional ⌘K keyboard-shortcut chip (decorative, hidden < md breakpoint)
 │   ├─ trailingIcon | suffix ← optional end affix (password type owns this slot)
 │   └─ trailingAddon         ← optional bordered/interactive segment
 ├─ Field.Description         ← from `hint` prop (accepts rich ReactNode)
 └─ Field.Error               ← from `error` prop / Field validity
```

## Usage

```tsx
import { Input, Button } from "jenosizeui";
import { MailIcon, CopyIcon } from "lucide-react";

export function SignUpFields() {
  return (
    <>
      <Input label="Email" type="email" name="email" placeholder="you@example.com" hint="We’ll never share your email." leadingIcon={<MailIcon />} required />

      <Input label="Password" type="password" /* auto-renders a show/hide toggle in the trailing slot */ name="password" autoComplete="new-password" />

      <Input label="Website" type="text" prefix="https://" /* static text affix */ placeholder="acme.com" />

      <Input
        label="Copy link"
        defaultValue="https://acme.com/i/abc"
        trailingAddon={
          <Button
            variant="secondary"
            iconOnly
            leadingIcon={<CopyIcon />}
            aria-label="Copy"
            className="-mr-3 self-stretch rounded-none border-0 border-l border-border-strong shadow-none outline-none"
          />
        }
      />

      <Input label="Workspace" defaultValue="acme!" required error="Only letters, numbers, and dashes are allowed." /* the required * turns red */ />
    </>
  );
}
```

## Props

### `<Input>` (the only public part)

| Prop                                                          | Type                              | Default     | Description                                                                                                                                                                              |
| ------------------------------------------------------------- | --------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                                                        | `"sm" \| "md" \| "lg"`            | `"md"`      | Control height, padding, text size, and affix icon size.                                                                                                                                 |
| `fullWidth`                                                   | `boolean`                         | `false`     | Stretches the control to `w-full` of its container.                                                                                                                                      |
| `type`                                                        | `"text" \| "email" \| "password"` | `"text"`    | Native input type (fixed allow-list). `"password"` auto-adds a reveal toggle. For numeric entry use `NumberInput`.                                                                       |
| `label`                                                       | `string`                          | —           | Visible label text. Rendered as `Field.Label`, auto-associated with the control. Omit only for inputs labelled elsewhere (provide `aria-label`).                                         |
| `tooltip`                                                     | `string`                          | —           | Help-circle tooltip trigger after the label (the tooltip's title line). Stays reachable even when the field is `disabled`.                                                               |
| `tooltipDescription`                                          | `string`                          | —           | Optional secondary line under `tooltip` in the tooltip surface.                                                                                                                          |
| `hint`                                                        | `ReactNode`                       | —           | Helper text under the field (`Field.Description`, rendered as a `<div>` so rich content like a validation checklist is valid). Hidden while an `error` is shown.                         |
| `invalid`                                                     | `boolean`                         | `false`     | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                                                                      |
| `error`                                                       | `string`                          | `undefined` | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                     |
| `leadingIcon`                                                 | `ReactNode`                       | —           | Icon rendered at the start of the control. Sized + colored by us; not a button.                                                                                                          |
| `trailingIcon`                                                | `ReactNode`                       | —           | Icon rendered at the end. Ignored when `type="password"` (reveal toggle owns that slot).                                                                                                 |
| `prefix`                                                      | `string`                          | —           | Static text affix at the start (e.g. `"https://"`). Mutually exclusive with `leadingIcon`.                                                                                               |
| `suffix`                                                      | `string`                          | —           | Static text affix at the end (e.g. `"USD"`). Mutually exclusive with `trailingIcon`.                                                                                                     |
| `leadingAddon`                                                | `ReactNode`                       | —           | Bordered/interactive segment flush to the **start** edge — a unit, a `<select>`, or an icon `<Button>`. Wrap static content in `<InputAddon side="leading">`.                            |
| `trailingAddon`                                               | `ReactNode`                       | —           | Bordered/interactive segment flush to the **end** edge (Copy button, currency `<select>`, …). See `InputAddon`.                                                                          |
| `placeholder`                                                 | `string`                          | —           | Native placeholder. Colored with `--color-fg-subtle`.                                                                                                                                    |
| `disabled`                                                    | `boolean`                         | `false`     | Disables the control via Field (propagates to label + control).                                                                                                                          |
| `required`                                                    | `boolean`                         | `false`     | Marks the field required; Field wires `aria-required` and the label shows a decorative `*` (`--color-fg-brand-tertiary`, turning `--color-fg-error` red when invalid).                   |
| `hideRequiredIndicator`                                       | `boolean`                         | `false`     | Suppresses the visual `*` while keeping `required` semantics — for forms where every field is required and the asterisks become noise.                                                   |
| `shortcut`                                                    | `boolean \| ReactNode`            | `false`     | Trailing keyboard-shortcut chip. `true` renders the default `⌘K` glyph; pass a node for a custom shortcut. Decorative, pointer-transparent, hidden below the `md` breakpoint.            |
| `scrollFade`                                                  | `boolean`                         | `false`     | Fades the overflowing edge of the text horizontally as a scroll hint instead of a hard clip (border is on the wrapper, so it stays crisp). Uses `useScrollFade` (`src/lib/scroll-fade`). |
| `value` / `defaultValue`                                      | `string \| number`                | —           | Controlled / uncontrolled value, passed to `Field.Control`.                                                                                                                              |
| `onChange` / `onBlur` / `onFocus`                             | `(e) => void`                     | —           | Native input handlers, passed through.                                                                                                                                                   |
| `name` / `id` / `autoComplete` / `inputMode` / `readOnly` / … | native `<input>` attrs            | —           | Spread onto `Field.Control`.                                                                                                                                                             |
| `className`                                                   | `string`                          | —           | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                               |

> Native input props are forwarded to `Field.Control`. There is no `style`-on-control or per-part `className` escape hatch.

### `<InputAddon>` (helper for static add-on segments)

A bordered, full-height segment that butts flush against an `<Input>` edge — the "input group" pattern.
Corners are clipped by the Input wrapper's `overflow-hidden`; `InputAddon` only draws the 1px inner
divider + a bleed margin. For an **interactive** add-on (a `<Button>` or `<select>`), pass it to
`leadingAddon`/`trailingAddon` directly with a layout-only `className` (avoids double padding).

| Prop        | Type                      | Default | Description                                                                         |
| ----------- | ------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `side`      | `"leading" \| "trailing"` | —       | Which end the addon sits on — sets the divider edge and the bleed margin.           |
| `size`      | `"sm" \| "md" \| "lg"`    | `"md"`  | **Must match the sibling `<Input size>`** so the bleed cancels its padding exactly. |
| `children`  | `ReactNode`               | —       | A unit/currency label, icon, or short static text (rendered `--color-fg-muted`).    |
| `className` | `string`                  | —       | Layout/spacing only, merged via `cn()`.                                             |

## Variants

Two visual axes. `type` and the affix slots are configuration, not visual variants.

- **size** — `"sm"` · **`"md"`** · `"lg"`
  - `sm`: `h-9`, `px-3`, `text-sm`, 16px icon at `stroke-[2.25px]`, `gap-1.5`, `--radius-md`.
  - `md` (**default**): `h-10`, `px-3`, `text-md`, 20px icon, `gap-2`, `--radius-md`.
  - `lg`: `h-11`, `px-3.5`, `text-md`, 20px icon (icons never grow past md), `gap-2`, `--radius-md`.
- **state** — **`"default"`** · `"error"`
  - `default`: background `--color-bg`, border `--color-border`, text `--color-fg`, `--shadow-xs`.
  - `error`: border `--color-border-error`, error text/icon `--color-fg-error`, focus ring `--color-ring-error`. Set via the `invalid` prop (or a truthy `error`) or Field validity — never styled directly.

## States

- **resting** — the edge is a 1px inset ring `--color-border-strong` (Untitled UI: the resting border IS the ring; there is no separate hover state).
- **focus-within** — the ring widens to 2px and recolors to `--color-ring` (brand); in error state it is `--color-ring-error`. Animated via `transition-shadow duration-100 ease-linear`; shadow stays `--shadow-xs`.
- **disabled** — the whole control fades via `opacity-50` (resting colors retained) with `cursor-not-allowed` — matching Untitled UI, **not** a gray `bg-bg-muted` / `text-fg-disabled` swap. Driven by Field.
- **read-only** — visually identical to default; value not editable.
- **error** — see error variant above; `Field.Error` text uses `--color-fg-error`.
- **label** — `Field.Label` uses `--font-sans`, `--font-weight-medium`, and `--text-sm`. When `required`, a decorative `*` (`aria-hidden`) follows the label text: `--color-fg-brand-tertiary` normally (grays out in dark mode, matching UUI), switching to `--color-fg-error` when the field is invalid.
- **hint** — `Field.Description` text uses `--color-fg-muted` at `--text-sm` (`--text-xs` at `sm`).
- **placeholder** — placeholder text uses `--color-fg-subtle`.
- **autofill** — Chrome's autofill overlay keeps the 8px radius and `--color-fg` text (`autofill:rounded-md autofill:text-fg`), mirroring UUI's `autofill:rounded-lg autofill:text-primary`.
- **password reveal toggle** — resting `--color-fg-quaternary`, hover/focus-visible `--color-fg-quaternary-hover` (`transition duration-100 ease-linear`, no outline). The eye glyph is pinned to 16px / 2.25 stroke at every size.

(No loading, active, open, or selected states — not applicable to a text input.)

## Tokens used

- `--color-bg`
- `--color-fg`
- `--color-fg-muted`
- `--color-fg-subtle`
- `--color-fg-quaternary` (+ `--color-fg-quaternary-hover`)
- `--color-fg-brand-tertiary`
- `--color-fg-error`
- `--color-fg-secondary` (label, via `FieldFrame`)
- `--color-border` (shortcut chip ring)
- `--color-border-strong`
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-md`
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
- The `type="password"` reveal toggle is a real `<button type="button">` with `aria-label` "Show password" / "Hide password", reachable in tab order after the input (matching UUI's focusable AriaButton); its focus affordance is the quaternary→quaternary-hover text recolor, not an outline.
- `prefix` / `suffix` text is decorative (`aria-hidden`); meaningful context must live in `label` or `hint`.
- The `shortcut` chip is decorative (`pointer-events-none`, `select-none`) and never announced as interactive; the real key binding is the app's responsibility.
- The label `tooltip` help-circle is a focusable button that stays enabled even when the field is `disabled`, so the hint remains reachable. (House decision: the tooltip lives at the **label** level — UUI's alternative in-field trailing HelpCircle was declined family-wide.)

## Fixed by design (what we deliberately do NOT expose)

- **No style variants** beyond size — single outlined look only (no filled / underline / ghost).
- **No `color` or arbitrary color props**; error coloring comes only from the `invalid` / `error` prop / validity.
- **Only 3 `type` values** (`text` / `email` / `password`). No `tel` / `url` / `search` / `date` / `file` / `number` — use a dedicated component (`NumberInput`, `DateInput`, …).
- **Not a compound API** — `label` / `hint` / `error` are props; the internal Field parts are not exported and cannot be individually restyled.
- **No polymorphic `as`** and **no per-part `className`/`style`**; `className` only adjusts outer wrapper layout.
- **Affixes are constrained** — one `prefix`/`suffix`/icon slot per side (decorative text/icons). Interactive/bordered segments go through `leadingAddon`/`trailingAddon` instead.
- **No built-in number stepper UI** — `type="number"` is not supported; use `NumberInput`.
- **No multiline** — use `Textarea`.

## Do / Don't

- ✅ Use `label` + `hint` + `error` props and let Field own the a11y wiring.
- ✅ Pass native input props (`name`, `autoComplete`, `inputMode`, `onChange`) straight through.
- ✅ Use `fullWidth` to stretch the control, and `className` for grid placement (`col-span-2`).
- ✅ Use `leadingIcon` for context (mail, search) and `prefix`/`suffix` for static units (`https://`, `USD`).
- ❌ Don't hand-build your own `<label>`/error markup around `<Input>` — you'll break the auto-association.
- ❌ Don't use `className` (or any prop) to recolor the border, background, or text.
- ❌ Don't reach for `type` values outside the allow-list, or fake a textarea/select with this component.
- ❌ Don't put interactive controls inside `prefix`/`suffix` — they're decorative text only.
