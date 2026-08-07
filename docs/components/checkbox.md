# Checkbox

> A single boolean/tri-state checkbox with fixed brand styling, optional label and supporting hint — plus `CheckboxGroup` for value-array state and a one-liner tri-state “select all”.

- **Status:** ready
- **Primitive:** Base UI `Checkbox.Root` (+ `CheckboxGroup`) — _gives us correct role, `aria-checked` (incl. `mixed`), Space-toggle, hidden form input, indeterminate handling, and the parent/child select-all logic for free; we only own the look._
- **Import:** `import { Checkbox, CheckboxGroup } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

A single styled component. Internally it wraps the Base UI primitive and a text column inside one `<label>` so the whole row is clickable and associated. Both glyphs (check ✓ and dash –) stay mounted inside the box and crossfade with the fill (Untitled UI's structure), driven by the Root's mutually exclusive `data-checked` / `data-unchecked` / `data-indeterminate` attributes — which is also what lets a group `parent` checkbox render the right glyph with no prop plumbing.

```
Checkbox                      (our wrapper = <label>, owns layout + size)
 ├─ Checkbox.Root             (Base UI — the 16/20px square control)
 │   ├─ dash glyph            (absolute, opacity-0 → 100 on data-indeterminate)
 │   └─ check glyph           (absolute, opacity-0 → 100 on data-checked)
 └─ text column               (rendered only when label/hint provided)
     ├─ label                 (Label text style)
     └─ hint                  (optional supporting text)

CheckboxGroup                 (Base UI CheckboxGroup — one shared value: string[])
 ├─ Checkbox parent           (optional tri-state “select all”, via selectAllLabel)
 └─ Checkbox value="…" × N    (from data-first `options`, or raw children)
```

No compound sub-components are exported — `Checkbox.Root` etc. stay internal. `CheckboxGroup`'s items are plain `Checkbox`es (no `CheckboxGroup.Item`).

## Usage

```tsx
import { useState } from "react";
import { Checkbox } from "jenosize-ui";

