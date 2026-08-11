# Select

> Single- or multi-select dropdown (Base UI Select): fixed trigger + listbox popup, rich options — icon, avatar, status dot, supporting text.

- **Status:** ready
- **Primitive:** Base UI Select (`Select.Root`, `Select.Trigger`, `Select.Value`, `Select.Icon`, `Select.Portal`, `Select.Positioner`, `Select.Popup`, `Select.List`, `Select.Item`, `Select.ItemText`, `Select.ItemIndicator`, `Select.Group`, `Select.GroupLabel`) — _best-in-slot: full listbox a11y, typeahead, keyboard nav, focus management, hidden native form input, and collision-aware positioning out of the box._ These parts are **internal**: they are module-private plumbing, **not** public API (an overflowing list scrolls with a top/bottom edge fade instead of `Select.ScrollUpArrow`/`ScrollDownArrow`; see [States](#states)).
- **Import:** `import { Select, NativeSelect } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react` (already a required peer; nothing extra)

## Anatomy

`Select` is **data-first and flat-only** (see [API policy](../api-policy.md)). The entire public API is the callable `<Select options=… />` — one component that renders the whole trigger + listbox from an `options` array (flat or grouped `{ label, options }`), plus a small set of bounded props. There are **no exported compound parts** and no trailing `children`: every capability the parts used to unlock now lands on a bounded prop (`actions`, `emptyMessage`, `selectionIndicatorAlign`, the `SelectOption` display metadata).

Internally Base UI's Select parts still do the work — they are private plumbing, not something a consumer composes:

- the **trigger** folds Base UI's `Value` + `Icon` into one fixed-styled button and mirrors the selection (a rich single value, an `"N selected"` count, or view-only `tags` pills);
- the **popup** folds `Portal` + `Positioner` + `Popup` + `List` into one surface; the `List` is the `role="listbox"` element (so the `meta`/`emptyMessage`/`actions` extras sit beside it, never inside it), and an overflowing option list scrolls inside an inner viewport that fades at its top/bottom edges (no scroll-arrow chevrons), keeping the popup's ring/shadow crisp;
- each **row** folds `ItemText` + `ItemIndicator`, adds an optional leading piece (the `leading` node) and inline `supporting`, and — in `multiple` mode — a leading checkbox marker (movable to the trailing edge via the root `selectionIndicatorAlign`).

A sibling component, **`NativeSelect`**, styles the platform `<select>` element to the same bar geometry for mobile-first plain forms — see [NativeSelect](#nativeselect).

```
<Select options=… />         (the entire public API — renders trigger + listbox from data)
 ├─ options: SelectOption[]   flat rows or nested { label, options } groups
 ├─ actions={[…]}         optional pinned footer action row(s) under the options
 ├─ meta                  optional muted footer status line (e.g. "Showing 10 of 240")
 └─ emptyMessage              copy shown when options yields no rows
```

## Usage

Data-first — pass `options` (flat or grouped) and `<Select>` renders the trigger + listbox:

```tsx
import { Select } from "jenosize-ui";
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
            { value: "us", label: "United States", leading: <Flag /> },
            { value: "th", label: "Thailand", leading: <Flag /> },
          ],
        },
        { value: "other", label: "Somewhere else", leading: <Globe /> },
        { value: "n/a", label: "Not applicable", disabled: true },
      ]}
    />
  );
}
```

Bounded ＋Create row — a pinned action under the mapped options (the opinionated replacement for a free-form footer). `actions` fires `onClick` when activated; `emptyMessage` supplies the copy when `options` is empty:

```tsx
<Select options={roles} placeholder="Select a role" emptyMessage="No roles yet" actions={[{ label: "Create new role", onClick: () => openRoleDialog() }]} />
```

## Props

The data-first entry point renders the trigger + listbox from `options`. It also accepts the root value/validity/field props below (inherited — the whole control is configured on this one call).

| Prop                      | Type                                                            | Default                               | Description                                                                                                                                                                                                                                                     |
| ------------------------- | --------------------------------------------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`                 | `OptionList<SelectOption<V>>`                                   | —                                     | The rows to render — flat options or nested `{ label, options }` groups. See [`SelectOption`](#selectoption).                                                                                                                                                   |
| `placeholder`             | `string`                                                        | `"Select…"`                           | Trigger text (in `--color-text-quaternary`) when nothing is selected. Defaults to `SELECT_LABELS.placeholder`, so an app can set it once via the provider; this prop still wins per instance.                                                                   |
| `labels`                  | `SelectLabels`                                                  | —                                     | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                             |
| `display`                 | `"count" \| "tags"`                                             | **`"tags"`**                          | Multi-select trigger layout — the same contract as Combobox: one view-only pill per selected value, or a compact `"N selected"` count. See [States](#states).                                                                                                   |
| `supportingText`          | `ReactNode`                                                     | —                                     | Trailing muted text next to the count (count display only).                                                                                                                                                                                                     |
| `maxRows`                 | `number`                                                        | —                                     | Row cap for `display="tags"` — the same contract as `TagInput` and `Combobox`: unset = pills wrap and the trigger grows · `1` = one row, scrolling sideways · `n>1` = n rows, then vertical scroll.                                                             |
| `fullWidth`               | `boolean`                                                       | `true`                                | Whether the field column takes `w-full` — the same contract as every other Field control (`pnpm field:check`). Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell); the trigger always fills the column. |
| `actions`                 | `{ label: ReactNode; onClick: () => void; icon?: ReactNode }[]` | —                                     | Bounded, brand-styled footer action row(s) pinned under the options (create / see-all / manage / bulk / load-more). Rendered in order; each fires `onClick`.                                                                                                    |
| `meta`                    | `ReactNode`                                                     | —                                     | Muted, non-interactive footer status line above the actions (e.g. `"Showing 10 of 240"` — pairs with a "Load more" action).                                                                                                                                     |
| `emptyMessage`            | `ReactNode`                                                     | —                                     | Copy shown in the popup when `options` yields no rows (an empty array, or groups whose `options` are all empty). Accepts a node, so an empty-state CTA is valid.                                                                                                |
| `value`                   | `NoInfer<V> \| null` (single) · `NoInfer<V>[]` (multiple)       | —                                     | Controlled selected value(s). Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                                                   |
| `defaultValue`            | `NoInfer<V> \| null` · `NoInfer<V>[]`                           | `null` / `[]`                         | Uncontrolled initial value(s). Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                                                  |
| `onValueChange`           | `(value: string \| null \| string[], event: Event) => void`     | —                                     | Fires when the selection changes (`value` is a `string[]` when `multiple`).                                                                                                                                                                                     |
| `multiple`                | `boolean`                                                       | `false`                               | Enables multi-select: `value`/`defaultValue` become `string[]` and each row shows a checkbox marker.                                                                                                                                                            |
| `selectionIndicator`      | `"checkmark" \| "checkbox"`                                     | `multiple ? "checkbox" : "checkmark"` | Per-row selection marker: a trailing check, or a leading checkbox box.                                                                                                                                                                                          |
| `selectionIndicatorAlign` | `"left" \| "right"`                                             | `"left"`                              | Root-level, uniform: which edge the checkbox marker sits on (checkbox mode only; the checkmark is always trailing).                                                                                                                                             |
| `size`                    | `"sm" \| "md" \| "lg"`                                          | **`"md"`**                            | Density of trigger + items (h-9 / h-10 / h-11).                                                                                                                                                                                                                 |
| `label`                   | `string`                                                        | —                                     | Visible label above the trigger (`Field.Label`; the trigger points `aria-labelledby` at it).                                                                                                                                                                    |
| `hint`                    | `ReactNode`                                                     | —                                     | Helper text under the trigger (`Field.Description`). Hidden while an `error` shows.                                                                                                                                                                             |
| `tooltip`                 | `string`                                                        | —                                     | Help-circle tooltip after the label (title line).                                                                                                                                                                                                               |
| `tooltipDescription`      | `string`                                                        | —                                     | Optional secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                 |
| `invalid`                 | `boolean`                                                       | `false`                               | Error state: resting ring turns `--color-border-error_subtle`, focus/open ring `--color-focus-ring-error`, sets `aria-invalid`.                                                                                                                                 |
| `error`                   | `string`                                                        | `undefined`                           | Error message associated via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                                     |
| `required`                | `boolean`                                                       | `false`                               | Marks the hidden native input required for form submission (renders a required `*`).                                                                                                                                                                            |
| `hideRequiredIndicator`   | `boolean`                                                       | `false`                               | Suppress the visual required `*` while keeping `required` semantics (UUI parity).                                                                                                                                                                               |
| `disabled`                | `boolean`                                                       | `false`                               | Disables the trigger and blocks opening.                                                                                                                                                                                                                        |
| `name`                    | `string`                                                        | —                                     | Name of the hidden native input (form integration).                                                                                                                                                                                                             |
| `seamless`                | `boolean`                                                       | `false`                               | Drop the trigger's box + bypass the field chrome so it sits flush inside an `<Input>` add-on slot (no `label`/`hint`/`error` — a dev warning fires; use `aria-label`).                                                                                          |
| `leading`                 | `ReactNode`                                                     | —                                     | Start slot: a **node** renders as an icon, a **string** as a muted text affix.                                                                                                                                                                                  |
| `trailing`                | `ReactNode`                                                     | —                                     | End slot; sits **outside** the chevron, which shifts inward (the ordering rule — `src/components/field/shell.tsx`).                                                                                                                                             |
| `leadingAddon`            | `ReactNode`                                                     | —                                     | Bordered/interactive segment flush to the **start** edge — a unit, a `<NativeSelect seamless>`, or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`.                                                                                          |
| `trailingAddon`           | `ReactNode`                                                     | —                                     | Bordered/interactive segment flush to the **end** edge.                                                                                                                                                                                                         |

### `SelectOption`

Rich-option metadata passed as `options={…}`. It is the shared `ListboxOption` shape (see [API policy](../api-policy.md)) — identical to Combobox's `ComboboxOption`. Each entry renders one row, and its `label`/`leading`/`supporting` are also mirrored on the trigger for the selected value(s). The display slots are **node-typed**: you compose the node (`<Avatar>`, `<Badge>`, an icon, an `<Indicator>` dot) and own its size; the row just places it (`aria-hidden`, `shrink-0`). For groups, wrap options as `{ label, options }`.

| Field        | Type        | Description                                                                                     |
| ------------ | ----------- | ----------------------------------------------------------------------------------------------- |
| `value`      | `string`    | Unique value identifying the option.                                                            |
| `label`      | `ReactNode` | Row label + trigger mirror + type-ahead text. Falls back to `value`.                            |
| `supporting` | `ReactNode` | Secondary muted text (or node) after the label.                                                 |
| `leading`    | `ReactNode` | Leading node at the row's start — an `<Avatar>`, a `<Badge>`, an icon, or an `<Indicator>` dot. |
| `trailing`   | `ReactNode` | Trailing node at the row's end, before the selection marker — a `<Badge>`, a ⌘-hint, a count, … |
| `disabled`   | `boolean`   | Marks the option unselectable.                                                                  |

### `NativeSelect`

A styled **native** `<select>` (port of Untitled UI's `select-native`) on the same Field scaffold: identical bar geometry, inset `--color-border-primary` ring, `--shadow-xs`, brand focus ring and static `--color-fg-quaternary` chevron — but the popup is the OS picker (best for mobile-first, plain forms). Rows are plain text only (`{ value, label?, disabled? }`); for rich options, multi-select, or a styled popup use `Select`. Also accepts every native `<select>` attribute (`defaultValue`, `onChange`, `autoComplete`, …).

| Prop                             | Type                                                      | Default    | Description                                                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`                        | `{ value: string; label?: string; disabled?: boolean }[]` | —          | The rows to render as native `<option>`s (plain text only).                                                                                                                                                             |
| `size`                           | `"sm" \| "md" \| "lg"`                                    | **`"md"`** | Control density (h-9 / h-10 / h-11).                                                                                                                                                                                    |
| `label`                          | `string`                                                  | —          | Visible label above the control (`Field.Label`, wired via `htmlFor`).                                                                                                                                                   |
| `hideRequiredIndicator`          | `boolean`                                                 | `false`    | Suppress the visual required `*` while keeping `required` semantics.                                                                                                                                                    |
| `tooltip` / `tooltipDescription` | `string`                                                  | —          | Help-circle tooltip after the label (+ optional secondary line).                                                                                                                                                        |
| `hint`                           | `ReactNode`                                               | —          | Helper text under the control. Hidden while an `error` shows.                                                                                                                                                           |
| `invalid`                        | `boolean`                                                 | `false`    | Error ring + error focus ring and `aria-invalid`.                                                                                                                                                                       |
| `error`                          | `string`                                                  | —          | Error message (`Field.Error`); a truthy `error` also implies `invalid`.                                                                                                                                                 |
| `fullWidth`                      | `boolean`                                                 | `true`     | Whether the field column (label + trigger + hint) takes `w-full`; the trigger fills the column either way. Only **observable** where the parent would otherwise let the column shrink-to-fit.                           |
| `seamless`                       | `boolean`                                                 | `false`    | Drop the box + field chrome so the picker sits flush inside an `<Input>` add-on slot (use `aria-label`). See `docs/seamless-policy.md`.                                                                                 |
| `className`                      | `string`                                                  | —          | Layout/spacing only, merged via `cn()` onto the field root — the ONE class hook (no `triggerClassName`); the trigger fills the column, so a width utility here sizes it (`w-*` pins, `max-w-*` caps, `min-w-*` floors). |
| `leading`                        | `ReactNode`                                               | —          | Start slot: a **node** renders as an icon, a **string** as a muted text affix.                                                                                                                                          |
| `trailing`                       | `ReactNode`                                               | —          | End slot; sits **outside** the chevron (which stays overlaid on the native control so clicks reach it).                                                                                                                 |
| `leadingAddon`                   | `ReactNode`                                               | —          | Bordered/interactive segment flush to the **start** edge.                                                                                                                                                               |
| `trailingAddon`                  | `ReactNode`                                               | —          | Bordered/interactive segment flush to the **end** edge.                                                                                                                                                                 |

## Variants

Fixed axes, declared once on `<Select>` — no per-part overrides — plus the `multiple` selection mode.

- **`size`** — `"sm" | "md" | "lg"` (default **`"md"`**). Drives trigger height/padding/text + item density.
  - `sm`: `h-9`, `pl-3 pr-2.5` (the chevron edge is 2px tighter, UUI select-family only), `--text-sm`, 16px leading icons at 2.25 stroke, 16px chevron, `gap-1.5`, `rounded-lg` (8px).
  - `md`: `h-10`, `px-3`, `--text-md`, 20px leading icons, **16px chevron at 2.25 stroke** (UUI keeps the chevron smaller than the leading icon at md), `gap-2`, `rounded-lg` (8px).
  - `lg`: `h-11`, `px-3.5`, `--text-md`, 20px leading icons, 20px chevron, `gap-2`, `rounded-lg` (8px).
- **`invalid`** — `boolean` (default **`false`**). Affects the trigger only.
  - `false`: resting inset ring `--color-border-primary`; focus/open ring `--color-focus-ring`.
  - `true`: resting inset ring `--color-border-error_subtle`; focus/open ring `--color-focus-ring-error` (sets `aria-invalid`).
- **`selectionIndicator`** — `"checkmark" | "checkbox"` (default **`checkbox` when `multiple`, else `checkmark`**). `checkmark` gives the selected row the same `--color-bg-secondary` surface as hover with a trailing `--color-text-brand-secondary` check (the brand affordance is the check itself); `checkbox` puts a leading brand-filled checkbox marker on each row (no row tint) — the Untitled UI `/multi-select` look. Root `selectionIndicatorAlign="right"` moves the checkbox to the trailing edge, uniformly.

### Multiple (checkbox) mode

Set `multiple` to allow more than one selection. `value`/`defaultValue` become `string[]`, `onValueChange` receives the array, and each row shows a leading checkbox marker (`selectionIndicator` defaults to `checkbox`).

`display` decides how the trigger mirrors the selection — **one contract, shared verbatim with `Combobox`**:

- **`display="tags"`** (the default) — one view-only pill per selected value, reusing our `Tag`. `maxRows` governs the overflow: unset = pills wrap and the trigger grows (the Untitled UI `TagSelect` layout), `1` = one sideways-scrolling line at a fixed bar height, `n>1` = wrap into n rows then scroll vertically. Same three modes, same spelling, as `TagInput` and `Combobox`.
- **`display="count"`** — a compact `"N selected"` summary (+ optional `supportingText`). The trigger keeps its fixed bar height at any selection size, and `maxRows` does not apply. The right answer when the selection can get large and the exact members matter less than the tally.

Deselect by unchecking rows — the trigger pills are **not** removable (see [Fixed by design](#fixed-by-design-what-we-deliberately-do-not-expose)). This is the **only** difference from `Combobox`'s otherwise identical multi-value API.

```tsx
<Select
  multiple
  value={team}
  onValueChange={setTeam}
  placeholder="Add members"
  display="tags"
  options={[
    { value: "olivia", label: "Olivia Rhye", leading: <Avatar size="xxs" name="Olivia Rhye" /> },
    { value: "phoenix", label: "Phoenix Baker", leading: <Avatar size="xxs" name="Phoenix Baker" /> },
  ]}
/>
```

### Rich options (`options`)

Each option carries its own display metadata in node-typed slots (`leading` / `trailing` / `supporting`); `<Select options>` renders both the **popup rows** and the **trigger mirror** (the same `leading` node beside the selected label, or the `tags` pills) from the same `options`. Shape: [`SelectOption`](#selectoption).

The trigger and popup surfaces have no visual variants: the trigger is one fixed bar (white surface, inset `--color-border-primary` ring, `--shadow-xs`); the popup is the fixed shared menu surface (`--color-bg-primary`, translucent `--color-border-secondary_alt` inset hairline, `--shadow-lg`, `rounded-lg` (8px)).

## States

- **rest** (trigger): inset 1px ring `--color-border-primary` + `--shadow-xs`. No hover state (UUI selects don't lift on hover).
- **focus / open** (trigger): the ring widens to 2px in `--color-focus-ring` (or `--color-focus-ring-error` when `invalid`) on **any** focus — mouse click included — and stays on the whole time the popup is open (UUI `isFocused || isOpen`). Animated via `transition-shadow` (100ms linear).
- **open**: the popup appears with `--shadow-lg` (150ms ease-out enter / 100ms ease-in exit, 2px slide). The chevron (`--color-fg-quaternary`) is **static** — no rotation.
- **overflow** (trigger, `display="tags"`): governed by `maxRows` through the shared `useTagRow` (`src/components/field/tag-row.tsx`) — the same three modes as `TagInput` and `Combobox`. Unset, the row `flex-wrap`s and the trigger grows (so a tags trigger takes `SHELL_SIZE`'s `min-h-*`, not `BAR_SIZE`'s fixed `h-*`); `maxRows={1}` keeps ONE line that scrolls sideways at a fixed bar height; `maxRows={n>1}` wraps into n measured rows then scrolls vertically, top-packed. In every mode the pills stay `shrink-0` at their natural width (no shrink, no wrap, no ellipsis) and the row is `overflow-x-auto`, so an over-long pill is reached by scrolling instead of crossing the ring. Both scroll modes use a `useScrollFade` edge fade with **`scrollbar-none`** — unlike `TagInput`'s `scrollbar-thin`, because this row lives inside a `<button>` and clicking a scrollbar thumb would open the popup (wheel/trackpad scrolling still works). The mask rides the inner row, never the ring-bearing trigger. For a compact summary of a large selection, `display="count"`.
- **overflow** (popup): the list is capped per size — `14rem` (sm) / `16rem` (md) / `20rem` (lg), UUI `max-h-56/64/80` — and scrolls inside an inner viewport that fades at its top and bottom edges (no scroll-arrow chevrons). The popup's ring and `--shadow-lg` stay crisp because the scroll + fade mask are clipped to the inner viewport, not the popup surface. The `meta` + `actions` footer sits **outside** that viewport, so it stays pinned while the rows scroll under it.
- **empty** (popup): when `options` yields no rows (an empty array, or groups whose `options` are all empty) the popup shows the `emptyMessage` copy centered in `--color-text-tertiary`, beside the (now empty) listbox.
- **disabled** (trigger): faded `opacity-50` + `cursor-not-allowed`; the `--shadow-xs` **stays** (dimmed under the opacity, like Button).
- **highlighted** (row — pointer hover or keyboard): background `--color-bg-secondary`, text stays `--color-text-primary`.
- **selected** (row, checkmark mode): background `--color-bg-secondary` (same surface as hover), trailing check in `--color-text-brand-secondary`.
- **selected** (row, checkbox mode): the checkbox marker fills `--color-bg-brand-solid` with a `--color-border-brand-solid` rim and a `--color-fg-white` tick; the row keeps no tint.
- **disabled** (row): the whole row fades uniformly (`opacity-50`), no pointer events.

## Tokens used

- Surfaces: `--color-bg-primary`, `--color-bg-secondary` (highlighted/selected rows), `--color-bg-brand-solid` (checkbox marker fill)
- Foreground: `--color-text-primary`, `--color-text-tertiary` (supporting text, leading icons, `meta` line, empty copy), `--color-text-quaternary` (placeholder), `--color-fg-quaternary` (chevron), `--color-text-brand-secondary` (selected check, action-row label), `--color-text-brand-tertiary` (required `*`), `--color-fg-white` (checkbox tick)
- Borders: `--color-border-primary` (resting trigger ring), `--color-border-error_subtle`, `--color-border-secondary_alt` (popup hairline), `--color-border-brand-solid` (checkbox rim)
- Focus ring: `--color-focus-ring`, `--color-focus-ring-error`
- Radii: `rounded-md` (6px) (items), `rounded-lg` (8px) (trigger, all sizes + popup)
- Shadows: `--shadow-xs` (trigger, kept when disabled), `--shadow-lg` (popup)
- Typography: `--font-sans`, `--font-weight-medium` (selected value + item labels), `--text-sm`, `--text-md`

_No new tokens were added — the multi checkbox marker, supporting text, and the pinned footer reuse existing semantic roles. Trigger `tags` pills reuse the shared `Tag` tokens, and a `leading` node (`<Avatar>` / `<Indicator>`) brings its own._

## Accessibility

**From the primitive (Base UI Select):** `role="listbox"`/`role="option"` semantics, `aria-expanded`/`aria-controls`/`aria-activedescendant` wiring, roving focus and full keyboard support (Up/Down/Home/End to move, Enter/Space to select, Esc to close, type-ahead to jump), pointer + focus management, `aria-disabled` on disabled items, a hidden native `<input>` for `name`/`required` form submission (an array in `multiple` mode), collision-aware positioning, and a scrollable listbox for long option lists.

**We add:** fixed-styled visible focus ring (`--color-focus-ring` / `--color-focus-ring-error`), the selected-state indicator (trailing check in checkmark mode, a checkbox marker in checkbox mode), the overflow scroll treatment (an inner viewport scrolls the list with a top/bottom edge fade in place of Base UI's scroll-arrow chevrons), and `aria-invalid` reflected from `invalid`. The presentational checkbox marker and any `leading`/`trailing` node are `aria-hidden`, so the accessible option name comes from the item label. The `meta` line, the `emptyMessage` copy and the `actions` rows render **outside** the `role="listbox"` element (they are siblings of it inside the popup) — an action row is a real `<button>`, which is not a legal listbox child; the popup is non-modal, so one `Tab` out of the rows lands on the first action. The `label` prop renders a real `Field.Label` and the trigger points `aria-labelledby` at it (the trigger is a `<button>`, not a `Field.Control`, so the association is wired explicitly); `hint`/`error` are associated via `aria-describedby` through the shared `FieldFrame` scaffold. `NativeSelect` keeps full platform semantics — a real `<select>` labeled via `htmlFor`.

## Fixed by design (what we deliberately do NOT expose)

- **No public compound parts** — `Select` is flat-only (AGENTS §11 / [API policy](../api-policy.md)). The Base UI parts are internal; every capability lands on a bounded prop (`actions`, `emptyMessage`, `selectionIndicatorAlign`, the `SelectOption` metadata). There is no `Select.Root`/`.Trigger`/`.Item`, no trailing `children`, and no free-form `footer`.
- **No removable pills inside the trigger** — the trigger is a `<button>`, so a nested remove `<button>` would be invalid HTML. The `tags` display is **view-only**; deselect by unchecking rows. For a typeable multi-select with removable pills (Untitled UI `#tags`) or a searchable select (`#search`), use **`Combobox`**. This HTML constraint is the **only** thing that differs between Select's and Combobox's multi-value API — `display`, `supportingText` and `maxRows` are otherwise identical on both, by design.
- **No popup positioning props** — side/align/offset are fixed (opens below, start-aligned, width matched to the trigger).
- **No polymorphic `as`/`render` prop**; appearance comes solely from the `size` enum, `invalid`/`error`, `selectionIndicator`, and theme tokens.
- **No arbitrary appended nodes** — the only pinned row is the bounded `actions`; there is no way to interleave arbitrary JSX between rows.
- **No second class hook for the trigger** — `className` (the field column) is the only one, like every other Field control; there is no `triggerClassName`. Nothing is lost by that: the trigger has no width of its own and fills the column, so every width utility on `className` reaches it — `w-*` pins, `max-w-*` caps, `min-w-*` floors. (Until 2026-08 the trigger hugged its value instead — the one outlier in the Field family — which silently turned a `min-w-*` into a no-op: the table toolbar's facet filter sat at ~103px inside the 160px slot it had reserved.)
- **`className` is layout/spacing only** — it cannot restyle internals (background, border, text color).
- **No custom check/chevron/checkbox icons** — the indicator, chevron, and checkbox marker are fixed.

## Do / Don't

- ✅ Reach for `<Select options=… />` — it is the entire API; configure value, validity, and the field chrome on the same call.
- ✅ Set `size` and `invalid`/`error` once; they flow to the trigger and rows.
- ✅ Reach for `multiple` when users pick several options; use `display="count"` for compact triggers and `display="tags"` when the chosen set should stay visible.
- ✅ Use `actions` for a pinned "＋Create" row and `emptyMessage` for empty-listbox copy instead of hand-building a footer.
- ✅ Use `SelectOption`'s `leading` node (an `<Avatar>`, an icon, an `<Indicator>` dot) for short, recognizable leading marks — keep labels text-first.
- ✅ Use the built-in `label`/`hint`/`error` props (they render through the shared Field scaffold with correct `aria-labelledby`/`aria-describedby`) instead of hand-rolling a label.
- ✅ Reach for `NativeSelect` in plain, mobile-first forms where the OS picker beats a styled popup.
- ✅ Size it from `className` (e.g. `w-40` in a filter bar, `max-w-56` to cap) — the column stretches by default, so `className` is what bounds it; `fullWidth={false}` is the rare opt-out for a toolbar chip that should hug. With `fullWidth={false}` the trigger sizes to its **widest option**, not the selected one — so picking a different value never reflows the control (it used to swing 103↔116px). That sizing layer is hug-mode only.
- ❌ Don't expect removable pills in the trigger — the `tags` display is view-only; for typeable, removable-pill multi-select or search, use **`Combobox`**.
- ❌ Don't pass color/background utilities through `className` to recolor the trigger or rows.
- ❌ Don't duplicate `value`s across options, or reach for a compound part — there are none.
