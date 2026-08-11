# DropdownMenu

> Action menu triggered by a button, expressed as flat data: a `trigger` element + a recursive `items` array (actions, separators, groups, submenus, checkbox items, radio clusters) with leading icons, trailing shortcuts, and pinned header/footer node slots.

- **Status:** ready
- **Primitive:** Base UI Menu (`Menu.Root`, `Trigger`, `Portal`, `Positioner`, `Popup`, `Item`, `Group`, `GroupLabel`, `CheckboxItem` + `CheckboxItemIndicator`, `RadioGroup`, `RadioItem` + `RadioItemIndicator`, `Separator`, `SubmenuRoot`, `SubmenuTrigger`) — best-in-slot: full keyboard nav, typeahead, focus trap, scroll-lock, nested submenu timing and ARIA roles are handled for us.
- **Import:** `import { DropdownMenu } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`DropdownMenu` is **flat and data-driven** (like `Select` / `Combobox` / `RadioGroup` / `TagGroup`): there are no compound parts (`DropdownMenu.Item` etc. do not exist). You pass a `trigger` element and the whole menu as an `items` array. Each entry is one of six kinds, discriminated structurally, and **submenus reuse the same `items` key at any depth** (fully recursive). Two bounded node slots — `header` and `footer` — pin a free-form card/button above and below the scrollable list (the flat analog of `Dialog`'s `title` / `footer` slots).

```
DropdownMenu                         (flat, prop-driven)
 ├─ trigger      <Button/> / <ButtonUtility/> / any element (render-composed)
 ├─ header?      pinned node above the list (e.g. a profile card)
 ├─ items[]      the whole menu, as data:
 │   ├─ { label, leading?, trailing?, shortcut?, variant?, active?, disabled?, … }        action
 │   ├─ { separator: true }                                                               rule
 │   ├─ { group, items[] }                                                                titled cluster
 │   ├─ { label, leading?, active?, items[] }                                             submenu (recursive)
 │   ├─ { type: "checkbox", label, checked?, onCheckedChange?, selectionIndicator? }      toggle
 │   └─ { type: "radio", options[], value?, onValueChange? }                              single-select cluster
 └─ footer?      pinned node below the list (e.g. an action button)
```

#### Anatomy of a framed popup

With `header` or `footer` set, the **box and the menu are different elements**:

```
Positioner
 └─ div            the visual box (radius, fill, ring, shadow, clipping, motion)
     ├─ header?    pinned chrome — outside the menu
     ├─ [role=menu]  the scrollable item list
     └─ footer?    pinned chrome — outside the menu
```

`role="menu"` may own only rows, groups and separators. A `footer` holding a control would otherwise
put a focusable `<button>` inside the menu, which fails axe `aria-required-children` and — worse —
leaves that control unreachable for a screen reader in menu mode, because it is not a row. A popup
with pinned chrome is a container that HOLDS a menu, so that is what it renders.

Without either slot nothing splits: `Menu.Popup` is the box, exactly as before.

One width consequence: the box is the wrapper, so `header` / `footer` are block siblings of the menu
and **participate in the popup's content width** alongside the rows. A slot node with unbounded text
(an `<AvatarLabelGroup>` truncates its subtitle but not its title, so a long email is one line as
wide as the string) will drive the whole popup out to the 22rem cap — bound your own node, or pin the
width with `className`, as the account-menu example does.

## Usage

```tsx
import { useState } from "react";
import { DropdownMenu, Button } from "jenosize-ui";
import { Settings, User, LogOut, Plus, Copy, ChevronDown } from "lucide-react";

