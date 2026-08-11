# Button

> The single, opinionated action trigger: fixed variants/sizes on a native `<button>`, with icon, loading, and full-width modifiers — plus the compact `ButtonUtility` and the `CloseButton` dismiss well.

- **Status:** ready
- **Primitive:** Base UI `useRender` over a native `<button>` — _polymorphic rendering (swap to `<a>`/router link) without losing native button semantics, focus, and disabled handling; styling stays entirely ours._
- **Import:** `import { Button, ButtonUtility, CloseButton } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react` (provides `useRender`; `CloseButton`/`ButtonUtility` also use it, and `ButtonUtility` composes our `Tooltip`)

## Anatomy

`Button` is a single leaf component — no public sub-components. Internally it composes fixed slots inside one rendered element:

```
<Button>              ← native <button> (or element from `render`)
 ├─ leading           (optional; sized by us; `invisible` while loading)
 ├─ Spinner           (loading only: absolutely centered by default, or inline
 │                     in the leading slot with `showTextWhileLoading`)
 ├─ <span> label      (children; px-0.5 text padding unless noTextPadding/link;
 │                     sr-only when iconOnly; `invisible` while loading)
 └─ trailing          (optional; ignored when iconOnly)
```

The button family also ships two sibling leaf components from the same folder:

```
<ButtonUtility>       ← compact icon-only utility button (xs/sm), optionally
 └─ icon                 wrapped in a flat <Tooltip content=… side=…> (built-in tooltip)
<CloseButton>         ← square dismiss button (xs–lg) with a built-in X glyph
```

## Usage

```tsx
import { Button, ButtonUtility, CloseButton } from "jenosize-ui";
import { PlusIcon, ArrowRightIcon, TrashIcon, CopyIcon } from "lucide-react";

export function Example() {
  return (
    <div className="flex flex-col gap-3">
      {/* default: variant="primary" size="md" */}
      <Button onClick={() => save()}>Save changes</Button>

      {/* secondary with a leading icon (icon rests gray-400, darkens on hover) */}
      <Button variant="secondary" leading={<PlusIcon />}>
        Add item
      </Button>

      {/* destructive = color="error" across any emphasis (variant × color) */}
      <Button color="error">Delete</Button>
      <Button variant="secondary" color="error">
        Delete
      </Button>
      <Button variant="tertiary" color="error">
        Delete
      </Button>
      <Button variant="link" color="error" leading={<TrashIcon />}>
        Delete account
      </Button>

      {/* loading: width-stable centered spinner (or inline with the label) */}
      <Button loading>Save</Button>
      <Button loading showTextWhileLoading>
        Saving…
      </Button>

      {/* icon-only — aria-label is required */}
      <Button variant="secondary" iconOnly leading={<TrashIcon />} aria-label="Delete row" />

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

| Prop                   | Type                                                                  | Default           | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------- | --------------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`              | `"primary" \| "secondary" \| "tertiary" \| "link"`                    | `"primary"`       | Emphasis / shape (orthogonal to `color`). See Variants.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `color`                | `"neutral" \| "brand" \| "success" \| "warning" \| "error" \| "info"` | _(variant-aware)_ | Semantic tone. Default is `brand` for `primary`/`link`, `neutral` for `secondary`/`tertiary` (a bare button keeps its familiar look). `color="error"` = the old "destructive". See Variants.                                                                                                                                                                                                                                                                                                                                                                                 |
| `size`                 | `"xs" \| "sm" \| "md" \| "lg" \| "xl"`                                | `"md"`            | Control height/padding/text/icon size. Link variants have no box — size scales only text/gap/underline offset.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `leading`              | `React.ReactNode`                                                     | `undefined`       | Icon element rendered before the label; we size and tint it via the slot. Also the icon source when `iconOnly`.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `trailing`             | `React.ReactNode`                                                     | `undefined`       | Icon element rendered after the label. Ignored when `iconOnly`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `iconOnly`             | `boolean`                                                             | `false`           | Square button showing only `leading`; visually hides children. **Requires `aria-label`.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `loading`              | `boolean`                                                             | `false`           | Sets `aria-busy` + disables interaction at FULL opacity with the hover fill; content turns `invisible` (width stable) behind an absolutely-centered spinner.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `showTextWhileLoading` | `boolean`                                                             | `false`           | Opt-in inline loading mode: keeps the label visible, shows the spinner in-flow in the leading slot, and drops the icons.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `noTextPadding`        | `boolean`                                                             | `false`           | Drops the label span's 2px horizontal padding (`px-0.5`) for tight compositions. Link variants always omit it.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `fullWidth`            | `boolean`                                                             | `false`           | Stretches to `w-full` of the container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `overflow`             | `"truncate" \| "wrap" \| "visible"`                                   | `"truncate"`      | What the label does when it is wider than the button. **`truncate` needs a width bound** (`fullWidth` in a narrow parent, a `max-w-*`, or `className="min-w-0"` in a flex row) — unbounded, the button just sizes to its label and nothing clips, which is why the default is safe to ship. **`wrap` needs none**: a shrink-to-fit button wraps against the space available to it. `wrap` also releases the fixed height to `min-h-*` + matching padding; its left-alignment is the library-wide rule (same for `Badge`/`Tag`), not a Button quirk. Ignored when `iconOnly`. |
| `seamless`             | `boolean`                                                             | `false`           | Drop the button's own box (radius/shadow/ring/bg + offset focus outline) so it sits flush inside an `<Input>` add-on slot; in a slot it auto-adds the divider + size-matched bleed and defers focus to the host. See `docs/seamless-policy.md`.                                                                                                                                                                                                                                                                                                                              |
| `disabled`             | `boolean`                                                             | `false`           | Native disabled state. Non-interactive, faded to `opacity-50`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `type`                 | `"button" \| "submit" \| "reset"`                                     | `"button"`        | Native button type (explicit default avoids accidental form submits).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `render`               | `useRender.RenderProp`                                                | `<button>`        | Base UI render prop to swap the underlying element (e.g. `<a>` / router link). Styling is unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `className`            | `string`                                                              | `undefined`       | **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `children`             | `React.ReactNode`                                                     | `undefined`       | Button label. Visually hidden (sr-only) when `iconOnly`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

