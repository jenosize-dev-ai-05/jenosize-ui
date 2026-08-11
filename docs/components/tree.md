# Tree

> A content hierarchy — file browsers, org charts, nested category pickers, permission trees.

- **Status:** ready
- **Primitive:** none. Base UI ships no tree, and its `internals/composite` models _movement only_ —
  a tree's `→` is "expand, else descend", which Composite cannot express. The keyboard model is
  hand-rolled against APG.
- **Import:** `import { Tree, useTree } from "jenosize-ui"` (or `"jenosize-ui/tree"`)
- **Peer deps:** none extra

## Why this is a third tree

The library has three, and they do different jobs. Reaching for the wrong one is the mistake this
table exists to prevent:

| Component           | What it is                    | Use it when                                                       |
| ------------------- | ----------------------------- | ----------------------------------------------------------------- |
| `SidebarNavigation` | the app's `<nav>` landmark    | rows are **destinations** — route matching, `aria-current="page"` |
| `Table`             | tabular data, expandable rows | rows are **records** with columns, and some have children         |
| **`Tree`**          | a content **hierarchy**       | rows are **nodes**: folders, people, permissions, categories      |

`Table` deliberately refuses `role="treegrid"` because it implements no keyboard model. `Tree` claims
`role="tree"` — and therefore owes the whole APG contract below. That is the same rule read from
both sides: _don't claim a role you don't implement._

## Anatomy

```
<ul role="tree">                      ← aria-label, size, guide
 └─ <li role="treeitem">              ← aria-expanded (branches only), aria-disabled, the tab stop
     ├─ row  (FULL-BLEED, rounded)    ← guide rules · chevron · leading · label · trailing · grip*
     └─ <ul role="group">             ← structure only; the 20px step is the row's padding
```

\* the grip exists under `reorder: { handle: "grip" }` only — see the note at the end.

Depth is **structural**: a real `<ul role="group">` per level, so depth 3 needs no new number and no
`depth` prop threaded down. `aria-level` is deliberately **omitted** — real nesting makes it implicit,
and a second source of truth can disagree with the DOM.

**The treeitem is named from its row**, not from its content. `treeitem` allows name-from-content and
the content of a branch's `<li>` includes the nested group — so "Documents" would announce as
"Documents spec.md Notes deep.md". Naming it from the row box gives exactly the row and stops at the
subtree boundary.

## Usage

```tsx
import { Tree, useTree } from "jenosize-ui";

const NODES = [
  { id: "docs", label: "Documents", children: [{ id: "spec", label: "spec.md" }] },
  { id: "readme", label: "readme.md" },
];

function Files() {
  const tree = useTree({ nodes: NODES, defaultExpanded: ["docs"] });
  return <Tree aria-label="Files" tree={tree} />;
}
```

### Who owns the data

`useTree` never mutates `nodes`. It tracks state, reports intent, and hands you pure helpers to apply
the result — so there is exactly one source of truth for the hierarchy itself:

```tsx
const [nodes, setNodes] = React.useState(INITIAL);

const tree = useTree({
  nodes,
  // async: the hook fetches and reports; you merge
  loadChildren: (node) => api.children(node.id),
  onChildrenLoaded: (id, children) => setNodes((n) => attachChildren(n, id, children)),
  // reorder: the hook validates and reports; you apply
  reorder: { onMove: (move) => setNodes((n) => applyTreeMove(n, move)) },
});
```

A hook-held shadow copy of the tree would be a second source of truth that can disagree with `nodes`.
Two extra lines at the call site is the whole cost of not having one.

### Node identity

`id` is **required and must be stable**. Expansion, selection and moves all key off it, so reusing an
id across a data reload silently transfers that state to a different node. Expansion deliberately
survives a reload (ids that still exist stay open); ids that have disappeared are dropped on the next
commit, so the set cannot grow without bound.

### `children: []` is an empty branch

```ts
isBranch = hasChildren ?? children != null;
```

So `children: []` keeps its chevron and expands to `emptyMessage`, while `children: undefined` is a
leaf. Conflating them is a real bug the Table tree shipped once: a folder whose fetch resolved to
nothing rendered as a file, and a user who had checked it could never tell. `hasChildren: true` with
no `children` is the third case — a branch that has not been fetched yet.

## Props

