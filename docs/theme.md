# jenosize-ui — Theme Tokens

> The single source of truth for **color, radius, shadow, and sizing** tokens in `jenosize-ui`.
> Typography lives in [`typography.md`](./typography.md). Both blocks are concatenated into the
> shipped **`theme.css`** (exported as `jenosize-ui/theme.css`).

`jenosize-ui` is an opinionated, me-only library. There are **no arbitrary color/style props**. Every
component references the **semantic role tokens** below (never a raw ramp stop, except inside this
theme layer). Component specs reference token **names** only — never hardcoded values.

- **Styling stack:** Tailwind CSS v4, CSS-first (`@theme`), no `tailwind.config.js`.
- **Color space:** the ramps ship as **hex**. (`oklch` appears in `theme.css` only inside the shadow
  definitions and one border alpha.) Values are compared and derived in oklch where perceptual
  uniformity matters, but what is declared is hex.
- **Brand hue:** a single confident **indigo-violet**. Neutral gray carries a faint **cool** tint so
  it sits in the same family as brand without looking dirty beside it.
- **Dark mode:** `.dark` class strategy — semantic roles are re-pointed at different ramp stops. The
  primitive ramps never change, and **no component uses a `dark:` variant**: theming is 100% a
  CSS-variable swap, which is what lets `<div className="dark">` re-theme a subtree completely.
- **§1 and §2 below are GENERATED** from `src/styles/theme.css` by `pnpm tokens`, and
  `pnpm tokens:check` gates them. Everything after them is prose and is hand-written.

---

<!-- BEGIN GENERATED: pnpm tokens -->

<!-- Everything between these markers is GENERATED from src/styles/theme.css by `pnpm tokens`.
     Do not hand-edit: `pnpm tokens:check` fails on drift, and a hand-edit here is how this
     file previously came to document 32 of 108 roles with nine values that contradicted
     shipped a11y fixes. Change the token, then regenerate. -->

## 1. Primitives — the ramps

11 primitive stops across 1 ramps. **Components never name one of these** (AGENTS §7):
they are the value source for the semantic roles in §2, and nothing else. Hex, as shipped —
`theme.css` declares hex, not `oklch`.

| ramp      | 50        | 100       | 200       | 300       | 400       | 500       | 600       | 700       | 800       | 900       | 950       |
| --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- |
| **brand** | `#f9f5ff` | `#f4ebff` | `#e9d7fe` | `#d6bbfb` | `#b692f6` | `#9e77ed` | `#7f56d9` | `#6941c6` | `#53389e` | `#42307d` | `#2c1c5f` |

Zero primitives carry a `.dark` override: the ramps are theme-constant by construction, and dark
mode works by re-pointing ROLES at different stops.

## 2. Semantic roles

145 roles. The **light** / **dark** columns give what the role POINTS AT; the two
`resolves to` columns give the composited sRGB value, so a translucent role shows the pixel a
reader would sample rather than its recipe. A dark cell reading _constant_ means the role has no
`.dark` override **on purpose** — that is declared by absence plus an allowlist entry in
`scripts/check-contrast.mjs`, and `pnpm contrast` fails on any role that is light-only by accident.

> **Rule for component specs:** consume semantic roles only. If no role fits, ADD one to
> `theme.css` (with its `.dark` pairing) — never reach past the token layer to a ramp stop.

### Surfaces (27)

