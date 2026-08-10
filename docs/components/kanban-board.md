# KanbanBoard

> Work in flight across named stages — the library dictates the slot, the caller owns what a card says.

- **Status:** stable
- **Primitive:** **none — house-original** on `src/lib/drag.ts` (the shared drag layer Calendar and
  Tree already ride). Base UI ships no board primitive and `.refs/untitledui-react/` has none either,
  so there was nothing to port and nothing to sync.
- **Import:** `import { KanbanBoard, useKanban } from "jenosize-ui/kanban-board"`
- **Peer deps:** none extra.

## Anatomy

```
<KanbanBoard board={useKanban(…)}>        ← <section aria-roledescription="board">, the h-scroller
 ├─ column  <section aria-labelledby>       ← the SLOT: an `outlined` well; the cards are flat too
 │   ├─ header                              ← collapse ‹‹ · leading · title · trailing · ⋯ · +
 │   └─ <ul role="list">                    ← the cell: the v-scroller and the drop target
 │       ├─ <li data-kanban-card>           ← the card SHELL; `board.card(item)` fills it
 │       ├─ <li aria-hidden>                ← the 2px drop indicator, a SIBLING of the cards
 │       └─ <li><button>Load more</button>  ← the loader, and the observer's sentinel
 ├─ collapsed column → the same <section>, a rail: ›› · vertical title · trailing
 │       (only where the column declared `collapsible: true` — collapse is opt-in)
 ├─ ghost   <div class="fixed rotate-2">    ← at the board root, so no overflow can clip it
 └─ <div role="status" class="sr-only">     ← one live region, mounted from the first render
```

With **swimlanes**, the column headers hoist into one board-level strip and each lane becomes a
`<section>` with a `sticky left-0` gutter; the cells below are the identical `<ul>`.

**Collapse is opt-in on both axes.** A column or lane draws its control only where it declares
`collapsible: true`; without it there is no chevron and `defaultCollapsedColumns` /
`defaultCollapsedLanes` cannot fold it either, because a declaration state could override would be a
lie. Most boards want every column readable at once, and a rail nobody asked for only hides work.

A collapsible lane's gutter is the disclosure itself — `<h3><button aria-expanded>` wrapping the
**chevron ＋ the lane name**, so the whole header is the hit target rather than a 20px chevron. The
section's `aria-labelledby` points at the title `<span>` inside that button, so the button's own
state text can never leak into the lane's accessible name. A **collapsed lane keeps its row** (still
a drop target, one count per column) but floors at the gutter's line box — 36px, not the 96px an
expanded cell needs.

**There are no public parts.** No `KanbanBoard.Column`, no `.Card`, no `children` — see
_Fixed by design_.

## Usage

```tsx
const COLUMNS = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To Do", actions: { add: { label: "Add task", onClick: (id) => open(id) } } },
  { id: "doing", title: "In Progress" },
  { id: "review", title: "For Review", emptyMessage: "Nothing waiting on a reviewer." },
] as const;

function Board({ tickets, setTickets }) {
  const board = useKanban({
    items: tickets,
    columns: COLUMNS,
    getItemId: (t) => t.id,
    getColumnId: (t) => t.status,
    getItemLabel: (t) => t.title, // the ONE string the library reads
    card: (t) => <TicketCard ticket={t} />, // DATA → NODE; never parsed
    onMove: (move) => setTickets((rows) => applyMove(rows, move)),
  });

  return <KanbanBoard aria-label="Sprint board" board={board} />;
}
```

### Who owns the data

The hook owns **state** (collapse, the drag draft, keyboard grab, per-cell paging); the caller owns
**data**. `useKanban` never mutates `items` or `columns`, never sorts, and never holds a shadow copy:
the order of `items` inside a `(column, lane)` **is** the card order, and `onMove` reports an intent
for the caller to apply. Column order is the same rule — `onColumnMove` reports, the caller reorders
the `columns` array.

### `to.index` is not `from.index` — the worked example

`KanbanPosition.index` carries two different meanings, and they differ exactly where off-by-one
lands:

|                   | Means                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `move.from.index` | the card's position in the list it is **leaving**, before removal                                          |
| `move.to.index`   | its position in the target list **after** it has been removed from its source — the `arrayMove` convention |

They agree for every cross-column move and disagree for a same-column one:

