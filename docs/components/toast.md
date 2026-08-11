# Toast

> Imperative, auto-dismissing notifications — five types, a card with leading/trailing slots, a timestamp, one open body slot and an action row, and a single viewport you anchor once (six positions, stacked or a plain list).

- **Status:** ready
- **Primitive:** Base UI Toast (`Toast.Provider`, `Toast.Portal`, `Toast.Viewport`, `Toast.Root`, `Toast.Title`, `Toast.Description`, `Toast.Action`, `Toast.Close`) + `Toast.createToastManager()` — _the Provider owns the queue, auto-dismiss timeout, limit, pause-on-hover/focus, swipe-to-dismiss, focus management, and a single persistent `aria-live` region; we only supply styling and a Sonner-like `toast()` facade._
- **Import:** `import { ToastProvider, toast } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react` (required)

## Anatomy

`ToastProvider` mounts once near the app root. It wraps Base UI's `Toast.Provider` with a module-level manager (from `createToastManager()`), portals a single fixed `Toast.Viewport` into the configured `position` (default `top-right`), and maps the manager's live `toasts` array into styled `Toast.Root` cards. There is **no public compound API** — you never render a `Toast.Root` yourself; you call the imperative `toast()` facade and a card appears.

```
ToastProvider                         (Base UI Toast.Provider — owns queue, duration, limit)
 └─ Toast.Portal
     └─ Toast.Viewport                (fixed region at `position`; aria-live host)
         └─ <ToastList>               (internal: maps useToastManager().toasts)
             └─ Toast.Root            (one styled card; data-type drives color)
                 ├─ <leading>         (the `leading` slot, OR the type glyph in a soft-tinted circle)
                 ├─ <content>
                 │   ├─ <title row>
                 │   │   ├─ Toast.Title      (always)
                 │   │   ├─ <meta>           (optional — muted, beside the title)
                 │   │   └─ <trailing>       (optional — the slot, pushed to the right edge)
                 │   ├─ Toast.Description    (optional)
                 │   ├─ <addOn>              (optional — the open body slot)
                 │   └─ <action row>         (optional — one entry per `actions[]` member)
                 ├─ Toast.Close       (X button — always present)
                 └─ <countdown>       (the auto-dismiss bar, on the card's bottom edge)
```

Three notes on that tree.

`leading` **replaces** the type glyph rather than sitting beside it: `type` still owns the tint and
the live-region priority, so the slot only overrides what the card draws.

The action row is **ours**, not `Toast.Action` — Base UI's `actionProps` is a single `button`-props
object, so it cannot express a row at all and could never carry an `href`. Nothing is lost; that part
is a plain button with no focus wiring of its own.

The countdown sits **outside** `Toast.Content`, as a sibling. `Content` is `overflow-hidden` with
`p-4`, so a bar inside it would be inset by the padding and would scroll with the text.

## Usage

```tsx
// app/layout.tsx — mount once
import { ToastProvider } from "jenosize-ui";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ToastProvider />
      </body>
    </html>
  );
}
```

```tsx
// anywhere — fire imperatively (no hook required)
import { toast } from "jenosize-ui";

// default = info
toast("Saved as draft");

// type shortcut + description
toast.success("Changes saved", {
  description: "Your profile was updated.",
});

// an action row — array order is render order, secondary first
toast.error("Upload failed", {
  description: "The file exceeds the 25 MB limit.",
  actions: [{ label: "Dismiss" }, { label: "Retry", variant: "primary", onClick: () => retryUpload() }],
});

// a mention: an Avatar in `leading`, a timestamp in `meta`, a count in `trailing`
toast.neutral("Katherine Moss mentioned you", {
  description: "“can you take a look at the Q3 deck?”",
  leading: <Avatar size="sm" src={katherine.photo} name="Katherine Moss" />,
  meta: "2 mins ago",
  trailing: (
    <Badge seamless size="sm">
      3
    </Badge>
  ),
  actions: [{ label: "Dismiss" }, { label: "Reply", variant: "primary", onClick: openThread }],
});

// a release note with a thumbnail — `addOn` is the one open body slot.
// `aspect-video` is required, not decoration: see the prop's note.
toast.neutral("We've just released an update", {
  description: "Check out the all new dashboard view.",
  addOn: <img src="/releases/1.4.1.png" alt="The new dashboard" className="aspect-video" />,
  actions: [{ label: "Dismiss" }, { label: "Changelog", href: "/changelog" }],
});

// a long operation: persistent, then resolved in place. `addOn: undefined` CLEARS
// the slot — presence is what the merge keys on, so an absent key would leave the
// old node on screen.
const upload = toast.info("Uploading website-FINAL06.fig", {
  description: "Please wait while we upload your file.",
  duration: Infinity,
  actions: [{ label: "Cancel", onClick: abort }],
});
onDone(() => toast.update(upload, { type: "success", title: "Upload complete", duration: 5000 }));

// persistent until dismissed, then update it later
const id = toast.warning("Sync paused", { duration: Infinity });
toast.update(id, { type: "success", title: "Sync resumed" });
toast.dismiss(id); // or toast.dismiss() to clear all
```

