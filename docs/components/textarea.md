# Textarea

> Multi-line text field with fixed Untitled-UI styling, built on Base UI Field for labels, hints, errors, and a11y wiring.

- **Status:** draft
- **Primitive:** Base UI `Field` (`Field.Root`, `Field.Label`, `Field.Control`, `Field.Description`, `Field.Error`) rendering a native `<textarea>` — _Field wires label↔control ids, `aria-describedby`, `aria-invalid`, disabled + validation state for free; the textarea behavior is the platform's._
- **Import:** `import { Textarea } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

A single styled `Textarea` component composes the Field parts internally. There is no public compound API — you pass `label`, `hint`, and `error` as props and the parts render conditionally.

```
Textarea            (Field.Root — vertical stack, gap-1.5)
 ├─ label           (Field.Label)        — rendered when `label` is set
 ├─ control         (Field.Control → native <textarea>)  — the styled box
 ├─ hint            (Field.Description)  — rendered when `hint` is set and no error
 └─ error           (Field.Error)        — rendered when `error` is truthy
```

## Usage

```tsx
import { Textarea } from "jenosizeui";

export function FeedbackForm() {
  return (
    <Textarea
      label="Description"
      name="description"
      placeholder="Tell us what happened…"
      hint="Markdown is supported."
      size="md"
      required
    />
  );
}

// Error state (string drives both the message and the error styling)
<Textarea
  label="Bio"
  defaultValue="…"
  error="Bio must be at least 20 characters."
/>

// Opt-in auto-resize (grows with content, no manual drag handle)
<Textarea label="Notes" autoResize />
```

## Props

### `<Textarea>`

Extends `React.ComponentPropsWithoutRef<"textarea">` except `rows`, `size`, and the restyle use of `style`. Unlisted native attributes (`value`, `defaultValue`, `onChange`, `onBlur`, `id`, etc.) pass straight through to the underlying `<textarea>`.

| Prop          | Type                   | Default      | Description                                                                                                                          |
| ------------- | ---------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `size`        | `"sm" \| "md" \| "lg"` | `"md"`       | Controls padding, text scale, radius, and the fixed visible row count.                                                               |
| `fullWidth`   | `boolean`              | `false`      | Stretches the control to `w-full` of its container.                                                                                  |
| `label`       | `string`               | —            | Renders a `Field.Label`, auto-associated with the textarea. Omit for an unlabeled field (provide `aria-label`).                      |
| `hint`        | `string`               | —            | Helper text under the field (`Field.Description`). Hidden while an `error` is shown.                                                 |
| `invalid`     | `boolean`              | `false`      | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                  |
| `error`       | `string`               | `undefined`  | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`. |
| `autoResize`  | `boolean`              | `false`      | When `true`, the field grows to fit content and the manual resize handle is removed (forces `resize="none"`).                        |
| `resize`      | `"none" \| "vertical"` | `"vertical"` | Manual resize affordance. Ignored when `autoResize` is `true`.                                                                       |
| `disabled`    | `boolean`              | `false`      | Disables the control; Field propagates the disabled state to label/styling.                                                          |
| `required`    | `boolean`              | `false`      | Marks the field required for native + Field validation.                                                                              |
| `placeholder` | `string`               | —            | Placeholder text, colored with `--color-fg-subtle`.                                                                                  |
| `name`        | `string`               | —            | Form field name.                                                                                                                     |
| `maxLength`   | `number`               | —            | Native max length (no visible counter — see Fixed by design).                                                                        |
| `readOnly`    | `boolean`              | `false`      | Read-only control; keeps default border, suppresses the focus ring color shift.                                                      |
| `className`   | `string`               | —            | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                           |

## Variants

- **size** — `sm` · **`md`** · `lg`
  - `sm`: `text-sm`, `px-3 py-2`, `radius-md`, fixed `rows={3}`.
  - **`md`** (default): `text-sm`, `px-3.5 py-2.5`, `radius-md`, fixed `rows={4}`.
  - `lg`: `text-md`, `px-4 py-3`, `radius-lg`, fixed `rows={5}`.
  - Min-height derives from the row count + line-height; width fills the container only when `fullWidth` is set.