| role                               | light                | dark                | light resolves to | dark resolves to |
| ---------------------------------- | -------------------- | ------------------- | ----------------- | ---------------- |
| `--color-bg-primary`               | `#ffffff`            | `neutral-950`       | `#ffffff`         | `#0a0a0a`        |
| `--color-bg-primary_alt`           | `#ffffff`            | `neutral-900`       | `#ffffff`         | `#171717`        |
| `--color-bg-sunken`                | `neutral-50`         | `#000000`           | `#fafafa`         | `#000000`        |
| `--color-bg-secondary`             | `neutral-50`         | `neutral-900`       | `#fafafa`         | `#171717`        |
| `--color-bg-tertiary`              | `neutral-100`        | `neutral-800`       | `#f5f5f5`         | `#262626`        |
| `--color-bg-quaternary`            | `neutral-200`        | `neutral-700`       | `#e5e5e5`         | `#404040`        |
| `--color-bg-ghost-hover`           | `text-primary` @4%   | `text-primary` @12% | `#1717170a`       | `#fafafa1f`      |
| `--color-bg-selected`              | `text-primary` @3%   | `text-primary` @7%  | `#17171708`       | `#fafafa12`      |
| `--color-bg-selected-hover`        | `text-primary` @7%   | `text-primary` @15% | `#17171712`       | `#fafafa26`      |
| `--color-bg-brand-solid`           | `brand-600`          | _constant_          | `#7f56d9`         | `#7f56d9`        |
| `--color-bg-brand-solid_hover`     | `brand-700`          | `brand-500`         | `#6941c6`         | `#9e77ed`        |
| `--color-bg-brand-primary`         | `brand-50`           | `brand-950`         | `#f9f5ff`         | `#2c1c5f`        |
| `--color-bg-primary-solid`         | `neutral-950`        | `neutral-900`       | `#0a0a0a`         | `#171717`        |
| `--color-bg-success-primary`       | `green-50`           | `green-950`         | `#f0fdf4`         | `#032e15`        |
| `--color-bg-warning-primary`       | `amber-50`           | `amber-950`         | `#fffbeb`         | `#461901`        |
| `--color-bg-error-primary`         | `red-50`             | `red-950`           | `#fef2f2`         | `#460809`        |
| `--color-bg-error-solid`           | `red-600`            | _constant_          | `#e7000b`         | `#e7000b`        |
| `--color-bg-error-solid_hover`     | `red-700`            | `red-500`           | `#c10007`         | `#fb2c36`        |
| `--color-bg-secondary-solid`       | `neutral-600`        | _constant_          | `#525252`         | `#525252`        |
| `--color-bg-secondary-solid_hover` | `neutral-700`        | _constant_          | `#404040`         | `#404040`        |
| `--color-bg-success-solid`         | `green-600`          | _constant_          | `#00a63e`         | `#00a63e`        |
| `--color-bg-success-solid_hover`   | `green-700`          | _constant_          | `#008236`         | `#008236`        |
| `--color-bg-warning-solid`         | `amber-600`          | _constant_          | `#e17100`         | `#e17100`        |
| `--color-bg-warning-solid_hover`   | `amber-700`          | _constant_          | `#bb4d00`         | `#bb4d00`        |
| `--color-bg-overlay`               | `neutral-950` @50%   | _constant_          | `#0a0a0a80`       | `#0a0a0a80`      |
| `--color-bg-overlay-soft`          | `neutral-950` @20%   | _constant_          | `#0a0a0a33`       | `#0a0a0a33`      |
| `--color-bg-on-color`              | `oklch(1 0 0 / 0.9)` | `neutral-950` @90%  | `#ffffffe6`       | `#0a0a0ae6`      |

### Text (type) (12)

| role                                 | light         | dark          | light resolves to | dark resolves to |
| ------------------------------------ | ------------- | ------------- | ----------------- | ---------------- |
| `--color-text-primary`               | `neutral-900` | `neutral-50`  | `#171717`         | `#fafafa`        |
| `--color-text-secondary`             | `neutral-700` | `neutral-300` | `#404040`         | `#d4d4d4`        |
| `--color-text-secondary_hover`       | `neutral-800` | `neutral-200` | `#262626`         | `#e5e5e5`        |
| `--color-text-tertiary`              | `neutral-600` | `neutral-400` | `#525252`         | `#a1a1a1`        |
| `--color-text-quaternary`            | `neutral-500` | `neutral-400` | `#737373`         | `#a1a1a1`        |
| `--color-text-placeholder`           | `neutral-500` | _constant_    | `#737373`         | `#737373`        |
| `--color-text-brand-secondary`       | `brand-700`   | `brand-300`   | `#6941c6`         | `#d6bbfb`        |
| `--color-text-brand-secondary_hover` | `brand-800`   | `brand-200`   | `#53389e`         | `#e9d7fe`        |
| `--color-text-brand-tertiary`        | `brand-600`   | `neutral-400` | `#7f56d9`         | `#a1a1a1`        |
| `--color-text-success-primary`       | `green-600`   | `green-400`   | `#00a63e`         | `#05df72`        |
| `--color-text-warning-primary`       | `amber-600`   | `amber-400`   | `#e17100`         | `#ffb900`        |
| `--color-text-error-primary`         | `red-600`     | `red-400`     | `#e7000b`         | `#ff6467`        |

