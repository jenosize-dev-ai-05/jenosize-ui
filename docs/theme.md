# jenosizeui — Theme Tokens

> The single source of truth for **color, radius, shadow, and sizing** tokens in `jenosizeui`.
> Typography lives in [`typography.md`](./typography.md). Both blocks are concatenated into the
> shipped **`theme.css`** (exported as `jenosizeui/theme.css`).

`jenosizeui` is an opinionated, me-only library. There are **no arbitrary color/style props**. Every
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

61 primitive stops across 5 ramps. **Components never name one of these** (AGENTS §7):
they are the value source for the semantic roles in §2, and nothing else. Hex, as shipped —
`theme.css` declares hex, not `oklch`.

| ramp        | 25        | 50        | 100       | 200       | 300       | 400       | 500       | 600       | 700       | 800       | 900       | 950       | 975       |
| ----------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- |
| **gray**    | `#fcfcfd` | `#f9fafb` | `#f2f4f7` | `#eaecf0` | `#d0d5dd` | `#98a2b3` | `#667085` | `#475467` | `#344054` | `#1d2939` | `#101828` | `#0c111d` | `#080b12` |
| **brand**   | `#fcfaff` | `#f9f5ff` | `#f4ebff` | `#e9d7fe` | `#d6bbfb` | `#b692f6` | `#9e77ed` | `#7f56d9` | `#6941c6` | `#53389e` | `#42307d` | `#2c1c5f` | —         |
| **success** | `#f6fef9` | `#ecfdf3` | `#dcfae6` | `#abefc6` | `#75e0a7` | `#47cd89` | `#17b26a` | `#079455` | `#067647` | `#085d3a` | `#074d31` | `#053321` | —         |
| **warning** | `#fffcf5` | `#fffaeb` | `#fef0c7` | `#fedf89` | `#fec84b` | `#fdb022` | `#f79009` | `#dc6803` | `#b54708` | `#93370d` | `#7a2e0e` | `#4e1d09` | —         |
| **error**   | `#fffbfa` | `#fef3f2` | `#fee4e2` | `#fecdca` | `#fda29b` | `#f97066` | `#f04438` | `#d92d20` | `#b42318` | `#912018` | `#7a271a` | `#55160c` | —         |

Zero primitives carry a `.dark` override: the ramps are theme-constant by construction, and dark
mode works by re-pointing ROLES at different stops.

## 2. Semantic roles

106 roles. The **light** / **dark** columns give what the role POINTS AT; the two
`resolves to` columns give the composited sRGB value, so a translucent role shows the pixel a
reader would sample rather than its recipe. A dark cell reading _constant_ means the role has no
`.dark` override **on purpose** — that is declared by absence plus an allowlist entry in
`scripts/check-contrast.mjs`, and `pnpm contrast` fails on any role that is light-only by accident.

> **Rule for component specs:** consume semantic roles only. If no role fits, ADD one to
> `theme.css` (with its `.dark` pairing) — never reach past the token layer to a ramp stop.

### Surfaces (28)