## Props

### `<ToastProvider>`

Mount exactly once. Configures the Base UI `Toast.Provider` and renders the styled viewport.

| Prop        | Type            | Default       | Description                                                                                                                                                                                                    |
| ----------- | --------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `duration`  | `number`        | `5000`        | Default auto-dismiss time in ms for every toast (Base UI `timeout`). Per-toast `duration` overrides this.                                                                                                      |
| `limit`     | `number`        | `3`           | Max toasts rendered at once. Stacked, the surplus collapses behind the stack; unstacked it is simply not shown until a slot frees up. `limit={1}` is one-at-a-time.                                            |
| `position`  | `ToastPosition` | `"top-right"` | Which edge the single viewport occupies — app-wide, never per toast. Drives the anchor, the stack's growth direction, the enter/exit slide, and the swipe axis.                                                |
| `stacked`   | `boolean`       | `true`        | Collapse the visible toasts into an overlapping stack (newest in front, fans out on hover/focus). `false` renders a plain vertical list — every card readable at once.                                         |
| `countdown` | `boolean`       | `true`        | Draw the auto-dismiss bar on each card's bottom edge, running for that card's own `duration`. Derived — there is no per-toast `countdown`, and a persistent card shows none. `false` switches it off app-wide. |
| `labels`    | `ToastLabels`   | —             | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                            |
| `className` | `string`        | —             | **Layout/offset only** (e.g. nudge the viewport inset past a fixed header), merged onto `Toast.Viewport` via `cn()`. Not for restyling cards; prefer `position`.                                               |
| `children`  | `ReactNode`     | —             | Optional; rendered before the viewport. Usually omitted — mount `<ToastProvider />` as a sibling of your app.                                                                                                  |

### `toast(...)` — imperative facade

A module-level object built on `createToastManager()`. Every call enqueues a toast and returns its `id: string`.

| Prop            | Type                                                                                 | Default | Description                                                            |
| --------------- | ------------------------------------------------------------------------------------ | ------- | ---------------------------------------------------------------------- |
| `toast`         | `(title: string, options?: ToastOptions) => string`                                  | —       | Enqueue an **info** toast (default type).                              |
| `toast.neutral` | `(title: string, options?: ToastOptions) => string`                                  | —       | Neutral toast — no valence (a release note, a mention, an FYI).        |
| `toast.info`    | `(title: string, options?: ToastOptions) => string`                                  | —       | Info toast (blue-tinted).                                              |
| `toast.success` | `(title: string, options?: ToastOptions) => string`                                  | —       | Success toast.                                                         |
| `toast.warning` | `(title: string, options?: ToastOptions) => string`                                  | —       | Warning toast.                                                         |
| `toast.error`   | `(title: string, options?: ToastOptions) => string`                                  | —       | Error toast (announced assertively).                                   |
| `toast.update`  | `(id: string, options: ToastOptions & { title?: string; type?: ToastType }) => void` | —       | Update an existing toast in place (e.g. resolve a pending one).        |
| `toast.dismiss` | `(id?: string) => void`                                                              | —       | Dismiss one toast by `id`, or all toasts when called with no argument. |

### `ToastOptions`

The options argument for every enqueue method. `title` is the first positional argument, not part of this object.