### `Tree`

Everything else — `nodes`, `selection`, `checkboxes`, `expanded`, `filter`, `reorder`, `loadChildren`
— lives on `useTree`. The view declares **no** prop the hook declares: a second channel means props
that are silently dead and duplicates that can disagree (`docs/api-policy.md` § one state owner,
enforced by `pnpm state:check`). `aria-label` / `aria-labelledby` arrive through rest props.

| Prop           | Type                                         | Default          | Description                                                                                                                                         |
| -------------- | -------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tree`         | `UseTreeResult<Id>`                          | —                | **Required.** The `useTree()` instance. The only data channel; there is no self-managed mode.                                                       |
| `size`         | `"md" \| "lg"`                               | `"md"`           | Row ladder — 32px / 36px. `sm` is unminted; don't add one without a reason.                                                                         |
| `guide`        | `"line" \| "dot" \| "none"`                  | `"line"`         | How a nested level is marked beside it. Purely the mark — switching moves nothing.                                                                  |
| `emptyMessage` | `React.ReactNode`                            | `"Nothing here"` | Shown when the tree has no visible nodes, **and** inside an expanded empty branch.                                                                  |
| `render`       | `useRender.RenderProp<ComponentProps<"ul">>` | —                | Base UI polymorphism. There is no `as` prop.                                                                                                        |
| `labels`       | `TreeLabels`                                 | —                | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`. |
| `className`    | `string`                                     | —                | Layout/spacing for the `<ul>` only, merged via `cn()`. Never restyles rows.                                                                         |

### `useTree(options)`

| Option             | Type                                         | Default  | Description                                                                          |
| ------------------ | -------------------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `nodes`            | `readonly TreeNode<Id>[]`                    | —        | **Required.** The hierarchy. `Id` infers from it — see the note on `as const` below. |
| `expanded`         | `ReadonlySet<Id> \| readonly Id[]`           | —        | Controlled expansion. A `Set` or an array.                                           |
| `defaultExpanded`  | `readonly Id[]`                              | —        | Uncontrolled seed, read once.                                                        |
| `onExpandedChange` | `(ids: ReadonlySet<Id>) => void`             | —        | Fires with the whole next set.                                                       |
| `selection`        | `"none" \| "single" \| "multiple"`           | `"none"` | What selecting means here.                                                           |
| `checkboxes`       | `boolean`                                    | `false`  | Cascading tri-state checkboxes. **Ignored unless `selection="multiple"`.**           |
| `selected`         | `ReadonlySet<Id> \| readonly Id[]`           | —        | Controlled selection. Under cascade a **branch id means its whole subtree**.         |
| `defaultSelected`  | `readonly Id[]`                              | —        | Uncontrolled seed.                                                                   |
| `onSelectedChange` | `(ids: ReadonlySet<Id>) => void`             | —        | Fires with the whole next set.                                                       |
| `onActivate`       | `(node: TreeNode<Id>) => void`               | —        | Activation, which is **not** selection — see below.                                  |
| `loadChildren`     | `(node) => Promise<readonly TreeNode<Id>[]>` | —        | Fetch a branch's children on its first expand.                                       |
| `onChildrenLoaded` | `(id, children) => void`                     | —        | Merge the result into your own `nodes`.                                              |
| `filter`           | `string`                                     | —        | Narrow to matches plus the paths that reach them. Your search box's state.           |
| `match`            | `(node, query) => boolean`                   | —        | Override matching. Default: case-insensitive substring on a **string** label.        |
| `filterDelay`      | `number`                                     | `150`    | Debounce, in ms. `0` applies every keystroke.                                        |
| `reorder`          | `false \| { onMove; canMove?; handle? }`     | —        | Drag and `Alt`+arrow moves. `onMove` is required inside the object.                  |
| `disabledNodes`    | `(node) => boolean`                          | —        | On top of each node's own `disabled`.                                                |

`Id` is threaded as a generic from `nodes`, so a typo in `defaultExpanded` is a **type error** rather
than a silent widening. That guarantee needs `as const` on the node table: a widened annotation
(`const nodes: TreeNode[]`) degrades `Id` to `string` and kills it silently. `Tree.test-d.tsx` probes
both directions, including the degradation as a positive probe.

### `useTree()` returns

