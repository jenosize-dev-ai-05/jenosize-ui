# Toast

> Imperative, auto-dismissing notifications with fixed Untitled-UI styling, four feedback types, and a single top-right viewport.

- **Status:** ready
- **Primitive:** Base UI Toast (`Toast.Provider`, `Toast.Portal`, `Toast.Viewport`, `Toast.Root`, `Toast.Title`, `Toast.Description`, `Toast.Action`, `Toast.Close`) + `Toast.createToastManager()` — _the Provider owns the queue, auto-dismiss timeout, limit, pause-on-hover/focus, swipe-to-dismiss, focus management, and a single persistent `aria-live` region; we only supply styling and a Sonner-like `toast()` facade._
- **Import:** `import { ToastProvider, toast } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (required)

## Anatomy

`ToastProvider` mounts once near the app root. It wraps Base UI's `Toast.Provider` with a module-level manager (from `createToastManager()`), portals a single fixed `Toast.Viewport` into `top-right`, and maps the manager's live `toasts` array into styled `Toast.Root` cards. There is **no public compound API** — you never render a `Toast.Root` yourself; you call the imperative `toast()` facade and a card appears.

```
ToastProvider                         (Base UI Toast.Provider — owns queue, duration, limit)
 └─ Toast.Portal
     └─ Toast.Viewport                (fixed top-right region; aria-live host)
         └─ <ToastList>               (internal: maps useToastManager().toasts)
             └─ Toast.Root            (one styled card; data-type drives color)
                 ├─ <icon>            (type icon in a soft-tinted circle — decorative)
                 ├─ <content>
                 │   ├─ Toast.Title         (always)
                 │   └─ Toast.Description    (optional)
                 ├─ Toast.Action      (optional — single action button)
                 └─ Toast.Close       (X button — always present)
```

## Usage

```tsx
// app/layout.tsx — mount once
import { ToastProvider } from "jenosizeui";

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
import { toast } from "jenosizeui";

// default = info
toast("Saved as draft");

// type shortcut + description
toast.success("Changes saved", {
  description: "Your profile was updated.",
});

// error with a single action button
toast.error("Upload failed", {
  description: "The file exceeds the 25 MB limit.",
  action: { label: "Retry", onClick: () => retryUpload() },
});

