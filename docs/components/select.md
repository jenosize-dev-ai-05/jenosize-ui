# Select

> Single- or multi-select dropdown (Base UI Select): fixed trigger + listbox popup, rich options — icon, avatar, status dot, supporting text.

- **Status:** draft
- **Primitive:** Base UI Select (`Select.Root`, `Select.Trigger`, `Select.Value`, `Select.Icon`, `Select.Portal`, `Select.Positioner`, `Select.Popup`, `Select.Item`, `Select.ItemText`, `Select.ItemIndicator`, `Select.Group`, `Select.GroupLabel`) — _best-in-slot: full listbox a11y, typeahead, keyboard nav, focus management, hidden native form input, and collision-aware positioning out of the box._ (We do **not** use `Select.ScrollUpArrow`/`Select.ScrollDownArrow` — an overflowing list scrolls with a top/bottom edge fade instead; see [States](#states).)
- **Import:** `import { Select, NativeSelect } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (already a required peer; nothing extra)

## Anatomy

`Select` is **data-first** (see [API policy](../api-policy.md)). The canonical form is the callable `<Select options=… />` — one component that renders the whole trigger + listbox from an `options` array (flat or grouped `{ label, options }`). The compound parts (`Select.Root` / `.Trigger` / `.Content` / `.Item` / `.Group` / `.GroupLabel`) stay exported as an **escape hatch** for structures data can't express (a custom footer via the `footer` prop, per-row nodes) — pass no `options` and `<Select>` is a thin alias of `<Select.Root>`.

`Root` owns the value(s) + `size` + `multiple` + `selectionIndicator` + validity (`invalid`/`error`) + the field chrome (`label`/`hint`/`tooltip` via the shared `FieldFrame` scaffold), plus the rich-option `options` metadata, and shares them with descendants via context. `Trigger` folds Base UI's `Value` + `Icon` into one fixed-styled button and mirrors the selection (a rich single value, an `"N selected"` count, or view-only `tags` pills). `Content` folds `Portal` + `Positioner` + `Popup` into one element; an overflowing option list scrolls inside an inner viewport that fades at its top/bottom edges (no scroll-arrow chevrons), keeping the popup's ring/shadow crisp. `Item` folds `ItemText` + `ItemIndicator`, adds an optional leading piece (`avatar` > `leadingIcon` > `dot`) and inline `supportingText`, and — in `multiple` mode — a leading checkbox marker (movable to the trailing edge per item via `selectionIndicatorAlign`).

A sibling component, **`NativeSelect`**, styles the platform `<select>` element to the same bar geometry for mobile-first plain forms — see [NativeSelect](#nativeselect).

```
Select                           (callable — <Select options=… /> renders the whole tree below)
Select.Root                      (Base UI Select.Root — value(s)/size/multiple/indicator/options/validity context)
 ├─ Select.Trigger               (Base UI Select.Trigger + Select.Value + Select.Icon — mirrors the selection)
 └─ Select.Content               (Base UI Select.Portal → Positioner → Popup; overflow scrolls in an inner viewport with a top/bottom edge fade)
     ├─ Select.Group             (optional — Base UI Select.Group)
     │   └─ Select.GroupLabel    (optional — Base UI Select.GroupLabel)
     └─ Select.Item              (Base UI Select.Item + ItemText + ItemIndicator)
          ├─ ☑ checkbox marker            (checkbox mode — leading by default, `selectionIndicatorAlign="right"` for trailing)
          ├─ avatar / leadingIcon / dot   (optional leading — avatar > leadingIcon > dot)
          ├─ supportingText               (optional — inline after the label)
          └─ ✓ selected check             (trailing — checkmark mode, automatic)
```

## Usage

Data-first — pass `options` (flat or grouped) and `<Select>` renders the trigger + listbox:

```tsx
import { Select } from "jenosizeui";
import { Globe, Flag } from "lucide-react";

export function CountryField() {
  const [country, setCountry] = useState<string | null>(null);

  return (
    <Select
      name="country"
      value={country}
      onValueChange={setCountry}
      size="md"
      placeholder="Select a country"
      invalid={!country}
      error={country ? undefined : "Please select a country"}
      options={[
        {
          label: "Popular",
          options: [
            { value: "us", label: "United States", leadingIcon: <Flag /> },
            { value: "th", label: "Thailand", leadingIcon: <Flag /> },
          ],
        },
        { value: "other", label: "Somewhere else", leadingIcon: <Globe /> },
        { value: "n/a", label: "Not applicable", disabled: true },
      ]}
    />
  );
}
```

Escape hatch — drop to the compound parts when the data model can't express a row (here a custom footer pinned under the mapped options via `footer`; omit `options` entirely to compose `Trigger`/`Content` yourself):

```tsx
<Select
  options={roles}
  placeholder="Select a role"
  footer={
    <>
      <div className="-mx-1 my-1 h-px bg-border" />
      <button type="button" className="…">
        ＋ Create new role
      </button>
    </>
  }
/>
```

## Props

### `Select` (callable)

The data-first entry point. Accepts every [`Select.Root`](#selectroot) prop **plus** the trigger props below; renders `Root` → `Trigger` → `Content` from `options`. Omit `options` and it is a thin alias of `Select.Root` (compose `Trigger`/`Content` as children).

| Prop               | Type                            | Default     | Description                                                                                                   |
| ------------------ | ------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| `options`          | `OptionOrGroup<SelectOption>[]` | —           | The rows to render — flat options or nested `{ label, options }` groups. See [`SelectOption`](#selectoption). |
| `placeholder`      | `string`                        | `"Select…"` | Trigger text (in `--color-fg-subtle`) when nothing is selected.                                               |
| `display`          | `"count" \| "tags"`             | `"count"`   | Multi-select trigger layout: an `"N selected"` count or wrapping pills.                                       |
| `supportingText`   | `ReactNode`                     | —           | Trailing muted text next to the count (count display only).                                                   |
| `fullWidth`        | `boolean`                       | `false`     | Stretch the trigger to `w-full`.                                                                              |
| `footer`           | `ReactNode`                     | —           | Escape-hatch nodes appended inside `Content` after the mapped options (e.g. a sticky footer).                 |
| `triggerClassName` | `string`                        | —           | Layout/spacing only for the trigger, merged via `cn()`.                                                       |

### `Select.Root`

| Prop                    | Type                                                        | Default                               | Description                                                                                                                                                                                                                                                                         |
| ----------------------- | ----------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                 | `string \| null` (single) · `string[]` (multiple)           | —                                     | Controlled selected value(s).                                                                                                                                                                                                                                                       |
| `defaultValue`          | `string \| null` · `string[]`                               | `null` / `[]`                         | Uncontrolled initial value(s).                                                                                                                                                                                                                                                      |
| `onValueChange`         | `(value: string \| null \| string[], event: Event) => void` | —                                     | Fires when the selection changes (`value` is a `string[]` when `multiple`).                                                                                                                                                                                                         |
| `multiple`              | `boolean`                                                   | `false`                               | Enables multi-select: `value`/`defaultValue` become `string[]` and `onValueChange` receives the array.                                                                                                                                                                              |
| `options`               | `OptionOrGroup<SelectOption>[]`                             | —                                     | Rich-option metadata (flat or grouped; see [`SelectOption`](#selectoption)). The callable `<Select options>` renders the rows from it; in compound mode it mirrors a selected option's avatar/dot/supporting text on the trigger **and** enriches matching `Select.Item`s by value. |
| `selectionIndicator`    | `"checkmark" \| "checkbox"`                                 | `multiple ? "checkbox" : "checkmark"` | Per-row selection marker: a trailing check, or a leading checkbox box.                                                                                                                                                                                                              |
| `size`                  | `"sm" \| "md" \| "lg"`                                      | **`"md"`**                            | Density of trigger + items. Shared with descendants via context.                                                                                                                                                                                                                    |
| `label`                 | `string`                                                    | —                                     | Visible label above the trigger (`Field.Label`; the trigger points `aria-labelledby` at it).                                                                                                                                                                                        |
| `hideRequiredIndicator` | `boolean`                                                   | `false`                               | Suppress the visual required `*` while keeping `required` semantics (UUI parity).                                                                                                                                                                                                   |
| `tooltip`               | `string`                                                    | —                                     | Help-circle tooltip after the label (title line).                                                                                                                                                                                                                                   |
| `tooltipDescription`    | `string`                                                    | —                                     | Optional secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                                     |
| `hint`                  | `ReactNode`                                                 | —                                     | Helper text under the trigger (`Field.Description`). Hidden while an `error` shows.                                                                                                                                                                                                 |
| `invalid`               | `boolean`                                                   | `false`                               | Error state: the resting ring turns `--color-border-error`, focus/open widen it in `--color-ring-error`, and `aria-invalid` is set.                                                                                                                                                 |
| `error`                 | `string`                                                    | `undefined`                           | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                                |
| `disabled`              | `boolean`                                                   | `false`                               | Disables the trigger and blocks opening.                                                                                                                                                                                                                                            |
| `required`              | `boolean`                                                   | `false`                               | Marks the hidden native input required for form submission.                                                                                                                                                                                                                         |
| `name`                  | `string`                                                    | —                                     | Name of the hidden native input (form integration).                                                                                                                                                                                                                                 |
| `children`              | `ReactNode`                                                 | —                                     | `Select.Trigger` + `Select.Content`.                                                                                                                                                                                                                                                |

### `SelectOption`

Rich-option metadata passed as `options={…}`. It is the shared `ListboxOption` shape (see [API policy](../api-policy.md)) — identical to Combobox's `ComboboxOption`. In the callable form it renders each row; in compound mode both the trigger mirror and each `Select.Item` read fields from it **by value**, so authors don't repeat avatar/dot/label/supporting in two places (a `Select.Item` prop of the same name still wins). For groups, wrap options as `{ label, options }`.

| Field            | Type                              | Description                                                                     |
| ---------------- | --------------------------------- | ------------------------------------------------------------------------------- |
| `value`          | `string`                          | Unique value identifying the option (matches `Select.Item value`).              |
| `label`          | `ReactNode`                       | Label shown in the trigger mirror + used for type-ahead. Falls back to `value`. |
| `supportingText` | `ReactNode`                       | Secondary muted text after the label.                                           |
| `avatar`         | `{ src?: string; name?: string }` | Leading avatar (wins over `leadingIcon` and `dot`).                             |
| `dot`            | `boolean`                         | Leading success status dot (ignored when `avatar` is set).                      |
| `leadingIcon`    | `ReactNode`                       | Leading icon (used when there's no `avatar`).                                   |
| `trailingIcon`   | `ReactNode`                       | Trailing icon/badge/meta at the row's end (pairs with `leadingIcon`).           |
| `disabled`       | `boolean`                         | Marks the option unselectable.                                                  |

### `Select.Trigger`

| Prop             | Type                | Default     | Description                                                                                                                            |
| ---------------- | ------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `placeholder`    | `string`            | `"Select…"` | Text shown (in `--color-fg-subtle`) when no value is selected.                                                                         |
| `display`        | `"count" \| "tags"` | `"count"`   | Multi-select trigger layout: `count` shows `"N selected"`; `tags` shows view-only pills (reusing our `Tag`). Ignored in single-select. |
| `supportingText` | `ReactNode`         | —           | Trailing muted text next to the count (count display only).                                                                            |
| `fullWidth`      | `boolean`           | `false`     | Stretches the control to `w-full` of its container.                                                                                    |
| `className`      | `string`            | —           | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                 |

### `Select.Content`

| Prop        | Type        | Default | Description                                                                                            |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —       | `Select.Item`, optionally wrapped in `Select.Group`.                                                   |
| `className` | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Select.Item`

| Prop                      | Type                              | Default  | Description                                                                                                                          |
| ------------------------- | --------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `value`                   | `string`                          | —        | The value submitted when this item is chosen. Required.                                                                              |
| `leadingIcon`             | `ReactNode`                       | —        | Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`).                                                       |
| `avatar`                  | `{ src?: string; name?: string }` | —        | Leading avatar; wins over `leadingIcon` and `dot`.                                                                                   |
| `dot`                     | `boolean`                         | `false`  | Leading success status dot (ignored when `avatar` is set). Leading precedence: avatar > leadingIcon > dot.                           |
| `supportingText`          | `ReactNode`                       | —        | Secondary muted text rendered inline after the label.                                                                                |
| `trailingIcon`            | `ReactNode`                       | —        | Trailing icon/badge/meta at the row's end, before the selection marker (pairs with `leadingIcon`).                                   |
| `selectionIndicatorAlign` | `"left" \| "right"`               | `"left"` | Which edge the checkbox marker sits on (checkbox mode only — the checkmark is always trailing, matching Untitled UI's `SelectItem`). |
| `disabled`                | `boolean`                         | `false`  | Makes the item unselectable and dimmed.                                                                                              |
| `children`                | `ReactNode`                       | —        | The visible item label.                                                                                                              |
| `className`               | `string`                          | —        | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                               |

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

### `NativeSelect`

A styled **native** `<select>` (port of Untitled UI's `select-native`) on the same Field scaffold: identical bar geometry, inset `--color-border-strong` ring, `--shadow-xs`, brand focus ring and static `--color-fg-quaternary` chevron — but the popup is the OS picker (best for mobile-first, plain forms). Rows are plain text only (`{ value, label?, disabled? }`); for rich options, multi-select, or a styled popup use `Select`. Also accepts every native `<select>` attribute (`defaultValue`, `onChange`, `autoComplete`, …).

| Prop                             | Type                                                      | Default    | Description                                                             |
| -------------------------------- | --------------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| `options`                        | `{ value: string; label?: string; disabled?: boolean }[]` | —          | The rows to render as native `<option>`s (plain text only).             |
| `size`                           | `"sm" \| "md" \| "lg"`                                    | **`"md"`** | Control density (h-9 / h-10 / h-11).                                    |
| `label`                          | `string`                                                  | —          | Visible label above the control (`Field.Label`, wired via `htmlFor`).   |
| `hideRequiredIndicator`          | `boolean`                                                 | `false`    | Suppress the visual required `*` while keeping `required` semantics.    |
| `tooltip` / `tooltipDescription` | `string`                                                  | —          | Help-circle tooltip after the label (+ optional secondary line).        |
| `hint`                           | `ReactNode`                                               | —          | Helper text under the control. Hidden while an `error` shows.           |
| `invalid`                        | `boolean`                                                 | `false`    | Error ring + error focus ring and `aria-invalid`.                       |
| `error`                          | `string`                                                  | —          | Error message (`Field.Error`); a truthy `error` also implies `invalid`. |
| `fullWidth`                      | `boolean`                                                 | `false`    | Stretch the field column to `w-full`.                                   |
| `className`                      | `string`                                                  | —          | Layout/spacing only, merged via `cn()` onto the field root.             |

## Variants

Fixed axes, declared on `Select.Root` and propagated by context — no per-part overrides — plus the `multiple` selection mode.

- **`size`** — `"sm" | "md" | "lg"` (default **`"md"`**). Drives trigger height/padding/text + item density.
  - `sm`: `h-9`, `pl-3 pr-2.5` (the chevron edge is 2px tighter, UUI select-family only), `--text-sm`, 16px leading icons at 2.25 stroke, 16px chevron, `gap-1.5`, `--radius-md`.
  - `md`: `h-10`, `px-3`, `--text-md`, 20px leading icons, **16px chevron at 2.25 stroke** (UUI keeps the chevron smaller than the leading icon at md), `gap-2`, `--radius-md`.
  - `lg`: `h-11`, `px-3.5`, `--text-md`, 20px leading icons, 20px chevron, `gap-2`, `--radius-md`.
- **`invalid`** — `boolean` (default **`false`**). Affects the trigger only.
  - `false`: resting inset ring `--color-border-strong`; focus/open ring `--color-ring`.
  - `true`: resting inset ring `--color-border-error`; focus/open ring `--color-ring-error` (sets `aria-invalid`).
- **`selectionIndicator`** — `"checkmark" | "checkbox"` (default **`checkbox` when `multiple`, else `checkmark`**). `checkmark` gives the selected row the same `--color-bg-subtle` surface as hover with a trailing `--color-fg-brand` check (the brand affordance is the check itself); `checkbox` puts a leading brand-filled checkbox marker on each row (no row tint) — the Untitled UI `/multi-select` look. Per-item `selectionIndicatorAlign="right"` moves the checkbox to the trailing edge.

### Multiple (checkbox) mode

Set `multiple` to allow more than one selection. `value`/`defaultValue` become `string[]`, `onValueChange` receives the array, and each row shows a leading checkbox marker (`selectionIndicator` defaults to `checkbox`). The trigger mirrors the selection as a compact `"N selected"` count (`display="count"`, the default) or as view-only `tags` pills (`display="tags"`, reusing our `Tag`). Deselect by unchecking rows — the trigger pills are **not** removable (see [Fixed by design](#fixed-by-design-what-we-deliberately-do-not-expose)).

```tsx
<Select
  multiple
  value={team}
  onValueChange={setTeam}
  placeholder="Add members"
  display="tags"
  options={[
    { value: "olivia", label: "Olivia Rhye", avatar: { name: "Olivia Rhye" } },
    { value: "phoenix", label: "Phoenix Baker", avatar: { name: "Phoenix Baker" } },
  ]}
/>
```

### Rich options (`options`)

Each option carries its own display metadata (`avatar` / `leadingIcon` / `dot` / `supportingText`); the callable form renders both the **popup rows** and the **trigger mirror** (a dot-leading or avatar-leading single value, or the `tags` pills) from the same `options`. In compound mode Base UI's `Select.Value` only carries the raw value, so `options` on `Select.Root` is the metadata channel the trigger reads by value — without it, a single-select trigger shows the text label only. Shape: [`SelectOption`](#selectoption).

The trigger and popup surfaces have no visual variants: the trigger is one fixed bar (white surface, inset `--color-border-strong` ring, `--shadow-xs`); the popup is the fixed shared menu surface (`--color-bg`, translucent `--color-border-alt` inset hairline, `--shadow-lg`, `--radius-md`).

## States

- **rest** (trigger): inset 1px ring `--color-border-strong` + `--shadow-xs`. No hover state (UUI selects don't lift on hover).
- **focus / open** (trigger): the ring widens to 2px in `--color-ring` (or `--color-ring-error` when `invalid`) on **any** focus — mouse click included — and stays on the whole time the popup is open (UUI `isFocused || isOpen`). Animated via `transition-shadow` (100ms linear).
- **open**: the popup appears with `--shadow-lg` (150ms ease-out enter / 100ms ease-in exit, 2px slide). The chevron (`Select.Icon`, `--color-fg-quaternary`) is **static** — no rotation.
- **overflow** (popup): the list is capped per size — `14rem` (sm) / `16rem` (md) / `20rem` (lg), UUI `max-h-56/64/80` — and scrolls inside an inner viewport that fades at its top and bottom edges (no `ScrollUpArrow`/`ScrollDownArrow` chevrons). The popup's ring and `--shadow-lg` stay crisp because the scroll + fade mask are clipped to the inner viewport, not the popup surface.
- **disabled** (trigger): faded `opacity-50` + `cursor-not-allowed`; the `--shadow-xs` **stays** (dimmed under the opacity, like Button).
- **highlighted** (item — pointer hover or keyboard): background `--color-bg-subtle`, text stays `--color-fg`.
- **selected** (item, checkmark mode): background `--color-bg-subtle` (same surface as hover), trailing check in `--color-fg-brand` (via `Select.ItemIndicator`).
- **selected** (item, checkbox mode): the checkbox marker fills `--color-bg-brand` with a `--color-border-brand-solid` rim and a `--color-fg-on-brand` tick; the row keeps no tint.
- **disabled** (item): the whole row fades uniformly (`opacity-50`), no pointer events.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle` (highlighted/selected rows), `--color-bg-brand` (checkbox marker fill)
- Foreground: `--color-fg`, `--color-fg-muted` (supporting text, leading icons), `--color-fg-subtle` (placeholder), `--color-fg-quaternary` (chevron), `--color-fg-brand` (selected check), `--color-fg-brand-tertiary` (required `*`), `--color-fg-on-brand` (checkbox tick), `--color-fg-success-secondary` (status dot)
- Borders: `--color-border-strong` (resting trigger ring), `--color-border-error`, `--color-border-alt` (popup hairline), `--color-border-brand-solid` (checkbox rim)
- Focus ring: `--color-ring`, `--color-ring-error`
- Radii: `--radius-sm` (items), `--radius-md` (trigger, all sizes + popup)
- Shadows: `--shadow-xs` (trigger, kept when disabled), `--shadow-lg` (popup)
- Typography: `--font-sans`, `--font-weight-medium` (selected value + item labels), `--text-sm`, `--text-md`

_No new tokens were added — the status dot, multi checkbox marker, and supporting text reuse existing semantic roles. Trigger `tags` pills reuse the shared `Tag` tokens._

## Accessibility

**From the primitive (Base UI Select):** `role="listbox"`/`role="option"` semantics, `aria-expanded`/`aria-controls`/`aria-activedescendant` wiring, roving focus and full keyboard support (Up/Down/Home/End to move, Enter/Space to select, Esc to close, type-ahead to jump), pointer + focus management, `aria-disabled` on disabled items, a hidden native `<input>` for `name`/`required` form submission (an array in `multiple` mode), collision-aware positioning, and a scrollable listbox for long option lists.

**We add:** fixed-styled visible focus ring (`--color-ring` / `--color-ring-error`), the selected-state indicator (trailing check in checkmark mode, a checkbox marker in checkbox mode), the overflow scroll treatment (an inner viewport scrolls the list with a top/bottom edge fade in place of Base UI's scroll-arrow chevrons), and `aria-invalid` reflected from `invalid`. The presentational checkbox/dot/avatar are `aria-hidden`, so the accessible option name comes from the item label. The `label` prop renders a real `Field.Label` and the trigger points `aria-labelledby` at it (the trigger is a `<button>`, not a `Field.Control`, so the association is wired explicitly); `hint`/`error` are associated via `aria-describedby` through the shared `FieldFrame` scaffold. `NativeSelect` keeps full platform semantics — a real `<select>` labeled via `htmlFor`.

## Fixed by design (what we deliberately do NOT expose)

- **No removable pills inside the trigger** — a `Select.Trigger` is a `<button>`, so a nested remove `<button>` would be invalid HTML. The `tags` display is **view-only**; deselect by unchecking rows. For a typeable multi-select with removable pills (Untitled UI `#tags`) or a searchable select (`#search`), use **`Combobox`**.
- **No popup positioning props** — side/align/offset are fixed (opens below, start-aligned, width matched to the trigger). No `Positioner`/`Popup` passthrough.
- **No polymorphic `as`/`render` prop** on any part; structure is the compound API only.
- **No color or radius props** — appearance comes solely from the `size` enum, the `invalid`/`error` props, `selectionIndicator`, and theme tokens.
- **No standalone `Value`/`Icon`/`Portal`/`Positioner` parts** — they are folded into `Trigger`/`Content`.
- **`className` is layout/spacing only** — it cannot restyle internals (background, border, text color).
- **No custom check/chevron/checkbox icons** — the indicator, chevron, and checkbox marker are fixed.

## Do / Don't

- ✅ Set `size` and `invalid`/`error` once on `Select.Root`; let them flow to the trigger and items.
- ✅ Reach for `multiple` when users pick several options; use `display="count"` for compact triggers and `display="tags"` when the chosen set should stay visible.
- ✅ Reach for the callable `<Select options=… />` first; drop to the compound parts (or the `footer` prop) only for rows the data model can't express.
- ✅ Use `leadingIcon`/`avatar`/`dot` for short, recognizable leading marks — keep labels text-first.
- ✅ Use the built-in `label`/`hint`/`error` props (they render through the shared Field scaffold with correct `aria-labelledby`/`aria-describedby`) instead of hand-rolling a label.
- ✅ Reach for `NativeSelect` in plain, mobile-first forms where the OS picker beats a styled popup.
- ✅ Use `fullWidth` on `Select.Trigger` to stretch within a form row.
- ❌ Don't expect removable pills in the trigger — the `tags` display is view-only; for typeable, removable-pill multi-select or search, use **`Combobox`**.
- ❌ Don't pass color/background utilities through `className` to recolor the trigger or items.
- ❌ Don't render a `Select.Item` without a `value`, or duplicate values across items.
- ❌ Don't nest interactive controls (buttons, links) inside a `Select.Item`.
