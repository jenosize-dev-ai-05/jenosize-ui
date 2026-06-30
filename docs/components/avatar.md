# Avatar

> Displays a user image with automatic initials/icon fallback, seven fixed sizes, two shapes, and a single bottom-right indicator slot (presence dot · verified seal · custom badge). Ships with `AvatarGroup` (stacked, with "+N" overflow), `AvatarLabelGroup` (avatar + title + subtitle), and `AvatarProfilePhoto` (the larger 72 / 96 / 160px profile treatment).

- **Status:** draft
- **Primitive:** Base UI Avatar (`Avatar.Root`, `Avatar.Image`, `Avatar.Fallback`) — best-in-slot: it tracks image `loading | loaded | error` status and swaps to the fallback with a flicker-free `delay`, so we never reimplement load detection.
- **Import:** `import { Avatar } from "jenosizeui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

We expose a **single flat component** (`<Avatar>`), not a compound API. Internally it composes the Base UI parts plus our status element:

```
<Avatar>                         ← our wrapper, renders Base UI Avatar.Root
 ├─ Avatar.Image      (Base UI)  ← <img>, shown once src loads
 ├─ Avatar.Fallback   (Base UI)  ← shown while loading / on error / when no src
 │    └─ initials (from name)  |  default user icon
 └─ <span data-status>          ← our status dot, absolutely positioned (only when `status` set)
```

The consumer never wires `Image`/`Fallback` themselves — passing `src`/`name` is enough.

## Usage

```tsx
import { Avatar } from "jenosizeui";

export function Example() {
  return (
    <div className="flex items-center gap-4">
      {/* image avatar with online dot */}
      <Avatar src="/users/ada.jpg" name="Ada Lovelace" status="online" />

      {/* initials fallback (no src) */}
      <Avatar name="Grace Hopper" size="lg" />

      {/* icon fallback (no src, no name) + square shape */}
      <Avatar shape="square" size="xl" />

      {/* offline, small */}
      <Avatar src="/users/alan.jpg" name="Alan Turing" size="sm" status="offline" />
    </div>
  );
}
```

## Props

### `<Avatar>`

| Prop              | Type                                                     | Default         | Description                                                                                                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`             | `string`                                                 | `undefined`     | Image URL. When omitted or it fails to load, the fallback renders.                                                                                                                                                                                                                                               |
| `alt`             | `string`                                                 | value of `name` | Alt text for the `<img>`. Falls back to `name`. An accessible name is guaranteed only when `name` (or an explicit `alt`) is provided; when `name`, `src`, and `alt` are all omitted (e.g. the icon-only `<Avatar shape="square" size="xl" />` in Usage) the avatar is purely decorative with no accessible name. |
| `name`            | `string`                                                 | `undefined`     | Person's name. Drives the derived **initials** (up to 2 letters, uppercased) and the root `aria-label`.                                                                                                                                                                                                          |
| `size`            | `"xxs" \| "xs" \| "sm" \| "md" \| "lg" \| "xl" \| "2xl"` | **`"md"`**      | Fixed pixel size of the avatar (see Variants).                                                                                                                                                                                                                                                                   |
| `shape`           | `"circle" \| "square"`                                   | **`"circle"`**  | Outer corner radius.                                                                                                                                                                                                                                                                                             |
| `status`          | `"online" \| "offline"`                                  | `undefined`     | Presence dot in the bottom-right slot. Hidden when `verified` or `badge` is set.                                                                                                                                                                                                                                 |
| `verified`        | `boolean`                                                | `false`         | A scalloped verification **seal** in the bottom-right slot, filled with `--color-verified` (a conventional "verified blue", set in the theme — not the brand purple). Wins over `status`; hidden when `badge` is set.                                                                                            |
| `placeholderIcon` | `ReactNode`                                              | `<UserIcon />`  | Overrides the default icon fallback (shown when there is no image **and** no initials). Auto-sized to the avatar's icon box; forced `aria-hidden`.                                                                                                                                                               |
| `badge`           | `ReactNode`                                              | `undefined`     | Custom node (e.g. a company logo) in the bottom-right slot. **Highest priority** — wins over `verified`/`status`. The slot only positions + clips (circle) + contrast-rings it; **the node fully controls its own background/fill** (the slot does not force a color). `aria-hidden`.                            |
| `className`       | `string`                                                 | `undefined`     | **Layout/spacing only** (margins, positioning), merged via `cn()`. Not for restyling internals.                                                                                                                                                                                                                  |

> **One** bottom-right indicator slot, mutually exclusive with precedence `badge` > `verified` > `status`. Indicators are intended for `sm`+ (below that the slot is < ~10px).

## Variants

Three fixed axes. Avatar sizing is its own non-interactive convention (the interactive `sm/md/lg` control constants do **not** apply here).

**`size`** — `xxs` · `xs` · `sm` · **`md`** · `lg` · `xl` · `2xl`

| value    | box              | initials text | icon | status dot        | badge slot        |
| -------- | ---------------- | ------------- | ---- | ----------------- | ----------------- |
| `xxs`    | `size-4` (16px)  | — (icon only) | 10px | `size-1` (4px)    | `size-2` (8px)    |
| `xs`     | `size-6` (24px)  | `--text-xs`   | 14px | `size-1.5` (6px)  | `size-2.5` (10px) |
| `sm`     | `size-8` (32px)  | `--text-sm`   | 16px | `size-2` (8px)    | `size-3` (12px)   |
| **`md`** | `size-10` (40px) | `--text-sm`   | 20px | `size-2.5` (10px) | `size-3.5` (14px) |
| `lg`     | `size-12` (48px) | `--text-md`   | 24px | `size-3` (12px)   | `size-4` (16px)   |
| `xl`     | `size-14` (56px) | `--text-lg`   | 28px | `size-3.5` (14px) | `size-4.5` (18px) |
| `2xl`    | `size-16` (64px) | `--text-xl`   | 32px | `size-4` (16px)   | `size-5` (20px)   |

