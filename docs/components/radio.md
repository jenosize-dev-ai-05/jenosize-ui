# RadioGroup

> Single-select group of radio options with fixed brand styling, two sizes, and optional per-item hints.

- **Status:** draft
- **Primitive:** Base UI `RadioGroup` + `Radio` (`Radio.Root`, `Radio.Indicator`) — gives roving focus, arrow-key navigation, `role="radio"`/`aria-checked`, and native form integration for free.
- **Import:** `import { RadioGroup } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`RadioGroup` is the Base UI group root. Each option is a `RadioGroup.Item` that internally renders a Base UI `Radio.Root` (the styled circle + `Radio.Indicator` dot — the dot stays mounted and fades via opacity) alongside a label and optional hint. Items render in a vertical stack (default) or a horizontal row driven by `orientation`; `size` flows to items via context.

```
RadioGroup                       (Base UI RadioGroup — owns value, name, required, disabled; size + orientation are our context/layout additions)
 └─ RadioGroup.Item              (one option = Base UI Radio.Root + text block)
     ├─ <control>                (styled circle; Base UI Radio.Indicator = inner dot, always mounted, opacity-toggled)
     └─ <text>
         ├─ <label>              (always)
         └─ <hint>               (optional)
```

## Usage

**Data-first** — pass `options` (see [API policy](../api-policy.md)); each entry renders one item. `RadioGroup.Item` children remain as an escape hatch.

```tsx
import { RadioGroup } from "jenosizeui";

export function PlanPicker() {
  return (
    <RadioGroup
      defaultValue="pro"
      aria-label="Subscription plan"
      onValueChange={(value) => console.log(value)}
      options={[
        { value: "starter", label: "Starter", hint: "For individuals getting started." },
        { value: "pro", label: "Pro", hint: "For growing teams that need more." },
        { value: "enterprise", label: "Enterprise", disabled: true },
      ]}
    />
  );
}
```

## Props

### `RadioGroup` (root)

| Prop            | Type                                    | Default      | Description                                                                                                                                                             |
| --------------- | --------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`         | `string`                                | —            | Controlled selected value.                                                                                                                                              |
| `defaultValue`  | `string`                                | —            | Initial selected value (uncontrolled).                                                                                                                                  |
| `onValueChange` | `(value: string, event: Event) => void` | —            | Fires when selection changes.                                                                                                                                           |
| `size`          | `"sm" \| "md"`                          | `"md"`       | Control + text scale; inherited by every item.                                                                                                                          |
| `orientation`   | `"vertical" \| "horizontal"`            | `"vertical"` | Stack items in a column or a row.                                                                                                                                       |
| `name`          | `string`                                | —            | Form field name for the emitted hidden input.                                                                                                                           |
| `disabled`      | `boolean`                               | `false`      | Disables every item in the group.                                                                                                                                       |
| `required`      | `boolean`                               | `false`      | Marks the group as required for form submission.                                                                                                                        |
| `bordered`      | `boolean`                               | `false`      | Render each item as a full-width card whose border turns brand (`--color-border-brand`) + ring when selected.                                                           |
| `invalid`       | `boolean`                               | `false`      | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                                                     |
| `error`         | `string`                                | `undefined`  | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                    |
| `options`       | `RadioOption[]`                         | —            | **Data-first** — renders one `RadioGroup.Item` per entry (`{ value, label, hint?, disabled? }`). The canonical API; `children` still work and render after them.        |
| `className`     | `string`                                | —            | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                  |
| `children`      | `ReactNode`                             | —            | One or more `RadioGroup.Item` (escape hatch — prefer `options`).                                                                                                        |

### `RadioGroup.Item`

| Prop        | Type      | Default | Description                                                                                            |
| ----------- | --------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `value`     | `string`  | —       | **Required.** Unique value submitted when this item is selected.                                       |
| `label`     | `string`  | —       | **Required.** Primary text; also the item's accessible name.                                           |
| `hint`      | `string`  | —       | Optional secondary text rendered under the label (was `description` before 2026-07-03 — breaking).     |
| `disabled`  | `boolean` | `false` | Disables this single item.                                                                             |
| `className` | `string`  | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

## Variants

- **`size`** — `sm` | **`md`** — controls the circle, dot, text, and gap.
  - `sm`: control 16px (`h-4 w-4`), dot 6px, label + hint `--text-sm`, row `gap-2`.
  - `md` (default): control 20px (`h-5 w-5`), dot 8px, label + hint `--text-md`, row `gap-3`, label↔hint `gap-0.5`.
  - Both: control radius `--radius-full`; unselected resting: 1px inset ring `--color-border-strong`, fill `--color-bg`; selected fill `--color-bg-brand` with a seamless `--color-border-brand-solid` rim, inner dot `--color-fg-on-brand`; label `--color-fg-secondary` + `--font-weight-medium`, hint `--color-fg-muted` + `--font-weight-normal`.