export function Example() {
  const [checked, setChecked] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      {/* Label + hint, controlled */}
      <Checkbox checked={checked} onCheckedChange={setChecked} label="Email notifications" hint="Get notified when someone mentions you." />

      {/* Small, uncontrolled */}
      <Checkbox defaultChecked label="Remember me" />

      {/* Tri-state header checkbox */}
      <Checkbox indeterminate label="Select all" />

      {/* Bare control (no visible label) — must pass aria-label */}
      <Checkbox aria-label="Accept row" name="row-1" value="1" />

      {/* Invalid (form validation) */}
      <Checkbox invalid required label="I agree to the terms" />

      {/* Group: one value array instead of N booleans (data-first `options`) */}
      <CheckboxGroup
        aria-label="Email notifications"
        options={[
          { value: "marketing", label: "Marketing emails", hint: "Product news and offers." },
          { value: "product", label: "Product updates" },
          { value: "security", label: "Security alerts" },
        ]}
        defaultValue={["product"]}
      />

      {/* Tri-state select-all is a one-liner */}
      <CheckboxGroup aria-label="Topics" options={TOPICS} selectAllLabel="Select all" />

      {/* Escape hatch: compose your own markup (e.g. a table) with `parent` + `allValues` */}
      <CheckboxGroup aria-label="Members" value={selected} onValueChange={setSelected} allValues={ids}>
        <Checkbox parent aria-label="Select all members" />
        {rows.map((r) => (
          <Checkbox key={r.id} value={r.id} aria-label={`Select ${r.name}`} />
        ))}
      </CheckboxGroup>
    </div>
  );
}
```

## Props

### `Checkbox`

| Prop              | Type                                       | Default     | Description                                                                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`            | `"md" \| "lg"`                             | `"md"`      | Control + text size. `md` = 16px box, `lg` = 20px box.                                                                                                                                                                                                              |
| `label`           | `ReactNode`                                | `undefined` | Visible label text. Renders the text column; clicking it toggles the box.                                                                                                                                                                                           |
| `hint`            | `ReactNode`                                | `undefined` | Optional supporting text under the label. Linked via `aria-describedby`.                                                                                                                                                                                            |
| `checked`         | `boolean`                                  | `undefined` | Controlled checked state. Pair with `onCheckedChange`.                                                                                                                                                                                                              |
| `defaultChecked`  | `boolean`                                  | `false`     | Initial checked state when uncontrolled.                                                                                                                                                                                                                            |
| `indeterminate`   | `boolean`                                  | `false`     | Tri-state "mixed" visual (dash). Independent of `checked`; sets `aria-checked="mixed"`.                                                                                                                                                                             |
| `onCheckedChange` | `(checked: boolean, event: Event) => void` | `undefined` | Fires on toggle with the next checked value.                                                                                                                                                                                                                        |
| `disabled`        | `boolean`                                  | `false`     | Non-interactive + muted styling.                                                                                                                                                                                                                                    |
| `required`        | `boolean`                                  | `false`     | Marks the field required for form submission (`aria-required`).                                                                                                                                                                                                     |
| `invalid`         | `boolean`                                  | `false`     | Error state: red inset ring (`--color-border-error_subtle`) + error focus ring (`--color-focus-ring-error`) and sets `aria-invalid`.                                                                                                                                |
| `error`           | `string`                                   | `undefined` | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                |
| `bordered`        | `boolean`                                  | `false`     | Wrap the box + text in a full-width card whose border turns brand (`--color-border-brand`) + ring when checked. Shared with RadioGroup / Switch via `field/option-row`.                                                                                             |
| `name`            | `string`                                   | `undefined` | Form field name for the hidden native input.                                                                                                                                                                                                                        |
| `value`           | `string`                                   | `"on"`      | Submitted value when checked. Inside a `CheckboxGroup` there is **no default** — `value` is the checkbox's identity in the group's `value` array, so each child must pass its own (dev-warned when missing).                                                        |
| `parent`          | `boolean`                                  | `false`     | Marks this checkbox as the tri-state “select all” parent of the enclosing `CheckboxGroup` (requires the group's `allValues`). Base UI drives its checked/mixed state and `aria-controls`. No effect outside a group; prefer the group's `selectAllLabel` one-liner. |
| `id`              | `string`                                   | auto        | Input id; auto-generated for label association if omitted.                                                                                                                                                                                                          |
| `inputRef`        | `Ref<HTMLInputElement>`                    | `undefined` | Ref forwarded to the hidden native input (Base UI passthrough).                                                                                                                                                                                                     |
| `className`       | `string`                                   | `undefined` | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                                                                                                          |

`aria-label` / `aria-labelledby` are accepted (standard input attrs) for the bare, no-visible-label case.

Inside a `CheckboxGroup`, `size` / `disabled` / `invalid` / `bordered` are inherited from the group when omitted (a child's own prop wins).

### `CheckboxGroup`

Shared state for a set of checkboxes (Base UI `CheckboxGroup`): one `value` string array instead of N booleans, with an optional one-liner tri-state “select all”. Data-first per AGENTS §11 — `options` is the canonical API; `children` (raw `<Checkbox value="…">`s and/or your own markup, e.g. a selection table) render after them as the escape hatch.

| Prop                    | Type                                      | Default      | Description                                                                                                                                                                                                                                        |
| ----------------------- | ----------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                 | `NoInfer<V>[]`                            | `undefined`  | Controlled ticked values (each child's `value`). Pair with `onValueChange`. Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                        |
| `defaultValue`          | `NoInfer<V>[]`                            | `undefined`  | Initially ticked values (uncontrolled). Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                            |
| `onValueChange`         | `(value: string[], event: Event) => void` | `undefined`  | Fires when any checkbox in the group toggles, with the next value array.                                                                                                                                                                           |
| `options`               | `readonly CheckboxGroupOption<V>[]`       | `undefined`  | Data-first options — renders one `Checkbox` per entry (`value` + required string `label` + optional `hint` + `disabled`).                                                                                                                          |
| `selectAllLabel`        | `ReactNode`                               | `undefined`  | Renders a tri-state “select all” parent checkbox above the (indented) items: dash while partial, check when all values are ticked.                                                                                                                 |
| `allValues`             | `readonly NoInfer<V>[]`                   | from options | Every value the parent controls. Defaults to `options` values; pass explicitly with `children` + `<Checkbox parent />`, or to exclude a disabled row from select-all.                                                                              |
| `size`                  | `"md" \| "lg"`                            | `"md"`       | Control + text scale; inherited by every child (a child's own `size` wins).                                                                                                                                                                        |
| `orientation`           | `"vertical" \| "horizontal"`              | `"vertical"` | Stack items in a column (`gap-4`, mirroring RadioGroup) or a wrapping row.                                                                                                                                                                         |
| `disabled`              | `boolean`                                 | `false`      | Disables every checkbox in the group.                                                                                                                                                                                                              |
| `label`                 | `React.ReactNode`                         | `undefined`  | Visible label naming the whole group, associated via `aria-labelledby`. Omit and pass `aria-label`/`aria-labelledby` for a group with no visible heading.                                                                                          |
| `required`              | `boolean`                                 | `false`      | Append a `*` after the group `label`.                                                                                                                                                                                                              |
| `hideRequiredIndicator` | `boolean`                                 | `false`      | Suppress the visual `*` while keeping `required` semantics.                                                                                                                                                                                        |
| `tooltip`               | `string`                                  | `undefined`  | Help-circle tooltip after the group `label` (title line).                                                                                                                                                                                          |
| `tooltipDescription`    | `string`                                  | `undefined`  | Optional secondary line under `tooltip`.                                                                                                                                                                                                           |
| `hint`                  | `React.ReactNode`                         | `undefined`  | Helper text under the group; hidden while an `error` shows.                                                                                                                                                                                        |
| `invalid`               | `boolean`                                 | `false`      | Error state for the whole group — red rings + error focus rings and `aria-invalid` on every child.                                                                                                                                                 |
| `error`                 | `string`                                  | `undefined`  | Optional error message rendered below the group. A truthy `error` also implies `invalid`.                                                                                                                                                          |
| `bordered`              | `boolean`                                 | `false`      | Render every item as a bordered card whose border turns brand when checked.                                                                                                                                                                        |
| `fullWidth`             | `boolean`                                 | `true`       | Whether the group column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the group with a width in `className`. |
| `className`             | `string`                                  | `undefined`  | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                        |
| `children`              | `ReactNode`                               | `undefined`  | Escape hatch: raw `<Checkbox value="…" />` children and/or your own composition markup. Prefer `options`.                                                                                                                                          |

`CheckboxGroup` renders `role="group"` — pass `aria-label` / `aria-labelledby` (dev-warned when missing). `CheckboxGroupOption` extends the shared `Option` base (`src/components/field/options.ts`), re-declaring `label` as a required string — exactly like `RadioOption`.

## Variants

- **`size`** — **`md`** (default) | `lg`
  - `md`: 16px box (`size-4`), `rounded-sm` (4px) corners, 12px check icon, gap-2 to text, label `--color-text-secondary` / `--text-sm` / `--font-weight-medium`, hint `--text-sm` / `--font-weight-normal` / `--color-text-tertiary`, no label↔hint gap. (Untitled UI's `sm` — their default, and ours.)
  - `lg`: 20px box (`size-5`), `rounded-md` (6px) corners, 14px check icon, gap-3 to text, label `--color-text-secondary` / `--text-md` / `--font-weight-medium`, hint `--text-md` / `--font-weight-normal` / `--color-text-tertiary`, label↔hint gap `gap-0.5`. (Untitled UI's `md`.)

Size is the only variant axis. Checked / indeterminate / invalid are **states**, not variants, and the fill is always brand — there is no color or shape variant.

- **`bordered`** — `false` (default) | `true` — wraps the box + text in a full-width card (`rounded-xl border border-secondary`, `p-3` at md / `p-4` at lg). When checked, the card highlights via `has-[[data-checked]]`: border → `--color-border-brand` plus a 1px brand ring. No background fill. The whole card is clickable. The card wrapper (`OptionRow`) is shared with RadioGroup and Switch via `field/option-row`.

## States

| State                   | Visual change                                                                                                                                                          | Token(s)                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| unchecked (rest)        | White box, 1px strong-gray inset ring — **no hover state** (matches Untitled UI)                                                                                       | `--color-bg-primary`, `--color-border-primary`                             |
| checked / indeterminate | Brand fill + brand-600 inset ring (seamless rim), white glyph                                                                                                          | `--color-bg-brand-solid`, `--color-border-brand-solid`, `--color-fg-white` |
| focus-visible           | 2px brand outline offset 2px outside the box (CSS `outline`, outset)                                                                                                   | `--color-focus-ring`                                                       |
| disabled                | Only the box fades (`opacity-50`); checked keeps the (dimmed) brand fill, unchecked gets a muted surface; gray-300 ring kept; label + hint keep full color; no pointer | `--color-bg-tertiary`, `--color-border-primary`                            |
| invalid (error)         | Red inset ring; focus outline switches to the error ring                                                                                                               | `--color-border-error_subtle`, `--color-focus-ring-error`                  |

**Invalid is an unchecked-only state (AGENTS §6).** A boolean checkbox is invalid only while it is `required && !checked` — a ticked box has satisfied its requirement, so it can never be invalid. Drive `invalid`/`error` from the form layer onto the **unchecked** state only; the checked brand ring intentionally covers the error ring, so a "checked + invalid" combination renders no red (correct — it must not exist). Never author that contradictory pairing in code or demos.

Indeterminate uses the same brand fill as checked but renders a dash glyph instead of the check; toggling clears it to checked. The box has no hover/active styling — the fill and rim change only on check, matching Untitled UI.

**Motion:** the fill/rim animate with `transition-colors duration-100 ease-linear`, and both glyphs stay mounted and crossfade (`transition-opacity`, same 100ms linear curve) instead of popping on mount — Untitled UI's `opacity-0 → 100` + `transition-inherit-all` structure.

## Tokens used

- `--color-bg-primary`
- `--color-bg-tertiary`
- `--color-bg-brand-solid`
- `--color-text-secondary`
- `--color-text-tertiary`
- `--color-fg-white`
- `--color-text-error-primary`
- `--color-border-primary`
- `--color-border-brand-solid`
- `--color-border-error_subtle`
- `--color-focus-ring`
- `--color-focus-ring-error`
- `rounded-sm` (4px)
- `rounded-md` (6px)
- `--font-weight-medium`
- `--font-weight-normal`
- `--text-sm` (+ `--text-sm--line-height`)
- `--text-md` (+ `--text-md--line-height`)

## Accessibility

**From the primitive (Base UI Checkbox):**

- Renders a visually-hidden native `<input type="checkbox">`, so it exposes real checkbox semantics and participates in forms.
- Manages `aria-checked` including `"mixed"` for the indeterminate state.
- Keyboard: <kbd>Space</kbd> toggles; the control is in the natural tab order and receives focus.
- Reflects `disabled`, `required` and emits `data-checked` / `data-unchecked` / `data-indeterminate` / `data-disabled` state attributes used for styling.

**From the primitive (Base UI CheckboxGroup):**

- `role="group"` on the group container; a `parent` checkbox gets `aria-checked="mixed"` while the selection is partial and `aria-controls` listing its children.
- Parent toggling respects disabled children (a disabled checked child stays checked, a disabled unchecked child stays unchecked).

**What we add:**

- Wrapping the control + text in a single `<label>` so the visible `label` and `hint` are associated and clickable.
- **The hint is clickable too — clicking it toggles the box.** This deliberately diverges from Untitled UI (which `stopPropagation`s hint clicks): whole-row/whole-card clickability is the locked house `OptionRow` decision shared with Radio and Switch (`bordered` requires the entire card to toggle), and the contract test asserts it.
- `aria-describedby` wiring the `hint` to the input.
- `aria-invalid` driven by the `invalid` prop (or the group's).
- A `focus-visible` ring (keyboard-only) using `--color-focus-ring` (or `--color-focus-ring-error` when invalid).
- When no `label` is provided, the consumer is expected to pass `aria-label` / `aria-labelledby` (documented, not enforced); `CheckboxGroup` dev-warns when it has no accessible name.

## Fixed by design (what we deliberately do NOT expose)

- **No compound API** — `Checkbox.Root` / `Checkbox.Indicator` stay internal; you cannot recompose the parts.
- **No sizes beyond `md | lg`** — `md` (16px) is the default and `lg` (20px) the roomy step; there is deliberately no `sm` (the name is reserved) and no `xl`.
- **No custom shapes** — always a rounded square; no circle/radio look, no custom radius prop.
- **No color variants** — fill is always brand. No success/warning/neutral checkbox colors; `invalid` is the only state-driven color shift.
- **No custom check icon** — the check and dash glyphs are fixed.
- **No polymorphic `as` / Base UI `render` passthrough** for restyling internals.
- **No `CheckboxGroup.Item` compound** — group items are plain `Checkbox`es; the group only owns shared state + inherited styling, never a different item look.
- **Hint clicks toggle** — no opt-out; whole-row/whole-card clickability is the locked `OptionRow` decision (see Accessibility).
- **`className` is layout-only** — it may adjust outer spacing/placement, never the box, border, or glyph styling.

## Do / Don't

- ✅ Use `label` (and optional `hint`) for a self-contained, clickable row.
- ✅ Reach for `CheckboxGroup` (with `options`, and `selectAllLabel` for tri-state select-all) instead of hand-wiring `boolean[]` state.
- ✅ Use `indeterminate` for a standalone "select all" header that reflects a partial selection you manage yourself.
- ✅ Pass `aria-label` when you intentionally render a bare checkbox with no visible label (and on the group itself).
- ✅ Use `invalid` + `required` together for form validation feedback.
- ❌ Don't use `className` to recolor or resize the box — pick a `size`, keep the brand fill.
- ❌ Don't fake a radio with this; use the Radio component for single-select groups.
- ❌ Don't render a checkbox with no `label` and no `aria-label` — it will be unlabeled for AT.
- ❌ Don't forget `value` on every `Checkbox` inside a `CheckboxGroup` — it is the item's identity in the value array (dev-warned).