| role                               | light              | dark                | light resolves to | dark resolves to |
| ---------------------------------- | ------------------ | ------------------- | ----------------- | ---------------- |
| `--color-bg-primary`               | `#ffffff`          | `gray-950`          | `#ffffff`         | `#0c111d`        |
| `--color-bg-primary_alt`           | `#ffffff`          | `gray-900`          | `#ffffff`         | `#101828`        |
| `--color-bg-sunken`                | `gray-50`          | `gray-975`          | `#f9fafb`         | `#080b12`        |
| `--color-bg-secondary`             | `gray-50`          | `gray-900`          | `#f9fafb`         | `#101828`        |
| `--color-bg-tertiary`              | `gray-100`         | `gray-800`          | `#f2f4f7`         | `#1d2939`        |
| `--color-bg-quaternary`            | `gray-200`         | `gray-700`          | `#eaecf0`         | `#344054`        |
| `--color-bg-ghost-hover`           | `text-primary` @6% | `text-primary` @7%  | `#1018280f`       | `#f9fafb12`      |
| `--color-bg-selected`              | `text-primary` @3% | `text-primary` @4%  | `#10182808`       | `#f9fafb0a`      |
| `--color-bg-selected-hover`        | `text-primary` @8% | `text-primary` @10% | `#10182814`       | `#f9fafb1a`      |
| `--color-bg-brand-solid`           | `brand-600`        | `brand-600`         | `#7f56d9`         | `#7f56d9`        |
| `--color-bg-brand-solid_hover`     | `brand-700`        | `brand-700`         | `#6941c6`         | `#6941c6`        |
| `--color-bg-brand-primary`         | `brand-50`         | `brand-500` @24%    | `#f9f5ff`         | `#9e77ed3d`      |
| `--color-bg-primary-solid`         | `gray-950`         | `gray-900`          | `#0c111d`         | `#101828`        |
| `--color-bg-success-primary`       | `success-50`       | `success-500` @24%  | `#ecfdf3`         | `#17b26a3d`      |
| `--color-bg-warning-primary`       | `warning-50`       | `warning-500` @24%  | `#fffaeb`         | `#f790093d`      |
| `--color-bg-error-primary`         | `error-50`         | `error-500` @24%    | `#fef3f2`         | `#f044383d`      |
| `--color-bg-error-solid`           | `error-600`        | `error-600`         | `#d92d20`         | `#d92d20`        |
| `--color-bg-error-solid_hover`     | `error-700`        | `error-700`         | `#b42318`         | `#b42318`        |
| `--color-bg-secondary-solid`       | `gray-600`         | _constant_          | `#475467`         | `#475467`        |
| `--color-bg-secondary-solid_hover` | `gray-700`         | _constant_          | `#344054`         | `#344054`        |
| `--color-bg-success-solid`         | `success-700`      | _constant_          | `#067647`         | `#067647`        |
| `--color-bg-success-solid_hover`   | `success-800`      | _constant_          | `#085d3a`         | `#085d3a`        |
| `--color-bg-warning-solid`         | `warning-700`      | _constant_          | `#b54708`         | `#b54708`        |
| `--color-bg-warning-solid_hover`   | `warning-800`      | _constant_          | `#93370d`         | `#93370d`        |
| `--color-bg-info-solid`            | `verified`         | _constant_          | `#2e90fa`         | `#2e90fa`        |
| `--color-bg-info`                  | `#1570ef`          | _constant_          | `#1570ef`         | `#1570ef`        |
| `--color-bg-info-hover`            | `#175cd3`          | _constant_          | `#175cd3`         | `#175cd3`        |
| `--color-bg-overlay`               | `gray-950` @50%    | _constant_          | `#0c111d80`       | `#0c111d80`      |

### Text (type) (12)

| role                                 | light         | dark          | light resolves to | dark resolves to |
| ------------------------------------ | ------------- | ------------- | ----------------- | ---------------- |
| `--color-text-primary`               | `gray-900`    | `gray-50`     | `#101828`         | `#f9fafb`        |
| `--color-text-tertiary`              | `gray-600`    | `gray-400`    | `#475467`         | `#98a2b3`        |
| `--color-text-quaternary`            | `gray-500`    | `gray-400`    | `#667085`         | `#98a2b3`        |
| `--color-text-brand-secondary`       | `brand-700`   | `brand-300`   | `#6941c6`         | `#d6bbfb`        |
| `--color-text-secondary`             | `gray-700`    | `gray-300`    | `#344054`         | `#d0d5dd`        |
| `--color-text-secondary_hover`       | `gray-800`    | `gray-200`    | `#1d2939`         | `#eaecf0`        |
| `--color-text-brand-secondary_hover` | `brand-800`   | `brand-200`   | `#53389e`         | `#e9d7fe`        |
| `--color-text-brand-tertiary`        | `brand-600`   | `gray-400`    | `#7f56d9`         | `#98a2b3`        |
| `--color-text-success-primary`       | `success-700` | `success-400` | `#067647`         | `#47cd89`        |
| `--color-text-warning-primary`       | `warning-700` | `warning-400` | `#b54708`         | `#fdb022`        |
| `--color-text-error-primary`         | `error-600`   | `error-400`   | `#d92d20`         | `#f97066`        |
| `--color-text-info-primary`          | `#1570ef`     | `#53b1fd`     | `#1570ef`         | `#53b1fd`        |

