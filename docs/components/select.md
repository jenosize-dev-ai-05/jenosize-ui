# Select

> Single-select dropdown with a fixed-styled trigger and listbox popup, built on Base UI Select, with optional item icons.

- **Status:** draft
- **Primitive:** Base UI Select (`Select.Root`, `Select.Trigger`, `Select.Value`, `Select.Icon`, `Select.Portal`, `Select.Positioner`, `Select.Popup`, `Select.Item`, `Select.ItemText`, `Select.ItemIndicator`, `Select.Group`, `Select.GroupLabel`, `Select.ScrollUpArrow`/`Select.ScrollDownArrow`) — _best-in-slot: full listbox a11y, typeahead, keyboard nav, focus management, hidden native form input, and collision-aware positioning out of the box._
- **Import:** `import { Select } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (already a required peer; nothing extra)

## Anatomy

`Select` is a compound component. `Root` owns value + `size` + validity (`invalid`/`error`) and shares them with descendants via context. `Trigger` folds Base UI's `Value` + `Icon` into one fixed-styled button. `Content` folds `Portal` + `Positioner` + `Popup` (+ scroll arrows) into one element. `Item` folds `ItemText` + `ItemIndicator` and adds the optional `leadingIcon`.

```
Select.Root                      (Base UI Select.Root — value/size/validity context)
 ├─ Select.Trigger               (Base UI Select.Trigger + Select.Value + Select.Icon)
 └─ Select.Content               (Base UI Select.Portal → Positioner → Popup + scroll arrows)
     ├─ Select.Group             (optional — Base UI Select.Group)
     │   └─ Select.GroupLabel    (optional — Base UI Select.GroupLabel)
     └─ Select.Item              (Base UI Select.Item + ItemText + ItemIndicator)
          ├─ leadingIcon  (optional, leading)
          └─ ✓     (selected check, trailing — automatic)
```

## Usage

```tsx
import { Select } from "jenosizeui";
import { Globe, Flag } from "lucide-react";

export function CountryField() {
  const [country, setCountry] = useState<string | null>(null);

  return (
    <Select.Root name="country" value={country} onValueChange={setCountry} size="md" invalid={!country} error={country ? undefined : "Please select a country"}>
      <Select.Trigger placeholder="Select a country" />
      <Select.Content>
        <Select.Group>
          <Select.GroupLabel>Popular</Select.GroupLabel>
          <Select.Item value="us" leadingIcon={<Flag />}>
            United States
          </Select.Item>
          <Select.Item value="th" leadingIcon={<Flag />}>
            Thailand
          </Select.Item>
        </Select.Group>
        <Select.Item value="other" leadingIcon={<Globe />}>
          Somewhere else
        </Select.Item>
        <Select.Item value="n/a" disabled>
          Not applicable
        </Select.Item>
      </Select.Content>
    </Select.Root>
  );
}
```

## Props

### `Select.Root`

| Prop            | Type                                            | Default     | Description                                                                                                                          |
| --------------- | ----------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `value`         | `string \| null`                                | —           | Controlled selected value.                                                                                                           |
| `defaultValue`  | `string \| null`                                | `null`      | Uncontrolled initial value.                                                                                                          |
| `onValueChange` | `(value: string \| null, event: Event) => void` | —           | Fires when selection changes.                                                                                                        |
| `size`          | `"sm" \| "md" \| "lg"`                          | **`"md"`**  | Density of trigger + items. Shared with descendants via context.                                                                     |
| `invalid`       | `boolean`                                       | `false`     | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                  |
| `error`         | `string`                                        | `undefined` | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`. |
| `disabled`      | `boolean`                                       | `false`     | Disables the trigger and blocks opening.                                                                                             |
| `required`      | `boolean`                                       | `false`     | Marks the hidden native input required for form submission.                                                                          |
| `name`          | `string`                                        | —           | Name of the hidden native input (form integration).                                                                                  |
| `children`      | `ReactNode`                                     | —           | `Select.Trigger` + `Select.Content`.                                                                                                 |

### `Select.Trigger`

| Prop          | Type      | Default     | Description                                                                                            |
| ------------- | --------- | ----------- | ------------------------------------------------------------------------------------------------------ |
| `placeholder` | `string`  | `"Select…"` | Text shown (in `--color-fg-subtle`) when no value is selected.                                         |
| `fullWidth`   | `boolean` | `false`     | Stretches the control to `w-full` of its container.                                                    |
| `className`   | `string`  | —           | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Select.Content`

| Prop        | Type        | Default | Description                                                                                            |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —       | `Select.Item`, optionally wrapped in `Select.Group`.                                                   |
| `className` | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Select.Item`

| Prop          | Type        | Default | Description                                                                                            |
| ------------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `value`       | `string`    | —       | The value submitted when this item is chosen. Required.                                                |
| `leadingIcon` | `ReactNode` | —       | Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`).                         |
| `disabled`    | `boolean`   | `false` | Makes the item unselectable and dimmed.                                                                |
| `children`    | `ReactNode` | —       | The visible item label.                                                                                |
| `className`   | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Select.Group`

