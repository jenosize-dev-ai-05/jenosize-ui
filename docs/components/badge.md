# Badge

> Small non-interactive status/label chip: fixed 5-color palette, three fill styles, two shapes (chip / pill), optional dot, leading icon, or dismiss button.

- **Status:** draft
- **Primitive:** none — pure styled `<span>`. A badge is non-interactive status/label text; it needs no behavior, focus management, or ARIA wiring, so a headless primitive would add weight without value. The only interactive affordance (dismiss) is a native `<button>` we add directly.
- **Import:** `import { Badge } from "jenosizeui"`
- **Peer deps:** none extra (the optional `leadingIcon` is a caller-supplied `ReactNode`)

## Anatomy

A single styled `<span>`. The leading dot/icon and the trailing dismiss button are internal, conditionally rendered parts — there are no exported sub-components.

```
Badge                 (styled <span>, non-interactive)
 ├─ Dot | Icon         (optional leading decoration, aria-hidden)
 ├─ {children}         (label text)
 └─ Dismiss            (optional trailing native <button>, rendered only when onDismiss is set)
```

## Usage

```tsx
import { Badge } from "jenosizeui";
import { Check } from "lucide-react"; // any icon: a ReactNode

export function Example() {
  return (
    <div className="flex items-center gap-2">
      <Badge>Label</Badge>
      <Badge color="success" dot>
        Active
      </Badge>
      <Badge color="brand" variant="solid" size="sm">
        New
      </Badge>
      <Badge color="warning" leadingIcon={<Check />}>
        Pending
      </Badge>
      <Badge color="error" onDismiss={() => removeFilter()} dismissLabel="Remove status filter">
        Status
      </Badge>
    </div>
  );
}
```

## Props

### `<Badge>`

