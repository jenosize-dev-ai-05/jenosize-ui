# Button

> The single, opinionated action trigger: fixed variants/sizes on a native `<button>`, with icon, loading, and full-width modifiers — plus the compact `ButtonUtility` and the `CloseButton` dismiss well.

- **Status:** draft
- **Primitive:** Base UI `useRender` over a native `<button>` — _polymorphic rendering (swap to `<a>`/router link) without losing native button semantics, focus, and disabled handling; styling stays entirely ours._
- **Import:** `import { Button, ButtonUtility, CloseButton } from "jenosizeui"`
- **Peer deps:** `@base-ui/react` (provides `useRender`; `CloseButton`/`ButtonUtility` also use it, and `ButtonUtility` composes our `Tooltip`)

## Anatomy

`Button` is a single leaf component — no public sub-components. Internally it composes fixed slots inside one rendered element:

```
<Button>              ← native <button> (or element from `render`)
 ├─ leadingIcon       (optional; sized by us; `invisible` while loading)
 ├─ Spinner           (loading only: absolutely centered by default, or inline
 │                     in the leading slot with `showTextWhileLoading`)
 ├─ <span> label      (children; px-0.5 text padding unless noTextPadding/link;
 │                     sr-only when iconOnly; `invisible` while loading)
 └─ trailingIcon      (optional; ignored when iconOnly)
```

The button family also ships two sibling leaf components from the same folder:

```
<ButtonUtility>       ← compact icon-only utility button (xs/sm), optionally
 └─ icon                 wrapped in Tooltip.Root/Trigger/Content (built-in tooltip)
<CloseButton>         ← square dismiss button (xs–lg) with a built-in X glyph
```

## Usage

```tsx
import { Button, ButtonUtility, CloseButton } from "jenosizeui";
import { PlusIcon, ArrowRightIcon, TrashIcon, CopyIcon } from "lucide-react";

export function Example() {
  return (
    <div className="flex flex-col gap-3">
      {/* default: variant="primary" size="md" */}
      <Button onClick={() => save()}>Save changes</Button>

      {/* secondary with a leading icon (icon rests gray-400, darkens on hover) */}
      <Button variant="secondary" leadingIcon={<PlusIcon />}>
        Add item
      </Button>

      {/* destructive tier: solid, outlined, ghost, link */}
      <Button variant="destructive">Delete</Button>
      <Button variant="secondary-destructive">Delete</Button>
      <Button variant="tertiary-destructive">Delete</Button>
      <Button variant="link-destructive" leadingIcon={<TrashIcon />}>
        Delete account
      </Button>

      {/* loading: width-stable centered spinner (or inline with the label) */}
      <Button loading>Save</Button>
      <Button loading showTextWhileLoading>
        Saving…
      </Button>

      {/* icon-only — aria-label is required */}
      <Button variant="secondary" iconOnly leadingIcon={<TrashIcon />} aria-label="Delete row" />

      {/* polymorphic via Base UI `render` — styled like a button, semantically an anchor */}
      <Button render={<a href="/pricing" />} variant="link">
        View pricing
      </Button>

      {/* family: utility + close */}
      <ButtonUtility icon={<CopyIcon />} tooltip="Copy link" />
      <CloseButton label="Dismiss banner" onClick={dismiss} />
    </div>
  );
}
```

## Props

`Button` — also accepts all native `<button>` attributes (`onClick`, `name`, `form`, `aria-*`, …) via `useRender`, except the ones owned below.

