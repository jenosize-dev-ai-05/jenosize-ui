# jenosizeui — Theme Tokens

> The single source of truth for **color, radius, shadow, and sizing** tokens in `jenosizeui`.
> Typography lives in [`typography.md`](./typography.md). Both blocks are concatenated into the
> shipped **`theme.css`** (exported as `jenosizeui/theme.css`).

`jenosizeui` is an opinionated, me-only library. There are **no arbitrary color/style props**. Every
component references the **semantic role tokens** below (never a raw ramp stop, except inside this
theme layer). Component specs reference token **names** only — never hardcoded values.

- **Styling stack:** Tailwind CSS v4, CSS-first (`@theme`), no `tailwind.config.js`.
- **Color space:** `oklch` for perceptual uniformity across the ramps (hex fallbacks are fine but we
  ship `oklch`). Modern browsers gamut-map automatically.
- **Brand hue:** a single confident **indigo-violet** (`H ≈ 272`). Neutral gray is **cool** (`H ≈ 264`,
  very low chroma) so it sits in the same family as brand without looking tinted.
- **Dark mode:** `.dark` class strategy — semantic roles are re-pointed at darker ramp stops. The
  primitive ramps never change.

---

## 1. The `@theme` block (real values)

```css
/* theme.css — part 1 of 2 (colors / radii / shadows). Part 2 = typography.md */
@import "tailwindcss";

/* Class-based dark mode (so `dark:` utilities track the .dark class, not the OS) */
@custom-variant dark (&:where(.dark, .dark *));

@theme {
  /* ─────────────────────────── Primitive: Neutral (cool gray, H≈264) ─────────── */
  --color-gray-25: oklch(0.988 0.002 264);
  --color-gray-50: oklch(0.985 0.003 264);
  --color-gray-100: oklch(0.967 0.004 264);
  --color-gray-200: oklch(0.928 0.006 264);
  --color-gray-300: oklch(0.872 0.008 264);
  --color-gray-400: oklch(0.707 0.014 264);
  --color-gray-500: oklch(0.566 0.018 264);
  --color-gray-600: oklch(0.47 0.018 264);
  --color-gray-700: oklch(0.396 0.016 264);
  --color-gray-800: oklch(0.29 0.014 264);
  --color-gray-900: oklch(0.226 0.013 264);
  --color-gray-950: oklch(0.157 0.012 264);

  /* ─────────────────────────── Primitive: Brand (indigo-violet, H≈272) ────────── */
  --color-brand-25: oklch(0.984 0.008 272);
  --color-brand-50: oklch(0.969 0.016 272);
  --color-brand-100: oklch(0.942 0.032 272);
  --color-brand-200: oklch(0.894 0.06 272);
  --color-brand-300: oklch(0.82 0.1 272);
  --color-brand-400: oklch(0.7 0.16 272);
  --color-brand-500: oklch(0.606 0.205 272);
  --color-brand-600: oklch(0.535 0.224 272);
  --color-brand-700: oklch(0.472 0.205 272);
  --color-brand-800: oklch(0.4 0.17 272);
  --color-brand-900: oklch(0.345 0.135 272);
  --color-brand-950: oklch(0.255 0.1 272);

  /* ─────────────────────────── Primitive: Success (green, H≈156) ──────────────── */
  --color-success-25: oklch(0.984 0.01 156);
  --color-success-50: oklch(0.974 0.02 156);
  --color-success-100: oklch(0.945 0.045 156);
  --color-success-200: oklch(0.9 0.075 156);
  --color-success-300: oklch(0.825 0.11 156);
  --color-success-400: oklch(0.73 0.14 156);
  --color-success-500: oklch(0.64 0.15 156);
  --color-success-600: oklch(0.56 0.14 156);
  --color-success-700: oklch(0.475 0.118 156);
  --color-success-800: oklch(0.4 0.095 156);
  --color-success-900: oklch(0.34 0.075 156);
  --color-success-950: oklch(0.255 0.055 156);

  /* ─────────────────────────── Primitive: Warning (amber, H≈70) ───────────────── */
  --color-warning-25: oklch(0.987 0.012 85);
  --color-warning-50: oklch(0.975 0.025 82);
  --color-warning-100: oklch(0.945 0.055 80);
  --color-warning-200: oklch(0.905 0.09 78);
  --color-warning-300: oklch(0.855 0.125 75);
  --color-warning-400: oklch(0.805 0.15 72);
  --color-warning-500: oklch(0.76 0.155 70);
  --color-warning-600: oklch(0.685 0.155 62);
  --color-warning-700: oklch(0.56 0.13 52);
  --color-warning-800: oklch(0.47 0.105 48);
  --color-warning-900: oklch(0.4 0.085 48);
  --color-warning-950: oklch(0.29 0.06 48);

  /* ─────────────────────────── Primitive: Error (red, H≈25) ───────────────────── */
  --color-error-25: oklch(0.985 0.007 20);
  --color-error-50: oklch(0.971 0.015 20);
  --color-error-100: oklch(0.936 0.032 20);
  --color-error-200: oklch(0.885 0.06 22);
  --color-error-300: oklch(0.81 0.11 24);
  --color-error-400: oklch(0.71 0.175 25);
  --color-error-500: oklch(0.637 0.22 25);
  --color-error-600: oklch(0.575 0.225 27);
  --color-error-700: oklch(0.505 0.2 27);
  --color-error-800: oklch(0.43 0.165 27);
  --color-error-900: oklch(0.375 0.135 27);
  --color-error-950: oklch(0.27 0.095 27);

  /* ─────────────────────────── Semantic roles — LIGHT defaults ────────────────── */
  /* Surfaces */
  --color-bg: #ffffff; /* page / primary surface          */
  --color-bg-subtle: var(--color-gray-50); /* secondary surface, zebra rows   */
  --color-bg-muted: var(--color-gray-100); /* hovered rows, inset wells       */
  --color-bg-muted-hover: var(--color-gray-200); /* hover on a muted fill (Switch off-track) */
  --color-bg-ghost-hover: color-mix(in oklab, var(--color-fg) 6%, transparent); /* ghost hover — relative to its host */
  --color-bg-selected: color-mix(in oklab, var(--color-fg) 3%, transparent); /* a NEUTRAL selected row   */
  --color-bg-selected-hover: color-mix(in oklab, var(--color-fg) 8%, transparent); /* …and its hover     */
  --color-bg-brand: var(--color-brand-600); /* solid brand fill (buttons)      */
  --color-bg-brand-hover: var(--color-brand-700); /* brand fill, hover               */
  --color-bg-brand-soft: var(--color-brand-50); /* tinted brand surface / badges   */

  /* Foreground (text + icons) */
  --color-fg: var(--color-gray-900); /* primary text                    */
  --color-fg-muted: var(--color-gray-600); /* secondary text, helper text     */
  --color-fg-subtle: var(--color-gray-500); /* placeholder, disabled-adjacent  */
  --color-fg-disabled: var(--color-gray-400); /* disabled text/icon              */
  --color-fg-brand: var(--color-brand-700); /* brand text / links              */
  --color-fg-on-brand: #ffffff; /* text/icon on a brand fill       */

  /* Borders */
  --color-border: var(--color-gray-200); /* default hairline                */
  --color-border-strong: var(--color-gray-300); /* checkbox/radio rest, input hover, emphasized dividers */
  --color-border-brand: var(--color-brand-500); /* focused/active control border   */
  --color-border-error: var(--color-error-300); /* invalid input border            */
  --color-border-success: var(--color-success-300); /* success outline badge/border    */
  --color-border-warning: var(--color-warning-300); /* warning outline badge/border    */

  /* Focus ring */
  --color-ring: var(--color-brand-500); /* focus-visible ring              */
  --color-ring-error: var(--color-error-500); /* focus ring on invalid control   */

  /* Feedback foreground / soft surfaces */
  --color-fg-success: var(--color-success-600);
  --color-fg-warning: var(--color-warning-700);
  --color-fg-error: var(--color-error-600);
  --color-bg-success-soft: var(--color-success-50);
  --color-bg-warning-soft: var(--color-warning-50);
  --color-bg-error-soft: var(--color-error-50);
  --color-bg-error: var(--color-error-600); /* solid error fill (destructive btn, solid-error badge) */
  --color-bg-error-hover: var(--color-error-700); /* solid error fill, hover         */

  /* ─────────────────────────── Radii ──────────────────────────────────────────── */
  --radius-xs: 0.25rem; /*  4px — checkboxes, tiny chips        */
  --radius-sm: 0.375rem; /*  6px — badges, small inputs          */
  --radius-md: 0.5rem; /*  8px — buttons, inputs (DEFAULT)     */
  --radius-lg: 0.625rem; /* 10px — large buttons, list items     */
  --radius-xl: 0.75rem; /* 12px — cards, popovers               */
  --radius-2xl: 1rem; /* 16px — modals, large containers      */
  --radius-full: 9999px; /* pills, avatars, switches             */

  /* ─────────────────────────── Shadows (cool gray, low opacity) ───────────────── */
  --shadow-xs: 0 1px 2px 0 oklch(0.226 0.013 264 / 0.05);
  --shadow-sm: 0 1px 3px 0 oklch(0.226 0.013 264 / 0.1), 0 1px 2px -1px oklch(0.226 0.013 264 / 0.06);
  --shadow-md: 0 4px 8px -2px oklch(0.226 0.013 264 / 0.1), 0 2px 4px -2px oklch(0.226 0.013 264 / 0.06);
  --shadow-lg: 0 12px 16px -4px oklch(0.226 0.013 264 / 0.08), 0 4px 6px -2px oklch(0.226 0.013 264 / 0.03);
  --shadow-xl: 0 20px 24px -4px oklch(0.226 0.013 264 / 0.08), 0 8px 8px -4px oklch(0.226 0.013 264 / 0.03);
}

/* ─────────────────────────── Semantic roles — DARK remap (.dark) ─────────────── */
/* Only the semantic roles change. The utilities reference var(--color-*), so this
   cascade override flips the whole UI without touching component classes. */
.dark {
  /* Surfaces */
  --color-bg: var(--color-gray-950);
  --color-bg-subtle: var(--color-gray-900);
  --color-bg-muted: var(--color-gray-800);
  --color-bg-muted-hover: var(--color-gray-700);
  --color-bg-ghost-hover: color-mix(in oklab, var(--color-fg) 7%, transparent); /* re-tuned, not copied */
  --color-bg-selected: color-mix(in oklab, var(--color-fg) 4%, transparent); /* re-tuned, not copied     */
  --color-bg-selected-hover: color-mix(in oklab, var(--color-fg) 10%, transparent);
  --color-bg-brand: var(--color-brand-600);
  --color-bg-brand-hover: var(--color-brand-500);
  --color-bg-brand-soft: oklch(0.345 0.135 272 / 0.3); /* brand-900 @ 30% */

  /* Foreground */
  --color-fg: var(--color-gray-50);
  --color-fg-muted: var(--color-gray-400);
  --color-fg-subtle: var(--color-gray-500);
  --color-fg-disabled: var(--color-gray-600);
  --color-fg-brand: var(--color-brand-300);
  --color-fg-on-brand: #ffffff;

  /* Borders */
  --color-border: var(--color-gray-800);
  --color-border-strong: var(--color-gray-700);
  --color-border-brand: var(--color-brand-400);
  --color-border-error: var(--color-error-700);
  --color-border-success: var(--color-success-700);
  --color-border-warning: var(--color-warning-700);

  /* Focus ring */
  --color-ring: var(--color-brand-400);
  --color-ring-error: var(--color-error-500);

  /* Feedback */
  --color-fg-success: var(--color-success-400);
  --color-fg-warning: var(--color-warning-400);
  --color-fg-error: var(--color-error-400);
  --color-bg-success-soft: oklch(0.34 0.075 156 / 0.3);
  --color-bg-warning-soft: oklch(0.4 0.085 48 / 0.3);
  --color-bg-error-soft: oklch(0.375 0.135 27 / 0.3);
  --color-bg-error: var(--color-error-600);
  --color-bg-error-hover: var(--color-error-500);
}
```

