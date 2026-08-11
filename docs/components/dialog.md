# Dialog

> A modal, focus-trapping dialog with a flat, prop-driven API on Base UI Dialog — plus a flat `AlertDialog` (`role="alertdialog"`, non-dismissible) for blocking confirmations.

- **Status:** ready
- **Primitive:** Base UI `Dialog` (`Dialog.Root`, `Dialog.Trigger`, `Dialog.Portal`, `Dialog.Backdrop`, `Dialog.Popup`, `Dialog.Title`, `Dialog.Description`, `Dialog.Close`) — _best-in-slot: gives focus trap, focus restore, scroll lock, `aria-modal` labelling, and Esc/outside dismissal for free._ `AlertDialog` rides Base UI `AlertDialog` (same parts, `role="alertdialog"`, no outside-press dismissal). Those primitive parts are an INTERNAL detail — the public API is flat.
- **Import:** `import { Dialog, AlertDialog } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Dialog` is a single flat component — no exported compound parts. It composes the Base UI Portal + Backdrop + Popup into one styled surface and drives the slots from props: `title`/`description` (the header), `children` (the scrollable body, with an automatic scroll-fade), and `footer` (the right-aligned action row). The top-right close icon renders automatically (`showClose`).

```
<Dialog>
  trigger        →  optional opener (Base UI Trigger wraps your element; focus-return for free)
  [close icon]   →  auto top-right icon button (toggle via showClose)
  title          →  Base UI Title       → wires aria-labelledby
  description    →  Base UI Description  → wires aria-describedby
  children       →  scrollable body region (auto scroll-fade)
  footer         →  right-aligned action row — a node, or (close) => node
```

Two ways to drive open state:

- **`trigger`** (uncontrolled) — for a simple "click a button to open" case. Base UI restores focus to the trigger on close automatically.
- **`open` + `onOpenChange`** (controlled) — for async flows (close after an `await`), opening from anywhere, or programmatic control.

`AlertDialog` mirrors the same flat API 1:1, on Base UI's AlertDialog primitive — only its defaults and dismiss contract differ (see below).

## Usage

```tsx
import { Dialog, Button } from "jenosize-ui";

// Uncontrolled — a trigger opens it, footer's close() dismisses it.
export function EditProfileDialog() {
  return (
    <Dialog
      trigger={<Button variant="secondary">Edit profile</Button>}
      size="md"
      title="Edit profile"
      description="Make changes to your profile here. Click save when you're done."
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={close}>Save changes</Button>
        </>
      )}
    >
      <p>Form fields go here.</p>
    </Dialog>
  );
}
```

```tsx
// Controlled — own the open state for async work or opening from anywhere.
export function PublishDialog() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Publish</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Publish changes?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={publish}>Publish</Button>
          </>
        }
      >
        <p>This makes your edits live for everyone.</p>
      </Dialog>
    </>
  );
}
```

Destructive confirmations use `AlertDialog` — same flat props, `role="alertdialog"`, no backdrop dismissal, no close icon by default:

```tsx
import { AlertDialog, Button } from "jenosize-ui";

export function DeleteProjectConfirm() {
  return (
    <AlertDialog
      trigger={<Button color="error">Delete project</Button>}
      size="sm"
      title="Delete project"
      description="This permanently removes the project and all of its data. This action cannot be undone."
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button color="error" onClick={close}>
            Delete
          </Button>
        </>
      )}
    />
  );
}
```

## Props

### `Dialog`

