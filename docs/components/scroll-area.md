# Scroll area

> One scrollbar on every platform — an overlay bar that takes zero layout width and sits flush with the box you capped.

- **Status:** ready
- **Primitive:** `@base-ui/react/scroll-area` (`Root` / `Viewport` / `Scrollbar` / `Thumb` / `Corner`) — it hides the native bar, sizes and drags the thumb, and exposes `data-hovering` / `data-scrolling`; we author every class.
- **Import:** `import { ScrollArea } from "jenosize-ui"`
- **Peer deps:** none extra (`@base-ui/react` is already a peer)

## Why this exists

A native scrollbar is three different components: an auto-hiding overlay on macOS, a permanently
visible ~15px gray trough on Windows, something else again on Linux. That is a consistency problem
on its own, but it also has a **layout** consequence — a native bar paints at the border edge of
_the element that scrolls_, so any gutter on that element's ancestor pushes the bar inward and it
floats mid-panel. That is exactly how `SidebarNavigation` once shipped a bar 16px inside its own
edge.

Base UI's bars are absolutely positioned on the Root and take **zero** layout width, so the gutter
can sit on the scrolling box where it belongs and the bar is always flush.

Nine components in this library already scroll through this recipe (`src/lib/scroll-area.tsx`) —
SidebarNavigation, Table, Select, Combobox, DropdownMenu, AvatarGroup, Calendar, and Dialog/Drawer
via the shared panel chrome. `ScrollArea` is that same recipe, narrowed, so a **consumer's own**
container gets the same treatment instead of the platform's.

## Anatomy

```
<ScrollArea>                       ← className / style land here; the bars position against it
 ├─ viewport                       ← the box that actually scrolls (viewportRef)
 │   └─ children                   ← put the padding on a wrapper in HERE
 ├─ vertical bar   → thumb         ← axis: "vertical" | "both"
 ├─ horizontal bar → thumb         ← axis: "horizontal" | "both"
 └─ corner                         ← axis: "both" only
```

**The cap goes on the component, the padding goes inside it.** Those are two different boxes and
swapping them is the one mistake this component exists to prevent: a gutter on an ancestor insets
the bar off the panel edge, while a gutter on a wrapper _inside_ the viewport scrolls with the
content, so the last row clears the edge instead of stopping against it.

## Usage

```tsx
import { ScrollArea } from "jenosize-ui";

<ScrollArea className="max-h-64">
  <div className="p-4 text-sm text-secondary">{/* a long body of text */}</div>
</ScrollArea>;
```

Both axes — a wide table or a diagram:

```tsx
<ScrollArea axis="both" className="max-h-80 max-w-full">
  <div className="w-[64rem] p-4">…</div>
</ScrollArea>
```

Wrapping a composite widget you built yourself, and observing the scroll position:

```tsx
const viewport = React.useRef<HTMLDivElement>(null);

<ScrollArea composite viewportRef={viewport} className="max-h-64">
  <div role="listbox" aria-label="Regions">
    …
  </div>
</ScrollArea>;
```

## Props

### `ScrollArea`