```
["A", "B", "C"]        drag A to the very end
→ { from: { index: 0 }, to: { index: 2 } }        // 2, NOT 3
```

A correct `applyMove` therefore removes first and inserts second:

```ts
function applyMove(rows, move) {
  const moving = rows.find((r) => r.id === move.id);
  const without = rows.filter((r) => r.id !== move.id);
  const target = without.filter((r) => r.status === move.to.column);
  const anchor = target[move.to.index]; // `undefined` ⇒ append
  const at = anchor === undefined ? without.length : without.indexOf(anchor);
  return without.toSpliced(at, 0, { ...moving, status: move.to.column });
}
```

### Interactive content inside a card — `data-kanban-nodrag`

The card body is yours, so it may hold buttons, links and inputs. A drag that **begins** on one of
those is ignored: the gesture belongs to your control, not to the board. The default selector is
`button, a, input, select, textarea, [contenteditable]`. For anything it misses — a custom slider, a
drop zone, a chart — mark it explicitly:

```tsx
card: (t) => (
  <>
    <p>{t.title}</p>
    <MyRatingWidget data-kanban-nodrag value={t.score} />
  </>
);
```

When the whole body is interactive, stop patching the selector and move the gesture instead:
`handle="grip"` takes the drag off the card and puts it on a grip the card draws, in the rail left of
your node. It is Tree's `reorder.handle` vocabulary, member for member.

```tsx
<KanbanBoard aria-label="Sprint board" board={board} handle="grip" />
```

Nothing about the **keyboard** changes: the card keeps its tab stop and its space/enter grab under
both members, because a grip is a pointer affordance. A disabled card still draws one, greyed and
inert — the rail is a column, and one that appears per card would stair-step every title in the
column.

**It governs both drag axes.** With `columnReorder` on, `handle="grip"` also moves the column gesture
onto a grip at the head of the column header, and the header itself stops dragging — `handle` is a
statement about the board's gesture model, and a board that drags its cards from a grip but its
columns from anywhere would answer the same press two ways. The header keeps its tab stop and its
`Alt`＋arrow move under both members, and no grip is drawn there when the column axis is off.

### Infinite scroll

`paging` is the caller's fetch, per cell. The hook holds **no** fetched cards: `loadMore` resolves
once you have appended them to `items`.

```tsx
paging: {
  hasMore: (cell) => cursors[cell.column] != null,
  loadMore: async (cell) => setTickets((rows) => [...rows, ...(await fetchPage(cell))]),
  total: (cell) => serverTotals[cell.column],   // what `count()`/`columnCount()` resolve first
}
```

Reject to mark the cell failed; the loader row becomes a retry and the rejection never reaches
render. `retryLoad` is the only way out of a failure — a re-scroll past a broken endpoint will not
silently spend another request.

### Counts and capacity — both are yours

**The header draws no count.** It used to ship a built-in chip fed by `board.count()`, plus a
`wipLimit` that rewrote it as `2/3` in amber and refused cross-column drops into a full column. Both
are gone: the board was choosing what a header _says_ while this component's whole thesis is that the
caller owns exactly that — and a cap the board enforces but never shows is a silent refusal, which
reads as a broken drag.

A count is a node in `trailing`, tallied from **your own rows**. `columns` is an _input_ to
`useKanban`, so `board` is still in its temporal dead zone while the node is built —
`trailing: <Badge>{board.count(…)}</Badge>` throws a `ReferenceError` on first render.

```tsx
const CAP = { doing: 2 };

const counts = React.useMemo(() => {
  const n = {};
  for (const t of tickets) n[t.status] = (n[t.status] ?? 0) + 1;
  return n;
}, [tickets]);

const columns = React.useMemo(
  () =>
    STAGES.map((c) => {
      const full = CAP[c.id] !== undefined && (counts[c.id] ?? 0) >= CAP[c.id];
      return {
        ...c,
        // The tint is yours — the slot sets geometry only. Over capacity is a STATE, not an error.
        trailing: (
          <span className={full ? "text-warning-primary" : undefined}>
            <Badge seamless shape="pill" size="sm">
              {CAP[c.id] === undefined ? (counts[c.id] ?? 0) : `${counts[c.id] ?? 0}/${CAP[c.id]}`}
            </Badge>
          </span>
        ),
      };
    }),
  [counts]
);

const board = useKanban({
  items: tickets,
  columns,
  // `: boolean` is REQUIRED, not style: `canMove` is deferred (so `board` IS assigned by the time a
  // drag calls it), but TS still has to infer `board` from an initializer that mentions `board`, and
  // without the annotation that cycle fails as TS7022 + TS7023.
  canMove: (m): boolean => m.from.column === m.to.column || board.columnCount(m.to.column) < (CAP[m.to.column] ?? Infinity),
  // …
});
```

