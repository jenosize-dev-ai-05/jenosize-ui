# Combobox

> Searchable select / autocomplete: a fixed-styled field that filters a listbox popup as you type, with async loading and empty states.

- **Status:** draft
- **Primitive:** Base UI Combobox / Autocomplete (`Combobox.Root`, `Combobox.Input`, `Combobox.Trigger`, `Combobox.Icon`, `Combobox.Clear`, `Combobox.Value`, `Combobox.Chips`, `Combobox.Chip`, `Combobox.ChipRemove`, `Combobox.Portal`, `Combobox.Positioner`, `Combobox.Popup`, `Combobox.List`, `Combobox.Empty`, `Combobox.Status`, `Combobox.Item`, `Combobox.ItemText`, `Combobox.ItemIndicator`, `Combobox.Group`, `Combobox.GroupLabel`) — _best-in-slot: type-ahead filtering, virtualization-ready list, full listbox a11y, keyboard nav, type-while-open focus management, hidden native form input, and collision-aware positioning out of the box._
- **Import:** `import { Combobox } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (already a required peer; nothing extra)

## Anatomy

`Combobox` is a compound component. `Root` owns the selected `value`, the search `inputValue`, and the `size`/`invalid`/`multiple`/`clearable` flags, sharing them with descendants via context. `Input` is the fixed-styled field shell that folds Base UI's `Input` (the search field) and, in `multiple` mode, the selected `Chips`; the trailing controls `Clear` and `Trigger` (chevron) sit inside it. `Content` folds `Portal` + `Positioner` + `Popup` + `List` into one styled surface. `Item` folds `ItemText` + `ItemIndicator` and adds the optional leading `leadingIcon`. `Empty` and `Loading` are the no-results and async-pending rows.

```
Combobox.Root                    (Base UI Combobox.Root — value/inputValue/size/invalid/multiple context)
 ├─ Combobox.Input               (field shell: Base UI Combobox.Input + trailing controls)
 │   ├─ Combobox.Chip            (multiple mode only — one per selected value, auto-rendered)
 │   │   └─ ✕  ChipRemove        (trailing remove button — automatic)
 │   ├─ Combobox.Clear           (optional — clear button; shown when clearable + has value)
 │   └─ Combobox.Trigger         (chevron toggle — Base UI Combobox.Trigger + Combobox.Icon)
 └─ Combobox.Content             (Base UI Combobox.Portal → Positioner → Popup → List)
     ├─ Combobox.Empty           (no-results row — auto-shown when the filtered list is empty)
     ├─ Combobox.Loading         (async pending row — rendered by you while fetching)
     ├─ Combobox.Group           (optional — Base UI Combobox.Group)
     │   └─ Combobox.GroupLabel  (optional — Base UI Combobox.GroupLabel)
     └─ Combobox.Item            (Base UI Combobox.Item + ItemText + ItemIndicator)
          ├─ leadingIcon  (optional, leading)
          └─ ✓     (selected check, trailing — automatic)
```

## Usage

A single-select user picker with **async** filtering: `onInputChange` feeds the request, `Loading` shows while pending, `Empty` covers no-results, and the items are rendered from data.

```tsx
import { Combobox } from "jenosizeui";
import { UserIcon } from "lucide-react";

type User = { id: string; name: string };

export function UserPicker() {
  const [userId, setUserId] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [pending, setPending] = useState(false);

  async function handleInputChange(query: string) {
    if (!query) return setUsers([]);
    setPending(true);
    try {
      setUsers(await searchUsers(query)); // your API; already-filtered results
    } finally {
      setPending(false);
    }
  }

  return (
    <Combobox.Root
      name="assignee"
      items={users}
      filter={null}
      value={userId}
      onValueChange={setUserId}
      onInputChange={handleInputChange}
      size="md"
      invalid={!userId}
      clearable
    >
      <Combobox.Input placeholder="Search people…">
        <Combobox.Clear />
        <Combobox.Trigger />
      </Combobox.Input>

      <Combobox.Content>
        {pending && <Combobox.Loading>Searching…</Combobox.Loading>}
        <Combobox.Empty>No people found.</Combobox.Empty>
        {users.map((u) => (
          <Combobox.Item key={u.id} value={u.id} leadingIcon={<UserIcon />}>
            {u.name}
          </Combobox.Item>
        ))}
      </Combobox.Content>
    </Combobox.Root>
  );
}
```

For a **static** list, drop `onInputChange` and the pending state — Base UI filters the items client-side (case-insensitive "contains") as you type:

```tsx
<Combobox.Root value={country} onValueChange={setCountry} clearable>
  <Combobox.Input placeholder="Select a country…">
    <Combobox.Clear />
    <Combobox.Trigger />
  </Combobox.Input>
  <Combobox.Content>
    <Combobox.Empty>No countries found.</Combobox.Empty>
    <Combobox.Group>
      <Combobox.GroupLabel>Popular</Combobox.GroupLabel>
      <Combobox.Item value="us">United States</Combobox.Item>
      <Combobox.Item value="th">Thailand</Combobox.Item>
    </Combobox.Group>
    <Combobox.Item value="other">Somewhere else</Combobox.Item>
  </Combobox.Content>