> **Why this works:** Tailwind v4 emits color utilities as `background-color: var(--color-bg)` etc.
> Because the utility references the variable (not its resolved value), redefining `--color-bg` inside
> `.dark` cascades to every element under `.dark`. The `@custom-variant dark` line additionally makes
> raw `dark:` utilities follow the class.

---

## 2. Semantic role → primitive mapping

| Role token                  | Light      | Dark       | Use                                                          |
| --------------------------- | ---------- | ---------- | ------------------------------------------------------------ |
| `--color-bg`                | `#ffffff`  | `gray-950` | Page / card surface                                          |
| `--color-bg-subtle`         | `gray-50`  | `gray-900` | Secondary surface, table stripes                             |
| `--color-bg-muted`          | `gray-100` | `gray-800` | Hover rows, inset wells                                      |
| `--color-bg-muted-hover`    | `gray-200` | `gray-700` | Hover on a muted fill (Switch off-track hover)               |
| `--color-bg-ghost-hover`    | `fg @6%`   | `fg @7%`   | A ghost's hover wash — translucent, so it steps off any host |
| `--color-bg-selected`       | `fg @3%`   | `fg @4%`   | A NEUTRAL selected row (Tree). No gray STOP fits — see below |
| `--color-bg-selected-hover` | `fg @8%`   | `fg @10%`  | Hover on that selected row                                   |

