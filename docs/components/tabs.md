# Tabs

> Flat, data-driven tab navigation with fixed Untitled-UI styling — underline or pill, three sizes, horizontal/vertical, optional leading icon + trailing node (count `<Badge>`, status dot, glyph).

- **Status:** ready
- **Primitive:** Base UI `Tabs` (`Tabs.Root`, `Tabs.List`, `Tabs.Tab`, `Tabs.Indicator`, `Tabs.Panel`) — _used internally; gives roving focus, arrow-key navigation, `role="tab"`/`tablist`/`tabpanel`, tab↔panel id wiring, and a position-tracking indicator for free; the styling is ours._
- **Import:** `import { Tabs } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Tabs` is **flat**: pass one `items` array and the whole control renders from data. There are **no compound parts** — the library renders Base UI's `Tabs.List` / `Tabs.Tab` / `Tabs.Indicator` / `Tabs.Panel` internally, so the full a11y wiring, the moving indicator, `keepMounted`, and the overflow scroll-fade all come for free. Each item is one tab (`label` + optional `leading`/`trailing`) and, optionally, its panel `content`. A count badge is not a bespoke prop — pass a `<Badge seamless shape="pill" size="sm">` to `trailing`; `seamless` drops the badge's own color so it **inherits the tab's**, exactly like a `seamless` control inside an `<Input>` add-on takes the host's tone. Omit every `content` for a strip-only nav that you wire to your own outlet via `value`/`onValueChange`.

## Usage

```tsx
import { Tabs, Badge } from "jenosize-ui";
import { House, Users, Settings } from "lucide-react";

export function AccountTabs() {
  return (
    <Tabs
      aria-label="Account sections"
      variant="underline"
      size="md"
      defaultValue="overview"
      items={[
        { value: "overview", label: "Overview", leading: <House />, content: <p>Overview content…</p> },
        {
          value: "members",
          label: "Members",
          leading: <Users />,
          trailing: (
            <Badge seamless shape="pill" size="sm">
              8
            </Badge>
          ),
          content: <p>Members content…</p>,
        },
        { value: "settings", label: "Settings", leading: <Settings />, disabled: true, content: <p>Settings content…</p> },
      ]}
    />
  );
}

// Pill style, controlled
<Tabs
  aria-label="View"
  variant="pill"
  size="sm"
  value={tab}
  onValueChange={setTab}
  items={[
    { value: "grid", label: "Grid", content: <Grid /> },
    { value: "list", label: "List", content: <ListView /> },
  ]}
/>;

// Strip-only nav (omit content) — drive your own outlet from value/onValueChange
<Tabs
  aria-label="Sections"
  value={route}
  onValueChange={setRoute}
  items={[
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ]}
/>;
```

## Props

### `Tabs` (root)