// persistent until dismissed, then update it later
const id = toast.warning("Sync paused", { duration: Infinity });
toast.update(id, { type: "success", title: "Sync resumed" });
toast.dismiss(id); // or toast.dismiss() to clear all
```

## Props

### `<ToastProvider>`

Mount exactly once. Configures the Base UI `Toast.Provider` and renders the styled viewport.

| Prop        | Type        | Default | Description                                                                                                               |
| ----------- | ----------- | ------- | ------------------------------------------------------------------------------------------------------------------------- |
| `duration`  | `number`    | `5000`  | Default auto-dismiss time in ms for every toast (Base UI `timeout`). Per-toast `duration` overrides this.                 |
| `limit`     | `number`    | `3`     | Max toasts visible at once; older toasts collapse behind the stack and expand on hover/focus.                             |
| `className` | `string`    | —       | **Layout/offset only** (e.g. nudge the viewport inset), merged onto `Toast.Viewport` via `cn()`. Not for restyling cards. |
| `children`  | `ReactNode` | —       | Optional; rendered before the viewport. Usually omitted — mount `<ToastProvider />` as a sibling of your app.             |

### `toast(...)` — imperative facade

A module-level object built on `createToastManager()`. Every call enqueues a toast and returns its `id: string`.

| Prop            | Type                                                                                 | Default | Description                                                            |
| --------------- | ------------------------------------------------------------------------------------ | ------- | ---------------------------------------------------------------------- |
| `toast`         | `(title: string, options?: ToastOptions) => string`                                  | —       | Enqueue an **info** toast (default type).                              |
| `toast.info`    | `(title: string, options?: ToastOptions) => string`                                  | —       | Info toast (brand-tinted).                                             |
| `toast.success` | `(title: string, options?: ToastOptions) => string`                                  | —       | Success toast.                                                         |
| `toast.warning` | `(title: string, options?: ToastOptions) => string`                                  | —       | Warning toast.                                                         |
| `toast.error`   | `(title: string, options?: ToastOptions) => string`                                  | —       | Error toast (announced assertively).                                   |
| `toast.update`  | `(id: string, options: ToastOptions & { title?: string; type?: ToastType }) => void` | —       | Update an existing toast in place (e.g. resolve a pending one).        |
| `toast.dismiss` | `(id?: string) => void`                                                              | —       | Dismiss one toast by `id`, or all toasts when called with no argument. |

### `ToastOptions`

The options argument for every enqueue method. `title` is the first positional argument, not part of this object.

| Prop          | Type                                     | Default                           | Description                                                                                                      |
| ------------- | ---------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `description` | `string`                                 | —                                 | Optional secondary line under the title (`Toast.Description`).                                                   |
| `duration`    | `number`                                 | `ToastProvider.duration` (`5000`) | Per-toast auto-dismiss ms. Use `Infinity` for a persistent toast (dismiss via the X, swipe, or `toast.dismiss`). |
| `action`      | `{ label: string; onClick: () => void }` | —                                 | Single action button (`Toast.Action`); clicking runs `onClick` then dismisses the toast.                         |
| `id`          | `string`                                 | auto                              | Supply your own id for `update`/`dismiss` or to dedupe.                                                          |
| `onClose`     | `() => void`                             | —                                 | Fires when the toast is dismissed (timeout, swipe, action, or close).                                            |

### `ToastType`

```ts
type ToastType = "info" | "success" | "warning" | "error";
```

## Variants

The toast has **one** public variant axis. Toasts are a single fixed size — no `size` axis.

- **`type`** — **`info`** · `success` · `warning` · `error` — selected by the `toast.*` method (plain `toast()` → `info`). Drives the leading icon, the icon-circle tint, and the icon color only; the card surface, border, and text stay neutral for legibility.
  - **`info`** (default): icon `--color-fg-brand` on `--color-bg-brand-soft` circle.
  - `success`: icon `--color-fg-success` on `--color-bg-success-soft`.
  - `warning`: icon `--color-fg-warning` on `--color-bg-warning-soft`.
  - `error`: icon `--color-fg-error` on `--color-bg-error-soft`.

> Placement is a fixed design decision: a single **top-right** viewport. There is no `position` variant (see _Fixed by design_).

## States

- **resting (card):** surface `--color-bg`, 1px inset ring `--color-border-alt` (the locked floating-surface edge — a ring, not a border, so the `p-4` content box keeps its exact interior sizing), `--shadow-lg`, radius `--radius-xl`; title `--color-fg` (text-sm / `--font-weight-semibold`), description `--color-fg-muted` (text-sm / `--font-weight-normal`). Unbroken long tokens (URLs/filenames) wrap via `overflow-wrap: break-word`.
- **entering (`data-starting-style`):** slide in from the right + fade in.
- **stacked / collapsed (`data-expanded` absent):** beyond `limit`, toasts scale down and tuck behind the front card.
- **expanded (`data-expanded`, hover or focus on the viewport):** the stack fans out to full cards; auto-dismiss timers **pause** while hovered or keyboard-focused (Base UI).
- **swiping (`data-swipe-direction="right"`):** drag right to dismiss; follows the pointer and fades with distance.
- **leaving (`data-ending-style`):** slide out to the right + fade, then collapse the row height.
- **focus-visible (card, F6 / arrow nav):** the house outset focus — a 2px CSS **outline** `--color-ring` with 2px offset (an outline, never a box-shadow ring: it isn't clipped by the content's `overflow-hidden` and paints no offset band over page content).
- **action — resting/hover:** the Button link-variant recipe — `--color-fg-brand` at `--font-weight-semibold`, hover one step darker to `--color-fg-brand-hover`; color transitions pinned to 100ms linear. **focus-visible:** the same 2px outline `--color-ring`.
- **close — hover:** X icon goes `--color-fg-subtle` → `--color-fg` over a `--color-bg-muted` fill (the shared close-X recipe with Dialog); **focus-visible:** 2px outline `--color-ring`; color transitions pinned to 100ms linear.

## Tokens used

- Surfaces: `--color-bg`, `--color-bg-muted` (close hover), `--color-bg-brand-soft`, `--color-bg-success-soft`, `--color-bg-warning-soft`, `--color-bg-error-soft`
- Foreground: `--color-fg`, `--color-fg-muted`, `--color-fg-subtle`, `--color-fg-brand`, `--color-fg-brand-hover` (action hover), `--color-fg-success`, `--color-fg-warning`, `--color-fg-error`
- Card edge: `--color-border-alt` (1px inset ring)
- Focus outline: `--color-ring` (2px CSS outline, 2px offset — no ring-offset band)
- Radii: `--radius-xl` (card), `--radius-full` (icon circle), `--radius-xs` (action), `--radius-md` (close hit area)
- Shadow: `--shadow-lg`
- Typography: `--text-sm` (+ `--text-sm--line-height`), `--font-weight-semibold` (title + action), `--font-weight-normal` (description)

## Accessibility

- **From Base UI (free):** the Provider renders one persistent visually-hidden `aria-live` region and announces each toast; the Viewport manages focus order and is reachable from anywhere via the **F6** hotkey; auto-dismiss timers **pause on hover and on keyboard focus**; `Toast.Close` is a real `<button>`, and toasts are dismissible by **swipe** and by **Esc** when the viewport is focused; arrow/tab navigation moves between stacked toasts.
- **What we add:** type → live-region priority mapping — `error` and `warning` enqueue with `priority: "high"` (`role="alert"`, assertive) so failures interrupt; `info`/`success` use `priority: "low"` (`role="status"`, polite). The leading type icon is `aria-hidden` (decorative — color is never the sole signal because the title carries the message). The `Toast.Close` button gets `aria-label="Dismiss"`. An `action.label` is the action button's accessible name.

## Fixed by design (what we deliberately do NOT expose)

- **No public compound API** — no exported `Toast.Root`/`Toast.Title` etc. You only get `ToastProvider` + the `toast()` facade.
- **No `position` / placement prop** — a single fixed **top-right** viewport. No bottom/left/center, no stacking-direction knob.
- **No `size` or per-toast color/style props** — appearance is fully determined by `type`. No custom background, no custom icon, `className` cannot restyle a card.
- **Type enum is fixed to 4** (`info` | `success` | `warning` | `error`) — no `loading`/neutral type and **no `toast.promise`** helper. For pending→resolved flows, enqueue with `duration: Infinity` and call `toast.update`.
- **No custom rich content** — `title`/`description` are plain strings; no JSX children, no custom layout slots.
- **At most one action button** — `action` is a single `{ label, onClick }`; no secondary/multi-action rows.
- **Close button is always present** — no `dismissible` toggle; persistence is controlled only via `duration`.
- **No polymorphic `as`/`render`** on the public surface; the manager is a fixed singleton (no per-region managers).

## Do / Don't

- ✅ Mount exactly one `<ToastProvider />` at the app root and fire toasts from anywhere via `toast.*`.
- ✅ Put the gist in `title` and supporting detail in `description`; keep both short.
- ✅ Pick the `type` method that matches the outcome (`toast.error` for failures so it's announced assertively).
- ✅ Use `duration: Infinity` + `toast.update`/`toast.dismiss` for long-running, resolvable operations.
- ❌ Don't render `Toast.Root` or import Base UI toast parts directly — use the facade.
- ❌ Don't fake other placements/colors with `className`; placement and per-type color are fixed.
- ❌ Don't stuff JSX, forms, or multiple buttons into a toast — escalate to a dialog instead.
- ❌ Don't rely on color alone to convey meaning; the title must state what happened.
