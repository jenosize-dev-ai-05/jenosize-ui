# HeaderNavigation

> The app's primary navigation **bar** — the horizontal sibling of `SidebarNavigation`, sharing its item model and its longest-prefix active matching. One `items` tree renders the bar, the second tier, and the mobile sheet.

- **Status:** ready
- **Primitive:** none for the bar itself — our own `<header>` + `<nav>` + `<ul>`. Behaviour it needs, it **composes**: `Drawer` (Base UI `Dialog`) is the mobile sheet, `SidebarNavigation` renders the tree inside it, `Tabs` (Base UI `Tabs`) is the optional second tier, `ButtonUtility` + `Tooltip` are the hamburger. HeaderNavigation owns no popup, no focus management, and no open state.
- **Import:** `import { HeaderNavigation } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`HeaderNavigation` is flat and data-driven. Its rows are **destinations, not a value selection**, so the data prop is `items` (AGENTS §11) — the same `NavLink` tree `SidebarNavigation` takes, from `src/lib/nav.ts`. One tree, two layouts.

```
<HeaderNavigation>
  logo      →  node slot — the brand mark (wrapped in a home link by `logoHref`)
  items     →  tier 1: the primary destinations
  actions   →  node slot — the trailing edge of tier 1 (search · alerts · account)
  ┌ tier 2 — only when the current item has children, or `subItems` is passed ────┐
  │ secondary="buttons"  →  the same chip row, one level down                     │
  │ secondary="tabs"     →  an underline <Tabs> strip                             │
  │ secondaryActions     →  node slot — usually a search <Input size="sm">        │
  └──────────────────────────────────────────────────────────────────────────────┘
  mobile="sheet"  →  below `lg`: a <Drawer> holding a <SidebarNavigation> of the same items
```

**The second tier is derived, not declared.** It is whichever top-level item the route falls under, plus that item's own `items` — so the two bars cannot drift apart when the route changes, and there is no second array to keep in sync. `subItems` overrides it for the case where the sub-nav comes from elsewhere (a route loader).

### Two layouts, one tree — and the shapes differ on purpose

The same `NavLink` renders differently in a bar and in a column, because the affordances differ:

| A row with `items` | in `HeaderNavigation`                        | in `SidebarNavigation`                                           |
| ------------------ | -------------------------------------------- | ---------------------------------------------------------------- |
| renders as         | a plain link; its children become **tier 2** | a **disclosure** that expands in place (a flyout when collapsed) |
| depth              | one level (tier 1 → tier 2)                  | recursive, as deep as the tree goes                              |

A bar has one horizontal line to spend, so depth goes into the second tier; a column can nest. That is also why the mobile sheet is a `SidebarNavigation` rather than a squeezed bar.

## Usage

```tsx
import { HeaderNavigation, Avatar, Badge, ButtonUtility, Input } from "jenosize-ui";
import { House, BarChart3, Settings, Search, Bell } from "lucide-react";

const items = [
  { label: "Dashboard", href: "/dashboard", leading: <House /> },
  {
    label: "Reports",
    href: "/reports",
    leading: <BarChart3 />,
    items: [
      { label: "Overview", href: "/reports" },
      { label: "Funnels", href: "/reports/funnels" },
    ],
  },
  {
    label: "Settings",
    href: "/settings",
    leading: <Settings />,
    items: [
      { label: "Profile", href: "/settings/profile" },
      {
        label: "Members",
        href: "/settings/members",
        trailing: (
          <Badge seamless shape="pill" size="sm">
            8
          </Badge>
        ),
      },
    ],
  },
];

export function AppHeader({ route }: { route: string }) {
  return (
    <HeaderNavigation
      items={items}
      activeHref={route}
      logo={<AcmeLogo />}
      logoHref="/"
      sticky
      actions={
        <>
          <ButtonUtility variant="tertiary" icon={<Search />} tooltip="Search" tooltipSide="bottom" />
          <ButtonUtility variant="tertiary" icon={<Bell />} tooltip="Notifications" tooltipSide="bottom" />
          <Avatar size="sm" name="Olivia Rhye" />
        </>
      }
      secondaryActions={<Input size="sm" leading={<Search />} placeholder="Search" aria-label="Search" />}
    />
  );
}

// The tabs tier
<HeaderNavigation items={items} activeHref={route} secondary="tabs" />;

