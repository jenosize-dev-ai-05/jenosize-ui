# Popover

> An **anchored, non-modal** surface with a flat, prop-driven API on Base UI Popover — Dialog's shape plus positioning, minus the modality.

- **Status:** ready
- **Primitive:** Base UI `Popover` (`Popover.Root`, `Popover.Trigger`, `Popover.Portal`, `Popover.Positioner`, `Popover.Popup`, `Popover.Title`, `Popover.Description`, `Popover.Close`) — _best-in-slot: gives collision-aware anchored positioning, focus return, `aria-labelledby` labelling, and Esc / outside-press dismissal for free._ Those primitive parts are an INTERNAL detail — the public API is flat.
- **Import:** `import { Popover } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Popover` is a single flat component — no exported compound parts. It composes the Base UI Portal + Positioner + Popup into one styled surface and drives the slots from props: `title`/`description` (the header), `children` (the scrollable body, with an automatic scroll-fade), and `footer` (the right-aligned action row).

```
<Popover>
  trigger        →  optional opener (Base UI Trigger wraps your element; focus-return for free)
  side / align   →  where the surface sits relative to that trigger (flips on collision)
  [close icon]   →  optional top-right icon button (showClose — OFF by default)
  title          →  Base UI Title       → wires aria-labelledby
  description    →  Base UI Description  → wires aria-describedby
  children       →  scrollable body region (auto scroll-fade)
  footer         →  right-aligned action row — a node, or (close) => node
```

Two ways to drive open state, identical to [`Dialog`](./dialog.md):

- **`trigger`** (uncontrolled) — for a simple "click a button to open" case. Base UI restores focus to the trigger on close automatically.
- **`open` + `onOpenChange`** (controlled) — for async flows, opening from anywhere, or programmatic control. **Without a `trigger`, pass `anchor`** — a popover positions against something, and with nothing to measure Base UI parks it at the viewport origin at `opacity: 0`, so it opens invisible rather than misplaced.

It shares the `[header][body][footer]` chrome scaffold with `Card`, `Dialog` and `Drawer` (`src/lib/panel.tsx`), so the rhythm, the divider bleed and the close-icon gutter cannot drift between them.

### Popover or Dialog?

|                 | `Popover`                                                                                          | `Dialog`                                  |
| --------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Position        | anchored beside a trigger, flips on collision                                                      | centered in the viewport                  |
| Modality        | **non-modal by default** — no scrim, no scroll lock, Tab leaves the popup                          | always modal (fixed by design)            |
| Weight          | a filter panel, a share sheet, an info card, an overflow list                                      | a task that must be finished or abandoned |
| Chrome defaults | no close icon, no dividers                                                                         | close icon and dividers on                |
| Surface         | `rounded-lg` · `shadow-lg` — the house **floating** recipe, shared with the Select/Combobox popups | `rounded-2xl` · `shadow-xl`               |

Reach for `Popover` whenever the surface is _about_ the thing that opened it. Reach for `Dialog` when the page behind should stop existing.

## Usage

```tsx
import { Popover, Button } from "jenosize-ui";

// Uncontrolled — a trigger opens it, the footer's close() dismisses it.
export function FilterPopover() {
  return (
    <Popover
      trigger={<Button variant="secondary">Filter</Button>}
      side="bottom"
      align="start"
      title="Filter results"
      description="Narrow the list down."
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
    </Popover>
  );
}
```

```tsx
// Controlled — own the open state for async work or opening from anywhere.
export function SharePopover() {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger={<Button variant="secondary">Share</Button>}
      side="bottom"
      align="end"
      size="lg"
      title="Share this report"
    >
      <p>Anyone with the link can view.</p>
    </Popover>
  );
}
```

An overflow list — the shape a calendar's **"+N more"** uses. Non-modality is what makes each row reachable by Tab with no focus trap:

```tsx
<Popover trigger={<button type="button">+3 more</button>} side="bottom" align="start" size="sm" title="Wed, Aug 5">
  <ul className="flex flex-col gap-1">
    <li>09:00 Standup</li>
    <li>11:30 Design review</li>
    <li>16:00 1:1</li>
  </ul>
</Popover>
```

## Props

