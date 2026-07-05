# Tooltip

> Small, text-only hint shown on hover/focus of a trigger; styled-on-headless over Base UI Tooltip.

- **Status:** ready
- **Primitive:** Base UI Tooltip (`Tooltip.Provider`, `Tooltip.Root`, `Tooltip.Trigger`, `Tooltip.Portal`, `Tooltip.Positioner`, `Tooltip.Popup`, `Tooltip.Arrow`) — best-in-slot: handles hover/focus/keyboard timing, the hoverable bridge, dismissal, ARIA wiring, and collision-aware positioning for free.
- **Import:** `import { Tooltip } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Tooltip.Content` is our styled wrapper that renders the Base UI `Portal → Positioner → Popup → Arrow` chain internally — consumers never touch those parts.

```
Tooltip.Provider        (optional · app/section scope · grouped delay/closeDelay/timeout)
 └─ Tooltip.Root
     ├─ Tooltip.Trigger     (your focusable element, via `render`)
     └─ Tooltip.Content     (Portal → Positioner → Popup → Arrow, all internal)
```

## Usage

```tsx
import { Tooltip } from "jenosizeui";

export function CopyButton() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<button aria-label="Copy link">🔗</button>} />
      <Tooltip.Content side="top">Copy link</Tooltip.Content>
    </Tooltip.Root>
  );
}

// Optional: wrap a region so adjacent tooltips share the open delay.
export function Toolbar() {
  return <Tooltip.Provider>{/* many <Tooltip.Root> here open instantly after the first */}</Tooltip.Provider>;
}
```

## Props

### `Tooltip.Provider`

| Prop         | Type        | Default | Description                                                                                      |
| ------------ | ----------- | ------- | ------------------------------------------------------------------------------------------------ |
| `delay`      | `number`    | `300`   | Grouped open delay (ms) shared by tooltips in this region.                                       |
| `closeDelay` | `number`    | —       | Grouped close delay (ms) shared by tooltips in this region.                                      |
| `timeout`    | `number`    | —       | Window (ms) during which moving to an adjacent trigger opens it instantly.                       |
| `children`   | `ReactNode` | —       | Region whose tooltips share the grouped open delay (skip re-delay when moving between triggers). |

### `Tooltip.Root`

| Prop           | Type                                    | Default | Description                                                   |
| -------------- | --------------------------------------- | ------- | ------------------------------------------------------------- |
| `defaultOpen`  | `boolean`                               | `false` | Uncontrolled initial open state.                              |
| `open`         | `boolean`                               | —       | Controlled open state.                                        |
| `onOpenChange` | `(open: boolean, event: Event) => void` | —       | Fires when open state changes.                                |
| `disabled`     | `boolean`                               | `false` | When `true`, the tooltip never opens.                         |
| `children`     | `ReactNode`                             | —       | Must contain one `Tooltip.Trigger` and one `Tooltip.Content`. |

### `Tooltip.Trigger`

| Prop         | Type           | Default    | Description                                                                                                                                                                                          |
| ------------ | -------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render`     | `ReactElement` | `<button>` | Base UI composition: render the tooltip onto your own focusable element (icon button, link). Behavioral only — not a styling hook.                                                                   |
| `delay`      | `number`       | `300`      | Per-trigger open delay (ms) — how long hover waits before the tooltip opens. Standalone default is UUI's 300ms; inside a `Tooltip.Provider` the grouped delay applies unless this is set explicitly. |
| `closeDelay` | `number`       | `0`        | Per-trigger close delay (ms) after the pointer leaves.                                                                                                                                               |
| `children`   | `ReactNode`    | —          | Trigger label when no `render` element is supplied (renders a bare `<button>`).                                                                                                                      |

### `Tooltip.Content`

| Prop          | Type                                     | Default    | Description                                                                                                                                             |
| ------------- | ---------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`    | `ReactNode`                              | —          | Short, **text-only** title (the primary line). No interactive or rich content.                                                                          |
| `description` | `ReactNode`                              | —          | Optional supporting line under the title — UUI's two-line tooltip. Text-only.                                                                           |
| `side`        | `"top" \| "right" \| "bottom" \| "left"` | `"top"`    | Preferred placement; auto-flips on collision (handled by Base UI).                                                                                      |
| `align`       | `"start" \| "center" \| "end"`           | `"center"` | Cross-axis alignment against the trigger — with `side` this yields UUI's full 8-placement set. Corner alignments get UUI's 12px outward balance offset. |
| `showArrow`   | `boolean`                                | `false`    | Render the pointer arrow toward the trigger. UUI's canonical tooltip is arrowless.                                                                      |
| `className`   | `string`                                 | —          | **Layout/spacing only** (e.g. `max-w-*`), merged via `cn()`. Never restyles the surface or text.                                                        |

