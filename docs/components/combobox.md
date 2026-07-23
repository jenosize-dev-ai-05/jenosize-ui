# Combobox

> Searchable select / autocomplete: a fixed-styled field that filters a listbox popup as you type, with async loading and empty states.

- **Status:** ready
- **Primitive:** Base UI Combobox / Autocomplete (`Combobox.Root`, `Combobox.Input`, `Combobox.Trigger`, `Combobox.Icon`, `Combobox.Clear`, `Combobox.Value`, `Combobox.Chips`, `Combobox.Chip`, `Combobox.ChipRemove`, `Combobox.Portal`, `Combobox.Positioner`, `Combobox.Popup`, `Combobox.List`, `Combobox.Empty`, `Combobox.Status`, `Combobox.Item`, `Combobox.ItemText`, `Combobox.ItemIndicator`, `Combobox.Group`, `Combobox.GroupLabel`) — _best-in-slot: type-ahead filtering, virtualization-ready list, full listbox a11y, keyboard nav, type-while-open focus management, hidden native form input, and collision-aware positioning out of the box._
- **Import:** `import { Combobox } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (already a required peer; nothing extra)

## Anatomy

`Combobox` is **data-first** (see [API policy](../api-policy.md)) and **as powerful as `Select`, plus type-ahead**. The canonical form is the callable `<Combobox options=… />` — one component that renders **and filters** the field + popup from an `options` array (flat or grouped). Everything Select can do (rich `options` metadata, `checkmark`/`checkbox` indicators, groups, sizes, chips) is here too, wired onto a text input. The compound parts stay exported as an **escape hatch** (custom rows, a `footer`); the flat form's built-in `contains` filter can be swapped (custom predicate) or disabled (`filter={null}`) for async / server search.

The compound `Root` owns the selected `value`, the search `inputValue`, and the `size`/`invalid`/`multiple`/`clearable`/`selectionIndicator` flags, sharing them with descendants via context; the `options` (`ComboboxOption[]`) metadata channel enriches the rows + chips by value and powers the ghost-text autocomplete. `Input` is the fixed-styled field shell: a fixed leading search glyph (`searchIcon`, on by default), Base UI's `Input` (the search field), the ghost-text inline-autocomplete overlay (single-select + `options`), an optional trailing `⌘K` `shortcut` chip and, in `multiple` mode, the selected `Chips` (content read from `options`, or overridden by `renderChip`); the trailing controls `Clear` and `Trigger` (chevron) sit inside it. `Content` folds `Portal` + `Positioner` + `Popup` + `List` into one styled surface. `Item` folds `ItemText` + the selection marker (a trailing brand check in `checkmark` mode, a leading brand checkbox in `checkbox` mode) and adds an optional leading piece (`avatar` > `leadingIcon` > `dot`) plus inline `supportingText` — each of which falls back to the value's `options` entry. `Empty` and `Loading` are the no-results and async-pending rows.

```
Combobox                         (callable — <Combobox options=… /> renders + filters the whole tree below)
Combobox.Root                    (Base UI Combobox.Root — value/inputValue/size/invalid/multiple context)
 ├─ Combobox.Input               (field shell: search glyph + Base UI Combobox.Input + trailing controls)
 │   ├─ 🔍 search icon           (fixed leading glyph — searchIcon, on by default)
 │   ├─ Combobox.Chip            (multiple mode only — one per selected value; content via renderChip)
 │   │   └─ ✕  ChipRemove        (trailing remove button — automatic)
 │   ├─ Combobox.Clear           (optional — clear button; shown when clearable + has value)
 │   └─ Combobox.Trigger         (chevron toggle — Base UI Combobox.Trigger + Combobox.Icon)
 └─ Combobox.Content             (Base UI Combobox.Portal → Positioner → Popup → List)
     ├─ Combobox.Empty           (no-results row — auto-shown when the filtered list is empty)
     ├─ Combobox.Loading         (async pending row — rendered by you while fetching)
     ├─ Combobox.Group           (optional — Base UI Combobox.Group)
     │   └─ Combobox.GroupLabel  (optional — Base UI Combobox.GroupLabel)
     └─ Combobox.Item            (Base UI Combobox.Item + ItemText + ItemIndicator)
          ├─ avatar / leadingIcon / dot   (optional leading — avatarSrc > leadingIcon > dot)
          ├─ supportingText               (optional — inline after the label)
          └─ ✓ selected check             (trailing — automatic)