### Foreground (icons, dots, bars) (18)

| role                               | light                | dark          | light resolves to | dark resolves to |
| ---------------------------------- | -------------------- | ------------- | ----------------- | ---------------- |
| `--color-fg-secondary`             | `neutral-700`        | `neutral-300` | `#404040`         | `#d4d4d4`        |
| `--color-fg-secondary_hover`       | `neutral-800`        | `neutral-200` | `#262626`         | `#e5e5e5`        |
| `--color-fg-quaternary`            | `neutral-400`        | `neutral-600` | `#a1a1a1`         | `#525252`        |
| `--color-fg-quaternary_hover`      | `neutral-500`        | _constant_    | `#737373`         | `#737373`        |
| `--color-fg-disabled`              | `neutral-400`        | `neutral-600` | `#a1a1a1`         | `#525252`        |
| `--color-fg-white`                 | `#ffffff`            | _constant_    | `#ffffff`         | `#ffffff`        |
| `--color-fg-on-color`              | `oklch(1 0 0 / 0.5)` | _constant_    | `#ffffff80`       | `#ffffff80`      |
| `--color-fg-success-primary`       | `green-600`          | `green-500`   | `#00a63e`         | `#00c950`        |
| `--color-fg-warning-primary`       | `amber-600`          | `amber-500`   | `#e17100`         | `#fe9a00`        |
| `--color-fg-error-primary`         | `red-600`            | `red-500`     | `#e7000b`         | `#fb2c36`        |
| `--color-fg-success-primary_hover` | `green-700`          | `green-400`   | `#008236`         | `#05df72`        |
| `--color-fg-warning-primary_hover` | `amber-700`          | `amber-400`   | `#bb4d00`         | `#ffb900`        |
| `--color-fg-error-primary_hover`   | `red-700`            | `red-400`     | `#c10007`         | `#ff6467`        |
| `--color-fg-brand-primary_alt`     | `brand-600`          | `neutral-300` | `#7f56d9`         | `#d4d4d4`        |
| `--color-fg-brand-secondary`       | `brand-500`          | `brand-400`   | `#9e77ed`         | `#b692f6`        |
| `--color-fg-brand-secondary_hover` | `brand-600`          | `brand-300`   | `#7f56d9`         | `#d6bbfb`        |
| `--color-fg-error-secondary`       | `red-500`            | `red-400`     | `#fb2c36`         | `#ff6467`        |
| `--color-fg-success-secondary`     | `green-500`          | `green-400`   | `#00c950`         | `#05df72`        |

### Borders (10)

| role                           | light                | dark          | light resolves to | dark resolves to |
| ------------------------------ | -------------------- | ------------- | ----------------- | ---------------- |
| `--color-border-secondary`     | `neutral-200`        | `neutral-800` | `#e5e5e5`         | `#262626`        |
| `--color-border-primary`       | `neutral-300`        | `neutral-700` | `#d4d4d4`         | `#404040`        |
| `--color-border-strong`        | `neutral-400`        | `neutral-600` | `#a1a1a1`         | `#525252`        |
| `--color-border-tertiary`      | `neutral-100`        | `neutral-900` | `#f5f5f5`         | `#171717`        |
| `--color-border-secondary_alt` | `rgb(0 0 0 / 0.1)`   | `neutral-800` | `#0000001a`       | `#262626`        |
| `--color-border-on-color`      | `oklch(0 0 0 / 0.1)` | _constant_    | `#0000001a`       | `#0000001a`      |
| `--color-border-brand`         | `brand-500`          | `brand-400`   | `#9e77ed`         | `#b692f6`        |
| `--color-border-error_subtle`  | `red-300`            | `red-500`     | `#ffa2a2`         | `#fb2c36`        |
| `--color-border-success`       | `#47cd89`            | `#17b26a`     | `#47cd89`         | `#17b26a`        |
| `--color-border-warning`       | `amber-300`          | `amber-500`   | `#ffd230`         | `#fe9a00`        |