> **Why `bg-selected` is a wash and not a stop.** `--color-bg-muted` and `--color-border` are the same
> ramp stop, and **which one differs per theme** — `border` is gray-200 in light but gray-800 in dark,
> so `bg-muted` equals `border` exactly in dark while `bg-muted-hover` equals it exactly in light. A
> component that fills a row AND draws hairlines inside it (Tree's guide rules) cannot take both from
> the same stop, and in light there is no stop between the ghost wash (`#f1f1f2`) and `border`
> (`#eaecf0`). That collision is now gated: `pnpm contrast` fails if `border-strong` comes within
> 1.2:1 of any row fill (pointed back at `border`, it reports **1.006:1** against
> `bg-selected-hover` — the same colour).
>
> **The weight is sampled, not reasoned.** The reference's selected band measures `#f8f8f8`
> (luminance 0.9387); `fg @3%` reproduces it at `#f8f8f9` / 0.9393. That is **lighter than the 6%
> ghost hover** — a selected row is deliberately not the heaviest fill, because the checkbox carries
> the state and a fill that out-shouts hover reads as a pressed button (`fg @10%`, 0.800, looked
> exactly like that). Measured ladder over a white card: idle 1.000 · selected 0.939 · hover 0.880 ·
> selected+hover 0.846. Dark has no reference to sample, so it keeps the same RELATIONSHIP: idle
> `#0c111d` · selected `#151a25` · hover `#1d212c` · selected+hover `#232834`. Every value measured in
> the browser, not derived on paper.
> | `--color-bg-brand` | `brand-600` | `brand-600` | Solid brand fill (primary button) |
> | `--color-bg-brand-hover` | `brand-700` | `brand-500` | Brand fill hover |
> | `--color-bg-brand-soft` | `brand-50` | `brand-900 @30%` | Tinted brand chips / selected rows |
> | `--color-fg` | `gray-900` | `gray-50` | Primary text/icon |
> | `--color-fg-muted` | `gray-600` | `gray-400` | Secondary / helper text |
> | `--color-fg-subtle` | `gray-500` | `gray-500` | Placeholder text |
> | `--color-fg-disabled` | `gray-400` | `gray-600` | Disabled text/icon |
> | `--color-fg-brand` | `brand-700` | `brand-300` | Links, brand text |
> | `--color-fg-on-brand` | `#ffffff` | `#ffffff` | Text/icon on a brand fill |
> | `--color-border` | `gray-200` | `gray-800` | Default hairline borders/dividers |
> | `--color-border-strong` | `gray-300` | `gray-700` | Checkbox/radio rest border, input hover border, strong dividers |
> | `--color-border-brand` | `brand-500` | `brand-400` | Active/focused control border |
> | `--color-border-error` | `error-300` | `error-700` | Invalid input border |
> | `--color-border-success` | `success-300` | `success-700` | Success outline badge border |
> | `--color-border-warning` | `warning-300` | `warning-700` | Warning outline badge border |
> | `--color-ring` | `brand-500` | `brand-400` | `focus-visible` ring |
> | `--color-ring-error` | `error-500` | `error-500` | Focus ring on invalid control |
> | `--color-fg-success` | `success-600` | `success-400` | Success text/icon |
> | `--color-fg-warning` | `warning-700` | `warning-400` | Warning text/icon |
> | `--color-fg-error` | `error-600` | `error-400` | Error text/icon |
> | `--color-bg-success-soft` | `success-50` | `success-900 @30%` | Success banner/badge fill |
> | `--color-bg-warning-soft` | `warning-50` | `warning-900 @30%` | Warning banner/badge fill |
> | `--color-bg-error-soft` | `error-50` | `error-900 @30%` | Error banner/badge fill |
> | `--color-bg-error` | `error-600` | `error-600` | Solid error fill (destructive button, solid-error badge) |
> | `--color-bg-error-hover` | `error-700` | `error-500` | Solid error fill hover |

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

**Rule for component specs:** consume **semantic roles** (`--color-bg`, `--color-fg-muted`,
`--color-ring`, …). Reach for a raw ramp stop (`--color-brand-600`) only when no semantic role fits;
prefer adding a role over hardcoding.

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
- **`oklch` ramps.** Perceptually even steps mean `gray-600` text on `gray-50` has predictable
  contrast, and dark-mode stops feel like true mirror images rather than ad-hoc picks.
- **Semantic indirection.** Components never name a ramp stop directly, so dark mode and any future
  re-tone is a change to ~25 role tokens, not a sweep across every component.
- **Subtle, layered shadows.** Two-layer, low-opacity, cool-gray shadows read as "lifted paper", not
  drop shadows — matching the clean Untitled UI feel.
- **Tight radius + size scales.** A few fixed stops (8px default control radius, 36/40/44 heights)
  enforce visual rhythm and remove per-component bikeshedding.
