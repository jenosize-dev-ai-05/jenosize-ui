# Combobox

> Searchable select / autocomplete: a fixed-styled field that filters a listbox popup as you type, with async loading and empty states.

- **Status:** ready
- **Primitive:** Base UI Combobox / Autocomplete (internal) — _best-in-slot: type-ahead filtering, virtualization-ready list, full listbox a11y, keyboard nav, type-while-open focus management, hidden native form input, and collision-aware positioning out of the box._
- **Import:** `import { Combobox } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react` (already a required peer; nothing extra)

## Anatomy

`Combobox` is **data-first and flat-only** (see [API policy](../api-policy.md)) — its entire public
API is a single callable component driven by an `options` prop plus bounded props. There are **no
public sub-part components**: `<Combobox options=… />` renders **and filters** the field + popup from
an `options` array (flat or grouped), and every capability lands on a bounded prop (option metadata, a
fixed enum, or the named `actions` slot) — never a render prop or `children`.

Internally it composes Base UI's Combobox primitive (input group, chips, portalled positioner/popup,
listbox, items, groups, empty/status rows). **Those parts are INTERNAL implementation detail — they
are not exported and cannot be composed by hand.** Everything `Select` can do (rich `options`
metadata, `checkmark`/`checkbox` indicators, groups, sizes, chips) is here too, wired onto a text
input, plus type-ahead filtering and ghost-text autocomplete.

The `options` (`ComboboxOption[]`) metadata channel enriches the rows + chips by value and powers the
ghost-text autocomplete; each row's leading piece (`avatar` > `leading` > `dot`), inline
`supportingText`, and `trailing` come from the option entry. The field shell carries a
caller's optional `leading` node (Combobox owns no glyph on that edge — a magnifier is
`leading={<SearchIcon />}`), the search input, the ghost-text inline-autocomplete
overlay (single-select), an optional trailing `<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>` chip and, in `multiple` mode, the
selected chips (content read from `options`, or overridden by `renderChip`); the trailing clear and
chevron sit inside it.

## Usage

**Static list — data-first.** Pass `options` and `<Combobox>` renders + filters (built-in
case-insensitive "contains") as you type:

```tsx
import { Combobox } from "jenosize-ui";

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

**Async / server search.** Pass `filter={null}` (opts out of the built-in filter), drive
`onInputChange`, feed already-filtered `options`, and toggle `loading`:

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
      options={users.map((u) => ({ value: u.id, label: u.name, leading: <UserIcon /> }))}
    />
  );
}
```

**A pinned "＋Create" row.** For an append action (e.g. "create a new tag") pass the bounded
`actions` slot — a fixed action row rendered under the results, **not** a free-form append region:

```tsx
<Combobox label="Tag" options={tags} emptyMessage="No tags yet." actions={[{ label: "Create new tag", onClick: () => openCreateTagDialog() }]} />
```

## Props