The instance is the only channel `<Tree>` reads, so everything the view needs is reachable from it —
and so is everything a caller needs to drive the tree from outside.

| Member                                                  | What it is                                                                                                                                                                                                   |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `nodes`                                                 | Echoed back. The view never gets a second data channel.                                                                                                                                                      |
| `visible`                                               | The flattened, expansion- and filter-applied list. **The view and the keyboard model both read this**, so they cannot disagree about what "the next row" is.                                                 |
| `expanded` · `toggleExpanded` · `expand` · `collapse`   | Expansion, controlled or not.                                                                                                                                                                                |
| `expandAll` · `collapseAll`                             | `expandAll` opens what is loaded, **fetches** what is not (one wave — arrivals are not chased), **closes nothing**, never retries a failure; a no-op while filtering.                                        |
| `expandSiblings(id)`                                    | `id` and every rendered sibling at its level — the `*` key, in ONE commit.                                                                                                                                   |
| `revealNode(id)`                                        | Open every ancestor so `id` becomes visible. Does not expand `id` itself.                                                                                                                                    |
| `selection` · `checkboxes`                              | The modes it was built with, echoed for the view.                                                                                                                                                            |
| `selected` · `toggleSelected` · `clearSelected`         | The stored set. Under cascade a branch id means its whole subtree.                                                                                                                                           |
| `checkedState(id)`                                      | `"checked"` · `"unchecked"` · `"mixed"`.                                                                                                                                                                     |
| `checkedLeaves`                                         | Concrete **loaded** leaves implied by `selected`. A form submits `selected`, not this.                                                                                                                       |
| `loading` · `failed` · `retryLoad`                      | Per-node async state. `retryLoad` is the only way back from `failed`.                                                                                                                                        |
| `isFiltering` · `matches` · `query`                     | `matches` is genuine matches only; `query` is the **debounced** value, so a highlight cannot lag.                                                                                                            |
| `reorderEnabled` · `reorderHandle` · `canMove` · `move` | `reorderEnabled` is false while filtering. `canMove` applies the structural rules **then** yours. `reorderHandle` is echoed for the view, which draws the grip under `grip` and the grab cursor under `row`. |
| `isDisabled` · `isBranch` · `nodeById` · `parentOf`     | Lookups, so a caller never re-walks the tree.                                                                                                                                                                |

### `TreeNode`

| Field         | Type                      | Description                                                                              |
| ------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `id`          | `Id`                      | **Required.** Stable identity — expansion, selection and moves all key off it.           |
| `label`       | `React.ReactNode`         | The row's text. A non-string label never matches typeahead or the default `match`.       |
| `children`    | `readonly TreeNode<Id>[]` | Nested nodes. `[]` is an **empty branch**; `undefined` is a leaf.                        |
| `hasChildren` | `boolean`                 | Force branch-ness before children have loaded. Overrides `children`.                     |
| `leading`     | `TreeSlot`                | A node, **or** a function of the row's live state — that is how a folder glyph opens.    |
| `trailing`    | `TreeSlot`                | Same. A count is `<Badge seamless shape="pill" size="sm">`, inheriting the row's colour. |
| `ariaLabel`   | `string`                  | Override the composed name. Wins whenever set — see below.                               |
| `disabled`    | `boolean`                 | Inert and faded. Its **children stay reachable**.                                        |
| `className`   | `string`                  | Layout/spacing for this row only, merged via `cn()`.                                     |

A slot is never `aria-hidden` — a count `<Badge>` is real information that must be announced. The
consequence is that adjacent inline text runs together (`"Documents12"`), which is what `ariaLabel` is
for. The component's own glyphs (chevron, guide dot, checkbox marker, spinner) are **not** slots: they
keep `aria-hidden` and never go through `<Slot>`.

## Variants

| Axis     | Members                     | Notes                                                                          |
| -------- | --------------------------- | ------------------------------------------------------------------------------ |
| `size`   | **`md`** (32) · `lg` (36)   | Not a bar control, so `control-size.ts`'s 36/40/44 ladder does not apply.      |
| `guide`  | **`line`** · `dot` · `none` | One union, not a `guideLine`/`guideDots` boolean pair that could contradict.   |
| `handle` | **`row`** · `grip`          | On `reorder`, not on the view — a view prop would be dead when reorder is off. |

