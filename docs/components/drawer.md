# Drawer

> An edge-anchored, focus-trapping modal panel with the same flat, prop-driven API as `Dialog` — for navigation, filters, and detail views that should keep the page in frame.

- **Status:** ready
- **Primitive:** Base UI `Drawer` (`Drawer.Root`, `Drawer.Trigger`, `Drawer.Portal`, `Drawer.Backdrop`, `Drawer.Viewport`, `Drawer.Popup`, `Drawer.Title`, `Drawer.Description`, `Drawer.Close`) — _best-in-slot: gives focus trap, focus restore, scroll lock, `aria-modal` labelling, Esc/outside dismissal, **and swipe-to-dismiss with touch scroll locking**, which a Dialog-based side sheet cannot._ Those primitive parts are an INTERNAL detail — the public API is flat.
- **Import:** `import { Drawer } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Drawer` is a single flat component — no exported compound parts. It is deliberately the **same shape as `Dialog`** (`title`/`description`/`footer`/`children` + a `close()` render-fn), because the two are the same affordance at different anchors and a caller moving between them must not relearn the API. What Drawer adds is `side`.

```
<Drawer>
  trigger        →  optional opener (Base UI Trigger wraps your element; focus-return for free)
  [close icon]   →  auto top-right icon button (toggle via showClose)
  title          →  Base UI Title        → wires aria-labelledby
  description    →  Base UI Description  → wires aria-describedby
  children       →  scrollable body region (auto scroll-fade)
  footer         →  action row — a node, or (close) => node
```

The panel is pinned to one viewport edge, fills that edge completely, and is bounded on the other axis by `size`. `side` also aims the swipe-to-dismiss gesture: you push the panel back out the edge it came from.

Two ways to drive open state, identical to `Dialog`:

- **`trigger`** (uncontrolled) — for a simple "click a button to open" case. Base UI restores focus to the trigger on close automatically.
- **`open` + `onOpenChange`** (controlled) — for async flows, opening from anywhere, or programmatic control.

## Usage

```tsx
import { Drawer, Button } from "jenosize-ui";

// Uncontrolled — a trigger opens it, the footer's close() dismisses it.
export function FiltersDrawer() {
  return (
    <Drawer
      trigger={<Button variant="secondary">Filters</Button>}
      side="right"
      size="md"
      title="Filters"
      description="Narrow down the result set."
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Reset
          </Button>
          <Button onClick={close}>Apply</Button>
        </>
      )}
    >
      <p>Filter controls go here.</p>
    </Drawer>
  );
}
```

The mobile navigation pattern — a left drawer holding a `SidebarNavigation`, shown only below the desktop breakpoint. The drawer owns the overlay; the sidebar owns the nav:

```tsx
import { Drawer, SidebarNavigation, ButtonUtility } from "jenosize-ui";
import { Menu } from "lucide-react";

export function MobileNav({ items, activeHref }) {
  return (
    <Drawer
      side="left"
      size="fit"
      showClose={false}
      aria-label="Navigation"
      trigger={<ButtonUtility icon={<Menu />} tooltip="Open navigation" className="lg:hidden" />}
      className="p-0 md:p-0"
    >
      <SidebarNavigation items={items} activeHref={activeHref} aria-label="Main" />
    </Drawer>
  );
}
```

## Props