// Centered nav, no second tier at all
<HeaderNavigation items={items} activeHref={route} align="center" secondary="none" />;
```

## Props

| Prop               | Type                                    | Default     | Description                                                                                                                                                                                                                           |
| ------------------ | --------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`            | `NavLink[]`                             | —           | **Required.** Tier 1. An item's `items` become the second tier while it is current, and its nested list inside the mobile sheet.                                                                                                      |
| `activeHref`       | `string`                                | —           | The app's current route. Prefix-matched, longest match wins — see [Route matching](#route-matching).                                                                                                                                  |
| `onNavigate`       | `(item: NavLink, event) => void`        | —           | Fires when any row is activated (either tier, and in the sheet), before the row's own `onClick`.                                                                                                                                      |
| `logo`             | `ReactNode`                             | —           | The brand mark at the leading edge. The caller owns its size.                                                                                                                                                                         |
| `logoHref`         | `string`                                | —           | Wraps `logo` in a home link named "Go to homepage". Omit for a decorative mark.                                                                                                                                                       |
| `actions`          | `ReactNode`                             | —           | The trailing edge of tier 1. There is no default action set — see [Fixed by design](#fixed-by-design-what-we-deliberately-do-not-expose).                                                                                             |
| `secondary`        | `"buttons" \| "tabs" \| "none"`         | `"buttons"` | How the second tier renders. `none` suppresses it even when the current item has children.                                                                                                                                            |
| `subItems`         | `NavLink[]`                             | —           | Override the derived second tier.                                                                                                                                                                                                     |
| `secondaryActions` | `ReactNode`                             | —           | The trailing edge of tier 2 — typically a search `<Input size="sm">`. Not rendered under `secondary="tabs"` (the strip owns the row).                                                                                                 |
| `align`            | `"start" \| "center"`                   | `"start"`   | Where the primary nav sits between the logo and the actions.                                                                                                                                                                          |
| `dividers`         | `"line" \| "dot" \| "dashed" \| "none"` | `"line"`    | The bar's seams — its bottom edge against the page, and the seam above a `secondary` tier. The library-wide texture vocabulary ([rule-policy](../rule-policy.md)); `"none"` drops them on a coloured hero that supplies its own edge. |
| `sticky`           | `boolean`                               | `false`     | Pin the bar at `top-0 z-20`; a tabs tier docks under it. See [Sticky](#sticky).                                                                                                                                                       |
| `mobile`           | `"sheet" \| "none"`                     | `"sheet"`   | Below `lg`: the built-in `<Drawer>` sheet of the same items, or nothing (your app owns it).                                                                                                                                           |
| `aria-label`       | `string`                                | `"Main"`    | Accessible name for the primary `<nav>` landmark.                                                                                                                                                                                     |
| `labels`           | `HeaderNavigationLabels`                | —           | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                   |
| `className`        | `string`                                | —           | Layout/spacing overrides for the `<header>` (merged via `cn()`) — the ONE class hook. Cannot restyle rows.                                                                                                                            |

The item type is `NavLink`, documented in full on [SidebarNavigation](./sidebar-navigation.md): `label` · `href` · `match` · `leading` · `trailing` · `disabled` · `onClick` · `render` · `className` · `items`. Two of its fields are column-only and ignored here: `action` (a hover-revealed row control needs a row to hover) and `defaultOpen` (there is nothing to expand in a bar).

## Route matching

A menu lists **sections**; a router reports the exact **URL**. Matching is therefore prefix-based with **longest match wins**, through the shared solver in `src/lib/nav.ts`:

- `/settings/billing` → tier-2 **Billing** takes `aria-current="page"`, and tier-1 **Settings** stays marked as the section you are in.
- A row opts out with `match: "exact"` — for when a sibling row already owns the deeper routes.
- Hash routes are understood (`#/reports` is the `/reports` route), because this repo's own playground is hash-routed.
- Exactly one row per page carries `aria-current="page"`.

## Sticky

`sticky` pins the bar at `top-0` and **`z-20`** — deliberately above the `z-4` a pinned `<Tabs>` strip takes, so app chrome always wins against content that pins inside it. When a `secondary="tabs"` tier is showing, the header sets `--tabs-sticky-top` to its own height (`4rem`) so the strip docks **under** the bar instead of at the viewport's top edge. Only the header knows that height, which is exactly why the offset is a CSS var on `Tabs` rather than a prop — see [Tabs § Sticky strip](./tabs.md#sticky-strip).

Like all sticky positioning it resolves against the nearest **scrollable ancestor**, so a header inside an `overflow-hidden` box never pins.

## Variants

- **`secondary`** — **`buttons`** | `tabs` | `none`
  - **`buttons`** (default): the same chip row as tier 1, on a `border-t` band of the same `h-16` height.
  - `tabs`: an underline `<Tabs size="sm">` strip in its panel-less mode, controlled by `activeHref`.
  - `none`: no second tier, whatever the data says.
- **`align`** — **`start`** | `center`. `center` gives the logo and the actions `flex-1` either side of the nav so it holds the middle; with no `actions`, the component supplies the balancing space itself.
- **`mobile`** — **`sheet`** | `none`. `sheet` renders a `ButtonUtility` hamburger (its `tooltip` doubles as the `aria-label`, "Open navigation") that opens a left `<Drawer size="sm">` holding a `<SidebarNavigation>` of the same items.

## States

- **idle row:** `font-medium`, `text-secondary`; a leading icon inherits the label's colour.
- **hover (idle):** the translucent ghost wash `--color-bg-ghost-hover` plus `text-secondary_hover` — translucent because a header may sit on the page, on a card, or on a colored band, and every fixed ramp stop collides with one of them.
- **focus-visible:** a 2px outset outline in `--color-focus-ring` at a 2px offset. Keyboard only.
- **current:** `--color-bg-brand-primary` fill, `--color-text-brand-secondary` label, `font-semibold`, plus `aria-current="page"`. A deliberate deviation from the reference's neutral gray fill, for the same reason `SidebarNavigation` deviates: a 1-step gray move is nearly invisible in dark mode. Hover deepens to `--color-utility-brand-100`.
- **disabled:** renders an inert `<button>` (never a link), `opacity-50`, `cursor-not-allowed`, and `onNavigate` never fires. Still keyboard-reachable, so the label must say why it is there.
- **overflow:** tier 1 **scrolls** sideways when the nav is wider than its space, and never wraps — wrapping would change the header's height under the app. Labels stay whole (`whitespace-nowrap`).

## Tokens used

- Surfaces: `--color-bg-primary`, `--color-bg-brand-primary`, `--color-bg-ghost-hover`, `--color-utility-brand-100`
- Foreground: `--color-text-primary`, `--color-text-secondary`, `--color-text-secondary_hover`, `--color-text-brand-secondary`
- Borders: `--color-border-secondary` (the bottom hairline and the tier-2 rule)
- Focus ring: `--color-focus-ring`
- Radii: `rounded-lg` (8px) (rows), `rounded-md` (6px) (the logo link's focus box)
- Typography: `--text-sm` (+ line height), `--font-weight-medium`, `--font-weight-semibold`

## Accessibility

- The bar is a `<header>` (`role="banner"`), and each tier is its own `<nav>` landmark. **Tier 2 takes its name from the data** — the parent it belongs to — so a page announces "Main" and "Settings" rather than two identical "Main"s. With `subItems` (no parent to name it after) the tier is labelled "Secondary".
- Exactly one row carries `aria-current="page"`, and the current state is conveyed by fill **and** weight **and** that attribute — never colour alone.
- A row with an `href` is an `<a>` — or the app's router link, if one is configured via `<JenosizeUIProvider link>` or the row's own `render` (see [`../link-policy.md`](../link-policy.md)). A row without a destination, or a disabled row, is a `<button>`. A `<button>` is never nested inside an `<a>`.
- `leading`/`trailing` nodes are **not** `aria-hidden`-ed (`docs/slot-policy.md`): a count `<Badge>` is real information and joins the row's accessible name, while an `<Indicator>` hides itself and a bare `<svg>` has no name to announce.
- The hamburger is named through `ButtonUtility`'s `tooltip`; the sheet is a modal `<Drawer>` carrying the nav's own accessible name, so focus is trapped and ESC closes it — all from Base UI's `Dialog`.
- `secondary="tabs"` puts route links inside a `role="tablist"`, which claims to control panel visibility that the router actually owns. It exists because the reference ships it; **prefer `buttons`**.

## Fixed by design (what we deliberately do NOT expose)

- **No desktop flyout menus.** A top-level item's `items` feed the second tier and the mobile sheet. UUI's readable (MIT) header does exactly this; desktop dropdown nav lives in their PRO tier, i.e. a screenshot we would be guessing from. Need a menu in the bar? Compose one into `actions` with `DropdownMenu`.
- **No open state.** No `open` / `defaultOpen` / `onOpenChange` for the mobile sheet: `Drawer`'s `trigger` idiom already owns it, exactly as the reference's `MobileNavigationHeader` keeps that state local to itself. Want to drive it? `mobile="none"`, then compose `<Drawer><SidebarNavigation/></Drawer>`.
- **No default action set.** The reference's free demo hard-codes Search + Settings + Notifications + an account dropdown; a library doing that is guessing at your chrome. `actions` is a node slot and every piece already exists (`ButtonUtility`, `DropdownMenu`, `Avatar`, `Input`).
- **No compound parts** — no `HeaderNavigation.Item` / `.Tier`. The API is the flat `items` tree.
- **No `height` / `density` prop.** Tier 1 is `h-16` (the reference's height, one step above our tallest bar control). A second size would double every stage in the reference matrix to answer a question nobody has asked.
- **No sticky offset prop.** The header is the topmost chrome, so its own offset is `0` by construction; what it _supplies_ is `--tabs-sticky-top` for the tier beneath it.
- **No `max-width` / container prop.** The reference centres its content in a `max-w-container`; that is page layout, so it belongs to `className` (`className="mx-auto max-w-7xl"`) or to the page around the header.
- `className` is layout/spacing only — it cannot restyle rows, the tiers, or the sheet.

## Do / Don't

- ✅ Pass the router's current path as `activeHref` and let the solver pick the row.
- ✅ Give a section's children to that section's `items` rather than hand-building a second bar.
- ✅ Use `secondary="buttons"` for navigation; keep `tabs` for when a design demands the strip.
- ✅ Compose `actions` from the existing controls, and keep it to three or four.
- ✅ Pair `sticky` with a scrollable ancestor (usually the document).
- ❌ Don't reach for `mobile="none"` unless your app really owns the small-screen nav — the default sheet is the same tree for free.
- ❌ Don't hand-roll a second bar with `subItems` when the tree already describes it.
- ❌ Don't use `className` to change row colours, heights, or the divider — those belong to the component.
- ❌ Don't nest interactive content in a row: `leading`/`trailing` are display-only, and a row is one activation.