| Prop          | Type                                   | Default                             | Description                                                                                                                                     |
| ------------- | -------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `axis`        | `"vertical" \| "horizontal" \| "both"` | `"vertical"`                        | Which scrollbars to render. See [Variants](#variants).                                                                                          |
| `fade`        | `boolean`                              | `true` (`false` when `axis="both"`) | Fade the content at the cut edge — the persistent overflow cue. See [States](#states).                                                          |
| `composite`   | `boolean`                              | `false`                             | The region wraps a `role="menu"` / `listbox` / `tree` / `grid`. See [Accessibility](#accessibility).                                            |
| `className`   | `string`                               | —                                   | **Layout/spacing only**, merged via `cn()` — the `max-h-*`/`max-w-*` cap, width, margin. Never restyles the bar or the thumb.                   |
| `style`       | `React.CSSProperties`                  | —                                   | Inline style, for a cap that can only be a computed length. The component applies no style of its own, so there is nothing to merge against.    |
| `viewportRef` | `React.Ref<HTMLDivElement>`            | —                                   | A ref to the node that actually **scrolls** — not this element. The handle for `scrollTop`, and the right `root` for an `IntersectionObserver`. |
| `children`    | `React.ReactNode`                      | —                                   | The scrolling content. Padding goes on a wrapper **inside** here.                                                                               |

## Variants

**`axis`** — `"vertical"` (default) · `"horizontal"` · `"both"`.

One union rather than a `vertical`/`horizontal` boolean pair (AGENTS §4): the members are mutually
exclusive answers to one question, and `"both"` **names** the state a pair could only spell as
"set them both". `"both"` additionally renders the corner where the two tracks meet.

There is no `size` axis. The bar is 6px (`w-1.5` / `h-1.5`) at every scale — a scroll region's chrome
does not step with its content.

**Its padding is per-axis, and the two axes are two different jobs.** ACROSS the bar it is a 1px
hairline that keeps the thumb off the panel edge. ALONG the bar it is an **8px inset at each end**,
and that one is what keeps the thumb inside a **rounded** host: Base UI runs the track
corner-to-corner, but a panel's right edge only exists between `y = r` and `y = height − r`, so a
thumb flush to that edge crosses the arc and paints outside the box — a bar hanging past the corner
of any `rounded-xl` `<Card>`. 8px is what the library's one panel radius needs (a thumb 1px off the
edge clears at `d ≥ r − √(2r−1)` = 7.2px at `r = 12`), and it costs nothing in travel: Base UI
subtracts the track's own padding from both the thumb's size and its range, so at full scroll the
thumb still lands exactly on the padded edge.

## States

| State                         | Visual                                                                 | Token               |
| ----------------------------- | ---------------------------------------------------------------------- | ------------------- |
| at rest                       | bar `opacity-0` — invisible, and it never occupied layout width anyway | —                   |
| `data-hovering`               | bar fades in over 150ms                                                | —                   |
| `data-scrolling`              | bar fades in over 150ms                                                | —                   |
| thumb                         | `rounded-full` fill                                                    | `bg-border-primary` |
| overflowing (edge not at end) | content fades out toward the cut edge via a `mask-image` gradient      | —                   |
| fits (no overflow)            | no bar mounts at all, no mask                                          | —                   |

**The bar is not permanently visible, and that is deliberate.** The mask fade is already this
library's persistent overflow cue, so a resting bar would say the same thing twice — and on a narrow
column a permanent 6px rule reads as chrome the design does not have. The bar answers "how far down
am I"; the mask answers "there is more past this edge". Different questions.

**`fade` has three states, not two.** Unset it derives from `axis`, and derives to `false` for
`"both"` — two gradients would need `mask-composite: intersect`, and two bars are already
unambiguous. An explicit `fade` on `"both"` overrides that and takes the vertical mask. Turn it off
where content must not dim: a chart, a map, edge-to-edge imagery, where a gradient over the last row
reads as a rendering fault rather than an affordance.

## Tokens used

- `bg-border-primary` — the thumb. The **strong** edge role (AGENTS §7's inverted border rank), and
  exactly what the older `scrollbar-thin` utility paints, so the two treatments agree in one app.

That is the whole list: a scroll region draws no surface, no edge and no text of its own.

## Accessibility

- **Base UI gives:** the viewport becomes a tab stop (`tabIndex=0`) **once it overflows**, so a
  keyboard user can reach and arrow through content that has no other focusable child — the
  `scrollable-region-focusable` requirement. Bars are `touch-none` and not in the tab order; the
  thumb is drag-only, and the wheel/keyboard both act on the viewport.
- **We add:** neither box carries a role. Base UI stamps `role="presentation"` to say "I am a
  wrapper", but that is the one wrapper role which BREAKS a required-children traversal — axe reports
  _"Element has children which are not allowed: [role=presentation]"_ for a `role="menu"` whose rows
  now sit two presentational divs down. A div with **no** role is generic, and generic is transparent.
- **`composite`** is the second half of that fix, and it is needed independently: removing the role
  is not enough, because the viewport is still a `div[tabindex]` interposed between the composite and
  its rows, which axe rejects on its own terms. Set `composite` when you wrap a widget with a
  required child list — it drops the tab stop, because the composite owns its own keyboard model.
  Leave it `false` for a plain container, where the tab stop is what makes the region reachable.
- Give the scroll region an accessible name via the content, not the wrapper — a `<section
aria-label>` or a heading inside it. The wrapper is intentionally nameless and roleless.

## Fixed by design (what we deliberately do NOT expose)

- **No public parts.** No `ScrollArea.Root` / `.Viewport` / `.Scrollbar` / `.Thumb`. Base UI's split
  buys a caller nothing they cannot get from one box, and a bare parts-namespace needs a `TIER_B`
  entry it has not earned (AGENTS §11 — that allowlist is empty).
- **No bar styling props** — no thickness, no color, no `variant`, no "always visible" switch. One
  scroll region in one app must look like every other one; that is the entire point.
- **No `viewportClassName`.** One class hook per component. The gutter belongs on a wrapper inside
  `children`, where it scrolls with the content.
- **No `as` / polymorphism.** The Root is a `<div>`; wrap it if you need different semantics.
- **No `onScroll` prop.** `viewportRef` hands back the scrolling node, and a listener on it is the
  same thing with none of the surface — plus it is the node an `IntersectionObserver` needs anyway.
- **No horizontal-only tab stop opt-out.** Base UI decides the tab stop from measured overflow;
  `composite` is the one override, and it exists for an a11y defect, not for taste.
- **Not seamless:** a scroll region has no box of its own to strip — no radius, ring, border or fill
  — and it is not an interactive control that could sit inside an `<Input>` add-on slot.

## Do / Don't

- ✅ Cap the height on `ScrollArea` itself (`className="max-h-64"`) — the bars position against that box.
- ✅ Put padding on a wrapper **inside** `children`, so the last row clears the edge as it scrolls.
- ✅ Use `viewportRef` for infinite scroll, scroll-to-top, or an `IntersectionObserver` root.
- ✅ Set `composite` when the child is a `role="menu"` / `listbox` / `tree` / `grid` you built.
- ❌ Don't put the gutter on a parent — that is what insets the bar off the panel edge.
- ❌ Don't reach for `overflow-y-auto` on a plain `<div>` in app code; that is the platform bar this replaces.
- ❌ Don't use it on a 36–44px control strip. A bar there eats the control's own content — Tabs,
  HeaderNavigation and DateInput deliberately hide theirs and use the fade alone.
- ❌ Don't nest one inside another; the inner viewport keeps the wheel for any axis it can scroll.
  Containment is per axis and applies only **while that axis actually overflows** (`overscroll-x/y-contain`,
  gated on the viewport's own overflow flags) — so a horizontal-only scroller hands the vertical wheel to
  the page rather than freezing it, but a nested vertical list still eats the wheel of the one outside it.
