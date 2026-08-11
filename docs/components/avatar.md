# Avatar

> Displays a user image with automatic initials/icon fallback, seven fixed sizes, two shapes, and a single bottom-right indicator slot (presence dot · verified seal · custom badge · numeric count). Ships with `AvatarGroup` (stacked, with "+N" overflow), `AvatarLabelGroup` (avatar + title + subtitle), `AvatarProfilePhoto` (the larger 72 / 96 / 160px framed profile treatment), and `AvatarAddButton` (the dashed "add user" circle).

- **Status:** ready
- **Primitive:** Base UI Avatar (`Avatar.Root`, `Avatar.Image`, `Avatar.Fallback`) — best-in-slot: it tracks image `loading | loaded | error` status and swaps to the fallback with a flicker-free `delay`, so we never reimplement load detection. `AvatarGroup` / `AvatarLabelGroup` are pure styled compositions; `AvatarAddButton` is a native `<button>` wrapped in our Tooltip.
- **Import:** `import { Avatar, AvatarGroup, AvatarLabelGroup, AvatarProfilePhoto, AvatarAddButton } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

We expose **flat components** (no compound API). Internally `<Avatar>` composes the Base UI parts plus our contrast treatment and indicator slot:

```
<Avatar>                          ← Base UI Avatar.Root (+ optional `border` frame ring/padding)
 └─ inner content circle
     ├─ Avatar.Image   (Base UI)  ← <img>, shown once src loads
     ├─ Avatar.Fallback (Base UI) ← initials (from name) | placeholderIcon | placeholder | default user icon
     └─ ContrastBorder            ← hairline dark outline + masked white gloss (gloss only over a LOADED image, sm+)
 └─ indicator slot (bottom-right) ← ONE of: badge > verified > status > count

<AvatarGroup>                     ← <ul role="list">, overlapping <li>s + optional "+N" tile
                                     (a Base UI Popover revealing the hidden avatars when they exist)
<AvatarLabelGroup>                ← <Avatar border …> + title + optional subtitle
<AvatarProfilePhoto>              ← page-bg frame ring + padded inner photo circle (shadow at md/lg)
<AvatarAddButton>                 ← dashed circular <button> + tooltip
```

The consumer never wires `Image`/`Fallback` themselves — passing `src`/`name` is enough.

## Usage

```tsx
import { Avatar, AvatarGroup, AvatarAddButton } from "jenosize-ui";