export function AccountMenu() {
  const [density, setDensity] = useState("comfortable");
  const [showArchived, setShowArchived] = useState(true);

  return (
    <DropdownMenu
      size="md"
      trigger={
        <Button variant="secondary" trailing={<ChevronDown />}>
          Options
        </Button>
      }
      items={[
        {
          group: "My account",
          items: [
            { label: "Profile", leading: <User />, shortcut: "⌘P" },
            { label: "Settings", leading: <Settings /> },
          ],
        },
        { separator: true },
        { type: "checkbox", label: "Show archived", checked: showArchived, onCheckedChange: setShowArchived },
        { separator: true },
        {
          type: "radio",
          label: "Density",
          value: density,
          onValueChange: setDensity,
          options: [
            { value: "comfortable", label: "Comfortable" },
            { value: "compact", label: "Compact" },
          ],
        },
        { separator: true },
        {
          label: "New",
          leading: <Plus />,
          items: [{ label: "From template", leading: <Copy /> }, { label: "Blank" }],
        },
        { separator: true },
        { label: "Sign out", leading: <LogOut />, variant: "destructive" },
      ]}
    />
  );
}
```

For an icon-only ⋮ overflow menu, compose a `ButtonUtility` as the trigger — there is no built-in dots trigger:

```tsx
<DropdownMenu trigger={<ButtonUtility variant="tertiary" icon={<EllipsisVertical />} title="Row actions" />} items={rowActions} />
```

## Props

| Prop           | Type                                     | Default    | Description                                                                                                                                                                                                                                |
| -------------- | ---------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `items`        | `readonly DropdownMenuItem<V>[]`         | —          | The whole menu, as data (action / separator / group / submenu / checkbox / radio; recursive).                                                                                                                                              |
| `trigger`      | `ReactElement`                           | —          | Element that opens the menu (e.g. a `<Button>` / `<ButtonUtility>`), composed via Base UI's render.                                                                                                                                        |
| `size`         | `"sm" \| "md" \| "lg"`                   | `"md"`     | Density of every row (item padding, text and icon size).                                                                                                                                                                                   |
| `side`         | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"` | Preferred placement against the trigger (8px offset; collision-aware).                                                                                                                                                                     |
| `align`        | `"start" \| "center" \| "end"`           | `"start"`  | Alignment along the chosen side.                                                                                                                                                                                                           |
| `open`         | `boolean`                                | —          | Controlled open state.                                                                                                                                                                                                                     |
| `defaultOpen`  | `boolean`                                | `false`    | Uncontrolled initial open state.                                                                                                                                                                                                           |
| `onOpenChange` | `(open: boolean) => void`                | —          | Fires when the open state changes.                                                                                                                                                                                                         |
| `modal`        | `boolean`                                | `true`     | Trap focus + lock background scroll while open.                                                                                                                                                                                            |
| `header`       | `ReactNode`                              | —          | Pinned node above the item list (e.g. a profile card); renders with a bottom hairline. Counts toward the popup's content width — bound your own node.                                                                                      |
| `footer`       | `ReactNode`                              | —          | Pinned node below the item list (e.g. an action button); renders with a top rule. Rendered OUTSIDE `role="menu"` — see **Anatomy of a framed popup**.                                                                                      |
| `dividers`     | `"line" \| "dot" \| "dashed" \| "none"`  | `"line"`   | How the rules under `header` and above `footer` are drawn — the library-wide texture vocabulary ([rule-policy](../rule-policy.md)). Only visible when `header`/`footer` is set; the rule BETWEEN two rows is a `{ separator: true }` item. |
| `className`    | `string`                                 | —          | **Layout/spacing only** for the popup (e.g. pinning a width — the default is content-width), merged via `cn()`. Wider than 22rem also needs `max-w-none`.                                                                                  |

### The `items` union

Each entry is one of six kinds. All `leading` / `trailing` nodes auto-size to the menu `size`.

`Action` — the default kind (no discriminant):