- **`orientation`** — **`vertical`** | `horizontal` — `vertical` stacks items in a column (`gap-3`); `horizontal` lays them in a wrapping row (`gap-x-6 gap-y-3`). No token impact; layout only.
- **`bordered`** — `false` (default) | `true` — wraps each item in a full-width card (`rounded-xl border border-border`, `p-4` at md / `p-3` at sm). The selected item's card highlights via `has-[[data-checked]]`: border → `--color-border-brand` plus a 1px brand ring. No background fill (UUI radio-button card default). The card container is shared with Switch via `field/option-row`.

## States

- **hover / active:** none — the control changes only on selection (Untitled UI has no hover or pressed styling on the circle; Checkbox and Switch match).
- **focus-visible:** a true 2px CSS outline `--color-ring` at a 2px transparent offset (outset, never clipped); on the control, not the text; keyboard-only.
- **selected:** control fill `--color-bg-brand`, rim `--color-border-brand-solid` (same brand-600 as the fill — seamless edge), inner dot `--color-fg-on-brand`. The dot is always mounted and fades in via `opacity-0 → opacity-100` (100ms linear).
- **disabled:** only the control fades (`opacity-50`) — label and hint keep their resting colors (Untitled UI). Unselected-disabled fill `--color-bg-muted`, keeping the `--color-border-strong` ring; selected-disabled keeps the (dimmed) brand fill; cursor `not-allowed`.
- **invalid (group-level):** when `invalid` (or a truthy `error`) is set, the group's controls show an error ring `--color-border-error` and the focus outline becomes `--color-ring-error`; the `error` message is rendered below the group.

## Tokens used

- `--color-bg`
- `--color-bg-muted`
- `--color-bg-brand`
- `--color-fg-secondary`
- `--color-fg-muted`
- `--color-fg-on-brand`
- `--color-fg-error` (error message)
- `--color-border` (bordered card)
- `--color-border-strong`
- `--color-border-brand` (bordered card, selected)
- `--color-border-brand-solid` (selected rim)
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-full`
- `--radius-xl` (bordered card)
- `--text-sm` (+ `--text-sm--line-height`)
- `--text-md` (+ `--text-md--line-height`)
- `--font-weight-medium`
- `--font-weight-normal`

## Accessibility

- **From the primitive (Base UI):** `role="radiogroup"` on the root and `role="radio"` + `aria-checked` on each item; roving tabindex (only the selected — or first — item is tabbable); Arrow Up/Down/Left/Right move and select between enabled items; Space selects the focused item; disabled items are skipped; hidden form input wired via `name`; `required` propagation.
- **What we add:** the styled circle's resting ring uses `--color-border-strong` so the control is perceivable against `--color-bg`; we link `label` to the control via `aria-labelledby` and, when present, `hint` via `aria-describedby`; the focus outline is `focus-visible`-only (keyboard), never on mouse click.
- The group needs an accessible name: pass `aria-label` or `aria-labelledby` on `RadioGroup`.

## Fixed by design (what we deliberately do NOT expose)

- No `lg`/`xl` size — only `sm` | `md`.
- No custom colors — selection is always brand; no per-item color prop, no success styling on the control.
- No polymorphic `as`/`render` prop on the public surface.
- `label`/`hint` are plain strings — no arbitrary children, icons, or rich JSX slots inside an item.
- No hover or pressed styling on the control — it changes only on selection (Untitled UI).
- Single-select only (it is a radio group); no indeterminate state, no multi-select.
- No custom indicator icon — the dot is fixed.
- No standalone single `Radio` export; items only exist inside a `RadioGroup`.
- `className` is for layout/spacing only — it cannot restyle the control, dot, or text.

## Do / Don't

- ✅ Give the group a name via `aria-label` (or `aria-labelledby`) and write concise `label`s.
- ✅ Use `hint` for short helper text; keep `orientation="horizontal"` for 2–3 short options.
- ✅ Use `className` to tune outer spacing (e.g. `className="mt-2"`).
- ❌ Don't pass color/variant props to recolor the control — selection is brand by design.
- ❌ Don't nest JSX or icons into `label`/`hint`; use plain strings.
- ❌ Don't reach for a radio when options are independent toggles — use a checkbox group instead.
- ❌ Don't use `className` to override the circle, dot, ring, or typography.