| Prop           | Type                                              | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trigger`      | `ReactElement`                                    | —         | Opens the dialog from your own element (e.g. a `Button`) and wires focus-return automatically. Omit and control `open` for async flows.                                                                                                                                                                                                                                                                         |
| `open`         | `boolean`                                         | —         | Controlled open state.                                                                                                                                                                                                                                                                                                                                                                                          |
| `defaultOpen`  | `boolean`                                         | `false`   | Uncontrolled initial open state.                                                                                                                                                                                                                                                                                                                                                                                |
| `onOpenChange` | `(open: boolean) => void`                         | —         | Fires whenever the dialog requests to open or close.                                                                                                                                                                                                                                                                                                                                                            |
| `size`         | `"sm" \| "md" \| "lg"`                            | `"md"`    | Max width of the popup surface. See [Variants](#variants).                                                                                                                                                                                                                                                                                                                                                      |
| `backdrop`     | `"scrim" \| "blur"`                               | `"scrim"` | The scrim behind it. `scrim` is the flat `bg-overlay` wash — the page stays dimmed but legible. `blur` is the ALTERNATIVE, not an addition: a lighter 20% wash (`bg-overlay-soft`) ＋ a 6px backdrop blur — frosted, so layout stays legible and content does not. The 20% buys back the panel's tonal boundary (with no wash, light contrast falls 3.74:1 → 1.00:1). See `src/components/overlay/backdrop.ts`. |
| `showClose`    | `boolean`                                         | `true`    | Render the top-right close icon button.                                                                                                                                                                                                                                                                                                                                                                         |
| `dividers`     | `"line" \| "dot" \| "dashed" \| "none"`           | `"line"`  | Full-bleed rule between the header and body, and the body and footer, in the library-wide texture vocabulary ([rule-policy](../rule-policy.md)). All three textures draw the same token. A sectioned look — useful when the body scrolls. Pass `"none"` to remove them.                                                                                                                                         |
| `keepMounted`  | `boolean`                                         | `false`   | Keep the portal mounted (hidden) while closed, preserving body state (form values, scroll) instead of unmounting on close.                                                                                                                                                                                                                                                                                      |
| `dismissible`  | `boolean`                                         | `true`    | Allow closing by dismissal **gesture**: backdrop / outside click, `Esc`, Android's back gesture, and focus-out. Vetoed by close REASON with an allowlist of explicit closes (`src/components/overlay/close-reasons.ts`, shared with `Drawer`), so a gesture Base UI adds later fails closed. The close icon, the footer's `close()`, the trigger, and driving `open` yourself still work.                       |
| `title`        | `ReactNode`                                       | —         | Title text (wired to `aria-labelledby`). Provide this or `aria-label`.                                                                                                                                                                                                                                                                                                                                          |
| `description`  | `ReactNode`                                       | —         | Supporting description (wired to `aria-describedby`).                                                                                                                                                                                                                                                                                                                                                           |
| `leading`      | `ReactNode`                                       | —         | Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics.                                                                                                                                                                                                                                                                                                                     |
| `trailing`     | `ReactNode`                                       | —         | Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show.                                                                                                                                                                                                                                                                                                                 |
| `footer`       | `ReactNode \| ((close: () => void) => ReactNode)` | —         | Right-aligned action row. A render-fn receives a `close()` helper that dismisses in both controlled and uncontrolled modes.                                                                                                                                                                                                                                                                                     |
| `aria-label`   | `string`                                          | —         | Accessible name when no `title` is rendered.                                                                                                                                                                                                                                                                                                                                                                    |
| `className`    | `string`                                          | —         | Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim.                                                                                                                                                                                                                                                                                                           |
| `children`     | `ReactNode`                                       | —         | Main content — rendered in the scrollable body (auto scroll-fade).                                                                                                                                                                                                                                                                                                                                              |

### `AlertDialog`

Identical to `Dialog` minus `dismissible` (the primitive never dismisses on backdrop; `Esc` still closes), and `showClose` defaults to `false`.

| Prop           | Type                                              | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trigger`      | `ReactElement`                                    | —         | Opens the dialog and wires focus-return automatically.                                                                                                                                                                                                                                                                                                                                                          |
| `open`         | `boolean`                                         | —         | Controlled open state.                                                                                                                                                                                                                                                                                                                                                                                          |
| `defaultOpen`  | `boolean`                                         | `false`   | Uncontrolled initial open state.                                                                                                                                                                                                                                                                                                                                                                                |
| `onOpenChange` | `(open: boolean) => void`                         | —         | Fires whenever the dialog requests to open or close.                                                                                                                                                                                                                                                                                                                                                            |
| `size`         | `"sm" \| "md" \| "lg"`                            | `"md"`    | Max width of the popup surface.                                                                                                                                                                                                                                                                                                                                                                                 |
| `backdrop`     | `"scrim" \| "blur"`                               | `"scrim"` | The scrim behind it. `scrim` is the flat `bg-overlay` wash — the page stays dimmed but legible. `blur` is the ALTERNATIVE, not an addition: a lighter 20% wash (`bg-overlay-soft`) ＋ a 6px backdrop blur — frosted, so layout stays legible and content does not. The 20% buys back the panel's tonal boundary (with no wash, light contrast falls 3.74:1 → 1.00:1). See `src/components/overlay/backdrop.ts`. |
| `showClose`    | `boolean`                                         | `false`   | Render the top-right close icon button (off by default — a blocking confirm should be answered).                                                                                                                                                                                                                                                                                                                |
| `dividers`     | `"line" \| "dot" \| "dashed" \| "none"`           | `"line"`  | Full-bleed rule between the header and body, and the body and footer, in the library-wide texture vocabulary ([rule-policy](../rule-policy.md)). All three textures draw the same token.                                                                                                                                                                                                                        |
| `keepMounted`  | `boolean`                                         | `false`   | Keep the portal mounted (hidden) while closed, preserving body state instead of unmounting.                                                                                                                                                                                                                                                                                                                     |
| `title`        | `ReactNode`                                       | —         | Title text (wired to `aria-labelledby`). Provide this or `aria-label`.                                                                                                                                                                                                                                                                                                                                          |
| `description`  | `ReactNode`                                       | —         | Supporting description (wired to `aria-describedby`).                                                                                                                                                                                                                                                                                                                                                           |
| `leading`      | `ReactNode`                                       | —         | Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics.                                                                                                                                                                                                                                                                                                                     |
| `trailing`     | `ReactNode`                                       | —         | Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show.                                                                                                                                                                                                                                                                                                                 |
| `footer`       | `ReactNode \| ((close: () => void) => ReactNode)` | —         | Right-aligned action row. A render-fn receives a `close()` helper.                                                                                                                                                                                                                                                                                                                                              |
| `aria-label`   | `string`                                          | —         | Accessible name when no `title` is rendered.                                                                                                                                                                                                                                                                                                                                                                    |
| `className`    | `string`                                          | —         | Layout/spacing overrides for the popup only (merged via `cn()`).                                                                                                                                                                                                                                                                                                                                                |
| `children`     | `ReactNode`                                       | —         | Main content — rendered in the scrollable body.                                                                                                                                                                                                                                                                                                                                                                 |

