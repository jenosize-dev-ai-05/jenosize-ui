# RadioGroup

> Single-select group of radio options with fixed brand styling, two sizes, and optional per-item descriptions.

- **Status:** draft
- **Primitive:** Base UI `RadioGroup` + `Radio` (`Radio.Root`, `Radio.Indicator`) — gives roving focus, arrow-key navigation, `role="radio"`/`aria-checked`, and native form integration for free.
- **Import:** `import { RadioGroup } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`RadioGroup` is the Base UI group root. Each option is a `RadioGroup.Item` that internally renders a Base UI `Radio.Root` (the styled circle + `Radio.Indicator` dot) alongside a label and optional description. Items render in a vertical stack (default) or a horizontal row driven by `orientation`; `size` flows to items via context.

```
RadioGroup                       (Base UI RadioGroup — owns value, name, required, disabled; size + orientation are our context/layout additions)
 └─ RadioGroup.Item              (one option = Base UI Radio.Root + text block)
     ├─ <control>                (styled circle; Base UI Radio.Indicator = inner dot)
     └─ <text>
         ├─ <label>              (always)
         └─ <description>        (optional)
```

## Usage

```tsx
import { RadioGroup } from "jenosizeui";

export function PlanPicker() {
  return (
    <RadioGroup defaultValue="pro" size="md" orientation="vertical" aria-label="Subscription plan" onValueChange={(value) => console.log(value)}>
      <RadioGroup.Item value="starter" label="Starter" description="For individuals getting started." />
      <RadioGroup.Item value="pro" label="Pro" description="For growing teams that need more." />
      <RadioGroup.Item value="enterprise" label="Enterprise" disabled />
    </RadioGroup>
  );
}
```

## Props

### `RadioGroup` (root)

| Prop            | Type                                    | Default      | Description                                                                                                                          |
| --------------- | --------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `value`         | `string`                                | —            | Controlled selected value.                                                                                                           |
| `defaultValue`  | `string`                                | —            | Initial selected value (uncontrolled).                                                                                               |
| `onValueChange` | `(value: string, event: Event) => void` | —            | Fires when selection changes.                                                                                                        |
| `size`          | `"sm" \| "md"`                          | `"md"`       | Control + text scale; inherited by every item.                                                                                       |
| `orientation`   | `"vertical" \| "horizontal"`            | `"vertical"` | Stack items in a column or a row.                                                                                                    |
| `name`          | `string`                                | —            | Form field name for the emitted hidden input.                                                                                        |
| `disabled`      | `boolean`                               | `false`      | Disables every item in the group.                                                                                                    |
| `required`      | `boolean`                               | `false`      | Marks the group as required for form submission.                                                                                     |
| `invalid`       | `boolean`                               | `false`      | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                  |
| `error`         | `string`                                | `undefined`  | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`. |
| `className`     | `string`                                | —            | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                               |
| `children`      | `ReactNode`                             | —            | One or more `RadioGroup.Item`.                                                                                                       |

### `RadioGroup.Item`

| Prop          | Type      | Default | Description                                                                                            |
| ------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `value`       | `string`  | —       | **Required.** Unique value submitted when this item is selected.                                       |
| `label`       | `string`  | —       | **Required.** Primary text; also the item's accessible name.                                           |
| `description` | `string`  | —       | Optional secondary text rendered under the label.                                                      |
| `disabled`    | `boolean` | `false` | Disables this single item.                                                                             |
| `className`   | `string`  | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

## Variants

- **`size`** — `sm` | **`md`** — controls the circle, dot, text, and gap.
  - `sm`: control 16px (`h-4 w-4`), label `--text-sm`, description `--text-xs`, `gap-2`.
  - `md` (default): control 20px (`h-5 w-5`), label `--text-sm`, description `--text-sm`, `gap-2`.
  - Both: control radius `--radius-full`; unselected resting: border `--color-border-strong`, fill `--color-bg`; selected fill `--color-bg-brand`, inner dot `--color-fg-on-brand`; label weight `--font-weight-medium`, description color `--color-fg-muted` and weight `--font-weight-normal`.
