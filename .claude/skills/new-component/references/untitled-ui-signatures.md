# Untitled UI — Design DNA & jenosizeui Crosswalk

This file teaches an agent how Untitled UI React (UUI) is actually built, so any component can be ported 1:1 by _understanding_ (not screenshot-matching). Every UUI value is mapped to a jenosizeui semantic token from `src/styles/theme.css`. Free-tier (MIT) only.

## 0. The one rule: map by STOP NUMBER, not by sampled hex

UUI React **v8** moved every non-brand role onto **Tailwind v4's built-in ramps**, so v8's `neutral` is a pure hue-less gray (`neutral-900 #171717`, `neutral-500 #737373`) and `error/warning/success` = Tailwind `red/yellow/green`. **jenosizeui deliberately tracks the _classic / pre-v8_ Untitled UI ramps**: a cool-blue gray (`gray-900 #101828`, `gray-700 #344054`, `gray-500 #667085`) plus UUI's custom `error #d92d20`, `success #17b26a`, `warning #f79009` — the colors that still live in UUI's `.storybook/colors.css` and that _exactly_ match ours. The brand purple (`brand-600 #7f56d9`) is identical in both eras.

Consequence: the **semantic stop numbers line up 1:1**, but the absolute hue differs. When reading a UUI source file, map by the stop it picks (e.g. `border-primary = neutral-300` → our `border-strong = gray-300`). **Never sample a current v8 docs screenshot's gray and assume it equals ours.**

## 1. Color & text hierarchy → our tokens

UUI splits color by **use**, not by value, into 5 namespaces, each with a `primary > secondary > tertiary > quaternary` hierarchy plus `_hover / _on-brand / _alt / _subtle` modifiers:

- `text-*` — text glyphs only
- `fg-*` — icons / foreground glyphs
- `bg-*` — surfaces
- `border-*` — borders (mirrored as `ring-color-*`, `outline-color-*`, `background-color-*` aliases)
- `utility-*` — categorical/badge/chart colors (blue, indigo, purple, pink, orange, sky, emerald, amber, …) that auto-flip in dark mode

Critical subtlety: **`text-quaternary` (neutral-500) and `fg-quaternary` (neutral-400) are different stops** — text is one step darker than the same-rank icon color. UUI's dark-mode class is `.dark-mode`; ours is `.dark`.

### Text colors (UUI light/dark → our token)

