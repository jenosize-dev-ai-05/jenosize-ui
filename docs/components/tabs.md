# Tabs

> Compound tab navigation with fixed Untitled-UI styling — underline or pill, two sizes, horizontal/vertical, optional icon + count.

- **Status:** ready
- **Primitive:** Base UI `Tabs` (`Tabs.Root`, `Tabs.List`, `Tabs.Tab`, `Tabs.Indicator`, `Tabs.Panel`) — _gives roving focus, arrow-key navigation, `role="tab"`/`tablist`/`tabpanel`, tab↔panel id wiring, and a position-tracking indicator for free; the styling is ours._
- **Import:** `import { Tabs } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Tabs` is the Base UI `Tabs.Root` and owns the active `value` plus the `variant`/`size`/`orientation` context. `Tabs.List` renders the tab strip and the moving `Tabs.Indicator` internally (you never place the indicator yourself). Each `Tabs.Tab` is one trigger with an optional leading icon and trailing count badge. Each `Tabs.Panel` renders the content for the tab of the same `value`.

```
Tabs                       (Base UI Tabs.Root — owns value + variant/size/orientation context)
 ├─ Tabs.List              (Base UI Tabs.List — the strip; renders Tabs.Indicator internally)
 │   ├─ Tabs.Tab           (Base UI Tabs.Tab — [leadingIcon?] label [count?])
 │   └─ … more Tabs.Tab
 └─ Tabs.Panel             (Base UI Tabs.Panel — content for one value)
     └─ … more Tabs.Panel
```

## Usage

```tsx
import { Tabs } from "jenosizeui";
import { House, Users, Settings } from "lucide-react";

export function AccountTabs() {
  return (
    <Tabs defaultValue="overview" variant="underline" size="md">
      <Tabs.List aria-label="Account sections">
        <Tabs.Tab value="overview" leadingIcon={<House />}>
          Overview
        </Tabs.Tab>
        <Tabs.Tab value="members" leadingIcon={<Users />} count={8}>
          Members
        </Tabs.Tab>
        <Tabs.Tab value="settings" leadingIcon={<Settings />} disabled>
          Settings
        </Tabs.Tab>
      </Tabs.List>

      <Tabs.Panel value="overview">Overview content…</Tabs.Panel>
      <Tabs.Panel value="members">Members content…</Tabs.Panel>
      <Tabs.Panel value="settings">Settings content…</Tabs.Panel>
    </Tabs>
  );
}

// Pill style, controlled
<Tabs value={tab} onValueChange={setTab} variant="pill" size="sm">
  <Tabs.List aria-label="View">
    <Tabs.Tab value="grid">Grid</Tabs.Tab>
    <Tabs.Tab value="list">List</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel value="grid">…</Tabs.Panel>
  <Tabs.Panel value="list">…</Tabs.Panel>
</Tabs>;
```

## Props

### `Tabs` (root)

| Prop            | Type                                    | Default        | Description                                                       |
| --------------- | --------------------------------------- | -------------- | ----------------------------------------------------------------- |
| `value`         | `string`                                | —              | Controlled active tab value.                                      |
| `defaultValue`  | `string`                                | —              | Initial active tab (uncontrolled).                                |
| `onValueChange` | `(value: string, event: Event) => void` | —              | Fires when the active tab changes.                                |
| `variant`       | `"underline" \| "pill"`                 | `"underline"`  | Visual style of the tab strip; inherited by every tab.            |
| `size`          | `"sm" \| "md"`                          | `"md"`         | Tab padding, text, icon, and badge scale; inherited by every tab. |
| `orientation`   | `"horizontal" \| "vertical"`            | `"horizontal"` | Lay tabs in a row or a column.                                    |
| `className`     | `string`                                | —              | Layout/spacing overrides only (merged via `cn()`).                |
| `children`      | `ReactNode`                             | —              | One `Tabs.List` plus the `Tabs.Panel`s.                           |

### `Tabs.List`

| Prop         | Type        | Default | Description                                                                                                         |
| ------------ | ----------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| `aria-label` | `string`    | —       | Accessible name for the tablist (recommended). Use `aria-labelledby` instead if a visible heading already names it. |
| `className`  | `string`    | —       | Layout/spacing overrides only (merged via `cn()`).                                                                  |
| `children`   | `ReactNode` | —       | One or more `Tabs.Tab`.                                                                                             |

