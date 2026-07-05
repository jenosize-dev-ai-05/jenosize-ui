# Dialog

> A modal, focus-trapping dialog with fixed-style header/body/footer slots, built on Base UI Dialog — plus an `AlertDialog` compound (`role="alertdialog"`, non-dismissible) for blocking confirmations.

- **Status:** ready
- **Primitive:** Base UI `Dialog` (`Dialog.Root`, `Dialog.Trigger`, `Dialog.Portal`, `Dialog.Backdrop`, `Dialog.Popup`, `Dialog.Title`, `Dialog.Description`, `Dialog.Close`) — _best-in-slot: gives focus trap, focus restore, scroll lock, `aria-modal` labelling, and Esc/outside dismissal for free._ `AlertDialog` rides Base UI `AlertDialog` (same parts, `role="alertdialog"`, no outside-press dismissal).
- **Import:** `import { Dialog, AlertDialog } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

`Dialog.Content` composes the Base UI Portal + Backdrop + Popup into one styled surface and auto-renders the top-right close icon button. The header/body/footer are our fixed layout slots.

```
Dialog.Root                       Base UI Dialog.Root — open state, modal focus trap, dismiss behavior
 ├─ Dialog.Trigger                Base UI Dialog.Trigger — behavior-only; wrap a jenosizeui Button via render
 └─ Dialog.Content (size)         Portal + Backdrop (scrim) + Popup (styled surface)
     ├─ [close icon]              Base UI Dialog.Close — auto top-right icon button (toggle via showClose)
     ├─ Dialog.Header
     │   ├─ Dialog.Title          Base UI Dialog.Title  → wires aria-labelledby
     │   └─ Dialog.Description    Base UI Dialog.Description → wires aria-describedby
     ├─ Dialog.Body               scrollable content region
     └─ Dialog.Footer             right-aligned action row
          └─ Dialog.Close         Base UI Dialog.Close — behavior-only; wrap a jenosizeui Button (e.g. Cancel)
```

`AlertDialog` mirrors the same anatomy 1:1 (`AlertDialog.Root/Trigger/Content/Header/Title/Description/Body/Footer/Close`) on Base UI's AlertDialog primitive. The layout slots (`Header`/`Title`/`Description`/`Body`/`Footer`) are literally shared with `Dialog`; only `Root`/`Trigger`/`Content`/`Close` differ.

## Usage

```tsx
import { Dialog, Button } from "jenosizeui";

export function EditProfileDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="secondary">Edit profile</Button>} />

      <Dialog.Content size="md">
        <Dialog.Header>
          <Dialog.Title>Edit profile</Dialog.Title>
          <Dialog.Description>Make changes to your profile here. Click save when you're done.</Dialog.Description>
        </Dialog.Header>

        <Dialog.Body>
          <p>Form fields go here.</p>
        </Dialog.Body>

        <Dialog.Footer>
          <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
          <Button>Save changes</Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
```

Destructive confirmations use `AlertDialog` — same slots, `role="alertdialog"`, no backdrop dismissal, no close icon by default:

```tsx
import { AlertDialog, Button } from "jenosizeui";