- **`orientation`** — **`vertical`** | `horizontal` — `vertical` stacks items in a column (`gap-3`); `horizontal` lays them in a wrapping row (`gap-x-6 gap-y-3`). No token impact; layout only.

## States

- **hover (unselected):** control border → `--color-border-brand`, control fill → `--color-bg-brand-soft`.
- **focus-visible:** 2px focus ring `--color-ring` with a 2px offset in `--color-bg`; ring is on the control, not the text.
- **active (pressing):** control fill briefly `--color-bg-brand-soft` (unselected) / `--color-bg-brand-hover` (selected).
- **selected:** control fill `--color-bg-brand`, border `--color-border-brand`, inner dot visible in `--color-fg-on-brand`; label stays `--color-fg`.
- **selected + hover:** control fill `--color-bg-brand-hover`.
- **disabled:** label/description → `--color-fg-disabled`; unselected control border `--color-border`, fill `--color-bg-muted`; selected-disabled dot fills `--color-fg-disabled`; cursor `not-allowed`, no hover/active reaction.
- **invalid (group-level):** when `invalid` (or a truthy `error`) is set, the group's controls show an error border `--color-border-error` and the focus ring becomes `--color-ring-error`; the `error` message is rendered below the group and linked via `aria-describedby`.

## Tokens used

- `--color-bg`
- `--color-bg-muted`
- `--color-bg-brand`
- `--color-bg-brand-hover`
- `--color-bg-brand-soft`
- `--color-fg`
- `--color-fg-muted`
- `--color-fg-disabled`
- `--color-fg-on-brand`
- `--color-border`
- `--color-border-strong`
- `--color-border-brand`
- `--color-border-error`
- `--color-ring`
- `--color-ring-error`
- `--radius-full`
- `--text-sm` (+ `--text-sm--line-height`)
- `--text-xs` (+ `--text-xs--line-height`)
- `--font-weight-medium`
- `--font-weight-normal`

## Accessibility

- **From the primitive (Base UI):** `role="radiogroup"` on the root and `role="radio"` + `aria-checked` on each item; roving tabindex (only the selected — or first — item is tabbable); Arrow Up/Down/Left/Right move and select between enabled items; Space selects the focused item; disabled items are skipped; hidden form input wired via `name`; `required` propagation.
- **What we add:** the styled circle's resting border uses `--color-border-strong` so the control is perceivable against `--color-bg`; we link `label` to the control via `aria-labelledby` and, when present, `description` via `aria-describedby`; the focus ring is `focus-visible`-only (keyboard), never on mouse click.
- The group needs an accessible name: pass `aria-label` or `aria-labelledby` on `RadioGroup`.

## Fixed by design (what we deliberately do NOT expose)

- No `lg`/`xl` size — only `sm` | `md`.
- No custom colors — selection is always brand; no per-item color prop, no error/success styling on the control.
- No polymorphic `as`/`render` prop on the public surface.
- `label`/`description` are plain strings — no arbitrary children, icons, or rich JSX slots inside an item.
- No "card"/tile/bordered radio layout — standard inline control only.
- Single-select only (it is a radio group); no indeterminate state, no multi-select.
- No custom indicator icon — the dot is fixed.
- No standalone single `Radio` export; items only exist inside a `RadioGroup`.
- `className` is for layout/spacing only — it cannot restyle the control, dot, or text.

## Do / Don't

- ✅ Give the group a name via `aria-label` (or `aria-labelledby`) and write concise `label`s.
- ✅ Use `description` for short helper text; keep `orientation="horizontal"` for 2–3 short options.
- ✅ Use `className` to tune outer spacing (e.g. `className="mt-2"`).
- ❌ Don't pass color/variant props to recolor the control — selection is brand by design.
- ❌ Don't nest JSX or icons into `label`/`description`; use plain strings.
- ❌ Don't reach for a radio when options are independent toggles — use a checkbox group instead.
- ❌ Don't use `className` to override the circle, dot, ring, or typography.