```

## Usage

**Static list — data-first.** Pass `options` and `<Combobox>` renders + filters (built-in case-insensitive "contains") as you type:

```tsx
import { Combobox } from "jenosizeui";

<Combobox
  label="Country"
  value={country}
  onValueChange={setCountry}
  placeholder="Search a country…"
  clearable
  options={[
    {
      label: "Popular",
      options: [
        { value: "us", label: "United States" },
        { value: "th", label: "Thailand" },
      ],
    },
    { value: "other", label: "Somewhere else" },
  ]}
/>;
```

**Async / server search.** Pass `filter={null}` (opts out of the built-in filter), drive `onInputChange`, feed already-filtered `options`, and toggle `loading`:

```tsx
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
    <Combobox
      name="assignee"
      value={userId}
      onValueChange={setUserId}
      filter={null}
      onInputChange={handleInputChange}
      loading={pending}
      emptyMessage="No people found."
      placeholder="Search people…"
      clearable
      options={users.map((u) => ({ value: u.id, label: u.name, leadingIcon: <UserIcon /> }))}
    />
  );
}
```

**Escape hatch.** For a custom row structure the data can't express, compose the compound parts yourself (this is what `<Combobox options>` renders internally):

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

### `Combobox` (callable)

The data-first entry point. Accepts every [`Combobox.Root`](#comboboxroot) prop **plus** the props below; renders `Root` → `Input` (with `Clear` + `Trigger`) → `Content` from `options`, and owns the query + built-in filtering + empty/loading rows.

| Prop             | Type                                   | Default               | Description                                                                                                                                                                                       |
| ---------------- | -------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`        | `OptionOrGroup<ComboboxOption>[]`      | —                     | The rows to render — flat options or nested `{ label, options }` groups. `ComboboxOption` is the shared `ListboxOption` shape (identical to Select's [`SelectOption`](./select.md#selectoption)). |
| `filter`         | `((option, query) => boolean) \| null` | contains-on-`label`   | Row filter predicate. Default = case-insensitive substring on the label. `null` = disable (parent pre-filters `options`).                                                                         |
| `loading`        | `boolean`                              | `false`               | Show the loading row instead of results (async pending).                                                                                                                                          |
| `loadingMessage` | `ReactNode`                            | `"Loading…"`          | Copy for the loading row.                                                                                                                                                                         |
| `emptyMessage`   | `ReactNode`                            | `"No results found."` | Copy for the no-results row.                                                                                                                                                                      |
| `placeholder`    | `string`                               | `"Search…"`           | Field placeholder.                                                                                                                                                                                |
| `searchIcon`     | `boolean`                              | `true`                | Fixed leading search glyph.                                                                                                                                                                       |
| `shortcut`       | `boolean \| ReactNode`                 | `false`               | Trailing keyboard-shortcut chip (`⌘K` for `true`, or a custom node).                                                                                                                              |
| `scrollFade`     | `boolean`                              | `false`               | Fade a long query's overflowing edge instead of a hard clip (single-select only). Forwards to [`Combobox.Input`](#comboboxinput).                                                                 |
| `renderChip`     | `(value) => ComboboxChip`              | —                     | `multiple` mode: override a selected value's pill display (else read from `options`). Forwards to [`Combobox.Input`](#comboboxinput).                                                             |
| `footer`         | `ReactNode`                            | —                     | Escape-hatch nodes appended inside the popup after the mapped options (e.g. a "+ Create…" action row).                                                                                            |

### `Combobox.Root`

| Prop                      | Type                                                        | Default                               | Description                                                                                                                                                                                                                                                                                            |
| ------------------------- | ----------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `value`                   | `string \| null` (single) · `string[]` (multiple)           | —                                     | Controlled selected value(s).                                                                                                                                                                                                                                                                          |
| `defaultValue`            | `string \| null` · `string[]`                               | `null` / `[]`                         | Uncontrolled initial value.                                                                                                                                                                                                                                                                            |
| `onValueChange`           | `(value: string \| null \| string[], event: Event) => void` | —                                     | Fires when selection changes.                                                                                                                                                                                                                                                                          |
| `inputValue`              | `string`                                                    | —                                     | Controlled text in the search field.                                                                                                                                                                                                                                                                   |
| `defaultInputValue`       | `string`                                                    | `""`                                  | Uncontrolled initial search text.                                                                                                                                                                                                                                                                      |
| `onInputChange`           | `(query: string, event: Event) => void`                     | —                                     | Fires as the user types. Use it to drive an async fetch; supply already-filtered `options` and disable built-in filtering (see `filter`).                                                                                                                                                              |
| `options`                 | `OptionOrGroup<ComboboxOption>[]`                           | —                                     | Rich-option metadata (flat or grouped; the same shape `Select` uses): enriches the dropdown rows + the multi-select chips by value, and powers the ghost-text autocomplete. In compound mode it's metadata only — rows are still the `Combobox.Item` children (**NOT the Base UI filter collection**). |
| `selectionIndicator`      | `"checkmark" \| "checkbox"`                                 | `multiple ? "checkbox" : "checkmark"` | Per-row selection marker — a trailing brand check or a leading brand checkbox.                                                                                                                                                                                                                         |
| `selectionIndicatorAlign` | `"left" \| "right"`                                         | `"left"`                              | Which side of the row the `checkbox` marker sits on (Untitled UI `selectionIndicatorAlign`). Ignored by `checkmark` (always trailing, as in UUI).                                                                                                                                                      |
| `label`                   | `string`                                                    | —                                     | Visible label above the field (`Field.Label`, associated with the input via `aria-labelledby`).                                                                                                                                                                                                        |
| `hint`                    | `ReactNode`                                                 | —                                     | Helper text under the field (`Field.Description`). Hidden while an `error` shows.                                                                                                                                                                                                                      |
| `filter`                  | `((item, query) => boolean) \| null`                        | `null` (in practice)                  | Base UI's client-side matcher. In practice you filter your own list and render the matching `Item` children with `filter={null}` (Empty/Loading live in the list, which rules out the closed-template built-in filter).                                                                                |
| `multiple`                | `boolean`                                                   | `false`                               | Switch to multi-select chip mode (`value` becomes `string[]`). See [Variants](#variants).                                                                                                                                                                                                              |
| `tooltip`                 | `string`                                                    | —                                     | Help-circle tooltip title shown after the label.                                                                                                                                                                                                                                                       |
| `tooltipDescription`      | `string`                                                    | —                                     | Optional secondary line under `tooltip`.                                                                                                                                                                                                                                                               |
| `open`                    | `boolean`                                                   | —                                     | Controlled open state of the popup.                                                                                                                                                                                                                                                                    |
| `defaultOpen`             | `boolean`                                                   | `false`                               | Uncontrolled initial open state.                                                                                                                                                                                                                                                                       |
| `onOpenChange`            | `(open: boolean, event: Event) => void`                     | —                                     | Fires when the popup opens/closes.                                                                                                                                                                                                                                                                     |
| `size`                    | `"sm" \| "md" \| "lg"`                                      | **`"md"`**                            | Density of the field + items. Shared via context.                                                                                                                                                                                                                                                      |
| `fullWidth`               | `boolean`                                                   | `false`                               | Stretches the control to `w-full` of its container.                                                                                                                                                                                                                                                    |
| `invalid`                 | `boolean`                                                   | `false`                               | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                                                                                                                                                                                    |
| `error`                   | `string`                                                    | `undefined`                           | Optional error message, associated to the control via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                                                   |
| `clearable`               | `boolean`                                                   | `false`                               | Enables the `Clear` button when there is a value. Shared via context.                                                                                                                                                                                                                                  |
| `disabled`                | `boolean`                                                   | `false`                               | Disables the field and blocks opening.                                                                                                                                                                                                                                                                 |
| `readOnly`                | `boolean`                                                   | `false`                               | Allows focus + selection display but blocks typing/opening.                                                                                                                                                                                                                                            |
| `required`                | `boolean`                                                   | `false`                               | Marks the hidden native input required for form submission.                                                                                                                                                                                                                                            |
| `name`                    | `string`                                                    | —                                     | Name of the hidden native input (form integration).                                                                                                                                                                                                                                                    |
| `children`                | `ReactNode`                                                 | —                                     | `Combobox.Input` + `Combobox.Content`.                                                                                                                                                                                                                                                                 |

### `Combobox.Input`

The styled field shell. Renders the fixed leading search glyph, the search `<input>`, and hosts the trailing controls; in `multiple` mode it also renders the selected `Chip`s before the caret.

| Prop          | Type                                                                              | Default     | Description                                                                                                                                                                                                                                                                                                                                   |
| ------------- | --------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `placeholder` | `string`                                                                          | `"Search…"` | Text shown (in `--color-fg-subtle`) when the field is empty.                                                                                                                                                                                                                                                                                  |
| `searchIcon`  | `boolean`                                                                         | `true`      | Fixed leading magnifier glyph (Untitled UI `#search`), tinted `--color-fg-quaternary`. Set `false` to drop it.                                                                                                                                                                                                                                |
| `shortcut`    | `boolean \| ReactNode`                                                            | `false`     | Trailing keyboard-shortcut chip (Untitled UI ComboBox). `true` renders `⌘K`; pass a node for a custom glyph. Hidden below the `md` breakpoint.                                                                                                                                                                                                |
| `scrollFade`  | `boolean`                                                                         | `false`     | Fade the overflowing edge of the value/query as a scroll hint instead of a hard clip (the border stays on the shell). Single-select only (plain **or** ghost — both keep an opaque, natively-scrolling input); `multiple` wraps chips instead of scrolling. Uses the shared `useControlScrollFade` / `useScrollFade` (`src/lib/scroll-fade`). |
| `renderChip`  | `(value: string) => { label: ReactNode; avatarSrc?: string; avatarAlt?: string }` | —           | `multiple` mode: override a selected value's pill display. By default the chip label + avatar are read from `options` by value (falling back to the raw value). Chips keep the fixed `Tag` style.                                                                                                                                             |
| `children`    | `ReactNode`                                                                       | —           | Trailing controls — `Combobox.Clear` and/or `Combobox.Trigger`.                                                                                                                                                                                                                                                                               |
| `className`   | `string`                                                                          | —           | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                                                                                                                                                                                        |

### `Combobox.Trigger`

| Prop        | Type     | Default | Description                                                                                            |
| ----------- | -------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `className` | `string` | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |

> Renders the fixed chevron (`Combobox.Icon`) that toggles the popup. Rests at `--color-fg-quaternary`, steps to `--color-fg-quaternary-hover` on hover/focus (UUI trailing field icons); rotates 180° while open. No custom icon.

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

| Prop             | Type                              | Default | Description                                                                                                |
| ---------------- | --------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `value`          | `string`                          | —       | The value submitted when this item is chosen. Required.                                                    |
| `leadingIcon`    | `ReactNode`                       | —       | Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`).                             |
| `avatar`         | `{ src?: string; name?: string }` | —       | Leading avatar; wins over `leadingIcon` and `dot`.                                                         |
| `dot`            | `boolean`                         | `false` | Leading success status dot (ignored when `avatar` is set). Leading precedence: avatar > leadingIcon > dot. |
| `supportingText` | `ReactNode`                       | —       | Secondary muted text rendered inline after the label.                                                      |
| `trailingIcon`   | `ReactNode`                       | —       | Trailing icon/badge/meta at the row's end, before the selection marker (pairs with `leadingIcon`).         |
| `disabled`       | `boolean`                         | `false` | Makes the item unselectable and dimmed.                                                                    |
| `children`       | `ReactNode`                       | —       | The visible item label.                                                                                    |
| `className`      | `string`                          | —       | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.     |

> Every leading/supporting/trailing field falls back to the value's `options` entry, so with `options` set you can write bare `<Combobox.Item value="…">Label</Combobox.Item>` and let the metadata channel supply the avatar/dot/supporting/trailing — an explicit prop always wins.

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

Fixed axes, all declared on `Combobox.Root` and propagated by context — no per-part overrides. Plus the `multiple` selection mode.

- **`size`** — `"sm" | "md" | "lg"` (default **`"md"`**). Drives field height/padding/text + item density and the popup height cap. No `xl`.
  - `sm`: `min-h-9`, `pl-3 pr-2.5` (asymmetric — the UUI listbox family is 2px tighter on the chevron edge), `--text-sm`, 16px icons at stroke 2.25, `gap-1.5`, popup cap `14rem`.
  - `md`: `min-h-10`, `px-3`, `--text-md`, 20px icons, `gap-2`, popup cap `16rem`.
  - `lg`: `min-h-11`, `px-3.5`, `--text-md`, 20px icons (UUI does not grow the icon for `lg`), `gap-2`, popup cap `20rem`.
  - Every size uses the uniform 8px corner (`--radius-md`); the popup cap is `min(var(--available-height), cap)` so the real viewport still wins.
- **`invalid`** — `boolean` (default **`false`**). Affects the field only; a truthy `error` message also implies `invalid`.
  - `false`: resting inset ring `--color-border-strong`, focus ring `--color-ring`.
  - `true`: resting inset ring `--color-border-error`, focus ring `--color-ring-error`; sets `aria-invalid`.
- **`selectionIndicator`** — `"checkmark" | "checkbox"` (default **`checkmark`** for single, **`checkbox`** for `multiple`). `checkmark` = trailing brand check + a gray selected-row tint; `checkbox` = leading brand checkbox, no row tint.
- **`selectionIndicatorAlign`** — `"left" | "right"` (default **`left`**). Moves the `checkbox` marker to the row's trailing edge; the `checkmark` is always trailing (as in UUI).

### Ghost-text autocomplete

Pass `options` on a single-select combobox and the input completes inline as you type (Untitled UI ComboBox). The real input stays **opaque** — it is the source of truth, so it always shows the live value (including a preselected value, rendered as its **label** via the automatic `itemToStringLabel`) and scrolls its own overflow natively. An overlay adds ONLY the muted autocomplete remainder (`--color-fg-muted`), pushed into place by an invisible copy of the typed query. The typed/selected value renders at `font-medium` (UUI `text-primary font-medium`) while the placeholder stays normal weight. Accepting the highlighted item fills the value. Multi-select uses a plain input (no ghost-text — its reference is UUI TagSelect).

### Multiple (chips) mode

Set `multiple` on `Root` to turn the field into a tag/chip input — this is the home for Untitled UI `#tags` (removable pills-in-field). `value` becomes `string[]`, `onValueChange` receives the array, and selected values render as removable pills inside `Combobox.Input` (before the caret). Selecting an `Item` adds a pill and keeps the popup open; Backspace on an empty caret removes the last pill; each pill carries a fixed remove ("✕") button. Pills reuse our fixed `Tag` style (capped at `md`); their **content** is data-driven: by default each pill reads its `label` + avatar from the value's `options` entry (falling back to the raw value), and `renderChip` overrides that per value — map each value to a `label` (+ optional `avatarSrc`/`avatarAlt`). This is a **feature**, not styling flex.

```tsx
<Combobox.Root multiple value={tags} onValueChange={setTags} clearable>
  <Combobox.Input placeholder="Add tags…" renderChip={(value) => ({ label: TAGS[value] })}>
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

The field surface itself has no visual variants: one fixed look (white surface, `--color-border-strong` inset ring, `--shadow-xs`, `--radius-md`); the popup is the fixed shared menu surface shared 1:1 with `Select` (`--color-bg`, a translucent `--color-border-alt` inset hairline, `--shadow-lg`, `--radius-md`).

## States

- **resting** (field): inset ring `--color-border-strong` (no hover step — text-entry controls react only on focus). (`invalid` rests at `--color-border-error`.)
- **focus-within** (field): the inset ring widens to 2px and recolors to `--color-ring` (or `--color-ring-error` when `invalid`), animated via `transition-shadow`; resting shadow `--shadow-xs`.
- **search glyph** (`Input`): fixed leading magnifier in `--color-fg-quaternary` when `searchIcon` (the default); purely decorative.
- **ghost-text** (`Input`, single + `options`): the opaque input shows the typed/selected value at `font-medium` (`--color-fg`); the overlay adds only the suggested remainder in `--color-fg-muted`; caret stays `--color-fg`.
- **shortcut chip** (`Input`): trailing `⌘K` chip (`--color-fg-subtle`, `--color-border` ring, `--radius-xs` 4px corner) when `shortcut` is set; hidden below `md`.
- **trailing icons** (`Trigger` / `Clear`): rest at `--color-fg-quaternary`, step to `--color-fg-quaternary-hover` on hover/focus-visible; no disabled color swap (the shell's `opacity-50` fades them).
- **open**: chevron (`Combobox.Trigger`) rotates 180°; the popup appears with `--shadow-lg`, capped at `min(var(--available-height), 14|16|20rem)` per size.
- **typing / filtering**: list narrows to matches as the user types; first match is auto-highlighted for Enter-to-select.
- **clear visible** (`Clear`): rendered only when `clearable` + value present; on activate it empties the value/input and refocuses the field.
- **disabled** (field): faded `opacity-50` on the whole group — uniform, color preserved (LOCKED); no pointer events.
- **read-only** (field): selection shown, caret blocked, no popup; ring stays `--color-border-strong`.
- **highlighted** (item — pointer hover or keyboard): background `--color-bg-subtle`, text stays `--color-fg`.
- **leading piece** (item): optional `avatar` > `leadingIcon` (`--color-fg-muted`) > `dot` (success dot, `--color-fg-success-secondary`); `supportingText` trails the label in `--color-fg-muted`.
- **selected** (item, `checkmark`): background `--color-bg-subtle` (same gray as highlighted — the brand affordance is the check itself), trailing check in `--color-fg-brand` (via `Combobox.ItemIndicator`).
- **selected** (item, `checkbox`): leading checkbox fills `--color-bg-brand` with a `--color-border-brand-solid` rim and a white glyph; the row is **not** tinted.
- **disabled** (item): faded `opacity-50`, not focusable, skipped by keyboard nav.
- **empty** (`Empty`): centered muted row (`--color-fg-muted`) shown only when the filtered list is empty and not loading.
- **loading** (`Loading`): muted row (`--color-fg-muted`) with a spinner glyph, announced via the live region.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand` (checkbox marker)
- Foreground: `--color-fg`, `--color-fg-muted`, `--color-fg-subtle`, `--color-fg-brand`, `--color-fg-on-brand` (checkbox glyph), `--color-fg-quaternary` / `--color-fg-quaternary-hover` (search glyph + trailing trigger/clear icons), `--color-fg-success-secondary` (item status dot)
- Borders: `--color-border` (shortcut chip), `--color-border-strong`, `--color-border-alt` (popup hairline), `--color-border-error`, `--color-border-brand-solid` (checkbox rim)
- Focus ring: `--color-ring`, `--color-ring-error`
- Chips (multiple mode): reuse the shared `Tag` tokens — pill fill/label + the 16px chip avatar; no Combobox-specific chip token.
- Radii: `--radius-xs` (shortcut chip — UUI's 4px `rounded`), `--radius-sm` (chips + item rows), `--radius-md` (field + popup — uniform 8px at every size)
- Shadows: `--shadow-xs` (field), `--shadow-lg` (popup)
- Typography: `--font-sans`, `--font-weight-normal` (placeholder + supporting text), `--font-weight-medium` (typed/selected value, item labels, group labels, shortcut chip), `--text-sm`, `--text-md`, `--text-xs` (shortcut chip)

_One new token — `--color-border-alt` (Untitled UI `border-secondary_alt`: black/10% light, gray-800 dark), the translucent popup hairline shared with `Select`. The search glyph, checkbox marker, and status dot reuse existing semantic roles._

## Accessibility

**From the primitive (Base UI Combobox):** `role="combobox"` on the input with `aria-autocomplete="list"`, `aria-expanded`/`aria-controls`/`aria-activedescendant` wiring to the `role="listbox"` popup and `role="option"` items; type-ahead filtering with live highlight, full keyboard support (Up/Down/Home/End to move, Enter to select the highlighted item, Esc to close/clear, Backspace to remove the last chip in `multiple` mode), pointer + focus management that keeps the caret in the field while navigating the list, `aria-disabled` on disabled items, a polite live region (`Combobox.Status`) for result counts and loading announcements, a hidden native `<input>` for `name`/`required` form submission, and collision-aware positioning.

**We add:** the fixed-styled visible focus ring (`--color-ring` / `--color-ring-error`), the selected-state check via `Combobox.ItemIndicator`, styled `Empty`/`Loading` rows wired into the live region, accessible labels on the `Trigger` (e.g. `aria-label="Show options"`), `Clear`, and chip-remove buttons, and `aria-invalid` reflected from `invalid` (or a truthy `error`). The search glyph and item avatar/dot are `aria-hidden` (decorative), so the accessible option name comes from the item label. The visible field **label** is the consumer's responsibility (associate via a `Field`/`<label htmlFor>`); when a label id is provided the input points `aria-labelledby` at it.

## Fixed by design (what we deliberately do NOT expose)

- **No style props** — appearance comes solely from the `size` enum + `invalid` flag and theme tokens; no color/radius/shadow knobs.
- **No `xl` size** — `sm` | `md` | `lg` only.
- **No custom surface** — the field and popup looks are fixed (field: inset `--color-border-strong` ring + `--shadow-xs` + `--radius-md`; popup: `--color-bg` + translucent `--color-border-alt` inset hairline + `--shadow-lg` + `--radius-md`).
- **No positioning offsets** — side/align/offset are fixed (opens below, start-aligned, width matched to the field). No `Positioner`/`Popup` passthrough.
- **Multi-select only via the documented `multiple` mode** — no ad-hoc value arrays. Chip **style** is fixed (the shared `Tag` pill); only chip **content** is configurable, via `Combobox.Input`'s `renderChip` (label + optional avatar).
- **No standalone `Value`/`Icon`/`Portal`/`Positioner`/`List` parts** — they are folded into `Input`/`Content`.
- **No custom check / chevron / clear / remove / search icons** — the indicator, chevron, clear, chip-remove, and search glyphs are fixed; `searchIcon` only toggles the magnifier on/off.
- **No polymorphic `as`/`render` prop** on any part; structure is the compound API only.
- **`className` is layout/spacing only** — it cannot restyle internals (background, border, text color).
- **One filter behavior** — case-insensitive "contains" by default; the only documented override is `filter={null}` for async/server filtering.

## Do / Don't

- ✅ Reach for `Combobox` when the option set is long enough that **filter-as-you-type** beats scrolling — this is the home for Untitled UI `#search` (searchable select) and `#tags` (removable pills-in-field) that `Select` and `DropdownMenu` deliberately delegate here.
- ✅ Set `size` and `invalid` once on `Combobox.Root`; let them flow to the field and items.
- ✅ For async data, set `filter={null}`, fetch in `onInputChange`, and render `Combobox.Loading` while pending + `Combobox.Empty` for no-results.
- ✅ Always include a `Combobox.Empty` so a filtered-to-nothing list is never silent.
- ✅ Use `renderChip` to give `multiple`-mode pills a friendly label (and optional avatar) instead of the raw value.
- ✅ Pair with an external label and helper/error text (e.g. a `Field` wrapper) for full form semantics.
- ✅ Use `clearable` on pickers where "reset to nothing" is a common action.
- ❌ Don't use `Combobox` for a short, fixed list with no need to type — use **`Select`** (plain pick).
- ❌ Don't use `Combobox` for commands/actions — use **`DropdownMenu`** (actions, checkboxes, submenus).
- ❌ Don't pass color/background utilities through `className` to recolor the field, chips, or items.
- ❌ Don't hand-roll multi-select with your own chips — set `multiple` and shape the pill text/avatar with `renderChip`, not your own markup.
- ❌ Don't render a `Combobox.Item` without a `value`, or duplicate values across items.
- ❌ Don't nest interactive controls (buttons, links) inside a `Combobox.Item`.