All three guides share the same 20px indent (`TREE_INDENT`, the ladder `Table.tsx` already defines)
and the same axis — the parent chevron's centre (14px at `md`, 18px at `lg`, from the row's own left
edge). **Switching `guide` moves no chevron and no label by a pixel**, which is asserted numerically
rather than eyeballed.

- `line` draws one rule per ancestor level, and the **last child of a level ends its trunk on its own
  centre line and curves into it** — a rounded elbow. A level that has already finished draws nothing
  further down, so a rule never runs past the subtree it belongs to.
- `dot` marks a nested **leaf** with a bullet in the row's own chevron column, so the mark sits beside
  the item. A branch never carries one: that column already holds its chevron. It draws
  **`bg-border-primary` — the trunk's own token** — because it is the `line` guide's stand-in, so it owes
  the same tone; it deliberately does **not** track the row's state, for the same reason a trunk doesn't.
- `none` leaves the column empty and lets the indent carry the nesting.

### The row's furniture is one tone

The trunk, the dot and the **chevron** all draw `border-strong`, so a row reads as a label plus one
quieter layer behind it rather than as three competing weights. The chevron was `fg-subtle` (gray-500),
which put it between the label and the rule and made it the loudest thing in a collapsed tree.

The cost is stated rather than hidden: **`border-strong` is 1.47:1 on white**, below WCAG's 3:1 for a
UI affordance. What carries the chevron is `group-hover/row:text-primary` plus the row's focus ring — a
two-stop jump on hover, deliberately not softened to "match" the rest state.

**SidebarNavigation deliberately does NOT follow this** — its glyphs stay `fg-quaternary`. A nav row's
leading icon is often the only way to tell two rows apart at a glance, and it is the _sole content_ of a
collapsed rail row, so it is closer to content than to furniture; at `border-strong` the whole column
washed out. A tree's chevron has no such job: the label carries the row, and the chevron only has to be
findable on hover. Same token available to both, spent by one.

A **message row** — the empty-branch line, the in-flight placeholder, the failure line — is
`fg-quaternary` (gray-400), one step lighter again, because it is the quietest thing in the tree. That
is **2.58:1, below AA for body text**, and it is a deliberate call on informational text.

### A count chip hugs its label

`trailing` sits immediately after the label, not on the row's right edge: the label is content-width
(`min-w-0 truncate`, **no `flex-1`**), so a count tracks the name it counts at every depth. A `flex-1`
label pushed the chip to the edge, where a column of numbers detached from the rows they belong to.
`<Tabs>` does the same for the same reason. **SidebarNavigation keeps `flex-1`** — its rows are a flat
destination list where one straight right-hand column _is_ the point. The drag grip takes the `ml-auto`
the label gave up, so it stays on the edge.

### Depth is padding on a full-bleed row

The 20px step is `padding-left` **on the row** (the technique `Table.tsx` uses for a nested row), not
a margin on the `<ul>`. So every row's box runs from the tree's left edge at every depth, and a hover
or selected fill spans the whole row instead of starting at that level's indent.

The guide marks moved into the row for the same reason, and it settles three things at once: a
full-bleed fill can no longer slice a rule (a child's border paints **above** its parent's background,
where the group's `border-l` painted below every row's), the last child of a level can end its trunk
where a border on the group cannot, and the `dot` lands in the row's own chevron column.

## States

Every one is owed in light **and** dark.

| State                | Treatment                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------- |
| Idle                 | no fill; `text-primary`                                                                      |
| Hover                | `bg-ghost-hover` — the translucent ghost wash                                                |
| Focus-visible        | `outline-2 outline-focus-ring -outline-offset-2` on the row, drawn from the focused treeitem |
| Selected             | `bg-selected` — a NEUTRAL wash spanning the whole row; the label stays `text-primary`        |
| Selected **+** hover | `bg-selected-hover`, one step stronger                                                       |
| Disabled             | `opacity-50 cursor-not-allowed`; children stay reachable                                     |
| Expanded             | chevron rotates 90°; the group slides open (`grid-rows-[0fr]→[1fr]`)                         |
| Loading              | spinner replaces the chevron, `aria-busy` on the treeitem, two skeleton rows inside          |
| Failed               | error glyph on the chevron; a retry `<button>` in `<li role="none">` inside the group        |

