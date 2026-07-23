# Badge

> Small non-interactive status/label chip: 11-color palette (5 feedback + 6 categorical), four fill styles (subtle / solid / outline / modern), two shapes (chip / pill), three sizes, optional dot, leading icon or 16px image, trailing icon, icon-only mode, and dismiss button. `BadgeGroup` adds Untitled UI's badge-in-badge announcement pill.

- **Status:** ready
- **Primitive:** none — pure styled `<span>`. A badge is non-interactive status/label text; it needs no behavior, focus management, or ARIA wiring, so a headless primitive would add weight without value. The only interactive affordance (dismiss) is a native `<button>` we add directly. `BadgeGroup` is a styled `<div>`.
- **Import:** `import { Badge, BadgeGroup } from "jenosizeui"`
- **Peer deps:** none extra (the optional `leadingIcon` is a caller-supplied `ReactNode`)

## Anatomy

A single styled `<span>`. The leading dot/icon/image and the trailing icon + dismiss button are internal, conditionally rendered parts. `BadgeGroup` is a separate exported sub-component (same folder, re-exported from `Badge.tsx`).

```
Badge                 (styled <span>, non-interactive)
 ├─ Dot | Icon | Image (optional leading decoration, aria-hidden / alt="")
 ├─ {children}         (label text; omit with leadingIcon for an icon-only chip)
 ├─ TrailingIcon       (optional, aria-hidden)
 └─ Dismiss            (optional trailing native <button>, rendered only when onDismiss is set)

BadgeGroup            (styled <div>, Untitled UI "badge group" announcement pill)
 ├─ Addon              (inner sub-badge <span>: [halo dot on modern] + [iconLeading] + addonText)
 ├─ {children}         (the message)
 └─ IconTrailing       (arrow, default ArrowRight, aria-hidden)
```

## Usage

```tsx
import { Badge, BadgeGroup } from "jenosizeui";
import { ArrowUp, Check, Plus } from "lucide-react"; // any icon: a ReactNode

export function Example() {
  return (
    <div className="flex items-center gap-2">
      <Badge>Label</Badge>
      <Badge color="success" dot>
        Active
      </Badge>
      <Badge color="success" shape="pill" trailingIcon={<ArrowUp />}>
        12%
      </Badge>
      <Badge color="brand" leadingIcon={<Plus />} /> {/* icon-only square chip */}
      <Badge shape="pill" imageSrc="/avatars/olivia.jpg">
        Olivia Rhye
      </Badge>
      <Badge color="error" onDismiss={() => removeFilter()} dismissLabel="Remove status filter">
        Status
      </Badge>
      <BadgeGroup color="brand" addonText="New feature">
        Check out the team dashboard
      </BadgeGroup>
    </div>
  );
}
```

## Props

### `<Badge>`