### Foreground (icons, dots, bars) (8)

| role                               | light         | dark        | light resolves to | dark resolves to |
| ---------------------------------- | ------------- | ----------- | ----------------- | ---------------- |
| `--color-fg-disabled`              | `gray-400`    | `gray-600`  | `#98a2b3`         | `#475467`        |
| `--color-fg-white`                 | `#ffffff`     | _constant_  | `#ffffff`         | `#ffffff`        |
| `--color-fg-quaternary`            | `gray-400`    | `gray-500`  | `#98a2b3`         | `#667085`        |
| `--color-fg-quaternary_hover`      | `gray-500`    | `gray-400`  | `#667085`         | `#98a2b3`        |
| `--color-fg-brand-secondary_hover` | `brand-600`   | `brand-300` | `#7f56d9`         | `#d6bbfb`        |
| `--color-fg-success-secondary`     | `success-500` | _constant_  | `#17b26a`         | `#17b26a`        |
| `--color-fg-brand-secondary`       | `brand-500`   | `brand-400` | `#9e77ed`         | `#b692f6`        |
| `--color-fg-error-secondary`       | `error-500`   | `error-400` | `#f04438`         | `#f97066`        |

### Borders (8)

| role                           | light                | dark          | light resolves to | dark resolves to |
| ------------------------------ | -------------------- | ------------- | ----------------- | ---------------- |
| `--color-border-secondary`     | `gray-200`           | `gray-800`    | `#eaecf0`         | `#1d2939`        |
| `--color-border-primary`       | `gray-300`           | `gray-700`    | `#d0d5dd`         | `#344054`        |
| `--color-border-tertiary`      | `gray-100`           | `gray-900`    | `#f2f4f7`         | `#101828`        |
| `--color-border-secondary_alt` | `oklch(0 0 0 / 0.1)` | `gray-800`    | `#0000001a`       | `#1d2939`        |
| `--color-border-brand`         | `brand-500`          | `brand-400`   | `#9e77ed`         | `#b692f6`        |
| `--color-border-error_subtle`  | `error-300`          | `error-700`   | `#fda29b`         | `#b42318`        |
| `--color-border-success`       | `success-300`        | `success-700` | `#75e0a7`         | `#067647`        |
| `--color-border-warning`       | `warning-300`        | `warning-700` | `#fec84b`         | `#b54708`        |

### Focus ring (2)

| role                       | light       | dark       | light resolves to | dark resolves to |
| -------------------------- | ----------- | ---------- | ----------------- | ---------------- |
| `--color-focus-ring`       | `brand-500` | _constant_ | `#9e77ed`         | `#9e77ed`        |
| `--color-focus-ring-error` | `error-500` | _constant_ | `#f04438`         | `#f04438`        |

### Utility (per-hue badge/tag ramp) (42)