| Prop           | Type                                                  | Default    | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------- | ----------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trigger`      | `ReactElement`                                        | —          | Opens the popover from your own element (e.g. a `Button`) and wires focus-return automatically. Omit and control `open` for async flows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `open`         | `boolean`                                             | —          | Controlled open state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `defaultOpen`  | `boolean`                                             | `false`    | Uncontrolled initial open state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onOpenChange` | `(open: boolean) => void`                             | —          | Fires whenever the popover requests to open or close.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `anchor`       | `Element \| RefObject \| VirtualElement \| (() => …)` | —          | What to position against when there is no `trigger` — an element, a ref, a getter, or a virtual `{ getBoundingClientRect }` element (how you anchor to a text range). **A trigger-less popover requires it:** with neither, Base UI has no rect to measure, parks the positioner at the viewport origin and paints it at `opacity: 0`, so the surface opens invisible. Ignored when `trigger` is set.                                                                                                                                                                                                                                                                                                                                   |
| `side`         | `"top" \| "right" \| "bottom" \| "left"`              | `"bottom"` | Side of the trigger to place the surface on. Flips automatically on collision — the value is a preference, not a guarantee. The resolved side lands on the popup as `data-side` and drives the 2px enter/exit slide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `align`        | `"start" \| "center" \| "end"`                        | `"center"` | Alignment along that side. Shifts to stay in view; resolved value lands as `data-align`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `sideOffset`   | `number`                                              | `8`        | Gap between the trigger and the surface, in px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `alignOffset`  | `number`                                              | `0`        | Extra shift along the alignment axis, in px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `size`         | `"sm" \| "md" \| "lg" \| "panel"`                     | `"md"`     | How the surface is bounded — width **and** height. See [Variants](#variants).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `padding`      | `"none" \| "sm" \| "md" \| "lg"`                      | `"md"`     | The body gutter, on the shared `PanelChrome` scale. **`"none"` is what makes a full-bleed child possible at all here:** the body is a real scroll container, so a `-mx-4` row grows `scrollWidth` and loses its left half past the scroll origin, and an outsetting `after:-inset-x-4` is clipped by the same box — both bleed hacks are mechanically impossible, so a panel whose rows must run edge to edge takes the gutter away and pads its own rows (`<ColorPicker>` is built that way). It also zeroes the divider bleed and the footer gutter, giving a `dividers` seam no overhang. It does **not** zero the close button's inset, so `padding="none"` with `showClose` puts the ✕ in the corner and dev-warns.                |
| `showClose`    | `boolean`                                             | `false`    | Render the top-right close icon button. **Off** by default, unlike `Dialog` — see [Variants](#variants).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `dividers`     | `"line" \| "dot" \| "dashed" \| "none"`               | `"none"`   | Full-bleed rule between the header and body, and the body and footer, in the library-wide texture vocabulary ([rule-policy](../rule-policy.md)). All three textures draw the same token. **Off** by default, unlike `Dialog`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `modal`        | `boolean`                                             | `false`    | Enter a modal state when open: focus trapped inside, page scroll locked, background inert and `aria-hidden`. There is still **no scrim** — this is a trap plus a pointer block, not Dialog's page-blanking overlay. Base UI enables the trap only when a close control renders inside the popup, so pair it with `showClose`.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `keepMounted`  | `boolean`                                             | `false`    | Keep the portal mounted (hidden) while closed, preserving body state (form values, scroll) instead of unmounting on close.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `dismissible`  | `boolean`                                             | `true`     | Allow closing by dismissal **gesture**: outside press, `Esc`, Android's back gesture, focus-out. Vetoed by close REASON with an allowlist of explicit closes (`src/components/overlay/close-reasons.ts`, shared with `Dialog` and `Drawer`), so a gesture Base UI adds later fails closed. The close icon, the footer's `close()`, and driving `open` yourself still work.                                                                                                                                                                                                                                                                                                                                                              |
| `autoFocus`    | `boolean`                                             | `true`     | Whether the surface **takes focus** when it opens and **returns it** when it closes. Turn it off for a surface that annotates something the user is still working in — a formatting strip over a text selection, a suggestion list under a caret. There, focus moving is not a nicety that is lost but the feature breaking: a contenteditable collapses its selection when it blurs, and a list filtered by TYPING cannot take the keyboard from what is being typed into. It governs both ends deliberately — skipping only the initial focus would still yank the caret back on close. A surface that does not take focus owes its own key handling (↑/↓/Enter/Esc) and an `aria-activedescendant` on the element that does hold it. |
| `title`        | `ReactNode`                                           | —          | Title text (wired to `aria-labelledby`). Provide this or `aria-label`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `description`  | `ReactNode`                                           | —          | Supporting description (wired to `aria-describedby`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `leading`      | `ReactNode`                                           | —          | Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `trailing`     | `ReactNode`                                           | —          | Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `footer`       | `ReactNode \| ((close: () => void) => ReactNode)`     | —          | Right-aligned action row. A render-fn receives a `close()` helper that dismisses in both controlled and uncontrolled modes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `aria-label`   | `string`                                              | —          | Accessible name when no `title` is rendered.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `className`    | `string`                                              | —          | Layout/spacing overrides for the surface only (merged via `cn()`). Cannot recolor it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `children`     | `ReactNode`                                           | —          | Main content — rendered in the scrollable body (auto scroll-fade).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## Variants

**`size`** — the only variant axis. Drives how the surface is **bounded** on both axes; padding (`p-4`), radius (`rounded-lg` (8px)), and elevation (`--shadow-lg`) are fixed across all values.

| Value              | Max width                | Max height                       | Use                                              |
| ------------------ | ------------------------ | -------------------------------- | ------------------------------------------------ |
| `sm`               | `max-w-64` (16rem)       | `min(--available-height, 24rem)` | A short list, a single stat, an info blurb.      |
| **`md`** (default) | `max-w-80` (20rem)       | `min(--available-height, 24rem)` | Standard filter / share / detail panel.          |
| `lg`               | `max-w-96` (24rem)       | `min(--available-height, 24rem)` | A form fragment or a two-column control cluster. |
| `panel`            | `var(--available-width)` | `var(--available-height)`        | A content panel — a calendar, a colour picker.   |

`sm`/`md`/`lg` are deliberately **popover scale, not dialog scale** — `Dialog`'s `max-w-sm/lg/2xl` is the wrong order of magnitude for a surface anchored beside its trigger.

**`panel` is that ladder's OFF state, with a real name.** Every rung is tuned for a **listbox-shaped**
surface — a column of rows, capped at 24rem and scrolling past it. A **content panel** is neither
narrow nor short, and both caps are actively wrong for one, in two measured ways: the height cap
clipped a calendar's last week row behind the scroll fade (a week you have to scroll to reach is not a
calendar), and a scrolling body under a live drag moves a slider track's rect **mid-gesture**, so a
colour thumb jumps. The surface is `w-max`, so a lifted width cap means _hug the content_, not
_stretch_ — and each axis keeps Base UI's real measurement as its ceiling, so a genuinely short
viewport still scrolls instead of overflowing off-screen.

It is a **member of `size`** rather than a second prop because the rung is genuinely meaningless once
the caps are lifted: `size="lg" className="max-w-none"` overwrote the value one line after setting it,
which is a silently dead prop. `DatePicker`, `DateRangePicker` and `ColorInput` all take `size="panel"`,
usually with `padding="none"` because the child pads its own rows.

### The four defaults that differ from Dialog

1. **`showClose: false`.** A modal traps focus and blanks the page, so it owes a visible exit. A popover dismisses on outside-press and Esc and sits next to the thing that opened it; an always-on ✕ on a 200px surface is noise.
2. **`dividers: "none"`.** Dialog's hairlines read as _sectioning_ a tall scrolling body. A popover's body is usually one block, and two rules across 200px read as a fence rather than a section.
3. **`modal: false`.** The structural difference from `Dialog`, which is modal fixed-by-design. Non-modal means no scrim, no scroll lock, no inert background — and **Tab leaves the popup**, which is what makes a footer or a preset rail reachable without a trap. `modal` is exposed rather than fixed because a confirm-in-a-popover genuinely wants the trap.
4. **`size`** caps at popover scale, and bounds the height too (see the table above).

### Vertical rhythm

The chrome is `PanelChrome` at `padding="md"` / `titleScale="md"` — the same call `Card` makes, not `Dialog`'s `lg`. A popover is an in-flow-scale surface. The gutter between rows stays deliberately wider than a row's own gutter to its hairline (16:10 at this step); see the rhythm note in [`dialog.md`](./dialog.md#vertical-rhythm--the-chrome-owns-its-hairline) for why that ratio is load-bearing.

## States

- **open** — Fade + a 2px directional slide toward the trigger, 150ms ease-out in / 100ms ease-in out (`POPUP_MOTION` from `src/components/overlay/motion.ts` — the same recipe the Select / Combobox / DropdownMenu popups use, growth origin at the trigger anchor, **no zoom**). Driven by Base UI `data-[starting-style]` / `data-[ending-style]`. Surface = `--color-bg-primary`, edge = 1px inset ring in `--color-border-secondary_alt` (the locked floating-surface recipe).
- **collision** — The positioner flips `side` and shifts `align` to stay inside the viewport; `data-side` / `data-align` on the popup report where it actually landed, so the slide direction follows.
- **body — scroll** — The surface is capped at `min(--available-height, 24rem)` (`var(--available-height)` under `size="panel"`). Overflowing content scrolls inside the body with a scroll-fade mask, while header and footer stay pinned. The mask sits on the **body**, never on the popup, so the ring and the enter/exit translate are never faded.
- **close icon — hover / focus-visible** — the shared `<CloseButton>` treatment: icon `--color-fg-quaternary` → `--color-fg-quaternary_hover` over a `--color-bg-secondary` wash, and the locked outset 2px `--color-focus-ring` outline at 2px offset. No pressed restyle.
- **non-modal background** — stays visible, scrollable and interactive. Under `modal` it goes inert and `aria-hidden` behind a transparent fixed layer — still with no scrim.

## Tokens used

- `--color-bg-primary` — surface
- `--color-border-secondary_alt` — 1px **inset ring** surface edge (black/10% light, gray-800 dark)
- `--color-border-secondary` — header / footer divider hairline (`dividers`)
- `--color-text-primary` — title and body text
- `--color-text-tertiary` — description
- `--color-fg-quaternary` — close icon rest
- `--color-fg-quaternary_hover` — close icon hover
- `--color-bg-secondary` — close icon hover background
- `--color-focus-ring` — close-button focus-visible outline
- `rounded-lg` (8px) — surface corner radius
- `--shadow-lg` — surface elevation
- `--text-md`, `--text-md--line-height` — title
- `--text-sm`, `--text-sm--line-height` — description / body
- `--font-weight-semibold` — title
- `--font-weight-normal` — description / body
- `--font-sans` — inherited family

## Accessibility

Provided for free by Base UI Popover:

- `role="dialog"` on the popup, `aria-labelledby` auto-wired to `title` and `aria-describedby` to `description` (omitting the description simply omits the attribute).
- The trigger gets `aria-haspopup` / `aria-expanded` and the popup's id, so a screen reader announces the relationship.
- Focus moves into the popup on open and is **restored to the trigger** on close.
- `Esc` closes and outside press closes (when `dismissible`).
- Collision-aware positioning, so the surface never opens off-screen.
- Under `modal`, focus is trapped and the background goes inert + `aria-hidden`.

What we add:

- `aria-label="Close"` on the auto close icon button (it is icon-only), plus the visible `focus-visible` ring.
- Always give the popover an accessible name: a `title`, or `aria-label` for a chromeless one.
- **Non-modal is the default on purpose.** Tab leaves the popup and continues through the page, which is what a filter panel or an overflow list wants; nothing is trapped behind a surface the size of a business card.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** — the API is flat (`title` / `description` / `footer` / `children` props); there is no `Popover.Root` / `Popover.Title` / `Popover.Close` namespace. Closing is `onOpenChange(false)`, the close icon, Esc / outside-press, or the `close()` handed to a `footer` render-fn.
- ~~**No `anchor` prop**~~ — **shipped**, once a consumer existed: `<RichTextEditor>`'s link popover hangs under a toolbar button the surface does not own, and its slash menu and bubble strip hang off a text RANGE, which is not an element at all. The "leaks a DOM ref into a flat API" objection was answered by the type — the prop takes an element, a ref, a getter **or** a virtual `{ getBoundingClientRect }`, so the flat API never has to be handed a node.
- **No `arrow`** — the house floating surfaces (Select, Combobox, DropdownMenu) have never drawn one; adding it here would make `Popover` the only pointed surface in the library.
- **No `collisionPadding` / `sticky` / `flip` props** — Base UI's defaults are correct, and these would be four props to express one behaviour nobody has asked to change.
- **No hover-open mode** — a hover-triggered surface with a delay is a [`Tooltip`](./tooltip.md); a popover opens on press.
- **No scrim, ever** — not even under `modal`. A page-blanking overlay is what `Dialog` is for.
- **`seamless`: no** — a popover is a floating surface, never a control placed inside another control's slot, so it has nothing of its own that would fight a host (`docs/seamless-policy.md`).
- **No polymorphic `as` prop** — `trigger` composes onto your element via Base UI `render` internally.
- **`className` is layout/spacing only** — cannot recolor the surface, title, or close icon.

## Do / Don't

- ✅ Always give the popover an accessible name (`title`, or `aria-label`).
- ✅ Anchor it with `side` / `align` and let collision handling do the rest — the value is a preference, not a promise.
- ✅ Put actions in `footer`, using the `(close) => …` render-fn so buttons dismiss in any mode.
- ✅ Leave it non-modal for panels whose contents should be tab-reachable alongside the page.
- ✅ Pair `modal` with `showClose` — Base UI arms the focus trap only when a close control renders inside the popup.
- ❌ Don't use a `Popover` for a task that must be finished or abandoned — that is a [`Dialog`](./dialog.md).
- ❌ Don't use one for a short hover hint — that is a [`Tooltip`](./tooltip.md).
- ❌ Don't hand-roll `rounded-lg border shadow-lg` for a floating surface — a `border` grows the box where the house `ring-1 ring-inset` does not.
- ❌ Don't restyle the surface via `className` (layout/spacing only).