</Combobox.Root>
```

## Props

### `Combobox.Root`

| Prop                | Type                                                        | Default                      | Description                                                                                                                             |
| ------------------- | ----------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `value`             | `string \| null` (single) · `string[]` (multiple)           | —                            | Controlled selected value(s).                                                                                                           |
| `defaultValue`      | `string \| null` · `string[]`                               | `null` / `[]`                | Uncontrolled initial value.                                                                                                             |
| `onValueChange`     | `(value: string \| null \| string[], event: Event) => void` | —                            | Fires when selection changes.                                                                                                           |
| `inputValue`        | `string`                                                    | —                            | Controlled text in the search field.                                                                                                    |
| `defaultInputValue` | `string`                                                    | `""`                         | Uncontrolled initial search text.                                                                                                       |
| `onInputChange`     | `(query: string, event: Event) => void`                     | —                            | Fires as the user types. Use it to drive an async fetch; supply already-filtered `items` and disable built-in filtering (see `filter`). |
| `items`             | `readonly T[] \| Record<string, readonly T[]>`              | —                            | Item data for filtering/virtualization. Optional when rendering `Item`s as children.                                                    |
| `filter`            | `((item, query) => boolean) \| null`                        | _contains, case-insensitive_ | Client-side matcher. Pass `null` for async/server filtering (you feed pre-filtered `items`).                                            |
| `multiple`          | `boolean`                                                   | `false`                      | Switch to multi-select chip mode (`value` becomes `string[]`). See [Variants](#variants).                                               |
| `open`              | `boolean`                                                   | —                            | Controlled open state of the popup.                                                                                                     |
| `defaultOpen`       | `boolean`                                                   | `false`                      | Uncontrolled initial open state.                                                                                                        |
| `onOpenChange`      | `(open: boolean, event: Event) => void`                     | —                            | Fires when the popup opens/closes.                                                                                                      |
| `size`              | `"sm" \| "md" \| "lg"`                                      | **`"md"`**                   | Density of the field + items. Shared via context.                                                                                       |
| `fullWidth`         | `boolean`                                                   | `false`                      | Stretches the control to `w-full` of its container.                                                                                     |
| `invalid`           | `boolean`                                                   | `false`                      | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                     |
| `error`             | `string`                                                    | `undefined`                  | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.    |
| `clearable`         | `boolean`                                                   | `false`                      | Enables the `Clear` button when there is a value. Shared via context.                                                                   |
| `disabled`          | `boolean`                                                   | `false`                      | Disables the field and blocks opening.                                                                                                  |
| `readOnly`          | `boolean`                                                   | `false`                      | Allows focus + selection display but blocks typing/opening.                                                                             |
| `required`          | `boolean`                                                   | `false`                      | Marks the hidden native input required for form submission.                                                                             |
| `name`              | `string`                                                    | —                            | Name of the hidden native input (form integration).                                                                                     |
| `children`          | `ReactNode`                                                 | —                            | `Combobox.Input` + `Combobox.Content`.                                                                                                  |

### `Combobox.Input`

The styled field shell. Renders the search `<input>` and hosts the trailing controls; in `multiple` mode it also renders the selected `Chip`s before the caret.

| Prop          | Type        | Default     | Description                                                                                            |
| ------------- | ----------- | ----------- | ------------------------------------------------------------------------------------------------------ |
| `placeholder` | `string`    | `"Search…"` | Text shown (in `--color-fg-subtle`) when the field is empty.                                           |
| `children`    | `ReactNode` | —           | Trailing controls — `Combobox.Clear` and/or `Combobox.Trigger`.                                        |
| `className`   | `string`    | —           | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Combobox.Trigger`

| Prop        | Type     | Default | Description                                                                                            |
| ----------- | -------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `className` | `string` | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

> Renders the fixed chevron (`Combobox.Icon`, `--color-fg-muted`) that toggles the popup. No custom icon.

### `Combobox.Clear`

| Prop        | Type     | Default | Description                                                                                            |
| ----------- | -------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `className` | `string` | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

> Renders the fixed clear ("✕") button. Only visible when `clearable` is set on `Root` **and** there is a value. No custom icon.

### `Combobox.Content`