`ButtonUtility` — compact icon-only utility button (dense affordances in cards/tags/pagination). Also accepts native `<button>` attributes via `useRender`.

| Prop                                | Type                                     | Default       | Description                                                                                                                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`                           | `"secondary" \| "tertiary"`              | `"secondary"` | White skeuomorphic well with a gray-300 ring, or a ghost. Owns the **box**.                                                                                                                                                                                   |
| `color`                             | `SemanticColor`                          | `"neutral"`   | Tints the **glyph** — the same six-tone axis as `Button.color`, orthogonal to `variant`, so a destructive utility is a ghost with a red mark rather than a red button. Unlike `Button` the default is not variant-aware: both variants rest on the icon gray. |
| `size`                              | `"xs" \| "sm"`                           | `"sm"`        | Icon 16px (`xs`) / 20px (`sm`) in a `p-1.5` well on a 6px corner.                                                                                                                                                                                             |
| `icon`                              | `React.ReactNode`                        | `undefined`   | The single icon shown inside the button.                                                                                                                                                                                                                      |
| `tooltip`                           | `string`                                 | `undefined`   | Built-in dark tooltip title — doubles as `aria-label`. Without it an explicit `aria-label` is required (dev-time warning).                                                                                                                                    |
| `tooltipSide`                       | `"top" \| "right" \| "bottom" \| "left"` | `"top"`       | Preferred tooltip placement.                                                                                                                                                                                                                                  |
| `render` / `className` / `disabled` | —                                        | —             | Same contracts as `Button`.                                                                                                                                                                                                                                   |

`CloseButton` — square dismiss button with a built-in X glyph. Also accepts native `<button>` attributes via `useRender`.

| Prop                                | Type                           | Default   | Description                                                                                                                                         |
| ----------------------------------- | ------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                              | `"xs" \| "sm" \| "md" \| "lg"` | `"sm"`    | Square well: 28 / 36 / 40 / 44px (icon 16 / 20 / 20 / 24px).                                                                                        |
| `theme`                             | `"light" \| "dark"`            | `"light"` | `light` = gray icon ladder on normal surfaces; `dark` = constant white/70 + white/20 wash for dark surfaces.                                        |
| `label`                             | `string`                       | `"Close"` | Accessible name (`aria-label`).                                                                                                                     |
| `labels`                            | `CloseButtonLabels`            | —         | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`. |
| `render` / `className` / `disabled` | —                              | —         | Same contracts as `Button`.                                                                                                                         |