| Field          | Type                         | Description                                                                                                                                                                                                                                      |
| -------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`           | `string`                     | Stable identity → React key. See **Identity** below.                                                                                                                                                                                             |
| `label`        | `ReactNode`                  | Row label.                                                                                                                                                                                                                                       |
| `leading`      | `ReactNode`                  | Leading icon (fg-quaternary).                                                                                                                                                                                                                    |
| `trailing`     | `ReactNode`                  | Trailing node (icon/badge/kbd), after `shortcut`.                                                                                                                                                                                                |
| `shortcut`     | `string`                     | Trailing keyboard-shortcut hint (muted).                                                                                                                                                                                                         |
| `variant`      | `"default" \| "destructive"` | Tone; `destructive` = error fg + error-soft highlight.                                                                                                                                                                                           |
| `active`       | `boolean`                    | The current destination — brand mark + `aria-current="page"`.                                                                                                                                                                                    |
| `disabled`     | `boolean`                    | Fades to opacity-50; reachable by keyboard, not activatable.                                                                                                                                                                                     |
| `render`       | `React.ReactElement`         | Render the row as your own element — the router escape hatch. **Wins over `href`** and over the provider's app-wide `link`. A collapsed `<SidebarNavigation>` branch flies out as one of these, and forwards each row's own `render` through it. |
| `onClick`      | `(event) => void`            | Click handler (menu closes unless `closeOnClick: false`).                                                                                                                                                                                        |
| `href`         | `string`                     | Render the row as a link.                                                                                                                                                                                                                        |
| `closeOnClick` | `boolean`                    | Keep the menu open after a click (default: closes).                                                                                                                                                                                              |

`Separator` — `{ separator: true }`.

`Group` — `{ id?, group: ReactNode; items: DropdownMenuItem[] }` — a titled cluster (aria-labelledby-wired heading).

`Submenu` — `{ id?, label, leading?, items: DropdownMenuItem[], active?, disabled? }` — an entry with nested `items`; recursive to any depth. Opens on the right, top-aligned, overlapping the parent by 6px. `active` marks the **branch that holds the current destination** — same brand mark, but no `aria-current` (it is a path, not a destination, and only one element on a page may claim it).

`Checkbox` — `{ type: "checkbox", id?, label, checked?, defaultChecked?, onCheckedChange?, leading?, selectionIndicator?, disabled? }`. The marker sits leading when the row has no icon, trailing when it does; `selectionIndicator: "checkbox"` swaps the brand checkmark for a real checkbox box.

`Radio` — `{ type: "radio", id?, options: { value, label, leading?, disabled? }[], value?, defaultValue?, onValueChange?, label? }` — a single-select cluster. Its option rows key by their own `value`.

#### Identity — set `id` when `items` can change shape

A row with no `id` keys by its POSITION in the array. That is fine for a fixed menu, and wrong the
moment the array is reordered or filtered while a row holds **uncontrolled** state
(`defaultChecked` / `defaultValue`) or a submenu is open: React reuses the instance that was at
that index, so the state stays with the slot instead of the row — filter one row out and its
neighbour inherits the toggle. Nothing errors; the wrong row simply reads as checked.

There is nothing to derive an identity from (`label` is a `ReactNode`, not a string), so it is
explicit. Controlled rows — you own `checked` / `value` — don't need it.

```tsx
// SAFE to filter: state follows the id, not the index.
items={all.filter(matchesQuery).map((c) => ({ type: "checkbox", id: c.key, label: c.name, defaultChecked: c.on }))}
```

## Variants

- **`size`**: **`md`** | `sm` | `lg`. Drives item padding, text size and icon size. `md` is the Untitled UI density; `sm`/`lg` are house extrapolations.
  - `sm` — text-sm, icon 16px @ 2.25px stroke, gap-1.5, tighter item padding.
  - **`md`** — text-sm, icon 16px @ 2.25px stroke, gap-2, default item padding (px-2.5 py-2).
  - `lg` — text-md, icon 20px, gap-2.5, looser item padding (`rounded-[10px]` rows).
- **action `variant`**: **`default`** | `destructive`.
  - **`default`** — semibold label `--color-text-secondary` (darkens to `--color-text-secondary_hover` while highlighted), icon `--color-fg-quaternary`, shortcut `--color-text-quaternary`; highlight bg `--color-bg-secondary`.
  - `destructive` — label + icon `--color-text-error-primary`; highlight bg `--color-bg-error-primary`. (House extension — no Untitled UI counterpart.)
- **checkbox `selectionIndicator`**: **`checkmark`** | `checkbox` — brand check glyph vs a real checkbox box (brand fill when checked).

The popup surface itself has no visual variants: one fixed look (`--color-bg-primary` surface, inset `--color-border-secondary_alt` translucent hairline ring, `--shadow-lg`, `rounded-lg` (8px)) with a **content-driven width** — `w-fit` (the widest row is the width), floored at `min-w-36` / 144px so a one-row menu cannot become a sliver beside a 28px ⋮ trigger, and capped at `min(var(--available-width), 22rem)`, where a long label ellipsizes. Every non-label slot (leading, shortcut, trailing, selection indicator, submenu chevron) is `shrink-0`, so the label is the only thing that gives.

## States

- **focus-visible (trigger):** the trigger element owns its own focus ring (e.g. a `Button`'s 2px outset `--color-focus-ring` outline). Base UI sets `data-popup-open`.
- **open (Content):** mount transition — fade + 2px directional slide, 150ms ease-out in / 100ms ease-in out (shared `POPUP_MOTION`); transform-origin follows `data-side`.
- **highlighted (row):** pointer hover or keyboard focus (`data-highlighted`) → bg `--color-bg-secondary` (or `--color-bg-error-primary` for destructive), label darkens to `--color-text-secondary_hover`. Rows transition at 100ms linear. No separate pressed restyle (press rides the hover look, matching Untitled UI).
- **focus-visible (rows):** keyboard nav additionally draws a 2px **inset** `--color-focus-ring` outline on top of the highlight bg.
- **active (the current destination):** `active: true` → fill `--color-bg-brand-primary`, label + leading icon (+ submenu chevron) `--color-text-brand-secondary`, and `aria-current="page"` on an action row. Highlighting it steps the fill to `--color-utility-brand-100` rather than dropping back to the neutral one, and an active submenu keeps the mark the whole time it is open. **Always brand — there is no accent axis**, because the menu's own highlight already owns the neutral fill, so a neutral current row would be indistinguishable from the row the pointer is over (weight is unavailable too: every row is already `font-semibold`). This is _where you are_, not _what you picked_ — for the latter use a checkbox/radio row.
- **selected (checkbox/radio):** check in `--color-text-brand-secondary` (`data-checked`), pinned at 16px @ 2.25px stroke — leading when the row has no icon, trailing when it does; unchecked reserves the space. `selectionIndicator: "checkbox"` swaps the glyph for a checkbox box (brand fill + `--color-border-brand-solid` ring when checked).
- **open (submenu):** submenu open → `data-popup-open` keeps the highlight bg; chevron rests at `--color-fg-quaternary`.
- **disabled (any row):** `opacity-50` + `cursor-not-allowed`, color retained (LOCKED house rule); still reachable by keyboard (`aria-disabled`) but not activatable.

## Tokens used

- `--color-bg-primary` — popup surface (+ unchecked checkbox-box fill)
- `--color-bg-secondary` — item highlight (hover/keyboard)
- `--color-bg-error-primary` — destructive item highlight
- `--color-bg-brand-solid` — checked checkbox-box fill
- `--color-text-secondary` / `--color-text-secondary_hover` — item label resting / highlighted
- `--color-fg-quaternary` — leading icon, submenu chevron, trailing nodes
- `--color-text-quaternary` — group label text + shortcut addon
- `--color-bg-brand-primary` / `--color-utility-brand-100` — the active (current-destination) row, resting / highlighted
- `--color-text-brand-secondary` — checkmark selection indicator, and the active row's label + leading icon + chevron
- `--color-fg-white` — check glyph inside the checked checkbox box
- `--color-text-error-primary` — destructive item label + icon
- `--color-border-secondary` — separator + header/footer hairline
- `--color-border-secondary_alt` — popup inset translucent hairline ring
- `--color-border-primary` / `--color-border-brand-solid` — checkbox-box ring unchecked / checked
- `--color-focus-ring` — row inset keyboard outline
- `--shadow-lg` — popup elevation
- `rounded-lg` (8px) — popup corner radius
- `rounded-md` (6px) — item corner radius (sm/md)
- `rounded-[10px]` — item corner radius (lg)
- `--font-sans` — all text
- `--font-weight-medium` — shortcut addon
- `--font-weight-semibold` — item labels + group labels
- `--text-sm`, `--text-sm--line-height` — item text (sm/md)
- `--text-md`, `--text-md--line-height` — item text (lg)
- `--text-xs`, `--text-xs--line-height` — group label + shortcut text

## Accessibility

Provided by Base UI Menu (free): `role="menu"` / `menuitem` / `menuitemcheckbox` / `menuitemradio`, `aria-haspopup` + `aria-expanded` on the trigger, roving focus, full keyboard model (Up/Down move, Home/End jump, type-ahead first-letter search, Enter/Space activate, Esc closes and returns focus to trigger), submenu open on ArrowRight / close on ArrowLeft with hover-intent timing, RTL mirroring, modal focus trap + background scroll-lock, and `aria-checked` on checkbox/radio items.

We add: the visible focus-ring + highlight styling, the leading-icon / shortcut / trailing / check / chevron slots, the `size` scaling, and `aria-hidden` on the menu's OWN glyphs (check / chevron / checkbox box) — a `leading`/`trailing` node you pass keeps its own a11y semantics (`docs/slot-policy.md`). Disabled rows stay focusable (`aria-disabled`) so screen-reader users can perceive them — activation is blocked, matching ARIA menu guidance. An icon-only trigger (e.g. a `ButtonUtility`) must carry its own accessible name.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** (`DropdownMenu.Item` etc.) — the whole menu is the `items` array. Composition of the trigger and header/footer slots is via elements/nodes you pass.
- No polymorphic `as` prop — a row renders as a link via its `href`.
- No color/tone props beyond action `variant: "default" | "destructive"` — no arbitrary item colors.
- No `xl` size — only `sm` | `md` | `lg`.
- No popup style props (radius, shadow, padding, background, arrow toggle) — the surface look is fixed; `className` is for layout only (e.g. pinning the popup width, which is otherwise content-driven).
- No `sideOffset`/`alignOffset` positioning knobs — the trigger-to-popup gap is fixed internally (8px root / −6px overlapping submenus, matching Untitled UI); only the `side`/`align` enums are exposed.
- No built-in search/filter field inside the menu (use a Combobox/Command component for that).
- No custom open/close animation knobs — one fixed transition.

## Do / Don't

- ✅ Pass a `@jenosize-ui` `Button` (or `ButtonUtility` for a ⋮ overflow) as the `trigger`.
- ✅ Group related actions with a `{ group, items }` entry, and separate distinct clusters with `{ separator: true }`.
- ✅ Nest submenus by giving an entry its own `items` — same shape at any depth.
- ✅ Use the `header` / `footer` slots for a profile card or a full-width action button around the list.
- ✅ Reserve action `variant: "destructive"` for irreversible actions (Delete, Sign out).
- ❌ Don't pass color/background utilities through `className` to restyle the popup — use the `variant` field and tokens.
- ❌ Don't build a typeahead/search box into the menu — reach for a Combobox/Command instead.
- ❌ Don't nest more than ~2 submenu levels; deep menus hurt keyboard + pointer usability.
- ❌ Don't use a checkbox/radio row for a one-shot action — use a plain action row.