| Prop        | Type        | Default | Description                                                                                            |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —       | `Item`s (optionally in `Group`s), plus `Empty` / `Loading`.                                            |
| `className` | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Combobox.Item`

| Prop          | Type        | Default | Description                                                                                            |
| ------------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `value`       | `string`    | —       | The value submitted when this item is chosen. Required.                                                |
| `leadingIcon` | `ReactNode` | —       | Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`).                         |
| `disabled`    | `boolean`   | `false` | Makes the item unselectable and dimmed.                                                                |
| `children`    | `ReactNode` | —       | The visible item label.                                                                                |
| `className`   | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Combobox.Group` / `Combobox.GroupLabel`

| Prop        | Type        | Default | Description                                                                                            |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —       | Items (`Group`) / label text (`GroupLabel`).                                                           |
| `className` | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Combobox.Empty`

| Prop        | Type        | Default | Description                                                                                            |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode` | —       | No-results copy. Auto-shown only when the filtered list is empty (and not loading).                    |
| `className` | `string`    | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

### `Combobox.Loading`

| Prop        | Type        | Default      | Description                                                                                                                  |
| ----------- | ----------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `children`  | `ReactNode` | `"Loading…"` | Async-pending copy. You render it conditionally while a fetch is in flight; it is announced via the primitive's live region. |
| `className` | `string`    | —            | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                       |

## Variants

Two fixed axes, both declared on `Combobox.Root` and propagated by context — no per-part overrides. Plus the `multiple` selection mode.

- **`size`** — `"sm" | "md" | "lg"` (default **`"md"`**). Drives field height/padding/text + item density. No `xl`.
  - `sm`: `h-9`, `px-3`, `--text-sm`, 16px icons, `gap-1.5`, `--radius-md`.
  - `md`: `h-10`, `px-3.5`, `--text-sm`, 20px icons, `gap-2`, `--radius-md`.
  - `lg`: `h-11`, `px-4`, `--text-md`, 24px icons, `gap-2`, `--radius-lg`.
- **`invalid`** — `boolean` (default **`false`**). Affects the field only; a truthy `error` message also implies `invalid`.
  - `false`: border `--color-border`, focus ring `--color-ring`.
  - `true`: border `--color-border-error`, focus ring `--color-ring-error`; sets `aria-invalid`.

### Multiple (chips) mode

Set `multiple` on `Root` to turn the field into a tag/chip input. `value` becomes `string[]`, `onValueChange` receives the array, and selected items render as removable `Chip`s inside `Combobox.Input` (before the caret). Selecting an `Item` adds a chip and keeps the popup open; Backspace on an empty caret removes the last chip; each chip carries a fixed remove ("✕") button. Chips use a fixed soft look (`--color-bg-subtle` fill, `--color-fg` label, `--radius-sm`). This is a **feature**, not styling flex.

```tsx
<Combobox.Root multiple value={tags} onValueChange={setTags} clearable>
  <Combobox.Input placeholder="Add tags…">
    <Combobox.Clear />
    <Combobox.Trigger />
  </Combobox.Input>
  <Combobox.Content>
    <Combobox.Empty>No tags found.</Combobox.Empty>
    <Combobox.Item value="design">Design</Combobox.Item>
    <Combobox.Item value="eng">Engineering</Combobox.Item>
  </Combobox.Content>
</Combobox.Root>
```

The field surface itself has no visual variants: one fixed look (white surface, `--color-border` hairline, `--shadow-xs`, `--radius-md`); the popup is the fixed shared menu surface (`--color-bg`, `--color-border` hairline, `--shadow-lg`, `--radius-xl`).

## States

- **hover** (field): border lifts to `--color-border-strong`. (`invalid` keeps `--color-border-error`.)
- **focus-within** (field): 2px ring in `--color-ring` (or `--color-ring-error` when `invalid`); resting shadow `--shadow-xs`.
- **open**: chevron (`Combobox.Trigger`, `--color-fg-muted`) rotates 180°; the popup appears with `--shadow-lg`.
- **typing / filtering**: list narrows to matches as the user types; first match is auto-highlighted for Enter-to-select.
- **clear visible** (`Clear`): rendered only when `clearable` + value present; on activate it empties the value/input and refocuses the field.
- **disabled** (field): background `--color-bg-muted`, text/icon `--color-fg-disabled`, no pointer events.
- **read-only** (field): selection shown, caret blocked, no popup; border stays `--color-border`.
- **highlighted** (item — pointer hover or keyboard): background `--color-bg-subtle`, text stays `--color-fg`.
- **selected** (item): background `--color-bg-brand-soft`, trailing check in `--color-fg-brand` (via `Combobox.ItemIndicator`).
- **disabled** (item): text/icon `--color-fg-disabled`, not focusable, skipped by keyboard nav.
- **empty** (`Empty`): centered muted row (`--color-fg-muted`) shown only when the filtered list is empty and not loading.
- **loading** (`Loading`): muted row (`--color-fg-muted`) with a spinner glyph, announced via the live region.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand-soft`
- Foreground: `--color-fg`, `--color-fg-muted`, `--color-fg-subtle`, `--color-fg-disabled`, `--color-fg-brand`
- Borders: `--color-border`, `--color-border-strong`, `--color-border-error`
- Focus ring: `--color-ring`, `--color-ring-error`
- Radii: `--radius-sm` (chips), `--radius-md` (field — `sm`/`md`), `--radius-lg` (field — `lg`), `--radius-xl` (popup)
- Shadows: `--shadow-xs` (field), `--shadow-lg` (popup)
- Typography: `--font-sans`, `--font-weight-normal`, `--font-weight-medium` (item labels), `--font-weight-semibold` (group labels), `--text-sm`, `--text-xs` (group label)

