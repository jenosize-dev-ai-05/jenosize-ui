# Textarea

> Multi-line text field with fixed Untitled-UI styling, built on Base UI Field for labels, hints, errors, and a11y wiring.

- **Status:** ready
- **Primitive:** Base UI `Field` (`Field.Root`, `Field.Label`, `Field.Control`, `Field.Description`, `Field.Error`) rendering a native `<textarea>` — _Field wires label↔control ids, `aria-describedby`, `aria-invalid`, disabled + validation state for free; the textarea behavior is the platform's._
- **Import:** `import { Textarea } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

A single styled `Textarea` component composes the Field parts internally. There is no public compound API — you pass `label`, `hint`, and `error` as props and the parts render conditionally.

```
Textarea            (Field.Root — vertical stack, gap-1.5)
 ├─ label           (Field.Label)        — rendered when `label` is set
 │   └─ tooltip     (help-circle Tooltip trigger) — rendered when `tooltip` is set
 ├─ control         (Field.Control → native <textarea>)  — the styled box
 ├─ hint            (Field.Description)  — rendered when `hint` is set and no error
 └─ error           (Field.Error)        — rendered when `error` is truthy
```

## Usage

```tsx
import { Textarea } from "jenosize-ui";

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

// Fixed height, no drag handle — `rows` sets the height and the overflow scrolls inside.
// `rows` and `resize` are independent: auto-resize is NOT the only way to drop the grip.
<Textarea label="Release notes" rows={8} resize="none" />
```

## Props

### `<Textarea>`

Extends `React.ComponentPropsWithoutRef<"textarea">` except `size` and the restyle use of `style`. Unlisted native attributes (`value`, `defaultValue`, `onChange`, `onBlur`, `id`, etc.) pass straight through to the underlying `<textarea>`.

| Prop                    | Type                   | Default      | Description                                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | ---------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"` | `"md"`       | Controls padding, text scale, radius, and the fixed visible row count.                                                                                                                                                                                                                                                                                |
| `rows`                  | `number`               | size default | Overrides the visible row count from the size map (`sm`=3 · `md`=4 · `lg`=5) — an escape hatch for a taller/shorter fixed-height box. Independent of `resize`: pair it with `resize="none"` for a genuinely locked height, or leave the default `"vertical"` to let the user drag from that starting height. Under `autoResize` it is only the FLOOR. |
| `fullWidth`             | `boolean`              | `true`       | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`).                                                                               |
| `label`                 | `string`               | —            | Renders a `Field.Label`, auto-associated with the textarea. Omit for an unlabeled field (provide `aria-label`).                                                                                                                                                                                                                                       |
| `tooltip`               | `string`               | —            | Help-circle tooltip trigger after the label (the tooltip's title line). Stays interactive even when the field is `disabled`.                                                                                                                                                                                                                          |
| `tooltipDescription`    | `string`               | —            | Optional secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                                                                                                       |
| `hint`                  | `string`               | —            | Helper text under the field (`Field.Description`). Hidden while an `error` is shown.                                                                                                                                                                                                                                                                  |
| `invalid`               | `boolean`              | `false`      | Error state: red border (`--color-border-error_subtle`) + error focus ring (`--color-focus-ring-error`) and sets `aria-invalid`.                                                                                                                                                                                                                      |
| `error`                 | `string`               | `undefined`  | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                                                                                                  |
| `autoResize`            | `boolean`              | `false`      | When `true`, the field grows to fit content and the manual resize handle is removed (forces `resize="none"`).                                                                                                                                                                                                                                         |
| `resize`                | `"none" \| "vertical"` | `"vertical"` | Manual resize affordance. Ignored when `autoResize` is `true`.                                                                                                                                                                                                                                                                                        |
| `scrollFade`            | `boolean`              | `false`      | Fades the top/bottom edge of overflowing text as a scroll hint (moves the ring onto a wrapper so the border stays crisp). No effect with `autoResize`. Uses `useScrollFade` (`src/lib/scroll-fade`).                                                                                                                                                  |
| `disabled`              | `boolean`              | `false`      | Disables the control; Field propagates the disabled state to label/styling.                                                                                                                                                                                                                                                                           |
| `required`              | `boolean`              | `false`      | Marks the field required for native + Field validation.                                                                                                                                                                                                                                                                                               |
| `hideRequiredIndicator` | `boolean`              | `false`      | Suppress the visual `*` while keeping `required` semantics — for forms where every field is required and the asterisks become noise (UUI parity).                                                                                                                                                                                                     |
| `placeholder`           | `string`               | —            | Placeholder text, colored with `--color-text-quaternary`.                                                                                                                                                                                                                                                                                             |
| `name`                  | `string`               | —            | Form field name.                                                                                                                                                                                                                                                                                                                                      |
| `maxLength`             | `number`               | —            | Native max length (no built-in counter — compose one in `hint`, see Fixed by design).                                                                                                                                                                                                                                                                 |
| `readOnly`              | `boolean`              | `false`      | Read-only control; the attribute locks editing but the field keeps the default resting ring (Untitled UI does not style read-only distinctly).                                                                                                                                                                                                        |
| `className`             | `string`               | —            | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                                                                                                                                                                                            |

## Variants

- **size** — `sm` · **`md`** · `lg`
  - `sm`: `text-sm`, `px-3 py-3` (UUI `p-3`), `radius-md`, fixed `rows={3}`.
  - **`md`** (default): `text-md`, `px-3.5 py-3`, `radius-md`, fixed `rows={4}`.
  - `lg`: `text-md`, `px-4 py-3`, `radius-md`, fixed `rows={5}` (house step — UUI ships only sm/md).
  - Min-height derives from the row count + line-height (override the count with the `rows` prop); width fills the container by default (`fullWidth`), so bound it with a `className` width.
  - The three height shapes are all reachable from `rows` + `resize`, and only the third needs `autoResize`: **fixed** (`rows={8} resize="none"` — locked, overflow scrolls), **draggable** (`rows={8}` with the default `resize="vertical"` — that height is the starting point), **grow-to-fit** (`autoResize`, where `rows` becomes the floor).
- **state** — **`default`** · `error`
  - `default`: border `--color-border-secondary`, focus ring `--color-focus-ring`.
  - `error`: border `--color-border-error_subtle`, focus ring `--color-focus-ring-error`, message text `--color-text-error-primary`. Driven by the `invalid` prop (or a truthy `error`), reflected by Field as `aria-invalid`.

## States

- **resting:** `--color-bg-primary` fill, text `--color-text-primary`, base `--shadow-xs`, and an inset `ring-1` in `--color-border-primary` — the resting edge IS the ring (no separate border underneath).
- **no hover:** text-entry controls react only on focus (matching Untitled UI); there is no hover state.
- **focus-visible:** the inset ring widens to `ring-2` and recolors to `--color-focus-ring` (error → `--color-focus-ring-error`), animated via `transition-shadow duration-100 ease-linear`.
- **disabled:** `opacity-50` + `cursor-not-allowed` — the resting styling is retained, just faded (NOT a gray fill/text swap); the resize grip stays visible, faded with the rest of the control (UUI keeps it).
- **read-only:** no distinct styling — identical to the resting state (Untitled UI does not style read-only); the `readOnly` attribute still locks editing.
- **error:** inset ring `--color-border-error_subtle` → on focus `--color-focus-ring-error`; `Field.Error` message in `--color-text-error-primary` (`text-sm` at md/lg, `text-xs` at sm).
- **placeholder:** `--color-text-quaternary`.
- **resize grip:** a custom SVG glyph (two diagonal strokes in the `border-strong` color) drawn into the native `::-webkit-resizer` corner, replacing the OS default handle — shown only when `resize="vertical"` (webkit browsers).

## Height ownership

Both `autoResize` and a manual drag express the height as an **inline `style.height`**, which outranks the
`rows` attribute. So the component drops that inline height whenever the **declared** geometry changes and
it is not the one driving the height — i.e. on any change of `autoResize` (→ `false`), `rows`, `size`, or
`resize`, `rows` takes over again. Without this, turning `autoResize` off would leave the box frozen at its
last measured height and `rows`/`size` would silently do nothing.

The reset is deliberately **not** keyed on the value: typing must never undo a height the user dragged.

**`autoResize` depends on `rows` and `size`.** The measurement runs against `height: auto`, which a
textarea resolves from its `rows` attribute (and the size map's padding + line-height) — so `rows`
is the auto-resize **floor**, and both props are inputs to the measured height, not bystanders.
`rows={4}` + `autoResize` therefore starts four rows tall and grows from there; with no `rows` the
floor is **one** row. Both are in the re-measure effect's dependency list: without them, changing
`rows`/`size` while `autoResize` was already on updated the attribute but left the previously
measured inline height in place — and an inline height outranks `rows`, so the box stayed frozen at
its old height until the next keystroke.

## Tokens used

- Surfaces: `--color-bg-primary`
- Foreground: `--color-text-primary`, `--color-text-secondary` (label), `--color-text-tertiary` (hint), `--color-text-quaternary` (placeholder), `--color-text-brand-secondary` (required `*`), `--color-text-error-primary`
- Borders (inset ring): `--color-border-primary`, `--color-border-error_subtle`
- Focus ring: `--color-focus-ring`, `--color-focus-ring-error`
- Radii: `rounded-lg` (8px)
- Shadow: `--shadow-xs`
- Resize grip: `--textarea-resize-handle` (custom `::-webkit-resizer` glyph, `border-strong` color, light/dark pair)
- Typography: `--text-sm`, `--text-md`, `--text-xs`, `--font-weight-medium`
- (Label = `text-sm`/500/`--color-text-secondary`; hint = `text-sm` (md/lg) `--color-text-tertiary`; error = `text-sm` (md/lg) `--color-text-error-primary`.)

## Accessibility

- **From Base UI Field (free):** generates and links the `<textarea>` `id` to `Field.Label` (`htmlFor`); wires `aria-describedby` to both hint (`Field.Description`) and error (`Field.Error`); sets `aria-invalid` when the field is invalid; propagates `disabled`; integrates native constraint validation so `error` and `Field.Error` stay in sync.
- **Native `<textarea>` (free):** full keyboard editing, IME, selection, `Enter` inserts a newline, scrolling.
- **We add:** the fixed visual error state mirrors (not replaces) `aria-invalid`; placeholder is decorative only (never the accessible name); when `label` is omitted the consumer must supply `aria-label`/`aria-labelledby`.

## Fixed by design (what we deliberately do NOT expose)

- **No polymorphic `as` / `render` prop** — always a native `<textarea>`.
- **No arbitrary colors or custom variants** — only `size` (3) × `state` (2). No `success`/`warning` field styling.
- **No horizontal or both-axis resize** — `resize` is limited to `none` | `vertical`.
- **No built-in character counter, clear button, or leading/trailing adornments** — textarea stays a plain field.
- **`className` cannot restyle internals** — layout/spacing on the root only; no per-element class slots.
- **No fancy auto-resize config** — `autoResize` is a single boolean (grow-to-fit), no min/max-rows knobs.

## Do / Don't

- ✅ Use `size` to match the surrounding form density; keep one size per form.
- ✅ Pass a `string` to `error` so the message and the error styling stay in one source of truth.
- ✅ Let the field stretch (`fullWidth` is the default) and use `className` to bound or place it (e.g. `className="max-w-prose"`).
- ℹ️ Textarea is the ONE control with a declared floor (`min-w-48`, 192px). Every other field is floored by its own min-content; a `<textarea>`'s content is wrapped prose, so it has none and collapsed to 77px — narrower than its placeholder. `className="min-w-0"` opts out.
- ❌ Don't hardcode hex/oklch or `dark:` overrides — the semantic tokens flip with `.dark` automatically.
- ❌ Don't reach into the textarea to restyle borders/fill via `className`; adjust tokens instead.
- ❌ Don't fake an error look by passing custom classes — set `invalid` (or a `string` `error`) so `aria-invalid` is correct.
