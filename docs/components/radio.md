# RadioGroup

> Single-select group of radio options with fixed brand styling, two sizes, and optional per-item hints.

- **Status:** ready
- **Primitive:** Base UI `RadioGroup` + `Radio` (`Radio.Root`, `Radio.Indicator`) — gives roving focus, arrow-key navigation, `role="radio"`/`aria-checked`, and native form integration for free.
- **Import:** `import { RadioGroup } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`RadioGroup` is **flat-only** — the public API is a single callable component driven by the `options` prop. There are no public compound parts; you never assemble items yourself.

Internally (not public API), the component renders a Base UI `RadioGroup` root and maps each entry in `options` to one row — a Base UI `Radio.Root` (the styled circle + `Radio.Indicator` dot, which stays mounted and fades via opacity) alongside a label and optional hint. Rows stack vertically (default) or flow in a horizontal wrapping row driven by `orientation`; `size` flows to each row via internal context. Nested `{ label, options }` groups render a non-interactive section heading above their cluster.

```
RadioGroup  options=[…]                (flat, callable — the whole radio set from data)
 └─ (internal) Base UI RadioGroup       owns value, name, required, disabled
     └─ (internal) one row per option   Base UI Radio.Root + Radio.Indicator + label/hint
```

## Usage

**Data-first** — pass `options` (see [API policy](../api-policy.md)); each entry renders one radio. This is the canonical and only authoring surface.

```tsx
import { RadioGroup } from "jenosize-ui";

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

Grouped options — pass nested `{ label, options }` entries to render titled clusters:

```tsx
<RadioGroup
  aria-label="Notification frequency"
  options={[
    {
      label: "Instant",
      options: [
        { value: "email", label: "Email" },
        { value: "sms", label: "SMS" },
      ],
    },
    {
      label: "Digest",
      options: [{ value: "daily", label: "Daily summary" }],
    },
  ]}
/>
```

## Props

### `RadioGroup`

