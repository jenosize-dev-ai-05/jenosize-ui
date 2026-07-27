# Combobox

> Searchable select / autocomplete: a fixed-styled field that filters a listbox popup as you type, with async loading and empty states.

- **Status:** ready
- **Primitive:** Base UI Combobox / Autocomplete (internal) — _best-in-slot: type-ahead filtering, virtualization-ready list, full listbox a11y, keyboard nav, type-while-open focus management, hidden native form input, and collision-aware positioning out of the box._
- **Import:** `import { Combobox } from "jenosizeui"`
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
`supportingText`, and `trailing` come from the option entry. The field shell carries a fixed
leading search glyph (`searchIcon`, on by default), the search input, the ghost-text inline-autocomplete
overlay (single-select), an optional trailing `⌘K` `shortcut` chip and, in `multiple` mode, the
selected chips (content read from `options`, or overridden by `renderChip`); the trailing clear and
chevron sit inside it.

## Usage

**Static list — data-first.** Pass `options` and `<Combobox>` renders + filters (built-in
case-insensitive "contains") as you type:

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

| Prop                      | Type                                              | Default                               | Description                                                                                                                                                                    |
| ------------------------- | ------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `options`                 | `OptionOrGroup<ComboboxOption>[]`                 | —                                     | The rows to render — flat options or nested `{ label, options }` groups. `ComboboxOption` is the shared `ListboxOption` shape (identical to Select's `SelectOption`).          |
| `filter`                  | `((option, query) => boolean) \| null`            | contains-on-`label`                   | Row filter predicate. Default = case-insensitive substring on the label. `null` = disable built-in filtering (parent pre-filters `options` and drives it via `onInputChange`). |
| `loading`                 | `boolean`                                         | `false`                               | Show the loading row instead of results (async pending).                                                                                                                       |
| `loadingMessage`          | `ReactNode`                                       | `"Loading…"`                          | Copy for the loading row.                                                                                                                                                      |
| `emptyMessage`            | `ReactNode`                                       | `"No results found."`                 | Copy for the no-results row (auto-shown when the filtered list is empty and not loading).                                                                                      |
| `placeholder`             | `string`                                          | `"Search…"`                           | Field placeholder shown (`--color-fg-subtle`) when empty.                                                                                                                      |
| `searchIcon`              | `boolean`                                         | `true`                                | Fixed leading search glyph.                                                                                                                                                    |
| `shortcut`                | `boolean \| ReactNode`                            | `false`                               | Trailing keyboard-shortcut chip (`⌘K` for `true`, or a custom node). Hidden below `md`.                                                                                        |
| `scrollFade`              | `boolean`                                         | `false`                               | Fade a long query's overflowing edge instead of a hard clip (single-select only).                                                                                              |
| `renderChip`              | `(value) => ComboboxChip`                         | —                                     | `multiple` mode: override a selected value's pill display (else read from `options`) — map to `{ label, avatarSrc?, avatarAlt? }`.                                             |
| `actions`                 | `{ label; onClick; icon? }[]`                     | —                                     | Bounded footer action row(s) pinned under the results (create / see-all / manage / bulk / load-more). Rendered in order; each fires `onClick`.                                 |
| `meta`                    | `ReactNode`                                       | —                                     | Muted, non-interactive footer status line above the actions (e.g. `"Showing 10 of 240"`).                                                                                      |
| `label`                   | `string`                                          | —                                     | Visible label above the field (`Field.Label`, associated via `aria-labelledby`).                                                                                               |
| `size`                    | `"sm" \| "md" \| "lg"`                            | **`"md"`**                            | Density of the field + items and the popup height cap.                                                                                                                         |
| `multiple`                | `boolean`                                         | `false`                               | Multi-select chip mode (`value` becomes `string[]`). See [Multiple](#multiple-chips-mode).                                                                                     |
| `selectionIndicator`      | `"checkmark" \| "checkbox"`                       | `multiple ? "checkbox" : "checkmark"` | Per-row selection marker — a trailing brand check or a leading brand checkbox.                                                                                                 |
| `selectionIndicatorAlign` | `"left" \| "right"`                               | `"left"`                              | Root-level, uniform: which side of the row the `checkbox` marker sits on (Untitled UI `selectionIndicatorAlign`). Ignored by `checkmark` (always trailing, as in UUI).         |
| `value`                   | `string \| null` (single) · `string[]` (multiple) | —                                     | Controlled selected value(s).                                                                                                                                                  |
| `defaultValue`            | `string \| null` · `string[]`                     | `null` / `[]`                         | Uncontrolled initial value.                                                                                                                                                    |
| `onValueChange`           | `(value, event) => void`                          | —                                     | Fires when selection changes.                                                                                                                                                  |
| `inputValue`              | `string`                                          | —                                     | Controlled text in the search field.                                                                                                                                           |
| `defaultInputValue`       | `string`                                          | `""`                                  | Uncontrolled initial search text (seeds the ghost-text mirror).                                                                                                                |
| `onInputChange`           | `(query, event) => void`                          | —                                     | Fires as the user types. Use it to drive an async fetch; supply already-filtered `options` with `filter={null}`.                                                               |
| `open`                    | `boolean`                                         | —                                     | Controlled open state of the popup.                                                                                                                                            |
| `defaultOpen`             | `boolean`                                         | `false`                               | Uncontrolled initial open state.                                                                                                                                               |
| `onOpenChange`            | `(open, event) => void`                           | —                                     | Fires when the popup opens/closes.                                                                                                                                             |
| `clearable`               | `boolean`                                         | `false`                               | Show the clear button when there is a value.                                                                                                                                   |
| `invalid`                 | `boolean`                                         | `false`                               | Error state: red border (`--color-border-error`) + error focus ring (`--color-ring-error`) and sets `aria-invalid`.                                                            |
| `error`                   | `string`                                          | —                                     | Optional error message, associated via Base UI `Field` (`aria-describedby`). A truthy `error` also implies `invalid`.                                                          |
| `hint`                    | `ReactNode`                                       | —                                     | Helper text under the field (`Field.Description`). Hidden while an `error` shows.                                                                                              |
| `tooltip`                 | `string`                                          | —                                     | Help-circle tooltip title shown after the label.                                                                                                                               |
| `tooltipDescription`      | `string`                                          | —                                     | Optional secondary line under `tooltip`.                                                                                                                                       |
| `required`                | `boolean`                                         | `false`                               | Marks the hidden native input required for form submission (renders a `*` on the label).                                                                                       |
| `name`                    | `string`                                          | —                                     | Name of the hidden native input (form integration).                                                                                                                            |
| `disabled`                | `boolean`                                         | `false`                               | Disables the field and blocks opening.                                                                                                                                         |
| `readOnly`                | `boolean`                                         | `false`                               | Allows focus + selection display but blocks typing/opening.                                                                                                                    |
| `fullWidth`               | `boolean`                                         | `false`                               | Stretch the control to `w-full` of its container.                                                                                                                              |

## Variants

Fixed axes, all declared as props on the flat `<Combobox>` — no per-part overrides. Plus the
`multiple` selection mode.

- **`size`** — `"sm" | "md" | "lg"` (default **`"md"`**). Drives field height/padding/text + item density and the popup height cap. No `xl`.
  - `sm`: `min-h-9`, `pl-3 pr-2.5` (asymmetric — the UUI listbox family is 2px tighter on the chevron edge), `--text-sm`, 16px icons at stroke 2.25, `gap-1.5`, popup cap `14rem`.
  - `md`: `min-h-10`, `px-3`, `--text-md`, 20px icons, `gap-2`, popup cap `16rem`.
  - `lg`: `min-h-11`, `px-3.5`, `--text-md`, 20px icons (UUI does not grow the icon for `lg`), `gap-2`, popup cap `20rem`.
  - Every size uses the uniform 8px corner (`--radius-md`); the popup cap is `min(var(--available-height), cap)` so the real viewport still wins.
- **`invalid`** — `boolean` (default **`false`**). Affects the field only; a truthy `error` message also implies `invalid`.
  - `false`: resting inset ring `--color-border-strong`, focus ring `--color-ring`.
  - `true`: resting inset ring `--color-border-error`, focus ring `--color-ring-error`; sets `aria-invalid`.
- **`selectionIndicator`** — `"checkmark" | "checkbox"` (default **`checkmark`** for single, **`checkbox`** for `multiple`). `checkmark` = trailing brand check + a gray selected-row tint; `checkbox` = leading brand checkbox, no row tint.
- **`selectionIndicatorAlign`** — `"left" | "right"` (default **`left`**). Root-level and uniform: moves the `checkbox` marker to the row's trailing edge; the `checkmark` is always trailing (as in UUI).

### Ghost-text autocomplete

Pass `options` on a single-select combobox and the input completes inline as you type (Untitled UI
ComboBox). The real input stays **opaque** — it is the source of truth, so it always shows the live
value (including a preselected value, rendered as its **label** via the automatic `itemToStringLabel`)
and scrolls its own overflow natively. An overlay adds ONLY the muted autocomplete remainder
(`--color-fg-muted`), pushed into place by an invisible copy of the typed query. The typed/selected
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

The field surface itself has no visual variants: one fixed look (white surface, `--color-border-strong`
inset ring, `--shadow-xs`, `--radius-md`); the popup is the fixed shared menu surface shared 1:1 with
`Select` (`--color-bg`, a translucent `--color-border-alt` inset hairline, `--shadow-lg`, `--radius-md`).

## States

- **resting** (field): inset ring `--color-border-strong` (no hover step — text-entry controls react only on focus). (`invalid` rests at `--color-border-error`.)
- **focus-within** (field): the inset ring widens to 2px and recolors to `--color-ring` (or `--color-ring-error` when `invalid`), animated via `transition-shadow`; resting shadow `--shadow-xs`.
- **search glyph**: fixed leading magnifier in `--color-fg-quaternary` when `searchIcon` (the default); purely decorative.
- **ghost-text** (single + `options`): the opaque input shows the typed/selected value at `font-medium` (`--color-fg`); the overlay adds only the suggested remainder in `--color-fg-muted`; caret stays `--color-fg`.
- **shortcut chip**: trailing `⌘K` chip (`--color-fg-subtle`, `--color-border` ring, `--radius-xs` 4px corner) when `shortcut` is set; hidden below `md`.
- **trailing icons** (chevron / clear): rest at `--color-fg-quaternary`, step to `--color-fg-quaternary-hover` on hover/focus-visible; no disabled color swap (the shell's `opacity-50` fades them).
- **open**: the chevron rotates 180°; the popup appears with `--shadow-lg`, capped at `min(var(--available-height), 14|16|20rem)` per size.
- **typing / filtering**: list narrows to matches as the user types; first match is auto-highlighted for Enter-to-select.
- **clear visible**: rendered only when `clearable` + value present; on activate it empties the value/input and refocuses the field.
- **disabled** (field): faded `opacity-50` on the whole group — uniform, color preserved (LOCKED); no pointer events.
- **read-only** (field): selection shown, caret blocked, no popup; ring stays `--color-border-strong`.
- **highlighted** (item — pointer hover or keyboard): background `--color-bg-subtle`, text stays `--color-fg`.
- **leading piece** (item): optional `avatar` > `leading` (`--color-fg-muted`) > `dot` (success dot, `--color-fg-success-secondary`); `supportingText` trails the label in `--color-fg-muted`.
- **selected** (item, `checkmark`): background `--color-bg-subtle` (same gray as highlighted — the brand affordance is the check itself), trailing check in `--color-fg-brand`.
- **selected** (item, `checkbox`): leading checkbox fills `--color-bg-brand` with a `--color-border-brand-solid` rim and a white glyph; the row is **not** tinted.
- **disabled** (item): faded `opacity-50`, not focusable, skipped by keyboard nav.
- **empty**: centered muted row (`--color-fg-muted`) shown only when the filtered list is empty and not loading (`emptyMessage`).
- **loading**: muted row (`--color-fg-muted`) with a spinner glyph, announced via the live region (`loading` + `loadingMessage`).
- **create action** (`actions`): a pinned brand-text row (`--color-fg-brand`) under the results with a leading plus glyph; hover/focus tint `--color-bg-subtle`.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand` (checkbox marker)
- Foreground: `--color-fg`, `--color-fg-muted`, `--color-fg-subtle`, `--color-fg-brand` (check + create row), `--color-fg-on-brand` (checkbox glyph), `--color-fg-quaternary` / `--color-fg-quaternary-hover` (search glyph + trailing chevron/clear icons), `--color-fg-success-secondary` (item status dot)
- Borders: `--color-border` (shortcut chip), `--color-border-strong`, `--color-border-alt` (popup hairline), `--color-border-error`, `--color-border-brand-solid` (checkbox rim)
- Focus ring: `--color-ring`, `--color-ring-error`
- Chips (multiple mode): reuse the shared `Tag` tokens — pill fill/label + the 16px chip avatar; no Combobox-specific chip token.
- Radii: `--radius-xs` (shortcut chip — UUI's 4px `rounded`), `--radius-sm` (chips + item rows), `--radius-md` (field + popup — uniform 8px at every size)
- Shadows: `--shadow-xs` (field), `--shadow-lg` (popup)
- Typography: `--font-sans`, `--font-weight-normal` (placeholder + supporting text), `--font-weight-medium` (typed/selected value, item labels, group labels, shortcut chip), `--text-sm`, `--text-md`, `--text-xs` (shortcut chip)

_One new token — `--color-border-alt` (Untitled UI `border-secondary_alt`: black/10% light, gray-800 dark), the translucent popup hairline shared with `Select`. The search glyph, checkbox marker, and status dot reuse existing semantic roles._

## Accessibility

**From the primitive (Base UI Combobox):** `role="combobox"` on the input with `aria-autocomplete="list"`,
`aria-expanded`/`aria-controls`/`aria-activedescendant` wiring to the `role="listbox"` popup and
`role="option"` items; type-ahead filtering with live highlight, full keyboard support (Up/Down/Home/End
to move, Enter to select the highlighted item, Esc to close/clear, Backspace to remove the last chip in
`multiple` mode), pointer + focus management that keeps the caret in the field while navigating the list,
`aria-disabled` on disabled items, a polite live region for result counts and loading announcements, a
hidden native `<input>` for `name`/`required` form submission, and collision-aware positioning.

**We add:** the fixed-styled visible focus ring (`--color-ring` / `--color-ring-error`), the
selected-state check, styled empty/loading rows wired into the live region, accessible labels on the
chevron (`aria-label="Show options"`), clear, and chip-remove buttons, and `aria-invalid` reflected
from `invalid` (or a truthy `error`). The search glyph and item avatar/dot are `aria-hidden`
(decorative), so the accessible option name comes from the item label. The visible field **label** is
supplied via the `label` prop (associated to the input via `aria-labelledby`).

## Fixed by design (what we deliberately do NOT expose)

- **Flat-only — no public sub-part components.** There is no `Combobox.Root` / `.Input` / `.Trigger` / `.Clear` / `.Content` / `.Item` / `.Group` / `.GroupLabel` / `.Empty` / `.Loading` to compose by hand. The whole public API is the callable `<Combobox options=… />` plus bounded props; the Base UI parts are internal implementation detail. (Enforced by `pnpm compound:check`.)
- **No `children` / render-prop slot.** An append action is the bounded `actions` slot, not arbitrary JSX interleaved between rows.
- **No style props** — appearance comes solely from the `size` enum + `invalid` flag and theme tokens; no color/radius/shadow knobs.
- **No `xl` size** — `sm` | `md` | `lg` only.
- **No custom surface** — the field and popup looks are fixed (field: inset `--color-border-strong` ring + `--shadow-xs` + `--radius-md`; popup: `--color-bg` + translucent `--color-border-alt` inset hairline + `--shadow-lg` + `--radius-md`).
- **No positioning offsets** — side/align/offset are fixed (opens below, start-aligned, width matched to the field).
- **Multi-select only via the documented `multiple` mode** — no ad-hoc value arrays. Chip **style** is fixed (the shared `Tag` pill); only chip **content** is configurable, via `renderChip` (label + optional avatar).
- **No custom check / chevron / clear / remove / search icons** — the indicator, chevron, clear, chip-remove, and search glyphs are fixed; `searchIcon` only toggles the magnifier on/off.
- **No polymorphic `as`/`render` prop.**
- **One filter behavior** — case-insensitive "contains" by default; the only documented override is `filter={null}` for async/server filtering.

## Do / Don't

- ✅ Reach for `Combobox` when the option set is long enough that **filter-as-you-type** beats scrolling — this is the home for Untitled UI `#search` (searchable select) and `#tags` (removable pills-in-field) that `Select` and `DropdownMenu` deliberately delegate here.
- ✅ Set `size` and `invalid` once on `<Combobox>`; they flow to the field and items.
- ✅ For async data, set `filter={null}`, fetch in `onInputChange`, and toggle `loading` + `loadingMessage` while pending, with `emptyMessage` for no-results.
- ✅ Always provide a meaningful `emptyMessage` so a filtered-to-nothing list is never silent.
- ✅ Use `renderChip` to give `multiple`-mode pills a friendly label (and optional avatar) instead of the raw value.
- ✅ Use `actions` for a "＋Create" affordance instead of interleaving your own custom rows.
- ✅ Use `clearable` on pickers where "reset to nothing" is a common action.
- ❌ Don't use `Combobox` for a short, fixed list with no need to type — use **`Select`** (plain pick).
- ❌ Don't use `Combobox` for commands/actions — use **`DropdownMenu`** (actions, checkboxes, submenus).
- ❌ Don't pass color/background utilities through `className` to recolor the field, chips, or items.
- ❌ Don't hand-roll multi-select with your own chips — set `multiple` and shape the pill text/avatar with `renderChip`, not your own markup.
- ❌ Don't author options with duplicate `value`s across rows.
</content>

</invoke>