## Variants

Tight set — three axes only:

- **`side`** — **`"top"`** (default) | `"right"` | `"bottom"` | `"left"`. Drives popup placement, the `data-side` enter-translation direction, and the arrow edge.
- **`align`** — `"start"` | **`"center"`** (default) | `"end"`. Cross-axis alignment; `side × align` reproduces UUI's 8 placements (top/bottom × start/center/end + left/right centered). Non-center alignments shift the popup 12px outward (UUI's corner balance) so the trigger sits slightly inside the popup edge.
- **`arrow`** (`showArrow`) — `true` | **`false`** (default). Toggles the `Tooltip.Arrow`; a 10×10 round-tipped dark triangle, single fill = `--color-bg-inverse` (no edge).

No `size` axis — a single small size is fixed (`--text-xs`, semibold title / medium description, `px-3`, `py-2` title-only / `py-3` + `gap-1` with description, `--radius-md` = 8px, `max-w-xs`). No color/semantic variants — always the dark inverse surface (`--color-bg-inverse`), both modes.

## States

- **open** — `data-open` / `data-starting-style`: fade + zoom-95 + ~2px slide-in from `data-side` (150ms ease-out). Surface = `--color-bg-inverse` (gray-950 light / gray-900 dark), no border, `--shadow-lg`, `--radius-md`; title = `--color-fg-on-inverse`, description = `--color-fg-on-inverse-muted`.
- **closed** — `data-closed` / `data-ending-style`: fade + zoom + slide-out (ease-in), then unmount.
- **disabled** — `disabled` on Root: trigger shows no tooltip; no popup mounts.
- **trigger hover / focus-visible** — opens after the open delay (hover; 300ms default) or immediately (keyboard focus). The trigger element is the consumer's own; the tooltip does not style its focus ring.

## Tokens used

- `--color-bg-inverse`
- `--color-fg-on-inverse`
- `--color-fg-on-inverse-muted`
- `--shadow-lg`
- `--radius-md`
- `--text-xs`
- `--text-xs--line-height`
- `--font-weight-semibold`
- `--font-weight-medium`

## Accessibility

- **From the primitive (free):** trigger ↔ popup wiring; open on hover and on keyboard focus; the hoverable bridge (move pointer onto the tooltip without closing); `Escape` and outside-interaction dismissal; focus/pointer coordination; portaling + collision-aware positioning; open/close delays and grouped delay via `Tooltip.Provider`.
- **What we add:** fixed visual styling, the arrow color match (arrow svg is `aria-hidden`), and the opinionated single size. No extra ARIA needed.
- **Authoring requirements:** the trigger must be a focusable, interactive element (button/link) or the tooltip is unreachable by keyboard — use `render` to attach to one. Icon-only triggers must carry their own `aria-label`. Disabled elements swallow pointer events — wrap them in a focusable `<span tabIndex={0}>` (with `pointer-events-none` on the disabled control) so the tooltip stays reachable. Treat tooltip text as supplementary: it is unavailable on touch and may be skipped by assistive tech, so never hide essential information here.

## Fixed by design (what we deliberately do NOT expose)

- No `size` axis — one fixed small size.
- No color / semantic variants — single dark inverse surface only (both modes; light/dark handled by the `--color-bg-inverse` token pair).
- `delay` / `closeDelay` are tunable per-trigger (or grouped on `Tooltip.Provider`), but the surface, arrow, and layout stay fixed.
- No `sideOffset` / `alignOffset` props — a fixed 6px side gap, and the fixed 12px outward balance on non-center `align`.
- No cursor-following (`trackCursor`) and no `hoverable` toggle.
- Text-only title + optional supporting line — no media or interactive elements (use a Popover for click-to-open rich content).
- No polymorphic `as` on Root/Content; composition is allowed only on `Tooltip.Trigger` via Base UI `render`.
- `className` is layout/spacing only (merged via `cn()`), never to recolor or resize the popup.

## Do / Don't

- ✅ Attach the tooltip to a real focusable trigger via `render` (icon button, link).
- ✅ Keep content to a short phrase or single keyboard shortcut.
- ✅ Give icon-only triggers an `aria-label`.
- ✅ Use `side` / `align` to avoid covering nearby UI; let collision handling do the rest.
- ✅ Wrap a whole toolbar in `Tooltip.Provider` so neighbors open instantly after the first.
- ❌ Don't put essential-only info in a tooltip (not shown on touch; may be skipped by AT).
- ❌ Don't place links/buttons/inputs inside `Tooltip.Content` — reach for Popover.
- ❌ Don't use `className` to recolor, resize, or restyle the popup surface or text.
- ❌ Don't wrap a non-interactive element as the trigger (breaks keyboard access).