| Prop           | Type                                              | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trigger`      | `ReactElement`                                    | —         | Opens the drawer from your own element (e.g. a `Button`) and wires focus-return automatically. Omit and control `open` for async flows.                                                                                                                                                                                                                                                                         |
| `open`         | `boolean`                                         | —         | Controlled open state.                                                                                                                                                                                                                                                                                                                                                                                          |
| `defaultOpen`  | `boolean`                                         | `false`   | Uncontrolled initial open state.                                                                                                                                                                                                                                                                                                                                                                                |
| `onOpenChange` | `(open: boolean) => void`                         | —         | Fires whenever the drawer requests to open or close.                                                                                                                                                                                                                                                                                                                                                            |
| `side`         | `"left" \| "right" \| "top" \| "bottom"`          | `"right"` | Viewport edge the panel is pinned to. Also sets the swipe-to-dismiss direction. See [Variants](#variants).                                                                                                                                                                                                                                                                                                      |
| `size`         | `"sm" \| "md" \| "lg" \| "fit"`                   | `"md"`    | Panel thickness along the axis it does NOT fill — width for `left`/`right`, height for `top`/`bottom`. `fit` shrinks to the child.                                                                                                                                                                                                                                                                              |
| `backdrop`     | `"scrim" \| "blur"`                               | `"scrim"` | The scrim behind it. `scrim` is the flat `bg-overlay` wash — the page stays dimmed but legible. `blur` is the ALTERNATIVE, not an addition: a lighter 20% wash (`bg-overlay-soft`) ＋ a 6px backdrop blur — frosted, so layout stays legible and content does not. The 20% buys back the panel's tonal boundary (with no wash, light contrast falls 3.74:1 → 1.00:1). See `src/components/overlay/backdrop.ts`. |
| `showClose`    | `boolean`                                         | `true`    | Render the top-right close icon button.                                                                                                                                                                                                                                                                                                                                                                         |
| `dividers`     | `"line" \| "dot" \| "dashed" \| "none"`           | `"line"`  | Full-bleed rule between the header and body, and the body and footer, in the library-wide texture vocabulary ([rule-policy](../rule-policy.md)). All three textures draw the same token. Pass `"none"` to remove them.                                                                                                                                                                                          |
| `keepMounted`  | `boolean`                                         | `false`   | Keep the portal mounted (hidden) while closed, preserving body state (form values, scroll) instead of unmounting on close.                                                                                                                                                                                                                                                                                      |
| `dismissible`  | `boolean`                                         | `true`    | Allow closing by dismissal **gesture**: backdrop / outside click, swipe, `Esc`, and Android's back gesture. Vetoed by close REASON with an allowlist of explicit closes (`src/components/drawer/close-reasons.ts`), so a gesture Base UI adds later fails closed rather than punching through. The close icon, the footer's `close()`, the trigger, and driving `open` yourself always work.                    |
| `container`    | `HTMLElement \| RefObject<HTMLElement> \| null`   | —         | Render inside this element instead of the viewport. See [Contained](#contained--a-drawer-over-one-panel).                                                                                                                                                                                                                                                                                                       |
| `title`        | `ReactNode`                                       | —         | Title text (wired to `aria-labelledby`). Provide this or `aria-label`.                                                                                                                                                                                                                                                                                                                                          |
| `description`  | `ReactNode`                                       | —         | Supporting description (wired to `aria-describedby`).                                                                                                                                                                                                                                                                                                                                                           |
| `leading`      | `ReactNode`                                       | —         | Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics.                                                                                                                                                                                                                                                                                                                     |
| `trailing`     | `ReactNode`                                       | —         | Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show.                                                                                                                                                                                                                                                                                                                 |
| `footer`       | `ReactNode \| ((close: () => void) => ReactNode)` | —         | Action row. A render-fn receives a `close()` helper that dismisses in both controlled and uncontrolled modes.                                                                                                                                                                                                                                                                                                   |
| `aria-label`   | `string`                                          | —         | Accessible name when no `title` is rendered.                                                                                                                                                                                                                                                                                                                                                                    |
| `className`    | `string`                                          | —         | Layout/spacing overrides for the panel only (merged via `cn()`). Cannot recolor the surface or scrim.                                                                                                                                                                                                                                                                                                           |
| `children`     | `ReactNode`                                       | —         | Main content — rendered in the scrollable body (auto scroll-fade).                                                                                                                                                                                                                                                                                                                                              |

## Variants

**`side`** — which viewport edge the panel is pinned to. The panel always spans that edge fully; `size` bounds the other axis.

| Value                 | Fills       | Bounded by       | Use                                               |
| --------------------- | ----------- | ---------------- | ------------------------------------------------- |
| `left`                | Full height | `size` as width  | Navigation (the mobile `SidebarNavigation` host). |
| **`right`** (default) | Full height | `size` as width  | Filters, detail panels, contextual editing.       |
| `top`                 | Full width  | `size` as height | Announcements, command surfaces.                  |
| `bottom`              | Full width  | `size` as height | Mobile action sheets.                             |

**`size`** — one number per step, swapped between axes so `md` reads the same thickness on any edge. Padding (`p-4 md:p-6`) and elevation (`--shadow-xl`) are fixed across sizes.

| Value              | Thickness       | Use                                                         |
| ------------------ | --------------- | ----------------------------------------------------------- |
| `sm`               | 320px           | Compact nav, a short action list.                           |
| **`md`** (default) | 400px           | Standard — Untitled UI's slideout width.                    |
| `lg`               | 512px           | Denser content, multi-field forms.                          |
| `fit`              | the child's own | Content that already declares a size (`SidebarNavigation`). |

**`fit` inverts the rule.** The three fixed steps make the panel _grow_ to a cap; `fit` makes it
_shrink_ to its child. That is the right answer whenever the child already declares a width —
mounting a `<SidebarNavigation>` (which is `w-70` = 280px) inside a `size="md"` panel means picking a second
number for the same thing and letting the two drift, and it is why the mobile-nav example above
reads `size="fit"` rather than forcing the sidebar to `w-full`. The panel still clamps to the
viewport (or container) edge, so an oversized child can't push it off screen.

`fit` needs a child that HAS an intrinsic size. Text-only content collapses to its longest line,
which is a shrink-wrap working correctly and looking wrong — use a fixed step there.

The panel has **no corner radius** — it is flush to the viewport on the three edges it touches, which is what distinguishes it visually from a centered `Dialog`.

### Contained — a drawer over one panel

Pass `container` and the drawer anchors to that element instead of the viewport: the panel, scrim, and swipe layer all become `absolute` inside it. This is the inspector pattern — a detail panel that belongs to one region of a dashboard, not an overlay that takes the screen.

```tsx
function Inspector() {
  // A callback ref, NOT useRef: the container does not exist on the first render,
  // and a plain ref would hand the drawer `null` and quietly portal to the body.
  const [panel, setPanel] = useState<HTMLElement | null>(null);

  return (
    <section ref={setPanel} className="relative overflow-hidden">
      <Drawer container={panel} side="right" size="sm" title="Order #4021" trigger={<Button>Inspect</Button>}>
        …
      </Drawer>
    </section>
  );
}
```

Two requirements on the container: it must **establish a positioning context** (`relative`) and it must **clip its own overflow**, or the panel escapes the box it is supposed to live in.

Modality changes to match the smaller scope. A viewport drawer owns the screen, so it is fully modal — focus trap, scroll lock, inert background. A contained one owns a region, so it keeps the focus trap but **drops the scroll lock and the inert background**: the surrounding app stays live and reachable behind it. That switch is automatic; there is no separate `modal` prop to get wrong.

### Vertical rhythm — the chrome owns its hairline

Same asymmetric gutters as `Dialog`: 24px above/below the **body** (the panel's `gap-6`), but 16px from the header's last line down to its hairline and from the footer's hairline up to its buttons (`pb-4` / `pt-4`). Proximity is the only cue for what a rule belongs to — at equal gutters each hairline reads as a fence between three co-equal rows. Don't normalize these to one value.

## States

- **open** — On enter: the backdrop fades in (`DRAWER_BACKDROP_MOTION` — the shared `BACKDROP_MOTION` put on the panel's clock and curve, because the shared 200ms finished ~100ms early against a 300ms panel and the two halves of one gesture read as separate effects) and the panel slides in from its anchored edge (`DRAWER_POPUP_MOTION` + `DRAWER_SLIDE` from `src/components/overlay/motion.ts` — the overlay-motion source of truth), driven by Base UI `data-[starting-style]` / `data-[ending-style]`. No fade and no zoom on the panel: it is opaque and travels its own width, so cross-fading would read as a second competing effect.
- **enter/exit timing** — 400ms in, 300ms out, both on `cubic-bezier(0.32, 0.72, 0, 1)`, scrim and panel sharing that pair. Both halves deviate from Untitled UI's slideout (300ms in / **500ms** out) on purpose. The enter goes **past** their 300ms because the curve front-loads the travel, so an equal number arrived perceptibly sooner than their near-symmetric `ease` — matching the number undershot the feel. The exit stays well under their 500ms because a half-second dismissal fights the house rule that the close is snappier than the open, and would be worst exactly where this component lives — a mobile nav drawer you close constantly. Recorded in `motion.ts` so an audit doesn't "correct" it.
- **retuning it** — there is deliberately **no `duration` prop** (an opinionated component doesn't take an open `number`; AGENTS §1, §4 _Typing_). The three values are theme variables — `--drawer-duration-in`, `--drawer-duration-out`, `--ease-drawer` in `src/styles/theme.css` — so an app redeclares them in its own `:root` after the library stylesheet and every drawer follows. A new `--ease-*` token must also be registered in `src/lib/cn.ts`, or tailwind-merge won't treat it as conflicting with `ease-out` and the class will silently lose (that is a measured bug, not a hypothetical — it is how the scrim ended up on a different curve from the panel it moves with).
- **the curve is load-bearing, and it is not `ease-*`** — the panel travels its full width, and at that distance the easing is what the eye reads. The pair this replaced both traced badly on a 400px panel: `ease-out` is `cubic-bezier(0, 0, 0.2, 1)`, whose `p1x = 0` gives **infinite initial velocity** (measured: 88px in the first painted frame, then the last 5% crawling for ~90ms), and `ease-in` on the exit moved only 27px in the first 40ms after the keypress, which reads as the panel hesitating after your input. The house curve keeps a fast-but-finite start and lands flat; on the exit its slow tail plays out past the viewport edge where nothing can see it.
- **swiping** — Base UI stamps `data-swiping` and applies the drag as an inline `transform`. That is a **different CSS property** from the `translate` longhand our slide classes compile to, so drag and enter/exit compose instead of clobbering each other. Releasing past the threshold dismisses; releasing short springs back.
- **close icon — hover / focus-visible** — inherited from `CloseButton`: icon `--color-fg-quaternary` → `--color-fg-quaternary_hover` on `--color-bg-secondary`; focus is the locked outset 2px `--color-focus-ring` outline at 2px offset. No pressed/active restyle.
- **body — scroll** — When content overflows, the body scrolls internally (with a scroll-fade mask) while header/footer stay pinned; page scroll is locked by the primitive.

## Tokens used

- `--color-bg-primary` — panel surface
- `--color-bg-overlay` — backdrop scrim (gray-950 @ 50%, constant in both themes)
- `--color-border-secondary_alt` — 1px panel edge on the **one side facing the page** (`border-l` for `side="right"`, and so on — the other three sides are flush to the viewport, where a hairline would read as a stray rule along the screen edge). Black/10% light, gray-800 dark.
- `--color-border-secondary` — header / footer divider hairline (`dividers`)
- `--color-text-primary` — title text
- `--color-text-tertiary` — description and default body text
- `--color-fg-quaternary` / `--color-fg-quaternary_hover` — close icon rest / hover
- `--color-bg-secondary` — close icon hover background
- `--color-focus-ring` — close-button focus-visible outline
- `--shadow-xl` — panel elevation
- `--text-lg`, `--text-lg--line-height`, `--text-lg--letter-spacing` — title (H3)
- `--text-sm`, `--text-sm--line-height` — description / body
- `--font-weight-semibold` — title
- `--font-weight-normal` — description / body
- `--font-sans` — inherited family

## Accessibility

Provided for free by Base UI Drawer:

- `role="dialog"` + `aria-modal="true"` on the panel.
- Focus trap while open; focus restored to the opener on close.
- `Esc`, outside/backdrop click, swipe, and Android's back gesture all close — and all four are gated by `dismissible`.
- Page scroll lock, inert background, and **touch** scroll locking via `Drawer.Viewport`.
- `aria-labelledby` auto-wired to `title`; `aria-describedby` auto-wired to `description`.

What we add:

- `aria-label="Close"` on the auto close icon button (it is icon-only), via `CloseButton`.
- Always give the drawer an accessible name: a `title`, or `aria-label` for a chromeless panel (the navigation case, where the `SidebarNavigation` inside carries its own `<nav>` landmark).

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** — the API is flat. There is no `Drawer.Root` / `Drawer.Title` / `Drawer.Close` namespace; closing is `onOpenChange(false)`, the close icon, Esc/backdrop/swipe, or the `close()` handed to a `footer` render-fn.
- **No `seamless`** — a drawer is a top-level overlay that owns the viewport edge; it is never placed inside another control's slot, so the "take that from the host" affordance has nothing to inherit. (Required consideration per `docs/seamless-policy.md`.)
- **No `leading`/`trailing` slots** — the panel's chrome is `title`/`description`/`footer`; it is a surface, not a bar control. (Required consideration per `docs/slot-policy.md`.)
- **No snap points / partial-height sheet** — Base UI supports them; we expose one fully-open state. A resizable sheet is a different component with different affordances.
- **No swipe-handle affordance** — swipe-to-dismiss works, but we don't paint a grabber; the close icon is the discoverable control.
- **`size` limited to `sm | md | lg | fit`** — no arbitrary width/height prop. `fit` is the escape valve for a child that owns its size, and it is a member of the union rather than a boolean beside it, because "how thick is the panel" has exactly one answer.
- **Always modal** — `modal` is forced `true`; no non-modal drawer that leaves the page interactive.
- **Backdrop is always rendered, fixed, and non-restyleable** — no custom scrim color, opacity, or blur prop.
- **No corner radius prop** — flush to the viewport edge is the whole visual identity.
- **No `initialFocus` / `finalFocus` props** — rely on the primitive's defaults.
- **`className` is layout/spacing only** — cannot recolor surface, title, scrim, or close icon.

## Do / Don't

- ✅ Always give the drawer an accessible name (`title`, or `aria-label`).
- ✅ Use `side="left"` + a `SidebarNavigation` child for mobile navigation — that is the pattern the component exists for.
- ✅ Put actions in `footer`, using the `(close) => …` render-fn so buttons can dismiss in any mode.
- ✅ Reach for `trigger` for simple sync cases; control `open` for async / open-from-anywhere.
- ❌ Don't use a Drawer where a centered `Dialog` belongs — a short confirmation shouldn't take over an edge.
- ❌ Don't use it for transient, non-blocking messages — use Toast.
- ❌ Don't restyle the surface or scrim via `className` (layout/spacing only).
- ❌ Don't nest competing focus traps or autofocus elements that fight the primitive.