### Focus ring (2)

| role                       | light       | dark       | light resolves to | dark resolves to |
| -------------------------- | ----------- | ---------- | ----------------- | ---------------- |
| `--color-focus-ring`       | `brand-500` | _constant_ | `#9e77ed`         | `#9e77ed`        |
| `--color-focus-ring-error` | `red-500`   | _constant_ | `#fb2c36`         | `#fb2c36`        |

### Utility (per-hue badge/tag ramp) (48)

| role                          | light         | dark          | light resolves to | dark resolves to |
| ----------------------------- | ------------- | ------------- | ----------------- | ---------------- |
| `--color-utility-neutral-50`  | `neutral-50`  | `neutral-900` | `#fafafa`         | `#171717`        |
| `--color-utility-neutral-100` | `neutral-100` | `neutral-800` | `#f5f5f5`         | `#262626`        |
| `--color-utility-neutral-200` | `neutral-200` | `neutral-700` | `#e5e5e5`         | `#404040`        |
| `--color-utility-neutral-300` | `neutral-300` | `neutral-700` | `#d4d4d4`         | `#404040`        |
| `--color-utility-neutral-400` | `neutral-400` | `neutral-600` | `#a1a1a1`         | `#525252`        |
| `--color-utility-neutral-500` | `neutral-500` | `neutral-500` | `#737373`         | `#737373`        |
| `--color-utility-neutral-600` | `neutral-600` | `neutral-400` | `#525252`         | `#a1a1a1`        |
| `--color-utility-neutral-700` | `neutral-700` | `neutral-300` | `#404040`         | `#d4d4d4`        |
| `--color-utility-brand-50`    | `brand-50`    | `brand-950`   | `#f9f5ff`         | `#2c1c5f`        |
| `--color-utility-brand-100`   | `brand-100`   | `brand-900`   | `#f4ebff`         | `#42307d`        |
| `--color-utility-brand-200`   | `brand-200`   | `brand-800`   | `#e9d7fe`         | `#53389e`        |
| `--color-utility-brand-300`   | `brand-300`   | `brand-700`   | `#d6bbfb`         | `#6941c6`        |
| `--color-utility-brand-400`   | `brand-400`   | `brand-600`   | `#b692f6`         | `#7f56d9`        |
| `--color-utility-brand-500`   | `brand-500`   | `brand-500`   | `#9e77ed`         | `#9e77ed`        |
| `--color-utility-brand-600`   | `brand-600`   | `brand-400`   | `#7f56d9`         | `#b692f6`        |
| `--color-utility-brand-700`   | `brand-700`   | `brand-300`   | `#6941c6`         | `#d6bbfb`        |
| `--color-utility-red-50`      | `red-50`      | `red-950`     | `#fef2f2`         | `#460809`        |
| `--color-utility-red-100`     | `red-100`     | `red-900`     | `#ffe2e2`         | `#82181a`        |
| `--color-utility-red-200`     | `red-200`     | `red-800`     | `#ffc9c9`         | `#9f0712`        |
| `--color-utility-red-300`     | `red-300`     | `red-700`     | `#ffa2a2`         | `#c10007`        |
| `--color-utility-red-400`     | `red-400`     | `red-600`     | `#ff6467`         | `#e7000b`        |
| `--color-utility-red-500`     | `red-500`     | `red-500`     | `#fb2c36`         | `#fb2c36`        |
| `--color-utility-red-600`     | `red-600`     | `red-400`     | `#e7000b`         | `#ff6467`        |
| `--color-utility-red-700`     | `red-700`     | `red-300`     | `#c10007`         | `#ffa2a2`        |
| `--color-utility-amber-50`    | `amber-50`    | `amber-950`   | `#fffbeb`         | `#461901`        |
| `--color-utility-amber-100`   | `amber-100`   | `amber-900`   | `#fef3c6`         | `#7b3306`        |
| `--color-utility-amber-200`   | `amber-200`   | `amber-800`   | `#fee685`         | `#973c00`        |
| `--color-utility-amber-300`   | `amber-300`   | `amber-700`   | `#ffd230`         | `#bb4d00`        |
| `--color-utility-amber-400`   | `amber-400`   | `amber-600`   | `#ffb900`         | `#e17100`        |
| `--color-utility-amber-500`   | `amber-500`   | `amber-500`   | `#fe9a00`         | `#fe9a00`        |
| `--color-utility-amber-600`   | `amber-600`   | `amber-400`   | `#e17100`         | `#ffb900`        |
| `--color-utility-amber-700`   | `amber-700`   | `amber-300`   | `#bb4d00`         | `#ffd230`        |
| `--color-utility-green-50`    | `green-50`    | `green-950`   | `#f0fdf4`         | `#032e15`        |
| `--color-utility-green-100`   | `green-100`   | `green-900`   | `#dcfce7`         | `#0d542b`        |
| `--color-utility-green-200`   | `green-200`   | `green-800`   | `#b9f8cf`         | `#016630`        |
| `--color-utility-green-300`   | `green-300`   | `green-700`   | `#7bf1a8`         | `#008236`        |
| `--color-utility-green-400`   | `green-400`   | `green-600`   | `#05df72`         | `#00a63e`        |
| `--color-utility-green-500`   | `green-500`   | `green-500`   | `#00c950`         | `#00c950`        |
| `--color-utility-green-600`   | `green-600`   | `green-400`   | `#00a63e`         | `#05df72`        |
| `--color-utility-green-700`   | `green-700`   | `green-300`   | `#008236`         | `#7bf1a8`        |
| `--color-utility-blue-50`     | `blue-50`     | `blue-950`    | `#eff6ff`         | `#162456`        |
| `--color-utility-blue-100`    | `blue-100`    | `blue-900`    | `#dbeafe`         | `#1c398e`        |
| `--color-utility-blue-200`    | `blue-200`    | `blue-800`    | `#bedbff`         | `#193cb8`        |
| `--color-utility-blue-300`    | `blue-300`    | `blue-700`    | `#8ec5ff`         | `#1447e6`        |
| `--color-utility-blue-400`    | `blue-400`    | `blue-600`    | `#51a2ff`         | `#155dfc`        |
| `--color-utility-blue-500`    | `blue-500`    | `blue-500`    | `#2b7fff`         | `#2b7fff`        |
| `--color-utility-blue-600`    | `blue-600`    | `blue-400`    | `#155dfc`         | `#51a2ff`        |
| `--color-utility-blue-700`    | `blue-700`    | `blue-300`    | `#1447e6`         | `#8ec5ff`        |

