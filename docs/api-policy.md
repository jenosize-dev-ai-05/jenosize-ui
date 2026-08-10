# List API policy — data-first, flat-only

> The authoritative rule for how **list-driven** components in `jenosize-ui` shape their public API.
> AGENTS.md §11 is a short summary of this file; if the two disagree, **this file wins**.

## Why this exists

`jenosize-ui` is **opinionated, not flexible** (AGENTS §1). A compound API (`X.Root` / `X.Item` /
… as JSX children, à la Radix/shadcn) exists to give consumers _structural freedom_ — the opposite
of what this library promises, and the thing "opinionated = single source of truth" refuses: with a
compound escape hatch left open, the same control can be built two inconsistent ways, so a designer
or dev reading existing usage can no longer tell what the blessed way is. It also caused real
problems: `Select` shipped an `items` metadata prop **and** required matching `Select.Item` children,
so `value`/`label` had to be authored twice; the prop name `items` collided with Base UI's own
collection prop; and `SelectOption` lived in `Select.tsx` with `Combobox` importing it backwards.

So the data-first list controls (Tier A) are **flat-only**, like `Tooltip`: they lead with a canonical
`options` prop and ship **no public compound parts**. Every capability the parts used to unlock lands
on a **bounded prop** — option metadata, a fixed enum, or a named slot (`actions`) — never a
render prop or `children`.

## The decision rule

> A list-driven component is **data-first, flat-only** — its entire public API is a canonical
> `options` prop plus bounded props, with **no exported compound parts** — **if and only if** every
> item reduces to `value + label + a fixed set of display metadata` **and** the item set is
> **homogeneous** (every item drawn from the same shape).
>
> Otherwise it is **compound-first**: a bare parts-namespace, no `options` prop; the consumer authors
> each part (justified only by genuinely heterogeneous parts a flat call cannot express).

> **The `items` carve-out (DropdownMenu, Tabs).** A menu is heterogeneous (actions / separators /
> groups / submenus / checkbox / radio) yet **enumerable** — every kind fits a fixed discriminated
> union, and submenus recurse through the same shape. So it is flat-expressible after all:
> `DropdownMenu` is **flat-only** with a `trigger` element, a recursive **`items`** union, and
> `header`/`footer` node slots — no compound parts. `Tabs` is flat-only too: a tab row reduces to
> `value + label + leading/trailing + content`, and the "arbitrary JSX" a `Panel` used to hold is just
> the `content` field (a node, or a thunk evaluated lazily on activation) — so `items: TabItem[]`
> enumerates the whole control and no part needs to be public.
>
> Both use **`items`**, not `options`, because their rows are _actions_ / _panels_, not selectable
> values — the only sanctioned exceptions to the "prop is always `options`" rule.