**A neutral selection needs its own role — the gray ramp has no stop that fits.** `--color-bg-tertiary`
and `--color-border-secondary` are the _same ramp stop_, and **which one differs per theme**: `border` is gray-200
in light but gray-800 in dark, so `bg-muted` equals `border` exactly in dark and `bg-muted-hover`
equals it exactly in light. A row that draws its own guide rules cannot fill itself from the stop it
must not hide, and in light there is nothing between the ghost wash (`#f1f1f2`) and `border`
(`#eaecf0`) to escape to. `bg-muted` also measured **0.903 against a hover of 0.880** — a selected row
_lighter_ than a merely hovered one.

So `--color-bg-selected` / `-selected-hover` are translucent washes, and their WEIGHT is **sampled off
the reference** rather than reasoned about: its selected band measures `#f8f8f8` (luminance 0.9387),
which `fg @3%` reproduces at `#f8f8f9` / 0.9393. That is **lighter than our own 6% hover wash** — a
selected row is deliberately not the heaviest fill in the tree, because the checkbox carries the state
and a fill that out-shouts hover reads as a pressed button. (`fg @10%`, 0.800, looked exactly like
that.) Measured:

|       | idle   | selected | hover  | sel+hover | _rule_   |
| ----- | ------ | -------- | ------ | --------- | -------- |
| light | 1.000  | 0.939    | 0.880  | 0.846     | _0.662_  |
| dark  | 0.0057 | 0.0103   | 0.0153 | 0.0212    | _0.0504_ |

The rule is `border-strong`, not `border`, for the same reason: drawn on top of a fill it has to clear
the LIGHTEST of them, and the reference's own rule is darker too (`#dfdfdf` / 0.738). `pnpm contrast`
gates the collision — pointed back at `border` it reports **1.006:1** against `bg-selected-hover`.

Translucency also settles the interaction: `background-color` holds ONE value, so a translucent hover
over an _opaque_ selected fill would **replace** it and composite over the card — selection vanishing
under the cursor, which is what UUI's table shipped with selected and hovered both on `bg-secondary`.
Two washes on one scale can't do that.

### The row is rounded, and the 2px gap is what pays for it

One decision, not two. The row was **square**, on the argument that a full-bleed BAND with a corner
radius leaves a white lens between two adjacent filled bands — a run of selected rows reading as a
scalloped column of chips. That argument holds only while the bands **touch**, and it bought the defect
on the other side: adjacent selected rows measured as one contiguous block with zero transition pixels,
so three selected siblings had no boundary a reader could see.

So rows no longer touch: each carries `mb-0.5`, and the corner is `rounded-lg`. Both numbers come from
the closest shipped sibling rather than from a fresh judgement — SidebarNavigation's row is
`rounded-lg` inside a `gap-0.5` list, and it is the same object: a nested, full-width, selectable row
that takes a fill (AGENTS §8 — consistency _inside_ the library outranks the reference). Separated bands
also need the corner: a 2px channel between two square-cornered fills reads as a mis-drawn table.

Three things follow from the gap, and each is a class that has to agree about the same 2px:

|                 | Class                      | Why                                                                                                                                                                      |
| --------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| the gap         | `mb-0.5` on the row        | also on the placeholder / failure / empty-branch message rows, or they sit 2px tighter than every real row                                                               |
| the guide trunk | `top-0 -bottom-0.5`        | a trunk bounded by its own row's box (`inset-y-0`) breaks **once per row** — the level reads as a dashed line. The stub an open branch hands down carries the same bleed |
| the drop line   | `-top-0.5` / `-bottom-0.5` | `h-0.5` against a 2px gap fills it exactly, so `before`/`after` points _between_ two rows instead of through one                                                         |

The focus ring is **inset**. A positive offset gets eaten at depth ≥ 1 by the animation wrapper's
`overflow-hidden`, which paints over anything outside the row's own box.

## Tokens used