| Prop           | Type                                                     | Default     | Description                                                                                                                              |
| -------------- | -------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `color`        | `"gray" \| "brand" \| "success" \| "warning" \| "error"` | `"gray"`    | Semantic palette. Drives fill, text, border, and dot color via the token matrix in [Variants](#variants).                                |
| `variant`      | `"subtle" \| "solid" \| "outline"`                       | `"subtle"`  | Fill style. `subtle` = soft tinted surface with a 1px inset hairline ring; `solid` = filled; `outline` = transparent with a 1px border.  |
| `shape`        | `"badge" \| "pill"`                                      | `"badge"`   | Corner treatment. `badge` = rounded chip (`--radius-sm`); `pill` = fully rounded (`rounded-full`, Untitled UI's signature badge shape).  |
| `size`         | `"sm" \| "md"`                                           | `"md"`      | Two fixed sizes. `sm` = `--text-xs`; `md` = `--text-sm`.                                                                                 |
| `dot`          | `boolean`                                                | `false`     | Shows a leading filled dot in the current text color. Ignored if `leadingIcon` is set (mutually exclusive).                              |
| `leadingIcon`  | `ReactNode`                                              | `—`         | Optional leading icon. Auto-sized (12px `sm` / 14px `md`) and tinted to the current text color; forced `aria-hidden`.                    |
| `onDismiss`    | `() => void`                                             | `—`         | When provided, renders a trailing dismiss `<button>` that calls this on click/Enter/Space.                                               |
| `dismissLabel` | `string`                                                 | `"Dismiss"` | Accessible label (`aria-label`) for the dismiss button. Only used when `onDismiss` is set.                                               |
| `children`     | `ReactNode`                                              | `—`         | The label. Keep it short (1–3 words).                                                                                                    |
| `className`    | `string`                                                 | `—`         | **Layout/spacing only** (margin, alignment, order). Merged via `cn()`. Never use it to restyle internals (color, padding, radius, font). |

## Variants

Three fixed axes: **color**, **variant**, **size**. Defaults in **bold**.

### color — **`gray`** · `brand` · `success` · `warning` · `error`

Selects the palette only; the actual fill/text/border tokens are picked by `variant` (see matrix below). The leading dot and icon always inherit the resolved text color (`currentColor`).

### variant — **`subtle`** · `solid` · `outline`

Token matrix per `color`:

| color    | **subtle** (bg / fg / ring)                                                 | solid (bg / fg)                               | outline (border / fg)                       |
| -------- | --------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------- |
| **gray** | `--color-bg-subtle` / `--color-fg-secondary` / `--color-border`             | `--color-gray-600` / `--color-fg-on-brand`    | `--color-border-strong` / `--color-fg`      |
| brand    | `--color-bg-brand-soft` / `--color-fg-brand` / `--color-border-brand`       | `--color-bg-brand` / `--color-fg-on-brand`    | `--color-border-brand` / `--color-fg-brand` |
| success  | `--color-bg-success-soft` / `--color-fg-success` / `--color-border-success` | `--color-success-600` / `--color-fg-on-brand` | `--color-fg-success` / `--color-fg-success` |
| warning  | `--color-bg-warning-soft` / `--color-fg-warning` / `--color-border-warning` | `--color-warning-600` / `--color-fg-on-brand` | `--color-fg-warning` / `--color-fg-warning` |
| error    | `--color-bg-error-soft` / `--color-fg-error` / `--color-border-error`       | `--color-bg-error` / `--color-fg-on-brand`    | `--color-fg-error` / `--color-fg-error`     |

- **subtle** has a tinted surface + a 1px **inset hairline ring** in the palette's border color (Untitled UI's soft-badge signature). **outline** has a transparent background + 1px border. **solid** has no border. Solid `error` uses the semantic `--color-bg-error` role (defined in theme.md as error-600 and explicitly scoped for the solid-error badge). The raw `-600` ramp stops are referenced only for solid `gray`/`success`/`warning`, where no semantic "solid fill" role exists.

### size — `sm` · **`md`**

| size     | text        | padding (x / y) | gap     | dot | icon | radius        |
| -------- | ----------- | --------------- | ------- | --- | ---- | ------------- |
| `sm`     | `--text-xs` | px-2 / py-0.5   | gap-1   | 6px | 12px | `--radius-sm` |
| **`md`** | `--text-sm` | px-2.5 / py-0.5 | gap-1.5 | 8px | 14px | `--radius-sm` |

Font weight is `--font-weight-medium` at both sizes. Radius follows the `shape` prop (see below), not `size`.

### shape — **`badge`** · `pill`

- **`badge`** (default) — a rounded chip at `--radius-sm`, the foundation's badge radius.
- **`pill`** — fully rounded (`rounded-full`), Untitled UI's signature badge shape. Use it for status/label chips that should read as soft pills; the chip `badge` shape suits denser, more tabular contexts.

Shape is orthogonal to `color`, `variant`, and `size`.

## States

The badge body is **non-interactive** — it has no hover, focus, active, disabled, or selected state. Only the optional dismiss button is interactive:

- **dismiss · hover** — the button area darkens with a `currentColor` overlay at ~10% opacity (tints toward the badge's text color; no new token).
- **dismiss · focus-visible** — 2px focus ring using `--color-ring` (`--color-ring` flips to `brand-400` in dark mode automatically).
- **dismiss · active** — overlay deepens slightly (~15%).

## Tokens used

- Surfaces / fills: `--color-bg-subtle`, `--color-bg-brand-soft`, `--color-bg-brand`, `--color-bg-success-soft`, `--color-bg-warning-soft`, `--color-bg-error-soft`, `--color-bg-error`, `--color-bg-neutral-solid`, `--color-bg-success-solid`, `--color-bg-warning-solid`
- Foreground: `--color-fg`, `--color-fg-secondary`, `--color-fg-brand`, `--color-fg-success`, `--color-fg-warning`, `--color-fg-error`, `--color-fg-on-brand`
- Borders / rings (subtle hairline + outline): `--color-border`, `--color-border-strong`, `--color-border-brand`, `--color-border-success`, `--color-border-warning`, `--color-border-error`, `--color-fg-success`, `--color-fg-warning`, `--color-fg-error`
- Focus ring: `--color-ring`
- Radius: `--radius-sm` (`shape="badge"`) or `rounded-full` (`shape="pill"`)
- Type: `--text-xs`, `--text-sm`, `--font-weight-medium`

## Accessibility

- **No primitive**, so there is nothing handled "for free" — we own everything below.
- The badge renders as a plain `<span>`; its label is read as ordinary inline text. No `role` is added by default (a badge is content, not a live region). If a caller needs live status announcements they should wrap the badge in their own `aria-live` region — we deliberately do not bake that in.
- The leading **dot** and **icon** are purely decorative and are always rendered `aria-hidden="true"` so screen readers announce only the label text.
- The **dismiss** control is a real `<button type="button">` with an explicit `aria-label` (from `dismissLabel`). It is keyboard-operable for free via native button semantics (Tab to focus, Enter/Space to activate) and shows a visible `--color-ring` focus ring on `focus-visible`.
- Color is never the only signal: status is expected to be reinforced by the label text (e.g. "Active", "Failed"), satisfying contrast/non-color-reliance guidance.

## Fixed by design (what we deliberately do NOT expose)

- **No polymorphic `as` prop** — always a `<span>`; the dismiss control is always a `<button>`.
- **No custom colors** — only the 5-value `color` enum; no arbitrary `bg`/`text`/`border` props. (Untitled UI's multi-hue _utility_ palette — blue/indigo/purple/pink/orange/teal — is intentionally **not** wired here yet; it needs a `utility-*-solid` token tier before the `solid` variant can support it.)
- **Only two sizes** (`sm`, `md`) — no `lg`/`xs`.
- **Two shapes only** (`badge`, `pill`) — no per-corner control; radius is `--radius-sm` or `rounded-full`, nothing in between.
- **Dot and icon are mutually exclusive** — never both; if both are passed, `leadingIcon` wins and `dot` is ignored.
- **Non-interactive body** — no `onClick`, `href`, or `as="a"` on the badge itself. For a clickable chip use `Button`; the only interactive affordance is the optional dismiss button.
- **No numeric / count notification mode**, no avatar-in-badge, no country/flag badges (Untitled UI ships these; we trim them out).
- **`className` is layout-only** (margin, alignment, order), merged via `cn()` — it must not override internal color, padding, radius, or font.

## Do / Don't

- ✅ Use `color` to convey status — `success`/`warning`/`error` for state, `gray` for neutral metadata, `brand` for emphasis.
- ✅ Keep `subtle` as the everyday default; reserve `solid` for a single high-emphasis badge.
- ✅ Keep labels to 1–3 words; pair a `dot` with status badges for an at-a-glance cue.
- ✅ Provide a clear `dismissLabel` (e.g. "Remove status filter") whenever `onDismiss` is used.
- ❌ Don't put links, menus, or other interactive content inside the badge body.
- ❌ Don't use `className` to recolor, repad, or reshape the badge — pick the right `variant`/`color`/`size` instead.
- ❌ Don't use a badge as a button — reach for `Button`.
- ❌ Don't combine `dot` and `leadingIcon`, and don't rely on color alone to communicate meaning.