| Prop              | Type                                    | Default              | Description                                                                                                                                            |
| ----------------- | --------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `items`           | `readonly TabItem<V>[]`                 | —                    | **Required.** The tabs (and optional panel `content`), in strip order.                                                                                 |
| `value`           | `NoInfer<V>`                            | —                    | Controlled active tab value. Checked against `items` — see [type-safety policy](../type-safety-policy.md).                                             |
| `defaultValue`    | `NoInfer<V>`                            | first item's `value` | Initial active tab (uncontrolled). Checked against `items` — see [type-safety policy](../type-safety-policy.md).                                       |
| `onValueChange`   | `(value: string, event: Event) => void` | —                    | Fires when the active tab changes.                                                                                                                     |
| `variant`         | `"underline" \| "pill"`                 | `"underline"`        | Visual style of the tab strip.                                                                                                                         |
| `size`            | `"sm" \| "md" \| "lg"`                  | `"md"`               | Tab padding, text, and icon scale (~32 / 40 / 48px tall).                                                                                              |
| `orientation`     | `"horizontal" \| "vertical"`            | `"horizontal"`       | Lay tabs in a row or a column.                                                                                                                         |
| `keepMounted`     | `boolean`                               | `false`              | Keep inactive panels mounted (hidden) to preserve state. Per-item value overrides.                                                                     |
| `aria-label`      | `string`                                | —                    | Accessible name for the tablist. Provide this or `aria-labelledby`.                                                                                    |
| `aria-labelledby` | `string`                                | —                    | Names the tablist from a visible heading's id instead of `aria-label`.                                                                                 |
| `fitted`          | `boolean`                               | `false`              | Every tab is the same width (`flex-1`, basis 0) — grows into free space, shrinks out of an overflow (label truncates). Pair with `className="w-full"`. |
| `sticky`          | `boolean`                               | `false`              | Pin the strip while its panels scroll past it. Offset and backdrop are CSS vars — see [Sticky strip](#sticky-strip).                                   |
| `className`       | `string`                                | —                    | Layout/spacing overrides for the root container (merged via `cn()`) — the ONE class hook; no `listClassName`/`panelClassName`.                         |

### `TabItem`

| Field         | Type                             | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------- | -------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`       | `string`                         | —       | **Required.** Unique id; wires the tab to its panel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `label`       | `ReactNode`                      | —       | Tab label (short string). Omit for an icon-only tab + `ariaLabel`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `ariaLabel`   | `string`                         | —       | Accessible name for the tab. **Required** for an icon-only tab (no `label`), and the escape hatch when the composed name reads poorly — a `trailing` count is announced, so `label="Projects"` + an `8` chip says `"Projects8"`; `ariaLabel="Projects, 8 open"` fixes it. **Wins over the composed content whenever it is set.**                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `leading`     | `ReactNode`                      | —       | Optional leading icon; auto-sized per `size` and recolored to match tab state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `trailing`    | `ReactNode`                      | —       | Trailing node (count `<Badge seamless shape="pill" size="sm">`, status dot, glyph) — the free-form counterpart of `leading`. A `seamless` badge inherits the TAB's **color** (so the chip tracks the variant — `underline` → brand, `pill` → `fg` — and the active state) **and its vertical box** (no `py-*` of its own, so the chip sits on the tab's line box and never sets the strip's height), but **not its text/horizontal scale**: the chip is `sm` at every tab size (matching UUI), while a bare `<svg>` in the slot does scale (`size-4` at `sm`, `size-5` at `md`/`lg`). Keep `shape="pill"` — a tab's count in UUI is a real `pill-color` Badge, so the pill row keeps the standalone `px-2`; only the squarish `badge` shape tightens to UUI's tag-count padding. |
| `disabled`    | `boolean`                        | `false` | Disables this single tab (focusable per the ARIA pattern, but never activates).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `render`      | `React.ReactElement`             | —       | Render the tab as your own element — the router escape hatch, same shape and name as `NavLink.render` / `BreadcrumbItem.render`. Needed when the "panels" are ROUTES: a destination has to be an `<a href>` or there is no ⌘-click, no middle-click and nothing for the router to intercept. Base UI merges the tab's role, `aria-selected`, roving `tabIndex`, handlers and className onto it.                                                                                                                                                                                                                                                                                                                                                                                  |
| `className`   | `string`                         | —       | Layout/spacing overrides for this tab button only (e.g. `flex-1`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `keepMounted` | `boolean`                        | —       | Keep this panel mounted (hidden) when inactive — overrides the root `keepMounted`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `content`     | `ReactNode \| (() => ReactNode)` | —       | Panel content. A function is evaluated lazily (only when the panel mounts). Omit → strip-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## Variants

- **`variant`** — **`underline`** | `pill`
  - **`underline`** (default): the strip carries a 1px rule (`--color-border-secondary`) along the bottom edge (horizontal) / inline-start edge (vertical); the active tab text + icon are `--color-text-brand-secondary`, and a 2px indicator bar in `--color-bg-brand-solid` slides along that edge. No tab background.
  - `pill`: the strip is a `--color-bg-tertiary` track with `rounded-[10px]` and inner padding; a `--color-bg-primary` indicator pill (`rounded-lg` (8px), `--shadow-sm`) slides behind the active tab; active text + icon are `--color-text-primary`. No edge rule.
- **`size`** — `sm` | **`md`** | `lg` (three visibly-distinct steps, ~32 / 40 / 48px tall; each step changes more than padding so they never blur)
  - `sm`: `text-sm` (14px), icon `size-4` (16px), `px-2.5 py-1.5`, `gap-1.5`, badge `text-xs`.
  - **`md`** (default): `text-sm` (14px), icon `size-5` (20px), `px-3.5 py-2.5`, `gap-2`, badge `text-xs`.
  - `lg`: `text-md` (16px), icon `size-5` (20px), `px-4 py-3`, `gap-2`, badge `text-xs`.
  - `sm → md` steps the icon (16px → 20px); `md → lg` steps the text (14px → 16px). The badge is `text-xs` at every size.
- **`orientation`** — **`horizontal`** | `vertical`
  - **`horizontal`**: the strip is a row; the indicator runs along the bottom edge (underline) / pills sit in a row (pill).
  - `vertical`: the strip is a column with left-aligned tabs; the indicator runs along the inline-start edge (underline) / pills stack (pill). Layout only — no token change.

## States

- **idle (unselected):** label + icon `--color-text-tertiary`; a trailing count `<Badge seamless>` inherits that color, so its fill is `bg-current/10` and its hairline `ring-current/20` of the SAME gray (the chip stays visible on the pill's `--color-bg-tertiary` track). Label weight is `--font-weight-semibold` at **every** state (selection never changes the weight, so an active tab never grows wider and shifts its neighbors).
- **hover (unselected):** label + icon move **one ramp step** → `--color-text-secondary` (Button-tertiary parity — never all the way to `--color-text-primary`, which would match the pill's selected text); `pill` variant adds a subtle `--color-bg-secondary` tab fill. Color changes ease with the house motion recipe (`transition-colors` 100ms linear) on both the tab and the badge.
- **focus-visible:** a 2px outset outline in `--color-focus-ring` at a 2px offset (a CSS `outline`, not a ring — never clipped and never paints a `--color-bg-primary` gap over the `pill` track). Keyboard only.
- **active (pressing):** no token change beyond the press feedback.
- **selected:** `underline` → label + icon `--color-text-brand-secondary`, indicator bar `--color-bg-brand-solid`; `pill` → label + icon `--color-text-primary`, indicator pill `--color-bg-primary` + `--shadow-sm`; a trailing count `<Badge seamless>` follows automatically — it inherits the tab's active color (brand on `underline`, `--color-text-primary` on `pill`) and derives its fill/hairline from it (pure CSS inheritance, no context and no React state). (Weight is unchanged — see idle.)
- **disabled:** the whole tab (label, icon, and badge) fades to `opacity-50` while keeping its color, plus `cursor-not-allowed`. Arrow keys and Home/End DO land on a disabled tab — Base UI makes it `focusableWhenDisabled` on purpose, so it is reachable but not selectable. Give a disabled tab a clear label; reaching it and finding nothing happens is the intended behaviour, not a bug.
- **overflow (scroll + fade):** when the strip is wider than its container it scrolls along the orientation axis (horizontal by default, vertical when `orientation="vertical"`) — **always on, no prop.** A soft edge fade appears on whichever side still has hidden tabs and retracts once you reach that end. Only the scrolling tabs (plus the moving indicator) are masked; the underline baseline / pill surface lives on a static outer wrapper, so the **border stays crisp** and never scrolls or fades. The native scrollbar is hidden — the fade is the sole affordance.

## Sticky strip

`sticky` pins the tab strip so the tabs stay reachable while a long panel scrolls past. It is one
boolean, and everything about it that only the host can know arrives as a **CSS custom property** set
through the root `className` (both inherit down to the strip):

| Custom property     | Default                   | What it is                                                                                                                          |
| ------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `--tabs-sticky-top` | `0px`                     | The offset the strip docks at — your sticky chrome's height. `[--tabs-sticky-top:3.5rem]` under a 56px topbar; stacked bars add up. |
| `--tabs-sticky-bg`  | `var(--color-bg-primary)` | The backdrop the pinned strip paints so panel content can't show through. Hand it the host's role on any surface that isn't `bg`.   |

```tsx
// page flow, under a 56px app header
<Tabs aria-label="Sections" sticky className="w-full [--tabs-sticky-top:3.5rem]" items={items} />

// inside a scroll container: offset 0 (the default), and the host's own surface as the backdrop
<div className="h-96 overflow-y-auto">
  <Tabs aria-label="Sections" sticky className="w-full [--tabs-sticky-bg:var(--color-bg-sunken)]" items={items} />
</div>
```

**It pins to the nearest scrollable ancestor, not to the viewport.** That is how `position: sticky`
works, and it is the source of every surprise below:

- **Page flow** — no scrollable ancestor, so the document is the scrollport and the strip docks to the
  viewport at `--tabs-sticky-top`. This is the case that needs the offset.
- **A scroll container you own** (`overflow-y-auto` box, a `<Card>` with a height) — the strip docks to
  **that box**, so the offset is `0`. Your page header is irrelevant here.
- **Inside `Dialog` / `Drawer`** — the panel body is the scrollport (`overflow-y-auto`), so again the
  offset is `0`, **not** the app header's height. A pinned strip in a dialog is the one place where
  copying a page-level offset is visibly wrong (the strip docks 56px down the panel).
- **Inside any `overflow-x-auto` wrapper** — CSS forces the cross axis to `auto` too, so that box
  becomes the scrollport whether you meant it to or not, and the strip pins inside it.
- **Inside an `overflow-hidden` ancestor** — that box captures the strip and never scrolls, so it can
  **never pin**. Nothing errors and the markup looks right, so a **dev-mode warning** reports it
  (`src/lib/dev-warn.ts`); the fix is to make that box `overflow-y-auto` or drop the clip.

Two composition notes that only show up once something scrolls:

- **The backdrop covers the strip's own box, so pin the strip full-bleed.** A strip inside a padded
  scroll container leaves the gutters beside it uncovered, and content scrolls visibly through them.
  Give the gutter to the panel content (or to the strip's siblings) instead of putting horizontal
  padding between the scrollport and the `Tabs` root — a `padding` on the root re-insets the strip too,
  so it does not help.
- **Make the scroller a CHILD of a full-bleed `<Card>`, not the Card itself.** `<Card padding="none">`
  redraws its hairline as an absolutely-positioned `::after` (`SURFACE_EDGE_OVERLAY`), and an absolute
  child of a scroll container is anchored to the scrolled content box — so a scrolling Card slides its
  own edge up over its content and draws a stray rule across the middle of the panel. `<Card
padding="none" className="h-64"><div className="h-full overflow-y-auto rounded-[inherit]">…` keeps
  the edge still, and the strip pins to the inner div.

Everything else the prop settles:

- **Layering** — the strip pins at **`z-4`**: above panel content, and above a `<Table stickyHeader>`'s
  own `z-3` header inside a panel (one step lower and the strip would slide _under_ the table header of
  the panel it belongs to). Your app chrome and our portalled popups live at `z-10`+ and still win.
- **The chrome is untouched.** The positioning + backdrop go on a wrapper the prop adds, so a pinned
  `pill` keeps its muted track and a pinned `underline` keeps its baseline. Pinned and unpinned strips
  render identically.
- **`orientation="vertical"`** pins the rail with **no backdrop** (nothing scrolls under a rail that
  sits beside the panel, and an opaque patch the size of the rail would be the wrong surface on any
  host that isn't `bg`), and it is bounded at **both** ends so it can actually dock: `self-start` stops
  it stretching to the panel's height (a stretched rail has zero sticky range), and a `max-height` of
  the **scrollport's visible height minus the dock offset** stops it being taller than the box it docks
  to (measured: a 12-tab rail at 524px inside a 256px scrollport simply made the box taller and rode up
  with the content). A rail that no longer fits scrolls **inside itself**, behind the same edge fade a
  horizontal strip uses. The scrollport's height is measured onto `--tabs-sticky-port`; `100dvh` stands
  in for the document, and for SSR.
- **Several tabsets on one page** need no coordination: sticky is confined to its containing block, so
  each strip pins only while its own `Tabs` is on screen and releases at its bottom edge. The one
  overlap is the window where the first root still reaches into the dock band as the second arrives —
  both are pinned at the same offset, and the later one paints over it.
- **An overflowing strip still scrolls behind its edge fade while pinned** — the fade is on the inner
  list, the pinning on the outer wrapper. **Give a vertical scroll region `overflow-x: hidden`**
  alongside its `overflow-y: auto`: on its own, `overflow-y: auto` computes `overflow-x: auto` too, so
  the box is silently a horizontal scroller as well, and anything that overflows sideways inside it lets
  the reader drag the whole panel out of alignment under the pinned strip.
- **`sticky` does nothing when there is nothing to scroll** (a panel shorter than its scrollport). That
  is not a bug to work around; the strip is already fully visible.

## Tokens used

- Surfaces: `--color-bg-primary`, `--color-bg-secondary`, `--color-bg-tertiary`, `--color-bg-brand-solid`, `--color-bg-brand-primary`
- Foreground: `--color-text-primary`, `--color-text-tertiary`, `--color-text-secondary` (hover + idle badge text), `--color-text-brand-secondary` (disabled is `opacity-50`, not a color swap)
- Borders: `--color-border-secondary` (underline rule + idle badge ring), `--color-utility-brand-200` (selected badge ring)
- Focus ring: `--color-focus-ring`
- Radii: `rounded-md` (6px), `rounded-lg` (8px), `rounded-[10px]`
- Shadow: `--shadow-sm`
- Typography: `--text-sm` (+ `--text-sm--line-height`), `--text-xs` (+ `--text-xs--line-height`), `--font-weight-medium`, `--font-weight-semibold`

## Accessibility

- **From Base UI Tabs (free):** `role="tablist"` on the strip, `role="tab"` + `aria-selected` + `aria-controls` on each tab, `role="tabpanel"` + `aria-labelledby` on each panel, with the tab↔panel `id` wiring generated automatically; roving tabindex (only the active tab is tabbable); Arrow keys move along the orientation axis (Left/Right when horizontal, Up/Down when vertical), Home/End jump to the first/last tab (disabled ones included — see States); activate-on-focus (focusing a tab selects it); the moving indicator exposes its position/size via CSS vars to drive the slide animation.
- **What we add:** the focus outline is `focus-visible`-only (keyboard), never on mouse click; selection is conveyed by both color **and** the indicator bar/pill (not color alone); a `leading`/`trailing` node is **not** hidden — the node owns its own a11y semantics (`docs/slot-policy.md`), so a count `<Badge>` IS announced (real information) while a bare `<svg>` stays silent (no accessible name) and an `<Indicator>` hides itself. Because adjacent inline text composes without a separator, `label="Members"` + an `8` chip gives the accessible name `"Members8"` — set **`ariaLabel`** (which wins whenever it is set, not only on icon-only tabs) to name it properly, e.g. `ariaLabel="Members, 8 people"`. The tablist itself needs a name via `aria-label` or `aria-labelledby` (a dev warning fires if neither is set); an icon-only tab (no `label`) **requires** `ariaLabel`.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** — the API is the flat `items` array only. There is no `Tabs.List`/`Tabs.Tab`/`Tabs.Panel` to compose (heterogeneous per-tab content is the item's `content` node).
- Only two variants — `underline` | `pill`. No segmented/"button group", bordered-card, or full-bleed variants.
- Only `sm` | `md` | `lg` — no `xs`/`xl`.
- No custom colors — selection is always brand (underline) / neutral pill; no per-tab color or status props.
- No polymorphic `as`/`render` prop.
- The indicator is internal and fixed — you cannot place, restyle, or remove it; the slide animation is built in.
- **No `count` prop** — a count badge is not bespoke: pass a `<Badge seamless shape="pill" size="sm">` to `trailing`. `seamless` drops the badge's own color so it inherits the tab's (see [seamless policy](../seamless-policy.md)); the same slot equally takes a status dot or a glyph.
- `leading` pairs with the `trailing` node; there's still no built-in close button (tabs are not closeable).
- Activation is automatic (activate-on-focus) and keyboard looping is on — not configurable.
- `value` is a `string` only — no numbers or object values.
- Overflow handling is fixed: an overflowing strip **scrolls with an edge fade** (always on, see [States](#states)) — there is no prop to toggle it, no wrap, and no "more"/dropdown-menu collapse.
- **`fitted` is the one exception to that**, and it is a trade, not a toggle: equal width is unconditional, so a horizontal fitted strip **shrinks its tabs below their content and truncates the label** rather than scrolling. Only the label gives — the `leading`/`trailing` slots stay `shrink-0`, since a clipped word still reads and a squeezed count chip would not. Set `TabItem.ariaLabel` on any tab whose visible label can clip. (This is why `fitted` also releases the flex `min-width: auto` floor: without that, a strip that was already overflowing had no free space to distribute and `fitted` rendered identically to an unfitted strip.) Vertical `fitted` shares the column's height instead and leaves labels alone.
- **No per-part class hooks** — the root `className` (plus each item's own `className` for that one tab) is all there is; `listClassName`/`panelClassName` are gone. Stretching the strip is the bounded `fitted` prop, and panel spacing is the root's `gap`. What this drops is bounding the STRIP alone on a vertical layout (`listClassName="max-h-60"` capped the strip while the panel column kept its full height; `className="max-h-60"` caps the root, so a taller panel then overflows it). Ask for a bounded prop if you need it.
- `className` (root) and `TabItem.className` (one tab) are layout/spacing only — they cannot restyle tabs, the track, the indicator, or the badge.
- **No `stickyOffset`/`stickyBackground` props** — a sticky strip needs two values only the host knows (the height of the chrome above it, and the surface it sits on), and a component-picked constant is wrong everywhere else: `0` is right in a dialog and 56px off under a topbar; `--color-bg-primary` is right on a page and a visible seam in a well. They are CSS vars because a var is a value you hand down, not a second way to restyle the strip. See [Sticky strip](#sticky-strip).

## Do / Don't

- ✅ Name the strip with `aria-label` (or `aria-labelledby`) and keep labels short.
- ✅ Give each item a unique `value`; pair `defaultValue`/`value` with one of them.
- ✅ Use `pill` for compact in-page view switches, `underline` for primary page sections.
- ✅ Use `keepMounted` when a panel holds form state you don't want to lose on tab switch.
- ✅ Use a function `content` to defer building a heavy panel until its tab is activated.
- ✅ Use `className` only for outer width/margins (e.g. `className="w-full"`) — plus the two `sticky` vars.
- ✅ Set `--tabs-sticky-top` to your chrome's height whenever `sticky` sits in page flow, and leave it at `0` inside a scroll container, a dialog, or a drawer.
- ❌ Don't reach for `sticky` inside an `overflow-hidden` box — it can never pin there; make the box scrollable instead.
- ❌ Don't hardcode hex/oklch or `dark:` overrides — the semantic tokens flip with `.dark` automatically.
- ❌ Don't pass color/variant props to recolor a tab — selection styling is fixed.
- ❌ Don't put close buttons into a tab (tabs aren't closeable); keep tab content to `leading` + label + `trailing`.
- ❌ Don't use `className` to override the indicator, track, ring, or badge.