| Prop          | Type                           | Default                           | Description                                                                                                                                                                                      |
| ------------- | ------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `description` | `string`                       | —                                 | Optional secondary line under the title (`Toast.Description`).                                                                                                                                   |
| `duration`    | `number`                       | `ToastProvider.duration` (`5000`) | Per-toast auto-dismiss ms. Use `Infinity` for a persistent toast (dismiss via the X, swipe, or `toast.dismiss`). It is also what the countdown bar runs for.                                     |
| `actions`     | `readonly ToastActionConfig[]` | —                                 | The action row. Render order is array order — secondary first. Pressing any member dismisses the toast.                                                                                          |
| `leading`     | `ReactNode`                    | —                                 | Replaces the type glyph — an `<Avatar>`, a product mark, a custom icon. Node-typed: the caller owns its size and its a11y semantics, and it is never `aria-hidden`.                              |
| `trailing`    | `ReactNode`                    | —                                 | A node at the far end of the title row, before the ✕ — a `<Badge>`, an `<Indicator>`. Same ownership rules as `leading`.                                                                         |
| `meta`        | `string`                       | —                                 | A muted status line **beside the title** — a relative timestamp ("2 mins ago"), a channel name. `trailing` owns the right edge of that row.                                                      |
| `addOn`       | `ReactNode`                    | —                                 | The one open body slot, stacked after the description — a thumbnail, a `<Progress>` bar, a chart. **You owe it an intrinsic size and a label**; see below.                                       |
| `id`          | `string`                       | auto                              | Supply your own id for `update`/`dismiss` or to dedupe.                                                                                                                                          |
| `onClose`     | `() => void`                   | —                                 | Fires when the toast is dismissed (timeout, swipe, action, or close).                                                                                                                            |
| `position`    | `ToastPosition`                | `ToastProvider.position`          | Place THIS toast elsewhere, the way `duration` overrides the provider default. The override gets its own viewport region, mounted on first use. Enqueue-only — absent from `ToastUpdateOptions`. |

### `ToastActionConfig`

One entry in the `actions` row. `onClick` makes it a `<button>`; `href` makes it a real `<a>` (so ⌘-click, middle-click and the status bar work); passing both navigates _and_ runs the callback, which is the analytics case.

A config with **neither** is a dismiss-only row — the label is all it needs, because every action closes the card. That is what UUI's "Later" / "Dismiss" secondary is. Same shape as `CalloutAction` on purpose.

