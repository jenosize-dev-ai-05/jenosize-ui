# Table

> A data table: `columns` describe the shape, `rows` are your own objects — with the state invariants everyone gets wrong handled once.

- **Status:** ready
- **Primitive:** [TanStack Table v8](https://tanstack.com/table) via our own `useTable()` — the only
  mature headless table engine, and Base UI has no table primitive. It is **completely hidden**: no
  `ColumnDef`, `Row<T>`, `flexRender` or `get*RowModel` appears in any public type, exactly as
  `useForm` hides react-hook-form.
- **Import:** `import { Table, useTable } from "jenosizeui"`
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

```tsx
import { Table } from "jenosizeui";

const rows = [
  { id: "1", name: "Olivia Rhye", email: "olivia@untitledui.com", status: "active", seats: 4 },
  { id: "2", name: "Phoenix Baker", email: "phoenix@untitledui.com", status: "invited", seats: 2 },
];

<Table
  rows={rows}
  getRowId={(r) => r.id}
  title="Team members"
  badge={rows.length}
  selection="multiple"
  toolbar={{ search: { placeholder: "Search members" }, columnVisibility: true }}
  bulkActions={[{ label: "Archive", onClick: (ids) => archive(ids) }]}
  pagination
  columns={[
    { key: "name", header: "Name", sortable: true, grow: true },
    { key: "status", header: "Status", filter: { kind: "facet" }, cell: (r) => <Badge>{r.status}</Badge> },
    { key: "seats", header: "Seats", sortable: true, align: "end" },
  ]}
  rowActions={{
    variant: "icons",
    items: (r) => [
      { label: "Edit", onClick: () => edit(r) },
      { label: "Delete", tone: "error", onClick: () => remove(r), confirm: { title: `Delete ${r.name}?` } },
    ],
  }}
/>;
```

Server-side is the same component with `manual` and a shared `useTable()` — see
[Data modes](#data-modes).

## Props

### `Table`

| Prop              | Type                               | Default             | Description                                                                                                                                                                      |
| ----------------- | ---------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`            | `readonly Row[]`                   | —                   | Your own objects. Not `Option`s — a table's rows have no `value`/`label`.                                                                                                        |
| `columns`         | `TableColumns<Row, K>`             | —                   | Leaf columns, optionally wrapped one level deep in `{ header, columns }` bands.                                                                                                  |
| `getRowId`        | `(row: Row) => string`             | —                   | Stable identity — drives selection, expansion and React keys.                                                                                                                    |
| `size`            | `"sm" \| "md"`                     | `"md"`              | `sm` = 36px header / 56px rows · `md` = 44 / 72.                                                                                                                                 |
| `treatment`       | `"divided" \| "striped"`           | `"divided"`         | Hairline dividers, or alternating fills.                                                                                                                                         |
| `title`           | `React.ReactNode`                  | —                   | Card header heading.                                                                                                                                                             |
| `badge`           | `React.ReactNode`                  | —                   | A count chip beside the title. A bare string/number is wrapped in a `<Badge>`.                                                                                                   |
| `description`     | `React.ReactNode`                  | —                   | Card header supporting line.                                                                                                                                                     |
| `headerActions`   | `React.ReactNode`                  | —                   | Trailing slot in the card header — Export, New…                                                                                                                                  |
| `caption`         | `string`                           | —                   | Accessible caption, rendered visually hidden.                                                                                                                                    |
| `selection`       | `"none" \| "single" \| "multiple"` | `"none"`            | `multiple` → checkbox column + select-all; `single` → radios, **no** select-all.                                                                                                 |
| `rowActions`      | `RowActions<Row>`                  | —                   | `{ variant, items: (row) => RowAction[], max? }`. Table injects and aligns the trailing cell.                                                                                    |
| `onRowClick`      | `(row: Row) => void`               | —                   | Makes the whole row clickable. Controls inside cells stop propagation.                                                                                                           |
| `disabledRows`    | `(row: Row) => boolean`            | —                   | Fades and disables a row's content (never its box — that would fade the focus ring).                                                                                             |
| `expansion`       | `ExpansionResolver<Row>`           | —                   | Per row: `{ children }` for a tree branch, `{ detail }` for a panel, `null` for a leaf.                                                                                          |
| `toolbar`         | `TableToolbar`                     | —                   | `{ search?, columnVisibility?, actions? }`. Filters come from the **columns**, not from here.                                                                                    |
| `bulkActions`     | `readonly BulkAction[]`            | —                   | Replaces the toolbar in place while rows are selected.                                                                                                                           |
| `pagination`      | `boolean \| PaginationVariant`     | `false`             | Renders a `<Pagination>` footer; a string picks the variant.                                                                                                                     |
| `pageSizeOptions` | `readonly number[]`                | `[10, 25, 50, 100]` | Rows-per-page choices in that footer. Set it whenever `defaultPageSize` is not one of the defaults — otherwise the select renders no matching option and reads the wrong number. |
| `loading`         | `boolean`                          | `false`             | Skeleton rows. The header, toolbar and footer stay mounted.                                                                                                                      |
| `loadingRows`     | `number`                           | `5`                 | How many skeleton rows to draw.                                                                                                                                                  |
| `empty`           | `React.ReactNode`                  | —                   | Replaces the default empty `<Callout>`.                                                                                                                                          |
| `error`           | `React.ReactNode`                  | —                   | Replaces the body. A string becomes an error-tone `<Callout>`.                                                                                                                   |
| `onRetry`         | `() => void`                       | —                   | Adds a "Try again" action to the error state.                                                                                                                                    |
| `stickyHeader`    | `boolean`                          | `false`             | Freezes the header inside the scroller. Needs `maxHeight` to mean anything.                                                                                                      |
| `maxHeight`       | `number`                           | —                   | Scroller height in CSS pixels.                                                                                                                                                   |
| `responsive`      | `"scroll" \| "cards"`              | `"scroll"`          | `cards` re-renders each row as a stacked label/value card below `md`.                                                                                                            |
| `table`           | `UseTableResult<Row, K>`           | —                   | Share a `useTable()` instance. Omit and the table creates and owns one.                                                                                                          |
| `defaultSort`     | `TableSort<K>`                     | —                   | Initial sort when uncontrolled.                                                                                                                                                  |
| `defaultPageSize` | `number`                           | `10`                | Initial page size when uncontrolled.                                                                                                                                             |
| `manual`          | `boolean`                          | `false`             | Server-side: render exactly the rows given and only emit intent.                                                                                                                 |
| `rowCount`        | `number`                           | —                   | Total rows behind a `manual` table, for the page count.                                                                                                                          |
| `className`       | `string`                           | —                   | Layout/spacing only, merged via `cn()`. Never restyles internals.                                                                                                                |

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
| `pin`           | `"start" \| "end"`                                                       | —            | Freezes the column against an edge. Requires `width`.                                         |
| `overflow`      | `OverflowMode`                                                           | `"truncate"` | `truncate` · `wrap` · `visible`.                                                              |
| `width`         | `number`                                                                 | —            | Fixed width in CSS pixels.                                                                    |
| `grow`          | `boolean`                                                                | `false`      | Takes the remaining space. At most one per table.                                             |
| `defaultHidden` | `boolean`                                                                | `false`      | Starts hidden; still revealable from the Columns menu.                                        |
| `hideable`      | `boolean`                                                                | `true`       | `false` keeps it out of the Columns menu entirely.                                            |
| `filter`        | `ColumnFilter<Row>`                                                      | —            | `{ kind: "facet" \| "text" \| "number" \| "dateRange" }`. Facet options + counts are derived. |
| `cardPriority`  | `"primary" \| "normal" \| "hidden"`                                      | `"normal"`   | `primary` promotes it into the card's title row; `hidden` drops it from cards only.           |

## Variants

- **`size`** — `sm` · **`md`**. Header and body pad from **one** value at each size so the columns
  line up (Untitled UI pads `<th>` `px-6` and `<td>` `px-5` at `sm`, which is 4px out — not ported).
- **`treatment`** — **`divided`** · `striped`. ONE union, never a `zebra` boolean: they are two
  answers to a single question and only one can win.
- **`selection`** — **`none`** · `single` · `multiple`.
- **`responsive`** — **`scroll`** · `cards`.
- **`rowActions.variant`** — **`icons`** · `links` · `menu`.

## States

| State                       | Treatment                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| row hover                   | `bg-bg-subtle`                                                                                           |
| row selected                | `bg-bg-brand-soft` — **deliberately not** the hover colour, so selection stays visible under the pointer |
| row disabled                | content faded to `opacity-50`; the row box is untouched so the focus ring does not fade with it          |
| header sort                 | asc → desc → none, `aria-sort` on the `<th>`, arrow rotates 180° for ascending                           |
| cell / header focus-visible | 2px `outline-ring`, inset; the row divider is suppressed underneath so the ring reads as one box         |
| loading                     | skeleton rows at the real row height; header/toolbar/footer stay mounted, `aria-busy` on the table       |
| empty                       | a `<Callout>` — three messages: "no data", "nothing matched" and, when a query was typed, one naming it  |
| error                       | error-tone `<Callout>` + optional retry                                                                  |
| pinned + clipping           | edge shadow, applied **only** while the scroller is actually clipping (`data-overflowing`)               |

## Data modes

Uncontrolled by default — client-side sort, filter, paginate and select with no wiring.

```tsx
// server-side: we apply nothing, you receive the intent
const table = useTable({
  rows,
  columns,
  getRowId: (r) => r.id,
  manual: true,
  rowCount: total,
  page,
  onPageChange: setPage,
  sort,
  onSortChange: setSort,
});

<Table table={table} rows={rows} columns={columns} getRowId={(r) => r.id} manual rowCount={total} pagination />;
```

`useTable` owns these invariants either way, and they are unit-tested without rendering:

1. filter / query / pageSize change → **page resets to 1**
2. sort change → **page is preserved** (re-ordering is not re-scoping)
3. the filtered set shrinks → **page clamps**, floor 1, never a blank grid
4. page / filter / query change → **selection clears**
5. select-all means **this page**, with an explicit "Select all N" escalation

## Tokens used

- `bg-bg` (shell, cells) · `bg-bg-subtle` (header row, hover, detail panel, stripes) ·
  `bg-bg-muted` (skeleton bars) · `bg-bg-brand-soft` (selected row, bulk bar)
- `text-fg` · `text-fg-muted` (cells) · `text-fg-quaternary` (header labels, sort glyphs)
- `border-border` (dividers, card header/footer rules) · `ring-border` (shell hairline)
- `outline-ring` (focus) · `shadow-xs` (shell)

## Accessibility

- A real `<table>` with `<thead>`/`<tbody>`, `scope="col"` headers and an optional `sr-only`
  `<caption>` — the primitive gives us the semantics; we only style it.
- Sortable headers are real `<button>`s and the `<th>` carries `aria-sort`.
- Selection controls are labelled per row; the select-all reports `mixed` for a partial page.
- A tree stays a plain `<table>` and describes itself with `aria-expanded` + `aria-level`. It
  deliberately does NOT claim `role="treegrid"`: that role promises two-dimensional arrow-key
  navigation over a roving tabindex, which this component does not implement, and swapping the role
  mid-interaction made assistive tech rebuild its table model and lose the user's cursor.
- The disclosure lives in the first cell of a tree, so chevron and label indent together; a table
  with only `detail` panels keeps a leading chevron gutter instead.
- The bulk-bar count is `aria-live="polite"`, and `Escape` clears the selection from anywhere.
- The card-stack path emits a real `<ul>`/`<li>` list — a `<table>` cannot become cards without
  `display:block` on `tr`/`td`, which would destroy the accessibility tree.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts.** No `Table.Row` / `.Cell` / `.Header`. `cell` / `expansion` /
  `rowActions.items` are functions of **data → node**; they decide what a cell _says_, never how the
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
- ✅ Give a pinned column an explicit `width`; `sticky` cannot resolve an `auto` width into an offset.
- ✅ Share one `useTable()` when your own controls drive the table, so the invariants apply to them too.
- ❌ Don't reach for `setPage(1)` next to a `setFilter` — if that is ever needed, it is a bug in
  `useTable`, not something to patch at the call site.
- ❌ Don't use `align="end"` for text; it is for quantities, and it turns on `tabular-nums`.
