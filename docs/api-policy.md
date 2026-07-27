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

## Tier classification

| Tier                   | Components                                                                                                            | Item shape                                                                                                                                    | API                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **A · data-first**     | `Select`, `Combobox`, `RadioGroup`, `CheckboxGroup`, `TagGroup` (via `options`); `DropdownMenu`, `Tabs` (via `items`) | homogeneous `value` + `label` + fixed metadata (the `options` five); OR an **enumerable** union of actions (`DropdownMenu`) / panels (`Tabs`) | flat-only — **no public compound parts** (enforced by `compound:check`) |
| **B · compound-first** | _(none today)_                                                                                                        | would need genuinely heterogeneous parts a flat call cannot enumerate                                                                         | compound only — **no** `options` prop                                   |
| **C · single control** | `Checkbox`, `Switch`                                                                                                  | not a list                                                                                                                                    | n/a                                                                     |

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

| Component       | Public type           | Definition                                                                                                                     | `label` → …        |
| --------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| `Select`        | `SelectOption`        | `= ListboxOption`                                                                                                              | trigger + row text |
| `Combobox`      | `ComboboxOption`      | `= ListboxOption` (identical shape; sourced from the neutral home, ending the old `Select` back-dependency)                    | row text + chips   |
| `RadioGroup`    | `RadioOption`         | `extends Option` — **re-declares `label: string`** (required) + `hint?` + `className?`; `options` accepts nested groups        | item label         |
| `CheckboxGroup` | `CheckboxGroupOption` | `extends Option` — **re-declares `label: string`** (required) + `hint?`; flat rows, plus `selectAllLabel` / `allValues`        | item label         |
| `TagGroup`      | `TagOption`           | `extends Option` + `leading?` / `trailing?` (nodes — a count `<Badge>` self-configures) / `wrap?` / `truncate?` / `className?` | pill content       |
| `DropdownMenu`  | `DropdownMenuItem`    | recursive **`items`** union (action / separator / group / submenu / checkbox / radio)                                          | row label          |
| `Tabs`          | `TabItem`             | **`items`** — `value` + `label?` + `leading?` / `trailing?` + `content?` (node or lazy thunk)                                  | tab label          |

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