| UUI role                         | light / dark stop | our token                                    | note                                         |
| -------------------------------- | ----------------- | -------------------------------------------- | -------------------------------------------- |
| text-primary                     | neutral-900 / 50  | `fg` (gray-900/50)                           | body, headings                               |
| text-secondary                   | neutral-700 / 300 | `fg-secondary` (gray-700/300)                | **form labels**, secondary button text       |
| text-tertiary                    | neutral-600 / 400 | `fg-muted` (gray-600/400)                    | hint/helper text, tertiary button            |
| text-quaternary                  | neutral-500 / 400 | `fg-subtle` (gray-500/500)                   | faint meta text                              |
| text-placeholder                 | neutral-500       | `fg-subtle` via `placeholder:text-fg-subtle` | input placeholder                            |
| text-brand-secondary             | brand-700 / 300   | `fg-brand` (brand-700/300)                   | links, link button                           |
| text-primary_on-brand            | white             | `fg-on-brand` (#fff)                         | text on brand fill                           |
| text-secondary/tertiary_on-brand | brand-200         | _(none — add if building brand sections)_    |                                              |
| text-quaternary_on-brand         | brand-300         | _(none)_                                     |                                              |
| _(no text-disabled token)_       | —                 | `fg-disabled` (gray-400/600)                 | UUI uses opacity-50; we add an explicit role |

### Foreground / icon colors

| UUI role                          | light / dark        | our token                                               |
| --------------------------------- | ------------------- | ------------------------------------------------------- |
| fg-primary                        | neutral-900 / white | `fg`                                                    |
| fg-secondary                      | neutral-700 / 300   | `fg-secondary`                                          |
| fg-tertiary                       | neutral-600 / 400   | `fg-muted`                                              |
| fg-quaternary (**resting icons**) | neutral-400 / 600   | `fg-quaternary` (gray-400/500)                          |
| fg-brand-primary                  | brand-600 / 500     | `fg-brand` (brand-700/300) — _close, one stop darker_   |
| fg-error-primary                  | red-600 / 500       | `fg-error` (error-600/400)                              |
| fg-success/warning-primary        | green/yellow-600    | `fg-success` (success-600) / `fg-warning` (warning-700) |

### Background / surface colors

| UUI role                                       | light / dark                      | our token                                            |
| ---------------------------------------------- | --------------------------------- | ---------------------------------------------------- |
| bg-primary                                     | white / neutral-950               | `bg`                                                 |
| bg-secondary                                   | neutral-50 / 900                  | `bg-subtle`                                          |
| bg-tertiary                                    | neutral-100 / 800                 | `bg-muted`                                           |
| bg-quaternary                                  | neutral-200 / 700                 | `bg-muted-hover`                                     |
| bg-brand-solid / _hover                        | brand-600 / 700                   | `bg-brand` / `bg-brand-hover`                        |
| bg-brand-primary (soft)                        | brand-50                          | `bg-brand-soft`                                      |
| bg-brand-secondary                             | brand-100                         | _(none)_                                             |
| bg-secondary-solid                             | neutral-600                       | `bg-neutral-solid` (gray-600)                        |
| bg-primary-solid (**dark tooltip/solid chip**) | neutral-950                       | _(none — Tooltip improvises)_                        |
| bg-{error,warning,success}-solid               | *-600                             | `bg-error` / `bg-warning-solid` / `bg-success-solid` |
| bg-{error,warning,success}-primary (soft)      | *-50                              | `bg-*-soft`                                          |
| bg-{error,warning,success}-secondary           | *-100                             | _(none — single soft tier)_                          |
| bg-overlay                                     | solid neutral-950, opacity at use | `bg-overlay` (gray-950 @ 50% baked-in)               |

### Border + focus-ring colors

| UUI role                                        | light / dark           | our token                                                 |
| ----------------------------------------------- | ---------------------- | --------------------------------------------------------- |
| border-primary (**default control/input edge**) | neutral-300 / 700      | `border-strong` (gray-300/700)                            |
| border-secondary (dividers)                     | neutral-200 / 800      | `border` (gray-200/800)                                   |
| border-tertiary                                 | neutral-100            | _(none)_                                                  |
| border-brand                                    | brand-500 / 400        | `border-brand`                                            |
| border-error_subtle (**resting invalid input**) | red-300 / 500          | `border-error` (error-300/700)                            |
| border-error (strong)                           | red-500                | _(only `ring-error`=error-500; no strong border-error)_   |
| _(no border-success/warning in UUI)_            | —                      | `border-success`/`border-warning` (*-300) — **ours-only** |
| --color-focus-ring                              | brand-500 (both modes) | `ring` (brand-500 / **brand-400 in dark**)                |
| --color-focus-ring-error                        | red-500 (both modes)   | `ring-error` (error-500)                                  |

**quaternary/subtle crosswalk (memorize):** our `fg-subtle` = UUI `text-quaternary`/`text-placeholder` (gray-500); our `fg-quaternary` = UUI `fg-quaternary` resting-icon stop (gray-400).

_*utility-* layer:_* we ship only brand/gray(neutral)/success/warning/error feedback roles. We **cannot** express UUI's full multi-color badge/tag palette (blue, indigo, purple, pink, orange…) until a `utility-*` layer is added. Treat multi-color badges as out of scope for now.

## 2. Elevation & skeuomorphic shadows

### Standard scale — UUI is verbatim, pure-black `rgba(0,0,0,α)`

```
--shadow-xs:  0 1px 2px              rgba(0,0,0,.05)
--shadow-sm:  0 1px 3px /.1,         0 1px 2px -1px /.1
--shadow-md:  0 4px 6px -1px /.1,    0 2px 4px -2px /.06
--shadow-lg:  0 12px 16px -4px /.08, 0 4px 6px -2px /.03, 0 2px 2px -1px /.04
--shadow-xl:  0 20px 24px -4px /.08, 0 8px 8px -4px /.03, 0 3px 3px -1.5px /.04
--shadow-2xl: 0 24px 48px -12px /.18,0 4px 4px -2px /.04
--shadow-3xl: 0 32px 64px -12px /.14,0 5px 5px -2.5px /.04
```

**Ours** uses a deliberate cool-gray tint `oklch(0.226 0.013 264 / α)` across the whole scale and drops/merges some trailing layers (sm 2nd layer at .06 not .1; md first layer `4px 8px -2px`; lg/xl missing the small 3rd layer; 2xl missing the 2nd layer; no `--shadow-3xl`). Geometry is close, tint is intentionally ours.

### Skeuomorphic button look = TWO pieces (UUI)

1. **Shadow** `--shadow-xs-skeuomorphic = var(--shadow-skeuomorphic), var(--shadow-xs)` where
   `--shadow-skeuomorphic = 0 0 0 1px rgba(0,0,0,.18) inset, 0 -2px 0 0 rgba(0,0,0,.05) inset` — i.e. a 1px **dark** inset ring + a 2px **bottom** inner dark line. No white in the shadow.
2. **White top gloss** = a `before:` pseudo-element on **solid fills only**: `relative` root + `before:absolute before:inset-px before:border before:border-white/12 before:mask-b-from-0% before:rounded-[7px]` (outer 8px radius − 1px inset = 7px). The mask fades the white border out toward the bottom, so the highlight is strongest at the top.

Applied to **primary + destructive** (white gloss) and to **secondary** as well (shadow-xs-skeuomorphic, _without_ the white before:). Solid variants also carry `ring-1 ring-transparent ring-inset` as a border slot.

**Ours diverges:** `--shadow-skeuomorphic` bakes an inset **TOP white** line `inset 0 1px 0 0 oklch(1 0 0 /0.12)` _into_ the shadow (dropping UUI's bottom-dark inset and the `before:` overlay). Button.tsx primary/destructive use `shadow-skeuomorphic` but have **no `before:` and no `relative`**; secondary uses plain `shadow-xs`. The look approximates the gloss but the mechanism differs.

## 3. Focus & interaction states

UUI splits focus into two archetypes by **how the ring is drawn**:

- **INSET controls** (input, select, textarea, combobox): the border _is_ an inset ring — resting `ring-1 ring-primary ring-inset` (gray-300); focus `ring-2 ring-brand ring-inset` (brand-500, no offset); invalid resting `ring-error_subtle` (red-300) → focus `ring-2 ring-error` (red-500). Animated via `transition-shadow duration-100 ease-linear`.
- **OUTSET controls** (button, checkbox, radio, toggle — _small size is irrelevant_): a true CSS `outline` — `focus-visible:outline-2 outline-offset-2 outline-brand` (2px ring + 2px **transparent** gap, never clipped); destructive → `outline-error`.

Single focus token: `--color-focus-ring = brand-500` (both modes).

**Hover = one ramp step.** Primary `bg-brand-solid` 600→`_hover` 700; neutral surfaces white→gray-50 (`bg-primary_hover`), text gray-700→gray-800. **Text-entry controls have NO hover** — they react only on focus.

**Disabled = uniform `cursor-not-allowed opacity-50`** on every archetype (button exception: `in-data-input-wrapper:disabled:opacity-100`; links add `pointer-events-none`). Checkbox/radio _additionally_ set `bg-tertiary` (gray-100) on the unchecked box but keep opacity-50, so a disabled+checked box shows a **washed-out brand fill**.

**No pressed/active restyle** in the free tier — press feedback rides on hover.

**Our deltas:** we draw OUTSET focus with `ring-2 ring-offset-2 ring-offset-bg` (the gap is painted with `--color-bg`, not transparent — visible band on tinted surfaces, and the box-shadow ring can be clipped by `overflow-hidden`). Our text-entry uses `transition-colors` (the box-shadow ring is not animated by that → snaps in). Our dark `ring` lightens to brand-400.

## 4. Radius / sizing / spacing per archetype

UUI sets **no `--radius` override** → all radii are Tailwind v4 defaults: `rounded` = 4px, `rounded-md` = 6px, `rounded-lg` = **8px**. Our radii: `xs .25rem(4)`, `sm .375rem(6)`, `md .5rem(8)`, `lg .625rem(10)`, `xl .75rem(12)`, `2xl 1rem(16)`.

| archetype                      | UUI radius                     | our radius                                  |
| ------------------------------ | ------------------------------ | ------------------------------------------- |
| button                         | rounded-lg = **8px**           | `rounded-md` = 8px ✓                        |
| input/select/textarea/combobox | rounded-lg = **8px**           | `rounded-lg` = **10px** ✗ (house deviation) |
| tooltip                        | rounded-lg = 8px               | `rounded-md` = 8px ✓                        |
| checkbox sm / md               | `rounded`(4) / `rounded-md`(6) | `rounded-xs`(4) / `rounded-sm`(6) ✓         |

**Button sizes** (UUI): `sm px-3 py-2 text-sm`; `md px-3.5 py-2.5 text-sm`; `lg px-4 py-2.5 text-md`; gap-1 (sm/md), gap-1.5 (lg); `font-semibold`. Ours uses fixed heights `h-9/h-10/h-11`, matching px and gaps. ✓

**Input sizes** (UUI): `sm px-3 py-2 text-sm`; `md px-3 py-2 text-md`; `lg px-3.5 py-2.5 text-md`. Ours `h-9/h-10/h-11` with matching px, icon `size-4/5/5`. ✓ (radius aside)

**Checkbox:** box `size-4` (sm) / `size-5` (md); glyph `size-3` / `size-3.5`. **Switch:** sm `h-5 w-9 p-0.5` thumb `size-4 translate-x-4`; md `h-6 w-11 p-0.5` thumb `size-5 translate-x-5`. Ours match exactly. ✓

**Badge** (UUI): pill `rounded-full` OR chip `rounded-md` (`rounded-lg` at lg); soft = `bg utility-{c}-50 / text utility-{c}-700 / ring-1 ring-inset utility-{c}-200` + leading dot `utility-{c}-500`. Pill sizes `sm py-0.5 pl-1.5 pr-2 text-xs`, `md py-0.5 pl-2 pr-2.5 text-sm`. Ours is always `rounded-sm`, no pill, no ring on subtle.

## 5. Typography

UUI uses **Inter** (display→`Inter Display` on large sizes) and a two-track scale: body `text-xs/sm/md/lg/xl` and `display-xs..2xl` for headings, with **negative letter-spacing that tightens as size grows** (display sizes ~-2%). Weights: `normal 400 / medium 500 / semibold 600 / bold 700`.

Our `theme.css` mirrors this: `--font-sans` = Inter stack; weights 400/500/600/700; scale `text-xs 12 / sm 14 / md 16 / lg 18 / xl 20 / 2xl 24 / 3xl 30` with line-heights and tracking baked into `--text-*--line-height` / `--text-*--letter-spacing` (tracking goes negative from `lg` up: lg/xl -1%, 2xl -1.8%, 3xl -2%). Our `text-2xl`(24) ≈ UUI `display-xs`; our `text-3xl`(30) ≈ UUI `display-sm`. We do not carry UUI's larger display-md/lg/xl/2xl marketing sizes.

**Role usage (lock these):**

- Form **label** = `text-sm font-medium text-fg-secondary` (gray-700). ✓ in Input/Checkbox/Switch.
- **Hint/helper** = `text-sm text-fg-muted` (gray-600). Error message = `text-sm text-fg-error`.
- **Button label** = `font-semibold`, `text-sm` (sm/md) / `text-md` (lg).
- **Body** = `text-md`; dense UI text = `text-sm`.
- **Badge** = `font-medium`, `text-xs` (sm) / `text-sm` (md).
- **Tooltip** = `text-xs font-medium`.
- **Avatar initials** = `font-semibold`, scaling `text-xs … text-2xl`.

## 6. Per-component signatures (UUI → ours)

**Button.** primary `bg-brand-solid text-white shadow-xs-skeuomorphic ring-1 ring-transparent ring-inset` + white `before:` gloss; secondary `bg-primary text-secondary(gray-700) ring-1 ring-primary(gray-300) ring-inset shadow-xs-skeuomorphic` hover text→`secondary_hover`(gray-800); tertiary `text-tertiary(gray-600)` no bg, hover `bg-primary_hover` + text→`tertiary_hover`(gray-700); link `text-brand-secondary(brand-700)` `justify-normal rounded p-0`, hover color-darken→`brand-secondary_hover`(brand-800) **(NO underline)**; icons uniformly `size-5`. Focus = OUTSET `outline-2 outline-offset-2 outline-brand` (destructive `outline-error`); motion `transition duration-100 ease-linear`; disabled `opacity-50` (keeps a dimmed shadow, no shadow-none). **Ours (audited 2026-06-30 — now 1:1 ✓):** primary/destructive `shadow-skeuomorphic`(token=xs+skeuo) + GLOSS `before:` + `ring-1 ring-inset ring-transparent` slot; secondary `ring-1 ring-inset ring-border-strong shadow-skeuomorphic` + `hover:text-fg-secondary-hover`; tertiary `hover:text-fg-secondary`; link `hover:text-fg-brand-hover` + `justify-normal rounded-xs`, no underline; focus = CSS `outline-ring`/`outline-ring-error`; `transition duration-100 ease-linear`; `[&_svg]:size-5` everywhere; dropped `disabled:shadow-none`. New tokens: `--color-fg-secondary-hover`, `--color-fg-brand-hover`.

**Input / Select / Textarea / Combobox.** wrapper `rounded-lg(8) bg-primary shadow-xs ring-1 ring-primary ring-inset`; focus `ring-2 ring-brand` (inset, recolors the same ring); invalid `ring-error_subtle`→focus `ring-2 ring-error`; disabled `opacity-50`; leading/trailing icons `text-fg-quaternary`(gray-400), interactive trailing hover `fg-quaternary_hover`, error icon `fg-error-secondary`. **Input now matches:** resting `ring-1 ring-inset ring-border-strong`(gray-300) → focus `ring-2` recolors to brand/error (one clean inset line, no gray border underneath), `rounded-md`=**8px**, `shadow-xs`, `transition-shadow duration-100 ease-linear`, icons `fg-quaternary` ✓ (audited 2026-06-30). Still TODO on the family: Select/Textarea rest at a layout `border` (gray-200) with a non-UUI `hover:border-strong` + `transition-colors` — port them to Input's `ring-1 ring-inset ring-border-strong` + `transition-shadow` recipe; Combobox trigger likewise.

**Checkbox / Radio.** box `bg-primary ring-1 ring-primary ring-inset`; checked/indeterminate `bg-brand-solid ring-brand-solid` (fill **and** ring both brand-600 → seamless rim); glyph `text-fg-white size-3/3.5`; focus OUTSET `outline-focus-ring`; disabled `opacity-50 + bg-tertiary` (washed brand when checked). Radio identical, `rounded-full`, inner dot `size-1.5/2`. Ours: uses `border`; checked rim = `border-border-brand`(brand-500) over brand-600 fill (faintly lighter rim); disabled = **color-swap** `bg-bg-muted border-border text-fg-disabled` that **drops the fill** (disabled+checked renders gray, diverging from UUI _and_ our own opacity-50 rule). Ours adds nice unchecked hover (`border-brand` + `bg-brand-soft`).

**Switch / Toggle.** track `rounded-full bg-tertiary(gray-100) ring-[0.5px] ring-secondary ring-inset` → checked `bg-brand-solid`(600), hover `_hover`(700); thumb `rounded-full bg-fg-white shadow-sm`; focus OUTSET; `transition duration-150 ease-linear`. Ours: identical geometry/colors/thumb, but **no resting hairline ring** on the track (reads flatter).

**Badge.** pill `rounded-full` or chip `rounded-md`; soft = `-50 bg / -700 text / ring-1 ring-inset -200 / -500 dot`; solid `bg-{c}-solid text-white`. Ours: always `rounded-sm`(6px), no pill; subtle has **no ring**; gray soft runs darker (`bg-muted`/`text-fg` = gray-100/gray-900 vs UUI gray-50/gray-700); dot = `bg-current` (text color) vs UUI's saturated -500. Solid fills correctly use semantic `-solid` roles.

**Tooltip — DARK by default (biggest divergence).** UUI: `bg-primary-solid` (near-black neutral-950 light / bg-secondary dark) + `text-white` title (`text-xs`) + supporting-text desc; `rounded-lg(8)` px-3 py-2; `shadow-lg`; `max-w-xs`; arrow `fill-bg-primary-solid` (single dark color, no border edge). **Ours is a LIGHT bordered popover**: `bg-bg border border-border text-fg`, two-path arrow filled `--color-bg` with a `--color-border` edge. Needs an inverse-surface token to match.

**Avatar.** `rounded-full`; sizes xs `size-6`(24) → 2xl `size-16`(64); icon `size-4`→`size-8`; initials `text-xs`→`display-xs`(24) `font-semibold`. Contrast = **double ring**: outer `ring-1 ring-secondary_alt` (black/10% light, neutral-800 dark) **+** inner `border border-white/32`. Fallback `bg-tertiary`(gray-100), initials `text-quaternary`(gray-500), **placeholder icon `text-fg-quaternary`(gray-400)**, online dot `success-500` w/ white ring. Ours: single `ring-[0.5px] ring-border`(gray-200), **no inner white/32**; placeholder icon `fg-subtle`(gray-500, one stop dark); online dot `bg-success-solid`(success-600). Sizes match (we add `xxs`).

## LOCKED decisions (do not relitigate per-component)

- **Text-entry controls** (input/select/textarea/combobox): radius **8px** (`rounded-md`, = UUI — the
  earlier 10px was reverted 2026-06-30), **inset** 2px brand focus ring, `opacity-50` disabled.
- **Default policy: UUI 1:1 wins — never keep a deviation, never ask "match UUI vs ours".** Add tokens / override past choices as needed; only ask non-fidelity scope questions. (see [[audit-ask-dont-hold]])
- **Buttons**: radius **8px** (`rounded-md`), **outset** focus, `font-semibold`, `shadow-skeuomorphic` on solid fills.
- **Disabled = `opacity-50`** everywhere (color is preserved, not muted-swapped).
- **Labels** = `fg-secondary` (gray-700); **resting field icons** = `fg-quaternary` (gray-400); **faint/meta text + placeholder** = `fg-subtle` (gray-500).
- **Color**: we track classic/pre-v8 UUI ramps — map by stop number, brand purple is identical to UUI.
- **Tailwind v4 utility naming**: `--color-bg-brand` → class `bg-bg-brand` (the `bg-bg-` doubling is intentional).

## Open gaps backlog (close during each component's /audit)

Auto-generated from the study. `[DECIDE]` = needs a user call (do not silently hold — ask). Items without it are mechanical fixes to apply when auditing that component.

- **[high] tooltip** [DECIDE] — Our Tooltip is a LIGHT bordered popover (bg-bg, text-fg, white two-path arrow with a border edge). UUI's tooltip is DARK by default: bg-primary-solid (near-black neutral-950 light / bg-secondary dark), text-white, single-color dark arrow, shadow-lg. This is the single biggest signature divergence — confirmed in src/components/tooltip/Tooltip.tsx (POPUP = 'bg-bg border border-border text-fg', arrow fills var(--color-bg)). → _Fix:_ Add an inverse-surface token pair to theme.css: --color-bg-inverse (~gray-900 light / gray-700 dark, i.e. UUI bg-primary-solid) and --color-fg-on-inverse (#fff). Switch the Tooltip POPUP to `bg-bg-inverse text-fg-on-inverse` and drop the border; recolor the arrow to a single fill var(--color-bg-inverse). Keep rounded-md (8px) and shadow-lg.
- **[med] color-tokens** [DECIDE] — Ramp era mismatch (most important fact for the skill). UUI v8 resolves all non-brand roles to Tailwind v4 ramps (neutral = hue-less gray #171717/#737373, error=Tailwind red, success=green). jenosizeui tracks the CLASSIC pre-v8 UUI ramps (cool-blue gray #101828/#344054/#667085 + UUI error #d92d20 / success #17b26a / warning #f79009, which now survive only in UUI's .storybook/colors.css). Stop numbers line up 1:1, but absolute hue differs; brand purple is identical. → _Fix:_ Keep the classic ramps (recognizable Untitled UI look; our brand/error/warning/success already match exactly). Document in the skill that authors map by STOP NUMBER, not by sampling current v8 hexes. Optional future convergence to UUI 'modern' gray (#181d27 family) is a visual reset, not a port fix.
- **[med] elevation** [DECIDE] — Skeuomorphic recipe differs in mechanism. UUI = two inset DARK shadow layers (`inset 0 0 0 1px rgba(0,0,0,.18)` + `inset 0 -2px 0 0 rgba(0,0,0,.05)`, bottom-dark line) PLUS a separate before: white gloss on solid fills. Ours bakes an inset-TOP-white line into --shadow-skeuomorphic and has NO before: overlay; Button.tsx primary/destructive lack both `relative` and `before:`. → _Fix:_ If adopting UUI: set --shadow-skeuomorphic to drop + `inset 0 0 0 1px <dark>/.18` + `inset 0 -2px 0 0 <dark>/.05` (remove the white line); use a shadow-xs-skeuomorphic composite; and add to solid Button variants `relative before:absolute before:inset-px before:rounded-[7px] before:border before:border-white/12 before:mask-b-from-0%` (primary + destructive only).
- **[med] button** ✓ DONE 2026-06-30 — Secondary button now uses `shadow-skeuomorphic` (our token already = xs + dark inset ring + bottom-dark), WITHOUT the white `before:` overlay, matching UUI's secondary shadow-xs-skeuomorphic. (Resolved in the button /audit.)
- **[med] radius-sizing** [DECIDE] — Text-entry controls use 10px corners (rounded-lg = --radius-lg 0.625rem; see Input.tsx SIZE map). UUI uses rounded-lg = 8px (Tailwind v4 default; no --radius override). Our buttons already match UUI at 8px, so inputs are 2px rounder than UUI and than our own buttons. → _Fix:_ Either keep the locked 10px as a deliberate house deviation (document it) or, for 1:1 UUI parity, swap rounded-lg→rounded-md (our 8px) in Input/Select/Textarea/Combobox SIZE maps.
- **[med] badge** [DECIDE] — Badge shape + border diverge. Ours is always rounded-sm (6px) with no pill option and no border/ring on the soft variant (Badge.tsx BASE='...rounded-sm'; COLOR_VARIANT subtle has no ring). UUI's signature badge is a pill (rounded-full) or rounded-md chip with a 1px inset hairline ring (utility-{c}-200) on soft and a saturated -500 leading dot. Our soft also runs darker (gray = bg-muted/fg = gray-100/gray-900 vs UUI gray-50/gray-700) and the dot uses bg-current instead of a -500 stop. → _Fix:_ Add a pill (rounded-full) shape option (or move soft default to rounded-md); add `ring-1 ring-inset` in the soft border color per palette (ring-border for gray, ring-border-brand, etc.); lighten gray soft to bg-bg-subtle/text per-color -700; optionally tint the dot one stop more saturated than the text.
- **[med] focus** — OUTSET focus uses ring + ring-offset-bg instead of CSS outline. UUI uses `outline-2 outline-offset-2` so the 2px gap is transparent and the ring is never clipped; our offset paints the gap with --color-bg, so a focused control on bg-subtle / a colored card / a toolbar shows a mismatched white/dark band, and the box-shadow ring can be clipped by overflow-hidden ancestors. _(Button DONE 2026-06-30 — now `outline-ring focus-visible:outline-2 focus-visible:outline-offset-2`, destructive `outline-ring-error`. Checkbox/Radio/Switch still on `ring-2 ring-offset-2 ring-offset-bg`.)_ → _Fix:_ Switch the remaining checkbox, radio, and switch to CSS outline: `focus-visible:outline-2 focus-visible:outline-offset-2 outline-ring` (and `outline-ring-error` for destructive).
- **[med] checkbox** [DECIDE] — Checkbox disabled does a full color-swap (Checkbox.tsx boxState disabled branch: 'bg-bg-muted border-border text-fg-disabled') that DROPS the brand fill, so a disabled+checked box renders gray. This diverges from UUI (opacity-50 + bg-tertiary → disabled+checked shows a washed brand fill) AND from our own LOCKED opacity-50 disabled rule that every other control follows. → _Fix:_ Align Checkbox (and verify Radio) disabled to `cursor-not-allowed opacity-50` + bg-bg-muted on the unchecked box only, keeping the brand fill (dimmed by opacity) when checked. This is a visible change for disabled+checked (gray → washed brand), so confirm the intended look.
- **[med] color-tokens** [DECIDE] — No utility-* categorical color layer. UUI ships utility-{blue,indigo,purple,pink,orange,sky,emerald,amber,...} at 50-700 that auto-invert in dark; badges, tags, charts, and featured-icons pull from these. We only have brand/neutral(gray)/success/warning/error, so multi-color badges/tags are unrepresentable. → _Fix:_ Decide whether jenosizeui needs categorical colors. If yes, add a utility-* layer (at minimum gray/brand/blue/success/warning/error, each soft-bg + text + border triplet) with dark-mode stop-flip. If no, document that badges are restricted to brand/neutral/success/warning/error and multi-color is out of scope.
- **[low] shadow** — Shadow scale geometry/layers don't fully match UUI: --shadow-sm 2nd layer is /.06 (UUI /.1); --shadow-md first layer is `0 4px 8px -2px` (UUI `0 4px 6px -1px`); --shadow-lg and --shadow-xl omit UUI's small 3rd layer (lg `0 2px 2px -1px /.04`, xl `0 3px 3px -1.5px /.04`); --shadow-2xl omits UUI's 2nd layer (`0 4px 4px -2px /.04`); there is no --shadow-3xl. → _Fix:_ Align each step to UUI's geometry (in our tint): sm 2nd layer →/.1; md first layer →`0 4px 6px -1px`; append the missing trailing layers to lg/xl/2xl; add --shadow-3xl (`0 32px 64px -12px /.14, 0 5px 5px -2.5px /.04`).
- **[low] shadow** [DECIDE] — Every shadow step uses a cool-gray tint oklch(0.226 0.013 264 / α) (deliberate, per the theme comment), while UUI uses pure black rgba(0,0,0,α). Subtle but global deviation from strict 1:1. → _Fix:_ Decide whether to keep the cool-gray tint as a brand choice or switch the shadow color to pure black for exact UUI parity. No code-structure change either way.
- **[low] focus** — Select and Textarea rest at border-border (gray-200) and add a non-UUI hover:border-border-strong step, while UUI text-entry rests at gray-300 and has NO hover. Input correctly rests at border-border-strong (gray-300) — so this is also an internal inconsistency. → _Fix:_ Change Select/Textarea resting border to border-border-strong (gray-300) so all text-entry controls share UUI's resting edge, and drop the hover:border-border-strong step (UUI text fields react only on focus).
- **[low] focus** — Text-entry focus ring is not animated and motion timing is not pinned. UUI uses transition-shadow duration-100 ease-linear (duration-150 for toggle); our text-entry uses transition-colors, which does not animate the box-shadow focus ring (it snaps in), and our controls inherit Tailwind's default ~150ms non-linear ease. _(Input + Button DONE 2026-06-30 — Input `transition-shadow duration-100 ease-linear`, Button `transition duration-100 ease-linear`; Select/Textarea still on `transition-colors`; Checkbox/Radio/Switch not yet pinned.)_ → _Fix:_ Add `transition-shadow duration-100 ease-linear` to the remaining Select/Textarea and standardize `transition duration-100 ease-linear` (duration-150 for Switch) across checkbox/radio/switch for motion parity.
- **[low] switch** [DECIDE] — Switch track omits UUI's faint resting hairline. UUI's default toggle track carries ring-[0.5px] ring-secondary ring-inset; our TRACK_BASE is a borderless flat fill (Switch.tsx), so the unchecked track reads flatter/lower-contrast on light backgrounds. → _Fix:_ Add `ring-[0.5px] ring-inset ring-border` to TRACK_BASE (unchecked); it disappears under the brand fill when checked, matching UUI. Or intentionally adopt UUI's flat 'slim' style and document it.
- **[low] radius-sizing** — Checkbox box and radio control still use a layout `border` where UUI uses an inset `ring-1 ring-inset` (border-primary/gray-300). Visually near-identical, but a border consumes 1px of the interior box while a ring overlays it (UUI keeps the declared control size exact, and focus ring-2 cleanly replaces the resting ring). _(Input wrapper + secondary Button DONE 2026-06-30 — now `ring-1 ring-inset ring-border-strong`; solid Buttons carry `ring-1 ring-inset ring-transparent` slot; Select/Textarea/Combobox still on `border`.)_ → _Fix:_ Swap `border border-border-strong` → `ring-1 ring-inset ring-border-strong` on the remaining checkbox/radio/Select/Textarea/Combobox controls for pixel-faithful sizing and clean focus-ring replacement.
- **[low] checkbox** — Checked checkbox rim uses border-border-brand (brand-500) over a brand-600 fill, giving a faintly lighter rim. UUI rings with brand-solid (brand-600) = the fill color, so the rim is seamless. → _Fix:_ On checked/indeterminate, set the ring/border to brand-600 (reuse bg-bg-brand as the ring color, or add --color-border-brand-solid = brand-600) so the rim matches the fill.
- **[low] avatar** — Avatar contrast treatment differs: ours is a single 0.5px gray-200 inset ring (Avatar.tsx 'ring-[0.5px] ring-border'); UUI uses a 1px black/10% outer ring PLUS an inner border-white/32 (the double-ring 'pop'). Also our placeholder icon is gray-500 (fg-subtle) vs UUI gray-400 (fg-quaternary), and the online dot is success-600 (bg-success-solid) vs UUI success-500. → _Fix:_ Add a second inset layer `ring-white/32` (or border-white/32) inside the existing contrast ring, consider bumping the outer ring to 1px black/10%, set the placeholder-icon color to text-fg-quaternary (gray-400), and optionally point the online dot at a success-500 role.
- **[low] color-tokens** — Missing minor UUI tokens with no current consumer: text-secondary/tertiary_on-brand (brand-200) & text-quaternary_on-brand (brand-300) for muted text on brand sections; bg-primary-solid (neutral-950) dark solid surface (needed by the dark Tooltip fix); feedback '-secondary' soft fills (_-100, e.g. bg-error-secondary) for denser hover states; border-tertiary (gray-100) faintest divider. → *Fix:* Add mechanically as needed: --color-fg-on-brand-muted (brand-200) / -subtle (brand-300); --color-bg-inverse / bg-neutral-solid-strong (gray-950); --color-bg-{success,warning,error}-soft-hover (_-100); --color-border-subtle (gray-100). Otherwise document the single-tier simplification.
- **[low] color-tokens** — Paired _hover color tokens, partial. UUI defines text-secondary_hover (neutral-800), text-tertiary_hover (neutral-700 = our existing `fg-secondary`), fg-quaternary_hover (neutral-500), bg-primary_hover (neutral-50), bg-secondary_hover (neutral-100), text-brand-secondary_hover (brand-800), etc. _(Button /audit 2026-06-30 added `--color-fg-secondary-hover` (gray-800/200) and `--color-fg-brand-hover` (brand-800/200) — secondary button label, link label hover-darken; tertiary hover reuses `fg-secondary`.)_ Remaining non-tokenized hovers (fg-quaternary_hover, bg-secondary_hover) still rely on inline one-stop-darker utilities. → _Fix:_ Add the rest of the paired _hover tokens only as components need them; otherwise document the inline-utility simplification. Low priority.
- **[low] color-tokens** — border-success / border-warning are jenosizeui inventions at the _-300 stop — UUI v8 defines NO border-success or border-warning role (only border-error / border-error_subtle; success/warning borders come from utility-_ or fg-_). No UUI counterpart to validate the stop against. → *Fix:* Keep them (harmless, internally consistent with border-error=error-300) but note they are ours-only extensions; if a utility-_ layer is added later, reconcile against utility-{green,amber} border stops.
- **[low] color-tokens** — Minor intentional light/dark deltas vs UUI, all defensible and should not be mistaken for fidelity bugs: (a) focus ring — UUI keeps --color-focus-ring=brand-500 in BOTH modes; we lighten --color-ring to brand-400 in .dark. (b) brand text in dark — UUI flattens text-brand-secondary to neutral-300; we keep fg-brand at brand-300. (c) bg-overlay — UUI is solid neutral-950 with opacity applied per use; we bake gray-950 @ 50%. → _Fix:_ No action required; document as intentional contrast tweaks. If strict v8 parity is ever wanted, pin --color-ring to brand-500 in .dark and stop lightening fg-brand in dark.
- **[low] naming** — Naming overload around 'quaternary' / 'subtle': UUI distinguishes text-quaternary (neutral-500, faint TEXT) from fg-quaternary (neutral-400, resting ICONS). We map UUI text-quaternary→our fg-subtle (gray-500) and UUI fg-quaternary→our fg-quaternary (gray-400). Correct, but an author reading 'quaternary' could grab the wrong stop. → _Fix:_ Document the crosswalk in the skill: our fg-subtle = UUI text-quaternary/placeholder (gray-500); our fg-quaternary = UUI fg-quaternary icon stop (gray-400). No token change needed.

## Update — utility-* categorical layer (ADDED)

`theme.css` now ships a semantic **utility color layer** for badges/tags/charts (the gap in §1 is closed):
`--color-utility-{blue,indigo,purple,pink,orange,teal}-{soft,fg,border}`, light + dark (dark flips: soft = -500 @ 24%, fg = -300, border = -500 @ 40%). Hexes are Untitled UI's **classic** ramps — spot-verify if exact parity matters.

Badge (when reworked) expresses a colored chip with semantic roles only — e.g.
`bg-utility-blue-soft text-utility-blue-fg ring-1 ring-inset ring-utility-blue-border` + a `-fg` dot.
Add more categorical colors by extending the same triplet. (Tooltip = dark via `bg-bg-inverse`/`text-fg-on-inverse`; solid buttons = `shadow-skeuomorphic` + the `before:` white gloss — both now LOCKED.)

## Closed 2026-06-30 (1:1 sweep — these backlog items are DONE, do not re-flag)

- **tooltip** — now dark (`bg-bg-inverse` / `text-fg-on-inverse`, single-color arrow). `--color-bg-inverse` added.
- **elevation/button** — `--shadow-skeuomorphic` = UUI recipe (dark inset ring + bottom-dark); solid buttons (primary/destructive) carry the `before:` white gloss; secondary uses the skeuomorphic shadow. Shadow scale realigned to **UUI pure-black + geometry**, `--shadow-3xl` added.
- **radius-sizing** — input/select/textarea radius → **8px** (`rounded-md`), matching buttons + UUI. (Combobox trigger still TODO.)
- **color-tokens (utility-\*)** — utility categorical layer ADDED (blue/indigo/purple/pink/orange/teal). Badge wiring TODO.
- **avatar** — double contrast ring (`ring-black/10` + `ring-white/30`), placeholder icon → `fg-quaternary`, online dot → `--color-status-online` (success-500, token added).
- **focus (dark ring)** — `.dark --color-ring` → brand-500 (UUI keeps focus-ring brand-500 both modes).
- **input (full /audit)** — wrapper converted from layout `border` to `ring-1 ring-inset ring-border-strong` (resting) → `focus-within:ring-2` recoloring to `ring-ring` / `ring-ring-error` (invalid `ring-border-error`); fixes the gray+brand double edge and makes interior sizing pixel-exact. Motion pinned to `transition-shadow duration-100 ease-linear`. Radius already 8px (`rounded-md`). Contract test updated (`border-border-error`→`ring-border-error`). Playground page verified complete (sizes/types/affixes/label+hint+required/states/edge-cases, light+dark).
- **button (full /audit)** — Focus ring+offset → CSS **`outline-ring focus-visible:outline-2 focus-visible:outline-offset-2`** (destructive `outline-ring-error`), matching UUI's never-clipped transparent-gap outline. Secondary `border border-border-strong` → **`ring-1 ring-inset ring-border-strong`**; solid primary/destructive gained a **`ring-1 ring-inset ring-transparent`** border slot (box-size parity). Motion **`transition duration-100 ease-linear`** (was `transition-colors`). Hover text darken: secondary → `fg-secondary-hover`, tertiary → `fg-secondary`, link → `fg-brand-hover` (**underline dropped** — UUI link-color has no underline). All icons **`size-5`** (link was `size-4`). Dropped **`disabled:shadow-none`** (UUI keeps the dimmed skeuomorphic shadow under opacity-50). Added `cursor-pointer`, link `justify-normal rounded-xs`. New tokens `--color-fg-secondary-hover` (gray-800/200), `--color-fg-brand-hover` (brand-800/200). `shadow-skeuomorphic` + GLOSS already correct. Playground: added the missing **trailingIcon** control. All gates green; no contract-test class changed (rounded-md/h-10/h-11/w-10/bg-bg-brand all retained).

Still open (future per-component audits): Combobox trigger (8px + inset focus + opacity-50); Badge pill/ring + wire utility colors; checkbox disabled (opacity-50, keep fill) + checked rim brand-600; switch resting hairline; OUTSET focus ring→CSS `outline` on **checkbox/radio/switch** (button DONE); border→`ring-1 ring-inset` on **checkbox/radio + Select/Textarea/Combobox** (Input + secondary button DONE); spot-verify utility hexes.