Two things that are not optional. **The same-column escape** — an intra-column reorder does not
change the count, so refusing one makes a full column unsortable. And **`seamless`** on the chip: it
drops the badge's colour _and its vertical box_, so the node inherits the header's text colour (which
is what lets the wrapper above tint it) and cannot push the header's height.

`board.count(cell)` / `board.columnCount(column)` stay public for everything evaluated **after** the
hook returns — `canMove`, a toolbar, a sibling component. They are also the only place `paging.total`
is resolved ahead of the rows actually loaded, so a **paged** board should cap on `columnCount` rather
than on a tally of the page it happens to hold.

## The surfaces — the column's and the card's

`surface` **is `<Card>`'s variant union, derived from it** — `type KanbanSurface = SurfaceVariant |
"plain"`, and `COLUMN_SURFACE` spreads the same `SURFACE_VARIANT` map Card renders from. A fourth Card
variant becomes a column surface with no edit here, and there is one vocabulary for both.

| Member     | The column                                       | Reach for it when                                                       |
| ---------- | ------------------------------------------------ | ----------------------------------------------------------------------- |
| `elevated` | a raised panel — `bg-primary_alt` ＋ `shadow-sm` | the board sits on a sunken or tinted page and should lift off it        |
| `outlined` | flush with the page, hairline edge _(default)_   | the board owns the page                                                 |
| `subtle`   | a sunken well — gray in light, black in dark     | you want the columns to recede and the cards to read as objects in them |
| `plain`    | no fill, no edge                                 | the board sits in a panel that already draws an edge                    |

```tsx
<Card padding="md" variant="outlined">
  <KanbanBoard aria-label="Pipeline" board={board} surface="plain" />
</Card>
```

**`outlined` is the default rather than Card's own `elevated`** because a column is a named region
holding objects, not a panel that lifts off the page. Note what `elevated` does to the cards, which
default to the same flat member and would then share its fill exactly: a board that lifts its columns
should sink its cards (`cardSurface="subtle"`) in the same breath.

**A `<Card>` element cannot _be_ the column**, which is why this is a prop and not composition: the
column is a `<section aria-labelledby>` carrying a ref, drag handlers, `data-kanban-*` and a
`flex-col` header/scroller split, while `<Card>` is a `<div>` with no polymorphism and a padding model
of its own. The column takes Card's recipe — the same constant, not a copy — exactly as `<Table>`'s
shell does.

Two things the prop deliberately does **not** change:

- **The geometry and the cards.** Same widths, same padding, same corner, same cards. The prop names
  the surface it sets, so it may not also move the layout (AGENTS §4) — a board keeps its grid when
  you toggle it, and the cards answer to `cardSurface` alone.
- **A collapsed column.** The rail keeps the `outlined` well under every member. `plain` removes a
  _container_, and a rail is not one — it holds no cards, so with no box the only thing saying a
  column is folded there would be a rotated string floating in the strip.

### The card's own surface

`cardSurface` is the **same union minus `plain`** — `type KanbanCardSurface = SurfaceVariant`, and
`CARD_SURFACE` **is** `SURFACE_VARIANT` rather than a spread of it, because a card adds no member of
its own.

| Member     | The card                                 | Reach for it when                                            |
| ---------- | ---------------------------------------- | ------------------------------------------------------------ |
| `outlined` | flat, hairline edge _(default)_          | the shipped board — flat throughout, no shadow anywhere      |
| `elevated` | raised — `bg-primary_alt` ＋ `shadow-sm` | a card should read as an object sitting above its column     |
| `subtle`   | recedes — gray in light, black in dark   | the column is `elevated`, so the cards must go the other way |

**There is no `plain`, and that is a type-level refusal, not an omission.** A column may recede to
nothing because it is a REGION whose header still names it; a card may not, because the card IS the
drag object, the drop target and the tab stop — a plain one would be a `cursor-grab` on a shape
nothing paints. `<KanbanBoard cardSurface="plain">` does not compile.

**The default MATCHES `surface`'s**, and that is deliberate: an untouched board is flat throughout —
two hairlines, no shadow anywhere, the card's 1px edge doing the whole separation (in light both boxes
are `#FFF`; in dark both are gray-950). It is a departure from the surface table's own advice, which
pairs an `elevated` object with an `outlined` host. To bring the object reading back, move **one** of
the two:

| `surface`  | `cardSurface` | Reads as                                                              |
| ---------- | ------------- | --------------------------------------------------------------------- |
| `outlined` | `outlined`    | **the default** — flat throughout, separated by hairlines             |
| `outlined` | `elevated`    | cards lift off a flush column — the surface table's canonical pairing |
| `subtle`   | `outlined`    | flat cards dropped into a well; still no shadow                       |
| `subtle`   | `elevated`    | the most separated: a raised card in a sunken column                  |
| `elevated` | `subtle`      | the inverse — a lifted board whose cards are inset into it            |

Two things `cardSurface` does not reach, both deliberate:

- **The drag ghost.** `DRAG_GHOST` is the shared lifted paint and stays opaque ＋ raised whatever the
  resting card looks like — it floats over the strip, so a `subtle` clone would let a neighbouring
  column read through the thing the reader is carrying. A held object is elevated by definition.
- **The dashed placeholder** the carried card leaves behind. It has no fill to vary.

The loading skeletons DO follow it, so a board does not change shape as it fills.

## Props

### `<KanbanBoard>`

| Prop              | Type                               | Default      | Description                                                                              |
| ----------------- | ---------------------------------- | ------------ | ---------------------------------------------------------------------------------------- |
| `board`           | `UseKanbanResult<Item, Col, Lane>` | —            | **Required.** The engine, and the board's only data channel.                             |
| `size`            | `"sm" \| "md"`                     | `"md"`       | Density — and the column width with it (256 / 288px).                                    |
| `handle`          | `"card" \| "grip"`                 | `"card"`     | Where a **pointer** drag starts, on BOTH axes. The keyboard path is the same under both. |
| `surface`         | `SurfaceVariant \| "plain"`        | `"outlined"` | The column's surface — `<Card>`'s variant union, derived, plus `plain`.                  |
| `cardSurface`     | `SurfaceVariant`                   | `"outlined"` | The card's surface — the same union **minus `plain`**; a card always draws a box.        |
| `height`          | `"auto" \| "fill"`                 | `"auto"`     | Where the board's height comes from: its tallest column, or its parent.                  |
| `loading`         | `boolean`                          | `false`      | Board-level initial state: skeleton cards in every column.                               |
| `aria-label`      | `string`                           | —            | The board region's accessible name.                                                      |
| `aria-labelledby` | `string`                           | —            | The same, by reference.                                                                  |
| `className`       | `string`                           | —            | Layout/spacing only, merged via `cn()`.                                                  |

### `useKanban(options)`

| Option                                                                      | Type                                                  | Default | Description                                                                           |
| --------------------------------------------------------------------------- | ----------------------------------------------------- | ------- | ------------------------------------------------------------------------------------- |
| `items`                                                                     | `readonly Item[]`                                     | —       | **Required.** Your domain objects; their order is the card order.                     |
| `columns`                                                                   | `readonly KanbanColumn<Col>[]`                        | —       | **Required.** The enumerable slot declaration.                                        |
| `getItemId`                                                                 | `(item) => string`                                    | —       | **Required.** Stable identity.                                                        |
| `getColumnId`                                                               | `(item) => NoInfer<Col>`                              | —       | **Required.** Checked against `columns`.                                              |
| `getItemLabel`                                                              | `(item) => string`                                    | —       | **Required.** The one string the library reads.                                       |
| `card`                                                                      | `(item) => ReactNode`                                 | —       | **Required.** DATA → NODE; never parsed.                                              |
| `onMove`                                                                    | `(move: KanbanMove) => void`                          | —       | **Required.** Card drag is always on; a read-only board is `canMove: () => false`.    |
| `canMove`                                                                   | `(move) => boolean`                                   | —       | Narrows the structural veto; can never re-allow.                                      |
| `disabledItems`                                                             | `(item) => boolean`                                   | —       | Cards that refuse to move, in or out.                                                 |
| `lanes`                                                                     | `{ lanes, getLaneId }`                                | —       | Present ⇒ swimlanes. Both fields required.                                            |
| `columnReorder`                                                             | `false \| { onColumnMove, canMoveColumn? }`           | —       | Present ⇒ draggable headers.                                                          |
| `paging`                                                                    | `false \| { hasMore, loadMore, total?, rootMargin? }` | —       | Present ⇒ per-cell infinite scroll.                                                   |
| `collapsedColumns` / `defaultCollapsedColumns` / `onCollapsedColumnsChange` | `ReadonlySet<Col> \| readonly Col[]` …                | —       | The column-collapse triple. Ids without `collapsible: true` are filtered out on read. |
| `collapsedLanes` / `defaultCollapsedLanes` / `onCollapsedLanesChange`       | `ReadonlySet<Lane> \| readonly Lane[]` …              | —       | The lane-collapse triple, same filtering.                                             |