| role                          | light              | dark               | light resolves to | dark resolves to |
| ----------------------------- | ------------------ | ------------------ | ----------------- | ---------------- |
| `--color-utility-blue-50`     | `#f5faff`          | `#2e90fa` @24%     | `#f5faff`         | `#2e90fa3d`      |
| `--color-utility-blue-700`    | `#175cd3`          | `#84d4ff`          | `#175cd3`         | `#84d4ff`        |
| `--color-utility-blue-200`    | `#b2ddff`          | `#2e90fa` @40%     | `#b2ddff`         | `#2e90fa66`      |
| `--color-utility-neutral-50`  | `gray-50`          | `gray-900`         | `#f9fafb`         | `#101828`        |
| `--color-utility-neutral-700` | `gray-700`         | `gray-300`         | `#344054`         | `#d0d5dd`        |
| `--color-utility-neutral-200` | `gray-200`         | `gray-700`         | `#eaecf0`         | `#344054`        |
| `--color-utility-brand-50`    | `brand-50`         | `brand-500` @24%   | `#f9f5ff`         | `#9e77ed3d`      |
| `--color-utility-brand-700`   | `brand-700`        | `brand-300`        | `#6941c6`         | `#d6bbfb`        |
| `--color-utility-brand-200`   | `brand-200`        | `brand-500` @40%   | `#e9d7fe`         | `#9e77ed66`      |
| `--color-utility-green-50`    | `success-50`       | `success-500` @24% | `#ecfdf3`         | `#17b26a3d`      |
| `--color-utility-green-700`   | `success-700`      | `success-300`      | `#067647`         | `#75e0a7`        |
| `--color-utility-green-200`   | `success-200`      | `success-500` @40% | `#abefc6`         | `#17b26a66`      |
| `--color-utility-amber-50`    | `warning-50`       | `warning-500` @24% | `#fffaeb`         | `#f790093d`      |
| `--color-utility-amber-700`   | `warning-700`      | `warning-300`      | `#b54708`         | `#fec84b`        |
| `--color-utility-amber-200`   | `warning-200`      | `warning-500` @40% | `#fedf89`         | `#f7900966`      |
| `--color-utility-red-50`      | `error-50`         | `error-500` @24%   | `#fef3f2`         | `#f044383d`      |
| `--color-utility-red-700`     | `error-700`        | `error-300`        | `#b42318`         | `#fda29b`        |
| `--color-utility-red-200`     | `error-200`        | `error-500` @40%   | `#fecdca`         | `#f0443866`      |
| `--color-utility-neutral-500` | `gray-500`         | _constant_         | `#667085`         | `#667085`        |
| `--color-utility-brand-500`   | `brand-500`        | _constant_         | `#9e77ed`         | `#9e77ed`        |
| `--color-utility-green-500`   | `success-500`      | _constant_         | `#17b26a`         | `#17b26a`        |
| `--color-utility-amber-500`   | `warning-500`      | _constant_         | `#f79009`         | `#f79009`        |
| `--color-utility-red-500`     | `error-500`        | _constant_         | `#f04438`         | `#f04438`        |
| `--color-utility-blue-500`    | `#2e90fa`          | _constant_         | `#2e90fa`         | `#2e90fa`        |
| `--color-utility-neutral-600` | `gray-500`         | `gray-400`         | `#667085`         | `#98a2b3`        |
| `--color-utility-brand-600`   | `brand-500`        | `brand-400`        | `#9e77ed`         | `#b692f6`        |
| `--color-utility-green-600`   | `success-600`      | `success-400`      | `#079455`         | `#47cd89`        |
| `--color-utility-amber-600`   | `warning-600`      | `warning-400`      | `#dc6803`         | `#fdb022`        |
| `--color-utility-red-600`     | `error-500`        | `error-400`        | `#f04438`         | `#f97066`        |
| `--color-utility-blue-600`    | `#2e90fa`          | `#53b1fd`          | `#2e90fa`         | `#53b1fd`        |
| `--color-utility-neutral-100` | `gray-100`         | `gray-800`         | `#f2f4f7`         | `#1d2939`        |
| `--color-utility-brand-100`   | `brand-100`        | `brand-500` @32%   | `#f4ebff`         | `#9e77ed52`      |
| `--color-utility-green-100`   | `success-100`      | `success-500` @32% | `#dcfae6`         | `#17b26a52`      |
| `--color-utility-amber-100`   | `warning-100`      | `warning-500` @32% | `#fef0c7`         | `#f7900952`      |
| `--color-utility-red-100`     | `error-100`        | `error-500` @32%   | `#fee4e2`         | `#f0443852`      |
| `--color-utility-blue-100`    | `#d1e9ff`          | `#2e90fa` @32%     | `#d1e9ff`         | `#2e90fa52`      |
| `--color-utility-info-50`     | `utility-blue-50`  | `utility-blue-50`  | `#f5faff`         | `#2e90fa3d`      |
| `--color-utility-info-700`    | `utility-blue-700` | `utility-blue-700` | `#175cd3`         | `#84d4ff`        |
| `--color-utility-info-200`    | `utility-blue-200` | `utility-blue-200` | `#b2ddff`         | `#2e90fa66`      |
| `--color-utility-info-500`    | `utility-blue-500` | _constant_         | `#2e90fa`         | `#2e90fa`        |
| `--color-utility-info-600`    | `utility-blue-600` | `utility-blue-600` | `#2e90fa`         | `#53b1fd`        |
| `--color-utility-info-100`    | `utility-blue-100` | `utility-blue-100` | `#d1e9ff`         | `#2e90fa52`      |