| Prop                   | Type                                                                                                                                                          | Default     | Description                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `variant`              | `"primary" \| "secondary" \| "tertiary" \| "destructive" \| "secondary-destructive" \| "tertiary-destructive" \| "link" \| "link-gray" \| "link-destructive"` | `"primary"` | Visual intent. See Variants.                                                                                                                                 |
| `size`                 | `"xs" \| "sm" \| "md" \| "lg" \| "xl"`                                                                                                                        | `"md"`      | Control height/padding/text/icon size. Link variants have no box — size scales only text/gap/underline offset.                                               |
| `leadingIcon`          | `React.ReactNode`                                                                                                                                             | `undefined` | Icon element rendered before the label; we size and tint it via the slot. Also the icon source when `iconOnly`.                                              |
| `trailingIcon`         | `React.ReactNode`                                                                                                                                             | `undefined` | Icon element rendered after the label. Ignored when `iconOnly`.                                                                                              |
| `iconOnly`             | `boolean`                                                                                                                                                     | `false`     | Square button showing only `leadingIcon`; visually hides children. **Requires `aria-label`.**                                                                |
| `loading`              | `boolean`                                                                                                                                                     | `false`     | Sets `aria-busy` + disables interaction at FULL opacity with the hover fill; content turns `invisible` (width stable) behind an absolutely-centered spinner. |
| `showTextWhileLoading` | `boolean`                                                                                                                                                     | `false`     | Opt-in inline loading mode: keeps the label visible, shows the spinner in-flow in the leading slot, and drops the icons.                                     |
| `noTextPadding`        | `boolean`                                                                                                                                                     | `false`     | Drops the label span's 2px horizontal padding (`px-0.5`) for tight compositions. Link variants always omit it.                                               |
| `fullWidth`            | `boolean`                                                                                                                                                     | `false`     | Stretches to `w-full` of the container.                                                                                                                      |
| `disabled`             | `boolean`                                                                                                                                                     | `false`     | Native disabled state. Non-interactive, faded to `opacity-50`.                                                                                               |
| `type`                 | `"button" \| "submit" \| "reset"`                                                                                                                             | `"button"`  | Native button type (explicit default avoids accidental form submits).                                                                                        |
| `render`               | `useRender.RenderProp`                                                                                                                                        | `<button>`  | Base UI render prop to swap the underlying element (e.g. `<a>` / router link). Styling is unchanged.                                                         |
| `className`            | `string`                                                                                                                                                      | `undefined` | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                   |
| `children`             | `React.ReactNode`                                                                                                                                             | `undefined` | Button label. Visually hidden (sr-only) when `iconOnly`.                                                                                                     |

`ButtonUtility` — compact icon-only utility button (dense affordances in cards/tags/pagination). Also accepts native `<button>` attributes via `useRender`.

| Prop                                | Type                                     | Default       | Description                                                                                                                |
| ----------------------------------- | ---------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `variant`                           | `"secondary" \| "tertiary"`              | `"secondary"` | White skeuomorphic well with a gray-300 ring, or a ghost.                                                                  |
| `size`                              | `"xs" \| "sm"`                           | `"sm"`        | Icon 16px (`xs`) / 20px (`sm`) in a `p-1.5` well on a 6px corner.                                                          |
| `icon`                              | `React.ReactNode`                        | `undefined`   | The single icon shown inside the button.                                                                                   |
| `tooltip`                           | `string`                                 | `undefined`   | Built-in dark tooltip title — doubles as `aria-label`. Without it an explicit `aria-label` is required (dev-time warning). |
| `tooltipSide`                       | `"top" \| "right" \| "bottom" \| "left"` | `"top"`       | Preferred tooltip placement.                                                                                               |
| `render` / `className` / `disabled` | —                                        | —             | Same contracts as `Button`.                                                                                                |

`CloseButton` — square dismiss button with a built-in X glyph. Also accepts native `<button>` attributes via `useRender`.

| Prop                                | Type                           | Default   | Description                                                                                                  |
| ----------------------------------- | ------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------ |
| `size`                              | `"xs" \| "sm" \| "md" \| "lg"` | `"sm"`    | Square well: 28 / 36 / 40 / 44px (icon 16 / 20 / 20 / 24px).                                                 |
| `theme`                             | `"light" \| "dark"`            | `"light"` | `light` = gray icon ladder on normal surfaces; `dark` = constant white/70 + white/20 wash for dark surfaces. |
| `label`                             | `string`                       | `"Close"` | Accessible name (`aria-label`).                                                                              |
| `render` / `className` / `disabled` | —                              | —         | Same contracts as `Button`.                                                                                  |

## Variants

**Axis 1 — `variant`** (default **`primary`**; = Untitled UI colors `primary / secondary / tertiary / primary-destructive / secondary-destructive / tertiary-destructive / link-color / link-gray / link-destructive`):

