# Badge

> Small non-interactive status/label chip: 6 semantic tones (neutral / brand / success / warning / error / info), three fill styles (subtle / solid / outline), two shapes (chip / pill), three sizes, optional dot, leading icon or 16px image, trailing icon, icon-only mode, and dismiss button. `BadgeGroup` adds Untitled UI's badge-in-badge announcement pill.

- **Status:** ready
- **Primitive:** none — pure styled `<span>`. A badge is non-interactive status/label text; it needs no behavior, focus management, or ARIA wiring, so a headless primitive would add weight without value. The only interactive affordance (dismiss) is a native `<button>` we add directly. `BadgeGroup` is a styled `<div>`.
- **Import:** `import { Badge, BadgeGroup } from "jenosizeui"`
- **Peer deps:** none extra (the optional `leading` is a caller-supplied `ReactNode`)

## Anatomy

A single styled `<span>`. The leading dot/icon/image and the trailing icon + dismiss button are internal, conditionally rendered parts. `BadgeGroup` is a separate exported sub-component (same folder, re-exported from `Badge.tsx`).

```
Badge                 (styled <span>, non-interactive)
 ├─ Dot | Icon | Image (leading: the DOT is the badge's own glyph → aria-hidden; a caller's
 │                      `leading` node is not hidden; Image defaults to alt="")
 ├─ {children}         (label text; omit with leading for an icon-only chip)
 ├─ trailing           (optional caller node — not hidden; see docs/slot-policy.md)
 └─ Dismiss            (optional trailing native <button>, rendered only when onDismiss is set)

BadgeGroup            (styled <div>, Untitled UI "badge group" announcement pill)
 ├─ Addon              (inner sub-badge <span>: [leading] + addonText)
 ├─ {children}         (the message)
 └─ trailing           (default ArrowRight = own glyph, aria-hidden; a caller's node is not hidden)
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
      <Badge color="success" shape="pill" trailing={<ArrowUp />}>
        12%
      </Badge>
      <Badge color="brand" leading={<Plus />} /> {/* icon-only square chip */}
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

| Prop           | Type                                                                  | Default     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color`        | `"neutral" \| "brand" \| "success" \| "warning" \| "error" \| "info"` | `"neutral"` | Semantic tone — one of the library's six. Drives fill, text, ring, and dot color via the token matrix in [Variants](#variants), and works in **every** variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `variant`      | `"subtle" \| "solid" \| "outline"`                                    | `"subtle"`  | Fill style. `subtle` = soft tinted surface with a 1px inset hairline ring; `solid` = filled; `outline` = plain surface + a 1px inset tone hairline (subtle minus the fill — at `color="neutral"` this is Untitled UI's "modern" chip). All three sit on the same `shadow-xs` plane.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `shape`        | `"badge" \| "pill"`                                                   | `"badge"`   | Corner treatment. `badge` = rounded chip (`rounded-md` (6px), 6px; `rounded-lg` (8px), 8px at `size="lg"`); `pill` = fully rounded (`rounded-full`, Untitled UI's signature badge shape).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `size`         | `"sm" \| "md" \| "lg"`                                                | `"md"`      | Three fixed sizes. `sm` = `--text-xs`; `md` = `--text-sm`; `lg` = `--text-sm` with taller `py-1` padding. Horizontal padding is slot-aware (see [size](#size--sm--md--lg)).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `dot`          | `boolean`                                                             | `false`     | Leading status dot — Untitled UI's constant 8×8 Dot SVG (5px visual circle) at **every** size — in the palette's saturated `-500` accent (`subtle`/`outline`) or the `solid` text color. Ignored if `leading` or `imageSrc` is set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `leading`      | `ReactNode`                                                           | `—`         | Optional leading icon. Auto-sized to 12px at every size (bold 3px stroke) and tinted to the `-500` accent (`subtle`/`outline`) or the `solid` text color. The node keeps its own a11y semantics — a slot never hides it (`docs/slot-policy.md`). With no `children`, the badge collapses to an **icon-only square chip** (UUI BadgeIcon).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `imageSrc`     | `string`                                                              | `—`         | Leading 16px round image (avatar / country flag) hugging the left edge — Untitled UI's BadgeWithImage/BadgeWithFlag slot. Ignored if `leading` is set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `imageAlt`     | `string`                                                              | `""`        | Alt text for `imageSrc`. Defaults to empty (decorative — screen readers announce only the label).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `trailing`     | `ReactNode`                                                           | `—`         | Optional trailing icon (mirrors `leading`, tightening the right edge); auto-sized to 12px, tinted to the accent; keeps its own a11y semantics (not hidden). Renders before the dismiss button when both are set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `overflow`     | `"truncate" \| "wrap" \| "visible"`                                   | `"visible"` | What the label does when it exceeds the chip's width. `truncate` clips to one line with an ellipsis; `wrap` flows onto multiple lines, **left-aligned** (the leading dot/icon and trailing icon/dismiss stay **vertically centered** against the whole badge). `truncate` needs a bounded width (`max-w-*` in `className`, or a constrained parent) — with none, the badge just sizes to its label and never clips; `wrap` needs none, since a shrink-to-fit chip already wraps against the space available to it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `seamless`     | `boolean`                                                             | `false`     | **Take the color _and the vertical box_ from the HOST** instead of `color`/`variant` — for a chip inside another control's slot (a tab's `trailing` count, a tag's count). The fill/hairline derive from the inherited text color (`bg-current/10` + `ring-current/20`), so the chip tracks whatever the host tints itself, including its active state. It also stops emitting `py-*`, so the chip can never be taller than the host's line: it floors to a square at that line box (18px at `sm`, 20px at `md`/`lg`) and takes `tabular-nums`. The **corner is not** taken from the host — `shape`'s own radius applies. The horizontal **scale** stays the caller's (`size`/`shape` at the call site), but a bare `shape="badge"` chip pads one step tighter (`px-1`/`px-1.25`/`px-1.5`) because that is Untitled UI's own tag-count span — which is what makes a one-digit count a true square; `shape="pill"` keeps the standalone padding, matching UUI's tab-count badge. `color`/`variant` are ignored (dev warning). See [seamless policy](../seamless-policy.md). |
| `onDismiss`    | `() => void`                                                          | `—`         | When provided, renders a trailing dismiss `<button>` that calls this on click/Enter/Space.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `dismissLabel` | `string`                                                              | `"Dismiss"` | Accessible label (`aria-label`) for the dismiss button. Only used when `onDismiss` is set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `children`     | `ReactNode`                                                           | `—`         | The label. Keep it short (1–3 words). Omit it with `leading` for the icon-only chip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `className`    | `string`                                                              | `—`         | **Layout/spacing only** (margin, alignment, order). Merged via `cn()`. Never use it to restyle internals (color, padding, radius, font).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

### `<BadgeGroup>`

Untitled UI's "badge group" announcement pill — a badge nested in a badge ("New feature | Check out the team dashboard →").

| Prop        | Type                                                                  | Default     | Description                                                                                                                                              |
| ----------- | --------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addonText` | `string` (required)                                                   | `—`         | The inner sub-badge's text (the highlighted part).                                                                                                       |
| `color`     | `"neutral" \| "brand" \| "success" \| "warning" \| "error" \| "info"` | `"brand"`   | One of the library's six semantic tones. Colors the outer pill's surface/ring/text and the trailing arrow.                                               |
| `size`      | `"md" \| "lg"`                                                        | `"md"`      | `md` = `--text-xs`; `lg` = `--text-sm`.                                                                                                                  |
| `align`     | `"leading" \| "trailing"`                                             | `"leading"` | Whether the sub-badge leads (arrow rides the message, 16px) or trails (arrow rides the sub-badge, 12px/3px stroke).                                      |
| `leading`   | `ReactNode`                                                           | `—`         | 12px icon **inside the addon, before `addonText`** (e.g. a sparkle). Tinted like the trailing arrow; the node keeps its own a11y semantics (not hidden). |
| `trailing`  | `ReactNode \| null`                                                   | ArrowRight  | Trailing arrow icon. Pass `null` to hide.                                                                                                                |
| `children`  | `ReactNode`                                                           | `—`         | The outer message text.                                                                                                                                  |
| `className` | `string`                                                              | `—`         | **Layout/spacing only**, merged via `cn()`.                                                                                                              |

## Variants

Fixed axes: **color**, **variant**, **shape**, **size**. Defaults in **bold**.

### color — **`neutral`** · `brand` · `success` · `warning` · `error` · `info`

The library's six semantic tones (`SemanticColor` in `src/lib/color.ts`), the single `color` axis shared with Button and Indicator. Every tone works in **every** variant (`subtle`/`solid`/`outline`) and **colors the box in every one of them** — there is no soft-only restriction and no dev-warning. `info` is the one blue tone (it aliases the old `blue` ramp in `theme.css`); there is no free-form / arbitrary color (the opinionated golden rule). The leading dot/icon takes the saturated `-500` accent on the two unfilled variants (`subtle`/`outline`) and the text color on `solid`.

### variant — **`subtle`** · `solid` · `outline`

**subtle** consumes the badge-grade `utility-*` triplet for **all 6 tones** (Untitled UI's `bg -50 / text -700 / ring -200`; dark: 24 % soft mix / `-300` / 40 % border mix, neutral on the gray ladder):

`bg --color-utility-{c}-soft` / `text --color-utility-{c}-fg` / `ring --color-utility-{c}-border`

`solid` and `outline` are house extensions (UUI ships neither by that name) and cover **all 6 tones** (from `src/lib/color.ts`'s `SOLID` / `OUTLINE` maps). Every `outline` cell also carries the `--color-bg-primary` surface:

| color       | solid (bg / fg)                                   | outline (ring / fg)                                       |
| ----------- | ------------------------------------------------- | --------------------------------------------------------- |
| **neutral** | `--color-bg-secondary-solid` / `--color-fg-white` | `--color-border-primary` / `--color-text-secondary`       |
| brand       | `--color-bg-brand-solid` / `--color-fg-white`     | `--color-utility-brand-200` / `--color-utility-brand-700` |
| success     | `--color-bg-success-solid` / `--color-fg-white`   | `--color-utility-green-200` / `--color-utility-green-700` |
| warning     | `--color-bg-warning-solid` / `--color-fg-white`   | `--color-utility-amber-200` / `--color-utility-amber-700` |
| error       | `--color-bg-error-solid` / `--color-fg-white`     | `--color-utility-red-200` / `--color-utility-red-700`     |
| info        | `--color-utility-blue-600` / `--color-fg-white`   | `--color-utility-blue-200` / `--color-utility-blue-700`   |

- **subtle** — tinted surface + a 1px **inset hairline ring** at the pale `-200` stop (Untitled UI's soft-badge signature). **outline** — the same chip **minus the fill**: a plain `--color-bg-primary` surface, the same `-200` hairline, the same `-700` label. **solid** — filled, no border; maps to semantic `*-solid` roles only — **no raw ramp stops**.
- **Every variant edges with `ring-1 ring-inset`, never `border`.** A border grows the border-box by 1px per side, so an `outline` badge used to render 2px taller and wider than the `subtle`/`solid` chips beside it in the same row. An inset ring paints inside the padding box, so all three now measure identically. Do not reintroduce `border` in `OUTLINE`.
- **Elevation is family-wide, not per-variant.** All three fills — plus **both** of `BadgeGroup`'s pills (the outer root and the nested addon sub-badge) — carry the same `--shadow-xs` the retired `modern` chip had (`ELEVATION` in `src/components/badge/shared.ts`), so a row that mixes fills sits on one plane. It is applied by the components rather than baked into the shared color maps, because `SOLID` is also Button's `primary` surface and already stacks `shadow-skeuomorphic`. **This is a deliberate deviation from Untitled UI**, which shadows only its `modern` type and leaves `pill-color`/`color` and the `light` badge group flat. `seamless` opts out — a count chip inside a host slot stays flat against it.

> **Retired: `variant="modern"`** (removed 2026-08-01). Untitled UI's third badge type — a neutral chip for every color, with the tone surviving only on the dot/icon — is now just `<Badge variant="outline">` at the default `neutral` tone: identical surface, identical `--color-border-primary` hairline, identical `shadow-xs` (which every variant has since adopted). It was dropped because it was the one variant whose `color` prop was **inert on the box**: `variant="modern" color="error"` rendered pixel-identically to `color="neutral"`, so a red status silently wasn't red unless a dot happened to be present. `outline` keeps the look and makes every tone mean something. (`BadgeGroup`'s matching `theme="modern"` — the neutral card with a halo dot — went with it; the group is always the tinted pill now.)

### dot / icon accent

The leading dot/icon takes `--color-utility-{c}-accent` — the saturated `-500` stop in **both** light and dark (UUI keeps the addon at `-500` in dark mode) — on the unfilled variants `subtle`/`outline`, which both sit on a light surface. On `solid` the dot/icon inherit the badge's white-on-fill text color (`currentColor`). The dot itself is Untitled UI's foundations Dot: a constant 8×8 SVG with a 2.5-radius circle (5px visual dot) at every badge size.

### size — `sm` · **`md`** · `lg`

| size     | text        | py     | height | min-w (floor) | gap (dot / icon) | dot     | icon | chip radius        | icon-only pad |
| -------- | ----------- | ------ | ------ | ------------- | ---------------- | ------- | ---- | ------------------ | ------------- |
| `sm`     | `--text-xs` | py-0.5 | 22px   | `min-w-5.5`   | gap-1 / gap-0.5  | 8px SVG | 12px | `rounded-md` (6px) | p-1.25        |
| **`md`** | `--text-sm` | py-0.5 | 24px   | `min-w-6`     | gap-1.5 / gap-1  | 8px SVG | 12px | `rounded-md` (6px) | p-1.5         |
| `lg`     | `--text-sm` | py-1   | 28px   | `min-w-7`     | gap-1.5 / gap-1  | 8px SVG | 12px | `rounded-lg` (8px) | p-2           |

Horizontal padding is **slot-aware** (Untitled UI): a leading dot/icon/image tightens the left edge; a trailing icon or dismiss button tightens the right. Plain chip = `px-1.5/2/2.5` (sm/md/lg); plain pill = `px-2/2.5/3`; images hug closer (`pl-0.75/1/1.5` on the pill); slot combinations shift `pl`/`pr` by a step. A `leading` with no label collapses to the icon-only square pad. Font weight is `--font-weight-medium` at every size; the icon is a constant 12px, the dot a constant 8×8 SVG.

**The width floor keeps a badge at least square** (`min-w-*` = that size's own height, paired with `justify-center`), so a one-character label — a count, an initial — can't render as a portrait sliver. It is a **deliberate deviation from Untitled UI**, which floors nothing. Two paths opt out: an **icon-only** chip (uniform padding already squares it, and a floor would make an 18px dot chip landscape) and a **bounded** one (any `overflow` but `visible` sets `min-w-0` precisely so the badge can shrink inside a `max-w-*` parent). A `seamless` chip floors to its **line box** instead (18/20/20px) — see [`seamless`](#props).

### shape — **`badge`** · `pill`

- **`badge`** (default) — a rounded chip at `rounded-md` (6px) (6px — Untitled UI's un-overridden Tailwind `rounded-lg`), stepping up to `rounded-lg` (8px) (8px, UUI's lg `rounded-lg`) at `size="lg"`.
- **`pill`** — fully rounded (`rounded-full`), Untitled UI's signature badge shape. Use it for status/label chips that should read as soft pills; the chip `badge` shape suits denser, more tabular contexts.

Shape is orthogonal to `color`, `variant`, `size`, **and `seamless`** — a chip in a host slot renders the same corner as a standalone badge of the same `shape`/`size`. (Until 2026-08-02 a `seamless` chip silently overrode `badge` to `rounded-[3px]`; one `shape` rendering two different corners is exactly the drift a closed union prevents.)

## States

The badge body is **non-interactive** — it has no hover, focus, active, disabled, or selected state. Only the optional dismiss button is interactive (Untitled UI's `addonButton` recipe):

- **dismiss · resting** — the × glyph sits one stop **lighter** than the label: `--color-utility-{c}-accent-muted` (`-400`; dark `-600`) on `subtle`/`outline`. On `solid` it inherits `currentColor`.
- **dismiss · hover** — the glyph regains the `-500` accent (`--color-utility-{c}-accent`) over a `-100` wash (`--color-utility-{c}-soft-hover`; dark 32 % mix). `solid` uses a `currentColor/10` overlay instead. Motion is `transition duration-100 ease-linear` (UUI's snappy standard).
- **dismiss · focus-visible** — a 2px **CSS outline** in `--color-focus-ring` with no offset (UUI's badge-button focus; not a box-shadow ring).
- **dismiss · active** — no pressed restyle (UUI ships none).
- **dismiss · radius** — `rounded-full` on `shape="pill"`; on the chip it is a tighter `rounded-[3px]` — Untitled UI's inner-button radius, deliberately smaller than the 6px chip it sits inside (the same value `tag/shared.ts` uses for its close button).

`BadgeGroup` has a hover state on its root (a soft `-100` wash via `--color-utility-{c}-soft-hover`) since UUI treats it as a clickable announcement — wrap it in your own link/button for real interactivity.

## Tokens used

- Badge-grade utility layer (all 6 tones): `--color-utility-{c}-soft`, `--color-utility-{c}-fg`, `--color-utility-{c}-border`, `--color-utility-{c}-accent` (dot/icon, `-500` both modes), `--color-utility-{c}-accent-muted` + `--color-utility-{c}-soft-hover` (dismiss ×)
- Solid fills: `--color-bg-secondary-solid`, `--color-bg-brand-solid`, `--color-bg-success-solid`, `--color-bg-warning-solid`, `--color-bg-error-solid`, `--color-utility-blue-600`, text `--color-fg-white`
- Outline: surface `--color-bg-primary` + the tone's `--color-utility-{c}-border` ring / `--color-utility-{c}-fg` label, with `--color-border-primary` + `--color-text-secondary` at `neutral`
- Focus outline: `--color-focus-ring`
- Elevation: `--shadow-xs` (every Badge variant + both BadgeGroup pills; `seamless` excepted)
- Radius: `rounded-md` (6px) (chip) / `rounded-lg` (8px) (lg chip) / `rounded-full` (pill and both BadgeGroup pills)
- Type: `--text-xs`, `--text-sm`, `--font-weight-medium`

## Accessibility

- **No primitive**, so there is nothing handled "for free" — we own everything below.
- The badge renders as a plain `<span>`; its label is read as ordinary inline text. No `role` is added to a **labelled** badge (it is content, not a live region — the one exception is the named slot-only form in the next bullet). If a caller needs live status announcements they should wrap the badge in their own `aria-live` region — we deliberately do not bake that in.
- **Named slot-only badges get `role="img"` automatically.** A badge with **no text label** (a dot-only status chip, an icon-only chip) that carries an `aria-label`/`aria-labelledby` renders with `role="img"`, because those attributes are **prohibited** on a role-less `<span>` (`role=generic` — axe `aria-prohibited-attr`) and the name would simply be dropped. Labelled badges keep the plain role-less span, and an unnamed slot-only chip stays decorative.
- The leading **dot** is the badge's OWN glyph, so it is always `aria-hidden="true"`; the **image** defaults to `alt=""` (decorative) — pass `imageAlt` only when the image carries meaning the label doesn't. A node the caller passes to `leading`/`trailing` is **not** hidden: the node owns its semantics (a bare `<svg>` is silent anyway, an `<Indicator>` hides itself, a count must be announced). See `docs/slot-policy.md`.
- The **dismiss** control is a real `<button type="button">` with an explicit `aria-label` (from `dismissLabel`). It is keyboard-operable for free via native button semantics (Tab to focus, Enter/Space to activate) and shows a visible 2px `--color-focus-ring` CSS outline on `focus-visible`.
- **Icon-only and dot-only badges** carry no text, so they are decorative by default: never let an **unnamed** one be the sole carrier of status. If the chip _is_ the status, name it (`<Badge dot aria-label="Active" />`) — that promotes it to `role="img"` and the name is announced.
- `BadgeGroup` renders a `<div>` of plain text (its own dot + the DEFAULT arrow are `aria-hidden`; a `trailing` node you pass is not); wrap it in a link/button when it navigates.
- Color is never the only signal: status is expected to be reinforced by the label text (e.g. "Active", "Failed"), satisfying contrast/non-color-reliance guidance.

## Fixed by design (what we deliberately do NOT expose)

- **No polymorphic `as` prop** — always a `<span>` (BadgeGroup: a `<div>`); the dismiss control is always a `<button>`.
- **No arbitrary colors** — only the fixed 6-value `color` enum (the library's semantic tones: `neutral`/`brand`/`success`/`warning`/`error`/`info`); no arbitrary `bg`/`text`/`border` props. Every tone works in every variant (`subtle`/`solid`/`outline`) and colors the box in all three. The old multi-hue palette (`blue`/`indigo`/`purple`/`pink`/`orange`/`teal`) was removed; `info` is the one blue tone (it aliases the old `blue` ramp).
- **Three sizes** (`sm`, `md`, `lg`) — no `xs`/`xl`.
- **Two shapes only** (`badge`, `pill`) — no per-corner control.
- **Leading slots are mutually exclusive** — precedence `leading` > `imageSrc` > `dot`; combining any two logs a dev warning.
- **Non-interactive body** — no `onClick`, `href`, or `as="a"` on the badge itself. For a clickable chip use `Button`; the only interactive affordance is the optional dismiss button. `BadgeGroup` styles a hover but ships no handler of its own — wrap it.
- **`className` is layout-only** (margin, alignment, order), merged via `cn()` — it must not override internal color, padding, radius, or font.

## Do / Don't

- ✅ Use `color` to convey status — `success`/`warning`/`error` for state, `neutral` for neutral metadata, `brand`/`info` for emphasis.
- ✅ Keep `subtle` as the everyday default; reserve `solid` for a single high-emphasis badge.
- ✅ Keep labels to 1–3 words; pair a `dot` with status badges for an at-a-glance cue; use `trailing` for metric trends (`12% ↑`).
- ✅ By default (`overflow="visible"`) a label stays on **one line** and overflows a too-narrow container rather than reflowing. For unavoidable long/unpredictable text, reach for `overflow="truncate"` (ellipsis in a fixed-width cell/nav) or `overflow="wrap"` (multi-line filter chips) with a bounding `max-w-*` — don't fight the default with `className` white-space overrides.
- ✅ Provide a clear `dismissLabel` (e.g. "Remove status filter") whenever `onDismiss` is used.
- ❌ Don't put links, menus, or other interactive content inside the badge body.
- ❌ Don't use `className` to recolor, repad, or reshape the badge — pick the right `variant`/`color`/`size` instead.
- ❌ Don't use a badge as a button — reach for `Button`.
- ❌ Don't combine leading slots (`dot`/`leading`/`imageSrc`), and don't rely on color alone to communicate meaning.