### `Tabs.Tab`

| Prop          | Type        | Default | Description                                                                                                  |
| ------------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| `value`       | `string`    | —       | **Required.** Links the tab to the `Tabs.Panel` with the same `value`.                                       |
| `leadingIcon` | `ReactNode` | —       | Optional leading icon; auto-sized per `size` and recolored to match tab state.                               |
| `count`       | `number`    | —       | Optional trailing count badge.                                                                               |
| `trailing`    | `ReactNode` | —       | Optional trailing node (icon/dot/badge) — the free-form counterpart of `leadingIcon`; renders after `count`. |
| `disabled`    | `boolean`   | `false` | Disables this single tab (skipped by keyboard nav).                                                          |
| `className`   | `string`    | —       | Layout/spacing overrides only (merged via `cn()`).                                                           |
| `children`    | `ReactNode` | —       | Tab label (keep to a short string).                                                                          |

### `Tabs.Panel`

| Prop          | Type        | Default | Description                                                                 |
| ------------- | ----------- | ------- | --------------------------------------------------------------------------- |
| `value`       | `string`    | —       | **Required.** Associates the panel with the `Tabs.Tab` of the same `value`. |
| `keepMounted` | `boolean`   | `false` | Keep the panel mounted (hidden) when inactive instead of unmounting it.     |
| `className`   | `string`    | —       | Layout/spacing overrides only (merged via `cn()`).                          |
| `children`    | `ReactNode` | —       | Panel content.                                                              |

## Variants

- **`variant`** — **`underline`** | `pill`
  - **`underline`** (default): the strip carries a 1px rule (`--color-border`) along the bottom edge (horizontal) / inline-start edge (vertical); the active tab text + icon are `--color-fg-brand`, and a 2px `Tabs.Indicator` bar in `--color-bg-brand` slides along that edge. No tab background.
  - `pill`: the strip is a `--color-bg-muted` track with `--radius-lg` and inner padding; a `--color-bg` `Tabs.Indicator` pill (`--radius-md`, `--shadow-sm`) slides behind the active tab; active text + icon are `--color-fg`. No edge rule.