## Variants

Color is **orthogonal to emphasis**: `variant` picks the shape/weight, `color` picks the tone. The old fused names map onto the two axes — `destructive` = `color="error"`, `secondary-destructive` = `variant="secondary" color="error"`, `link-gray` = `variant="link" color="neutral"`.

**Axis 1 — `variant`** (emphasis / shape; default **`primary`**):

| Value         | Look                                                          | How color enters                                                                                                                         |
| ------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **`primary`** | Solid fill, white label, skeuomorphic lift + white top gloss. | filled with the tone's AA-safe solid (`SOLID`/`SOLID_HOVER` from `src/lib/color.ts`); icons white/60→70; `--shadow-skeuomorphic` + gloss |
| `secondary`   | White surface, inset ring, skeuomorphic lift.                 | ring + label take the tone (`neutral` = gray-300 ring + `fg-secondary`, per UUI); soft-wash on hover                                     |
| `tertiary`    | Ghost — no fill/border at rest, tinted on hover.              | label takes the tone (`neutral` = `fg-muted`→`fg-secondary`); tone soft-wash on hover                                                    |
| `link`        | Inline link, no box; underline fades in on hover.             | label + fade-in underline take the tone (`brand`→brand-500 decoration, `neutral`→gray-400, feedback→currentColor)                        |

**Axis 2 — `color`** (semantic tone; default is **variant-aware** — `brand` for `primary`/`link`, `neutral` for `secondary`/`tertiary`, so a bare button is unchanged):

| Value       | Use                        | Solid fill (primary)                                                   |
| ----------- | -------------------------- | ---------------------------------------------------------------------- |
| `neutral`   | quiet / secondary actions  | `--color-bg-secondary-solid` (gray-600)                                |
| **`brand`** | the primary call to action | `--color-bg-brand-solid`                                               |
| `success`   | confirm / positive         | `--color-bg-success-solid` (success-700, AA-safe on white)             |
| `warning`   | caution                    | `--color-bg-warning-solid` (warning-700, AA-safe on white)             |
| `error`     | destructive / irreversible | `--color-bg-error-solid`                                               |
| `info`      | informational              | `--color-utility-blue-600` (blue-600, AA-safe; distinct from the seal) |

The tone tokens live in one place — `src/lib/color.ts` (`SOLID` · `SOLID_HOVER` · the utility soft/accent layers) — shared by `Button`, `Badge`, and `Indicator`. Only `error` recolors the focus outline (`--color-focus-ring-error`); every other tone keeps the brand focus ring.

**Axis 3 — `size`** (default **`md`**; link variants scale only text/gap/underline offset):

| Value    | Height        | Padding  | Text        | Icon                 | Gap       | Radius             |
| -------- | ------------- | -------- | ----------- | -------------------- | --------- | ------------------ |
| `xs`     | `h-8` (32px)  | `px-2.5` | `--text-sm` | 16px (stroke 2.25px) | `gap-1`   | `rounded-lg` (8px) |
| `sm`     | `h-9` (36px)  | `px-3`   | `--text-sm` | 20px                 | `gap-1`   | `rounded-lg` (8px) |
| **`md`** | `h-10` (40px) | `px-3.5` | `--text-sm` | 20px                 | `gap-1`   | `rounded-lg` (8px) |
| `lg`     | `h-11` (44px) | `px-4`   | `--text-md` | 20px                 | `gap-1.5` | `rounded-lg` (8px) |
| `xl`     | `h-12` (48px) | `px-4.5` | `--text-md` | 20px                 | `gap-1.5` | `rounded-lg` (8px) |