| Prop      | Type                        | Default                                 | Description                                                                                                                                    |
| --------- | --------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`   | `string`                    | —                                       | Visible label and accessible name.                                                                                                             |
| `onClick` | `() => void`                | —                                       | Runs when pressed; the toast dismisses afterwards.                                                                                             |
| `href`    | `string`                    | —                                       | Renders the action as an anchor pointing here.                                                                                                 |
| `leading` | `ReactNode`                 | —                                       | A node before the label, usually an icon. The caller owns its size and its a11y semantics.                                                     |
| `variant` | `"primary" \| "secondary"`  | `"secondary"`                           | `secondary` draws link-style brand text; `primary` draws a real `<Button size="sm">`. See _Variants_.                                          |
| `target`  | `HTMLAttributeAnchorTarget` | —                                       | Anchor target — only meaningful with `href`.                                                                                                   |
| `rel`     | `readonly LinkRel[]`        | `["noreferrer"]` when `target="_blank"` | Anchor `rel` as named tokens (`"noopener" \| "noreferrer" \| "nofollow" \| "external"`), space-joined internally. Only meaningful with `href`. |

### `addOn` — what you take on

`addOn` is the card's only open channel, and it exists because the alternative did not scale. It
started as an `image` prop and a `progress` prop; those were the first two of an unbounded series (a
video, a chart, a code block, a diff), each arriving with its own name, its own table row and its own
doc. One node slot stops that.

It does **not** reopen structural freedom: it stacks in one fixed place — in the text column, under
the description, above the action row — and the card still owns everything around it.

Two responsibilities move to you, because the component no longer authors the element:

1. **Give media an intrinsic size** — `aspect-video`, or explicit `width`/`height`. Base UI measures
   the card **once** to publish `--toast-height`, and an `<img>` with no reserved box contributes
   **zero** height to that measurement. Measured on the real card: it locked to **116px** around
   **296px** of content, clipping the image's lower half _and_ the entire action row, silently, with
   no scrollbar to hint at it.
2. **Label it.** An `<img>` needs its own `alt`; a `<Progress>` needs its own `aria-label`.

A long-running operation also wants `duration: Infinity` — nothing infers that from a node.

### `ToastType`

```ts
type ToastType = "neutral" | "info" | "success" | "warning" | "error";
```

### `ToastPosition`

```ts
type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
```

## Variants

Two axes, neither of them a size — toasts are a single fixed size.

- **`type`** — `neutral` · **`info`** · `success` · `warning` · `error` — selected by the `toast.*`
  method (plain `toast()` → `info`). Drives the leading glyph, the icon-circle tint and the glyph
  colour, plus the live-region priority; the card surface, edge and text stay neutral for legibility.
  - `neutral`: a bell glyph in `--color-text-tertiary` on a `--color-bg-secondary` circle **with a
    `--color-border-secondary` hairline**. The one member with no hue to carry — a release note, a mention, an
    FYI. `--color-text-tertiary` is what `lib/color.ts`'s `FG.neutral` resolves to, so the shared tone
    agrees with the library-wide colour axis. The circle stays a circle: a square in that row would
    read as a different kind of thing. It is the **only** tint with a ring, and that is the point:
    measured on the real card, the wash alone is **1.05:1** against `bg` in light and **1.06:1** in
    dark — no visible container at all, so the glyph floated where its four siblings sit in a circle.
    The ring reads at 1.18:1 / 1.28:1 and is not a new value to justify: it is the same hairline every
    outlined `Card` draws. (`Callout` reached the same conclusion for its own neutral tone, and
    `color.ts`'s `SUBTLE.neutral` also ships a ring.) The glyph itself measures 7.36:1 / 6.89:1
    against the wash, past the 3:1 WCAG 1.4.11 asks of non-text.
  - **`info`** (default): glyph `--color-utility-blue-600` on `--color-utility-blue-50`. The one row
    drawn from a `utility-` ramp rather than a `bg-*-primary` role, because the library has no
    `--color-bg-info-soft` and deliberately does not mint one; `color.ts`'s `SUBTLE.info` spells the
    same pair. This used to be the brand ramp, which collapsed onto `error` for any product whose
    brand sits near red (measured ΔE 1.0 at `#db3833`, on both the icon circle and the countdown bar).
  - `success`: glyph `--color-text-success-primary` on `--color-bg-success-primary`.
  - `warning`: glyph `--color-text-warning-primary` on `--color-bg-warning-primary`.
  - `error`: glyph `--color-utility-red-700` on `--color-bg-error-primary`.
- **`ToastActionConfig.variant`** — **`secondary`** · `primary`, per action row entry. This is the one
  place a value picks a different ELEMENT, because a toast is a dense card:
  - **`secondary`** (default): link-style **text** — `--color-text-brand-secondary`, semibold, no box. This is the
    recipe a single toast action already shipped with, which is why moving from `action` to `actions`
    changes no pixels for the common case. Note it stays brand where Untitled UI's secondary is gray:
    house style outranks resemblance (AGENTS §8).
  - `primary`: a real `<Button size="sm" variant="primary">`. For a card asking for a decision
    ("Install now"), not one offering an escape hatch ("Undo").

> Placement is **app-wide, not per toast**: one `position` on the provider (six values), so a user always knows where to look. See _Placement_ below.

## Placement

`position` is the single positional knob and it lives on `ToastProvider`. Everything positional derives from it:

| Family     | Anchor                        | Stack grows | Enters / leaves       | Swipe to dismiss         |
| ---------- | ----------------------------- | ----------- | --------------------- | ------------------------ |
| `top-*`    | top edge, inset 4 (6 at `sm`) | downward    | —                     | —                        |
| `bottom-*` | bottom edge                   | upward      | —                     | —                        |
| `*-left`   | left edge                     | —           | from/to the left      | left                     |
| `*-right`  | right edge                    | —           | from/to the right     | right                    |
| `*-center` | horizontally centered         | —           | through the near edge | up (top) / down (bottom) |

A single toast may override it with `ToastOptions.position`. Each position in play gets its own **region** — its own Base UI provider, queue, stack geometry, hover/expand state, viewport and live region — because Base UI accumulates `--toast-index` / `--toast-offset-y` and holds `hovering`/`focused` per store, so cards in different corners must not share one. Regions are created on first use, so an app that never overrides has exactly one. The provider's own region is the landmark named `Notifications`; an override's is `Notifications (bottom left)` etc., so the landmarks stay distinguishable (axe `landmark-unique`).