export function DeleteProjectConfirm() {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger render={<Button variant="secondary">Delete project</Button>} />

      <AlertDialog.Content size="sm">
        <AlertDialog.Header>
          <AlertDialog.Title>Delete project</AlertDialog.Title>
          <AlertDialog.Description>This permanently removes the project and all of its data. This action cannot be undone.</AlertDialog.Description>
        </AlertDialog.Header>

        <AlertDialog.Footer>
          <AlertDialog.Close render={<Button variant="secondary">Cancel</Button>} />
          <AlertDialog.Close render={<Button variant="destructive">Delete</Button>} />
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
```

## Props

### `Dialog.Root`

| Prop           | Type                                    | Default | Description                                                                                            |
| -------------- | --------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `open`         | `boolean`                               | —       | Controlled open state.                                                                                 |
| `defaultOpen`  | `boolean`                               | `false` | Uncontrolled initial open state.                                                                       |
| `onOpenChange` | `(open: boolean, event: Event) => void` | —       | Called when the dialog requests to open/close.                                                         |
| `dismissible`  | `boolean`                               | `true`  | Allow closing via backdrop click and `Esc`. The close icon and `Dialog.Close` still work when `false`. |
| `children`     | `ReactNode`                             | —       | Trigger + Content.                                                                                     |

### `Dialog.Trigger`

| Prop        | Type           | Default | Description                                                                                                     |
| ----------- | -------------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| `render`    | `ReactElement` | —       | Compose trigger behavior onto your own element (e.g. a jenosizeui `Button`). Behavior-only; no styling applied. |
| `className` | `string`       | —       | Layout/spacing overrides only (merged via `cn()`).                                                              |
| `children`  | `ReactNode`    | —       | Used when `render` is omitted.                                                                                  |

### `Dialog.Content`

| Prop        | Type                   | Default | Description                                                                                           |
| ----------- | ---------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `size`      | `"sm" \| "md" \| "lg"` | `"md"`  | Max width of the popup surface. See [Variants](#variants).                                            |
| `showClose` | `boolean`              | `true`  | Render the top-right close icon button.                                                               |
| `className` | `string`               | —       | Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim. |
| `children`  | `ReactNode`            | —       | Header / Body / Footer slots.                                                                         |

### `Dialog.Header`

| Prop        | Type        | Default | Description                                        |
| ----------- | ----------- | ------- | -------------------------------------------------- |
| `className` | `string`    | —       | Layout/spacing overrides only (merged via `cn()`). |
| `children`  | `ReactNode` | —       | Title + Description.                               |

### `Dialog.Title`

| Prop        | Type        | Default | Description                                        |
| ----------- | ----------- | ------- | -------------------------------------------------- |
| `className` | `string`    | —       | Layout/spacing overrides only (merged via `cn()`). |
| `children`  | `ReactNode` | —       | The dialog title text.                             |

### `Dialog.Description`

| Prop        | Type        | Default | Description                                        |
| ----------- | ----------- | ------- | -------------------------------------------------- |
| `className` | `string`    | —       | Layout/spacing overrides only (merged via `cn()`). |
| `children`  | `ReactNode` | —       | Supporting description text.                       |

### `Dialog.Body`

| Prop        | Type        | Default | Description                                        |
| ----------- | ----------- | ------- | -------------------------------------------------- |
| `className` | `string`    | —       | Layout/spacing overrides only (merged via `cn()`). |
| `children`  | `ReactNode` | —       | Main scrollable content.                           |

### `Dialog.Footer`

| Prop        | Type        | Default | Description                                        |
| ----------- | ----------- | ------- | -------------------------------------------------- |
| `className` | `string`    | —       | Layout/spacing overrides only (merged via `cn()`). |
| `children`  | `ReactNode` | —       | Action buttons (right-aligned).                    |

### `Dialog.Close`

| Prop        | Type           | Default | Description                                                                                                   |
| ----------- | -------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| `render`    | `ReactElement` | —       | Compose close behavior onto your own element (e.g. a jenosizeui `Button`). Behavior-only; no styling applied. |
| `className` | `string`       | —       | Layout/spacing overrides only (merged via `cn()`).                                                            |
| `children`  | `ReactNode`    | —       | Used when `render` is omitted.                                                                                |

### `AlertDialog.*`

Same props as the matching `Dialog.*` parts, with two deliberate differences on the primitive's behavior:

| Part                  | Difference vs `Dialog`                                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AlertDialog.Root`    | No `dismissible` prop — backdrop/outside clicks **never** close it (Base UI AlertDialog contract). `Esc` still works, per WAI-ARIA. Always modal.   |
| `AlertDialog.Content` | `showClose` defaults to **`false`** (a blocking confirm should be answered via the footer, not escaped). Same `size` / `className` / `children`.    |
| Layout slots          | `Header` / `Title` / `Description` / `Body` / `Footer` are the exact same components as `Dialog`'s.                                                 |

The popup renders `role="alertdialog"`. Use it for destructive or irreversible confirmations (delete, discard-changes).

## Variants

**`size`** — the only variant axis. Drives only the popup's `max-width`; padding (`p-6`), radius (`--radius-2xl`), and elevation (`--shadow-xl`) are fixed across all sizes.

| Value              | Max width           | Use                                 |
| ------------------ | ------------------- | ----------------------------------- |
| `sm`               | `max-w-sm` (384px)  | Tight confirmations / single field. |
| **`md`** (default) | `max-w-lg` (512px)  | Standard forms and confirmations.   |
| `lg`               | `max-w-2xl` (672px) | Denser content, multi-field forms.  |

The popup is always centered and width-capped; on small viewports it shrinks with side gutters (never edge-to-edge).

## States

- **open** — On enter: the backdrop fades in (`BACKDROP_MOTION`, 200ms ease-out) and the popup fades + rises 8px + zooms from 95% (`DIALOG_POPUP_MOTION` from `src/components/overlay/motion.ts` — the overlay-motion source of truth), driven by Base UI `data-[starting-style]` / `data-[ending-style]`. Exit reverses. Surface = `--color-bg`, scrim = `--color-bg-overlay`, edge = 1px inset ring in `--color-border-alt` (the locked floating-surface recipe shared with the Select/Combobox popups).
- **close icon — hover** — Icon color goes `--color-fg-quaternary` → `--color-fg-subtle`; background becomes `--color-bg-subtle`. Motion is pinned `duration-100 ease-linear` (UUI CloseButton).
- **close icon — focus-visible** — the locked outset CSS outline: 2px `--color-ring` outline at 2px offset (`outline-ring focus-visible:outline-2 focus-visible:outline-offset-2`, Button parity — no box-shadow ring, no painted offset). Keyboard-only.
- **close icon — no pressed/active restyle** — matches UUI free tier (no `active:` classes anywhere).
- **body — scroll** — When content overflows, `Dialog.Body` scrolls internally (with a scroll-fade mask) while header/footer stay pinned; page scroll is locked by the primitive.

## Tokens used

- `--color-bg` — popup surface
- `--color-bg-overlay` — backdrop scrim (gray-950 @ 50%, constant in both themes)
- `--color-border-alt` — 1px **inset ring** popup edge (black/10% light, gray-800 dark)
- `--color-fg` — title text
- `--color-fg-muted` — description and default body text
- `--color-fg-quaternary` — close icon rest
- `--color-fg-subtle` — close icon hover text
- `--color-bg-subtle` — close icon hover background
- `--color-ring` — close-button focus-visible outline
- `--radius-2xl` — popup corner radius
- `--shadow-xl` — popup elevation
- `--text-lg`, `--text-lg--line-height`, `--text-lg--letter-spacing` — title (H3)
- `--text-sm`, `--text-sm--line-height` — description / body
- `--font-weight-semibold` — title
- `--font-weight-normal` — description / body
- `--font-sans` — inherited family

## Accessibility

Provided for free by Base UI Dialog:

- `role="dialog"` + `aria-modal="true"` on the popup.
- Focus trap while open; focus restored to the trigger on close.
- `Esc` closes (when `dismissible`); outside/backdrop click closes (when `dismissible`).
- Page scroll lock and inert background.
- `aria-labelledby` auto-wired to `Dialog.Title`; `aria-describedby` auto-wired to `Dialog.Description` (omitting the Description simply omits `aria-describedby`).
- Initial focus moves into the popup; returns to opener on unmount.
- `AlertDialog` renders `role="alertdialog"` and never closes on outside press (Esc still closes, per WAI-ARIA).

What we add:

- Visible `focus-visible` ring (`--color-ring`) on the close icon button.
- `aria-label="Close"` on the auto close icon button (it is icon-only).
- A `Dialog.Title` should always be present so the dialog has an accessible name; `Dialog.Description` is encouraged for context.

## Fixed by design (what we deliberately do NOT expose)

- **No drawer / side-sheet / bottom-sheet variant** — modal centered dialog only.
- **No full-screen variant.**
- **`size` limited to `sm | md | lg`** — no arbitrary `maxWidth`/width prop.
- **Always modal** — `modal` is forced `true`; no non-modal/popover-style dialog.
- **Backdrop is always rendered, fixed, and non-restyleable** — no custom scrim color, opacity, or blur prop.
- **No `initialFocus` / `finalFocus` props** — rely on the primitive's defaults.
- **No polymorphic `as` prop** — composition is only via Base UI `render` on `Dialog.Trigger` / `Dialog.Close` (behavior wrappers), never to restyle styled internals.
- **No featured-icon / illustration header slot** — put media in `Dialog.Body`.
- **`className` is layout/spacing only** — cannot recolor surface, title, scrim, or close icon.
- **No nested/stacked-dialog styling guarantees** beyond Base UI defaults.

## Do / Don't

- ✅ Always provide a `Dialog.Title`; add a `Dialog.Description` for context.
- ✅ Put actions in `Dialog.Footer`, using `<Dialog.Close render={<Button variant="secondary">Cancel</Button>} />` for the dismiss action.
- ✅ Keep body content focused; let long content scroll inside `Dialog.Body`.
- ✅ Use `AlertDialog` (not `dismissible={false}` on a plain Dialog) for destructive/irreversible confirmations — it carries the correct `role="alertdialog"` semantics.
- ❌ Don't use Dialog for transient, non-blocking messages — use Toast.
- ❌ Don't restyle the surface or scrim via `className` (layout/spacing only).
- ❌ Don't fake a drawer by stretching `size` or overriding width.
- ❌ Don't nest competing focus traps or autofocus elements that fight the primitive.