The box-variant label sits in a `px-0.5` span (UUI's `data-text` padding; suppressed by `noTextPadding` and on link variants). When `iconOnly`, horizontal padding is dropped and width equals height (square). The label is always `--font-weight-semibold`, and the 8px `rounded-lg` (8px) control radius is uniform across all sizes.

**Modifier axes**: the booleans `iconOnly`, `loading` (+ `showTextWhileLoading`), `noTextPadding`, `fullWidth`, plus the `overflow` union — described in Props/States. Note that `fullWidth` and `overflow` are **independent**: the first decides the button's width, the second what the label does once that width is too small.

## States

| State         | Visual change                                                                                                                                                                                                                                    | Token                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| hover         | Fills darken / surfaces tint (see Variants); the label darkens one step; **icons darken one step separately** (they rest lighter than the label); link underline fades in                                                                        | per-variant `*-hover` roles                                         |
| focus-visible | OUTSET 2px CSS outline at a 2px transparent offset; `color="error"` uses the error ring                                                                                                                                                          | `--color-focus-ring` (`color="error"` → `--color-focus-ring-error`) |
| active        | Slightly deeper fill/surface (pressed); no layout shift                                                                                                                                                                                          | same hover tokens                                                   |
| disabled      | Faded to `opacity-50` (the variant's own color is retained — no gray-muted swap), `cursor-not-allowed`                                                                                                                                           | `disabled:opacity-50`                                               |
| loading       | **Full opacity** + the variant's hover fill (`data-loading`); content turns `invisible` (width stable) behind a centered track+arc spinner; `aria-busy`, pointer locked. With `showTextWhileLoading`: label stays, spinner inline, icons hidden. | per-variant `data-[loading]:bg-*`; spinner inherits the icon tint   |

## Tokens used

**Tone-independent** (geometry + the neutral chrome every emphasis shares):

- `--color-bg-primary` (the `secondary` surface), `--color-bg-secondary` (neutral soft wash), `--color-bg-primary-solid` (docs demo surface)
- `--color-bg-ghost-hover` (`ButtonUtility` `tertiary`'s hover) — **translucent on purpose**: a ghost rests with no fill, so its wash has to read one step above whatever it sits on, and its host is unknown at authoring time. A fixed stop cannot do that; `bg-tertiary` matched a striped table row's hover exactly and the icon looked dead. See `docs/theme.md`.
- `--color-fg-white` (the label on every solid fill), `--color-text-secondary`(`-hover`), `--color-text-tertiary`, `--color-fg-quaternary`(`-hover`) (the neutral icon tint)
- `--color-focus-ring`, `--color-focus-ring-error` (only `color="error"` recolors the focus outline)
- `rounded-lg` (8px) (8px control), `rounded-md` (6px) (6px ButtonUtility), `rounded-sm` (4px) (link focus corner)
- `--shadow-skeuomorphic`, `--shadow-xs`
- `--text-sm`, `--text-md`, `--font-weight-semibold`, `--font-sans`

**Tone axis** — resolved per `color` through `src/lib/color.ts` (`SOLID` / `SOLID_HOVER`, shared with Badge/Indicator) plus Button's own per-tone maps, so the tone roles are listed as **families** rather than pinned one by one (they follow the color axis):

| Layer                       | Role family                                                                                                                                                                                                                      |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| solid fill (`primary`)      | `--color-bg-secondary-solid`(`-hover`), `--color-bg-brand-solid`(`-hover`), `--color-bg-success-solid`(`-hover`), `--color-bg-warning-solid`(`-hover`), `--color-bg-error-solid`(`-hover`), `--color-utility-blue-600`(`-hover`) |
| soft wash (hover / loading) | `--color-bg-secondary`, `--color-bg-brand-primary`, `--color-bg-success-primary`, `--color-bg-warning-primary`, `--color-bg-error-primary`, `--color-utility-blue-50`                                                            |
| ring (`secondary`)          | `--color-border-primary`/`-brand`/`-success`/`-warning`/`-error`, `--color-utility-blue-200`                                                                                                                                     |
| label (rest → hover)        | `--color-text-secondary`/`-brand`/`-success`/`-warning`/`-error` → `--color-text-secondary_hover`/`-brand-hover` and `--color-utility-green-700`/`-warning-fg`/`-error-fg`/`-info-fg` (UUI `text-*-primary_hover`)               |
| icon accent (rests lighter) | `--color-fg-quaternary`(`-hover`), `--color-fg-brand-secondary`(`-hover`), `--color-fg-error-secondary`, `--color-utility-green-500`/`-warning-accent`/`-info-accent`                                                            |

## Accessibility

- **From the primitive (`useRender` + native `<button>`):** built-in `role="button"`, keyboard activation (`Enter`/`Space`), `disabled` handling and focus removal, and a real focusable element. When `render` swaps to `<a href>`, anchor semantics + keyboard behavior come from the element natively.
- **We add:** `type="button"` default (prevents accidental form submit); `aria-busy="true"` + native `disabled` + pointer locking while `loading`; the spinner is `aria-hidden` decoration (the button's own glyph), while a `leading`/`trailing` node keeps its own a11y semantics (`docs/slot-policy.md`) — a bare `<svg>` is silent anyway. For `iconOnly`, an `aria-label` is **required** (dev-time warning if missing).
- **Family:** `ButtonUtility`'s `tooltip` doubles as its `aria-label` (dev-time warning when both `tooltip` and `aria-label` are missing); its tooltip is our Base UI `Tooltip` (hover + focus, Escape dismiss). `CloseButton` always has an accessible name via `label` (default `"Close"`).

## Fixed by design (what we deliberately do NOT expose)

- **No arbitrary `as` string prop** — element swapping is only via Base UI's typed `render` prop; styling never changes with the element.
- **No arbitrary color** — the tone axis is the fixed 6-value `color` enum (`neutral` · `brand` · `success` · `warning` · `error` · `info`) from `src/lib/color.ts`, crossed with the 4-value `variant` enum; no custom hex/oklch, no per-instance theming.
- **`ButtonUtility`'s glyph steps on hover for every tone**, not only for `neutral`. Over the ghost wash, `success` and `warning` at rest measure 2.97 / 2.95 — under WCAG 1.4.11's 3:1 for an interactive non-text control, i.e. exactly when the pointer is on it. Stepping the glyph (not only washing the box) is what keeps every co-occurring pair ≥3:1; `pnpm contrast` measures both halves in both themes.
- **No size beyond the fixed enums** — `xs–xl` on Button, `xs/sm` on ButtonUtility, `xs–lg` on CloseButton; no arbitrary height/padding props.
- **No icon-position or spinner-position config** — leading/trailing slots are fixed; the spinner position is owned by the loading mode.
- **No custom spinner / loading text** — one built-in UUI track+arc spinner; no `loadingText`, no swappable indicator.
- **No `rounded`/`shadow`/`elevation` overrides** — radius and shadow are derived from `size`/`variant`.
- **`className` is layout/spacing only** — it cannot restyle fills, borders, text color, or internals.
- **No `asChild`-style nesting beyond `render`**, and no button-group/split-button behavior here (separate component).
- **No SocialButton / AppStoreButtons** — marketing-flavored UUI siblings are out of scope for a product-UI library.

## Do / Don't

- ✅ Use `variant="primary"` for the single main action per view; `secondary`/`tertiary` for the rest.
- ✅ Pick the destructive **weight** on the emphasis axis, keeping `color="error"`: solid `<Button color="error">` for the committed action, `variant="secondary"`/`variant="tertiary"` + `color="error"` for confirm-step or row-level actions, `variant="link" color="error"` inline.
- ✅ Reach for `render={<a href />}` (or a router `Link`) when the control navigates, instead of `onClick` + manual routing.
- ✅ Always pass `aria-label` with `iconOnly` (and with a tooltip-less `ButtonUtility`).
- ✅ Use `loading` for async submits — it disables the button and prevents double-submits for free, and the width never jumps.
- ✅ Use `CloseButton` for dialogs/banners and `ButtonUtility` for dense card/tag/pagination affordances instead of restyling `Button`.
- ❌ Don't pass color/background utilities through `className` to recolor a button — pick the right `variant` + `color`.
- ❌ Don't nest interactive elements inside a Button or use it purely for layout.
- ❌ Don't simulate a disabled state by styling — use the `disabled` (or `loading`) prop so semantics stay correct.
- ❌ Don't stack multiple `primary` buttons competing in the same group.