Position is fixed at enqueue: `toast.update` cannot move a live card (it would have to unmount and re-enter it, losing its timer and its place in the stack). Dismiss and re-fire instead.

`stacked` is orthogonal: `true` (default) overlaps the cards with the newest in front and fans them out on hover/focus; `false` lays them out as a plain list (`flex-col` for `top-*`, `flex-col-reverse` for `bottom-*`, so the newest is always nearest the anchored edge).

## States

- **resting (card):** surface `--color-bg-primary`, 1px inset ring `--color-border-secondary_alt` (the locked floating-surface edge — a ring, not a border, so the `p-4` content box keeps its exact interior sizing), `--shadow-lg`, radius `rounded-xl` (12px); title `--color-text-primary` (text-sm / `--font-weight-semibold`), description `--color-text-tertiary` (text-sm / `--font-weight-normal`). Unbroken long tokens (URLs/filenames) wrap via `overflow-wrap: break-word`.
- **compact vs tall card:** a **title-only** card is shorter than the 36px icon circle, so the whole row (icon · title · close X) is **vertically centered**. Any taller card top-aligns instead, keeping the glyph and the X on the first line. "Title-only" means no `description`, `meta`, `trailing`, `addOn` **or** `actions` — every body element counts, because when the test looked at only two of them a card carrying just a `meta` line was centred against content taller than the icon.
- **entering (`data-starting-style`):** slide in off the anchored edge (per `position`) + fade in.
- **stacked / collapsed (`data-expanded` absent):** toasts scale down and tuck behind the front card, peeking out below it (`top-*`) or above it (`bottom-*`); anything past `limit` is hidden entirely. Not applicable when `stacked={false}`.
- **expanded (`data-expanded`, hover or focus on the viewport):** the stack fans out to full cards; auto-dismiss timers **pause** while hovered or keyboard-focused (Base UI).
- **swiping (`data-swipe-direction`):** drag off the anchored edge to dismiss (right/left/up/down per `position`); follows the pointer and fades with distance.
- **leaving (`data-ending-style`):** slide out off the anchored edge + fade, then collapse the row height.
- **focus-visible (card, F6 / arrow nav):** the house outset focus — a 2px CSS **outline** `--color-focus-ring` with 2px offset (an outline, never a box-shadow ring: it isn't clipped by the content's `overflow-hidden` and paints no offset band over page content).
- **action row:** wraps (`flex-wrap`) with a 12px gap, so a two-action row collapses to two lines rather than overflowing a narrow card.
- **action (`secondary`) — resting/hover:** the Button link-variant recipe — `--color-text-brand-secondary` at `--font-weight-semibold`, hover one step darker to `--color-text-brand-secondary_hover`; color transitions pinned to 100ms linear. **focus-visible:** the same 2px outline `--color-focus-ring`.
- **action (`primary`):** a real `<Button size="sm" variant="primary">` — it brings its own resting/hover/active/disabled/focus states and its own 36px bar height.
- **`leading` slot:** the caller's node, capped with a **direct-child** `[&>svg]:size-5` so a bare `<svg>` auto-sizes while a nested `<Avatar>`'s own glyphs are left alone. Never `aria-hidden`.
- **`meta`:** `--text-xs` `--color-text-tertiary`, `tabular-nums`, baseline-aligned with the title so a 12px timestamp sits on the title's baseline rather than centring against it. It **truncates** and is capped at a third of the row: the title is the message, so it wins the width argument. (It used to be `shrink-0`, and the "everything overflows" story is what showed the cost — a long timestamp took the whole row, squeezed the title into a ~90px column of one-word lines, and ran under the dismiss ✕.)
- **`trailing` slot:** same direct-child cap at `[&>svg]:size-4`, pushed right with `ml-auto` rather than `justify-between` — with `justify-between` a card that had no trailing node handed the right edge back to `meta`, which is the layout this replaced.
- **`addOn`:** the card contributes only the block's place and the gap above it; everything inside is the caller's. The one concession is `[&>img]:w-full` (plus the library's corner and `object-cover`), so an image narrower than the column does not read as accidentally indented. **Don't put a progress bar here** — the card already draws one on its bottom edge for the dismiss countdown, and a second bar in the body reads as a bug rather than as two different measurements. The slot accepts one; the docs and demos deliberately do not teach it.
- **countdown:** a 4px track on the card's bottom edge, clipped by a card-sized `rounded-xl overflow-hidden` overlay rather than rounding itself — a border radius clamps to half the box height, so `rounded-b-xl` on a 4px bar renders a 2px corner while the card's edge has already swept well inward, and both ends stuck out past the curve. It carries a **type-coloured** solid fill (`--color-bg-secondary-solid` · `--color-utility-blue-500` for `info` · `--color-bg-success-solid` · `--color-bg-warning-solid` · `--color-bg-error-solid`) that `scaleX`es from 1 to 0 over `duration`, `linear`. Solid roles because a status hue carrying no text has no contrast pair to satisfy — the same argument `Indicator`'s dot fill makes. It was always brand until the reference block showed a red error card draining a purple bar. It **pauses** whenever the card is `data-expanded` — the same hover/focus state that pauses Base UI's dismiss timer, because a bar that drains while the card waits reads as broken rather than paused. Keyed on Base UI's `updateKey`, so `toast.update` (which resets the timer) restarts the animation with it.
- **close — hover:** X icon goes `--color-text-quaternary` → `--color-text-primary` over a `--color-bg-ghost-hover` fill — Dialog's SHAPE (a ghost square that fills) at `size-7`, but a translucent wash rather than Dialog's own `--color-bg-secondary`, so the ✕ steps off whatever the card's fill is in either theme. **focus-visible:** 2px outline `--color-focus-ring`; color transitions pinned to 100ms linear.

## Tokens used

- Surfaces: `--color-bg-primary`, `--color-bg-secondary` (the `neutral` icon circle), `--color-bg-ghost-hover` (close hover — translucent, so the ✕ steps off the card's fill in either theme), `--color-utility-blue-50` (the `info` icon circle), `--color-bg-success-primary`, `--color-bg-warning-primary`, `--color-bg-error-primary`
- Foreground: `--color-text-primary`, `--color-text-tertiary` (description, `meta`, the `neutral` glyph), `--color-text-quaternary`, `--color-utility-blue-600` (the `info` glyph), `--color-text-brand-secondary`, `--color-text-brand-secondary_hover` (action hover), `--color-text-success-primary`, `--color-text-warning-primary`, `--color-utility-red-700` (the `error` glyph — the -700 step that clears AA on the soft error wash, NOT `--color-text-error-primary`)
- Card edge: `--color-border-secondary_alt` (1px inset ring); `--color-border-secondary` (the `neutral` icon circle's hairline)
- Via `<Progress>`: `--color-bg-tertiary` (track), `--color-bg-brand-solid` (fill)
- Focus outline: `--color-focus-ring` (2px CSS outline, 2px offset — no ring-offset band)
- Radii: `rounded-xl` (12px) (card, and the countdown track's bottom corners), `rounded-full` (icon circle), `rounded-sm` (4px) (a `secondary` action), `rounded-lg` (8px) (close hit area)
- Shadow: `--shadow-lg`
- Typography: `--text-sm` (+ `--text-sm--line-height`), `--font-weight-semibold` (title + action), `--font-weight-normal` (description)

## Accessibility

- **From Base UI (free):** the Provider renders one persistent visually-hidden `aria-live` region and announces each toast; the Viewport manages focus order and is reachable from anywhere via the **F6** hotkey; auto-dismiss timers **pause on hover and on keyboard focus**; `Toast.Close` is a real `<button>`, and toasts are dismissible by **swipe** and by **Esc** when the viewport is focused; arrow/tab navigation moves between stacked toasts.
- **What we add:** type → live-region priority mapping — `error` and `warning` enqueue with `priority: "high"` (`role="alert"`, assertive) so failures interrupt; `neutral`/`info`/`success` use `priority: "low"` (`role="status"`, polite). The component's own type glyph is `aria-hidden` (decorative — colour is never the sole signal because the title carries the message). The `Toast.Close` button gets `aria-label="Dismiss"`. Each `action.label` is that action's accessible name.
- **A `leading` node is announced, never hidden.** The slot does not wrap the caller's node in `aria-hidden` — that is a one-way door the caller could not undo, and it is how count chips and avatar names get silently dropped from an accessible name. So an `<Avatar>` keeps its `alt` and an `<Indicator>` hides itself. See `docs/slot-policy.md`.
- **`image.alt` is required**, so a thumbnail can never ship unlabelled.
- **The countdown is `aria-hidden`.** A dismiss timer is not information a reader can act on, and announcing a draining bar would interrupt the message it belongs to.
- **Testing note:** a HIGH-priority card (`warning`/`error`) is kept `aria-hidden` by Base UI until it is focused — its announcement rides the separate `role="alert"` region. A `getByRole("button", { name })` therefore finds nothing inside one; query `{ hidden: true }` (this is why the suite's `closeButton()` helper selects by attribute).

## Fixed by design (what we deliberately do NOT expose)

- **No public compound API** — no exported `Toast.Root`/`Toast.Title` etc. You only get `ToastProvider` + the `toast()` facade.
- **No per-toast `stacked` / `limit`** — those describe a whole region, not one card (two cards can't disagree about whether they overlap, and a queue cap isn't a per-toast idea). `position` IS overridable per toast; there is still no separate stacking-direction knob — the direction follows `position`.
- **No `size` or per-toast colour/style props** — the card's own appearance is fully determined by `type`, and `className` cannot restyle a card.
- **Type enum is fixed to 5** — no `loading` type, and **no `toast.promise`** helper. A pending→resolved flow is `duration: Infinity` plus `toast.update`, which keeps one card in one place in the stack instead of swapping it.
- **`title` / `description` / `meta` are plain STRINGS** — the message itself is never JSX. `addOn` is the one node channel for a BODY, and it stacks in one fixed place rather than handing over the layout.
- **No per-toast `countdown`** — the bar is a function of a `duration` that already exists, so asking for it would be a boolean that says "show me a thing you could have computed". It is a provider-level switch, like `stacked`.
- **The `actions` row is data, not structure** — an array of `{ label, onClick?, href?, leading?, variant? }`, never `children` and never a render prop. It is unbounded (like `Callout.actions`), but two is the shape it is for: a card that needs a third is asking for a decision that belongs in a dialog.
- **No `trailing` slot** — the dismiss ✕ owns that corner of the card. (Toast is not part of the `FieldShell` family, so the leading⇒trailing parity rule does not reach it.)
- **No `image` or `progress` prop** — both existed and were deleted. They were the first two of an unbounded series (a video, a chart, a diff), each with its own name and table row; `addOn` is the one channel that replaces all of them. The cost is explicit in the `addOn` section above: the intrinsic size and the label become yours.
- **Close button is always present** — no `dismissible` toggle; persistence is controlled only via `duration`.
- **No polymorphic `as`/`render`** on the public surface.

> **History.** Five of the bullets that used to live here refused exactly what the list above now
> offers — no action array, no neutral type, no rich content, no custom icon, no layout slots. They
> were reversed deliberately, to close the gap against Untitled UI's notification set. The line that
> did NOT move is the one doing the real work: every capability lands on a **bounded prop**, never on
> `children`, a render prop, or a public compound part.

## Do / Don't

- ✅ Mount exactly one `<ToastProvider />` at the app root and fire toasts from anywhere via `toast.*`.
- ✅ Put the gist in `title` and supporting detail in `description`; keep both short.
- ✅ Pick the `type` method that matches the outcome (`toast.error` for failures so it's announced assertively).
- ✅ Use `duration: Infinity` + `toast.update` for long-running operations — and clear a slot with `addOn: undefined` when it no longer applies.
- ✅ Give anything you put in `addOn` an intrinsic size and a label. The card measures itself once; a bare `<img>` clips.
- ❌ Don't put a progress bar in `addOn` — the countdown bar already owns "a draining bar on this card", and two of them read as a bug.
- ✅ Give at most ONE action `variant: "primary"` — it is the thing you want pressed.
- ✅ Reach for `neutral` when the toast has no verdict (a mention, a release note); `info` carries a hue and reads as "look at this".
- ❌ Don't render `Toast.Root` or import Base UI toast parts directly — use the facade.
- ❌ Don't fake other placements/colors with `className`; placement and per-type color are fixed.
- ❌ Don't put a third action, a form, or arbitrary JSX in a toast — escalate to a dialog instead.
- ❌ Don't rely on color alone to convey meaning; the title must state what happened.
