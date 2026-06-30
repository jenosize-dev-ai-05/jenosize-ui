# Dialog

> A modal, focus-trapping dialog with fixed-style header/body/footer slots, built on Base UI Dialog.

- **Status:** draft
- **Primitive:** Base UI `Dialog` (`Dialog.Root`, `Dialog.Trigger`, `Dialog.Portal`, `Dialog.Backdrop`, `Dialog.Popup`, `Dialog.Title`, `Dialog.Description`, `Dialog.Close`) — _best-in-slot: gives focus trap, focus restore, scroll lock, `aria-modal` labelling, and Esc/outside dismissal for free._
- **Import:** `import { Dialog } from "jenosizeui"`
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

## Usage

```tsx
import { Dialog, Button } from "jenosizeui";

export function DeleteProjectDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="secondary">Delete project</Button>} />

      <Dialog.Content size="md">
        <Dialog.Header>
          <Dialog.Title>Delete project</Dialog.Title>
          <Dialog.Description>This permanently removes the project and all of its data. This action cannot be undone.</Dialog.Description>
        </Dialog.Header>

        <Dialog.Body>
          <p>Type the project name to confirm you want to proceed.</p>
        </Dialog.Body>

        <Dialog.Footer>
          <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
          <Button variant="destructive">Delete</Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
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

## Variants

**`size`** — the only variant axis. Drives only the popup's `max-width`; padding (`p-6`), radius (`--radius-2xl`), and elevation (`--shadow-xl`) are fixed across all sizes.

| Value              | Max width           | Use                                 |
| ------------------ | ------------------- | ----------------------------------- |
| `sm`               | `max-w-sm` (384px)  | Tight confirmations / single field. |
| **`md`** (default) | `max-w-lg` (512px)  | Standard forms and confirmations.   |
| `lg`               | `max-w-2xl` (672px) | Denser content, multi-field forms.  |

The popup is always centered and width-capped; on small viewports it shrinks with side gutters (never edge-to-edge).

## States

- **open** — On enter: backdrop fades in and popup fades + scales/translates up via Base UI `data-[starting-style]` / `data-[ending-style]` (and `data-open` / `data-closed`). Exit reverses. Surface = `--color-bg`, scrim = `--color-gray-950` at reduced opacity.
- **close icon — hover** — Icon color goes `--color-fg-subtle` → `--color-fg`; background becomes `--color-bg-muted`.
- **close icon — focus-visible** — 2px focus ring in `--color-ring` with offset; keyboard-only (no ring on mouse press).
- **close icon — active** — Background stays `--color-bg-muted`; no extra elevation.
- **body — scroll** — When content overflows, `Dialog.Body` scrolls internally while header/footer stay pinned; page scroll is locked by the primitive.

## Tokens used

- `--color-bg` — popup surface
- `--color-gray-950` — backdrop scrim (applied at reduced opacity)
- `--color-border` — 1px popup hairline (separation in dark mode)
- `--color-fg` — title text; close icon on hover
- `--color-fg-muted` — description and default body text
- `--color-fg-subtle` — close icon default
- `--color-bg-muted` — close icon hover/active background
- `--color-ring` — close-button focus-visible ring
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
- `aria-labelledby` auto-wired to `Dialog.Title`; `aria-describedby` auto-wired to `Dialog.Description`.
- Initial focus moves into the popup; returns to opener on unmount.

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
- ✅ Set `dismissible={false}` for destructive flows that must force an explicit choice.
- ❌ Don't use Dialog for transient, non-blocking messages — use Toast.
- ❌ Don't restyle the surface or scrim via `className` (layout/spacing only).
- ❌ Don't fake a drawer by stretching `size` or overriding width.
- ❌ Don't nest competing focus traps or autofocus elements that fight the primitive.