### Syntax palette (code block highlighting) (5)

| role                           | light         | dark          | light resolves to | dark resolves to |
| ------------------------------ | ------------- | ------------- | ----------------- | ---------------- |
| `--color-prose-syntax-keyword` | `purple-700`  | `purple-300`  | `#8200db`         | `#dab2ff`        |
| `--color-prose-syntax-string`  | `green-700`   | `green-300`   | `#008236`         | `#7bf1a8`        |
| `--color-prose-syntax-comment` | `neutral-600` | `neutral-400` | `#525252`         | `#a1a1a1`        |
| `--color-prose-syntax-name`    | `blue-700`    | `blue-300`    | `#1447e6`         | `#8ec5ff`        |
| `--color-prose-syntax-value`   | `amber-700`   | `amber-300`   | `#bb4d00`         | `#ffd230`        |

### Prose palette (rich text colours) (16)

| role                         | light         | dark          | light resolves to | dark resolves to |
| ---------------------------- | ------------- | ------------- | ----------------- | ---------------- |
| `--color-prose-neutral`      | `neutral-700` | `neutral-300` | `#404040`         | `#d4d4d4`        |
| `--color-prose-neutral-mark` | `neutral-50`  | `neutral-950` | `#fafafa`         | `#0a0a0a`        |
| `--color-prose-brand`        | `brand-700`   | `brand-300`   | `#6941c6`         | `#d6bbfb`        |
| `--color-prose-brand-mark`   | `brand-50`    | `brand-950`   | `#f9f5ff`         | `#2c1c5f`        |
| `--color-prose-red`          | `red-700`     | `red-300`     | `#c10007`         | `#ffa2a2`        |
| `--color-prose-red-mark`     | `red-50`      | `red-950`     | `#fef2f2`         | `#460809`        |
| `--color-prose-amber`        | `amber-700`   | `amber-300`   | `#bb4d00`         | `#ffd230`        |
| `--color-prose-amber-mark`   | `amber-50`    | `amber-950`   | `#fffbeb`         | `#461901`        |
| `--color-prose-green`        | `green-700`   | `green-300`   | `#008236`         | `#7bf1a8`        |
| `--color-prose-green-mark`   | `green-50`    | `green-950`   | `#f0fdf4`         | `#032e15`        |
| `--color-prose-blue`         | `blue-700`    | `blue-300`    | `#1447e6`         | `#8ec5ff`        |
| `--color-prose-blue-mark`    | `blue-50`     | `blue-950`    | `#eff6ff`         | `#162456`        |
| `--color-prose-purple`       | `purple-700`  | `purple-300`  | `#8200db`         | `#dab2ff`        |
| `--color-prose-purple-mark`  | `purple-50`   | `purple-950`  | `#faf5ff`         | `#3c0366`        |
| `--color-prose-pink`         | `pink-700`    | `pink-300`    | `#c6005c`         | `#fda5d5`        |
| `--color-prose-pink-mark`    | `pink-50`     | `pink-950`    | `#fdf2f8`         | `#510424`        |

