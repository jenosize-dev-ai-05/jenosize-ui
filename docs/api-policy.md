# List API policy — data-first with escape hatch

> The authoritative rule for how **list-driven** components in `jenosizeui` shape their public API.
> AGENTS.md §11 is a short summary of this file; if the two disagree, **this file wins**.

## Why this exists

`jenosizeui` is **opinionated, not flexible** (AGENTS §1). A compound API (`X.Root` / `X.Item` /
… as JSX children, à la Radix/shadcn) exists to give consumers _structural freedom_ — the opposite
of what this library promises. It also caused real problems: `Select` shipped an `items` metadata
prop **and** required matching `Select.Item` children, so `value`/`label` had to be authored twice;
the prop name `items` collided with Base UI's own collection prop; and `SelectOption` lived in
`Select.tsx` with `Combobox` importing it backwards.

So list-driven components lead with **data** and keep compound as an **escape hatch**.

## The decision rule

> A list-driven component is **data-first** — it leads with a canonical `options` prop and keeps its
> compound parts exported as an escape hatch — **if and only if** every item reduces to
> `value + label + a fixed set of display metadata` **and** the item set is **homogeneous** (every
> item drawn from the same shape).
>
> Otherwise it is **compound-first**: no `options` prop; the consumer authors each part.

## Tier classification

| Tier                   | Components                                     | Item shape                                                                                                                   | API                                                           |
| ---------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **A · data-first**     | `Select`, `Combobox`, `RadioGroup`, `TagGroup` | homogeneous — `value` + `label` + fixed display metadata                                                                     | canonical `options` prop; compound parts kept as escape hatch |
| **B · compound-first** | `DropdownMenu`, `Tabs`                         | heterogeneous — actions / `CheckboxItem` / `RadioItem` / `Separator` / submenus (Dropdown); arbitrary `Panel` content (Tabs) | compound only — **no** `options` prop                         |
| **C · single control** | `Checkbox`, `Switch`                           | not a list                                                                                                                   | n/a                                                           |

> **Known gap:** `RadioGroup` exists but there is **no `CheckboxGroup`** (multi-checkbox selection is
> currently expressed via `Select`/`Combobox` `selectionIndicator="checkbox"`, `DropdownMenu.CheckboxItem`,
> or `TagGroup`). Revisit if a first-class checkbox group is needed — it would be Tier A.

## What "data-first with escape hatch" means in practice

1. **`options` is the canonical API.** Playground pages and docs lead with `<Select options=… />`.
2. **The compound parts stay exported** (`Select.Root` / `.Trigger` / `.Content` / `.Item` / …) for
   the cases data can't express: a custom footer row, per-row nodes, `Combobox`'s `Empty`/`Loading`,
   async search. `Select`/`Combobox` became **callable** via `Object.assign(FlatComponent, { Root, … })`
   (`RadioGroup`/`TagGroup` already were); passing **no** `options` makes `<Select>` a thin alias of
   `<Select.Root>`.
3. **One prop name: `options`.** Never `items` (that collided with Base UI's collection prop). The old
   `items` metadata channel on `Select`/`Combobox` was removed and folded into `options`.
4. **Groups use the nested shape** `(Option | { label: string; options: Option[] })[]` — never a flat
   `group?` field. Groups apply to `Select`/`Combobox` only (`RadioGroup`/`TagGroup` are flat-only).
5. **Each component extends a shared base — not one universal `Option`.** The four controls carry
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
  supportingText?;
  avatar?;
  dot?;
  leadingIcon?;
  trailingIcon?;
}
function buildOptionMap(options): Map<string, O>; // value → option (feeds trigger mirror / chips)
function mapOptions(options, { item, group }): ReactNode; // shared flat/group iterator; per-component leaf renderers
```

`Option` / `OptionGroup` / `OptionOrGroup` / `isOptionGroup` are re-exported from the package barrel;
the rest are internal (like `control-size.ts`). Each component re-exports its own option type.

### Per-component option types

| Component    | Public type      | Definition                                                                                                  | `label` → …        |
| ------------ | ---------------- | ----------------------------------------------------------------------------------------------------------- | ------------------ |
| `Select`     | `SelectOption`   | `= ListboxOption`                                                                                           | trigger + row text |
| `Combobox`   | `ComboboxOption` | `= ListboxOption` (identical shape; sourced from the neutral home, ending the old `Select` back-dependency) | row text + chips   |
| `RadioGroup` | `RadioOption`    | `extends Option` — **re-declares `label: string`** (required) + `description?: string`                      | item label         |
| `TagGroup`   | `TagOption`      | `extends Option` + `count?` / `avatarSrc?` / `avatarAlt?` / `dot?`                                          | pill content       |

## Precedence (data-first components)

- **`options` provided** → managed mode. `Select`/`Combobox` render `Trigger` + `Content` (and, for
  `Combobox`, own the query + built-in `contains` filter + empty/loading rows); any escape-hatch extras
  go through a `footer` prop. `RadioGroup`/`TagGroup` render one item per entry, then render `children`
  after them.
- **`options` omitted** → the callable component is a thin alias of its `Root`; the consumer composes
  the compound parts themselves.
- **Explicit item props win** over the `options` metadata for the same value (compound mode).

## When adding a new list-driven component

1. Apply the decision rule → Tier A or B.
2. Tier A: define `<Name>Option` by extending the shared `Option`/`ListboxOption`; add an `options`
   prop; keep the compound parts exported; lead the playground page + docs with `options`.
3. Tier B: compound only.
4. Update the tier table above.
