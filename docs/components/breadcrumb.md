# Breadcrumb

> A navigation trail: where the current page sits in the hierarchy, and one click back to any ancestor.

- **Status:** ready
- **Primitive:** none — a `<nav><ol>` landmark is plain semantics and Base UI has no breadcrumb.
  Each crumb is polymorphic via Base UI `useRender`.
- **Import:** `import { Breadcrumb } from "jenosize-ui"` (or `"jenosize-ui/breadcrumb"`)
- **Peer deps:** `@base-ui/react`
- **Reference:** Untitled UI ships breadcrumbs only in its **paid** tier, so there is no source in
  `.refs/untitledui-react/`. The look here was derived from the **public demo page's rendered result**
  only — no PRO code was read or copied — per the carve-out in AGENTS §8.

## Anatomy

```
<nav aria-label="Breadcrumb">
 └─ <ol>
     ├─ <li> crumb (a / button / render) + divider
     ├─ <li> "…" expand button + divider   ← only when `maxItems` collapses
     └─ <li> current page (<span aria-current="page">)
```

The trail is rendered entirely from `items`; there are no exported compound parts (Tier A —
`docs/api-policy.md`). The **last** item is always the current page.

## Usage

```tsx
import { Breadcrumb } from "jenosize-ui";
import { House } from "lucide-react";

<Breadcrumb
  items={[
    { leading: <House />, ariaLabel: "Home", href: "/" },
    { label: "Settings", href: "/settings" },
    { label: "Team" }, // last = the current page
  ]}
/>;
```

Collapse a deep trail behind a `…`, and render crumbs through a router:

```tsx
<Breadcrumb
  variant="button"
  divider="slash"
  maxItems={4}
  items={[
    { leading: <House />, ariaLabel: "Home", href: "/" },
    { label: "Settings", render: <Link to="/settings" /> },
    { label: "Workspace", render: <Link to="/settings/workspace" /> },
    { label: "Members", render: <Link to="/settings/workspace/members" /> },
    { label: "Team" },
  ]}
/>
```

## Props

### `<Breadcrumb>`

| Prop         | Type                        | Default         | Description                                                                                                                                         |
| ------------ | --------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`      | `readonly BreadcrumbItem[]` | —               | The trail, root first. The last entry is the current page. Empty renders nothing.                                                                   |
| `variant`    | `"text" \| "button"`        | `"text"`        | Emphasis — bare text, or a hover/current chip per crumb.                                                                                            |
| `divider`    | `"chevron" \| "slash"`      | `"chevron"`     | The glyph between crumbs.                                                                                                                           |
| `bordered`   | `boolean`                   | `false`         | Rule above and below the trail (Untitled UI's "text with line").                                                                                    |
| `maxItems`   | `number`                    | — (no collapse) | Keep the first `maxItems - 2` crumbs, a `…` for the rest, and the current.                                                                          |
| `aria-label` | `string`                    | `"Breadcrumb"`  | Accessible name for the `<nav>` landmark.                                                                                                           |
| `labels`     | `BreadcrumbLabels`          | —               | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`. |
| `className`  | `string`                    | —               | Layout/spacing on the root only, merged via `cn()`. Never restyles internals.                                                                       |

### `BreadcrumbItem`

| Prop        | Type                                             | Default | Description                                                                                       |
| ----------- | ------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------- |
| `label`     | `React.ReactNode`                                | —       | Crumb text. Omit for an icon-only crumb — then `ariaLabel` is required.                           |
| `ariaLabel` | `string`                                         | —       | Accessible name; wins over the composed content whenever set.                                     |
| `leading`   | `React.ReactNode`                                | —       | Node before the label (home icon, logo, `<Avatar size="xxs">`). Auto-caps a bare `<svg>` at 20px. |
| `trailing`  | `React.ReactNode`                                | —       | Node after the label (count `<Badge seamless shape="pill" size="sm">`, status dot).               |
| `href`      | `string`                                         | —       | Renders the crumb as an `<a>`. Ignored on the last (current) crumb.                               |
| `onClick`   | `(event: React.MouseEvent<HTMLElement>) => void` | —       | Click handler; fires alongside `href`.                                                            |
| `render`    | `React.ReactElement`                             | —       | Render the crumb as this element (a router `<Link>`). Wins over `href`.                           |
| `className` | `string`                                         | —       | Layout/spacing for this crumb only, merged via `cn()`.                                            |

## Variants

- **`variant`** — **`text`** (default): no box; crumbs rest at `--color-fg-quaternary` and the current
  page is `--color-text-brand-secondary`. `button`: each crumb gets `p-1 rounded-lg` and a
  `--color-bg-secondary` hover chip; the current page is a filled `--color-bg-secondary` chip with
  `--color-text-primary` text. The two variants differ **only** in how the current page is marked.