| Prop                    | Type                                    | Default      | Description                                                                                                                                                                                                                                        |
| ----------------------- | --------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`               | `OptionList<RadioOption<V>>`            | —            | **Data-first** — the canonical (and only) API. Renders one radio per entry. Accepts a flat list or nested `{ label, options }` titled groups. See below.                                                                                           |
| `value`                 | `NoInfer<V>`                            | —            | Controlled selected value. Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                                         |
| `defaultValue`          | `NoInfer<V>`                            | —            | Initial selected value (uncontrolled). Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                             |
| `onValueChange`         | `(value: string, event: Event) => void` | —            | Fires when selection changes, with the new value and the native event.                                                                                                                                                                             |
| `size`                  | `"md" \| "lg"`                          | `"md"`       | Control + text scale; inherited by every row.                                                                                                                                                                                                      |
| `orientation`           | `"vertical" \| "horizontal"`            | `"vertical"` | Stack rows in a column or a wrapping row.                                                                                                                                                                                                          |
| `name`                  | `string`                                | —            | Form field name for the emitted hidden input.                                                                                                                                                                                                      |
| `disabled`              | `boolean`                               | `false`      | Disables every row in the group.                                                                                                                                                                                                                   |
| `required`              | `boolean`                               | `false`      | Marks the group as required for form submission (and appends a `*` after `label`).                                                                                                                                                                 |
| `label`                 | `React.ReactNode`                       | —            | Visible label naming the whole group, associated via `aria-labelledby`. Omit and pass `aria-label`/`aria-labelledby` for a group with no visible heading.                                                                                          |
| `hideRequiredIndicator` | `boolean`                               | `false`      | Suppress the visual `*` while keeping `required` semantics.                                                                                                                                                                                        |
| `tooltip`               | `string`                                | —            | Help-circle tooltip after the group `label` (title line).                                                                                                                                                                                          |
| `tooltipDescription`    | `string`                                | —            | Optional secondary line under `tooltip`.                                                                                                                                                                                                           |
| `hint`                  | `React.ReactNode`                       | —            | Helper text under the group; hidden while an `error` shows.                                                                                                                                                                                        |
| `bordered`              | `boolean`                               | `false`      | Render each row as a full-width card whose border turns brand (`--color-border-brand`) + ring when selected.                                                                                                                                       |
| `fullWidth`             | `boolean`                               | `true`       | Whether the group column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the group with a width in `className`. |
| `invalid`               | `boolean`                               | `false`      | Error state: red border (`--color-border-error_subtle`) + error focus ring (`--color-focus-ring-error`) and sets `aria-invalid`.                                                                                                                   |
| `error`                 | `string`                                | `undefined`  | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                               |
| `className`             | `string`                                | —            | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                                                                                             |

### `RadioOption` (the `options` entry shape)

`RadioOption` extends the shared `Option` base and re-declares `label` as a **required string** (the item's accessible name, not arbitrary JSX).

| Field       | Type      | Default | Description                                                                               |
| ----------- | --------- | ------- | ----------------------------------------------------------------------------------------- |
| `value`     | `string`  | —       | **Required.** Unique value submitted when this option is selected.                        |
| `label`     | `string`  | —       | **Required.** Primary text; also the option's accessible name.                            |
| `hint`      | `string`  | —       | Optional secondary text rendered under the label.                                         |
| `disabled`  | `boolean` | `false` | Disables this single option.                                                              |
| `className` | `string`  | —       | Layout/spacing only for this row (margin, width, flex/grid placement), merged via `cn()`. |

For titled clusters, pass nested `{ label: string, options: RadioOption[] }` entries in the same `options` array; each renders a non-interactive section heading above its cluster.

## Variants

- **`size`** — **`md`** (default) | `lg` — controls the circle, dot, text, and gap.
  - `md`: control 16px (`h-4 w-4`), dot 6px, label + hint `--text-sm`, row `gap-2`. (Untitled UI's `sm` — their default, and ours.)
  - `lg`: control 20px (`h-5 w-5`), dot 8px, label + hint `--text-md`, row `gap-3`, label↔hint `gap-0.5`. (Untitled UI's `md`.)
  - Both: control radius `rounded-full`; unselected resting: 1px inset ring `--color-border-primary`, fill `--color-bg-primary`; selected fill `--color-bg-brand-solid` with a seamless `--color-border-brand-solid` rim, inner dot `--color-fg-white`; label `--color-text-secondary` + `--font-weight-medium`, hint `--color-text-tertiary` + `--font-weight-normal`.
- **`orientation`** — **`vertical`** | `horizontal` — `vertical` stacks rows in a column (`gap-4`); `horizontal` lays them in a wrapping row (`gap-x-6 gap-y-3`). No token impact; layout only.
- **`bordered`** — `false` (default) | `true` — wraps each row in a full-width card (`rounded-xl border border-secondary`, `p-3` at md / `p-4` at lg). The selected row's card highlights via `has-[[data-checked]]`: border → `--color-border-brand` plus a 1px brand ring. No background fill (UUI radio-button card default). The card container is shared with Switch via `field/option-row`.

## States

- **hover / active:** none — the control changes only on selection (Untitled UI has no hover or pressed styling on the circle; Checkbox and Switch match).
- **focus-visible:** a true 2px CSS outline `--color-focus-ring` at a 2px transparent offset (outset, never clipped); on the control, not the text; keyboard-only.
- **selected:** control fill `--color-bg-brand-solid`, rim `--color-border-brand-solid` (same brand-600 as the fill — seamless edge), inner dot `--color-fg-white`. The dot is always mounted and fades in via `opacity-0 → opacity-100` (100ms linear).
- **disabled:** only the control fades (`opacity-50`) — label and hint keep their resting colors (Untitled UI). Unselected-disabled fill `--color-bg-tertiary`, keeping the `--color-border-primary` ring; selected-disabled keeps the (dimmed) brand fill; cursor `not-allowed`.
- **invalid (group-level):** when `invalid` (or a truthy `error`) is set, the group's controls show an error ring `--color-border-error_subtle` and the focus outline becomes `--color-focus-ring-error`; the `error` message is rendered below the group.

## Tokens used

- `--color-bg-primary`
- `--color-bg-tertiary`
- `--color-bg-brand-solid`
- `--color-text-secondary`
- `--color-text-tertiary`
- `--color-fg-white`
- `--color-text-error-primary` (error message)
- `--color-border-secondary` (bordered card)
- `--color-border-primary`
- `--color-border-brand` (bordered card, selected)
- `--color-border-brand-solid` (selected rim)
- `--color-border-error_subtle`
- `--color-focus-ring`
- `--color-focus-ring-error`
- `rounded-full`
- `rounded-xl` (12px) (bordered card)
- `--text-sm` (+ `--text-sm--line-height`)
- `--text-md` (+ `--text-md--line-height`)
- `--font-weight-medium`
- `--font-weight-normal`

## Accessibility

- **From the primitive (Base UI):** `role="radiogroup"` on the root and `role="radio"` + `aria-checked` on each option; roving tabindex (only the selected — or first — option is tabbable); Arrow Up/Down/Left/Right move and select between enabled options; Space selects the focused option; disabled options are skipped; hidden form input wired via `name`; `required` propagation.
- **What we add:** the styled circle's resting ring uses `--color-border-primary` so the control is perceivable against `--color-bg-primary`; we link each `label` to its control via `aria-labelledby` and, when present, `hint` via `aria-describedby`; the focus outline is `focus-visible`-only (keyboard), never on mouse click. Titled clusters render as `role="group"` with an `aria-label`.
- The group needs an accessible name: pass `aria-label` or `aria-labelledby` on `RadioGroup`.

## Fixed by design (what we deliberately do NOT expose)

- **Flat-only — no public compound parts.** There is no `RadioGroup.Item` (or any other dotted part); options are authored exclusively through the `options` prop.
- No `sm`/`xl` size — only `md` (16px, default) | `lg` (20px).
- No custom colors — selection is always brand; no per-option color prop, no success styling on the control.
- No polymorphic `as`/`render` prop on the public surface.
- `label`/`hint` are plain strings — no arbitrary children, icons, or rich JSX slots inside an option.
- No hover or pressed styling on the control — it changes only on selection (Untitled UI).
- Single-select only (it is a radio group); no indeterminate state, no multi-select.
- No custom indicator icon — the dot is fixed.
- No standalone single `Radio` export; options only exist inside a `RadioGroup`.
- `className` is for layout/spacing only — it cannot restyle the control, dot, or text.

## Do / Don't

- ✅ Give the group a name via `aria-label` (or `aria-labelledby`) and write concise `label`s.
- ✅ Use `hint` for short helper text; keep `orientation="horizontal"` for 2–3 short options.
- ✅ Use `className` to tune outer spacing (e.g. `className="mt-2"`).
- ❌ Don't pass color/variant props to recolor the control — selection is brand by design.
- ❌ Don't nest JSX or icons into `label`/`hint`; use plain strings.
- ❌ Don't reach for a radio when options are independent toggles — use a checkbox group instead.
- ❌ Don't use `className` to override the circle, dot, ring, or typography.