### Illustration (4)

| role                             | light         | dark          | light resolves to | dark resolves to |
| -------------------------------- | ------------- | ------------- | ----------------- | ---------------- |
| `--color-illustration-neutral-1` | `neutral-50`  | `neutral-900` | `#fafafa`         | `#171717`        |
| `--color-illustration-neutral-2` | `neutral-100` | `neutral-800` | `#f5f5f5`         | `#262626`        |
| `--color-illustration-neutral-3` | `neutral-200` | `neutral-700` | `#e5e5e5`         | `#404040`        |
| `--color-illustration-neutral-4` | `neutral-300` | `neutral-600` | `#d4d4d4`         | `#525252`        |

### Component (3)

| role                              | light            | dark         | light resolves to | dark resolves to |
| --------------------------------- | ---------------- | ------------ | ----------------- | ---------------- |
| `--color-tooltip-supporting-text` | `neutral-300`    | _constant_   | `#d4d4d4`         | `#d4d4d4`        |
| `--color-slider-handle-bg`        | `bg-primary`     | `brand-500`  | `#ffffff`         | `#9e77ed`        |
| `--color-slider-handle-border`    | `bg-brand-solid` | `bg-primary` | `#7f56d9`         | `#0a0a0a`        |

### Radii · shadows · motion

Not colour, and not typography (that is [`typography.md`](./typography.md)) — the rest of the
`@theme` block, verbatim.

| token                      | value                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `--textarea-resize-handle` | `url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='18'%20height='18'%20viewBox='0…`   |
| `--shadow-xs`              | `0 1px 2px 0 oklch(0 0 0 / 0.05)`                                                                                |
| `--shadow-sm`              | `0 1px 3px 0 oklch(0 0 0 / 0.1), 0 1px 2px -1px oklch(0 0 0 / 0.1)`                                              |
| `--shadow-md`              | `0 4px 6px -1px oklch(0 0 0 / 0.1), 0 2px 4px -2px oklch(0 0 0 / 0.06)`                                          |
| `--shadow-lg`              | `0 12px 16px -4px oklch(0 0 0 / 0.08), 0 4px 6px -2px oklch(0 0 0 / 0.03), 0 2px 2px -1px oklch(0 0 0 / 0.04)`   |
| `--shadow-xl`              | `0 20px 24px -4px oklch(0 0 0 / 0.08), 0 8px 8px -4px oklch(0 0 0 / 0.03), 0 3px 3px -1.5px oklch(0 0 0 / 0.04)` |
| `--shadow-2xl`             | `0 24px 48px -12px oklch(0 0 0 / 0.18), 0 4px 4px -2px oklch(0 0 0 / 0.04)`                                      |
| `--shadow-skeuomorphic`    | `0 1px 2px 0 oklch(0 0 0 / 0.05), inset 0 0 0 1px oklch(0 0 0 / 0.18), inset 0 -2px 0 0 oklch(0 0 0 / 0.05)`     |
| `--ease-drawer`            | `cubic-bezier(0.32, 0.72, 0, 1)`                                                                                 |
| `--drawer-duration-in`     | `400ms`                                                                                                          |
| `--drawer-duration-out`    | `300ms`                                                                                                          |