| Value                   | Look                                                                          | Tokens                                                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`primary`**           | Solid brand fill, white label, skeuomorphic lift + white top gloss.           | bg `--color-bg-brand` (hover `-hover`), text `--color-fg-on-brand`, icons white/60→70, `--shadow-skeuomorphic`                                                  |
| `secondary`             | White surface, gray-300 inset ring, skeuomorphic lift.                        | bg `--color-bg` (hover `bg-subtle`), text `--color-fg-secondary` (hover `-hover`), icons `fg-quaternary`→`-hover`, ring `--color-border-strong`                 |
| `tertiary`              | Ghost — no fill/border at rest, tinted on hover.                              | text `--color-fg-muted` (hover `fg-secondary`), hover bg `--color-bg-subtle`, icons `fg-quaternary`→`-hover`                                                    |
| `destructive`           | Solid error fill, white label, skeuomorphic lift + gloss.                     | bg `--color-bg-error` (hover `-hover`), text `--color-fg-on-brand`, icons white/60→70, outline `--color-ring-error`                                             |
| `secondary-destructive` | White surface, error-300 ring, red label.                                     | bg `--color-bg` (hover `bg-error-soft`), text `--color-fg-error` (hover `utility-error-fg`), ring `--color-border-error`, icons `fg-error-secondary`→`fg-error` |
| `tertiary-destructive`  | Ghost with red label; error-soft wash on hover.                               | text `--color-fg-error` (hover `utility-error-fg`), hover bg `--color-bg-error-soft`, icons `fg-error-secondary`→`fg-error`                                     |
| `link`                  | Inline brand link, no box; brand-500 underline fades in on hover.             | text `--color-fg-brand` (hover `-hover`), decoration `--color-fg-brand-secondary`, icons `fg-brand-secondary`→`-hover`                                          |
| `link-gray`             | Inline gray link; gray-400 underline fades in on hover.                       | text `--color-fg-muted` (hover `fg-secondary`), decoration `--color-fg-quaternary`, icons `fg-quaternary`→`-hover`                                              |
| `link-destructive`      | Inline red link; currentColor underline (fixed 2px offset) fades in on hover. | text `--color-fg-error` (hover `utility-error-fg`), icons `fg-error-secondary`→`fg-error`                                                                       |

**Axis 2 — `size`** (default **`md`**; link variants scale only text/gap/underline offset):

| Value    | Height        | Padding  | Text        | Icon                 | Gap       | Radius        |
| -------- | ------------- | -------- | ----------- | -------------------- | --------- | ------------- |
| `xs`     | `h-8` (32px)  | `px-2.5` | `--text-sm` | 16px (stroke 2.25px) | `gap-1`   | `--radius-md` |
| `sm`     | `h-9` (36px)  | `px-3`   | `--text-sm` | 20px                 | `gap-1`   | `--radius-md` |
| **`md`** | `h-10` (40px) | `px-3.5` | `--text-sm` | 20px                 | `gap-1`   | `--radius-md` |
| `lg`     | `h-11` (44px) | `px-4`   | `--text-md` | 20px                 | `gap-1.5` | `--radius-md` |
| `xl`     | `h-12` (48px) | `px-4.5` | `--text-md` | 20px                 | `gap-1.5` | `--radius-md` |