### Illustration (4)

| role                          | light      | dark       | light resolves to | dark resolves to |
| ----------------------------- | ---------- | ---------- | ----------------- | ---------------- |
| `--color-illustration-gray-1` | `gray-50`  | `gray-900` | `#f9fafb`         | `#101828`        |
| `--color-illustration-gray-2` | `gray-100` | `gray-800` | `#f2f4f7`         | `#1d2939`        |
| `--color-illustration-gray-3` | `gray-200` | `gray-700` | `#eaecf0`         | `#344054`        |
| `--color-illustration-gray-4` | `gray-300` | `gray-600` | `#d0d5dd`         | `#475467`        |

### Component (2)

| role                              | light      | dark       | light resolves to | dark resolves to |
| --------------------------------- | ---------- | ---------- | ----------------- | ---------------- |
| `--color-tooltip-supporting-text` | `gray-300` | _constant_ | `#d0d5dd`         | `#d0d5dd`        |
| `--color-verified`                | `#2e90fa`  | _constant_ | `#2e90fa`         | `#2e90fa`        |

### Radii · shadows · motion

Not colour, and not typography (that is [`typography.md`](./typography.md)) — the rest of the
`@theme` block, verbatim.

| token                      | value                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `--textarea-resize-handle` | `url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='18'%20height='18'%20viewBox='0…`   |
| `--radius-xs`              | `0.25rem`                                                                                                        |
| `--radius-sm`              | `0.375rem`                                                                                                       |
| `--radius-md`              | `0.5rem`                                                                                                         |
| `--radius-lg`              | `0.625rem`                                                                                                       |
| `--radius-xl`              | `0.75rem`                                                                                                        |
| `--radius-2xl`             | `1rem`                                                                                                           |
| `--radius-full`            | `9999px`                                                                                                         |
| `--shadow-xs`              | `0 1px 2px 0 oklch(0 0 0 / 0.05)`                                                                                |
| `--shadow-sm`              | `0 1px 3px 0 oklch(0 0 0 / 0.1), 0 1px 2px -1px oklch(0 0 0 / 0.1)`                                              |
| `--shadow-lg`              | `0 12px 16px -4px oklch(0 0 0 / 0.08), 0 4px 6px -2px oklch(0 0 0 / 0.03), 0 2px 2px -1px oklch(0 0 0 / 0.04)`   |
| `--shadow-xl`              | `0 20px 24px -4px oklch(0 0 0 / 0.08), 0 8px 8px -4px oklch(0 0 0 / 0.03), 0 3px 3px -1.5px oklch(0 0 0 / 0.04)` |
| `--shadow-2xl`             | `0 24px 48px -12px oklch(0 0 0 / 0.18), 0 4px 4px -2px oklch(0 0 0 / 0.04)`                                      |
| `--shadow-3xl`             | `0 32px 64px -12px oklch(0 0 0 / 0.14), 0 5px 5px -2.5px oklch(0 0 0 / 0.04)`                                    |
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
