# Table

> A data table: `columns` describe the shape, `rows` are your own objects — with the state invariants everyone gets wrong handled once.

- **Status:** ready
- **Primitive:** [TanStack Table v8](https://tanstack.com/table) via our own `useTable()` — the only
  mature headless table engine, and Base UI has no table primitive. It is **completely hidden**: no
  `ColumnDef`, `Row<T>`, `flexRender` or `get*RowModel` appears in any public type, exactly as
  `useForm` hides react-hook-form.
- **Import:** `import { Table, useTable } from "jenosize-ui"`
- **Peer deps:** `@tanstack/react-table` (shipped as a real `dependency`; also declared an optional
  peer so an app pinning its own v8 wins and pnpm dedupes)

## Anatomy

Flat and data-first — **no public compound parts** (`docs/api-policy.md`, the `columns` carve-out).

```
<Table>
 ├─ card header      title · badge · description · headerActions
 ├─ toolbar band     search · one control per filterable column · Columns menu
 │   └─ swaps in place for the BULK BAR while rows are selected
 ├─ chip band        removable filter chips + Clear all  (null when nothing is active)
 ├─ scroller
 │   └─ <table>
 │       ├─ thead    band row (banded headers) + leaf row
 │       └─ tbody    rows · tree children · detail panels · skeleton · empty/error Callout
 └─ footer           <Pagination>
```

## Usage

**One state owner.** `useTable()` builds the engine — data, behaviour, every piece of state — and
`<Table>` renders it. There is no self-managed mode and no second channel: the same rule
`const [form, Form] = useForm()` holds in `jenosize-ui/form`.

```tsx
import { Table, useTable } from "jenosize-ui";

const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia@untitledui.com", status: "active", seats: 4 },
  { id: "2", name: "Phoenix Baker", email: "phoenix@untitledui.com", status: "invited", seats: 2 },
];

const table = useTable({
  rows,
  getRowId: (r) => r.id,
  columns: [
    { key: "name", header: "Name", sortable: true, width: "grow" },
    { key: "status", header: "Status", filter: { kind: "facet" }, cell: (r) => <Badge>{r.status}</Badge> },
    { key: "seats", header: "Seats", sortable: true, align: "end" },
  ],
  selection: "multiple",
});

<Table
  table={table}
  title="Team members"
  badge={rows.length}
  toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}
  bulkActions={[{ label: "Archive", onClick: (ids) => archive(ids) }]}
  pagination
  rowActions={(r) => [
    { display: "icon", label: "Edit", icon: <Pencil />, onClick: () => edit(r) },
    { display: "icon", label: "Delete", icon: <Trash2 />, color: "error", onClick: () => remove(r), confirm: { title: `Delete ${r.name}?` } },
  ]}
/>;
```

Server-side is the same component with `manual` on the hook — see [Data modes](#data-modes).

## Props

### `Table`

Every prop here describes the **view**. Data and behaviour live on the `useTable()` instance — see
[`useTable` options](#usetable-options).

| Prop              | Type                                                     | Default             | Description                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------- | -------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `table`           | `UseTableResult<Row, K>`                                 | — **req.**          | The engine, from `useTable()`. There is no self-managed mode — one state owner.                                                                                                                                                                                                                                                                                                           |
| `size`            | `"sm" \| "md"`                                           | `"md"`              | `sm` = 36px header / 56px rows · `md` = 44 / 72.                                                                                                                                                                                                                                                                                                                                          |
| `treatment`       | `"divided" \| "striped"`                                 | `"divided"`         | How the BODY ROWS are separated — hairline rules, or alternating fills. Distinct from `dividers`: "rules vs stripes" is a question about the data, and has an either/or answer a texture cannot express.                                                                                                                                                                                  |
| `dividers`        | `"line" \| "dot" \| "dashed" \| "none"`                  | `"line"`            | How the CHROME band seams are drawn — under the toolbar, under the header band, above the pagination footer, and around the card stack's bands. The library-wide texture vocabulary ([rule-policy](../rule-policy.md)). NOT the body rows.                                                                                                                                                |
| `rowHover`        | `"highlight" \| "none"`                                  | `"highlight"`       | Whether a row washes under the pointer. `"none"` for a pure-output table, where feedback that says "this is interactive" is a lie. Orthogonal to `treatment` (the resting fill) and to `selection` (a selected row keeps its brand wash). The card stack paints no row wash at all.                                                                                                       |
| `title`           | `React.ReactNode`                                        | —                   | Card header heading.                                                                                                                                                                                                                                                                                                                                                                      |
| `badge`           | `React.ReactNode`                                        | —                   | A count chip beside the title. A bare string/number is wrapped in a `<Badge>`.                                                                                                                                                                                                                                                                                                            |
| `description`     | `React.ReactNode`                                        | —                   | Card header supporting line.                                                                                                                                                                                                                                                                                                                                                              |
| `headerActions`   | `React.ReactNode`                                        | —                   | Trailing slot in the card header — Export, New…                                                                                                                                                                                                                                                                                                                                           |
| `caption`         | `string`                                                 | —                   | Accessible caption, rendered visually hidden.                                                                                                                                                                                                                                                                                                                                             |
| `rowActions`      | `RowActions<Row>`                                        | —                   | `(row) => readonly RowActionSlot[]` — the resolver itself, no wrapper object. Every slot carries a required `display`: `icon` (which also **requires** `icon`) · `link` · `menu` (whose `items` are `RowMenuItem`s — groups, separators, submenus). One row can mix all three; nothing collapses on its own. Table injects and aligns the trailing cell. See [Row actions](#row-actions). |
| `rowClick`        | `TableRowClick<Row>`                                     | `"none"`            | What a click on the row body does — `"none"` · `"select"` · `"expand"` · `(row) => void`. See [Row click](#row-click). Controls inside cells stop propagation.                                                                                                                                                                                                                            |
| `toolbar`         | `TableToolbar`                                           | —                   | `{ search?, columnVisibility?, actions? }`. Filters come from the **columns**, not from here.                                                                                                                                                                                                                                                                                             |
| `bulkActions`     | `readonly BulkAction[]`                                  | —                   | Replaces the toolbar in place while rows are selected.                                                                                                                                                                                                                                                                                                                                    |
| `pagination`      | `boolean \| PaginationVariant \| TablePaginationOptions` | `false`             | Renders a `<Pagination>` footer. A string picks the variant; an object configures its look — see [Pagination options](#pagination-options).                                                                                                                                                                                                                                               |
| `pageSizeOptions` | `readonly number[]`                                      | `[10, 25, 50, 100]` | Rows-per-page choices in that footer. Set it whenever `defaultPageSize` is not one of the defaults — otherwise the select renders no matching option and reads the wrong number.                                                                                                                                                                                                          |
| `loading`         | `boolean`                                                | `false`             | Skeleton rows. The header, toolbar and footer stay mounted.                                                                                                                                                                                                                                                                                                                               |
| `loadingRows`     | `number`                                                 | `5`                 | How many skeleton rows to draw.                                                                                                                                                                                                                                                                                                                                                           |
| `empty`           | `React.ReactNode`                                        | —                   | Replaces the default empty `<Callout>`.                                                                                                                                                                                                                                                                                                                                                   |
| `error`           | `React.ReactNode`                                        | —                   | Replaces the body. A string becomes an error-tone `<Callout>`.                                                                                                                                                                                                                                                                                                                            |
| `onRetry`         | `() => void`                                             | —                   | Adds a "Try again" action to the error state.                                                                                                                                                                                                                                                                                                                                             |
| `stickyHeader`    | `boolean`                                                | `false`             | Freezes the header inside the scroller. Needs `maxHeight` to mean anything.                                                                                                                                                                                                                                                                                                               |
| `maxHeight`       | `number`                                                 | —                   | Scroller height in CSS pixels.                                                                                                                                                                                                                                                                                                                                                            |
| `responsive`      | `"scroll" \| "cards"`                                    | `"scroll"`          | `cards` re-renders each row as a stacked label/value card below `md`.                                                                                                                                                                                                                                                                                                                     |
| `labels`          | `TableLabels`                                            | —                   | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                                                                                                       |
| `className`       | `string`                                                 | —                   | Layout/spacing only, merged via `cn()`. Never restyles internals.                                                                                                                                                                                                                                                                                                                         |

### `useTable` options

The engine half. Everything that decides **which rows exist and how they behave** is here — so a
second copy can never disagree with the one the table renders from.

| Option                                 | Type                               | Default  | Description                                                                                                                                                                                            |
| -------------------------------------- | ---------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `rows`                                 | `readonly Row[]`                   | —        | Your own objects. Not `Option`s — a table's rows have no `value`/`label`.                                                                                                                              |
| `columns`                              | `TableColumns<Row, K>`             | —        | Leaf columns, optionally wrapped one level deep in `{ header, columns }` bands.                                                                                                                        |
| `getRowId`                             | `(row: Row) => string`             | —        | Stable identity — drives selection, expansion and React keys.                                                                                                                                          |
| `expansion`                            | `ExpansionResolver<Row>`           | —        | Per row: `{ children }` for a tree branch, `{ detail }` for a panel, `null` for a leaf.                                                                                                                |
| `selection`                            | `"none" \| "single" \| "multiple"` | `"none"` | `multiple` → checkbox column + select-all; `single` → radios, **no** select-all. It also BINDS the mutators: `selectAll`/`togglePage` are inert unless `multiple`, and `none` makes all of them inert. |
| `disabledRows`                         | `(row: Row) => boolean`            | —        | Non-interactive rows. Selection agrees with the UI, so select-all skips them.                                                                                                                          |
| `manual`                               | `boolean`                          | `false`  | Server-side: render exactly the rows given and only emit intent.                                                                                                                                       |
| `paginate`                             | `false \| TablePaginateOptions`    | on       | Slicing **and** its settings, as one object (below). `false` renders every filtered row; there is no `true` and no `{}`. `<Table pagination>` only styles the footer.                                  |
| `defaultSort` / `sort`                 | `TableSort<K> \| null`             | —        | Uncontrolled seed / controlled value, with `onSortChange`.                                                                                                                                             |
| `defaultQuery` / `query`               | `string`                           | `""`     | Search text, with `onQueryChange`.                                                                                                                                                                     |
| `searchDebounce`                       | `number` (ms)                      | `0`      | Hold a keystroke before the query is **applied** — see [Debouncing the search](#search-debounce). `query` stays live; `appliedQuery` lags.                                                             |
| `defaultFilters` / `filters`           | `TableFilters<K>`                  | `{}`     | Column filters as one object, with `onFiltersChange` — which receives the **whole** next object, not the key that moved. The channel a `manual` table builds a request from.                           |
| `defaultSelectedRows` / `selectedRows` | `readonly string[]`                | —        | Selection by row id, with `onSelectionChange`.                                                                                                                                                         |
| `defaultExpanded` / `expanded`         | `readonly string[]`                | —        | Expanded row ids, with `onExpandedChange` — where a lazy fetch hangs off.                                                                                                                              |

### `TablePaginateOptions` (the `paginate` object)

Grouped because a switch and its settings have to travel together: as flat props beside a
`paginate?: boolean`, `useTable({ paginate: false, defaultPageSize: 8 })` typechecked with five of
them dead. `manual` is deliberately **not** here — it governs sorting and filtering too.

| Field                          | Type     | Default | Description                                                                  |
| ------------------------------ | -------- | ------- | ---------------------------------------------------------------------------- |
| `defaultPageSize` / `pageSize` | `number` | `10`    | Uncontrolled seed / controlled value, with `onPageSizeChange`.               |
| `defaultPage` / `page`         | `number` | `1`     | Uncontrolled seed / controlled value, with `onPageChange`. 1-based.          |
| `rowCount`                     | `number` | —       | Total rows behind a `manual` table, for the page count. Ignored client-side. |

### `TableColumn` (an entry in `columns`)

| Field           | Type                                                                     | Default      | Description                                                                                   |
| --------------- | ------------------------------------------------------------------------ | ------------ | --------------------------------------------------------------------------------------------- |
| `key`           | `K`                                                                      | —            | Identity, and the property read when `cell`/`value` are omitted.                              |
| `header`        | `React.ReactNode`                                                        | —            | Header content; a string doubles as the filter and card-mode label.                           |
| `tooltip`       | `string`                                                                 | —            | Help icon + `Tooltip` beside the header label.                                                |
| `cell`          | `(row: Row) => React.ReactNode`                                          | —            | Renders the cell. **Data → node**, never structure.                                           |
| `value`         | `(row: Row) => string \| number \| boolean \| Date \| null \| undefined` | —            | Sort/search/filter key when `cell` renders a non-primitive.                                   |
| `sortable`      | `boolean`                                                                | `false`      | Adds the asc → desc → none header control.                                                    |
| `align`         | `"start" \| "end"`                                                       | `"start"`    | `end` also applies `tabular-nums` — it is for quantities.                                     |
| `pin`           | `"start" \| "end"`                                                       | —            | Freezes the column against an edge. Requires a **numeric** `width`.                           |
| `overflow`      | `OverflowMode`                                                           | `"truncate"` | `truncate` · `wrap` · `visible`.                                                              |
| `width`         | `number \| "grow" \| "fit"`                                              | `"fit"`      | A number is a **proportion, not a pixel**; `"grow"` parks the slack here (max one per table). |
| `defaultHidden` | `boolean`                                                                | `false`      | Starts hidden; still revealable from the Columns menu.                                        |
| `hideable`      | `boolean`                                                                | `true`       | `false` keeps it out of the Columns menu entirely.                                            |
| `filter`        | `ColumnFilter<Row>`                                                      | —            | `{ kind: "facet" \| "text" \| "number" \| "dateRange" }`. Facet options + counts are derived. |
| `cardPriority`  | `"primary" \| "normal" \| "hidden"`                                      | `"normal"`   | `primary` promotes it into the card's title row; `hidden` drops it from cards only.           |

### `TablePaginationOptions` (`pagination={{ … }}`) {#pagination-options}

| Field          | Type                | Default      | Description                                                           |
| -------------- | ------------------- | ------------ | --------------------------------------------------------------------- |
| `variant`      | `PaginationVariant` | `"numbered"` | Same as the string shorthand: `pagination="compact"`.                 |
| `align`        | `PaginationAlign`   | `"between"`  | Horizontal distribution inside the footer.                            |
| `color`        | `PaginationColor`   | `"brand"`    | Tints the current page's fill and every hover.                        |
| `goto`         | `boolean`           | `false`      | Adds the editable `Page [3] of 24` field to the left of the metadata. |
| `siblingCount` | `number`            | `1`          | Pages either side of the current one.                                 |

**View-only, deliberately.** Nothing `useTable()` owns is spellable here — no `page`, `pageSize`,
`paginate`, `rowCount`, `default*` seed or `on*Change` callback. That is the [one state
owner](../api-policy.md) rule, and this object is the one place no gate can enforce it:
`pnpm state:check` compares top-level prop names and cannot see inside an object, so
`Table.test-d.tsx` holds the line with `@ts-expect-error` probes instead.

`pageSizeOptions` is also absent, for a different reason: it stays a **top-level `<Table>` prop**, so
the select's contents keep one home rather than two that can disagree.

```tsx
<Table table={table} pagination={{ goto: true, siblingCount: 0 }} pageSizeOptions={[8, 16, 24, 48]} />
```

## Toolbar & filters

**`toolbar` is a band, not the filter API.** The whole type is three keys:

```ts
interface TableToolbar {
  search?: boolean | { placeholder?: string; label?: string };
  columnVisibility?: boolean;
  actions?: React.ReactNode; // the one unbounded key — Export, Invite, Sync now
}
```

Four things follow from that, and they answer most "how do I customise the toolbar?" questions:

1. **Filters are declared on the COLUMN** (`column.filter`), never here. The band grows one control
   per filterable column, so a filter can never reference a column that does not exist — which is
   why there is no `toolbar.filters` and never will be.
2. **The prop is the switch for the band.** With filters declared but no `toolbar` prop, no control
   renders — there is nowhere to put it. `toolbar={{}}` is legal and means "the band, with only what
   the columns put in it".
3. **It owns no state.** Its search box is `value={table.query} onChange={table.setQuery}`; each
   filter control reads and writes `table.filters` / `table.setFilter`. The band is a _view_ of the
   engine, exactly like the pager — so any control of your own that drives the same instance
   inherits every invariant (page reset on a filter, selection clear on a filter) for free.
4. **Three action slots, three scopes.** `headerActions` is about the TABLE (card header, never
   moves) · `toolbar.actions` is about the current VIEW (sits with search, hidden under a selection)
   · `bulkActions` is about the SELECTION (replaces the whole band once a row is ticked).

Every active filter also becomes a removable chip in a second band, from `table.activeFilters`
(`{ key, label, display, clear }`); a chip's ✕ is exactly `setFilter(key, null)`. The band returns
nothing when nothing is active, so it vanishes rather than sitting empty. Facet options **and their
counts** are derived from the live rows and reflect the OTHER active filters — they answer "what
would I get if I picked this", not "what is already on screen".

Replacing the band entirely is supported and needs no escape hatch: omit `toolbar`, control the
search through `useTable({ query, onQueryChange })`, and drive `setFilter` / `facetCounts` from your
own controls. What you cannot have is a **second owner** — there is one instance, and two toolbars
would both be views of it.

```tsx
const [query, setQuery] = React.useState("");
const table = useTable({ rows, columns, getRowId: (r) => r.id, query, onQueryChange: setQuery });

const current = table.filters.status;
const picked = current?.kind === "facet" ? current.values : [];
const counts = table.facetCounts("status");

<Input leading={<Search />} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />;
<Table table={table} pagination />; // no `toolbar` — the band is not where the state lives
```

## Variants

- **`size`** — `sm` · **`md`**. Header and body pad from **one** value at each size so the columns
  line up (Untitled UI pads `<th>` `px-6` and `<td>` `px-5` at `sm`, which is 4px out — not ported).
- **`treatment`** — **`divided`** · `striped`. ONE union, never a `zebra` boolean: they are two
  answers to a single question and only one can win.
- **`selection`** — **`none`** · `single` · `multiple`. A `useTable` option, not a view prop: it
  decides what selecting **means**, so the engine has to see it (`selectAll()` under `single` would
  otherwise fill a set the UI renders as radios).
- **`rowHover`** — **`highlight`** · `none`. A union, not a `rowHover?: boolean`, for the reason
  `rowClick` is one: the OFF state gets a name (`"none"`, the same word on both props) instead of an
  unspellable `{false}`, and a third answer can join without a breaking change. On `striped` the
  wash is `bg-tertiary`, not the stripe's own `bg-secondary` — otherwise half the rows show nothing.
  A **row action** is a ghost sitting inside that wash, so its own hover has to clear it too: it uses
  the translucent `bg-ghost-hover`, because a fixed stop cannot ("`bg-tertiary`" was the icon's
  wash _and_ the striped row's, so the icon painted the row's own colour and read as dead).
- **`responsive`** — **`scroll`** · `cards`.
- **`RowActionSlot.display`** — `icon` · `link` · `menu`, **required on every slot and with no
  default**. Presentation belongs to the SLOT, not the column, which is what lets one row read
  `icon · icon · link · menu`. Required rather than defaulted because the word now appears once per
  slot: an omitted one makes the array read `? · ? · link · menu`, and a `"icons"` typo would fall
  into the default branch and then complain about a missing `icon` — an error pointing at the wrong
  prop. Under `icon` the glyph IS the button, so `icon` is required there and optional on `link`.
  A `menu` slot takes `RowMenuItem`s (groups, separators and submenus, not just actions) and closes
  off `onClick`/`href`/`confirm`/`color`/`icon` with `never`. See [Row actions](#row-actions).

## States

| State                       | Treatment                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| row hover                   | `bg-secondary`                                                                                           |
| row selected                | `bg-brand-primary` — **deliberately not** the hover colour, so selection stays visible under the pointer |
| row disabled                | content faded to `opacity-50`; the row box is untouched so the focus ring does not fade with it          |
| header sort                 | asc → desc → none, `aria-sort` on the `<th>`, arrow rotates 180° for ascending                           |
| cell / header focus-visible | 2px `outline-focus-ring`, inset; the row divider is suppressed underneath so the ring reads as one box   |
| loading                     | skeleton rows at the real row height; header/toolbar/footer stay mounted, `aria-busy` on the table       |
| empty                       | a `<Callout>` — three messages: "no data", "nothing matched" and, when a query was typed, one naming it  |
| error                       | error-tone `<Callout>` + optional retry                                                                  |
| pinned + clipping           | edge shadow, applied **only** while the scroller is actually clipping (`data-overflowing`)               |

## Row click

```ts
type TableRowClick<Row> = "none" | "select" | "expand" | ((row: Row) => void);
```

**ONE union, not `onRowClick` beside a pair of booleans.** A click resolves to exactly one outcome,
so the alternatives override each other and belong in a single prop (AGENTS §4) — the boolean
spelling can express `<Table onRowClick={open} selectOnRowClick />`, a contradiction only a
dev-warn could police. It also gives "nothing happens" a name instead of leaving it as an
unspellable default.

| Member       | What a row click does                       | Needs                       |
| ------------ | ------------------------------------------- | --------------------------- |
| `"none"`     | nothing — only the row's own controls react | —                           |
| `"select"`   | toggles this row's checkbox / radio         | `selection` on `useTable()` |
| `"expand"`   | toggles this row's disclosure               | `expansion` on `useTable()` |
| `(row) => …` | your handler — open the record, navigate, … | —                           |

```tsx
const table = useTable({ rows, columns, getRowId: (r) => r.id, selection: "multiple" });

<Table table={table} rowClick="select" />;
```

**`select` / `expand` are a second TRIGGER, never a replacement for the control.** The checkbox is
what shows _which rows are selected_ and the chevron is what shows _open or closed_; both also stay
the keyboard path, which is why the row is **not** made a focusable second tab stop under them —
that would be two tab stops per row doing one thing, on every row of the page. A **function**
member has no control of its own, so there the row itself takes `tabIndex` and answers Enter/Space
(WCAG 2.1.1), guarded so a keypress that started inside a cell is left alone.

A member whose engine feature is missing is **inert and dev-warns** (`rowClick="select"` with no
`selection`, `rowClick="expand"` with no `expansion`); `expand` on a **leaf** row is inert too, and
offers no pointer cursor, because that row has nothing to disclose.

Under `rowClick="select"` the selection cell stops swallowing clicks — the row is the target, so a
dead strip of gutter padding would be wrong — and the guard moves onto the control itself, so one
click on the checkbox commits exactly once.

## Row actions

`rowActions` **is** the resolver — `(row) => readonly RowActionSlot[]`, with no wrapper object,
because there are no options left to hold. It is a function of the row, so an action can name what it
operates on. The table injects and right-aligns the trailing cell, and a click inside it never
reaches `rowClick`.

**Presentation belongs to the slot, not the column.** Every slot carries a required `display`, so a
single row can mix all three:

```tsx
<Table
  table={table}
  rowActions={(r) => [
    { display: "icon", label: "Edit", icon: <Pencil />, onClick: () => edit(r) },
    { display: "icon", label: "Duplicate", icon: <Copy />, onClick: () => duplicate(r) },
    { display: "link", label: "View profile", href: `/members/${r.id}` },
    {
      display: "menu",
      items: [
        { label: "Resend invite", onClick: () => invite(r) },
        { separator: true },
        { label: "Delete", color: "error", onClick: () => remove(r), confirm: { title: `Delete ${r.name}?`, confirmLabel: "Delete" } },
      ],
    },
  ]}
/>
```

| `display` | renders                                             | notes                                                        |
| --------- | --------------------------------------------------- | ------------------------------------------------------------ |
| `icon`    | `<ButtonUtility variant="tertiary">` with a tooltip | `icon` is **required** — it IS the button                    |
| `link`    | `<Button variant="link">`                           | the label carries it; `icon` is optional and renders leading |
| `menu`    | one ⋮ `<DropdownMenu>`                              | `items` are `RowMenuItem`s; may sit anywhere in the array    |

This replaces a container-level `variant` (`icons` · `links` · `menu`), which made presentation a
property of the COLUMN — so every action in every row rendered the same way and `icon · icon · link ·
menu` was unexpressible.

### `display` is required, and has no default

The old `variant` could afford one: it sat on the container and named the whole column at a glance.
Here the word appears once per slot, and an omitted one makes the array read `? · ? · link · menu` —
the reader has to know the default to reconstruct the row. One slot, one spelling. It also makes a
mistyped member fail with the branch **named** (`"icons"` is not `"icon"`) rather than falling into a
default branch and then erroring about a missing `icon`, which points at the wrong prop.

**On an `icon` slot the `icon` is required** — a type error, not a dev-warn. The glyph IS the button,
so an icon-less one is a blank 32px square: a real defect, found with the whole Table page's actions
column rendering invisible.

```tsx
// ✗ a type error — nothing would be visible to click
{ display: "icon", label: "Edit", onClick: edit }

// ✓
{ display: "icon", label: "Edit", icon: <Pencil />, onClick: edit }
```

### A link or a click, never a confirmed link

```tsx
// a click — optionally routed through the table's ONE shared confirmation dialog
{ display: "icon", label: "Delete", icon: <Trash2 />, color: "error", onClick: () => remove(row),
  confirm: { title: `Delete ${row.name}?`, confirmLabel: "Delete", cancelLabel: "Keep" } }

// a link — renders a real <a>, so ⌘-click, middle-click and "copy link address" all work.
// `onClick` may ride along for analytics; it fires and the browser still navigates.
{ display: "link", label: "Open", href: `/members/${row.id}` }

// ✗ a type error. A confirm is a JavaScript gate and the browser follows a link before any gate
//   can run, so the combination is unrepresentable (house rule §4, same construction as
//   `RowExpansion`). To guard a destination, navigate from inside the `onClick`.
{ display: "link", label: "Open", href: "/x", confirm: { title: "Sure?" } }
```

`disabled` wins over `href` in both inline presentations: `<a>` has no disabled state, so dropping the
href is what actually makes the action inert rather than merely grey.

The confirm object is `{ title, description?, confirmLabel?, cancelLabel? }`. **`confirmLabel` is per
action** — the verb belongs to the deed ("Delete", "Revoke") — while **`cancelLabel` defaults to the
`table.cancel` label**, because "stop" is one word for a whole app. Declare it once on the provider and
no action repeats it:

```tsx
<JenosizeUIProvider labels={{ table: { cancel: "ยกเลิก" } }}>
```

### `disabledReason` — why an action is unavailable

`disabled` says an action cannot be used; `disabledReason` says why, and **only the library can render
it**. A disabled control emits no pointer events, so an explanation has to hang off a focusable
wrapper — and `Table` builds the trigger itself, so a page never holds an element to wrap. (The same
page CAN explain a disabled `Button`, because it owns that one. That asymmetry is the whole argument.)

```tsx
rowActions={(row) => [
  { display: "icon", label: "Delete", icon: <Trash2 />, disabled: !canManage, disabledReason: t("No permission to manage"), onClick: () => remove(row) },
]}
```

It renders per presentation, because a tooltip is not available in all three:

| slot                  | how the reason shows                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `icon` · `link`       | a `<Tooltip>` on a focusable wrapper the cell owns — `tabIndex={0}`, because a disabled control leaves the tab order and would take its reason with it |
| `menu` (a row)        | supporting text under the row's label; a popover anchored inside an open popover is its own problem                                                    |
| `menu` (the ⋮ itself) | the trigger's own tooltip + wrapper, and no menu is mounted at all — it could never open                                                               |

In every case the reason joins the control's **accessible name**, so it is announced without a hover.
Ignored unless `disabled`.

### `color` tints the glyph, and now in every presentation

`color` is the library's six-tone `SemanticColor` axis — the same prop, spelled the same way, that
`Button`, `Badge` and `Callout` take. On a `link` slot it IS the Button's `color`, in
a menu it maps to the row's `destructive` variant, and on an `icon` slot it is
`<ButtonUtility color>` — the **glyph**, while `variant="tertiary"` keeps the box a ghost. A
destructive row action is therefore a ghost button with a red mark, never a red button.

The icon path used to drop the colour on the floor (`ButtonUtility` had no colour axis at all), so the one
action the three presentations disagreed about was the destructive one. Note the token families
differ and that is correct: an icon is non-text foreground (`text-fg-error-primary`), a menu row is
type (`text-error-primary`). They carry the same value in light and diverge in dark — house rule §7.

### A `menu` slot takes DropdownMenu's whole vocabulary

A `menu` slot renders through the library's own `<DropdownMenu>`, so its items are **DropdownMenu's
items** — at least, and not less. `RowMenuItem` substitutes `RowAction` for DropdownMenu's action row
and reuses the rest:

```tsx
{ display: "menu", items: [
    { group: "Manage", items: [                      // a titled cluster
      { label: "Edit", icon: <Pencil />, onClick: () => edit(r) },
      { label: "Duplicate", icon: <Copy />, onClick: () => duplicate(r) },
    ] },
    { separator: true },                             // a rule
    { label: "Move to", icon: <FolderInput />, items: [   // a submenu — a label WITH items
      { label: "Archive", onClick: () => archive(r) },
    ] },
    { type: "checkbox", label: "Pinned", defaultChecked: false },   // a toggle row
    { separator: true },
    { label: "Delete", color: "error", onClick: () => remove(r),     // still a row ACTION
      confirm: { title: `Delete ${r.name}?`, confirmLabel: "Delete" } },
  ] }
```

- `{ separator: true }`, `checkbox` and `radio` rows are DropdownMenu's own types, **passed through
  untouched** — there is no row-action semantics to add to them.
- `group` and `submenu` are re-declared rather than reused, because their `items` recurse into
  `RowMenuItem` and **not** `DropdownMenuItem`: a `confirm`-guarded Delete nested one level down
  still routes through the table's one shared dialog. The submenu's icon slot is spelled `icon`, like
  `RowAction.icon`, so one array is written in one vocabulary.
- These kinds belong to the **menu only**. A separator is meaningless as a top-level slot, so
  `RowActionSlot` rejects one.
- **A menu is not an action**, so the slot closes `onClick`, `href`, `confirm`, `color` and `icon` off
  with `never` rather than merely omitting them. A trigger that both opens a menu and does something
  else is two controls; a JavaScript gate on opening a popup gates nothing; a red ⋮ mislabels a menu
  whose rows are mixed; and the ⋮ is the component's own fixed glyph (§4) — in a mixed row it is also
  the one mark that says "this slot is a menu and the others are actions". The `never`s are load-
  bearing because an object literal **loses its freshness** on the way out of the resolver, so
  TypeScript's excess-property rule never sees these slots; only a genuine conflict bites. (The same
  reason both inline members declare `items?: never`: without it, a menu slot left spelled
  `display: "link"` would type-check and render a lone link while the whole menu vanished.)
- The trigger is named **"Row actions"** by default; `label` overrides it. It is a bare `aria-label`
  rather than a tooltip, because a `<Tooltip>` wrapper between `Menu.Trigger` and the button absorbs
  the `aria-haspopup`/`aria-expanded` the trigger needs.
- `items: []` renders **no slot at all**; `disabled` keeps the trigger in place so the column's right
  edge does not jitter row to row.

The popup is **content-width**, so a three-row menu hugs its rows instead of sitting at a fixed
248px — see `docs/components/dropdown-menu.md`.

### No `max`, and no auto-overflow

There is no cap and nothing collapses on its own: in a table the **row** is the overflow mechanism,
and the cell renders exactly the slots you wrote. To collapse actions, write the ⋮ yourself as a
`menu` slot — that also puts you in charge of where it sits.

The prop this replaces was not merely unused, it was wrong. `max` defaulted to **3** and
`slice(0, max - 1)` kept the HEAD, so a four-action row rendered its first two inline and swallowed
everything from index 2 into a ⋮ nobody asked for. The action that vanished was the LAST one — by
convention the trailing `color: "error"` Delete. A destructive action silently relocating into a menu
is the opposite of what a cap is for.

**The icon controls are `<ButtonUtility variant="tertiary">`** — ghosts, and the affordance answers
the **glyph**: the wash appears under the pointer, on the button itself. A row-hover reveal (a
`group/row` box on every action in the row) was built and rejected: every row the pointer crosses
lighting up its controls is louder than the data, and it says nothing about which control you are
on.

**A click on an action never reaches `rowClick`.** The actions cell stops propagation, so an ✎ on a
`rowClick="select"` table edits without selecting, and on a function member it does not open the
record behind its own menu. Asserted for every presentation.

> **Known gap — card mode.** Under `responsive="cards"` the same cell renders inside a `<ul>/<li>`,
> where a bare "Edit" on 25 rows announces 25 identical controls (the problem `FileList` solves with a
> row-disambiguated `aria-label`). In table mode the `<td>`/`<tr>` already carry that context, and the
> table has no human-readable row name to build a disambiguator from — fixing it needs a
> `rowLabel?: (row) => string` on `TableProps`. Deliberately deferred to its own change.

## Expansion — one prop, two modes

**A tree is not a separate feature.** There is no `children` option, no `childrenKey`, and no
`getSubRows` — `expansion` on `useTable()` is the whole channel. If you know TanStack, this **is**
`getSubRows`, fused with the detail-panel case:

```tsx
// a tree: the field can be called anything — the library never looks for `children` on your row
useTable({ rows, columns, getRowId, expansion: (r) => (r.subTeams?.length ? { children: r.subTeams } : null) });

// a panel under the row — the SAME option, the other mode
useTable({ rows, columns, getRowId, expansion: (r) => ({ detail: <OrderLines orderId={r.id} /> }) });

// a leaf: no chevron, not expandable
useTable({ rows, columns, getRowId, expansion: (r) => null });
```

It lives on the hook, not on `<Table>`, because it is **engine config**: it decides the row model
(which rows exist at all), not just what the disclosure looks like.

They are one option because a row expands into **either** children **or** a panel, never both: same
chevron, same `expanded` set, same `aria-expanded`. Two props could express the contradiction and
would need a dev-warning to police it; the return type makes it unrepresentable instead
(`{ children, detail?: never } | { detail, children?: never }` — house rule §4, _mutually exclusive
⇒ ONE union_). The cost is the wrapper object on the common tree case, paid deliberately.

Child rows are the **same `Row` type** as their parents — they render through the same `columns`.

### Lazy children (fetched on expand)

Three rules, and the demo that exercises all of them is the **Lazy tree** story on the playground page:

1. **The answer must arrive as new `rows`.** Sub-rows are derived when the core row model is built,
   which is memoized on `rows` **identity**. A resolver that reads a cache it closes over keeps
   serving its first answer forever — the row stays on "Loading…" with no error anywhere. So keep
   the tree in state and patch the node; `expansion` stays a pure function of the row.
2. **A branch that resolves to zero children renders as a LEAF** — no chevron, nothing to click. An
   unfetched node therefore expands into **one placeholder row** of the same `Row` type
   (`{ id: "eng:loading", placeholder: "loading" }`), and its `cell` renders the spinner / retry /
   "nothing here" where a value would go. Placeholder rows are ordinary rows to everything else, so
   a table with sorting or search owes them sane values or a `disabledRows` exclusion.
3. **The fetch hangs off `onExpandedChange`.** Expansion is engine state, so the hook is where you
   watch it. `onExpandedChange` receives the **whole** expanded set (not a delta) and fires on
   collapse too, so the handler must skip nodes that have already answered — that check _is_ the
   cache.

A **detail panel** needs none of this: it is mounted only while its row is open, so a plain effect
inside the panel is the lazy trigger. The mirror-image trade-off is that collapsing unmounts it, so
re-opening re-fetches unless the cache lives outside the panel.

## Data modes

Uncontrolled by default — client-side sort, filter, paginate and select with no wiring beyond the
hook call.

```tsx
// server-side: we apply nothing, you receive the intent
const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  manual: true,
  paginate: {
    rowCount: total, // the FILTERED total, or the page count is a lie
    page,
    onPageChange: setPage,
  },
  sort,
  onSortChange: setSort,
  query,
  onQueryChange: setQuery,
  filters,
  onFiltersChange: setFilters,
});

<Table table={table} toolbar={{ search: true }} pagination />;
```

All four intents emit the same way, so a toolbar control is a request like a header click is. Two
things a server-side table owes that a client-side one does not:

- **`rowCount` is the filtered total.** It is what the pager divides, so recompute it per request —
  a constant here strands the user on pages that no longer exist (the clamp then fires
  `onPageChange`, which is the symptom, not the bug).
- **A facet must declare its `options`.** Omitted, the control derives its list and counts from the
  rows the engine holds — under `manual` that is only the page just fetched, so the dropdown offers
  whatever those rows happened to contain. The vocabulary belongs to the server; pass it explicitly.
  (Counts still render only for values present locally.)

`onFiltersChange` hands you the whole next filter object rather than the one key that changed,
because that object is what a query string is built from. Never pair it with a `setPage(1)` of your
own — invariant 1 below already emitted page 1 through `onPageChange`.

Note the split, and that neither prop answers the other's question: `paginate` (hook) decides whether
rows are **sliced** and holds the page state; `pagination` (view) decides how the **footer looks**.
Presence follows the engine — a table that is currently hiding rows shows its pager regardless, so
rows can never go unreachable — and `pagination={false}` is the one way to suppress it.

`useTable` owns these invariants either way, and they are unit-tested without rendering:

1. filter / query / pageSize change → **page resets to 1**
2. sort change → **page is preserved** (re-ordering is not re-scoping)
3. the filtered set shrinks → **page clamps**, floor 1, never a blank grid
4. filter / query change → **selection clears**
5. select-all means **this page**, with an explicit "Select all N" escalation

### What survives, and what that means for `bulkActions` {#selection-scope}

Invariant 4 is about **scope**, and only a filter or a query changes it — the set behind the table is
replaced, so ids picked out of the old one may describe rows that no longer match. A **page** change
does not: it moves a window over the same set, exactly as a **sort** re-orders it. Both keep the
selection.

|                      | Page      | Selection   |
| -------------------- | --------- | ----------- |
| turn the page        | moves     | **kept**    |
| change the page size | → 1       | **kept**    |
| sort                 | preserved | **kept**    |
| filter / search      | → 1       | **cleared** |

So a selected row can be off-screen, and `bulkActions[].onClick` can receive ids the user cannot
currently see. That is the point — the escalation right above it, "Select all 240", exists to select
across pages, and clearing on a page turn used to throw all 240 away on the next click. The bulk bar
says so rather than implying it: it reads `12 selected · 3 on this page` whenever the two differ.
Nothing is hidden from the caller either — `table.selection` is the whole id set, always.

**"Select all N" is client-side only.** Under `manual` the engine holds the page the server sent and
cannot name the other 230, so the link is withheld and a fully-ticked page reports
`selectionState: "page"` rather than `"all"`. If you need "everything matching this filter" against a
server, that is a flag of your own to send with the request — the id set cannot express it.

### Debouncing the search {#search-debounce}

The search box is the one intent you must not emit per keystroke — under `manual` each one is a
round-trip. `searchDebounce` splits the query into the two values that were always hiding inside it:

| Value                | Moves             | Who reads it                                                                            |
| -------------------- | ----------------- | --------------------------------------------------------------------------------------- |
| `table.query`        | every keystroke   | the search input (and `onQueryChange`, so a controlled table can feed it straight back) |
| `table.appliedQuery` | once typing stops | the engine's filter — and **your fetch**                                                |

```tsx
const table = useTable({
  rows: received.rows,
  columns,
  getRowId: (r) => r.id,
  manual: true,
  paginate: { rowCount: received.total, page, onPageChange: setPage },
  query,
  onQueryChange: setQuery,
  searchDebounce: 300,
});

// Key the request on appliedQuery, NOT query — that substitution is the whole feature.
React.useEffect(() => {
  const controller = new AbortController();
  fetchMembers({ query: table.appliedQuery, page }, controller.signal).then(setReceived);
  return () => controller.abort();
}, [table.appliedQuery, page]);
```

Four decisions worth knowing, because each one is a bug if you build this by hand:

- **The lag is on the applied value, never on the emission.** A controlled table feeds `query` back
  from `onQueryChange`; debouncing that callback would freeze the input and drop characters. So the
  toolbar needs no knowledge of this prop at all — the input is live, the work is late.
- **Clearing is exempt.** An empty query applies on the same tick, because a Clear button that leaves
  the narrowed rows up for another 300ms reads as broken, and restoring the full set costs nothing.
- **Invariant 1 rides the applied edge.** Search from page 5 and you stay on page 5 until the query
  lands. Resetting on the keystroke would jump the pager before the rows moved — and under `manual`
  it emits a page-1 request keyed to the query the user is still replacing, so one search costs two
  round-trips.
- **`0` (the default) is fully synchronous.** `appliedQuery` _is_ `query`, with no timer and no extra
  render, so client-side tables are unaffected. They rarely need this: filtering is synchronous and
  `globalFilterFn` reads one column per call rather than re-sweeping all of them.

`Combobox` carries the same prop under the same name, where the lag lands on `onInputChange` instead
(it owns its input value, so there is nothing to freeze).

## Tokens used

- `bg-primary` (shell, cells) · `bg-secondary` (header row, hover, detail panel, stripes) ·
  `bg-tertiary` (skeleton bars, striped-row hover) · `bg-ghost-hover` (row-action icon hover) ·
  `bg-brand-primary` (selected row, bulk bar)
- `text-primary` · `text-tertiary` (cells) · `text-fg-quaternary` (header labels, sort glyphs)
- `border-secondary` (dividers, card header/footer rules) · `ring-secondary` (shell hairline)
- `outline-focus-ring` (focus) · `shadow-xs` (shell)

## Accessibility

- A real `<table>` with `<thead>`/`<tbody>`, `scope="col"` headers and an optional `sr-only`
  `<caption>` — the primitive gives us the semantics; we only style it.
- Sortable headers are real `<button>`s and the `<th>` carries `aria-sort`.
- Selection controls are labelled per row; the select-all reports `mixed` for a partial page.
- A tree stays a plain `<table>` and describes itself with `aria-expanded` + `aria-level`. It
  deliberately does NOT claim `role="treegrid"`: that role promises **two-dimensional** navigation —
  cell by cell, across columns — which this component does not implement (row navigation, below, is
  one-dimensional), and swapping the role mid-interaction made assistive tech rebuild its table model
  and lose the user's cursor.
- The disclosure lives in the first cell of a tree, so chevron and label indent together; a table
  with only `detail` panels keeps a leading chevron gutter instead.
- The bulk-bar count is `aria-live="polite"`, and `Escape` clears the selection from anywhere.
- The card-stack path emits a real `<ul>`/`<li>` list — a `<table>` cannot become cards without
  `display:block` on `tr`/`td`, which would destroy the accessibility tree.

### Keyboard

Rows are navigable whenever a row is a **control** — that is, whenever `selection` is on or `rowClick`
is a function. Everything here is `Table`'s to provide: it renders the `<tr>`s, so no page can put a
tabindex on one, own the focus order, or bind a key to it.

| key             | what it does                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| `Tab`           | enters the body — **one** stop for the whole table, not one per row (roving tabindex)                 |
| `↓` / `↑`       | move between rows. Clamped at both ends, never wrapped                                                |
| `Home` / `End`  | first / last row                                                                                      |
| `Space`         | toggle the focused row's selection. Falls through to `Enter`'s action when there is nothing to select |
| `Enter`         | run a function `rowClick`                                                                             |
| `Shift`+`↓`/`↑` | extend the selection from the anchor — the row you last landed on deliberately                        |
| `Shift`+click   | the same range, by pointer. Does **not** also fire `rowClick`                                         |
| `Escape`        | clear the selection, from anywhere in the table                                                       |

Four things worth knowing, each of which was a decision:

- **The tab stop rovers.** Exactly one row carries `tabIndex={0}` and the rest `-1`. A stop per row
  would be 50 stops on a 50-row page, each repeating the checkbox already inside it — which is the
  rule that kept rows unfocusable before this existed. Roving keeps the count at one and still lets the
  arrows reach every row.
- **The active row is tracked by ID, not index.** Sorting, filtering and paging all reorder the array
  underneath it. When that row leaves the view the stop falls back to the first row, so a table can
  never end up with no way in.
- **`Shift` extends from a fixed anchor**, so a second `Shift`+`↓` grows one range instead of starting
  a new one. It is additive: three scattered rows already ticked plus a swept block is four groups, not
  one — because Shift means extend, not replace.
- **A disabled row still takes the arrows** but ignores `Space`. Skipping it entirely would make the
  arrow path depend on data the user cannot see; swallowing the key stops the page scrolling, which
  would read as the table having lost focus.

The engine call behind the range is `table.selectRange(fromId, toId)` — additive, ordered by what is
on screen rather than by the source array, and inert outside `selection: "multiple"`.

## Fixed by design (what we deliberately do NOT expose)

- **No self-managed mode.** `<Table>` takes no `rows`/`columns`/`getRowId`/`expansion`/`manual` of
  its own — a table has exactly ONE state owner, the same rule `const [form, Form] = useForm()`
  holds. Two channels meant four props were silently dead whenever `table` was passed, and a second
  `getRowId` could disagree with the one driving selection. See `docs/api-policy.md` § one state
  owner, enforced by `pnpm state:check`.
- **No compound parts.** No `Table.Row` / `.Cell` / `.Header`. `cell` / `expansion` /
  `rowActions` are functions of **data → node**; they decide what a cell _says_, never how the
  table is _built_. See `docs/api-policy.md` § the `columns` carve-out.
- **No `renderRow` / `renderHeader` / `children` append slot**, and no per-internal `className`.
- **No multi-column sort** — it needs a sort-priority UI nothing here has earned.
- **No group-by / aggregation.** Banded headers nest exactly one level and are data, not a render path.
- **No column resizing or reordering, and no virtualisation** (yet).
- **Selecting a parent does not select its children.** Selection is a flat set of ids; "delete these
  3 rows" must not silently mean 3 + 47 descendants.
- **Expanded children do not count toward `pageSize`.** Pagination pages the _root_ rows; otherwise
  expanding a row could push its own parent off the page.
- No `as` / polymorphism.
- **Seamless: no.** A table is never placed inside an `<Input>` add-on; it has no host box to defer to.

## Do / Don't

- ✅ Give a column a `value` whenever its `cell` renders something non-primitive — sorting a column
  of `<Badge>`s by its rendered node is meaningless.
- ✅ Give a pinned column a **numeric** `width`; `sticky` cannot resolve an `auto` width into an
  offset, so `"grow"`/`"fit"` warn there exactly like an omitted width.
- ✅ Read a numeric `width` as a **ratio**. The `<table>` is `w-full` with no `table-layout`, so
  declared widths inflate by a shared factor once there is slack (220·240·120·96 rendered
  276·301·151·120 at 848px, 456·497·249·199 at 1400px — all measured).
- ❌ Don't declare numbers on the siblings of a `"grow"` column: a growing column drops them to
  their content width and the numbers are **inert** (measured identical with them, without them,
  and at values wider than the content). For several flexible columns, declare numbers on all of
  them instead and let the proportional regime share the slack — only one column can grow, and a
  second `"grow"` is silently ignored because the leftmost already claimed it.
- ✅ Read and drive the table through the instance you already hold — `table.setPage(2)`,
  `table.selection`, `table.setFilter(…)`. The invariants apply to your own controls for free.
- ✅ Extract a child component when you render several tables in a loop: each one needs its own
  `useTable()`, and a hook cannot be called inside a `.map()`.
- ❌ Don't reach for `setPage(1)` next to a `setFilter` — if that is ever needed, it is a bug in
  `useTable`, not something to patch at the call site.
- ❌ Don't use `align="end"` for text; it is for quantities, and it turns on `tabular-nums`.