### `KanbanColumn<Col>`

| Field          | Type              | Default              | Description                                                                                                                                       |
| -------------- | ----------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | `Col`             | —                    | Identity, and what `getColumnId` is matched against.                                                                                              |
| `title`        | `ReactNode`       | —                    | Always truncates — a slot name is a label, not prose.                                                                                             |
| `leading`      | `ReactNode`       | —                    | The status glyph. A caller node; never `aria-hidden`ed.                                                                                           |
| `trailing`     | `ReactNode`       | —                    | The header's right side — a count chip, a capacity readout, nothing. Same slot contract as `leading`, and it appears in the collapsed rail too.   |
| `actions`      | `{ add?, menu? }` | —                    | The `+` (always rightmost) and the `⋯` (a `DropdownMenuItem[]`).                                                                                  |
| `emptyMessage` | `ReactNode`       | `"Nothing here yet"` | Shown at zero cards; the list stays a drop target.                                                                                                |
| `collapsible`  | `boolean`         | `false`              | Opt-in. Without `true` the column draws no collapse control **and** ignores `defaultCollapsedColumns`. A lane's `collapsible` reads the same way. |
| `disabled`     | `boolean`         | `false`              | Refuses every drop, in and out.                                                                                                                   |
| `className`    | `string`          | —                    | Layout/spacing only.                                                                                                                              |

## Variants

- **`size`** — **`md`** (288px columns, `p-3` cards, 48px header) · `sm` (256px, `p-2.5`, 44px). No
  `columnWidth`: an open `number` would need an `OPEN_BY_DESIGN` entry plus a dev-warn to buy a knob
  the house rules call un-opinionated.