| Prop        | Type        | Default | Description                                                                                            |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —       | A `Select.GroupLabel` plus the `Select.Item`s in this group.                                           |
| `className` | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Select.GroupLabel`

| Prop        | Type        | Default | Description                                                                                            |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —       | The group's label text.                                                                                |
| `className` | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

## Variants

Two fixed axes, both declared on `Select.Root` and propagated by context — no per-part overrides.

- **`size`** — `"sm" | "md" | "lg"` (default **`"md"`**). Drives trigger height/padding/text + item density.
  - `sm`: `h-9`, `px-3`, `--text-sm`, 16px icons, `gap-1.5`, `--radius-md`.
  - `md`: `h-10`, `px-3.5`, `--text-sm`, 20px icons, `gap-2`, `--radius-md`.
  - `lg`: `h-11`, `px-4`, `--text-md`, 20px icons, `gap-2`, `--radius-lg`.
- **`invalid`** — `boolean` (default **`false`**). Affects the trigger only.
  - `false`: border `--color-border`, focus ring `--color-ring`.
  - `true`: border `--color-border-error`, focus ring `--color-ring-error` (sets `aria-invalid`).

## States

- **hover** (trigger): border lifts to `--color-border-strong`. (`invalid` keeps `--color-border-error`.)
- **focus-visible** (trigger): 2px ring in `--color-ring` (or `--color-ring-error` when `invalid`); resting shadow `--shadow-xs`.
- **open**: chevron (`Select.Icon`, `--color-fg-muted`) rotates 180°; the popup appears with `--shadow-lg`.
- **disabled** (trigger): background `--color-bg-muted`, text/icon `--color-fg-disabled`, no pointer events.
- **highlighted** (item — pointer hover or keyboard): background `--color-bg-subtle`, text stays `--color-fg`.
- **selected** (item): background `--color-bg-brand-soft`, trailing check in `--color-fg-brand` (via `Select.ItemIndicator`).
- **disabled** (item): text/icon `--color-fg-disabled`, not focusable.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand-soft`
- Foreground: `--color-fg`, `--color-fg-muted`, `--color-fg-subtle`, `--color-fg-disabled`, `--color-fg-brand`
- Borders: `--color-border`, `--color-border-strong`, `--color-border-error`
- Focus ring: `--color-ring`, `--color-ring-error`
- Radii: `--radius-sm` (items), `--radius-md` (sm/md trigger), `--radius-lg` (lg trigger), `--radius-xl` (popup)
- Shadows: `--shadow-xs` (trigger), `--shadow-lg` (popup)
- Typography: `--font-sans`, `--font-weight-normal`, `--text-sm`, `--text-md`

## Accessibility

**From the primitive (Base UI Select):** `role="listbox"`/`role="option"` semantics, `aria-expanded`/`aria-controls`/`aria-activedescendant` wiring, roving focus and full keyboard support (Up/Down/Home/End to move, Enter/Space to select, Esc to close, type-ahead to jump), pointer + focus management, `aria-disabled` on disabled items, a hidden native `<input>` for `name`/`required` form submission, collision-aware positioning, and scroll-up/down arrows for long lists.

**We add:** fixed-styled visible focus ring (`--color-ring` / `--color-ring-error`), the selected-state check via `Select.ItemIndicator`, and `aria-invalid` reflected from `invalid`. The visible field **label** is the consumer's responsibility (associate via a `Field`/`<label htmlFor>`); `Select` does not render its own label.

## Fixed by design (what we deliberately do NOT expose)

- **Single-select only** — no `multiple`, no value arrays, no tag/chip rendering.
- **No popup positioning props** — side/align/offset are fixed (opens below, start-aligned, width matched to the trigger). No `Positioner`/`Popup` passthrough.
- **No polymorphic `as`/`render` prop** on any part; structure is the compound API only.
- **No color or radius props** — appearance comes solely from the `size` enum, the `invalid`/`error` props, and theme tokens.
- **No standalone `Value`/`Icon`/`Portal`/`Positioner` parts** — they are folded into `Trigger`/`Content`.
- **`className` is layout/spacing only** — it cannot restyle internals (background, border, text color).
- **No custom check/chevron icons** — the indicator and chevron are fixed.

## Do / Don't

- ✅ Set `size` and `invalid`/`error` once on `Select.Root`; let them flow to the trigger and items.
- ✅ Use `leadingIcon` for short, recognizable leading glyphs (flags, brand marks) — keep labels text-first.
- ✅ Pair with an external label and helper/error text (e.g. a `Field` wrapper) for full form semantics.
- ✅ Use `fullWidth` on `Select.Trigger` to stretch within a form row.
- ❌ Don't reach for multi-select — use a different component; this is single-value by design.
- ❌ Don't pass color/background utilities through `className` to recolor the trigger or items.
- ❌ Don't render a `Select.Item` without a `value`, or duplicate values across items.
- ❌ Don't nest interactive controls (buttons, links) inside a `Select.Item`.
