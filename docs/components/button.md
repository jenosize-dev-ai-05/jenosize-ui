# Button

> The single, opinionated action trigger: fixed variants/sizes on a native `<button>`, with icon, loading, and full-width modifiers.

- **Status:** draft
- **Primitive:** Base UI `useRender` over a native `<button>` — _polymorphic rendering (swap to `<a>`/router link) without losing native button semantics, focus, and disabled handling; styling stays entirely ours._
- **Import:** `import { Button } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (provides `useRender`)

## Anatomy

A single leaf component — there are **no public sub-components**. Internally it composes three fixed slots inside one rendered element:

```
<Button>            ← native <button> (or element from `render`)
 ├─ Spinner         (shown only when loading; replaces leading slot)
 ├─ leadingIcon     (optional; sized by us)
 ├─ label/children  (hidden visually when iconOnly)
 └─ trailingIcon    (optional; sized by us)
```

## Usage

```tsx
import { Button } from "jenosizeui";
import { PlusIcon, ArrowRightIcon, TrashIcon } from "lucide-react";

export function Example() {
  return (
    <div className="flex flex-col gap-3">
      {/* default: variant="primary" size="md" */}
      <Button onClick={() => save()}>Save changes</Button>

      {/* secondary with a leading icon */}
      <Button variant="secondary" leadingIcon={<PlusIcon />}>
        Add item
      </Button>

      {/* destructive + loading (spinner shows, button is disabled) */}
      <Button variant="destructive" loading>
        Delete
      </Button>

      {/* tertiary, trailing icon, full width */}
      <Button variant="tertiary" trailingIcon={<ArrowRightIcon />} fullWidth>
        Continue
      </Button>

      {/* icon-only — aria-label is required */}
      <Button variant="secondary" iconOnly leadingIcon={<TrashIcon />} aria-label="Delete row" />

      {/* polymorphic via Base UI `render` — styled like a button, semantically an anchor */}
      <Button render={<a href="/pricing" />} variant="link">
        View pricing
      </Button>
    </div>
  );
}
```

## Props

`Button` — also accepts all native `<button>` attributes (`onClick`, `name`, `form`, `aria-*`, …) via `useRender`, except the ones owned below.

| Prop           | Type                                                                | Default     | Description                                                                                                |
| -------------- | ------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------- |
| `variant`      | `"primary" \| "secondary" \| "tertiary" \| "destructive" \| "link"` | `"primary"` | Visual intent. See Variants.                                                                               |
| `size`         | `"sm" \| "md" \| "lg"`                                              | `"md"`      | Control height/padding/text/icon size. Ignored when `variant="link"` (link is inline).                     |
| `leadingIcon`  | `React.ReactNode`                                                   | `undefined` | Icon element rendered before the label; we size it via the slot. Also the icon source when `iconOnly`.     |
| `trailingIcon` | `React.ReactNode`                                                   | `undefined` | Icon element rendered after the label. Ignored when `iconOnly`.                                            |
| `iconOnly`     | `boolean`                                                           | `false`     | Square button showing only `leadingIcon`; visually hides children. **Requires `aria-label`.**              |
| `loading`      | `boolean`                                                           | `false`     | Shows a spinner in the leading slot, sets `aria-busy`, and disables interaction. Width stays stable.       |
| `fullWidth`    | `boolean`                                                           | `false`     | Stretches to `w-full` of the container.                                                                    |
| `disabled`     | `boolean`                                                           | `false`     | Native disabled state. Non-interactive, dimmed.                                                            |
| `type`         | `"button" \| "submit" \| "reset"`                                   | `"button"`  | Native button type (explicit default avoids accidental form submits).                                      |
| `render`       | `useRender.RenderProp`                                              | `<button>`  | Base UI render prop to swap the underlying element (e.g. `<a>` / router link). Styling is unchanged.       |
| `className`    | `string`                                                            | `undefined` | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. |
| `children`     | `React.ReactNode`                                                   | `undefined` | Button label. Omitted/visually hidden when `iconOnly`.                                                     |

## Variants

**Axis 1 — `variant`** (default **`primary`**):

| Value         | Look                                                           | Tokens                                                                                                                      |
| ------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **`primary`** | Solid brand fill, white label, subtle lift.                    | bg `--color-bg-brand`, hover `--color-bg-brand-hover`, text `--color-fg-on-brand`, `--shadow-xs`                            |
| `secondary`   | Neutral surface with hairline border.                          | bg `--color-bg`, hover `--color-bg-subtle`, border `--color-border-strong`, text `--color-fg`, `--shadow-xs`                |
| `tertiary`    | Ghost — no fill/border at rest, tinted on hover.               | text `--color-fg-muted`, hover bg `--color-bg-muted`, hover text `--color-fg`                                               |
| `destructive` | Solid error fill, white label.                                 | bg `--color-bg-error`, hover `--color-bg-error-hover`, text `--color-fg-on-brand`, ring `--color-ring-error`, `--shadow-xs` |
| `link`        | Inline brand link, no fill/padding/height; underline on hover. | text `--color-fg-brand`, hover underline                                                                                    |

**Axis 2 — `size`** (default **`md`**; not applied to `link`):

| Value    | Height        | Padding  | Text        | Icon | Gap       | Radius        |
| -------- | ------------- | -------- | ----------- | ---- | --------- | ------------- |
| `sm`     | `h-9` (36px)  | `px-3`   | `--text-sm` | 20px | `gap-1`   | `--radius-md` |
| **`md`** | `h-10` (40px) | `px-3.5` | `--text-sm` | 20px | `gap-1`   | `--radius-md` |
| `lg`     | `h-11` (44px) | `px-4`   | `--text-md` | 20px | `gap-1.5` | `--radius-md` |

When `iconOnly`, horizontal padding is dropped and width equals height (square): `sm → 36px`, `md → 40px`, `lg → 44px`. The label is always `--font-weight-semibold` (matching Untitled UI's button label), and the 8px `--radius-md` control radius is uniform across all sizes.

**Modifier axes** (booleans, not separate visual themes): `iconOnly`, `loading`, `fullWidth` — described in Props/States.

## States

| State         | Visual change                                                                                                     | Token                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| hover         | primary/destructive darken fill; secondary/tertiary gain a tinted surface; link underlines                        | `--color-bg-brand-hover` / `--color-bg-error-hover` / `--color-bg-subtle` / `--color-bg-muted` |
| focus-visible | 2px ring + 2px offset (offset color = page bg); from `useRender`'s native focus                                   | `--color-ring` (destructive → `--color-ring-error`)                                            |
| active        | Slightly deeper fill/surface (pressed); no layout shift                                                           | same hover tokens, intensified                                                                 |
| disabled      | Faded to `opacity-50` (the variant's own color is retained — no gray-muted swap), no shadow, `cursor-not-allowed` | `disabled:opacity-50` (matches Untitled UI)                                                    |
| loading       | Spinner (currentColor) replaces leading slot, label dimmed/locked width, `aria-busy="true"`, interaction disabled | inherits text color; behaves like disabled                                                     |

## Tokens used

- `--color-bg-brand`, `--color-bg-brand-hover`
- `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`
- `--color-fg`, `--color-fg-muted`, `--color-fg-brand`, `--color-fg-on-brand`, `--color-fg-disabled`
- `--color-border-strong`
- `--color-ring`, `--color-ring-error`
- `--color-bg-error`, `--color-bg-error-hover`
- `--radius-md`, `--radius-lg`
- `--shadow-xs`
- `--text-sm`, `--text-md`
- `--font-weight-medium`
- `--font-sans`

## Accessibility

- **From the primitive (`useRender` + native `<button>`):** built-in `role="button"`, keyboard activation (`Enter`/`Space`), `disabled` handling and focus removal, and a real focusable element. When `render` swaps to `<a href>`, anchor semantics + keyboard behavior come from the element natively.
- **We add:** `type="button"` default (prevents accidental form submit); `aria-busy="true"` while `loading` plus pointer/keyboard locking; `aria-disabled` is conveyed through native `disabled`. For `iconOnly`, an `aria-label` is **required** (dev-time warning if missing) since there is no visible text; the spinner and icons are `aria-hidden` decoration.

## Fixed by design (what we deliberately do NOT expose)

- **No arbitrary `as` string prop** — element swapping is only via Base UI's typed `render` prop; styling never changes with the element.
- **No color/tone props** — intent is the 5-value `variant` enum only; no `color`, no custom hex/oklch, no per-instance theming.
- **No size beyond `sm | md | lg`** — no arbitrary height/padding props.
- **No icon-position or spinner-position config** — leading/trailing slots are fixed; the spinner always occupies the leading slot.
- **No custom spinner / loading text** — one built-in spinner; no `loadingText`, no swappable indicator.
- **No `rounded`/`shadow`/`elevation` overrides** — radius and shadow are derived from `size`/`variant`.
- **`className` is layout/spacing only** — it cannot restyle fills, borders, text color, or internals.
- **No `asChild`-style nesting beyond `render`**, and no button-group/split-button behavior here (separate component).

## Do / Don't

- ✅ Use `variant="primary"` for the single main action per view; `secondary`/`tertiary` for the rest.
- ✅ Reach for `render={<a href />}` (or a router `Link`) when the control navigates, instead of `onClick` + manual routing.
- ✅ Always pass `aria-label` with `iconOnly`.
- ✅ Use `loading` for async submits — it disables the button and prevents double-submits for free.
- ❌ Don't pass color/background utilities through `className` to recolor a button — pick the right `variant`.
- ❌ Don't nest interactive elements inside a Button or use it purely for layout.
- ❌ Don't simulate a disabled state by styling — use the `disabled` (or `loading`) prop so semantics stay correct.
- ❌ Don't stack multiple `primary` buttons competing in the same group.