The box-variant label sits in a `px-0.5` span (UUI's `data-text` padding; suppressed by `noTextPadding` and on link variants). When `iconOnly`, horizontal padding is dropped and width equals height (square). The label is always `--font-weight-semibold`, and the 8px `--radius-md` control radius is uniform across all sizes.

**Modifier axes** (booleans, not separate visual themes): `iconOnly`, `loading` (+ `showTextWhileLoading`), `noTextPadding`, `fullWidth` — described in Props/States.

## States

| State         | Visual change                                                                                                                                                                                                                                    | Token                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| hover         | Fills darken / surfaces tint (see Variants); the label darkens one step; **icons darken one step separately** (they rest lighter than the label); link underline fades in                                                                        | per-variant `*-hover` roles                                       |
| focus-visible | OUTSET 2px CSS outline at a 2px transparent offset; destructive tier uses the error ring                                                                                                                                                         | `--color-ring` (destructive tier → `--color-ring-error`)          |
| active        | Slightly deeper fill/surface (pressed); no layout shift                                                                                                                                                                                          | same hover tokens                                                 |
| disabled      | Faded to `opacity-50` (the variant's own color is retained — no gray-muted swap), `cursor-not-allowed`                                                                                                                                           | `disabled:opacity-50`                                             |
| loading       | **Full opacity** + the variant's hover fill (`data-loading`); content turns `invisible` (width stable) behind a centered track+arc spinner; `aria-busy`, pointer locked. With `showTextWhileLoading`: label stays, spinner inline, icons hidden. | per-variant `data-[loading]:bg-*`; spinner inherits the icon tint |

## Tokens used

- `--color-bg-brand`(`-hover`), `--color-bg`, `--color-bg-subtle`, `--color-bg-error`(`-hover`), `--color-bg-error-soft`, `--color-bg-inverse` (docs demo surface)
- `--color-fg-on-brand`, `--color-fg-secondary`(`-hover`), `--color-fg-muted`, `--color-fg-brand`(`-hover`), `--color-fg-brand-secondary`(`-hover`), `--color-fg-quaternary`(`-hover`), `--color-fg-error`, `--color-fg-error-secondary`, `--color-utility-error-fg` (maps UUI `text-error-primary_hover`)
- `--color-border-strong`, `--color-border-error`
- `--color-ring`, `--color-ring-error`
- `--radius-md` (8px control), `--radius-sm` (6px ButtonUtility), `--radius-xs` (link focus corner)
- `--shadow-skeuomorphic`, `--shadow-xs`
- `--text-sm`, `--text-md`, `--font-weight-semibold`, `--font-sans`

## Accessibility

- **From the primitive (`useRender` + native `<button>`):** built-in `role="button"`, keyboard activation (`Enter`/`Space`), `disabled` handling and focus removal, and a real focusable element. When `render` swaps to `<a href>`, anchor semantics + keyboard behavior come from the element natively.
- **We add:** `type="button"` default (prevents accidental form submit); `aria-busy="true"` + native `disabled` + pointer locking while `loading`; the spinner and icons are `aria-hidden` decoration. For `iconOnly`, an `aria-label` is **required** (dev-time warning if missing).
- **Family:** `ButtonUtility`'s `tooltip` doubles as its `aria-label` (dev-time warning when both `tooltip` and `aria-label` are missing); its tooltip is our Base UI `Tooltip` (hover + focus, Escape dismiss). `CloseButton` always has an accessible name via `label` (default `"Close"`).

## Fixed by design (what we deliberately do NOT expose)

- **No arbitrary `as` string prop** — element swapping is only via Base UI's typed `render` prop; styling never changes with the element.
- **No color/tone props** — intent is the 9-value `variant` enum only; no `color`, no custom hex/oklch, no per-instance theming.
- **No size beyond the fixed enums** — `xs–xl` on Button, `xs/sm` on ButtonUtility, `xs–lg` on CloseButton; no arbitrary height/padding props.
- **No icon-position or spinner-position config** — leading/trailing slots are fixed; the spinner position is owned by the loading mode.
- **No custom spinner / loading text** — one built-in UUI track+arc spinner; no `loadingText`, no swappable indicator.
- **No `rounded`/`shadow`/`elevation` overrides** — radius and shadow are derived from `size`/`variant`.
- **`className` is layout/spacing only** — it cannot restyle fills, borders, text color, or internals.
- **No `asChild`-style nesting beyond `render`**, and no button-group/split-button behavior here (separate component).
- **No SocialButton / AppStoreButtons** — marketing-flavored UUI siblings are out of scope for a product-UI library.

## Do / Don't

- ✅ Use `variant="primary"` for the single main action per view; `secondary`/`tertiary` for the rest.
- ✅ Use the destructive **tier** by weight: solid `destructive` for the committed action, `secondary-destructive`/`tertiary-destructive` for confirm-step or row-level actions, `link-destructive` inline.
- ✅ Reach for `render={<a href />}` (or a router `Link`) when the control navigates, instead of `onClick` + manual routing.
- ✅ Always pass `aria-label` with `iconOnly` (and with a tooltip-less `ButtonUtility`).
- ✅ Use `loading` for async submits — it disables the button and prevents double-submits for free, and the width never jumps.
- ✅ Use `CloseButton` for dialogs/banners and `ButtonUtility` for dense card/tag/pagination affordances instead of restyling `Button`.
- ❌ Don't pass color/background utilities through `className` to recolor a button — pick the right `variant`.
- ❌ Don't nest interactive elements inside a Button or use it purely for layout.
- ❌ Don't simulate a disabled state by styling — use the `disabled` (or `loading`) prop so semantics stay correct.
- ❌ Don't stack multiple `primary` buttons competing in the same group.