The status dot, verified check, and custom badge share one bottom-right slot wrapped in a constant `ring-[1.5px]` contrast cutout. The dot uses the smaller "status dot" size; `verified`/`badge` use the "badge slot" size.

At `xxs` (16px) there is no legible room for two-letter initials, so the avatar always shows the icon — but the accessible name (`role="img"` + `aria-label`) is preserved when `name` is set.

**`shape`** — **`circle`** | `square`

- `circle`: corner radius `--radius-full`.
- `square`: corner radius `--radius-md` (a rounded square, never hard 0px corners).

**`status`** — `online` | `offline` (default: none)

- `online`: dot filled with `--color-fg-success`.
- `offline`: dot filled with `--color-fg-subtle`.
- Dot always wears a 2px ring of `--color-bg` to separate it from the avatar edge.

Initials font weight is fixed at `--font-weight-medium`. Fallback surface is `--color-bg-muted`; initials and the default icon use `--color-fg-muted`.

## States

Avatar is **non-interactive** by default, so there are no hover/focus/active/disabled visuals — only image lifecycle states (driven by Base UI):

- **loading** — while `src` is fetching, the fallback (initials/icon on `--color-bg-muted`) is shown. A short fixed `delay` on the fallback prevents a flash when the image is cached and resolves instantly.
- **loaded** — `Avatar.Image` becomes visible and covers the fallback (`object-cover`).
- **error** — if `src` fails, the image stays hidden and the fallback persists (no broken-image glyph).
- A 1px inset ring of `--color-border` is drawn over the avatar in all states so light images/initials stay separated from the page background.

## Tokens used

- `--color-bg-muted` — fallback surface (behind initials/icon)
- `--color-fg-muted` — initials text + default fallback icon
- `--color-border` — 1px inset ring around the avatar
- `--color-bg` — 2px ring around the status dot (separates it from the avatar)
- `--color-fg-success` — `online` status dot fill
- `--color-fg-subtle` — `offline` status dot fill
- `--radius-full` — `circle` shape
- `--radius-md` — `square` shape
- `--font-weight-medium` — initials weight
- `--text-xs` / `--text-sm` / `--text-md` / `--text-lg` — initials size per `size`

## Accessibility

- **From the primitive (Base UI Avatar):** renders a semantic `<img>` for `Avatar.Image`, tracks `loading/loaded/error`, and only mounts the fallback when appropriate (with the de-flicker `delay`). The fallback is decorative markup, not announced as an image.
- **What we add:**
  - Root carries `role="img"` alongside `aria-label={name}` (when provided) so the initials/icon fallback is exposed as a named image — a bare `Avatar.Root` `<span>` is `role=generic`, on which `aria-label` is not reliably announced, so the explicit `role="img"` is what makes screen readers announce the person even when only initials/icon render.
  - `alt` defaults to `name`, so a loaded image inherits an accessible name whenever `name` is set; pass an empty/explicit `alt` only when the avatar is purely decorative.
  - The status dot is conveyed with a visually-hidden label (e.g. "Online" / "Offline") so the state isn't color-only; the dot itself is `aria-hidden`.
  - Initials are derived and uppercased by us; the visible glyphs are never the sole accessible name (the `aria-label` is).

## Fixed by design (what we deliberately do NOT expose)

- **No compound/sub-component API** — no `Avatar.Image` / `Avatar.Fallback` exports; it's one flat component.
- **No polymorphic `as` / Base UI `render` prop** — the root element is fixed.
- **Fallback content is the placeholder icon only** — `placeholderIcon` swaps the _no-content_ icon, but there is no `children` or arbitrary fallback-node prop. Initials still win over `placeholderIcon` when `name` is set (except at `xxs`).
- **No custom colors** — fallback/initials/status palettes are token-locked; no `color`/`tone` prop.
- **No arbitrary sizes** — only the 7 enum sizes; no numeric `size`/`width`.
- **No presence states beyond `online`/`offline`** — no `busy`/`away` or dot-position/dot-color knobs. Verification is the boolean `verified`; the single bottom-right `badge` slot is a free-form decorative node (no built-in numeric counter).
- **No interactivity** — not a button/link; no `onClick`-driven focus ring (wrap it yourself if you need a clickable avatar).
- **`className` is layout-only** — merged via `cn()`; it must not restyle internals (surface, ring, radius, text).

## Do / Don't

- ✅ Pass `name` even when you pass `src` — it powers the `aria-label` and the initials fallback if the image breaks.
- ✅ Use `status` only for real presence; pair it with the auto visually-hidden label.
- ✅ Use `className` for positioning within a layout (e.g. `className="ml-2"`).
- ❌ Don't hardcode hex/oklch or override the fallback surface, ring, or initials color.
- ❌ Don't fake other sizes/shapes with `className` (`h-20`, `rounded-none`) — extend the enums instead.
- ❌ Don't build avatar stacks by absolutely positioning multiple `<Avatar>`s — use `<AvatarGroup>` (it handles overlap, the contrast ring, and the "+N" overflow tile).
- ❌ Don't rely on the status dot's color alone to convey presence.