export function Example() {
  return (
    <div className="flex items-center gap-4">
      {/* image avatar with online dot */}
      <Avatar src="/users/ada.jpg" name="Ada Lovelace" status="online" />

      {/* initials fallback with the outer border frame */}
      <Avatar name="Grace Hopper" size="lg" border />

      {/* notification count */}
      <Avatar src="/users/alan.jpg" name="Alan Turing" count={3} />

      {/* team stack + add member */}
      <AvatarGroup aria-label="Project members" max={4} spacing="tight">
        <Avatar src="/users/ada.jpg" name="Ada Lovelace" />
        <Avatar name="Grace Hopper" />
        <Avatar src="/users/alan.jpg" name="Alan Turing" />
        <Avatar name="Katherine Johnson" />
        <Avatar name="Annie Easley" />
      </AvatarGroup>
      <AvatarAddButton title="Add member" onClick={openInvite} />
    </div>
  );
}
```

## Props

### `<Avatar>`

| Prop              | Type                                                     | Default         | Description                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------- | -------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src`             | `string`                                                 | `undefined`     | Image URL. When omitted or it fails to load, the fallback renders.                                                                                                                                                                                                                                                                                                                                                             |
| `alt`             | `string`                                                 | value of `name` | Alt text for the `<img>`. Falls back to `name`. Pass an explicit empty string (`alt=""`) for a purely decorative image. When `name`, `src`, and `alt` are all omitted the avatar is decorative with no accessible name.                                                                                                                                                                                                        |
| `name`            | `string`                                                 | `undefined`     | Person's name. Drives the derived **initials** (up to 2 letters, uppercased) and the root `aria-label`.                                                                                                                                                                                                                                                                                                                        |
| `size`            | `"xxs" \| "xs" \| "sm" \| "md" \| "lg" \| "xl" \| "2xl"` | **`"md"`**      | Fixed pixel size of the avatar (see Variants).                                                                                                                                                                                                                                                                                                                                                                                 |
| `shape`           | `"circle" \| "square"`                                   | **`"circle"`**  | Outer corner radius.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `border`          | `boolean`                                                | `false`         | Outer hairline frame: a `ring-1` of `--color-border-secondary_alt` plus per-size inner padding (`p-px` xxs–md · `1.5px` lg · `p-0.5` xl/2xl). `AvatarLabelGroup` applies it automatically (Untitled UI's `border`).                                                                                                                                                                                                            |
| `status`          | `"online" \| "offline"`                                  | `undefined`     | Presence dot in the bottom-right slot. Hidden when `verified` or `badge` is set.                                                                                                                                                                                                                                                                                                                                               |
| `verified`        | `boolean`                                                | `false`         | Untitled UI's scalloped verification **seal** in the bottom-right slot, filled with `--color-utility-blue-500` (a conventional "verified blue" — not the brand purple). Wins over `status`/`count`; hidden when `badge` is set.                                                                                                                                                                                                |
| `count`           | `number`                                                 | `undefined`     | Numeric badge on `--color-bg-error-solid`, bottom-right — shares the verified/badge slot geometry (per-size box + page-bg cutout ring), so it sits and scales like the other indicators. **Lowest priority** — any of `badge`/`verified`/`status` wins.                                                                                                                                                                        |
| `placeholderIcon` | `ReactNode`                                              | `<UserIcon />`  | Overrides the default icon fallback (shown when there is no image **and** no initials). Auto-sized to the avatar's icon box; forced `aria-hidden`.                                                                                                                                                                                                                                                                             |
| `placeholder`     | `ReactNode`                                              | `undefined`     | Free-form fallback node — replaces the **entire** fallback content. Lowest fallback priority (initials and `placeholderIcon` win). Renders as-is; the node controls its own look.                                                                                                                                                                                                                                              |
| `badge`           | `ReactNode`                                              | `undefined`     | Custom node (e.g. a company logo) in the bottom-right slot. **Highest priority** — wins over `verified`/`status`/`count`. The slot only positions + clips (circle) + contrast-rings it; **the node fully controls its own background/fill**. `aria-hidden`.                                                                                                                                                                    |
| `focusable`       | `boolean`                                                | `false`         | Draws the focus-visible outline on the avatar itself (`outline-2` + 2px offset, `--color-focus-ring`) when a wrapping link/button marked `group` is focused — for clickable avatars.                                                                                                                                                                                                                                           |
| `imageProps`      | `Omit<ComponentPropsWithoutRef<"img">, "src" \| "alt">`  | `undefined`     | Extra attributes spread onto the underlying `<img>` — e.g. `loading="lazy"`, `decoding`, `sizes`, `referrerPolicy`, `crossOrigin`, `fetchPriority`. For lazy-loading and image-CDN needs; `className` is merged. **`src`/`alt` are excluded**: they have dedicated props that also drive the fallback wiring, so a second channel for the same thing would just quietly lose ([type-safety policy](../type-safety-policy.md)). |
| `className`       | `string`                                                 | `undefined`     | **Layout/spacing only** (margins, positioning), merged via `cn()`. Not for restyling internals.                                                                                                                                                                                                                                                                                                                                |

> **One** bottom-right indicator slot, mutually exclusive with precedence `badge` > `verified` > `status` > `count`. Indicators are intended for `sm`+ (below that the slot is < ~10px).

### `<AvatarGroup>`

| Prop         | Type                                                     | Default        | Description                                                                                                                                                                                                                                                                                             |
| ------------ | -------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `max`        | `number`                                                 | all            | Visible avatars before the rest collapse into a "+N" tile. `max ≥ children` → no tile.                                                                                                                                                                                                                  |
| `total`      | `number`                                                 | `undefined`    | Total people represented, when it exceeds the avatars passed as children (so 4 loaded avatars can read "+196"). `+N` = `total − visible`. If `total` overflows past the children, the "+N" tile is static (nothing hidden to reveal).                                                                   |
| `size`       | `"xxs" \| "xs" \| "sm" \| "md" \| "lg" \| "xl" \| "2xl"` | **`"md"`**     | Size injected into every child avatar and the "+N" tile (overrides each child's own `size`).                                                                                                                                                                                                            |
| `shape`      | `"circle" \| "square"`                                   | **`"circle"`** | Shape injected into every child avatar and the "+N" tile.                                                                                                                                                                                                                                               |
| `spacing`    | `"normal" \| "tight"`                                    | **`"normal"`** | Overlap amount between stacked avatars (≈ box×0.3 normal / box×0.45 tight).                                                                                                                                                                                                                             |
| `aria-label` | `string`                                                 | `undefined`    | Accessible name for the list (e.g. "Project members"). Dev-warned when missing.                                                                                                                                                                                                                         |
| `onReveal`   | `() => void`                                             | `undefined`    | Fires when the "+N" tile opens. Wire it for **server-side lazy reveal**: render only the first page of avatars as children, set `total` to the real group size, then fetch the rest on open and feed them back as children. Providing it makes the "+N" interactive even with nothing loaded behind it. |
| `revealing`  | `boolean`                                                | `false`        | Show a loading skeleton inside the reveal popover — keep it `true` while `onReveal` is fetching.                                                                                                                                                                                                        |
| `children`   | `ReactNode`                                              | —              | `<Avatar>` elements.                                                                                                                                                                                                                                                                                    |
| `labels`     | `AvatarLabels`                                           | —              | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                                                                                                                                                     |
| `className`  | `string`                                                 | `undefined`    | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                             |

### `<AvatarLabelGroup>`

| Prop              | Type                                                    | Default        | Description                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src` / `alt`     | `string`                                                | `undefined`    | Avatar image URL / alt (alt defaults to `title` when it's a string).                                                                                                                                                                                                                                                                                  |
| `title`           | `ReactNode` (required)                                  | —              | Primary line. When a string, it also drives the avatar's initials + accessible name. **Wraps** (never truncates).                                                                                                                                                                                                                                     |
| `subtitle`        | `ReactNode`                                             | `undefined`    | Secondary line (e.g. email or @handle). **Truncates** with an ellipsis.                                                                                                                                                                                                                                                                               |
| `size`            | `"sm" \| "md" \| "lg"`                                  | **`"md"`**     | Avatar size + text scale (sm: `text-sm`/`text-xs` · md: `text-sm`/`text-sm` · lg: `text-md`/`text-md`).                                                                                                                                                                                                                                               |
| `shape`           | `"circle" \| "square"`                                  | **`"circle"`** | Avatar shape.                                                                                                                                                                                                                                                                                                                                         |
| `status`          | `"online" \| "offline"`                                 | `undefined`    | Presence dot on the avatar.                                                                                                                                                                                                                                                                                                                           |
| `verified`        | `boolean`                                               | `false`        | Verified seal on the avatar.                                                                                                                                                                                                                                                                                                                          |
| `placeholderIcon` | `ReactNode`                                             | `undefined`    | Override the avatar's icon fallback.                                                                                                                                                                                                                                                                                                                  |
| `imageProps`      | `Omit<ComponentPropsWithoutRef<"img">, "src" \| "alt">` | `undefined`    | Extra attributes forwarded to the inner `<Avatar>`'s `<img>` (e.g. `loading="lazy"`, `decoding`).                                                                                                                                                                                                                                                     |
| `loading`         | `boolean`                                               | `false`        | Draw the placeholder instead of the person — same box, same two line heights, same gaps, so nothing moves when the data lands. Renders `<Skeleton>`. **Both** lines always draw, even without a `subtitle`: while loading the caller usually has neither value, so mirroring `subtitle != null` would draw one line and jump when the second arrives. |
| `className`       | `string`                                                | `undefined`    | **Layout/spacing only** (margin, width for truncation), merged via `cn()`.                                                                                                                                                                                                                                                                            |

The inner avatar **always** wears the `border` frame (Untitled UI renders every label-group avatar with `border`).

### `<AvatarProfilePhoto>`

| Prop                                                                | Type                                                    | Default        | Description                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src` / `alt` / `name`                                              | `string`                                                | `undefined`    | Same contract as `<Avatar>`.                                                                                                                                                                                                                                                                                                         |
| `size`                                                              | `"sm" \| "md" \| "lg"`                                  | **`"md"`**     | Box: sm 72px · md 96px · lg 160px (profile-only scale).                                                                                                                                                                                                                                                                              |
| `shape`                                                             | `"circle" \| "square"`                                  | **`"circle"`** | `square` (16px corners) is a house extension — UUI is circle-only.                                                                                                                                                                                                                                                                   |
| `status` / `verified` / `badge` / `placeholderIcon` / `placeholder` | —                                                       | —              | Same contract as `<Avatar>` (no `count` — profile photos don't count).                                                                                                                                                                                                                                                               |
| `imageProps`                                                        | `Omit<ComponentPropsWithoutRef<"img">, "src" \| "alt">` | `undefined`    | Same contract as `<Avatar>` — extra `<img>` attributes for lazy-loading / image-CDN needs.                                                                                                                                                                                                                                           |
| `loading`                                                           | `boolean`                                               | `false`        | Draw the placeholder instead of the photo — the same outer box at the same `size`/`shape`. Renders `<Skeleton>`. It replaces the whole two-layer frame rather than filling the inner circle: the hairline, gloss and shadow are the PHOTO's treatment, and around a grey disc they read as a broken image rather than a pending one. |
| `className`                                                         | `string`                                                | `undefined`    | **Layout/spacing only**, merged via `cn()`.                                                                                                                                                                                                                                                                                          |

### `<AvatarAddButton>`

Extends `React.ComponentPropsWithoutRef<"button">` (minus `className`/`children`/`title`).

| Prop        | Type                   | Default      | Description                                                         |
| ----------- | ---------------------- | ------------ | ------------------------------------------------------------------- |
| `size`      | `"xs" \| "sm" \| "md"` | **`"md"`**   | Circle diameter matching the sibling avatar boxes (24 / 32 / 40px). |
| `title`     | `string`               | `"Add user"` | Accessible name (`aria-label`) **and** tooltip label.               |
| `className` | `string`               | `undefined`  | **Layout/spacing only**, merged via `cn()`.                         |

## Variants

Avatar sizing is its own non-interactive convention (the interactive `sm/md/lg` control constants do **not** apply here).

**`size`** — `xxs` · `xs` · `sm` · **`md`** · `lg` · `xl` · `2xl`

| value    | box              | initials text       | icon | status dot        | badge slot        |
| -------- | ---------------- | ------------------- | ---- | ----------------- | ----------------- |
| `xxs`    | `size-4` (16px)  | — (icon only)       | 10px | `size-1` (4px)    | `size-2` (8px)    |
| `xs`     | `size-6` (24px)  | `--text-xs`         | 16px | `size-1.5` (6px)  | `size-2.5` (10px) |
| `sm`     | `size-8` (32px)  | `--text-sm`         | 20px | `size-2` (8px)    | `size-3` (12px)   |
| **`md`** | `size-10` (40px) | `--text-md`         | 24px | `size-2.5` (10px) | `size-3.5` (14px) |
| `lg`     | `size-12` (48px) | `--text-lg`         | 28px | `size-3` (12px)   | `size-4` (16px)   |
| `xl`     | `size-14` (56px) | `--text-xl`         | 32px | `size-3.5` (14px) | `size-4.5` (18px) |
| `2xl`    | `size-16` (64px) | `--text-display-xs` | 32px | `size-4` (16px)   | `size-5` (20px)   |

The status dot, verified seal, and custom badge share one bottom-right slot; the dot and badge wear a constant `ring-[1.5px]` page-background cutout (the seal and the count badge draw none — UUI). The dot uses the smaller "status dot" size; `verified`/`badge` use the "badge slot" size; `count` is a fixed 14px.

At `xxs` (16px) there is no legible room for two-letter initials, so the avatar always shows the icon — but the accessible name (`role="img"` + `aria-label`) is preserved when `name` is set.

**`shape`** — **`circle`** | `square`

- `circle`: corner radius `rounded-full`.
- `square`: corner radius `rounded-md` (6px) (6px — UUI's un-overridden `rounded-lg`); never hard 0px corners. `AvatarProfilePhoto` square uses `rounded-2xl` (16px) (house extension).

**`status`** — `online` | `offline` (default: none)

- `online`: dot filled with `--color-fg-success-secondary` (success-500) + Untitled UI's skeuomorphic sheen (three stacked radial white-alpha gradients + a top reflection ellipse — pure white alphas, theme-agnostic).
- `offline`: same treatment on `--color-border-primary` (light neutral).
- Dot always wears a `1.5px` ring of `--color-bg-primary` to separate it from the avatar edge.

**`border`** — `false` (default) | `true` — outer `ring-1` of `--color-border-secondary_alt` + per-size inner padding; the image/fallback shrinks into an inner circle so the ring reads as a frame.

**`AvatarProfilePhoto` size** — `sm` 72px · **`md`** 96px · `lg` 160px. Untitled UI's two-layer frame: root is a page-background (`--color-bg-primary`) circle with a `ring-1` `--color-border-secondary_alt` hairline and per-size padding (3 / 4 / 6px, widening to 4 / 5 / 7px around a fallback); the inner circle carries the photo, elevation (none / `shadow-xl` / `shadow-2xl`), and the contrast treatment (hairline `0.75px` + gloss `1.5px` at md/lg). Initials use the display scale: `--text-display-sm` (30/38) · `--text-display-md` (36/44) · `--text-display-xl` (60/72); the latter two carry −0.02em, `display-sm` is bare (tracking starts at 36px).

Initials font weight is fixed at `--font-weight-semibold`. Fallback surface is `--color-bg-tertiary`; initials use `--color-text-quaternary`; the fallback icon uses `--color-fg-quaternary`.

## States

Avatar is **non-interactive** by default — only image lifecycle states (driven by Base UI):

- **loading** — while `src` is fetching, the fallback (initials/icon on `--color-bg-tertiary`) is shown. A short fixed `delay` on the fallback prevents a flash when the image is cached and resolves instantly.
- **loaded** — `Avatar.Image` becomes visible and covers the fallback (`object-cover`). Only now does the white gloss render (and only at `sm`+) — it is gated on the image having actually **loaded**, mirroring UUI's `canShowImage`, so a broken `src` never shows a spurious gloss over initials.
- **error** — if `src` fails, the image stays hidden and the fallback persists (no broken-image glyph, no gloss).
- A hairline dark outline (`0.5px` `black/16`, inset) is drawn over the avatar in all states so light images/initials stay separated from the page background; the gloss is a top/bottom-masked `white/32` border.
- **focus-visible** (opt-in via `focusable`) — when a wrapping link/button marked `group` is focused, the avatar itself draws a 2px `--color-focus-ring` outline with a 2px transparent offset (the OUTSET focus convention).

`AvatarAddButton` is interactive: **hover** `--color-bg-secondary` surface + `--color-fg-quaternary_hover` icon; **focus-visible** 2px `--color-focus-ring` outline, 2px offset; **disabled** `opacity-50` + `cursor-not-allowed`; the tooltip shows its `title` on hover/focus.

## Tokens used

- `--color-bg-tertiary` — fallback surface (behind initials/icon); also the "+N" overflow tile
- `--color-text-quaternary` — initials text (+ "+N" tile text)
- `--color-fg-quaternary` — default fallback icon; `AvatarAddButton` icon (`-hover` on hover)
- `--color-border-secondary_alt` — `border` frame ring, profile-photo frame + placeholder ring
- `--color-bg-primary` — indicator cutout ring, group stack ring, profile frame surface, add-button surface
- `--color-bg-secondary` — add-button hover surface
- `--color-fg-success-secondary` — `online` dot fill
- `--color-border-primary` — `offline` dot fill; add-button dashed border
- `--color-utility-blue-500` — verified seal fill
- `--color-bg-error-solid` + `--color-fg-white` — `count` micro-badge
- `--color-focus-ring` — `focusable` / add-button focus outline
- `rounded-full` / `rounded-md` (6px) (square) / `rounded-2xl` (16px) (profile square)
- `--font-weight-semibold` — initials weight
- `--text-xs` … `--text-display-xs` — initials size per `size`; `--text-display-sm` / `--text-display-md` / `--text-display-xl` — profile-photo initials
- `--shadow-xl` / `--shadow-2xl` — profile photo elevation (md / lg)

## Accessibility

- **From the primitive (Base UI Avatar):** renders a semantic `<img>` for `Avatar.Image`, tracks `loading/loaded/error`, and only mounts the fallback when appropriate (with the de-flicker `delay`). The fallback is decorative markup, not announced as an image.
- **What we add:**
  - Root carries `role="img"` alongside `aria-label={name}` (when provided) so the initials/icon fallback is exposed as a named image — a bare `Avatar.Root` `<span>` is `role=generic`, on which `aria-label` is not reliably announced.
  - `alt` defaults to `name`; pass an explicit `alt=""` when the avatar is purely decorative.
  - The status dot is conveyed with a visually-hidden label ("Online" / "Offline") so the state isn't color-only; the dot itself is `aria-hidden`. `verified` adds a visually-hidden "Verified".
  - `AvatarGroup` renders a `<ul role="list">` named by `aria-label`; the "+N" tile is `role="img"` labeled "N more".
  - `AvatarAddButton` is a real `<button>` whose `title` doubles as `aria-label` and tooltip text.
  - `focusable` only draws the ring — the wrapping link/button (marked `group`) owns focus and the accessible name.

## Fixed by design (what we deliberately do NOT expose)

- **No compound/sub-component API** — no `Avatar.Image` / `Avatar.Fallback` exports; each family member is one flat component.
- **No polymorphic `as` / Base UI `render` prop** — the root elements are fixed.
- **Fallback precedence is fixed** — initials (from `name`) > `placeholderIcon` > `placeholder` > default user icon; no reordering knob.
- **No custom colors** — fallback/initials/status/count palettes are token-locked; no `color`/`tone` prop.
- **No arbitrary sizes** — only the enum sizes; no numeric `size`/`width`.
- **No presence states beyond `online`/`offline`** — no `busy`/`away` or dot-position/dot-color knobs. Verification is the boolean `verified`; the `count` badge is always error-red bottom-right.
- **Not a button/link itself** — `focusable` only paints the focus ring; interactivity always comes from a wrapping link/button (marked `group`).
- **`AvatarGroup` injects `size`/`shape`** into its children — per-child size mixing is not supported.
- **`className` is layout-only** — merged via `cn()`; it must not restyle internals (surface, ring, radius, text).

## Do / Don't

- ✅ Pass `name` even when you pass `src` — it powers the `aria-label` and the initials fallback if the image breaks.
- ✅ Use `status` only for real presence; pair it with the auto visually-hidden label.
- ✅ Wrap a clickable avatar in a `group`-marked button/link and set `focusable` — don't fake a focus ring with `className`.
- ✅ Give every `AvatarGroup` an `aria-label` ("Project members").
- ❌ Don't hardcode hex/oklch or override the fallback surface, ring, or initials color.
- ❌ Don't fake other sizes/shapes with `className` (`h-20`, `rounded-none`) — extend the enums instead.
- ❌ Don't build avatar stacks by absolutely positioning multiple `<Avatar>`s — use `<AvatarGroup>` (it handles overlap, the contrast ring, and the "+N" overflow tile).
- ❌ Don't rely on the status dot's color alone to convey presence.
- ❌ Don't put `count` and `status` on the same avatar expecting both — the slot renders exactly one indicator.