The popup renders `role="alertdialog"`. Use it for destructive or irreversible confirmations (delete, discard-changes).

## Variants

**`size`** — the only variant axis. Drives only the popup's `max-width`; padding (`p-6`), radius (`rounded-2xl` (16px)), and elevation (`--shadow-xl`) are fixed across all sizes.

| Value              | Max width           | Use                                 |
| ------------------ | ------------------- | ----------------------------------- |
| `sm`               | `max-w-sm` (384px)  | Tight confirmations / single field. |
| **`md`** (default) | `max-w-lg` (512px)  | Standard forms and confirmations.   |
| `lg`               | `max-w-2xl` (672px) | Denser content, multi-field forms.  |

The popup is always centered and width-capped; on small viewports it shrinks with side gutters (never edge-to-edge).

### Vertical rhythm — the chrome owns its hairline

The gutters are **deliberately asymmetric**: 24px above/below the **body** (the popup's `gap-6`), but only 16px from the header's last line down to its hairline and from the footer's hairline up to its buttons (`pb-4` / `pt-4`). Proximity is the only cue for what a rule belongs to — at equal gutters on both sides each hairline reads as a fence between three co-equal rows, so the surface scans as body/body/body instead of header/body/footer. The 1.5:1 ratio makes each rule read as the header's bottom edge and the footer's top edge. Don't normalize these to a single value. (Untitled UI's own divided surface, the slideout, has the same shape: container `gap-6`, footer self-padded `p-4`.) With `dividers="none"` there are no rules to own, so every gutter lands on a uniform 24 matching the outer `p-6`.

## States

- **open** — On enter: the backdrop fades in (`BACKDROP_MOTION`, 200ms ease-out — and it now fades on the way OUT too: the `data-[closed]:hidden` that used to sit beside it made the scrim `display: none` from frame 1 of every dismissal, cancelling the transition, because Base UI stamps `data-closed` on the same frame as `data-ending-style`. The resting-closed state a `keepMounted` scrim needs is spelled as `opacity-0` + `pointer-events-none` instead) and the popup fades + rises 8px + zooms from 95% (`DIALOG_POPUP_MOTION` from `src/components/overlay/motion.ts` — the overlay-motion source of truth), driven by Base UI `data-[starting-style]` / `data-[ending-style]`. Exit reverses. Surface = `--color-bg-primary`, scrim = `--color-bg-overlay`, edge = 1px inset ring in `--color-border-secondary_alt` (the locked floating-surface recipe shared with the Select/Combobox popups).
- **close icon — hover** — Icon color goes `--color-fg-quaternary` → `--color-text-quaternary`; background becomes `--color-bg-secondary`. Motion is pinned `duration-100 ease-linear` (UUI CloseButton).
- **close icon — focus-visible** — the locked outset CSS outline: 2px `--color-focus-ring` outline at 2px offset (`outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2`, Button parity — no box-shadow ring, no painted offset). Keyboard-only.
- **close icon — no pressed/active restyle** — matches UUI free tier (no `active:` classes anywhere).
- **body — scroll** — When content overflows, the body scrolls internally (with a scroll-fade mask) while header/footer stay pinned; page scroll is locked by the primitive.

## Tokens used

- `--color-bg-primary` — popup surface
- `--color-bg-overlay` — backdrop scrim (gray-950 @ 50%, constant in both themes)
- `--color-border-secondary_alt` — 1px **inset ring** popup edge (black/10% light, gray-800 dark)
- `--color-border-secondary` — header / footer divider hairline (`dividers`)
- `--color-text-primary` — title text
- `--color-text-tertiary` — description and default body text
- `--color-fg-quaternary` — close icon rest
- `--color-text-quaternary` — close icon hover text
- `--color-bg-secondary` — close icon hover background
- `--color-focus-ring` — close-button focus-visible outline
- `rounded-2xl` (16px) — popup corner radius
- `--shadow-xl` — popup elevation
- `--text-lg`, `--text-lg--line-height`, `--text-lg--letter-spacing` — title (H3)
- `--text-sm`, `--text-sm--line-height` — description / body
- `--font-weight-semibold` — title
- `--font-weight-normal` — description / body
- `--font-sans` — inherited family

## Accessibility

Provided for free by Base UI Dialog:

- `role="dialog"` + `aria-modal="true"` on the popup.
- Focus trap while open; focus restored to the opener on close.
- `Esc` closes (when `dismissible`); outside/backdrop click closes (when `dismissible`).
- Page scroll lock and inert background.
- `aria-labelledby` auto-wired to `title`; `aria-describedby` auto-wired to `description` (omitting the description simply omits `aria-describedby`).
- Initial focus moves into the popup; returns to opener on unmount.
- `AlertDialog` renders `role="alertdialog"` and never closes on outside press (Esc still closes, per WAI-ARIA).

What we add:

- Visible `focus-visible` ring (`--color-focus-ring`) on the close icon button.
- `aria-label="Close"` on the auto close icon button (it is icon-only).
- Always give the dialog an accessible name: a `title`, or `aria-label` for a chromeless dialog. A `description` is encouraged for context.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** — the API is flat (`title` / `description` / `footer` / `children` props); there is no `Dialog.Root` / `Dialog.Title` / `Dialog.Close` namespace. Closing is `onOpenChange(false)`, the close icon, Esc/backdrop, or the `close()` handed to a `footer` render-fn.
- **No drawer / side-sheet / bottom-sheet variant** — modal centered dialog only. Edge-anchored panels are [`Drawer`](./drawer.md), a separate component on Base UI's `Drawer` primitive (it adds swipe-to-dismiss and touch scroll locking, which a stretched Dialog cannot give you).
- **No full-screen variant.**
- **`size` limited to `sm | md | lg`** — no arbitrary `maxWidth`/width prop.
- **Always modal** — `modal` is forced `true`; no non-modal/popover-style dialog.
- **Backdrop is always rendered, fixed, and non-restyleable** — no custom scrim color, opacity, or blur prop.
- **No `initialFocus` / `finalFocus` props** — rely on the primitive's defaults.
- **No polymorphic `as` prop** — `trigger` composes onto your element via Base UI `render` internally; it never restyles styled internals.
- **No featured-icon / illustration header slot** — put media in the body.
- **`className` is layout/spacing only** — cannot recolor surface, title, scrim, or close icon.
- **No nested/stacked-dialog styling guarantees** beyond Base UI defaults.

## Do / Don't

- ✅ Always give the dialog an accessible name (`title`, or `aria-label`); add a `description` for context.
- ✅ Put actions in `footer`, using the `(close) => …` render-fn so buttons can dismiss in any mode.
- ✅ Keep body content focused; let long content scroll inside the body.
- ✅ Use `AlertDialog` (not `dismissible={false}` on a plain Dialog) for destructive/irreversible confirmations — it carries the correct `role="alertdialog"` semantics.
- ✅ Reach for `trigger` for simple sync dialogs; control `open` for async / open-from-anywhere.
- ❌ Don't use Dialog for transient, non-blocking messages — use Toast.
- ❌ Don't restyle the surface or scrim via `className` (layout/spacing only).
- ❌ Don't fake a drawer by stretching `size` or overriding width — use [`Drawer`](./drawer.md).
- ❌ Don't nest competing focus traps or autofocus elements that fight the primitive.