- **`divider`** — **`chevron`** (default) or `slash`. 16px, `--color-fg-quaternary`, always
  `aria-hidden` (it is the component's own glyph, not a slot).
- **`bordered`** — **`false`** (default) or `true`, which adds `border-y` in `--color-border-secondary` plus
  `py-2 pl-2`.

There is **no `size` axis** — see _Fixed by design_.

## States

- **hover** (interactive crumbs only) — `text`: `--color-fg-quaternary` → `--color-fg-quaternary_hover`.
  `button`: the same text step plus a `--color-bg-secondary` chip.
- **focus-visible** — the outset outline shared with `Button`: 2px `--color-focus-ring` at a 2px offset,
  clipped by nothing.
- **current** — the last crumb. Not focusable, not clickable, marked `aria-current="page"`; brand
  foreground (`text`) or a filled chip (`button`). It is the one crumb allowed to shrink, so a long
  leaf label truncates instead of pushing the trail out of its container.
- **overflow** — with `maxItems`, the `…` is a button that **expands the trail in place**; the hidden
  crumbs return as ordinary crumbs and the `…` disappears. It renders at 16px/normal in
  `--color-text-tertiary`, deliberately unlike a 14px/semibold crumb label, so it reads as an affordance
  rather than a truncated name.

There is no disabled, loading, or error state — a trail is either navigable or it is the current page.

## Tokens used

Three greys, one ladder: the label is content, the icon is quieter than content, and the separator
is structure. The stops sit **one step darker than Untitled UI measures** — their -500 label and -300
separator read washed-out on our cooler gray ramp, so the trail steps down to the library's standard
muted-interactive pair (the one `Button variant="tertiary"` and an inactive `Tab` already use).

- `--color-text-tertiary` → `--color-text-secondary` — the crumb label, resting (-600) and hover (-700)
- `--color-text-quaternary` → `--color-text-tertiary` — a bare `<svg>` in `leading`/`trailing` (-500), one step
  lighter than the label
- `--color-fg-quaternary` — the `›` / `/` separator glyph (-400), lighter than both
- `--color-text-brand-secondary` — the current page in `variant="text"`
- `--color-text-primary` — the current page's text in `variant="button"`, the trail's darkest step
- `--color-bg-secondary` — the hover chip and the current chip in `variant="button"` (-50/-900)
- `--color-border-secondary` — the `bordered` rule (-200/-800)
- `--color-focus-ring` — the focus outline
- `rounded-md` (6px) (6px) — the crumb chip / focus-outline corner. **Not** `rounded-lg`: ours is 8px,
  Untitled UI's `rounded-lg` is 6px, so this maps by value rather than by class name.

## Accessibility

- The root is a `<nav>` landmark named `"Breadcrumb"` by default (override with `aria-label`), wrapping
  an `<ol>` of `<li>` — the WAI-ARIA breadcrumb pattern.
- The last crumb carries `aria-current="page"` and is a plain `<span>`: not focusable, not clickable.
  A link to the page you are already on is noise for keyboard and screen-reader users.
- Dividers are `aria-hidden` — they are the component's own glyphs, never routed through `<Slot>`
  (`docs/slot-policy.md`).
- `leading` / `trailing` nodes are **not** hidden: the caller's node owns its own semantics, so a count
  `<Badge seamless>` is announced and a bare `<svg>` has no name to announce. Where the composed name
  reads poorly, set `ariaLabel` — it always wins. An **icon-only** crumb has no name of its own, so
  `ariaLabel` is required there.
- The `…` overflow control is a real button named `"Show N hidden breadcrumbs"`, so collapsed
  ancestors stay reachable by keyboard. Expanding restores them as ordinary crumbs, which means a
  crumb's `href`/`render` keeps working — there is no second interaction model to fall out of.

## Fixed by design (what we deliberately do NOT expose)

- **No `size` axis.** Breadcrumbs ship at one density (`text-sm` semibold), matching the shipped
  siblings and the reference this was ported from; minting `sm` and `lg` would mean inventing two
  more sets of visual values to serve a case nobody has. Scale the surrounding layout instead.
- **No `current` field on the item.** The last entry is the current page, full stop. A boolean would be
  a second way to say the same thing, and one that can contradict the array order.
- **No compound parts** (`Breadcrumb.Item`, `Breadcrumb.Separator`, …). Tier A, flat-only — see
  `docs/api-policy.md`.
- **No custom divider node.** `chevron` and `slash` are the vocabulary; an arbitrary node would let two
  trails in the same app disagree.
- **No dropdown crumb.** A crumb that opens a workspace/account switcher is a different control that
  happens to sit in the same row — put a `<DropdownMenu>` beside the trail rather than inside it.
- **No collapse back.** Once the `…` is expanded the trail stays expanded; a control that re-hides
  ancestors you just asked to see would be a toggle nobody wants twice.
- **No `as` prop.** Polymorphism is the per-item `render` element via Base UI `useRender` (AGENTS §4).
- **No per-part class hooks** (`listClassName`, `dividerClassName`). One root `className`, plus the
  item's own `className` for per-crumb layout.
- **Seamless:** not seamless — a nav trail has no box to strip and never sits inside an `<Input>`
  add-on slot (`docs/seamless-policy.md`).

## Do / Don't

- ✅ Put the current page last and give it no `href` — it is marked `aria-current="page"` for you.
- ✅ Use `render={<Link to="…" />}` in an SPA; `href` alone triggers a full page load.
- ✅ Compose the home crumb as `leading={<House />}` + `ariaLabel="Home"`, with no `label`.
- ✅ Reach for `maxItems` on deep trails — clicking the `…` brings the hidden crumbs back in place.
- ❌ Don't hand-roll dividers into `label` (`"Settings ›"`) — they would be announced as text.
- ❌ Don't link the current page, and don't add a trailing divider after it.
- ❌ Don't use a breadcrumb as a wizard/step indicator; it describes hierarchy, not progress.
- ❌ Don't restyle crumbs through `className` — it is layout/spacing only.
