# List API policy — data-first, flat-only

> The authoritative rule for how **list-driven** components in `jenosizeui` shape their public API.
> AGENTS.md §11 is a short summary of this file; if the two disagree, **this file wins**.

## Why this exists

`jenosizeui` is **opinionated, not flexible** (AGENTS §1). A compound API (`X.Root` / `X.Item` /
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
> <Table
>   rows={invoices}
>   getRowId={(r) => r.id}
>   columns={[
>     { key: "invoice", header: "Invoice", sortable: true },
>     { key: "status", header: "Status", cell: (r) => <Badge color={tone(r.status)}>{r.status}</Badge> },
>     { key: "amount", header: "Amount", align: "end" },
>   ]}
> />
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
> | Function           | Signature                                     | Why it must be a function                                                                                                                        |
> | ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
> | `column.cell`      | `(row) => ReactNode`                          | the cell's content depends on the row; a `format` enum caps a table at whatever formats we can enumerate, and a real table always needs one more |
> | `expansion`        | `(row) => { children } \| { detail } \| null` | the return **type** is the union, so a row cannot be both a tree branch and a detail host — unrepresentable, not merely warned about             |
> | `rowActions.items` | `(row) => RowAction[]`                        | which actions a row offers is per-row (an archived row can't be archived); each `RowAction` is itself bounded data                               |
> | `column.value`     | `(row) => string \| number \| …`              | the sort/filter key when `cell` renders a non-primitive                                                                                          |
> | `getRowId`         | `(row) => string`                             | identity — the caller owns their key                                                                                                             |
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

| Tier                   | Components                                                                                                                                                             | Item shape                                                                                                                                                                                                      | API                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **A · data-first**     | `Select`, `Combobox`, `RadioGroup`, `CheckboxGroup`, `TagGroup` (via `options`); `DropdownMenu`, `Tabs`, `Breadcrumb` (via `items`); `Table` (via `columns` ＋ `rows`) | homogeneous `value` + `label` + fixed metadata (the `options` five); OR an **enumerable** union of actions (`DropdownMenu`) / panels (`Tabs`); OR an enumerable **column** set over caller-owned rows (`Table`) | flat-only — **no public compound parts** (enforced by `compound:check`) |
| **B · compound-first** | _(none today)_                                                                                                                                                         | would need genuinely heterogeneous parts a flat call cannot enumerate                                                                                                                                           | compound only — **no** `options` prop                                   |
| **C · single control** | `Checkbox`, `Switch`                                                                                                                                                   | not a list                                                                                                                                                                                                      | n/a                                                                     |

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

| Component       | Public type           | Definition                                                                                                                                              | `label` → …        |
| --------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `Select`        | `SelectOption`        | `= ListboxOption`                                                                                                                                       | trigger + row text |
| `Combobox`      | `ComboboxOption`      | `= ListboxOption` (identical shape; sourced from the neutral home, ending the old `Select` back-dependency)                                             | row text + chips   |
| `RadioGroup`    | `RadioOption`         | `extends Option` — **re-declares `label: string`** (required) + `hint?` + `className?`; `options` accepts nested groups                                 | item label         |
| `CheckboxGroup` | `CheckboxGroupOption` | `extends Option` — **re-declares `label: string`** (required) + `hint?`; flat rows, plus `selectAllLabel` / `allValues`                                 | item label         |
| `TagGroup`      | `TagOption`           | `extends Option` + `leading?` / `trailing?` (nodes — a count is `<Badge seamless>`, inheriting the pill's color) / `wrap?` / `truncate?` / `className?` | pill content       |
| `DropdownMenu`  | `DropdownMenuItem`    | recursive **`items`** union (action / separator / group / submenu / checkbox / radio)                                                                   | row label          |
| `Tabs`          | `TabItem`             | **`items`** — `value` + `label?` + `leading?` / `trailing?` + `content?` (node or lazy thunk)                                                           | tab label          |
| `Table`         | `TableColumn`         | **`columns`** ＋ `rows` — `key` + `header?` + `cell?` (data→node) + `sortable?` / `align?` / `pin?` / `overflow?` / `width?` / `filter?`                | header label       |

## Precedence (data-first components)

- `options` is the only authoring path. `Select`/`Combobox` render the trigger + listbox from it (and,
  for `Combobox`, own the query + built-in `contains` filter + empty/loading rows); a pinned action row
  comes from `actions`. `RadioGroup`/`CheckboxGroup`/`TagGroup` render one item per entry (flat or,
  for Radio, nested titled groups). There is no unmanaged/compound mode and no trailing `children`.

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