The data-first, flat-only entry point. `<Combobox>` owns the query + built-in filtering + the
empty/loading rows, and renders the field and popup from `options`. Rich-option metadata uses the
shared `ComboboxOption` shape (identical to Select's [`SelectOption`](./select.md#selectoption)):
`{ value, label?, disabled?, supporting?, leading?, trailing? }`. Groups
use the nested `{ label, options }` shape.

| Prop                      | Type                                             | Default                               | Description                                                                                                                                                                                                                                                                                         |
| ------------------------- | ------------------------------------------------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`                 | `OptionList<ComboboxOption<V>>`                  | —                                     | The rows to render — flat options or nested `{ label, options }` groups. `ComboboxOption` is the shared `ListboxOption` shape (identical to Select's `SelectOption`).                                                                                                                               |
| `filter`                  | `((option, query) => boolean) \| null`           | contains-on-`label`                   | Row filter predicate. Default = case-insensitive substring on the label. `null` = disable built-in filtering (parent pre-filters `options` and drives it via `onInputChange`).                                                                                                                      |
| `loading`                 | `boolean`                                        | `false`                               | Show the loading row instead of results (async pending).                                                                                                                                                                                                                                            |
| `loadingMessage`          | `ReactNode`                                      | `"Loading…"`                          | Copy for the loading row.                                                                                                                                                                                                                                                                           |
| `emptyMessage`            | `ReactNode`                                      | `"No results found."`                 | Copy for the no-results row (auto-shown when the filtered list is empty and not loading).                                                                                                                                                                                                           |
| `placeholder`             | `string`                                         | `"Search…"`                           | Field placeholder shown (`--color-text-quaternary`) when empty.                                                                                                                                                                                                                                     |
| `leading`                 | `ReactNode`                                      | —                                     | Start slot: a **node** renders as an icon, a **string** as a muted text affix. Empty by default — Combobox owns no leading glyph, so a magnifier is `leading={<SearchIcon />}`.                                                                                                                     |
| `trailing`                | `ReactNode`                                      | —                                     | End slot; sits **outside** the chevron/clear, which shift inward.                                                                                                                                                                                                                                   |
| `leadingAddon`            | `ReactNode`                                      | —                                     | Bordered/interactive segment flush to the **start** edge — a unit, a `<NativeSelect seamless>`, or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`.                                                                                                                              |
| `trailingAddon`           | `ReactNode`                                      | —                                     | Bordered/interactive segment flush to the **end** edge.                                                                                                                                                                                                                                             |
| `scrollFade`              | `boolean`                                        | `false`                               | Fade a long query's overflowing edge instead of a hard clip (single-select only).                                                                                                                                                                                                                   |
| `renderChip`              | `(value) => ComboboxChip`                        | —                                     | `multiple` mode: override a selected value's pill display (else read from `options`) — map to `{ label, avatarSrc?, avatarAlt? }`.                                                                                                                                                                  |
| `display`                 | `"count" \| "tags"`                              | **`"tags"`**                          | Multi-select field layout — the same contract as Select: one removable chip per selected value, or a compact `"N selected"` count. See [Multiple](#multiple-chips-mode).                                                                                                                            |
| `supportingText`          | `ReactNode`                                      | —                                     | Trailing muted text next to the count (count display only).                                                                                                                                                                                                                                         |
| `maxRows`                 | `number`                                         | —                                     | Row cap for `display="tags"` — the same contract as `TagInput` and `Select`: unset = chips wrap and the field grows · `1` = one row, scrolling sideways · `n>1` = n rows, then vertical scroll.                                                                                                     |
| `actions`                 | `{ label; onClick; icon? }[]`                    | —                                     | Bounded footer action row(s) pinned under the results (create / see-all / manage / bulk / load-more). Rendered in order; each fires `onClick`.                                                                                                                                                      |
| `meta`                    | `ReactNode`                                      | —                                     | Muted, non-interactive footer status line above the actions (e.g. `"Showing 10 of 240"`).                                                                                                                                                                                                           |
| `creatable`               | `boolean`                                        | `false`                               | Let the user coin a value that isn't in `options`: a `Create “query”` row is appended after the matches, and `autoHighlight` turns on so `Enter` picks the first match — or coins the query when nothing matches. See [Creatable](#creatable-suggest-then-coin).                                    |
| `onCreate`                | `(value) => void`                                | —                                     | Fires with the freshly coined value the moment a `creatable` row is chosen, **before** `onValueChange`. Persist it and push it into `options`.                                                                                                                                                      |
| `createLabel`             | `(query) => ReactNode`                           | `Create “{query}”`                    | Copy for the `creatable` row.                                                                                                                                                                                                                                                                       |
| `validateCreate`          | `(query) => boolean`                             | always creatable                      | Gate the `creatable` row — return `false` and no row is offered for that query (so `Enter` cannot coin it either).                                                                                                                                                                                  |
| `label`                   | `string`                                         | —                                     | Visible label above the field (`Field.Label`, associated via `aria-labelledby`).                                                                                                                                                                                                                    |
| `size`                    | `"sm" \| "md" \| "lg"`                           | **`"md"`**                            | Density of the field + items and the popup height cap.                                                                                                                                                                                                                                              |
| `multiple`                | `boolean`                                        | `false`                               | Multi-select chip mode (`value` becomes `string[]`). See [Multiple](#multiple-chips-mode).                                                                                                                                                                                                          |
| `selectionIndicator`      | `"checkmark" \| "checkbox"`                      | `multiple ? "checkbox" : "checkmark"` | Per-row selection marker — a trailing brand check or a leading brand checkbox.                                                                                                                                                                                                                      |
| `selectionIndicatorAlign` | `"left" \| "right"`                              | `"left"`                              | Root-level, uniform: which side of the row the `checkbox` marker sits on (Untitled UI `selectionIndicatorAlign`). Ignored by `checkmark` (always trailing, as in UUI).                                                                                                                              |
| `value`                   | `NoInfer<V> \| null` · `NoInfer<V>[]` (multiple) | —                                     | Controlled selected value(s). Checked against `options` — see [type-safety policy](../type-safety-policy.md). **`creatable` widens this back to `string`** — coining a value outside `options` is the point of that mode.                                                                           |
| `defaultValue`            | `NoInfer<V> \| null` · `NoInfer<V>[]`            | `null` / `[]`                         | Uncontrolled initial value. Checked against `options` — see [type-safety policy](../type-safety-policy.md).                                                                                                                                                                                         |
| `onValueChange`           | `(value, event) => void`                         | —                                     | Fires when selection changes.                                                                                                                                                                                                                                                                       |
| `inputValue`              | `string`                                         | —                                     | Controlled text in the search field.                                                                                                                                                                                                                                                                |
| `defaultInputValue`       | `string`                                         | `""`                                  | Uncontrolled initial search text (seeds the ghost-text mirror).                                                                                                                                                                                                                                     |
| `onInputChange`           | `(query, event) => void`                         | —                                     | Fires as the user types. Use it to drive an async fetch; supply already-filtered `options` with `filter={null}`.                                                                                                                                                                                    |
| `searchDebounce`          | `number` (ms)                                    | `0`                                   | Hold `onInputChange` until typing settles — the debounce a server search needs. **Only the callback lags**: the input, the ghost text and the built-in filter stay on the keystroke. Clearing the field is exempt (results reset at once). Same name and meaning as `useTable({ searchDebounce })`. |
| `open`                    | `boolean`                                        | —                                     | Controlled open state of the popup.                                                                                                                                                                                                                                                                 |
| `defaultOpen`             | `boolean`                                        | `false`                               | Uncontrolled initial open state.                                                                                                                                                                                                                                                                    |
| `onOpenChange`            | `(open, event) => void`                          | —                                     | Fires when the popup opens/closes.                                                                                                                                                                                                                                                                  |
| `clearable`               | `boolean`                                        | `false`                               | Show the clear button when there is a value.                                                                                                                                                                                                                                                        |
| `invalid`                 | `boolean`                                        | `false`                               | Error state: red border (`--color-border-error_subtle`) + error focus ring (`--color-focus-ring-error`) and sets `aria-invalid`.                                                                                                                                                                    |
| `error`                   | `string`                                         | —                                     | Optional error message, associated via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                                                                                                                                               |
| `hint`                    | `ReactNode`                                      | —                                     | Helper text under the field (`Field.Description`). Hidden while an `error` shows.                                                                                                                                                                                                                   |
| `tooltip`                 | `string`                                         | —                                     | Help-circle tooltip title shown after the label.                                                                                                                                                                                                                                                    |
| `tooltipDescription`      | `string`                                         | —                                     | Optional secondary line under `tooltip`.                                                                                                                                                                                                                                                            |
| `required`                | `boolean`                                        | `false`                               | Marks the hidden native input required for form submission (renders a `*` on the label).                                                                                                                                                                                                            |
| `hideRequiredIndicator`   | `boolean`                                        | `false`                               | Suppress the visual `*` while keeping `required` semantics (UUI parity).                                                                                                                                                                                                                            |
| `name`                    | `string`                                         | —                                     | Name of the hidden native input (form integration).                                                                                                                                                                                                                                                 |
| `disabled`                | `boolean`                                        | `false`                               | Disables the field and blocks opening.                                                                                                                                                                                                                                                              |
| `readOnly`                | `boolean`                                        | `false`                               | Allows focus + selection display but blocks typing/opening.                                                                                                                                                                                                                                         |
| `fullWidth`               | `boolean`                                        | `true`                                | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`).                             |
| `labels`                  | `ComboboxLabels`                                 | —                                     | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                 |
| `className`               | `string`                                         | —                                     | Layout/spacing only, merged via `cn()` onto the field root (never restyles internals).                                                                                                                                                                                                              |

## Variants

Fixed axes, all declared as props on the flat `<Combobox>` — no per-part overrides. Plus the
`multiple` selection mode.

- **`size`** — `"sm" | "md" | "lg"` (default **`"md"`**). Drives field height/padding/text + item density and the popup height cap. No `xl`.
  - `sm`: `min-h-9`, `pl-3 pr-2.5` (asymmetric — the UUI listbox family is 2px tighter on the chevron edge), `--text-sm`, 16px icons at stroke 2.25, `gap-1.5`, popup cap `14rem`.
  - `md`: `min-h-10`, `px-3`, `--text-md`, 20px icons, `gap-2`, popup cap `16rem`.
  - `lg`: `min-h-11`, `px-3.5`, `--text-md`, 20px icons (UUI does not grow the icon for `lg`), `gap-2`, popup cap `20rem`.
  - Every size uses the uniform 8px corner (`rounded-lg` (8px)); the popup cap is `min(var(--available-height), cap)` so the real viewport still wins.
- **`invalid`** — `boolean` (default **`false`**). Affects the field only; a truthy `error` message also implies `invalid`.
  - `false`: resting inset ring `--color-border-primary`, focus ring `--color-focus-ring`.
  - `true`: resting inset ring `--color-border-error_subtle`, focus ring `--color-focus-ring-error`; sets `aria-invalid`.
- **`selectionIndicator`** — `"checkmark" | "checkbox"` (default **`checkmark`** for single, **`checkbox`** for `multiple`). `checkmark` = trailing brand check + a gray selected-row tint; `checkbox` = leading brand checkbox, no row tint.
- **`selectionIndicatorAlign`** — `"left" | "right"` (default **`left`**). Root-level and uniform: moves the `checkbox` marker to the row's trailing edge; the `checkmark` is always trailing (as in UUI).

### Ghost-text autocomplete

Pass `options` on a single-select combobox and the input completes inline as you type (Untitled UI
ComboBox). The real input stays **opaque** — it is the source of truth, so it always shows the live
value (including a preselected value, rendered as its **label** via the automatic `itemToStringLabel`)
and scrolls its own overflow natively. An overlay adds ONLY the muted autocomplete remainder
(`--color-text-tertiary`), pushed into place by an invisible copy of the typed query. The typed/selected
value renders at `font-medium` (UUI `text-primary font-medium`) while the placeholder stays normal
weight. Accepting the highlighted item fills the value. Multi-select uses a plain input (no ghost-text
— its reference is UUI TagSelect).

### Multiple (chips) mode

Set `multiple` to turn the field into a tag/chip input — this is the home for Untitled UI `#tags`
(removable pills-in-field). `value` becomes `string[]`, `onValueChange` receives the array, and
selected values render as removable pills inside the field (before the caret). Selecting a row adds a
pill and keeps the popup open; Backspace on an empty caret removes the last pill; each pill carries a
fixed remove ("✕") button. Pills reuse our fixed `Tag` style (capped at `md`); their **content** is
data-driven: by default each pill reads its `label` + avatar from the value's `options` entry
(falling back to the raw value), and `renderChip` overrides that per value — map each value to a
`label` (+ optional `avatarSrc`/`avatarAlt`). This is a **feature**, not styling flex.

> **Picking never closes the popup — including after you typed.** Base UI's own multi-select closes
> the popup on an item press _whenever the input was filtering_, so typing turned a tag picker into
> one re-open per pick while the untyped case stayed open. We swallow exactly that one close (mouse
> AND `Enter`): the typed query still clears, so the rows reset to the full list and the caret keeps
> going. Every other close reason (outside press, `Escape`, focus-out, the chevron) behaves normally,
> and a **controlled `open`** opts out — then your `onOpenChange` owns the decision.

`display` decides how the field mirrors the selection — **one contract, shared verbatim with `Select`**:

- **`display="tags"`** (the default) — the removable chips described above. `maxRows` governs the overflow: unset = chips wrap and the field grows (the Untitled UI `TagSelect` layout), `1` = one sideways-scrolling line at a fixed bar height, `n>1` = wrap into n rows then scroll vertically. Same three modes, same spelling, as `TagInput` and `Select`.
- **`display="count"`** — a compact `"N selected"` summary (+ optional `supportingText`) before the caret. The field keeps its bar height at any selection size and stays typeable, and `maxRows` does not apply. Two consequences worth knowing: there is **no per-value ✕** (removal is by unchecking popup rows, exactly like Select's count display), and Base UI's Backspace-removes-last-chip is a `Combobox.Chips` behaviour, so it does not apply either. The placeholder is suppressed while a count shows, so `"3 selected"` never sits beside a live `"Search…"`.

```tsx
<Combobox
  multiple
  label="Tags"
  value={tags}
  onValueChange={setTags}
  clearable
  placeholder="Add tags…"
  options={TAG_OPTIONS}
  renderChip={(value) => ({ label: TAGS[value] })}
/>
```

The field surface itself has no visual variants: one fixed look (white surface, `--color-border-primary`
inset ring, `--shadow-xs`, `rounded-lg` (8px)); the popup is the fixed shared menu surface shared 1:1 with
`Select` (`--color-bg-primary`, a translucent `--color-border-secondary_alt` inset hairline, `--shadow-lg`, `rounded-lg` (8px)).

### Creatable (suggest, then coin)

`creatable` opens the value space: the user can pick a suggestion **or** invent a value that isn't in
`options` — the Gmail-recipient / new-label field. A `Create “query”` row (leading plus glyph) is
appended **after** the matches whenever the trimmed query is non-empty and is neither an existing
option (by `value` or `label`) nor an already-selected value; choosing it selects **the query itself**
as the value and fires `onCreate` first, so you can persist it. `creatable` also switches
`autoHighlight` on, which gives the expected keyboard rhythm: `Enter` takes the first **match** while
one exists, and coins the query when nothing matches. `validateCreate` gates the row, so a recipient
field never offers to create `not-an-email`.

```tsx
const [labels, setLabels] = React.useState(LABELS);
const [value, setValue] = React.useState<string[]>([]);

<Combobox
  multiple
  creatable
  label="Labels"
  placeholder="Search or create…"
  options={labels}
  value={value}
  onValueChange={setValue}
  // Persist the coined value so it renders with its real metadata next time.
  onCreate={(v) => setLabels((l) => [...l, { value: v, label: v }])}
/>;
```

A coined value works even if you never push it into `options` — the row/chip falls back to the raw
value — but pushing it is what gives it a label, `leading` node and `supporting` line.

> **`creatable` Combobox vs `TagInput`.** The deciding question is whether there is a list to
> suggest from. **Suggestions exist → `Combobox`** (`creatable` if the user may also coin values):
> it is a `role="combobox"` with a popup, so it announces one. **No suggestions at all** (keywords,
> hand-typed recipients) **→ [`TagInput`](tag-input.md)**: a plain textbox where `separators`,
> paste-splitting a list, `max` and `allowDuplicates` live, and where nothing announces a popup that
> would never open. See [API policy](../api-policy.md).

## States

- **resting** (field): inset ring `--color-border-primary` (no hover step — text-entry controls react only on focus). (`invalid` rests at `--color-border-error_subtle`.)
- **focus-within** (field): the inset ring widens to 2px and recolors to `--color-focus-ring` (or `--color-focus-ring-error` when `invalid`), animated via `transition-shadow`; resting shadow `--shadow-xs`.
- **ghost-text** (single + `options`): the opaque input shows the typed/selected value at `font-medium` (`--color-text-primary`); the overlay adds only the suggested remainder in `--color-text-tertiary`; caret stays `--color-text-primary`.
- **chips overflow** (`multiple`, `display="tags"`): governed by `maxRows` through the shared `useTagRow` (`src/components/field/tag-row.tsx`) — the same three modes as `TagInput` and `Select`. Unset, the chips + caret row `flex-wrap`s and the field grows into its `SHELL_SIZE` `min-h-*` headroom; `maxRows={1}` keeps ONE sideways-scrolling line so the field holds its bar height however many values are selected; `maxRows={n>1}` wraps into n measured rows then scrolls vertically, top-packed (the shell's own glyphs top-align with the first row). In every mode the chips stay `shrink-0` at their natural width (no shrink, no wrap, no ellipsis) and the row is `overflow-x-auto`, so a chip wider than the field is reached by scrolling instead of crossing the ring. Both scroll modes use a `useScrollFade` edge fade with `scrollbar-none`; focusing the input scrolls the caret back into view. The mask rides the inner row, never the ring-bearing shell.
- **count summary** (`multiple`, `display="count"`): `"N selected"` at `font-medium` `--color-text-primary` (plus `supportingText` in `--color-text-tertiary`) sits `shrink-0` before the caret; the field keeps its bar height and stays typeable, and no chips render.
- **⌘K chip**: a `<Badge variant="outline" size="sm" className="pointer-events-none">` passed to `trailing` (`--color-text-quaternary`, `--color-border-secondary` ring, `rounded-sm` (4px) 4px corner); add `className="hidden md:inline-flex"` for UUI's below-`md` hiding.
- **trailing icons** (chevron / clear): rest at `--color-fg-quaternary`, step to `--color-fg-quaternary_hover` on hover/focus-visible; no disabled color swap (the shell's `opacity-50` fades them).
- **open**: the chevron rotates 180°; the popup appears with `--shadow-lg`, capped at `min(var(--available-height), 14|16|20rem)` per size.
- **typing / filtering**: list narrows to matches as the user types; first match is auto-highlighted for Enter-to-select.
- **clear visible**: rendered only when `clearable` + value present; on activate it empties the value/input and refocuses the field.
- **disabled** (field): faded `opacity-50` on the whole group — uniform, color preserved (LOCKED); no pointer events.
- **read-only** (field): selection shown, caret blocked, no popup; ring stays `--color-border-primary`.
- **highlighted** (item — pointer hover or keyboard): background `--color-bg-secondary`, text stays `--color-text-primary`.
- **leading piece** (item): optional `avatar` > `leading` (`--color-text-tertiary`) > `dot` (success dot, `--color-fg-success-secondary`); `supportingText` trails the label in `--color-text-tertiary`.
- **selected** (item, `checkmark`): background `--color-bg-secondary` (same gray as highlighted — the brand affordance is the check itself), trailing check in `--color-text-brand-secondary`.
- **selected** (item, `checkbox`): leading checkbox fills `--color-bg-brand-solid` with a `--color-border-brand-solid` rim and a white glyph; the row is **not** tinted.
- **disabled** (item): faded `opacity-50`, not focusable, skipped by keyboard nav.
- **empty**: centered muted row (`--color-text-tertiary`) shown only when the filtered list is empty and not loading (`emptyMessage`).
- **loading**: muted row (`--color-text-tertiary`) with a spinner glyph, announced via the live region (`loading` + `loadingMessage`).
- **create action** (`actions`): a pinned brand-text row (`--color-text-brand-secondary`) under the results with a leading plus glyph; hover/focus tint `--color-bg-secondary`.
- **create row** (`creatable`): a real listbox option appended after the matches — the standard item recipe (leading plus glyph in `--color-text-tertiary`, label in `--color-text-primary`), highlighted like any other row; auto-highlighted when it is the only row, so `Enter` coins the query.

## Tokens used

- Surfaces: `--color-bg-primary`, `--color-bg-secondary`, `--color-bg-tertiary`, `--color-bg-brand-solid` (checkbox marker)
- Foreground: `--color-text-primary`, `--color-text-tertiary`, `--color-text-quaternary`, `--color-text-brand-secondary` (check + create row), `--color-fg-white` (checkbox glyph), `--color-fg-quaternary` / `--color-fg-quaternary_hover` (trailing chevron/clear icons), `--color-fg-success-secondary` (item status dot)
- Borders: `--color-border-secondary` (shortcut chip), `--color-border-primary`, `--color-border-secondary_alt` (popup hairline), `--color-border-error_subtle`, `--color-border-brand-solid` (checkbox rim)
- Focus ring: `--color-focus-ring`, `--color-focus-ring-error`
- Chips (multiple mode): reuse the shared `Tag` tokens — pill fill/label + the 16px chip avatar; no Combobox-specific chip token.
- Radii: `rounded-sm` (4px) (shortcut chip — UUI's 4px `rounded`), `rounded-md` (6px) (chips + item rows), `rounded-lg` (8px) (field + popup — uniform 8px at every size)
- Shadows: `--shadow-xs` (field), `--shadow-lg` (popup)
- Typography: `--font-sans`, `--font-weight-normal` (placeholder + supporting text), `--font-weight-medium` (typed/selected value, item labels, group labels, shortcut chip), `--text-sm`, `--text-md`, `--text-xs` (shortcut chip)

_One new token — `--color-border-secondary_alt` (Untitled UI `border-secondary_alt`: black/10% light, gray-800 dark), the translucent popup hairline shared with `Select`. The checkbox marker and status dot reuse existing semantic roles._

## Accessibility

**From the primitive (Base UI Combobox):** `role="combobox"` on the input with `aria-autocomplete="list"`,
`aria-expanded`/`aria-controls`/`aria-activedescendant` wiring to the `role="listbox"` popup and
`role="option"` items; type-ahead filtering with live highlight, full keyboard support (Up/Down/Home/End
to move, Enter to select the highlighted item, Esc to close/clear, Backspace to remove the last chip in
`multiple` mode), pointer + focus management that keeps the caret in the field while navigating the list,
`aria-disabled` on disabled items, a polite live region for result counts and loading announcements, a
hidden native `<input>` for `name`/`required` form submission, and collision-aware positioning.

**We add:** the fixed-styled visible focus ring (`--color-focus-ring` / `--color-focus-ring-error`), the
selected-state check, styled empty/loading rows wired into the live region, accessible labels on the
chevron (`aria-label="Show options"`), clear, and chip-remove buttons, and `aria-invalid` reflected
from `invalid` (or a truthy `error`). A **string** `leading`/`trailing` affix is `aria-hidden` (decorative); a **node** one is not — the node owns its semantics (`docs/slot-policy.md`)
(decorative), so the accessible option name comes from the item label. The visible field **label** is
supplied via the `label` prop (associated to the input via `aria-labelledby`).

## Fixed by design (what we deliberately do NOT expose)

- **Flat-only — no public sub-part components.** There is no `Combobox.Root` / `.Input` / `.Trigger` / `.Clear` / `.Content` / `.Item` / `.Group` / `.GroupLabel` / `.Empty` / `.Loading` to compose by hand. The whole public API is the callable `<Combobox options=… />` plus bounded props; the Base UI parts are internal implementation detail. (Enforced by `pnpm compound:check`.)
- **No `children` / render-prop slot.** An append action is the bounded `actions` slot, not arbitrary JSX interleaved between rows.
- **No style props** — appearance comes solely from the `size` enum + `invalid` flag and theme tokens; no color/radius/shadow knobs.
- **No `xl` size** — `sm` | `md` | `lg` only.
- **No custom surface** — the field and popup looks are fixed (field: inset `--color-border-primary` ring + `--shadow-xs` + `rounded-lg` (8px); popup: `--color-bg-primary` + translucent `--color-border-secondary_alt` inset hairline + `--shadow-lg` + `rounded-lg` (8px)).
- **No positioning offsets** — side/align/offset are fixed (opens below, start-aligned, width matched to the field).
- **Multi-select only via the documented `multiple` mode** — no ad-hoc value arrays. Chip **style** is fixed (the shared `Tag` pill); only chip **content** is configurable, via `renderChip` (label + optional avatar). The two bounded layout knobs are `display` (chips vs count) and `maxRows` (wrap vs scroll) — both shared verbatim with `Select`, so a caller moving between the two controls never relearns them.
- **No custom check / chevron / clear / remove icons** — the indicator, chevron, clear, and chip-remove glyphs are fixed. The leading edge is NOT in this list: it is the caller's `leading` slot, empty by default.
- **No polymorphic `as`/`render` prop.**
- **One filter behavior** — case-insensitive "contains" by default; the only documented override is `filter={null}` for async/server filtering.

## Do / Don't

- ✅ Reach for `Combobox` when the option set is long enough that **filter-as-you-type** beats scrolling — this is the home for Untitled UI `#search` (searchable select) and `#tags` (removable pills-in-field) that `Select` and `DropdownMenu` deliberately delegate here.
- ✅ Set `size` and `invalid` once on `<Combobox>`; they flow to the field and items.
- ✅ For async data, set `filter={null}`, fetch in `onInputChange`, and toggle `loading` + `loadingMessage` while pending, with `emptyMessage` for no-results.
- ✅ Always provide a meaningful `emptyMessage` so a filtered-to-nothing list is never silent.
- ✅ Use `renderChip` to give `multiple`-mode pills a friendly label (and optional avatar) instead of the raw value.
- ✅ Use `actions` for a "＋Create" affordance instead of interleaving your own custom rows — or `creatable` when the thing being created IS the typed query (it becomes the value inline, no dialog).
- ✅ Pair `creatable` with `onCreate` that pushes the new entry into `options`, and with `validateCreate` whenever the value has a shape (an email, a slug).
- ✅ Use `clearable` on pickers where "reset to nothing" is a common action.
- ❌ Don't use `Combobox` for a short, fixed list with no need to type — use **`Select`** (plain pick).
- ❌ Don't use `Combobox` (even `creatable`) for a field with **no suggestions at all** — that is **`TagInput`**: it needs separators, paste-splitting and `max`, and it must not announce a popup that never opens.
- ❌ Don't use `Combobox` for commands/actions — use **`DropdownMenu`** (actions, checkboxes, submenus).
- ❌ Don't pass color/background utilities through `className` to recolor the field, chips, or items.
- ❌ Don't hand-roll multi-select with your own chips — set `multiple` and shape the pill text/avatar with `renderChip`, not your own markup.
- ❌ Don't author options with duplicate `value`s across rows.
</content>

</invoke>