| Prop           | Type                                                                                                                                             | Default     | Description                                                                                                                                                                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color`        | feedback `"gray" \| "brand" \| "success" \| "warning" \| "error"` + categorical `"blue" \| "indigo" \| "purple" \| "pink" \| "orange" \| "teal"` | `"gray"`    | Semantic palette. Drives fill, text, ring, and dot color via the token matrix in [Variants](#variants). Categorical colors are **soft-only** (`subtle`/`modern`).                                                                                                                                                                                                         |
| `variant`      | `"subtle" \| "solid" \| "outline" \| "modern"`                                                                                                   | `"subtle"`  | Fill style. `subtle` = soft tinted surface with a 1px inset hairline ring; `solid` = filled; `outline` = transparent with a 1px border; `modern` = neutral chip + `shadow-xs`, color on the dot/icon only.                                                                                                                                                                |
| `shape`        | `"badge" \| "pill"`                                                                                                                              | `"badge"`   | Corner treatment. `badge` = rounded chip (`--radius-sm`, 6px; `--radius-md`, 8px at `size="lg"`); `pill` = fully rounded (`rounded-full`, Untitled UI's signature badge shape).                                                                                                                                                                                           |
| `size`         | `"sm" \| "md" \| "lg"`                                                                                                                           | `"md"`      | Three fixed sizes. `sm` = `--text-xs`; `md` = `--text-sm`; `lg` = `--text-sm` with taller `py-1` padding. Horizontal padding is slot-aware (see [size](#size--sm--md--lg)).                                                                                                                                                                                               |
| `dot`          | `boolean`                                                                                                                                        | `false`     | Leading status dot — Untitled UI's constant 8×8 Dot SVG (5px visual circle) at **every** size — in the palette's saturated `-500` accent (`subtle`/`modern`) or the text color. Ignored if `leadingIcon` or `imageSrc` is set.                                                                                                                                            |
| `leadingIcon`  | `ReactNode`                                                                                                                                      | `—`         | Optional leading icon. Auto-sized to 12px at every size (bold 3px stroke) and tinted to the `-500` accent (`subtle`/`modern`) or the text color; forced `aria-hidden`. With no `children`, the badge collapses to an **icon-only square chip** (UUI BadgeIcon).                                                                                                           |
| `imageSrc`     | `string`                                                                                                                                         | `—`         | Leading 16px round image (avatar / country flag) hugging the left edge — Untitled UI's BadgeWithImage/BadgeWithFlag slot. Ignored if `leadingIcon` is set.                                                                                                                                                                                                                |
| `imageAlt`     | `string`                                                                                                                                         | `""`        | Alt text for `imageSrc`. Defaults to empty (decorative — screen readers announce only the label).                                                                                                                                                                                                                                                                         |
| `trailingIcon` | `ReactNode`                                                                                                                                      | `—`         | Optional trailing icon (mirrors `leadingIcon`, tightening the right edge); auto-sized to 12px, tinted to the accent, forced `aria-hidden`. Renders before the dismiss button when both are set.                                                                                                                                                                           |
| `wrap`         | `boolean`                                                                                                                                        | `false`     | Allow the label to **wrap onto multiple lines** (for unpredictable / user-generated text). When wrapping, the leading dot/icon and trailing icon/dismiss button stay **vertically centered** against the whole badge. Needs a bounded width (`max-w-*` in `className`, or a constrained parent). Mutually exclusive with `truncate` (wins; combining logs a dev warning). |
| `truncate`     | `boolean`                                                                                                                                        | `false`     | Keep the label on a **single line and truncate it with an ellipsis** when it exceeds the badge's width — the fixed-width-cell counterpart to `wrap`. Needs a bounded width (`max-w-*` in `className`, or a constrained parent); with none it never triggers.                                                                                                              |
| `onDismiss`    | `() => void`                                                                                                                                     | `—`         | When provided, renders a trailing dismiss `<button>` that calls this on click/Enter/Space.                                                                                                                                                                                                                                                                                |
| `dismissLabel` | `string`                                                                                                                                         | `"Dismiss"` | Accessible label (`aria-label`) for the dismiss button. Only used when `onDismiss` is set.                                                                                                                                                                                                                                                                                |
| `children`     | `ReactNode`                                                                                                                                      | `—`         | The label. Keep it short (1–3 words). Omit it with `leadingIcon` for the icon-only chip.                                                                                                                                                                                                                                                                                  |
| `className`    | `string`                                                                                                                                         | `—`         | **Layout/spacing only** (margin, alignment, order). Merged via `cn()`. Never use it to restyle internals (color, padding, radius, font).                                                                                                                                                                                                                                  |

### `<BadgeGroup>`

Untitled UI's "badge group" announcement pill — a badge nested in a badge ("New feature | Check out the team dashboard →").

| Prop           | Type                                                     | Default     | Description                                                                                                                     |
| -------------- | -------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `addonText`    | `string` (required)                                      | `—`         | The inner sub-badge's text (the highlighted part).                                                                              |
| `color`        | `"gray" \| "brand" \| "success" \| "warning" \| "error"` | `"brand"`   | Feedback palette only. Colors the `light` theme's surfaces / the `modern` theme's halo dot.                                     |
| `theme`        | `"light" \| "modern"`                                    | `"light"`   | `light` = tinted pill-in-pill; `modern` = neutral 10px-radius card + colored halo dot (a `-500` dot with a 3px `-100` outline). |
| `size`         | `"md" \| "lg"`                                           | `"md"`      | `md` = `--text-xs`; `lg` = `--text-sm`.                                                                                         |
| `align`        | `"leading" \| "trailing"`                                | `"leading"` | Whether the sub-badge leads (arrow rides the message, 16px) or trails (arrow rides the sub-badge, 12px/3px stroke).             |
| `iconLeading`  | `ReactNode`                                              | `—`         | Decorative 12px icon **inside the addon, before `addonText`** (e.g. a sparkle). Tinted like the trailing arrow; `aria-hidden`.  |
| `iconTrailing` | `ReactNode \| null`                                      | ArrowRight  | Trailing arrow icon. Pass `null` to hide.                                                                                       |
| `children`     | `ReactNode`                                              | `—`         | The outer message text.                                                                                                         |
| `className`    | `string`                                                 | `—`         | **Layout/spacing only**, merged via `cn()`.                                                                                     |

## Variants

Fixed axes: **color**, **variant**, **shape**, **size**. Defaults in **bold**.

### color — **`gray`** · `brand` · `success` · `warning` · `error` · `blue` · `indigo` · `purple` · `pink` · `orange` · `teal`

Two families: the 5 **feedback** colors (available in every variant) and the 6 **categorical** (utility) colors — `blue`/`indigo`/`purple`/`pink`/`orange`/`teal` — for non-status labelling (channels, topics, tags). Categorical colors are **soft-only**: they render on `subtle`/`modern`; pairing one with `solid`/`outline` logs a dev warning and falls back to `subtle`. The leading dot/icon takes the saturated `-500` accent on soft variants and the text color on `solid`/`outline`.

### variant — **`subtle`** · `solid` · `outline` · `modern`

**subtle** consumes the badge-grade `utility-*` triplet for **all 11 colors** (Untitled UI's `bg -50 / text -700 / ring -200`; dark: 24 % soft mix / `-300` / 40 % border mix, gray on the neutral ladder):

`bg --color-utility-{c}-soft` / `text --color-utility-{c}-fg` / `ring --color-utility-{c}-border`

`solid` and `outline` are house extensions (UUI ships neither) and stay feedback-only:

| color    | solid (bg / fg)                                    | outline (border / fg)                       |
| -------- | -------------------------------------------------- | ------------------------------------------- |
| **gray** | `--color-bg-neutral-solid` / `--color-fg-on-brand` | `--color-border-strong` / `--color-fg`      |
| brand    | `--color-bg-brand` / `--color-fg-on-brand`         | `--color-border-brand` / `--color-fg-brand` |
| success  | `--color-bg-success-solid` / `--color-fg-on-brand` | `--color-fg-success` / `--color-fg-success` |
| warning  | `--color-bg-warning-solid` / `--color-fg-on-brand` | `--color-fg-warning` / `--color-fg-warning` |
| error    | `--color-bg-error` / `--color-fg-on-brand`         | `--color-fg-error` / `--color-fg-error`     |

- **subtle** — tinted surface + a 1px **inset hairline ring** at the pale `-200` stop (Untitled UI's soft-badge signature). **outline** — transparent background + 1px border. **solid** — filled, no border; maps to semantic `*-solid` roles only — **no raw ramp stops**. **modern** — a neutral chip for every color (`--color-bg` surface + a `--color-border-strong` (gray-300) hairline ring + `shadow-xs`), where only the leading dot/icon carries the palette accent; the label text stays `--color-fg-secondary`.

### dot / icon accent

The leading dot/icon takes `--color-utility-{c}-accent` — the saturated `-500` stop in **both** light and dark (UUI keeps the addon at `-500` in dark mode) — on `subtle`/`modern`. On `solid`/`outline` the dot/icon inherit the badge text color (`currentColor`). The dot itself is Untitled UI's foundations Dot: a constant 8×8 SVG with a 2.5-radius circle (5px visual dot) at every badge size.

### size — `sm` · **`md`** · `lg`

| size     | text        | py     | gap (dot / icon) | dot     | icon | chip radius   | icon-only pad |
| -------- | ----------- | ------ | ---------------- | ------- | ---- | ------------- | ------------- |
| `sm`     | `--text-xs` | py-0.5 | gap-1 / gap-0.5  | 8px SVG | 12px | `--radius-sm` | p-1.25        |
| **`md`** | `--text-sm` | py-0.5 | gap-1.5 / gap-1  | 8px SVG | 12px | `--radius-sm` | p-1.5         |
| `lg`     | `--text-sm` | py-1   | gap-1.5 / gap-1  | 8px SVG | 12px | `--radius-md` | p-2           |

Horizontal padding is **slot-aware** (Untitled UI): a leading dot/icon/image tightens the left edge; a trailing icon or dismiss button tightens the right. Plain chip = `px-1.5/2/2.5` (sm/md/lg); plain pill = `px-2/2.5/3`; images hug closer (`pl-0.75/1/1.5` on the pill); slot combinations shift `pl`/`pr` by a step. A `leadingIcon` with no label collapses to the icon-only square pad. Font weight is `--font-weight-medium` at every size; the icon is a constant 12px, the dot a constant 8×8 SVG.

### shape — **`badge`** · `pill`

- **`badge`** (default) — a rounded chip at `--radius-sm` (6px — Untitled UI's un-overridden Tailwind `rounded-md`), stepping up to `--radius-md` (8px, UUI's lg `rounded-lg`) at `size="lg"`.
- **`pill`** — fully rounded (`rounded-full`), Untitled UI's signature badge shape. Use it for status/label chips that should read as soft pills; the chip `badge` shape suits denser, more tabular contexts.

Shape is orthogonal to `color`, `variant`, and `size`.

## States

The badge body is **non-interactive** — it has no hover, focus, active, disabled, or selected state. Only the optional dismiss button is interactive (Untitled UI's `addonButton` recipe):

- **dismiss · resting** — the × glyph sits one stop **lighter** than the label: `--color-utility-{c}-accent-muted` (`-400`; dark `-600`) on `subtle`/`modern`. On `solid`/`outline` it inherits `currentColor`.
- **dismiss · hover** — the glyph regains the `-500` accent (`--color-utility-{c}-accent`) over a `-100` wash (`--color-utility-{c}-soft-hover`; dark 32 % mix). `solid`/`outline` use a `currentColor/10` overlay instead. Motion is `transition duration-100 ease-linear` (UUI's snappy standard).
- **dismiss · focus-visible** — a 2px **CSS outline** in `--color-ring` with no offset (UUI's badge-button focus; not a box-shadow ring).
- **dismiss · active** — no pressed restyle (UUI ships none).
- **dismiss · radius** — matches the badge: `rounded-full` on `shape="pill"`, `rounded-[3px]` on the chip (Untitled UI).

`BadgeGroup` has a hover state on its root (`light`: soft `-100` wash via `--color-utility-{c}-soft-hover`; `modern`: `--color-bg-subtle`) since UUI treats it as a clickable announcement — wrap it in your own link/button for real interactivity.

## Tokens used

- Badge-grade utility layer (all 11 colors): `--color-utility-{c}-soft`, `--color-utility-{c}-fg`, `--color-utility-{c}-border`, `--color-utility-{c}-accent` (dot/icon, `-500` both modes), `--color-utility-{c}-accent-muted` + `--color-utility-{c}-soft-hover` (dismiss ×)
- Solid fills: `--color-bg-neutral-solid`, `--color-bg-brand`, `--color-bg-success-solid`, `--color-bg-warning-solid`, `--color-bg-error`, text `--color-fg-on-brand`
- Outline + modern: `--color-border-strong`, `--color-border-brand`, `--color-fg`, `--color-fg-secondary`, `--color-fg-brand`, `--color-fg-success/-warning/-error`, surface `--color-bg`, `--color-bg-subtle` (BadgeGroup modern hover)
- Focus outline: `--color-ring`
- Elevation: `--shadow-xs` (`modern`, BadgeGroup)
- Radius: `--radius-sm` (chip) / `--radius-md` (lg chip) / `rounded-full` (pill) / `rounded-[10px]` (BadgeGroup modern)
- Type: `--text-xs`, `--text-sm`, `--font-weight-medium`

## Accessibility

- **No primitive**, so there is nothing handled "for free" — we own everything below.
- The badge renders as a plain `<span>`; its label is read as ordinary inline text. No `role` is added by default (a badge is content, not a live region). If a caller needs live status announcements they should wrap the badge in their own `aria-live` region — we deliberately do not bake that in.
- The leading **dot** and **icons** are purely decorative and are always rendered `aria-hidden="true"`; the **image** defaults to `alt=""` (decorative) — pass `imageAlt` only when the image carries meaning the label doesn't.
- The **dismiss** control is a real `<button type="button">` with an explicit `aria-label` (from `dismissLabel`). It is keyboard-operable for free via native button semantics (Tab to focus, Enter/Space to activate) and shows a visible 2px `--color-ring` CSS outline on `focus-visible`.
- **Icon-only badges** have no text — they are decorative by default; don't use one as the sole carrier of status.
- `BadgeGroup` renders a `<div>` of plain text (dot/arrow are `aria-hidden`); wrap it in a link/button when it navigates.
- Color is never the only signal: status is expected to be reinforced by the label text (e.g. "Active", "Failed"), satisfying contrast/non-color-reliance guidance.

## Fixed by design (what we deliberately do NOT expose)

- **No polymorphic `as` prop** — always a `<span>` (BadgeGroup: a `<div>`); the dismiss control is always a `<button>`.
- **No arbitrary colors** — only the fixed 11-value `color` enum (5 feedback + 6 categorical); no arbitrary `bg`/`text`/`border` props. The categorical colors are **soft-only**: `solid`/`outline` accept the 5 feedback colors only, since there is no `utility-*-solid` token tier. Untitled UI's remaining accents (`slate`/`sky`, deep `blue`) are out of scope until those tokens are added.
- **Three sizes** (`sm`, `md`, `lg`) — no `xs`/`xl`.
- **Two shapes only** (`badge`, `pill`) — no per-corner control.
- **Leading slots are mutually exclusive** — precedence `leadingIcon` > `imageSrc` > `dot`; combining any two logs a dev warning.
- **Non-interactive body** — no `onClick`, `href`, or `as="a"` on the badge itself. For a clickable chip use `Button`; the only interactive affordance is the optional dismiss button. `BadgeGroup` styles a hover but ships no handler of its own — wrap it.
- **`className` is layout-only** (margin, alignment, order), merged via `cn()` — it must not override internal color, padding, radius, or font.

## Do / Don't

- ✅ Use `color` to convey status — `success`/`warning`/`error` for state, `gray` for neutral metadata, `brand` for emphasis.
- ✅ Keep `subtle` as the everyday default; reserve `solid` for a single high-emphasis badge.
- ✅ Keep labels to 1–3 words; pair a `dot` with status badges for an at-a-glance cue; use `trailingIcon` for metric trends (`12% ↑`).
- ✅ By default a label stays on **one line** (it overflows a too-narrow container rather than reflowing). For unavoidable long/unpredictable text, reach for `truncate` (ellipsis in a fixed-width cell/nav) or `wrap` (multi-line filter chips) with a bounding `max-w-*` — don't fight the default with `className` white-space overrides.
- ✅ Provide a clear `dismissLabel` (e.g. "Remove status filter") whenever `onDismiss` is used.
- ❌ Don't put links, menus, or other interactive content inside the badge body.
- ❌ Don't use `className` to recolor, repad, or reshape the badge — pick the right `variant`/`color`/`size` instead.
- ❌ Don't use a badge as a button — reach for `Button`.
- ❌ Don't combine leading slots (`dot`/`leadingIcon`/`imageSrc`), and don't rely on color alone to communicate meaning.