- **state** — **`default`** · `error`
  - `default`: border `--color-border`, focus ring `--color-ring`.
  - `error`: border `--color-border-error`, focus ring `--color-ring-error`, message text `--color-fg-error`. Driven by the `invalid` prop (or a truthy `error`), reflected by Field as `aria-invalid`.

## States

- **hover:** border deepens to `--color-border-strong` (not in error/disabled state). No fill change.
- **focus-visible:** 2px ring in `--color-ring` (1px ring offset on `--color-bg`) + border `--color-border-brand`; in error state the ring is `--color-ring-error`.
- **disabled:** background `--color-bg-muted`, text/placeholder `--color-fg-disabled`, border `--color-border`, `cursor-not-allowed`, no resize handle.
- **read-only:** default border retained, no hover/focus color shift; text remains `--color-fg`.
- **error:** border `--color-border-error`; on focus ring `--color-ring-error`; `Field.Error` message in `--color-fg-error` text-xs.
- **placeholder:** `--color-fg-subtle`.
- **resting fill:** `--color-bg`, text `--color-fg`, base `--shadow-xs`.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-muted`
- Foreground: `--color-fg`, `--color-fg-muted`, `--color-fg-subtle`, `--color-fg-disabled`, `--color-fg-error`
- Borders: `--color-border`, `--color-border-strong`, `--color-border-brand`, `--color-border-error`
- Focus ring: `--color-ring`, `--color-ring-error`
- Radii: `--radius-md`, `--radius-lg`
- Shadow: `--shadow-xs`
- Typography: `--text-sm`, `--text-sm--line-height`, `--text-md`, `--text-md--line-height`, `--text-xs`, `--text-xs--line-height`, `--font-weight-medium`
- (Label = Label style · text-sm/500/`--color-fg`; hint = Caption · text-xs/`--color-fg-muted`; error = text-xs/`--color-fg-error`.)

## Accessibility

- **From Base UI Field (free):** generates and links the `<textarea>` `id` to `Field.Label` (`htmlFor`); wires `aria-describedby` to both hint (`Field.Description`) and error (`Field.Error`); sets `aria-invalid` when the field is invalid; propagates `disabled`; integrates native constraint validation so `error` and `Field.Error` stay in sync.
- **Native `<textarea>` (free):** full keyboard editing, IME, selection, `Enter` inserts a newline, scrolling.
- **We add:** the fixed visual error state mirrors (not replaces) `aria-invalid`; placeholder is decorative only (never the accessible name); when `label` is omitted the consumer must supply `aria-label`/`aria-labelledby`.

## Fixed by design (what we deliberately do NOT expose)

- **No `rows` prop** — row count is fixed per `size`.
- **No polymorphic `as` / `render` prop** — always a native `<textarea>`.
- **No arbitrary colors or custom variants** — only `size` (3) × `state` (2). No `success`/`warning` field styling.
- **No horizontal or both-axis resize** — `resize` is limited to `none` | `vertical`.
- **No built-in character counter, clear button, or leading/trailing adornments** — textarea stays a plain field.
- **`className` cannot restyle internals** — layout/spacing on the root only; no per-element class slots.
- **No fancy auto-resize config** — `autoResize` is a single boolean (grow-to-fit), no min/max-rows knobs.

## Do / Don't

- ✅ Use `size` to match the surrounding form density; keep one size per form.
- ✅ Pass a `string` to `error` so the message and the error styling stay in one source of truth.
- ✅ Use `fullWidth` to stretch the field; reserve `className` for margins/placement (e.g. `className="max-w-prose"`).
- ❌ Don't hardcode hex/oklch or `dark:` overrides — the semantic tokens flip with `.dark` automatically.
- ❌ Don't reach into the textarea to restyle borders/fill via `className`; adjust tokens instead.
- ❌ Don't fake an error look by passing custom classes — set `invalid` (or a `string` `error`) so `aria-invalid` is correct.