- **`size`** — `sm` | **`md`**
  - `sm`: `text-sm`, `px-3 py-2`, `gap-1.5`, icon 20px, badge `text-xs`.
  - **`md`** (default): `text-sm`, `px-3.5 py-2.5`, `gap-2`, icon 20px, badge `text-xs`.
  - The icon is 20px at **both** sizes (Button parity — every size except Button's `xs` pins a 20px icon).
- **`orientation`** — **`horizontal`** | `vertical`
  - **`horizontal`**: List is a row; the indicator runs along the bottom edge (underline) / pills sit in a row (pill).
  - `vertical`: List is a column with left-aligned tabs; the indicator runs along the inline-start edge (underline) / pills stack (pill). Layout only — no token change.

## States

- **idle (unselected):** label + icon `--color-fg-muted`; count badge takes the house Badge gray-soft recipe — bg `--color-bg-subtle`, text `--color-fg-secondary`, 1px inset ring `--color-border` (so the chip stays visible on the pill's `--color-bg-muted` track). Label weight is `--font-weight-semibold` at **every** state (selection never changes the weight, so an active tab never grows wider and shifts its neighbors).
- **hover (unselected):** label + icon move **one ramp step** → `--color-fg-secondary` (Button-tertiary parity — never all the way to `--color-fg`, which would match the pill's selected text); `pill` variant adds a subtle `--color-bg-subtle` tab fill. Color changes ease with the house motion recipe (`transition-colors` 100ms linear) on both the tab and the badge.
- **focus-visible:** a 2px outset outline in `--color-ring` at a 2px offset (a CSS `outline`, not a ring — never clipped and never paints a `--color-bg` gap over the `pill` track). Keyboard only.
- **active (pressing):** no token change beyond the press feedback.
- **selected:** `underline` → label + icon `--color-fg-brand`, indicator bar `--color-bg-brand`; `pill` → label + icon `--color-fg`, indicator pill `--color-bg` + `--shadow-sm`; selected count badge switches to the Badge brand-soft recipe — bg `--color-bg-brand-soft`, text `--color-fg-brand`, inset ring `--color-utility-brand-border`. (Weight is unchanged — see idle.)
- **disabled:** the whole tab (label, icon, and badge) fades to `opacity-50` while keeping its color, plus `cursor-not-allowed`; no hover/indicator reaction; skipped by roving focus.
- **overflow (scroll + fade):** when the strip is wider than its container it scrolls along the orientation axis (horizontal by default, vertical when `orientation="vertical"`) — **always on, no prop.** A soft edge fade appears on whichever side still has hidden tabs and retracts once you reach that end. Only the scrolling tabs (plus the moving indicator) are masked; the underline baseline / pill surface lives on a static outer wrapper, so the **border stays crisp** and never scrolls or fades. The native scrollbar is hidden — the fade is the sole affordance.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand`, `--color-bg-brand-soft`
- Foreground: `--color-fg`, `--color-fg-muted`, `--color-fg-secondary` (hover + idle badge text), `--color-fg-brand` (disabled is `opacity-50`, not a color swap)
- Borders: `--color-border` (underline rule + idle badge ring), `--color-utility-brand-border` (selected badge ring)
- Focus ring: `--color-ring`
- Radii: `--radius-sm`, `--radius-md`, `--radius-lg`
- Shadow: `--shadow-sm`
- Typography: `--text-sm` (+ `--text-sm--line-height`), `--text-xs` (+ `--text-xs--line-height`), `--font-weight-medium`, `--font-weight-semibold`

## Accessibility

- **From Base UI Tabs (free):** `role="tablist"` on `Tabs.List`, `role="tab"` + `aria-selected` + `aria-controls` on each `Tabs.Tab`, `role="tabpanel"` + `aria-labelledby` on each `Tabs.Panel`, with the tab↔panel `id` wiring generated automatically; roving tabindex (only the active tab is tabbable); Arrow keys move along the orientation axis (Left/Right when horizontal, Up/Down when vertical), Home/End jump to the first/last enabled tab, disabled tabs are skipped; activate-on-focus (focusing a tab selects it); the moving `Tabs.Indicator` exposes its position/size via CSS vars to drive the slide animation.
- **What we add:** the focus outline is `focus-visible`-only (keyboard), never on mouse click; selection is conveyed by both color **and** the indicator bar/pill (not color alone); the count badge is decorative and marked `aria-hidden`, so it is not part of the tab's accessible name — fold the number into the label text if it must be announced; `Tabs.List` needs a name via `aria-label` or `aria-labelledby`.

## Fixed by design (what we deliberately do NOT expose)

- Only two variants — `underline` | `pill`. No segmented/“button group”, bordered-card, or full-bleed variants.
- Only `sm` | `md` — no `lg`/`xl`.
- No custom colors — selection is always brand (underline) / neutral pill; no per-tab color or status props.
- No polymorphic `as`/`render` prop on the public surface.
- `Tabs.Indicator` is internal and fixed — you cannot place, restyle, or remove it; the slide animation is built in.
- `count` is a `number` only — for arbitrary trailing content (a status dot, colored badge, icon) use the `trailing` node slot.
- `leadingIcon` (open) pairs with the `trailing` node slot; there's still no built-in close button (tabs are not closeable).
- Activation is automatic (activate-on-focus) and keyboard looping is on — not configurable.
- `value` is a `string` only — no numbers or object values.
- Overflow handling is fixed: an overflowing strip **scrolls with an edge fade** (always on, see [States](#states)) — there is no prop to toggle it, no wrap, and no “more”/dropdown-menu collapse.
- `className` is layout/spacing only — it cannot restyle tabs, the track, the indicator, or the badge.

## Do / Don't

- ✅ Name the strip with `aria-label` on `Tabs.List` and keep labels short.
- ✅ Match each `Tabs.Panel` `value` to its `Tabs.Tab` `value`; pair `defaultValue`/`value` with the right one.
- ✅ Use `pill` for compact in-page view switches, `underline` for primary page sections.
- ✅ Use `keepMounted` when a panel holds form state you don't want to lose on tab switch.
- ✅ Use `className` only for outer width/margins (e.g. `className="w-full"`).
- ❌ Don't hardcode hex/oklch or `dark:` overrides — the semantic tokens flip with `.dark` automatically.
- ❌ Don't pass color/variant props to recolor a tab — selection styling is fixed.
- ❌ Don't put close buttons into a tab (tabs aren't closeable); keep tab content to `leadingIcon` + label + `count`/`trailing`.
- ❌ Don't use `className` to override the indicator, track, ring, or badge.