<!-- END GENERATED -->

### The illustration ramp

`--color-illustration-gray-{1,2,3,4}` — the four **opaque** fill steps a line-art `Illustration` is
drawn from: 1 the lit face, 2 the backdrop disc and confetti, 3 the shaded face, 4 the deepest
detail. `Illustration` binds them to `--art-1`…`--art-4` on its wrapper, so the artwork itself names
no colour and the theme flip happens in one place.

| Step        | Light          | Dark            |
| ----------- | -------------- | --------------- |
| `-1` … `-4` | 50/100/200/300 | 900/800/700/600 |

**Gray is the only family, and that is a decision.** A per-tone ramp shipped here briefly and was
reverted: a drawing is not a status signal, so `Illustration` has no `tone` prop and `Callout`
excludes `tone` from its illustration branch at the type level.

Two things this layer exists to get right, neither of which `utility-gray-*` can — despite inverting
the same way:

- **Opaque.** A badge wash is `color-mix(… N%, transparent)` in dark, and a drawing's shapes overlap
  (a box's front face over its side face, over the backdrop disc) — a translucent fill lets the
  layer beneath show through and the object stops reading as solid.
- **Four steps, not three.** `utility-*` stops at soft/soft-hover/border. A drawing needs a fourth,
  and the source's own answer collapses -200 and -300 onto the same dark stop, which merges a credit
  card's two overlapping chip circles into one blob. Step 4 carries down to -600 instead.

---

## 3. Component sizing constants (control heights)

Not `@theme` tokens — these are **fixed conventions** every interactive component (Button, Input,
Select, etc.) reuses so sizes stay consistent. Heights map exactly to Tailwind's default scale.

| Size               | Height    | Tailwind | Inline px | Radius        | Text token  | Icon | Gap             |
| ------------------ | --------- | -------- | --------- | ------------- | ----------- | ---- | --------------- |
| `sm`               | `2.25rem` | `h-9`    | 36px      | `--radius-md` | `--text-sm` | 16px | `gap-1.5` (6px) |
| **`md`** (default) | `2.5rem`  | `h-10`   | 40px      | `--radius-md` | `--text-sm` | 20px | `gap-2` (8px)   |
| `lg`               | `2.75rem` | `h-11`   | 44px      | `--radius-lg` | `--text-md` | 20px | `gap-2` (8px)   |

Horizontal padding: `sm → px-3` (12px), `md → px-3.5` (14px), `lg → px-4` (16px).
Spacing in general uses **Tailwind's default scale** (`p-*`, `gap-*`, `space-*`); we do not redefine
`--spacing-*`.

---

## 4. Rationale (short)

- **One brand hue, cool neutrals.** A single indigo-violet brand keeps the system confident and
  recognizable; the gray ramp carries a faint cool tint (same hue family) so neutrals never look
  "dirty" next to brand.
- **Perceptually even ramps.** Even steps mean `gray-600` text on `gray-50` has predictable contrast,
  and dark-mode stops feel like true mirror images rather than ad-hoc picks. Predictability is the
  point: `pnpm contrast` re-derives every pair from the declared values on every run, so a ramp that
  drifts fails as a number rather than as a screenshot.
- **Semantic indirection.** Components never name a ramp stop directly, so dark mode and any future
  re-tone is a change to the role layer (§2 — 108 roles), not a sweep across every component.
- **Subtle, layered shadows.** Low-opacity shadows read as "lifted paper", not drop shadows. They are
  **pure black** (`oklch(0 0 0 / α)`), not tinted — an earlier version of this doc claimed a cool-gray
  tint, which `theme.css` has never shipped. Two of the seven (`lg`, `xl`) carry three layers, not two.
- **Tight radius + size scales.** A few fixed stops (8px default control radius, 36/40/44 heights)
  enforce visual rhythm and remove per-component bikeshedding.
