# Tabs

> Flat, data-driven tab navigation with fixed Untitled-UI styling — underline or pill, three sizes, horizontal/vertical, optional leading icon + trailing node (count `<Badge>`, status dot, glyph).

- **Status:** ready
- **Primitive:** Base UI `Tabs` (`Tabs.Root`, `Tabs.List`, `Tabs.Tab`, `Tabs.Indicator`, `Tabs.Panel`) — _used internally; gives roving focus, arrow-key navigation, `role="tab"`/`tablist`/`tabpanel`, tab↔panel id wiring, and a position-tracking indicator for free; the styling is ours._
- **Import:** `import { Tabs } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Tabs` is **flat**: pass one `items` array and the whole control renders from data. There are **no compound parts** — the library renders Base UI's `Tabs.List` / `Tabs.Tab` / `Tabs.Indicator` / `Tabs.Panel` internally, so the full a11y wiring, the moving indicator, `keepMounted`, and the overflow scroll-fade all come for free. Each item is one tab (`label` + optional `leading`/`trailing`) and, optionally, its panel `content`. A count badge is not a bespoke prop — pass a `<Badge seamless shape="pill" size="sm">` to `trailing`; `seamless` drops the badge's own color so it **inherits the tab's**, exactly like a `seamless` control inside an `<Input>` add-on takes the host's tone. Omit every `content` for a strip-only nav that you wire to your own outlet via `value`/`onValueChange`.

## Usage

```tsx
import { Tabs, Badge } from "jenosizeui";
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
| `className`   | `string`                         | —       | Layout/spacing overrides for this tab button only (e.g. `flex-1`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `keepMounted` | `boolean`                        | —       | Keep this panel mounted (hidden) when inactive — overrides the root `keepMounted`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `content`     | `ReactNode \| (() => ReactNode)` | —       | Panel content. A function is evaluated lazily (only when the panel mounts). Omit → strip-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## Variants

- **`variant`** — **`underline`** | `pill`
  - **`underline`** (default): the strip carries a 1px rule (`--color-border`) along the bottom edge (horizontal) / inline-start edge (vertical); the active tab text + icon are `--color-fg-brand`, and a 2px indicator bar in `--color-bg-brand` slides along that edge. No tab background.
  - `pill`: the strip is a `--color-bg-muted` track with `--radius-lg` and inner padding; a `--color-bg` indicator pill (`--radius-md`, `--shadow-sm`) slides behind the active tab; active text + icon are `--color-fg`. No edge rule.
- **`size`** — `sm` | **`md`** | `lg` (three visibly-distinct steps, ~32 / 40 / 48px tall; each step changes more than padding so they never blur)
  - `sm`: `text-sm` (14px), icon `size-4` (16px), `px-2.5 py-1.5`, `gap-1.5`, badge `text-xs`.
  - **`md`** (default): `text-sm` (14px), icon `size-5` (20px), `px-3.5 py-2.5`, `gap-2`, badge `text-xs`.
  - `lg`: `text-md` (16px), icon `size-5` (20px), `px-4 py-3`, `gap-2`, badge `text-xs`.
  - `sm → md` steps the icon (16px → 20px); `md → lg` steps the text (14px → 16px). The badge is `text-xs` at every size.
- **`orientation`** — **`horizontal`** | `vertical`
  - **`horizontal`**: the strip is a row; the indicator runs along the bottom edge (underline) / pills sit in a row (pill).
  - `vertical`: the strip is a column with left-aligned tabs; the indicator runs along the inline-start edge (underline) / pills stack (pill). Layout only — no token change.

## States

- **idle (unselected):** label + icon `--color-fg-muted`; a trailing count `<Badge seamless>` inherits that color, so its fill is `bg-current/10` and its hairline `ring-current/20` of the SAME gray (the chip stays visible on the pill's `--color-bg-muted` track). Label weight is `--font-weight-semibold` at **every** state (selection never changes the weight, so an active tab never grows wider and shifts its neighbors).
- **hover (unselected):** label + icon move **one ramp step** → `--color-fg-secondary` (Button-tertiary parity — never all the way to `--color-fg`, which would match the pill's selected text); `pill` variant adds a subtle `--color-bg-subtle` tab fill. Color changes ease with the house motion recipe (`transition-colors` 100ms linear) on both the tab and the badge.
- **focus-visible:** a 2px outset outline in `--color-ring` at a 2px offset (a CSS `outline`, not a ring — never clipped and never paints a `--color-bg` gap over the `pill` track). Keyboard only.
- **active (pressing):** no token change beyond the press feedback.
- **selected:** `underline` → label + icon `--color-fg-brand`, indicator bar `--color-bg-brand`; `pill` → label + icon `--color-fg`, indicator pill `--color-bg` + `--shadow-sm`; a trailing count `<Badge seamless>` follows automatically — it inherits the tab's active color (brand on `underline`, `--color-fg` on `pill`) and derives its fill/hairline from it (pure CSS inheritance, no context and no React state). (Weight is unchanged — see idle.)
- **disabled:** the whole tab (label, icon, and badge) fades to `opacity-50` while keeping its color, plus `cursor-not-allowed`. Arrow keys and Home/End DO land on a disabled tab — Base UI makes it `focusableWhenDisabled` on purpose, so it is reachable but not selectable. Give a disabled tab a clear label; reaching it and finding nothing happens is the intended behaviour, not a bug.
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

## Do / Don't

- ✅ Name the strip with `aria-label` (or `aria-labelledby`) and keep labels short.
- ✅ Give each item a unique `value`; pair `defaultValue`/`value` with one of them.
- ✅ Use `pill` for compact in-page view switches, `underline` for primary page sections.
- ✅ Use `keepMounted` when a panel holds form state you don't want to lose on tab switch.
- ✅ Use a function `content` to defer building a heavy panel until its tab is activated.
- ✅ Use `className` only for outer width/margins (e.g. `className="w-full"`).
- ❌ Don't hardcode hex/oklch or `dark:` overrides — the semantic tokens flip with `.dark` automatically.
- ❌ Don't pass color/variant props to recolor a tab — selection styling is fixed.
- ❌ Don't put close buttons into a tab (tabs aren't closeable); keep tab content to `leading` + label + `trailing`.
- ❌ Don't use `className` to override the indicator, track, ring, or badge.