| Part            | Token                                                                   |
| --------------- | ----------------------------------------------------------------------- |
| Row hover       | `bg-ghost-hover`                                                        |
| Selected row    | `bg-selected` → `bg-selected-hover` on hover                            |
| Label           | `text-primary`; empty / placeholder / failure rows `text-fg-quaternary` |
| Chevron         | `text-border-primary` → `text-primary` on hover (the guide's tone)      |
| Guide rule      | `bg-border-primary` / `border-primary`; dot the same token              |
| Drag grip       | `text-quaternary`                                                       |
| Focus ring      | `outline-focus-ring`                                                    |
| Match highlight | `bg-warning-primary` + `text-primary`                                   |
| Skeleton        | `bg-tertiary` (via `src/lib/skeleton.ts`)                               |
| Drag preview    | `bg-primary_alt` + `shadow-md`                                          |
| Drop indicator  | `bg-brand-solid` (line) · `ring-focus-ring` (into)                      |

## Accessibility

`role="tree"` / `treeitem` / `group`, with **one tab stop for the whole widget** (roving tabindex).

| Key              | Action                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------- |
| `↓` / `↑`        | next / previous visible node. **No wrap** — APG says a tree stops at the ends.          |
| `→`              | collapsed branch → **expand**; expanded branch → **focus first child**; leaf → nothing  |
| `←`              | expanded branch → **collapse**; otherwise → **focus parent**                            |
| `Home` / `End`   | first / last **visible** node — `End` reaches a deep expanded descendant                |
| `Enter`          | activate (and select, under `single`)                                                   |
| `Space`          | toggle selection under `multiple`; extends the typeahead buffer when the buffer is open |
| `*`              | expand **all siblings** of the focused node, at that level only                         |
| letters / digits | typeahead — `startsWith`, case-insensitive, 500ms buffer; repeating a letter cycles     |
| `Escape`         | clear the typeahead buffer, then a multi-selection                                      |
| `Alt`+`↑`/`↓`    | move before / after the previous / next **sibling**                                     |
| `Alt`+`←`/`→`    | outdent (after the parent) / indent (last child of the previous sibling)                |

`Alt`, **not** `Ctrl`: `Ctrl+↑↓` is Mission Control on macOS and never reaches the page. `Alt+↑↓` is
VS Code's move-line binding. The no-mode keyboard move is discoverable only from this table — that is
its honest cost.

Other contracts:

- **Focus landing skips a disabled node**, but `→` on a disabled branch still expands: a disabled row
  in a tree is scaffolding whose children may matter. (The opposite of `Tabs`, where arrows
  deliberately land on a disabled tab — a tab strip is a small closed set where skipping hides
  options.)
- **When the focused node disappears** — collapsed away, filtered out, deleted, moved — focus lands on
  the nearest still-visible ancestor, else the first visible node. Never nowhere.
- Under `multiple` the tree root carries `aria-multiselectable`. Rows use `aria-selected` without
  checkboxes and `aria-checked` (`true`/`false`/`mixed`) with them — never both, which would be two
  sources of truth.
- **The chevron and the checkbox marker are not buttons.** A nested focusable control would be a
  second tab stop and break the single-tab-stop contract. Clicking the chevron toggles expansion
  **without** selecting.
- The retry control on a failed branch **is** a real `<button>` and a genuine second tab stop. It sits
  in `<li role="none">` beside the treeitems, not inside one, and `↑↓` skip it.
- **Typeahead and the default `match` only see string labels.** A `ReactNode` label has no text to
  match and JSX is not stringified. Callers with rich labels pass `match`.
- A committed move is announced through **one `role="status"` region** per tree, `sr-only`, debounced
  to the last move in ~300ms so a held `Alt+↓` cannot flood the buffer. It sits **outside** the
  `<ul>`: `role="tree"` admits only `treeitem` / `group` children, and `aria-live` on a presentational
  element is a second violation — both were real axe failures. A **refused** move announces nothing,
  because it should feel like a wall rather than an error.
- The focus ring is declared on the treeitem and aimed at `> [data-tree-row]` — a **direct-child**
  selector. A descendant one (`group-focus-visible/item:`) painted the ring on every row inside a
  focused branch, and jsdom applies no CSS so nothing caught it but the pixels.

## Selection vs activation

Two different events, and both exist:

- **Selection** — "these are the nodes I mean" → `selected` / `onSelectedChange`.
- **Activation** — "do the thing" → `onActivate(node)`. Fires on `Enter`, on double-click, and on a
  single click of an already-selected node under `single`.

`DropdownMenu` draws the same line (`active` is where you are; `type: "checkbox"` is selection).

### The cascade stores branch ids

Under `checkboxes`, `selected` holds ids where **a branch id means its whole subtree**. Checking a
collapsed, never-fetched folder stores that one id, and children arriving later inherit for free — no
fetch-on-click, no request fan-out, and it survives a reload.

- `checkedState(id)` → `"checked"` (itself or any ancestor is in the set) · `"mixed"` (a branch with
  some **loaded** descendant checked) · `"unchecked"`.
- Checking a node **removes redundant descendant ids** already in the set.
- Unchecking an **inherited** node explodes the ancestor into the siblings along the path.
- **A parent is never auto-added because all its children got checked.** That would convert an
  explicit leaf selection into a subtree claim, which then swallows children added later. The display
  still shows it checked — `checkedState` step 3 handles that — but the stored set stays honest.
- `checkedLeaves` is the derived getter for concrete leaves, and it only sees **loaded** nodes. **A
  form should submit `selected`** (the subtree claims), not this.

## Fixed by design

- **Seamless:** no. `seamless` means "take that from the host, not from me" for a control placed
  inside another control's slot. A tree is a container — it is never placed inside an `<Input>`
  add-on — so there is nothing to take.
- **No `as` prop.** Polymorphism is Base UI `render` + `useRender`.
- **No virtualization in v1.** Soft ceiling ~1–2k visible nodes, which covers every use case above.
  Every _loaded_ subtree is in the DOM whether expanded or not, because that is what buys a collapse
  animation in both directions.
- **No `label` prop.** `aria-label` / `aria-labelledby` are attributes the DOM already has.
- **No per-part class hooks** (`rowClassName`, `labelClassName`). One class hook per component;
  per-row layout goes on `TreeNode.className`.
- **`expandAll()` fetches, in ONE wave.** Loaded branches open immediately; every **unfetched** one
  fires its `loadChildren` and opens onto its own skeleton. That is a real fan-out — N branches on
  screen means N requests — and it is the accepted cost of the button meaning what it says: a bulk
  expand that opens nothing on a lazy tree is a dead control. **No cascade:** children that arrive
  from the press are not chased, because a branch three levels down is unknown at press time and
  following arrivals would crawl the whole remote tree with no bound. Press again for the next level.
  With **no `loadChildren`** an unfetched branch stays closed — nothing will ever arrive, so opening it
  would report `aria-expanded` over a group that does not exist.
- **`expandAll()` never retries a failure and never CLOSES a row.** a branch's live `failed` attempt still gates the
  fetch, so `retryLoad` stays the only way back from a failure — a bulk expand cannot re-spend requests on
  branches known to fail. And it is a **union**: an unloaded branch the user already opened stays open,
  which is where the in-flight skeleton and the "Couldn't load / Retry" row live.
- **Group-by and banded levels are not offered.** A tree's levels come from the data.
- **Reorder is disabled while filtering.** "After the 2nd child" is meaningless when children 1, 3 and
  4 are hidden.
- **A refused drop draws no indicator at all.** An affordance for a drop that will be rejected is
  worse than no affordance. The cursor says `not-allowed` and nothing else changes.
- **A LEAF never accepts a `child` drop.** `canHaveChildren` is false for it, so its middle band
  collapses to before/after: there is no position inside a file to mean. A branch that is currently
  empty is spelled `children: []` and does accept one — conflating the two is what makes a correct
  refusal read as a bug.
- **`handle` lives on `reorder`, and it decides whether the grip EXISTS.** The grip marks the place you
  drag _from_. Under `row` (the default) that place is the whole box, so there is **no grip** — a 16px
  mark inside it points at the one spot that is no more draggable than the rest, and it was appearing on
  hover to say what the cursor already said. The affordance there is `cursor-grab` on the row, which is
  the thing that actually drags. Under `grip` the glyph is present and always visible: it is the only
  thing that starts a drag, so hiding it would hide the feature — and on a touch device there is no
  hover to reveal it with. A disabled row gets neither.
- **No drag dependency.** Reorder rides the shared `src/lib/drag.ts` (mouse threshold, touch
  long-press, `Escape`, listener teardown) plus one pure geometry function, so it ships ~0kB. The
  hitbox reads **no DOM**: the rect is an argument, which is what makes its boundary cases testable.