- **`height`** — **`auto`** (the board is as tall as its tallest column) · `fill` (the board takes its
  parent's height and the scrolling moves inside each column). Columns always stretch to match each
  other in both, because a short column is a harder drop target.

## States

| State                   | Treatment                                                     | Token                        |
| ----------------------- | ------------------------------------------------------------- | ---------------------------- |
| card hover              | none — `cursor-grab` already states the affordance            | —                            |
| card focus-visible      | 2px outset outline, offset 2                                  | `outline-focus-ring`         |
| card grabbed (keyboard) | brand outline ＋ lift                                         | `outline-brand`, `shadow-lg` |
| card dragging (pointer) | dashed well, **content** dimmed — never the box               | `border-secondary`           |
| drop position refused   | no indicator, `cursor-not-allowed`                            | —                            |
| drop indicator          | 2px rule between cards (a sibling `<li>`, never an `::after`) | `bg-brand-solid`             |
| column disabled         | whole body dimmed; every drop refused                         | —                            |
| column collapsed        | a rail: vertical title ＋ `trailing` ＋ expand button         | `bg-primary`                 |
| lane header hover       | translucent wash across the whole gutter header               | `bg-ghost-hover`             |
| lane collapsed          | a 36px summary row: chevron ‹›› ＋ name ＋ a count per column | `bg-primary`                 |
| cell loading a page     | `aria-busy` on the `<ul>`, spinner in the loader row          | —                            |
| cell page failed        | the loader row becomes a retry                                | `text-error-primary`         |

## Tokens used

- Surfaces: the two come straight from `src/lib/surface.ts` rather than being respelled here —
  `SURFACE_VARIANT.outlined` (`bg-primary`) for the column, `SURFACE_VARIANT.elevated`
  (`bg-primary_alt` ＋ `shadow-sm`) for the card, which is the same `<Card>` pairing `<Table>`'s
  shell and the `bordered` option row use. Plus `bg-ghost-hover` (lane header ＋ icon-button hovers,
  never the card), `bg-primary` (the sticky lane gutter), `bg-brand-solid` (both drop indicators).
- Type: `text-primary`, `text-tertiary`, `text-brand-secondary`, `text-warning-primary`,
  `text-error-primary`.
- Non-text foreground: `text-fg-quaternary`, `text-fg-quaternary_hover`.
- Edges: `ring-secondary` (`ring-1 ring-inset`, never a `border`), `border-secondary` (the drag
  placeholder's dash and the lane gutter's guide), `outline-focus-ring`, `outline-brand`.
- Elevation: `shadow-sm` (card, from `SURFACE_VARIANT.elevated` — `shadow-xs` cannot paint darker
  than the card's own hairline, so it could not separate a white card from a white column),
  `shadow-lg` (ghost).

## Accessibility

Tree's rule: **don't claim a role you don't implement — so implement it.**

- The board is `<section aria-roledescription="board">` with a required accessible name. Each column
  is a `<section aria-labelledby>` around a `<ul role="list">`; each card is an
  `<li aria-roledescription="draggable card">`.
- **A card is NOT `role="button"`.** The caller's node may hold buttons and links, and a nested
  interactive inside a `role="button"` is invalid — the defect that makes a whole card
  unannounceable. A roving `tabIndex` gives the cards one tab stop between them; your own controls
  stay independently tabbable, as in a composite toolbar.
- **Keys** — `↑`/`↓` within a column (crossing into the adjacent lane at either end) · `←`/`→` across
  columns, same index, **clamped rather than wrapped** · `Home`/`End` · `Space`/`Enter` enters **grab
  mode**, where the arrows MOVE, `Space`/`Enter` drops and `Escape` cancels · `Alt`＋`←`/`→` on a
  focused column header moves the column (`Alt`, not `Ctrl`, which macOS takes for Mission Control).
- **Arrows land on a disabled card.** Skipping it would hide it from a screen-reader user entirely.
  A disabled card is a valid landing and not a valid grab source.
- One `role="status"` region per board, mounted from the first render, debounced ~300ms so a held
  arrow does not flood the buffer. **A refused move announces nothing and moves nothing** — a wall,
  not an error, because an error on every bound press is unusable at speed.
- **Paging:** the cell's `<ul>` carries `aria-busy` while a page is in flight; the loader is a real
  `<button>`, so it is both the observer's sentinel and the keyboard affordance; newly appended cards
  never steal focus.

## Fixed by design (what we deliberately do NOT expose)

- **No public compound parts and no `children`.** No `KanbanBoard.Column` / `.Card` / `.Header`, not
  even internally exported.
- **No `renderCard` / `renderColumnHeader` beyond `card()`.** Exactly one per-item DATA → NODE
  function is licensed, plus the column's `leading` / `title` / `emptyMessage` node fields. Anything
  more is structural freedom, which `docs/api-policy.md` refuses.
- **No card metadata vocabulary** — no `title`, `description` or `badges` on an item. That is the
  whole thesis: the library dictates the slot, you own what the card says.
- **No board-level toolbar, search or filter.** Compose it above the board from `Button` / `Select` /
  `Tabs`; the hook holds no `query`/`filters` state to strand.
- **No `columnWidth`** — `size` sets it.
- **No `*ClassName` props**, and **no `as` prop**.
- **No virtualization.** Ceiling is ~2,000 rendered cards; revisit at a real jank report.
- **Seamless:** **not seamless** — a board is a page-level region, never placed inside another
  control's slot, so there is no host box to take anything from.

## Do / Don't

- ✅ Return a real, designed node from `card()` — the shell owns the surface, you own the content.
- ✅ Apply `onMove` by removing first and inserting second (see the worked example above).
- ✅ Give `paging.total` when the server knows one, so a header never reads "3" for a column of 400.
- ✅ Mark custom interactive card content `data-kanban-nodrag`.
- ❌ Don't read `getItemLabel` as a display field — it is the accessible string, not the card's title.
- ❌ Don't pass `items`/`columns` to `<KanbanBoard>`; they belong to `useKanban()`.
- ❌ Don't reach for `min-w-*` on a column — the width is `size`'s.
- ❌ Don't use a board for a homogeneous record list; that is `Table`.