> **The `columns` carve-out (Table).** A table breaks the decision rule's premise: its rows are the
> caller's own domain objects — an `Invoice`, a `User`, a `Department` — which have no `value`/`label`
> and cannot be reduced to `Option`s without the caller authoring their data twice (the exact defect
> that killed `Select`'s old `items` + `Select.Item` pairing). So the enumerable thing is not the row
> set, it is the **column set**, and the data channel is **`columns` ＋ `rows`**:
>
> ```tsx
> const table = useTable({
>   rows: invoices,
>   getRowId: (r) => r.id,
>   columns: [
>     { key: "invoice", header: "Invoice", sortable: true },
>     { key: "status", header: "Status", cell: (r) => <Badge color={tone(r.status)}>{r.status}</Badge> },
>     { key: "amount", header: "Amount", align: "end" },
>   ],
> });
>
> <Table table={table} />;
> ```
>
> **Why a `cell` function is not a re-opened compound.** The thing this policy forbids is _structural
> freedom_ — a consumer authoring the component's own tree, so the same control can be built two
> inconsistent ways. `cell` grants none of that. It is a function of **DATA → NODE**: it decides what a
> cell _says_, never how the table is _built_. No row, cell, header or body part is exported, there is
> no `children`, and the table's structure is fixed no matter what any `cell` returns. That is exactly
> the category `TabItem.content` already occupies (a node, or a thunk evaluated on activation) — the
> precedent is not being stretched, it is being applied.
>
> The same reasoning licenses the other two per-row functions and **no others**:
>
> | Function       | Signature                                     | Why it must be a function                                                                                                                        |
> | -------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
> | `column.cell`  | `(row) => ReactNode`                          | the cell's content depends on the row; a `format` enum caps a table at whatever formats we can enumerate, and a real table always needs one more |
> | `expansion`    | `(row) => { children } \| { detail } \| null` | the return **type** is the union, so a row cannot be both a tree branch and a detail host — unrepresentable, not merely warned about             |
> | `rowActions`   | `(row) => RowActionSlot[]`                    | which actions a row offers is per-row (an archived row can't be archived); each `RowAction` is itself bounded data                               |
> | `column.value` | `(row) => string \| number \| …`              | the sort/filter key when `cell` renders a non-primitive                                                                                          |
> | `getRowId`     | `(row) => string`                             | identity — the caller owns their key                                                                                                             |
>
> Everything else is a bounded prop: `toolbar`, `bulkActions`, `pagination`, `loading`, `empty`,
> `error`, `treatment`, `selection`, `size`, `responsive`, `stickyHeader`. **Deliberately refused:**
> a `renderRow` / `renderHeader` / `renderCell`-with-context escape hatch, a `children` append slot,
> per-internal `className` hooks, and group-by (banded headers nest exactly one level and are data,
> not a render path).
>
> `Pagination` and `Callout` ship alongside it, both plain flat prop-driven components with no parts.

### Closed vs open vocabulary — which component owns a multi-value field

The tier rules above pick the API _shape_ once a component exists. This rule picks **which
component** a multi-value field belongs to, and it is the reason `TagInput` is **not** a weaker
`Combobox`:

> **Can the user coin a value nobody has seen before?**
>
> - **No — closed vocabulary.** The value must come from a known set (assignees, existing labels,
>   countries, products). That is **`Combobox multiple`** (or `Select multiple` when there is nothing
>   to filter): `options` is the source of truth, and typing something unknown must NOT produce a value.
> - **Yes, and there are suggestions — open vocabulary with a list.** Suggest first, coin second (a
>   Gmail recipient, a new label). That is **`Combobox creatable`** — see
>   [combobox.md](components/combobox.md#creatable-suggest-then-coin).
> - **Yes, and there is nothing to suggest — open vocabulary, no list.** The user's typing IS the
>   data (keywords, hand-typed recipients, hashtags). That is **[`TagInput`](components/tag-input.md)**.

Why the last case cannot just be a configured `Combobox`:

1. **a11y.** `Combobox` is a `role="combobox"` with `aria-expanded` and a popup. A field that has no
   suggestions would announce a popup that never opens, and on mobile a listbox would open empty.
   `TagInput` is a plain textbox — the honest role.
2. **The interactions live in different places.** `TagInput` owns `separators`, **paste-a-list
   splitting**, `validate`, `max`, `allowDuplicates` and `maxRows`; `Combobox` owns filtering,
   ghost-text, async `loading`, `emptyMessage` and the popup. Merging them would mean one component
   with two personalities behind a flag — exactly the config-driven shape §1 of `AGENTS.md` forbids.
3. **Untitled UI draws the same line** (`input/input-tags*` with no listbox, vs
   `select/multi-select` + `select/tag-select` with one), so collapsing them would break the 1:1
   contract.

Shared internals are still shared: both render the same `Tag` pill (capped at `md`). The overlap is
in the _visuals_, which are factored, not in the API.

## Tier classification

| Tier                   | Components                                                                                                                                                                                                                                                                                               | Item shape                                                                                                                                                                                                                                                                                                                                                                                                                                                        | API                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **A · data-first**     | `Select`, `Combobox`, `RadioGroup`, `CheckboxGroup`, `TagGroup` (via `options`); `DropdownMenu`, `Tabs`, `Breadcrumb` (via `items`); `Table` (via `columns` ＋ `rows`); `Calendar` (via `events` on `useCalendar()`); `Tree` (via `nodes` on `useTree()`); `ProgressSteps` (via `items` on `useSteps()`) | homogeneous `value` + `label` + fixed metadata (the `options` five); OR an **enumerable** union of actions (`DropdownMenu`) / panels (`Tabs`); OR an enumerable **column** set over caller-owned rows (`Table`); OR an extensible event interface ＋ generic reaching the view through its hook (`Calendar`); OR a **recursive** node interface reaching it the same way (`Tree`); OR an ordered, GATED step interface reaching it the same way (`ProgressSteps`) | flat-only — **no public compound parts** (enforced by `compound:check`) |
| **B · compound-first** | _(none today)_                                                                                                                                                                                                                                                                                           | would need genuinely heterogeneous parts a flat call cannot enumerate                                                                                                                                                                                                                                                                                                                                                                                             | compound only — **no** `options` prop                                   |
| **C · single control** | `Checkbox`, `Switch`                                                                                                                                                                                                                                                                                     | not a list                                                                                                                                                                                                                                                                                                                                                                                                                                                        | n/a                                                                     |

> **Tier B is currently empty.** `Tabs` was its last member and is now flat (`items`), so the
> `TIER_B` allowlist in `scripts/check-compound-api.mjs` holds nothing: **every** exported namespace
> must be callable with a flat default. Adding a Tier-B component is a deliberate act — justify it in
> the allowlist and in this table.

## What "data-first, flat-only" means in practice

1. **`options` is the entire authoring API.** Playground pages and docs use `<Select options=… />`;
   there is one blessed way to build each control.
2. **No compound parts are exported.** `Select`/`Combobox`/`RadioGroup`/`CheckboxGroup`/`TagGroup`
   (and `DropdownMenu`/`Tabs`) are plain callable components (no `Object.assign` parts, no trailing
   `children`, no "omit `options` = alias of `.Root`" mode). The internal Base-UI parts still exist but
   are module-private. Every capability the old parts held is now a **bounded prop**:
   - **row visuals** → the fixed `ListboxOption` / `RadioOption` / `CheckboxGroupOption` / `TagOption`
     metadata (`supporting` / `leading` / `trailing` / `hint`). A count / avatar / status dot is
     **composed** into a `leading`/`trailing` node (an `<Indicator/>` / `<Avatar size="xxs"/>` /
     `<Badge>`), never a bespoke `avatar` / `dot` / `count` field.
   - **pinned footer action row(s)** → `actions={[{ label, onClick, icon? }]}` (Select / Combobox) —
     a bounded action slot, **not** a free-form `footer`.
   - **empty / loading state** → `emptyMessage` (Select / Combobox) and `loading` + `loadingMessage`
     (Combobox).
   - **async / server search** → `filter={null}` + `onInputChange` + pre-filtered `options` (Combobox).
   - **checkbox marker side** → the root `selectionIndicatorAlign` enum (Select / Combobox).
   - **Accepted losses** (by design — they re-open structural freedom): arbitrary JSX interleaved
     between rows, per-internal `className` on a row / popup / trigger, Base-UI `...rest` passthrough on
     a single row, and the old unmanaged "hand-compose the tree" mode. If an append slot is ever needed
     it must be a **bounded** prop (like `actions`), never `children` or a render prop.
3. **One prop name: `options`.** Never `items` (that collided with Base UI's collection prop) — the only
   exceptions are `DropdownMenu` and `Tabs`, whose data is `items` because their rows are actions /
   panels, not selectable values.
4. **Groups use the nested shape** `(Option | { label: string; options: Option[] })[]` — never a flat
   `group?` field. Groups apply to `Select`, `Combobox`, **and `RadioGroup`** (titled clusters);
   `CheckboxGroup` and `TagGroup` are flat-only rows.
5. **Each component extends a shared base — not one universal `Option`.** The controls carry
   genuinely different display metadata, so the base is only the irreducible identity and each
   component extends it.

## Shared vocabulary — `src/components/field/options.ts` (internal)

```ts
interface Option {
  value: string;
  label?: React.ReactNode;
  disabled?: boolean;
} // the irreducible identity
interface OptionGroup<O> {
  label: string;
  options: O[];
} // nested-group shape
type OptionOrGroup<O> = O | OptionGroup<O>;
function isOptionGroup(entry): boolean; // narrow a group
interface ListboxOption extends Option {
  supporting?;
  leading?;
  trailing?;
} // Select + Combobox row metadata (nodes — you compose the avatar/dot/badge)
interface ListboxAction {
  label;
  onClick;
  icon?;
} // the bounded pinned-footer row (`actions`)
function buildOptionMap(options): Map<string, O>; // value → option (feeds trigger mirror / chips)
function mapOptions(options, { item, group }): ReactNode; // shared flat/group iterator; per-component leaf renderers
```

`Option` / `OptionGroup` / `OptionOrGroup` / `isOptionGroup` are re-exported from the package barrel;
the rest are internal (like `control-size.ts`). Each component re-exports its own option type.

### Per-component option types

| Component       | Public type           | Definition                                                                                                                                                                                                                        | `label` → …        |
| --------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `Select`        | `SelectOption`        | `= ListboxOption`                                                                                                                                                                                                                 | trigger + row text |
| `Combobox`      | `ComboboxOption`      | `= ListboxOption` (identical shape; sourced from the neutral home, ending the old `Select` back-dependency)                                                                                                                       | row text + chips   |
| `RadioGroup`    | `RadioOption`         | `extends Option` — **re-declares `label: string`** (required) + `hint?` + `className?`; `options` accepts nested groups                                                                                                           | item label         |
| `CheckboxGroup` | `CheckboxGroupOption` | `extends Option` — **re-declares `label: string`** (required) + `hint?`; flat rows, plus `selectAllLabel` / `allValues`                                                                                                           | item label         |
| `TagGroup`      | `TagOption`           | `extends Option` + `leading?` / `trailing?` (nodes — a count is `<Badge seamless>`, inheriting the pill's color) / `wrap?` / `truncate?` / `className?`                                                                           | pill content       |
| `DropdownMenu`  | `DropdownMenuItem`    | recursive **`items`** union (action / separator / group / submenu / checkbox / radio)                                                                                                                                             | row label          |
| `Tabs`          | `TabItem`             | **`items`** — `value` + `label?` + `leading?` / `trailing?` + `content?` (node or lazy thunk)                                                                                                                                     | tab label          |
| `Table`         | `TableColumn`         | **`columns`** ＋ `rows` — `key` + `header?` + `cell?` (data→node) + `sortable?` / `align?` / `pin?` / `overflow?` / `width?` / `filter?`                                                                                          | header label       |
| `ProgressSteps` | `StepItem`            | **`items`** (on `useSteps()`) — ORDERED: `value` + `label` + `description?` + `icon?` + `status?` (`"error" \| "skipped"`) + `validate?` (→ message \| `null`) + `content?` (node **or** lazy thunk) + `disabled?` / `className?` | step label         |
| `Tree`          | `TreeNode`            | **`nodes`** (on `useTree()`) — RECURSIVE: `id` + `label` + `children?` + `hasChildren?` + `leading?` / `trailing?` (node **or** state→node) + `ariaLabel?` / `disabled?` / `className?`                                           | row label          |

## Precedence (data-first components)

- `options` is the only authoring path. `Select`/`Combobox` render the trigger + listbox from it (and,
  for `Combobox`, own the query + built-in `contains` filter + empty/loading rows); a pinned action row
  comes from `actions`. `RadioGroup`/`CheckboxGroup`/`TagGroup` render one item per entry (flat or,
  for Radio, nested titled groups). There is no unmanaged/compound mode and no trailing `children`.

## One state owner — a hook instance is exclusive, not additive

Same rule as flat-only, applied to STATE instead of structure: **there must be exactly one way to
give a component its state.** A component that accepts a hook instance (`useTable()`, `useForm()`)
accepts **only** that — it must not also take the props that would build a second one.

`src/form/index.ts` has said it from the start: _"ONE shape: `const [form, Form] = useForm({…})` — the
hook owns the state + config, the `<Form>` it returns renders it. There is no `<Form defaultValues
onSubmit>` mode."_ `<Table>` holds the same line: it takes no `rows` / `columns` / `getRowId` /
`manual` of its own, and `<Tree>` holds it across FIVE stateful axes — expansion, selection, filter,
async and reorder all reach it through `useTree()`, never as props of its own. A second channel always costs the same two things — props that are **silently
dead** (whichever half is not driving reads them and nothing happens) and duplicates that **can
disagree** (two `getRowId`s, so React keys drift from the identity driving selection).

The fix is not a dev-warn — a warning polices a state the type invented (AGENTS §4). The instance
carries whatever the view needs (`UseTableResult` echoes back `columns` / `expansion` /
`disabledRows` / `getRowId`; `UseTreeResult` echoes back `nodes` plus the derived `visible` list that
the view and the keyboard model BOTH read, so they cannot disagree about what "the next row" means),
and the view's prop is **required**, so the second channel is unspellable.

**A hook that owns state does not therefore own the DATA.** `useTree` never mutates `nodes`: it
reports intent (`onChildrenLoaded`, `reorder.onMove`) and exports pure helpers the caller applies
(`attachChildren`, `applyTreeMove`). A hook-held shadow copy of the tree would be exactly the second
source of truth this section exists to delete — one that can disagree with the prop it came from. Two
extra lines at the call site is the whole cost.

Enforced by **`pnpm state:check`** (`scripts/check-state-owner.mjs`), reading `api-snapshot.md`:

1. a prop typed `Use*Result<…>` must be **required** — an optional instance means a fallback mode,
   which means a second owner;
2. an interface holding a `Use*Result<…>` prop must declare **no** prop that also appears in the
   matching `Use*Options`.

### Inside a prop, too — a switch travels with its settings

The gate compares TOP-LEVEL names, so the same defect can hide one level down. `paginate?: boolean`
beside seven flat paging props let `useTable({ paginate: false, defaultPageSize: 8 })` typecheck with
five of them dead. Both sides are now one object each:

```ts
paginate?: false | AtLeastOne<TablePaginateOptions>; // engine — slice, and the page state
pagination?: false | AtLeastOne<TablePaginationOptions>; // view — how the footer looks
```

`false` carries no settings, so the contradiction is unwritable. `AtLeastOne`
(`src/lib/at-least-one.ts`) makes `{}` a type error too, because an empty object is a second spelling
of "on with defaults". Nothing that `useTable()` owns may appear in the view's object — that is the
one-state-owner rule again, and `Table.test-d.tsx` is what holds it where the gate cannot see.

The cost, paid deliberately: a table is two statements instead of one, and rendering several in a
loop needs a child component (a hook cannot be called inside a `.map()`) — exactly the constraint
`useForm` already imposes.

## When adding a new list-driven component

1. Apply the decision rule → Tier A or B.
2. Tier A: define `<Name>Option` by extending the shared `Option`/`ListboxOption`; add an `options`
   prop; export **no** compound parts (any capability must land as a bounded option field / fixed enum
   / named slot like `actions` — never a render prop or `children`); lead the playground page +
   docs with `options`. Add the component name to the `TIER_A` allowlist in
   `scripts/check-compound-api.mjs` so the flat-only invariant is enforced.
3. Tier B: compound only (add to `TIER_B` with a one-line justification). Note the allowlist is
   **empty today** — reaching for it means arguing why a flat `options`/`items` channel genuinely
   cannot enumerate the control.
4. Update the tier table above.