## Accessibility

**From the primitive (Base UI Combobox):** `role="combobox"` on the input with `aria-autocomplete="list"`, `aria-expanded`/`aria-controls`/`aria-activedescendant` wiring to the `role="listbox"` popup and `role="option"` items; type-ahead filtering with live highlight, full keyboard support (Up/Down/Home/End to move, Enter to select the highlighted item, Esc to close/clear, Backspace to remove the last chip in `multiple` mode), pointer + focus management that keeps the caret in the field while navigating the list, `aria-disabled` on disabled items, a polite live region (`Combobox.Status`) for result counts and loading announcements, a hidden native `<input>` for `name`/`required` form submission, and collision-aware positioning.

**We add:** the fixed-styled visible focus ring (`--color-ring` / `--color-ring-error`), the selected-state check via `Combobox.ItemIndicator`, styled `Empty`/`Loading` rows wired into the live region, accessible labels on the `Trigger` (e.g. `aria-label="Show options"`), `Clear`, and chip-remove buttons, and `aria-invalid` reflected from `invalid` (or a truthy `error`). The visible field **label** is the consumer's responsibility (associate via a `Field`/`<label htmlFor>`); `Combobox` does not render its own label.

## Fixed by design (what we deliberately do NOT expose)

- **No style props** — appearance comes solely from the `size` enum + `invalid` flag and theme tokens; no color/radius/shadow knobs.
- **No `xl` size** — `sm` | `md` | `lg` only.
- **No custom surface** — the field and popup looks are fixed (field: `--color-border` hairline + `--shadow-xs` + `--radius-md`; popup: `--color-bg` + `--color-border` hairline + `--shadow-lg` + `--radius-xl`).
- **No positioning offsets** — side/align/offset are fixed (opens below, start-aligned, width matched to the field). No `Positioner`/`Popup` passthrough.
- **Multi-select only via the documented `multiple` mode** — no ad-hoc value arrays, no custom chip rendering; chips are the fixed soft look.
- **No standalone `Value`/`Icon`/`Portal`/`Positioner`/`List` parts** — they are folded into `Input`/`Content`.
- **No custom check / chevron / clear / remove icons** — the indicator, chevron, clear, and chip-remove glyphs are fixed.
- **No polymorphic `as`/`render` prop** on any part; structure is the compound API only.
- **`className` is layout/spacing only** — it cannot restyle internals (background, border, text color).
- **One filter behavior** — case-insensitive "contains" by default; the only documented override is `filter={null}` for async/server filtering.

## Do / Don't

- ✅ Reach for `Combobox` when the option set is long enough that **filter-as-you-type** beats scrolling — this is the home for search that `Select` and `DropdownMenu` deliberately delegate here.
- ✅ Set `size` and `invalid` once on `Combobox.Root`; let them flow to the field and items.
- ✅ For async data, set `filter={null}`, fetch in `onInputChange`, and render `Combobox.Loading` while pending + `Combobox.Empty` for no-results.
- ✅ Always include a `Combobox.Empty` so a filtered-to-nothing list is never silent.
- ✅ Pair with an external label and helper/error text (e.g. a `Field` wrapper) for full form semantics.
- ✅ Use `clearable` on pickers where "reset to nothing" is a common action.
- ❌ Don't use `Combobox` for a short, fixed list with no need to type — use **`Select`** (plain pick).
- ❌ Don't use `Combobox` for commands/actions — use **`DropdownMenu`** (actions, checkboxes, submenus).
- ❌ Don't pass color/background utilities through `className` to recolor the field, chips, or items.
- ❌ Don't hand-roll multi-select with your own chips — set `multiple` and let the documented mode handle it.
- ❌ Don't render a `Combobox.Item` without a `value`, or duplicate values across items.
- ❌ Don't nest interactive controls (buttons, links) inside a `Combobox.Item`.
