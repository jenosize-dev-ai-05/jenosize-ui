# Tooltip

> Small, text-only hint shown on hover/focus of a trigger; styled-on-headless over Base UI Tooltip.

- **Status:** ready
- **Primitive:** Base UI Tooltip (`Tooltip.Provider`, `Tooltip.Root`, `Tooltip.Trigger`, `Tooltip.Portal`, `Tooltip.Positioner`, `Tooltip.Popup`, `Tooltip.Arrow`) — best-in-slot: handles hover/focus/keyboard timing, the hoverable bridge, dismissal, and collision-aware positioning for free. It does NOT wire ARIA — see Accessibility.
- **Import:** `import { Tooltip } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Tooltip` is **flat and opinionated — one component, no assembly.** A tooltip is just "a trigger + a floating message", so `content` says what to show, `children` is the single element it attaches to, and placement/behaviour are flat props. We deliberately do **not** ship a raw `Root`/`Trigger`/`Content` compound: the flat form is fully expressive (unlike `Select`/`Combobox`, whose compound parts unlock per-item rendering `options` can't), so a compound would only give two inconsistent ways to write the same tooltip. Base UI's `Portal → Positioner → Popup → Arrow` chain is rendered internally; consumers never touch it.

```
Tooltip.Provider        (optional · app/section scope · grouped delay/closeDelay/timeout)
 └─ Tooltip             (content + children trigger; Portal → Positioner → Popup → Arrow are internal)
```

## Usage

```tsx
import { Tooltip } from "jenosize-ui";

export function CopyButton() {
  return (
    <Tooltip content="Copy link" side="top">
      <button aria-label="Copy link">🔗</button>
    </Tooltip>
  );
}

// Optional: wrap a region so adjacent tooltips share the open delay.
export function Toolbar() {
  return <Tooltip.Provider>{/* many <Tooltip> here open instantly after the first */}</Tooltip.Provider>;
}
```

## Props

### `Tooltip`

| Prop                | Type                                     | Default    | Description                                                                                                                                             |
| ------------------- | ---------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content`           | `ReactNode` (required)                   | —          | The tooltip message — the primary line. **Text-only** by convention.                                                                                    |
| `children`          | `ReactElement` (required)                | —          | The element the tooltip attaches to — a **single** focusable React element (button, link, …). Behavioral only; the tooltip never styles it.             |
| `description`       | `ReactNode`                              | —          | Optional supporting line under `content` — the two-line tooltip. Text-only.                                                                             |
| `size`              | `"md" \| "lg"`                           | `"md"`     | Box scale — **padding only** (text is `text-xs` at both). `lg` adds 2px per axis. No `sm`; see Variants.                                                |
| `side`              | `"top" \| "right" \| "bottom" \| "left"` | `"top"`    | Preferred placement; auto-flips on collision (handled by Base UI).                                                                                      |
| `align`             | `"start" \| "center" \| "end"`           | `"center"` | Cross-axis alignment against the trigger — with `side` this yields UUI's full 8-placement set. Corner alignments get UUI's 12px outward balance offset. |
| `showArrow`         | `boolean`                                | `false`    | Render the pointer arrow toward the trigger. UUI's canonical tooltip is arrowless.                                                                      |
| `collisionBoundary` | `Positioner["collisionBoundary"]`        | viewport   | Boundary the popup must stay inside when avoiding collisions. Pass an element to contain the auto-flip within a region.                                 |
| `collisionPadding`  | `Positioner["collisionPadding"]`         | —          | Extra space (px) kept between the popup and the collision boundary's edge.                                                                              |
| `delay`             | `number`                                 | `300`      | Per-trigger open delay (ms). Standalone default is UUI's 300ms; inside a `Tooltip.Provider` the grouped delay applies unless this is set explicitly.    |
| `closeDelay`        | `number`                                 | —          | Per-trigger close delay (ms) before the tooltip hides after the pointer leaves.                                                                         |
| `defaultOpen`       | `boolean`                                | `false`    | Uncontrolled initial open state.                                                                                                                        |
| `open`              | `boolean`                                | —          | Controlled open state.                                                                                                                                  |
| `onOpenChange`      | `(open: boolean, event: Event) => void`  | —          | Fires when the open state changes.                                                                                                                      |
| `disabled`          | `boolean`                                | `false`    | When `true`, the tooltip never opens (e.g. a disabled trigger).                                                                                         |
| `className`         | `string`                                 | —          | **Layout/spacing only** (e.g. `max-w-*`), merged onto the popup surface. Never restyles the surface or text.                                            |

### `Tooltip.Provider`

Optional app/section scope: adjacent tooltips share a grouped open delay (skip re-delay when moving between triggers).

| Prop         | Type        | Default | Description                                                                |
| ------------ | ----------- | ------- | -------------------------------------------------------------------------- |
| `delay`      | `number`    | `300`   | Grouped open delay (ms) shared by tooltips in this region.                 |
| `closeDelay` | `number`    | —       | Grouped close delay (ms) shared by tooltips in this region.                |
| `timeout`    | `number`    | —       | Window (ms) during which moving to an adjacent trigger opens it instantly. |
| `children`   | `ReactNode` | —       | Region whose tooltips share the grouped open delay.                        |

## Variants

Tight set — four axes only:

- **`size`** — **`"md"`** (default) | `"lg"`. A **geometry** ladder: padding is the only thing that moves. Both steps keep `--text-xs` and `rounded-lg` (8px), so `lg` is a roomier box, not a second look.
- **`side`** — **`"top"`** (default) | `"right"` | `"bottom"` | `"left"`. Drives popup placement, the `data-side` enter-translation direction, and the arrow edge.
- **`align`** — `"start"` | **`"center"`** (default) | `"end"`. Cross-axis alignment; `side × align` reproduces UUI's 8 placements (top/bottom × start/center/end + left/right centered). Non-center alignments shift the popup 12px outward (UUI's corner balance) so the trigger sits slightly inside the popup edge.
- **`showArrow`** — `true` | **`false`** (default). Toggles the arrow; a 10×10 round-tipped dark triangle, single fill = `--color-bg-primary-solid` (no edge).

### The size ladder

|                    | `px`            | `py` (title-only) | `py` (+ `description`) | title-only box |
| ------------------ | --------------- | ----------------- | ---------------------- | -------------- |
| **`md`** (default) | `px-2.5` (10px) | `py-1.5` (6px)    | `py-2.5` (10px)        | **30px**       |
| **`lg`**           | `px-3` (12px)   | `py-2` (8px)      | `py-3` (12px)          | **34px**       |

Fixed at both steps: `--text-xs` (semibold title / medium description), `gap-1` between the two
lines, `rounded-lg` (8px) = 8px, `max-w-xs`, and the arrow's 10×10 geometry.

**There is no `sm`, and the omission is deliberate.** A third step would have to shrink the text —
`--text-xs` (12px/18px) is already the smallest token in `theme.css`, so it would mean minting a
`--text-2xs` for one component. `sm` stays unclaimed exactly as it is on the toggle family
(Checkbox / RadioGroup / Switch, AGENTS §4); don't mint one without a reason.

`lg` is the geometry this component shipped with before the ladder existed. It was made the
_upper_ step rather than the default because 8px of padding on an 18px line box is 44% — the
highest ratio in the library, where every other small surface sits at 30–40% (a DropdownMenu item
at `sm` is 6px on 20px). That made a 12px-text tooltip render 34px tall, taller than a menu row
whose text is 2px bigger. `md` at 33% puts it back in the band.

No color/semantic variants — always the dark inverse surface (`--color-bg-primary-solid`), both modes.

## States

- **open** — `data-open` / `data-starting-style`: fade + zoom-95 + ~2px slide-in from `data-side` (150ms ease-out). Surface = `--color-bg-primary-solid` (gray-950 light / gray-900 dark), no border, `--shadow-lg`, `rounded-lg` (8px); title = `--color-fg-white`, description = `--color-tooltip-supporting-text`.
- **closed** — `data-closed` / `data-ending-style`: fade + zoom + slide-out (ease-in), then unmount.
- **disabled** — `disabled`: the trigger shows no tooltip; no popup mounts.
- **trigger hover / focus-visible** — opens after the open delay (hover; 300ms default) or immediately (keyboard focus). The trigger element is the consumer's own; the tooltip does not style its focus ring.

## Tokens used

- `--color-bg-primary-solid`
- `--color-fg-white`
- `--color-tooltip-supporting-text`
- `--shadow-lg`
- `rounded-lg` (8px)
- `--text-xs`
- `--text-xs--line-height`
- `--font-weight-semibold`
- `--font-weight-medium`

## Accessibility

- **From the primitive (free):** open on hover and on keyboard focus; the hoverable bridge (move pointer onto the tooltip without closing); `Escape` and outside-interaction dismissal; focus/pointer coordination; portaling + collision-aware positioning; open/close delays and grouped delay via `Tooltip.Provider`.
- **What we add:** the ARIA association — Base UI 1.6 emits neither `role="tooltip"` nor `aria-describedby` (neither string appears anywhere in `@base-ui/react/tooltip`), so we give the popup a `useId` and point the trigger's `aria-describedby` at it. Without that a screen-reader user focusing the trigger hears nothing, which is what this doc previously described as "no extra ARIA needed". Plus fixed visual styling, the arrow color match (arrow svg is `aria-hidden`), and the opinionated single size.
- **Authoring requirements:** `children` must be a focusable, interactive element (button/link) or the tooltip is unreachable by keyboard. Icon-only triggers must carry their own `aria-label`. Disabled elements swallow pointer events — wrap them in a focusable `<span tabIndex={0}>` (with `pointer-events-none` on the disabled control) so the tooltip stays reachable. Treat tooltip text as supplementary: it is unavailable on touch and may be skipped by assistive tech, so never hide essential information here.

## Fixed by design (what we deliberately do NOT expose)

- **No raw `Root`/`Trigger`/`Content` compound** — the flat `<Tooltip>` is fully expressive, so a compound would be redundant and give two inconsistent ways to write the same tooltip. Only `Tooltip.Provider` (a distinct app-level concern) is a sub-export.
- No `size` axis — one fixed small size.
- No color / semantic variants — single dark inverse surface only (both modes; light/dark handled by the `--color-bg-primary-solid` token pair).
- `delay` / `closeDelay` are tunable per-trigger (or grouped on `Tooltip.Provider`), but the surface, arrow, and layout stay fixed.
- No `sideOffset` / `alignOffset` props — a fixed 6px side gap, and the fixed 12px outward balance on non-center `align`.
- No cursor-following (`trackCursor`) and no `hoverable` toggle.
- Text-only `content` + optional supporting line — no media or interactive elements (use a Popover for click-to-open rich content).
- `className` is layout/spacing only (merged via `cn()`), never to recolor or resize the popup.

## Do / Don't

- ✅ Pass a real focusable trigger as `children` (icon button, link).
- ✅ Keep `content` to a short phrase or single keyboard shortcut.
- ✅ Give icon-only triggers an `aria-label`.
- ✅ Use `side` / `align` to avoid covering nearby UI; let collision handling do the rest.
- ✅ Wrap a whole toolbar in `Tooltip.Provider` so neighbors open instantly after the first.
- ❌ Don't put essential-only info in a tooltip (not shown on touch; may be skipped by AT).
- ❌ Don't place links/buttons/inputs in `content` — reach for Popover.
- ❌ Don't use `className` to recolor, resize, or restyle the popup surface or text.
- ❌ Don't pass a non-interactive element as `children` (breaks keyboard access).
