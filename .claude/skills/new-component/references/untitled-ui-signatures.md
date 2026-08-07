# Untitled UI — Design DNA & jenosize-ui Crosswalk

> **Status: reference-on-request, not a contract.** The 1:1 rule this file was written under is
> **repealed** (AGENTS §8) — the house look is now whatever ships in `src/components/**`. Two reasons
> to still read this file: (a) a task explicitly names Untitled UI as the reference, or (b) you need
> the historical record of where an existing value came from. Do **not** treat a delta listed here as
> a bug, and do **not** work the "Open gaps backlog" below unprompted — those entries are frozen
> notes from the 1:1 era, not a to-do list.

This file explains how Untitled UI React (UUI) is actually built, so a port can be done by _understanding_ (not screenshot-matching). Every UUI value is mapped to a jenosize-ui semantic token from `src/styles/theme.css`.

> **Read UUI from the local checkout**, not the live docs: simple components at `.refs/untitledui-react/components/base/<folder>/`, composed ones at `.refs/untitledui-react/components/application/<folder>/`, classic pre-v8 ramps at `.refs/untitledui-react/.storybook/colors.css`, tokens at `.refs/untitledui-react/styles/theme.css`. Run `pnpm ref:uui` if `.refs/` is missing.
>
> **All of `.refs/` is MIT** — the checkout's `LICENSE` is plain MIT and its `README.md` scopes that license to _"the components included in this open-source repository"_, `components/application/` included. PRO is a separate paid tier that was **never synced here**. This file previously said `components/application/` was PRO and off-limits; that was wrong, and §Tabs below records what the error cost.

## 0. The one rule: map by STOP NUMBER, not by sampled hex

UUI React **v8** moved every non-brand role onto **Tailwind v4's built-in ramps**, so v8's `neutral` is a pure hue-less gray (`neutral-900 #171717`, `neutral-500 #737373`) and `error/warning/success` = Tailwind `red/yellow/green`. **jenosize-ui deliberately tracks the _classic / pre-v8_ Untitled UI ramps**: a cool-blue gray (`gray-900 #101828`, `gray-700 #344054`, `gray-500 #667085`) plus UUI's custom `error #d92d20`, `success #17b26a`, `warning #f79009` — the colors that still live in UUI's `.storybook/colors.css` and that _exactly_ match ours. The brand purple (`brand-600 #7f56d9`) is identical in both eras.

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
| bg-primary-solid (**dark tooltip/solid chip**) | neutral-950                       | `bg-inverse` (gray-950 / gray-900 dark)              |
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

**Ours now matches verbatim (realigned 2026-06-30):** pure-black `oklch(0 0 0 / α)` at every step, UUI geometry incl. `--shadow-3xl`. (The earlier cool-gray tint + merged layers are history — do not re-flag.)

### Skeuomorphic button look = TWO pieces (UUI)

1. **Shadow** `--shadow-xs-skeuomorphic = var(--shadow-skeuomorphic), var(--shadow-xs)` where
   `--shadow-skeuomorphic = 0 0 0 1px rgba(0,0,0,.18) inset, 0 -2px 0 0 rgba(0,0,0,.05) inset` — i.e. a 1px **dark** inset ring + a 2px **bottom** inner dark line. No white in the shadow.
2. **White top gloss** = a `before:` pseudo-element on **solid fills only**: `relative` root + `before:absolute before:inset-px before:border before:border-white/12 before:mask-b-from-0% before:rounded-[7px]` (outer 8px radius − 1px inset = 7px). The mask fades the white border out toward the bottom, so the highlight is strongest at the top.

Applied to **primary + destructive** (white gloss) and to **secondary** as well (shadow-xs-skeuomorphic, _without_ the white before:). Solid variants also carry `ring-1 ring-transparent ring-inset` as a border slot.

**Ours now matches (2026-06-30):** `--shadow-skeuomorphic` = the UUI recipe (shadow-xs + 1px dark inset ring + 2px bottom-dark inset, no white line); Button primary/destructive carry `relative` + the `before:` white GLOSS overlay; secondary uses the skeuomorphic shadow without the gloss.

## 3. Focus & interaction states

UUI splits focus into two archetypes by **how the ring is drawn**:

- **INSET controls** (input, select, textarea, combobox): the border _is_ an inset ring — resting `ring-1 ring-primary ring-inset` (gray-300); focus `ring-2 ring-brand ring-inset` (brand-500, no offset); invalid resting `ring-error_subtle` (red-300) → focus `ring-2 ring-error` (red-500). Animated via `transition-shadow duration-100 ease-linear`.
- **OUTSET controls** (button, checkbox, radio, toggle — _small size is irrelevant_): a true CSS `outline` — `focus-visible:outline-2 outline-offset-2 outline-brand` (2px ring + 2px **transparent** gap, never clipped); destructive → `outline-error`.

Single focus token: `--color-focus-ring = brand-500` (both modes).

**Hover = one ramp step.** Primary `bg-brand-solid` 600→`_hover` 700; neutral surfaces white→gray-50 (`bg-primary_hover`), text gray-700→gray-800. **Text-entry controls have NO hover** — they react only on focus.

**Disabled = uniform `cursor-not-allowed opacity-50`** on every archetype (button exception: `in-data-input-wrapper:disabled:opacity-100`; links add `pointer-events-none`). Checkbox/radio _additionally_ set `bg-tertiary` (gray-100) on the unchecked box but keep opacity-50, so a disabled+checked box shows a **washed-out brand fill**.

**No pressed/active restyle** in the free tier — press feedback rides on hover.

**Our deltas: none remaining (2026-07-03).** OUTSET focus is CSS `outline-2 outline-offset-2` on every control; text-entry runs `transition-shadow duration-100 ease-linear`; `.dark --color-ring` is pinned to brand-500 (= UUI both modes).

## 4. Radius / sizing / spacing per archetype

UUI sets **no `--radius` override** → all radii are Tailwind v4 defaults: `rounded` = 4px, `rounded-md` = 6px, `rounded-lg` = **8px**. Our radii: `xs .25rem(4)`, `sm .375rem(6)`, `md .5rem(8)`, `lg .625rem(10)`, `xl .75rem(12)`, `2xl 1rem(16)`.

| archetype                      | UUI radius                     | our radius                                      |
| ------------------------------ | ------------------------------ | ----------------------------------------------- |
| button                         | rounded-lg = **8px**           | `rounded-md` = 8px ✓                            |
| input/select/textarea/combobox | rounded-lg = **8px**           | `rounded-md` = 8px ✓ (10px reverted 2026-06-30) |
| tooltip                        | rounded-lg = 8px               | `rounded-md` = 8px ✓                            |
| checkbox sm / md               | `rounded`(4) / `rounded-md`(6) | `rounded-xs`(4) / `rounded-sm`(6) ✓             |

**Button sizes** (UUI — **5 sizes**): `xs px-2.5 py-1.5 text-sm` (icon `size-4`); `sm px-3 py-2 text-sm`; `md px-3.5 py-2.5 text-sm`; `lg px-4 py-2.5 text-md`; `xl px-4.5 py-3 text-md`; gap-1 (xs/sm/md), gap-1.5 (lg/xl); `font-semibold`; icons `size-5` except xs. Ours ships all five as fixed heights `h-8/h-9/h-10/h-11/h-12`, matching px/gaps/icon (audited 2026-07-02). ✓ **Link buttons** apply `sizes[size].root` (so text-sm/text-md scales by size) + `linkRoot` (`gap` + `underline-offset-3` xs/sm / `-4` md/lg/xl) but **no box** (`p-0!`, `justify-normal`, `rounded`).

**Input sizes** (UUI): `sm px-3 py-2 text-sm`; `md px-3 py-2 text-md`; `lg px-3.5 py-2.5 text-md`. Ours `h-9/h-10/h-11` with matching px, icon `size-4/5/5`. ✓ (radius aside)

**Checkbox:** box `size-4` (sm) / `size-5` (md); glyph `size-3` / `size-3.5`. **Switch:** sm `h-5 w-9 p-0.5` thumb `size-4 translate-x-4`; md `h-6 w-11 p-0.5` thumb `size-5 translate-x-5`. Ours match exactly. ✓

**Badge** (UUI): pill `rounded-full` OR chip `rounded-md` (`rounded-lg` at lg); soft = `bg utility-{c}-50 / text utility-{c}-700 / ring-1 ring-inset utility-{c}-200` + leading dot `utility-{c}-500`. Pill sizes `sm py-0.5 pl-1.5 pr-2 text-xs`, `md py-0.5 pl-2 pr-2.5 text-sm`. **Ours (audited 2026-07-02, radius corrected 2026-07-03 ✓):** chip `rounded-sm`(6px = UUI `rounded-md`, Tailwind default — UUI sets no `--radius` override); lg chip `rounded-md`(8px = UUI `rounded-lg`); pill option; `ring-1 ring-inset` on subtle; slot-aware asymmetric padding; saturated `-500` dot/icon; categorical (utility) colors wired soft-only. House `solid`/`outline` variants kept (UUI has neither). **⚠️ UPDATED 2026-08-01 — the `modern` variant was DELETED.** UUI's third badge type (neutral chip for every color, tone only on the dot) is now `<Badge variant="outline">` at the default `neutral` tone — byte-identical recipe (`bg-bg` + `ring-border-strong` + `shadow-xs`). Owner killed it because `color` was inert on its box (`modern color="error"` === `color="neutral"`), and folded its chrome into `outline`, which now reads `SUBTLE` minus the fill (surface + the tone's `-200` hairline + `-700` label + `shadow-xs`). `outline` also switched `border` → `ring-1 ring-inset`: the border was growing the box 2px past its subtle/solid siblings in the same row, which is what made the owner look at the variant at all. `BadgeGroup.theme` went with it (the group is always the tinted pill; the `modern` halo-dot card is gone).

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

**Button.** primary `bg-brand-solid text-white shadow-xs-skeuomorphic ring-1 ring-transparent ring-inset` + white `before:` gloss; secondary `bg-primary text-secondary(gray-700) ring-1 ring-primary(gray-300) ring-inset shadow-xs-skeuomorphic` hover text→`secondary_hover`(gray-800); tertiary `text-tertiary(gray-600)` no bg, hover `bg-primary_hover` + text→`tertiary_hover`(gray-700); link `text-brand-secondary(brand-700)` `justify-normal rounded p-0!`, hover color-darken→`brand-secondary_hover`(brand-800); **fade-in underline** = resting `underline decoration-transparent` → `hover:decoration-fg-brand-secondary_alt` (the underline is always present but its decoration-color animates transparent→colored on hover, scoped to the text span); icons uniformly `size-5`. Focus = OUTSET `outline-2 outline-offset-2 outline-brand` (destructive `outline-error`); motion `transition duration-100 ease-linear`; disabled `opacity-50` (keeps a dimmed shadow, no shadow-none). **Ours (audited 2026-06-30 — now 1:1 ✓):** primary/destructive `shadow-skeuomorphic`(token=xs+skeuo) + GLOSS `before:` + `ring-1 ring-inset ring-transparent` slot; secondary `ring-1 ring-inset ring-border-strong shadow-skeuomorphic` + `hover:text-fg-secondary-hover`; tertiary `hover:text-fg-secondary`; link `hover:text-fg-brand-hover` + `justify-normal rounded-xs` + fade-in underline (`underline decoration-transparent group-hover:decoration-current` on a label span, offset from `LINK_SIZE`) + size-scaled label (`LINK_SIZE`: text-sm xs/sm/md, text-md lg/xl); focus = CSS `outline-ring`/`outline-ring-error`; `transition duration-100 ease-linear`; `[&_svg]:size-5` everywhere; dropped `disabled:shadow-none`. New tokens: `--color-fg-secondary-hover`, `--color-fg-brand-hover`.

**Input / Select / Textarea / Combobox.** wrapper `rounded-lg(8) bg-primary shadow-xs ring-1 ring-primary ring-inset`; focus `ring-2 ring-brand` (inset, recolors the same ring); invalid `ring-error_subtle`→focus `ring-2 ring-error`; disabled `opacity-50`; leading/trailing icons `text-fg-quaternary`(gray-400), interactive trailing hover `fg-quaternary_hover`, error icon `fg-error-secondary`. **Input now matches:** resting `ring-1 ring-inset ring-border-strong`(gray-300) → focus `ring-2` recolors to brand/error (one clean inset line, no gray border underneath), `rounded-md`=**8px**, `shadow-xs`, `transition-shadow duration-100 ease-linear`, icons `fg-quaternary` ✓ (audited 2026-06-30). **Textarea now matches too (audited 2026-07-02):** inset `ring-1 ring-inset ring-border-strong` → `focus-visible:ring-2` (recolors brand/error), `rounded-md`(8px), `shadow-xs`, `transition-shadow duration-100 ease-linear`, `opacity-50` — plus a **custom `::-webkit-resizer` grip glyph** (18×18 SVG, two round-cap diagonal strokes, `border-strong` color via `--textarea-resize-handle`, light/dark pair), padding sm `p-3` / md `px-3.5 py-3`, `scroll-py-3`, no min-h (rows-driven), hint/error `text-sm`(md/lg via `HINT_TEXT`), required `*` (via `FieldFrame`). House deviations kept: `lg` size (UUI ships only sm/md) and `resize="vertical"`-only default (UUI leaves `both`). **Family complete (2026-07-03):** Select + Combobox triggers rest at `ring-1 ring-inset ring-border-strong` (no hover) → `focus:ring-2`, `rounded-md`(8px), `shadow-xs`, `transition-shadow duration-100 ease-linear`, `opacity-50` disabled; chevron/trailing icons `fg-quaternary`(-hover, no disabled color-swap), Select chevron static (rotation removed); popups `rounded-md` + `ring-1 ring-inset ring-border-alt` with per-size max-height caps 14/16/20rem; sm trigger asymmetric `pl-3 pr-2.5` (`LISTBOX_PX_SM`); plain single-select value `font-medium` (placeholder stays 400).

**Checkbox / Radio.** box `bg-primary ring-1 ring-primary ring-inset`; checked/indeterminate `bg-brand-solid ring-brand-solid` (fill **and** ring both brand-600 → seamless rim); glyph `text-fg-white size-3/3.5`; focus OUTSET `outline-focus-ring`; disabled `opacity-50 + bg-tertiary` (washed brand when checked). Radio identical, `rounded-full`, inner dot `size-1.5/2`. Text hierarchy (both): label `text-secondary`(gray-700) + hint `text-tertiary`(gray-600), **size-scaled** (sm `text-sm` / md `text-md`); row gap sm `gap-2` / md `gap-3`; text-column gap md `gap-0.5`; group root `flex flex-col gap-4`; control `mt-0.5` + row `items-start` (top-aligns to cap height); **disabled fades ONLY the control** — label/hint keep full color. **Radio ✓ DONE 2026-07-02** (full /audit): `ring-1 ring-inset`, checked rim `ring-border-brand-solid`=brand-600 (seamless), disabled `opacity-50`+`data-[unchecked]:bg-bg-muted` keeping the fill, CSS `outline-ring`/`outline-ring-error` focus, `transition-colors duration-100 ease-linear`, label→`text-fg-secondary`, label+desc size-scaled to `text-md` at md, group `gap-4`, `mt-0.5` align; unchecked hover/active **removed 2026-07-03** (Checkbox/Switch/UUI parity — fill/rim change only on check), `description`→`hint` renamed, indicator `keepMounted` + opacity toggle (UUI always-mounted dot). **Checkbox ✓ DONE 2026-07-02** (full /audit): `ring-1 ring-inset ring-border-strong` (was layout `border`); checked/indeterminate `ring-border-brand-solid`=brand-600 seamless (already fixed); disabled `opacity-50`+`data-[unchecked]:bg-bg-muted` keeping the brand fill when checked (already fixed) and keeping the gray-300 ring; CSS `outline-ring`/`outline-ring-error` focus (already fixed); **removed the non-UUI unchecked hover + active** (UUI checkbox has none); **disabled fades ONLY the control** — label/hint now keep full color (was `text-fg-disabled`); label `text-fg`→`text-fg-secondary`; label+hint size-scaled to `text-md` at md (`text-sm` at sm); text-column gap sm none / md `gap-0.5`; `mt-0.5` box nudge + `items-start`; UUI-exact glyphs (`viewBox 0 0 14 14` strokeWidth 2, dash sm `h-3 w-2.5`); `transition-colors duration-100 ease-linear`; **prop `description`→`hint`** (matches UUI + house Field convention; renders via `Field.Description`).

**Switch / Toggle.** track `rounded-full bg-tertiary(gray-100) ring-[0.5px] ring-secondary(gray-200) ring-inset` → checked `bg-brand-solid`(600), hover `_hover`(700, dark→brand-500); thumb `rounded-full bg-fg-white shadow-sm`; focus OUTSET CSS `outline`; track `transition duration-150 ease-linear`, thumb transform 150ms ease-in-out; label `text-secondary`(gray-700) `font-medium` size-scaled (sm `text-sm` / md `text-md`), hint `text-tertiary`(gray-600), row gap sm `gap-2` / md `gap-3`, text-column gap md `gap-0.5`, `items-start`; hover changes fill ONLY when checked (no unchecked-hover, no press); disabled fades ONLY the pill (`opacity-50`), label keeps full color. **Ours ✓ DONE 2026-07-02 (full /audit):** all of the above 1:1 on Base UI — resting hairline `ring-[0.5px] ring-inset ring-border`(gray-200), checked `bg-bg-brand`/hover `bg-bg-brand-hover`, thumb `bg-fg-on-brand`(=#fff both modes), CSS `outline-ring` focus, motion pinned, label `text-fg-secondary` + per-size `text-md`/`gap-3`/`gap-0.5` + `items-start`, `hint` slot added, disabled label full-color. **`slim` variant intentionally omitted** (house §1 opinionated-minimal). **Documented divergence (do not re-flag):** UUI's toggle row wrapper is `flex w-max` (labels never wrap); house OptionRow is `inline-flex` and allows label wrapping — deliberate, for the bordered w-full card + long-label edge case.

**Badge.** pill `rounded-full` or chip `rounded-md`; soft = `-50 bg / -700 text / ring-1 ring-inset -200 / -500 dot`; UUI has three types (pill-color / color / modern), all soft — **no solid or outline in UUI**. **Ours ✓ DONE 2026-07-02 (full /audit):** chip `rounded-md`(8px) + pill; subtle carries `ring-1 ring-inset` in the palette border; gray soft already `bg-bg-subtle`/`text-fg-secondary` = gray-50/gray-700 (matches UUI); dot/icon take the saturated `-500` accent on subtle/modern (`fg-*-secondary` + `fg-subtle`; new tokens `--color-fg-{brand,warning,error}-secondary`) and `currentColor` on solid/outline; slot-aware asymmetric padding (leading tightens left, dismiss tightens right); icon a constant 12px `stroke-3`; dismiss radius `rounded-full`(pill)/`rounded-[3px]`(chip). Added a **`modern`** variant (neutral chip + `shadow-xs` + colored dot) and wired the 6 **categorical** utility colors (soft-only) — **`modern` was later DELETED 2026-08-01; it lives on as `variant="outline" color="neutral"` (see the Badge line above).** House `solid` (semantic `-solid` roles) + `outline` kept as intentional extensions (feedback-5 only). Dismiss now runs UUI's per-color recipe (2026-07-03): `-400` resting glyph → hover `-500` + `-100` wash (no active), 100ms linear motion, CSS-outline focus. Subtle stops exact via `utility-{c}-border` (ring -200; gray dark -700) / `utility-{c}-fg` (text -700/-300) / `utility-{c}-accent` (dot/icon -500 both modes); constant 8×8 Dot SVG at every size; trailing-icon geometry (`GEO_TRAILING`); `lg` size + icon-only `BadgeIcon` + image/flag leading slot + `BadgeGroup` shipped 2026-07-03.

**Tooltip — DARK by default (biggest divergence).** UUI: `bg-primary-solid` (near-black neutral-950 light / bg-secondary dark) + `text-white` title (`text-xs`) + supporting-text desc; `rounded-lg(8)` px-3 py-2; `shadow-lg`; `max-w-xs`; arrow `fill-bg-primary-solid` (single dark color, no border edge). **Ours now matches (dark since 2026-06-30; stops retuned 2026-07-03):** `bg-bg-inverse text-fg-on-inverse` with UUI-exact stops (gray-950 light / gray-900 dark), no border, single-fill arrow `var(--color-bg-inverse)`, `rounded-md`(8px), `shadow-lg`; 8-placement `align` prop added 2026-07-03.

**Avatar.** `rounded-full`; sizes xs `size-6`(24) → 2xl `size-16`(64); icon `size-4`→`size-8`; initials `text-xs`→`display-xs`(24) `font-semibold`. Contrast = **double ring**: outer `ring-1 ring-secondary_alt` (black/10% light, neutral-800 dark) **+** inner `border border-white/32`. Fallback `bg-tertiary`(gray-100), initials `text-quaternary`(gray-500), **placeholder icon `text-fg-quaternary`(gray-400)**, online dot `success-500` w/ white ring. **Ours now matches (2026-06-30, refined 2026-07-03):** double contrast treatment (`outline-[0.5px] -outline-offset-[0.5px] outline-black/16` + masked `border-white/32` gloss, gated on a loaded image = UUI's current avatar.tsx), skeuomorphic status dot, placeholder icon `text-fg-quaternary`(gray-400), online dot `bg-status-online`(success-500); `border`/`count`/`focusable`/`placeholder` props + `AvatarAddButton` + `AvatarProfilePhoto` white-frame + display-scale initials shipped 2026-07-03. Sizes match (we add `xxs`).

**Tabs.** ⚠️ **An MIT reference DOES exist and this entry was written as if it didn't** — see `components/application/tabs/`. The old §8 rule wrongly classified `components/application/` as PRO, so Tabs was never studied in this crosswalk and there is no reference class-string quoted below. Everything here is therefore a **house-original** on Base UI `Tabs`, styled from the UUI _hierarchy_ + our own exemplars only. **Open item (2026-08-01): re-audit Tabs against `components/application/tabs/` now that it's readable** — do not assume the values below are 1:1. Two variants: `underline` (bottom/left `border` rule gray-200, active text `fg-brand`, a 2px `bg-brand` sliding `Tabs.Indicator`) · `pill` (track `bg-bg-muted` gray-100 `rounded-lg` p-1, active `bg-bg` pill `rounded-md`+`shadow-sm`, active text `fg`). Labels `font-semibold` at **every** state (no active-weight reflow); focus = outset `outline-ring` 2px/offset-2 (house convention, mirrors Button); disabled = `opacity-50` (retain color, not a gray swap). Base UI exposes `data-active` + `--active-tab-{width,height,left,top}`. **Locked house deviation vs UUI's PRO token:** active uses our `fg-brand` (brand-700/300), NOT UUI `fg-brand-primary_alt` (brand-600 light / neutral-300 dark — grays out in dark) — kept for cross-component brand consistency. **Scope:** `underline`+`pill` only (UUI's PRO button-gray/button-border/underline-shadow are OUT, house §1); sizes sm/md only. **Sliding-indicator motion** `transition-all duration-200 ease-out` is a house-original spec (no UUI reference exists) — pinned here 2026-07-03.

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

- **[med] color-tokens** [DECIDE] — Ramp era mismatch (most important fact for the skill). UUI v8 resolves all non-brand roles to Tailwind v4 ramps (neutral = hue-less gray #171717/#737373, error=Tailwind red, success=green). jenosize-ui tracks the CLASSIC pre-v8 UUI ramps (cool-blue gray #101828/#344054/#667085 + UUI error #d92d20 / success #17b26a / warning #f79009, which now survive only in UUI's .storybook/colors.css). Stop numbers line up 1:1, but absolute hue differs; brand purple is identical. → _Fix:_ Keep the classic ramps (recognizable Untitled UI look; our brand/error/warning/success already match exactly). Document in the skill that authors map by STOP NUMBER, not by sampling current v8 hexes. Optional future convergence to UUI 'modern' gray (#181d27 family) is a visual reset, not a port fix.
- **[med] button** ✓ DONE 2026-06-30 — Secondary button now uses `shadow-skeuomorphic` (our token already = xs + dark inset ring + bottom-dark), WITHOUT the white `before:` overlay, matching UUI's secondary shadow-xs-skeuomorphic. (Resolved in the button /audit.)
- **[med] badge** ✓ DONE 2026-07-02 (full /audit; ⚠️ radius CORRECTED 2026-07-03 — UUI declares no `--radius` override, so UUI chip `rounded-md` = Tailwind default **6px** = OUR `rounded-sm`, and UUI lg chip `rounded-lg` = OUR `rounded-md` 8px; the 2026-07-02 "rounded-md 8px" mis-map was reverted in code) — pill option already existed; subtle already carried `ring-1 ring-inset` and gray soft was already `bg-bg-subtle`/`text-fg-secondary` = gray-50/gray-700 (those two backlog notes were stale). Remaining fixes applied: dot/icon → saturated `-500` accent (added `--color-fg-{brand,warning,error}-secondary`); slot-aware asymmetric padding; constant 12px `stroke-3` icons; dismiss radius `rounded-full`/`rounded-[3px]`. Added a `modern` variant + wired 6 categorical utility colors (soft-only). Kept house `solid`/`outline` (UUI has neither) as feedback-5-only extensions.
- **[med] focus** ✓ DONE (checkbox 2026-07-02) — OUTSET focus uses ring + ring-offset-bg instead of CSS outline. UUI uses `outline-2 outline-offset-2` so the 2px gap is transparent and the ring is never clipped; our offset paints the gap with --color-bg, so a focused control on bg-subtle / a colored card / a toolbar shows a mismatched white/dark band, and the box-shadow ring can be clipped by overflow-hidden ancestors. _(Button DONE 2026-06-30 — now `outline-ring focus-visible:outline-2 focus-visible:outline-offset-2`, destructive `outline-ring-error`. **Radio + Switch DONE 2026-07-02**. **Checkbox DONE 2026-07-02** — verified now `outline-ring`/`outline-ring-error` + `focus-visible:outline-2 outline-offset-2`; the "still on ring-2" note was stale.)_ All form controls now on CSS outline.
- **[med] checkbox** ✓ DONE 2026-07-02 — Checkbox disabled kept the brand fill (already `opacity-50` + `data-[unchecked]:bg-bg-muted`, gated to unchecked; the "drops the fill" note was stale). The checkbox /audit further removed the label/hint disabled color-swap so disabled fades ONLY the control (label/hint keep full color), matching Radio + Switch + UUI.
- **[med] color-tokens** ✓ DONE (layer 2026-06-30 · Badge wired 2026-07-02) — The `utility-*` categorical layer was added (`{blue,indigo,purple,pink,orange,teal}-{soft,fg,border}`, dark-flipped) and Badge now consumes it (soft-only; see badge /audit). **Scope call (user default):** we ship **6** categorical colors, not UUI's full set — `slate`/`sky`, a deep `blue` (ours is blue-light), and per-color `-solid` fills remain **out of scope** until a component needs them. Tags/charts can reuse the same triplet.
- **[low] switch** ✓ DONE 2026-07-02 (full /audit) — Resting hairline `ring-[0.5px] ring-inset ring-border` (gray-200) was already applied (backlog was stale). The switch /audit also fixed: motion pinned (track `transition-colors duration-150 ease-linear`, thumb `transition-transform duration-150 ease-in-out`); removed non-UUI unchecked-hover + all press/active states (UUI changes fill only on checked+hover); label `text-fg`→`text-fg-secondary` + per-size `text-md`(md)/`text-sm`(sm); row gap `gap-3`(md)/`gap-2`(sm); text-column `gap-0.5`(md); wrapper `items-center`→`items-start`; disabled no longer recolors the label (keeps full color, only the pill fades via opacity-50); added the `hint` slot (label+hint stack). **`slim` variant left out by design** (house §1 opinionated-minimal — confirmed with user).
- **[low] checkbox** ✓ DONE 2026-07-02 — Checked/indeterminate rim now uses `ring-border-brand-solid` (brand-600) = the fill color, so the rim is seamless (`--color-border-brand-solid` = brand-600 already in theme.css). The "border-brand brand-500 rim" note was stale.
- **[low] color-tokens** — Missing minor UUI tokens with no current consumer: text-secondary/tertiary_on-brand (brand-200) & text-quaternary_on-brand (brand-300) for muted text on brand sections; feedback '-secondary' soft fills (_-100, e.g. bg-error-secondary) for denser hover states; border-tertiary (gray-100) faintest divider. *(--color-bg-inverse landed 2026-06-30 and was retuned to UUI-exact gray-950/gray-900 in the 2026-07-03 sweep.)* → *Fix:* Add mechanically as needed: --color-fg-on-brand-muted (brand-200) / -subtle (brand-300); --color-bg-{success,warning,error}-soft-hover (_-100); --color-border-subtle (gray-100). Otherwise document the single-tier simplification.
- **[low] color-tokens** — Paired _hover color tokens, partial. UUI defines text-secondary_hover (neutral-800), text-tertiary_hover (neutral-700 = our existing `fg-secondary`), fg-quaternary_hover (neutral-500), bg-primary_hover (neutral-50), bg-secondary_hover (neutral-100), text-brand-secondary_hover (brand-800), etc. _(Button /audit 2026-06-30 added `--color-fg-secondary-hover` (gray-800/200) and `--color-fg-brand-hover` (brand-800/200) — secondary button label, link label hover-darken; tertiary hover reuses `fg-secondary`.)_ Remaining non-tokenized hovers (fg-quaternary_hover, bg-secondary_hover) still rely on inline one-stop-darker utilities. → _Fix:_ Add the rest of the paired _hover tokens only as components need them; otherwise document the inline-utility simplification. Low priority.
- **[low] color-tokens** — border-success / border-warning are jenosize-ui inventions at the _-300 stop — UUI v8 defines NO border-success or border-warning role (only border-error / border-error_subtle; success/warning borders come from utility-_ or fg-_). No UUI counterpart to validate the stop against. → *Fix:* Keep them (harmless, internally consistent with border-error=error-300) but note they are ours-only extensions; if a utility-_ layer is added later, reconcile against utility-{green,amber} border stops.
- **[low] color-tokens** — Minor intentional light/dark deltas vs UUI, all defensible and should not be mistaken for fidelity bugs: (a) focus ring — ✓ RESOLVED 2026-06-30: `.dark --color-ring` pinned to brand-500 (= UUI both modes). (b) brand text in dark — UUI flattens text-brand-secondary to neutral-300; we keep fg-brand at brand-300. (c) bg-overlay — UUI is solid neutral-950 with opacity applied per use; we bake gray-950 @ 50%. → _Fix:_ No action required; document as intentional contrast tweaks. If strict v8 parity is ever wanted, pin --color-ring to brand-500 in .dark and stop lightening fg-brand in dark.
- **[low] naming** — Naming overload around 'quaternary' / 'subtle': UUI distinguishes text-quaternary (neutral-500, faint TEXT) from fg-quaternary (neutral-400, resting ICONS). We map UUI text-quaternary→our fg-subtle (gray-500) and UUI fg-quaternary→our fg-quaternary (gray-400). Correct, but an author reading 'quaternary' could grab the wrong stop. → _Fix:_ Document the crosswalk in the skill: our fg-subtle = UUI text-quaternary/placeholder (gray-500); our fg-quaternary = UUI fg-quaternary icon stop (gray-400). No token change needed.

### Added 2026-07-03 (full-sweep closeout)

Cross-cutting / shared:

- **[med] shared close-X glyph** — Badge dismiss + Combobox chips still use the heavier `12/24`-span X; unify on Tag's UUI XClose geometry (`M17 7 7 17M7 7l10 10`) as one shared glyph so the X reads identically everywhere.
- **[med] button (in-group addon)** — bake UUI's `in-data-input-wrapper:*` recipe (`-ml-px`/`-mr-px`, square attached corners incl. the `before:` gloss, flat `shadow-xs`, `disabled:opacity-100`, focus z-lift, sm `px-3.5` widening) into Button BASE/SIZE as a `data-input-wrapper` ancestor variant — future InputGroup-style addons need the identical recipe. (file-input's local `TRIGGER_IN_GROUP`/`TRIGGER_SIZE` are gone: the component was deleted in favour of `FileTrigger` + `Input trailingAddon`.)
- **[med] switch (Field validity)** — give Switch the Field validity contract (`invalid?: boolean; error?: string` via the shared Field error row; hint slot already exists) so `Form.Switch` stops silently dropping Zod messages — the one states-axis nick left on form.
- **[med] docs/components/form.md** — no spec exists for the `jenosize-ui/form` adapter; create the 7-section doc (13 bound variants incl. NumberInput/DateInput/TagInput/PaymentInput/FileInput, `FormProps` useForm-options passthrough, `form`/`onInvalid`/children-fn API). **NB (2026-08-05): the re-export list here is stale** — `useController` was removed and `useFieldArray` was never exported. The runtime surface is **`useWatch` only**; everything else is house-named types (`FormPath`/`FormControl`/`FormPathValue`/`FormPathByValue`/`FormArrayPath`/`FormArrayValue`/`FormErrorOption`) plus `FieldValues`/`FieldErrors`/`SubmitHandler`/`SubmitErrorHandler`. Read `src/form/index.ts` for the truth, not this line.
- **[low] option-row (hint-only a11y)** — for a hint-only row (control has `aria-label`, no `label`), Base UI auto-wires `aria-labelledby` to the wrapping OptionRow `<label>`, so the computed name is "aria-label + hint" concatenated (hint also in `aria-describedby`). Suppress in the shared scaffold; affects Switch/Radio/Checkbox.
- **[low] playground ExampleBlock (theme portal trap)** — the per-block theme toggle stamps `.dark` on the preview container only; portaled popups (Tooltip/Select/Dialog/DropdownMenu content) render under `document.body` and never flip → dark previews silently show light popups. Portal into the container or badge the block "use the global `?theme=` override".
- **[low] playground conventions** — Base UI 1.6 coordinates tooltips document-wide (opening one closes all others; controlled roots are immune): any page pinning several tooltips open must use controlled `open`, not `defaultOpen`.
- **[low] fg-error-hover token** — dropdown-menu's destructive highlighted text-darken pair (error-700) is pending this token.
- **[low, FAMILY] readOnly** — react-aria (UUI's base) supports `isReadOnly`; our whole Field family omits it. No distinct UUI visual → family-wide API decision, report-only.
- **[low, FAMILY] disabled+invalid ring rule** — Checkbox keeps the gray ring (disabled branch wins) while Radio keeps `ring-border-error` when disabled+invalid; pick one family rule.

Per component:

- **[med] combobox** — remove the chevron rotation (`data-[popup-open]:rotate-180` was removed on Select) and apply Select's per-size popup max-height caps `min(var(--available-height), 14rem/16rem/20rem)`.
- **[low] combobox** — carry `selectionIndicatorAlign` left/right (Select has it since this sweep).
- **[dx] combobox** — no styled `Combobox.Footer` part; the callable `footer` prop takes raw nodes, so every footer demo hand-rolls its divider + action row (UUI MultiSelect ships a styled footer).
- **[scope] combobox** — rich empty row (FeaturedIcon glyph + semibold title + description + "Clear search" link, from UUI MultiSelectEmptyState) vs our single-line centered `ComboboxEmpty` — open scope question.
- **[low] button** — disabled anchor: `render={<a/>}` + `disabled` keeps href/clickability; UUI strips `href` + adds `pointer-events-none` (needs a render-element merge strategy).
- **[low] button** — Dialog/Tag still ship their own dismiss affordances; migrate them to `CloseButton`/`ButtonUtility` on their next component passes.
- **[low] checkbox** — `bordered` card highlights via `has-[[data-checked]]` only, so an indeterminate box does not brand the card border; decide if indeterminate counts as "selected".
- **[med] dialog** — expose Base UI `initialFocus`/`finalFocus` on `Dialog.Content` (deferred by decision; form dialogs can't pick their first-focused control).
- **[low] dialog** — expose `onOpenChangeComplete` on `Dialog.Root` (after-exit side effects, e.g. reset-form-on-close).
- **[low] dialog** — `Dialog.Title` heading element is fixed by Base UI (`h2`), no heading-level polymorphism; nested-dialog stacking has a demo but no behavior test — add one when touched.
- **[low] dropdown-menu** — `CheckboxItem`/`RadioItem` still lack the `shortcut`/`trailing` slots `Item` has (UUI items are uniform).
- **[done] file-input** — the controlled/clearable-selection gap is closed by deletion: `FileInput` is gone, and the `FileTrigger` + `Input trailingAddon` composition holds the selection in caller state (clear = `setState`).
- **[low] form** — add a `Form.CheckboxGroup` bound variant now that `CheckboxGroup` shipped (Tier-C gap closed this sweep).
- **[low] number-input** — forward Base UI `NumberField.Root` `locale` so currency/percent demos are deterministic across browser locales (scope decision).
- **[low] select** — item keyboard focus-visible inset ring classes are on the row but Base UI keeps DOM focus on the trigger (only `data-highlighted` exists, which also fires on hover) — documented structural limitation vs UUI's `isFocusVisible` ring.
- **[low] tabs** — pill geometry non-concentric (`rounded-lg` track + `p-1` around a `rounded-md` pill; concentric outer would be `rounded-xl`) — design call vs the 2026-07-02 locked signature.
- **[low] tabs** — `Tabs.Tab` omits the Base UI `render` prop (nav-tabs-as-links impossible); `TabsRoot` never spreads rest onto `BaseTabs.Root`; `activateOnFocus` hardcoded `true` (manual-activation keyboard mode inexpressible).
- **[low] tag-input** — flat-gap residual: pills↔input gap at md/lg is 6px vs UUI's 8px (UUI nests TagList `gap-1.5` inside a wrapper `gap-2`); replicate the nested structure only if the 2px ever shows in a visual diff.
- **[low] textarea** — `autoResize` has no `maxRows` cap (grows unboundedly; opt-in maxRows pairing with `scrollFade`); also doesn't plumb `hideRequiredIndicator` through its props (Input does).
- **[low] toast** — `Toast.Viewport` is focusable (F6 target) but styled `outline-none` with no focus-visible treatment; decide whether the viewport shows the house outline (deferred by decision).
- **[low] date-input** — no `onFocus`/`onBlur` passthrough on the segment group (validate-on-blur composition can't hook the field losing focus); report-only.
- **[verify] tag consumers** — `tagCloseClass` is consumed by Combobox ChipRemove (re-check disabled multi-select chips light+dark after the opacity-50 drop) and TagInput consumes Tag (re-check chips after the cursor/disabled/close fixes, esp. `removeExcludeFromTabOrder`).

Deferred by decision / documented divergences 2026-07-03 (do not re-flag without a new user call):

- **combobox — UUI defaults flip DEFERRED**: UUI ComboBox ships `shortcut=true` by default + open-on-focus (`menuTrigger="focus"`); ours stays `shortcut=false` / open-on-click-or-type as a form control (user decision 2026-07-03).
- **select/combobox — MultiSelect popover pattern DEFERRED**: UUI's button trigger showing "N selected" + in-popup search + checkbox rows + Reset/Select-all footer + rich empty state — locked "**multi = tags-only**".
- **input family** — `tooltip` renders at the Label level (UUI Label pattern), NOT UUI Input's in-field trailing HelpCircle (family-wide house decision, recorded in docs/components/input.md); Input's `shortcut` chip uses the Combobox inline variant, not UUI's absolute gradient-fade variant (locked by brief).
- **option-row — hint-click toggles**: locked whole-row-clickable behavior (vs UUI's `stopPropagation` hint), documented in the checkbox spec + asserted by test.
- **date-input** — `DateRangeInput` stays a documented two-field composition (killer demo pattern), not a first-class component.
- **dialog** — popup `rounded-2xl` + `shadow-xl` have NO MIT reference (UUI Modal is PRO); house choice.
- **dropdown-menu** — radio/toggle `selectionIndicator` variants declined (checkbox-only parity); search-in-menu + account-card triggers stay app-level compositions (avatar-trigger escape-hatch demo exists).
- **number-input** — Base UI NumberField steppers are `tabIndex=-1` (verified), so the group focus-within outline is the sole focus affordance vs UUI's focusable outline-brand chevrons — keyboard-only divergence, primitive-imposed.
- **payment-input** — caret may jump to the end on mid-string edits after reformatting (documented v1 behavior limitation, outside the visual contract).
- **tag** — selectable+removable in one pill impossible on the Base UI Toggle `<button>` structure (locked: selectable ≠ removable; house pattern = synced removable-Tags row); `avatarContrastBorder` omitted until flag/logo tags are a real use case.
- **tooltip** — Base UI Provider delay `0` = instant-group phase, overriding even an explicit per-trigger delay (contract-tested); the ±12 corner balance applies to any non-center align incl. left/right sides (UUI only balances top/bottom; no reference exists for side corners) — house decision, in tooltip.md.
- **badge** — UUI's extra badge accents (slate/sky/deep blue) remain out of scope until those utility tokens exist (Fixed-by-design).

## Update — utility-* categorical layer (ADDED)

`theme.css` now ships a semantic **utility color layer** for badges/tags/charts (the gap in §1 is closed):
`--color-utility-{blue,indigo,purple,pink,orange,teal}-{soft,fg,border}`, light + dark (dark flips: soft = -500 @ 24%, fg = -300, border = -500 @ 40%). Hexes are Untitled UI's **classic** ramps. _(2026-07-03: expanded to **×11 colors** + a per-color `-accent` stop (-500 both modes, dot/icon); hexes spot-verified — teal-500 typo fixed #15b39e→#15b79e.)_

Badge now expresses a colored chip with semantic roles only (wired 2026-07-02) — e.g.
`bg-utility-blue-soft text-utility-blue-fg ring-1 ring-inset ring-utility-blue-border` + a `-fg` dot.
Add more categorical colors by extending the same triplet. (Tooltip = dark via `bg-bg-inverse`/`text-fg-on-inverse`; solid buttons = `shadow-skeuomorphic` + the `before:` white gloss — both now LOCKED.)

## Closed 2026-06-30 (1:1 sweep — these backlog items are DONE, do not re-flag)

- **tooltip** — now dark (`bg-bg-inverse` / `text-fg-on-inverse`, single-color arrow). `--color-bg-inverse` added.
- **elevation/button** — `--shadow-skeuomorphic` = UUI recipe (dark inset ring + bottom-dark); solid buttons (primary/destructive) carry the `before:` white gloss; secondary uses the skeuomorphic shadow. Shadow scale realigned to **UUI pure-black + geometry**, `--shadow-3xl` added.
- **radius-sizing** — input/select/textarea radius → **8px** (`rounded-md`), matching buttons + UUI. (Combobox trigger still TODO.)
- **color-tokens (utility-\*)** — utility categorical layer ADDED (blue/indigo/purple/pink/orange/teal). Badge wiring DONE 2026-07-02.
- **avatar** — double contrast ring (`ring-black/10` + `ring-white/30`), placeholder icon → `fg-quaternary`, online dot → `--color-status-online` (success-500, token added).
- **focus (dark ring)** — `.dark --color-ring` → brand-500 (UUI keeps focus-ring brand-500 both modes).
- **input (full /audit)** — wrapper converted from layout `border` to `ring-1 ring-inset ring-border-strong` (resting) → `focus-within:ring-2` recoloring to `ring-ring` / `ring-ring-error` (invalid `ring-border-error`); fixes the gray+brand double edge and makes interior sizing pixel-exact. Motion pinned to `transition-shadow duration-100 ease-linear`. Radius already 8px (`rounded-md`). Contract test updated (`border-border-error`→`ring-border-error`). Playground page verified complete (sizes/types/affixes/label+hint+required/states/edge-cases, light+dark).
- **button (full /audit)** — Focus ring+offset → CSS **`outline-ring focus-visible:outline-2 focus-visible:outline-offset-2`** (destructive `outline-ring-error`), matching UUI's never-clipped transparent-gap outline. Secondary `border border-border-strong` → **`ring-1 ring-inset ring-border-strong`**; solid primary/destructive gained a **`ring-1 ring-inset ring-transparent`** border slot (box-size parity). Motion **`transition duration-100 ease-linear`** (was `transition-colors`). Hover text darken: secondary → `fg-secondary-hover`, tertiary → `fg-secondary`, link → `fg-brand-hover` (**underline dropped** — ⚠️ CORRECTED 2026-07-02: this was WRONG; UUI link-color DOES have a fade-in underline — re-added, see below). All icons **`size-5`** (link was `size-4`). Dropped **`disabled:shadow-none`** (UUI keeps the dimmed skeuomorphic shadow under opacity-50). Added `cursor-pointer`, link `justify-normal rounded-xs`. New tokens `--color-fg-secondary-hover` (gray-800/200), `--color-fg-brand-hover` (brand-800/200). `shadow-skeuomorphic` + GLOSS already correct. Playground: added the missing **trailingIcon** control. All gates green; no contract-test class changed (rounded-md/h-10/h-11/w-10/bg-bg-brand all retained).

~~Still open~~ **All since closed (2026-07-03 sweep):** Combobox trigger + Select/Combobox border→ring + `transition-shadow` were confirmed already-done/stale in the combobox /audit; Radio's unchecked hover removed; utility hexes spot-verified (teal-500 typo fixed). (Checkbox fully DONE 2026-07-02 — see below. Badge fully DONE 2026-07-02 — ⚠️ chip radius later corrected to `rounded-sm`=6px, see Closed 2026-07-03.)

## Closed 2026-07-02 (button /audit — link variant + size count)

Three fidelity gaps found by re-reading the current UUI free-tier `components/base/buttons/button.tsx` (corrects two earlier mis-reads):

- **link fade-in underline (was wrongly recorded "no underline")** — UUI link-color/link-gray carry a resting `underline` whose `decoration-transparent` colors in on hover (`hover:decoration-fg-brand-secondary_alt`), i.e. the underline fades in — it is NOT dropped. Re-added: `LINK_LABEL = "underline decoration-transparent transition-colors duration-100 ease-linear group-hover:decoration-current"` on a label `<span>` (scoped so icons stay un-underlined), with `group` on the link variant. Verified in-browser: resting decoration-color `rgba(0,0,0,0)` → hover `rgb(83,56,158)` (= fg-brand-hover, brand-800).
- **`size` now affects `variant="link"`** — was hard-blanked (`isLink ? "" : …`). UUI link buttons scale label text + gap + underline-offset by size (no box). Added `LINK_SIZE`: `text-sm gap-1 underline-offset-[3px]` (xs/sm), `text-sm gap-1 underline-offset-4` (md), `text-md gap-1.5 underline-offset-4` (lg/xl). Verified: xs/sm/md = 14px, lg/xl = 16px; offsets 3px/4px.
- **5 sizes (was 3)** — UUI ships `xs/sm/md/lg/xl` (there is NO `2xl`; xs is the new bottom). Added `xs` (h-8, px-2.5, text-sm, icon `size-4`) and `xl` (h-12, px-4.5, text-md) to `ButtonSize` + `SIZE` + `ICON_ONLY_SIZE` + `LINK_SIZE`. `ButtonSize` union is now `"xs"|"sm"|"md"|"lg"|"xl"`.
- **icon size is NOT linear with button size** — UUI's `common.root` pins icons to `size-5` (20px) at EVERY size, and only `xs` overrides to `size-4` + `stroke-[2.25px]` (16px, thicker stroke so it stays crisp). Ours matches via a shared `XS_ICON = "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]"` used by SIZE.xs / ICON_ONLY_SIZE.xs / LINK_SIZE.xs; all other sizes `[&_svg]:size-5`. Icon size moved OUT of `VARIANT.link` (was a fixed `size-5` that wrongly kept link-xs at 20px) into `LINK_SIZE`, so link icons shrink at xs too. Verified in-browser: icon-only xs = 16px/stroke-2.25px, sm–xl = 20px/stroke-2px.

Playground: SIZE_OPTIONS + Sizes/Icon-only examples now show all 5; added a **Link sizes** ExampleBlock (size scaling + hover underline + link-with-icon). PageHeader copy → "five sizes". All gates green (check:component, typecheck, lint 0-err, 45 tests, build); no contract-test class changed (h-10/h-11/w-10/rounded-md retained). No new tokens needed.

## Closed 2026-07-02 (radio /audit)

Audited `src/components/radio/Radio.tsx` (single-file `RadioGroup` + `RadioGroup.Item`, Base UI Radio) against UUI free-tier `components/base/radio-buttons/radio-buttons.tsx`. Three backlog items were already **done + stale** (checked rim was `border-border-brand-solid`=brand-600 seamless; disabled was already `opacity-50`+`bg-bg-muted` keeping the fill, not a color-swap; focus was already CSS `outline-ring`/`outline-ring-error`). Backlog border→ring (211) + motion (209) closed for radio here. Plus a set of **new, unlogged deltas** found + fixed:

- **Typography scale** — label was fixed `text-sm` and description `text-xs`(sm)/`text-sm`(md); UUI `sizes[size]` scales BOTH label and hint to `text-md` (16px) at md, `text-sm` at sm. Added `LABEL_SIZE {sm:text-sm, md:text-md}` and changed `DESC_SIZE` → `{sm:text-sm, md:text-md}`.
- **Label color** — label was `text-fg` (gray-900/primary); UUI label is `text-secondary` (gray-700) → `text-fg-secondary`. Description already `text-fg-muted` (=UUI `text-tertiary` gray-600) ✓.
- **Disabled text** — was fading label+desc to `text-fg-disabled`; UUI fades ONLY the control (`opacity-50`), keeping label `text-secondary` / hint `text-tertiary` at full color. Dropped the disabled text swap.
- **Spacing** — item row gap was hardcoded `gap-2`; UUI is `gap-2`(sm)/`gap-3`(md) → added `ROW_GAP`. Text-column had no gap; UUI `gap-0.5` at md → added `TEXT_GAP {sm:"", md:gap-0.5}`. Group vertical gap `gap-3` → `gap-4` (UUI `RadioGroup` root). Control now `mt-0.5` + row always `items-start` (UUI top-aligns the control to the label cap height; was `items-center`/`items-start` split with no nudge).
- **border→ring + motion** — control `border`→`ring-1 ring-inset` (all `border-*` rim classes → `ring-*`; disabled unchecked keeps `ring-border-strong` = UUI `ring-primary`, no downgrade to gray-200); `transition-colors` → `transition-colors duration-100 ease-linear`. Added `select-none` to the label wrapper.

House deviations kept (documented, not deltas): default size `md` (UUI default is `sm`) per house §4; `orientation="horizontal"` (UUI has no horizontal) with `gap-x-6 gap-y-3`. No new `@theme` token needed (all roles pre-existed). No contract test exists for radio. Playground `RadioPage` copy updated (Sizes block + focus note). **These same deltas (label→`text-fg-secondary`, disabled no-fade, `text-md` scale) were CLOSED for Checkbox on 2026-07-02** — see the checkbox /audit section below.

## Closed 2026-07-02 (textarea /audit)

The inset-ring/focus/radius/transition family port had already landed for Textarea (backlog items 208/209/211 were **stale** — Textarea was NOT on `border`/`hover`/`transition-colors`). Remaining real deltas found + fixed against UUI free-tier `components/base/textarea/textarea.tsx`:

- **Custom resize grip (the headline fix)** — UUI draws an 18×18 SVG glyph (two round-cap diagonal strokes) into the native `::-webkit-resizer` corner instead of the OS default handle. Added `--textarea-resize-handle` to theme.css (stroke = `border-strong` → gray-300 `#d0d5dd` light / gray-700 `#344054` dark, `.dark` override), and `[&::-webkit-resizer]:bg-[image:var(--textarea-resize-handle)] [&::-webkit-resizer]:bg-contain` to the control base (webkit only; shows only under `resize-y`).
- **Vertical padding** — was sm `py-2` / md `py-2.5`; UUI is sm `p-3` / md `px-3.5 py-3`. Fixed the SIZE map to `px-3 py-3` / `px-3.5 py-3` (lg unchanged `px-4 py-3`; ramp is now px 3/3.5/4, py 3/3/3). Added `scroll-py-3` to the base (UUI parity).
- **Read-only** — dropped the house `ring-border` (gray-200) downgrade; read-only now keeps the default `ring-border-strong` (UUI does not style read-only distinctly; the attribute still locks editing).
- **autofill** — added `autofill:rounded-md autofill:text-fg` (UUI `autofill:rounded-lg autofill:text-primary`).
- **Already correct via shared scaffold** — hint/error size (`HINT_TEXT` = text-sm md/lg, text-xs sm) and the required `*` are rendered by `FieldFrame`, so no change needed (the earlier "text-xs / no asterisk" read was of a stale hand-rolled version).

House deviations kept (documented, not deltas): `lg` size (UUI ships only sm/md — kept per house §4 universal sm/md/lg) and `resize="vertical"`-only default (UUI leaves `both` — kept per the opinionated house API). Docs `textarea.md` synced (status → ready, size table, states, tokens); playground Resize copy notes the custom grip. No contract test exists for Textarea. All gates green.

## Closed 2026-07-02 (date-input /audit)

Audited our own-built segmented `DateInput` (Base UI `Field`, not React Aria) against UUI free-tier `components/base/input/input-date.tsx`. Wrapper/shell was already 1:1 via the shared `BAR_SIZE`/`FieldFrame` scaffold (h-10, `rounded-md`=8px, inset `ring-border-strong` gray-300 → `focus-within:ring-2` brand/error, `shadow-xs`, `px-3 gap-2`, `transition-shadow duration-100 ease-linear`, `opacity-50` disabled, leading calendar icon `fg-quaternary`=gray-400) — all verified by live computed-style measurement. Two real **fidelity** deltas found + fixed:

- **Focused-segment weight** — UUI `AriaDateSegment` bumps the brand-boxed focused segment to `focus:font-medium` (500); ours stayed 400 (measured). Added `focus:font-medium` to `SEG_BASE` (`DateInput.tsx`). Verified: focused weight now 500 (bg brand-600, text white unchanged).
- **Separator stop** — UUI colors the literal `/` separator segment `text-fg-quaternary` (gray-400); ours used `text-fg-subtle` (gray-500, one stop too dark). Changed the separator span to `text-fg-quaternary`. Verified: now `rgb(152,162,179)`=gray-400. (Note: placeholder segments stay `fg-subtle`/gray-500 = UUI `text-placeholder` ✓ — separator is deliberately ONE stop lighter than the placeholder.)

**Playground completeness** (was missing vs the gated rubric + `InputPage` bar) — added: a **Hint** toggle + a **Full width** toggle (with code-gen) to the live Playground; a `min`-bounded and a combined `min`+`max` field in **Min / max**; an **Invalid (no message)** field in **States** (distinct from the error-with-message case); and a new **Edge cases** block (long wrapping label + auto-width/no-`fullWidth` field). All gates green (check:component, typecheck, lint 0-err, 101 tests, build). No contract-test class changed (DateInput.test.tsx asserts behavior/asterisk only). The pre-existing unrelated `components-registry.ts` import-order lint error was autofixed in passing.

**SCOPE — resolved by the user (2026-07-02), then built:**

- **time granularity → ADDED (house extension beyond UUI free-tier's react-aria granularity).** New opt-in props `showTime` (default false), `hourCycle` (12 | 24, default **24**), `timePrecision` ("minute" | "second", default "minute"). Segments now build dynamically (`buildSegs`): Month/Day/Year (+ Hour/Minute [+Second] [+AM-PM] when `showTime`). Value becomes an ISO **datetime** (`YYYY-MM-DDTHH:mm[:ss]`). Internal model is canonical (0–23 hour); 12h is a display concern (`to12h`/`from12h`), AM/PM segment set via ↑/↓ or `a`/`p`.
- **Buddhist / Christian era → ADDED (Thai-specific house extension; NOT in UUI).** New prop `era` ("ce" | "be", default "ce"). `be` shifts ONLY the year **segment** display by +543 (พ.ศ. = ค.ศ. + 543); the emitted `value`/`onValueChange` and `min`/`max` stay Gregorian CE. While typing a BE year the segment renders from the live digit buffer so partials show the true typed digits. New unit tests cover era display/store + 12h/24h + seconds + datetime ISO.
- **trailing invalid `InfoCircle` → NOT adopted (user: "เอาเหมือน input").** DateInput matches our whole Field family: invalid = ring recolor + `Field.Error` text, no in-field icon. Consistent with Input.
- **`tooltip` (help `?`) + `shortcut` (⌘K) props → NOT adopted (user: skip both).** Family-wide omission stands.
- **[low, FAMILY-WIDE, still not fixed] sm leading-icon geometry** — at `sm` the icon→text gap is our uniform flex `gap-2` (8px) vs UUI's 6px; md/lg match. Also UUI injects `size-4 stroke-[2.25px]`(sm)/`size-5`(md/lg) onto the icon component, whereas our family renders the caller-supplied `leadingIcon` ReactNode as-is. Both stem from shared `BAR_SIZE`/`Affix` — deliberate family simplifications, out of scope for a single-component change.

## Closed 2026-07-02 (switch /audit)

Audited `src/components/switch/Switch.tsx` (single-file, Base UI `@base-ui/react/switch`) against UUI free-tier `components/base/toggle/toggle.tsx`. **Two backlog items were stale (already shipped):** the resting hairline `ring-[0.5px] ring-inset ring-border` (item 210) and CSS-outline focus `outline-ring focus-visible:outline-2 outline-offset-2` (item 203). All colors already mapped correctly by STOP NUMBER (bg-tertiary→`bg-bg-muted` gray-100, ring-secondary→`ring-border` gray-200, bg-brand-solid→`bg-bg-brand` brand-600, focus-ring→`outline-ring` brand-500, fg-white→`fg-on-brand` #fff). Real deltas found + fixed:

- **Motion pinned (item 209)** — track `transition-colors` → `transition-colors duration-150 ease-linear`; thumb `transition-transform` → `transition-transform duration-150 ease-in-out` (UUI track `transition duration-150 ease-linear`, thumb inline `transform 0.15s ease-in-out`).
- **Non-UUI states removed** — dropped `data-[unchecked]:hover:bg-bg-muted-hover` + both `active:` rules. UUI's only interactive fill change is checked+hover → kept just `data-[checked]:hover:bg-bg-brand-hover`.
- **Label color** — `text-fg` (gray-900) → `text-fg-secondary` (gray-700 = UUI `text-secondary`).
- **Per-size typography + spacing** — label was fixed `text-sm`, wrapper fixed `gap-2 items-center`. Added `SIZE` fields `gap`(sm `gap-2`/md `gap-3`), `text`(sm `text-sm`/md `text-md`), `stack`(md `gap-0.5`); wrapper → `items-start` (pill h-5/h-6 == label line-height 20/24px, so start-align reads centered, matching UUI).
- **Disabled label** — was swapped to `text-fg-disabled`; UUI keeps the label full-color and fades ONLY the pill via `opacity-50`. Label now stays `text-fg-secondary` + `cursor-not-allowed`.

**SCOPE — resolved by the user (2026-07-02):**

- **`hint` slot → ADDED** (part of UUI's default Toggle API). New `hint?: React.ReactNode`; renders as a non-clickable `text-fg-muted` (gray-600 = UUI `text-tertiary`) span under the label in a `flex flex-col` text column. No `stopPropagation` needed — in the Base UI structure the span is neither the label nor the Root, so clicking it never toggles.
- **`slim` variant → NOT adopted** (kept opinionated-minimal per house §1; avoids adding the `toggle-border`/`slim-border_pressed`(-hover) token set).

Added the first `src/components/switch/Switch.test.tsx` (render/label-association/hint/dev-warn/size classes/disabled treatment/checked travel + axe). Docs `switch.md` synced (status draft→ready, hint prop, per-size typography, motion, label color). Playground `SwitchPage`: added a **Hint** control + code-gen and a **With hint / supporting text** ExampleBlock (sm/md), fixed the stale "label dims" disabled copy, and gave the long-label edge case a hint. All gates green.

## Closed 2026-07-02 (checkbox /audit)

Audited `src/components/checkbox/Checkbox.tsx` (Base UI `Checkbox` + `Field`) against UUI free-tier `components/base/checkbox/checkbox.tsx`. **Three backlog items were already done + stale** and confirmed closed here: checked/indeterminate rim already `border-border-brand-solid`=brand-600 seamless (item 212); disabled already `opacity-50`+`data-[unchecked]:bg-bg-muted` keeping the brand fill when checked, not a color-swap (item 204); focus already CSS `outline-ring`/`outline-ring-error` + `outline-2 outline-offset-2` (item 203). Radius already 1:1 (`rounded-xs`=4 / `rounded-sm`=6 == UUI `rounded`/`rounded-md`). Real deltas found + fixed:

- **Box `border`→inset `ring` (items 211)** — `BOX_BASE` `border`→`ring-1 ring-inset`; `boxState` rim classes `border-*`→`ring-*` (unchecked `ring-border-strong`, checked/indeterminate `ring-border-brand-solid`, invalid `ring-border-error`). Disabled unchecked keeps `ring-border-strong` (gray-300) — dropped the old `border-border` (gray-200) downgrade (UUI leaves the ring untouched on disabled).
- **Removed the non-UUI hover + active** — deleted `data-[unchecked]:hover:{border-brand,bg-brand-soft}`, `data-[unchecked]:active:bg-brand-soft`, and `data-[checked/indeterminate]:hover:bg-bg-brand-hover`. UUI's `CheckboxBase` has NO hover state (fill/rim change only on check). This overrides the "ours adds nice unchecked hover" house nicety. (Radio still has this hover — logged as a new [low] radio gap.)
- **Disabled fades ONLY the control** — label/hint were swapped to `text-fg-disabled`; now keep full color (label `text-fg-secondary`, hint `text-fg-muted`), matching Radio + Switch + UUI. `--color-fg-disabled` no longer used by checkbox.
- **Label color** — `text-fg` (gray-900) → `text-fg-secondary` (gray-700 = UUI `text-secondary`). Hint stays `text-fg-muted` (=UUI `text-tertiary`) ✓.
- **Per-size typography + spacing** — label+hint were fixed `text-sm`; added `TEXT_SIZE {sm:text-sm, md:text-md}` (UUI md = 16px). Text-column gap was fixed `gap-0.5`; added `TEXT_GAP {sm:"", md:gap-0.5}`. Box gets `mt-0.5` when label/hint present, and the hint-only row is now `items-start` (UUI top-aligns the box to the label cap height).
- **UUI-exact glyphs** — check + dash SVGs swapped from `viewBox 0 0 24 24` / `strokeWidth 3` (custom paths) to UUI's `viewBox 0 0 14 14` / `strokeWidth 2` (check `M11.6666 3.5L5.24992 9.91667L2.33325 7`, dash `M2.91675 7H11.0834`). Dash sized separately at sm (`DASH_SIZE` sm `h-3 w-2.5`, md `size-3.5`) per UUI's narrower minus; check keeps `CHECK_SIZE` sm `size-3` / md `size-3.5`.
- **Motion pinned (item 209)** — `transition-colors` → `transition-colors duration-100 ease-linear` (matches Radio).

**SCOPE — decided (user away; recommended defaults, flagged for veto at plan approval; approved):**

- **Prop `description`→`hint`** — renamed to match UUI's `hint` and the house Field convention (Input/Radio/Switch all use `hint`). Updated `Checkbox.tsx`, `Checkbox.test.tsx`, `CheckboxPage.tsx` (control + code-gen), `docs/components/checkbox.md`. Renders via Base UI `Field.Description` (unchanged).
- **read-only → NOT added** — UUI gives read-only checkboxes no distinct visual, so there is nothing to clone; out of scope.

Playground `CheckboxPage`: added a **Focus** ExampleBlock (was the one missing state), **split the Error toggle into Invalid + Error** so code-gen can emit `invalid` alone, renamed the Description control→Hint, and fixed the stale "sizes stay text-sm" / "label + hint dim on disabled" copy. Contract test: only the axe-test prop renamed (`description`→`hint`); no asserted class changed (`cursor-not-allowed` retained; the test never asserted rim/ring classes). Docs `checkbox.md` synced (hint prop, states table, variants, tokens list). **New gap logged:** Radio's leftover non-UUI unchecked hover ([low] radio). All gates green.

## Closed 2026-07-02 (tabs /audit)

**Headline (as written): "Untitled UI has NO free-tier (MIT) Tabs."** ⚠️ **This was FALSE — corrected 2026-08-01.** `components/application/tabs/` is in the MIT open-source checkout; the old AGENTS §8 rule wrongly banned that folder as PRO, so this audit proceeded on the premise that no reference existed. The audit below therefore compared our house-original `src/components/tabs/Tabs.tsx` against the UUI _hierarchy_ + our own exemplars (`Button` = the focus/disabled/weight reference) rather than against the real source. **Its conclusions stand as house decisions but are NOT verified 1:1** — a re-audit against the actual reference is an open item. Fixes applied at the time:

- **Focus → CSS outline (backlog item 203 / Button parity)** — tab **and** panel focus `focus-visible:ring-2 ring-offset-2 ring-offset-bg ring-ring` → `outline-ring focus-visible:outline-2 focus-visible:outline-offset-2`. The old `ring-offset-bg` painted a `--color-bg`-colored gap — visibly wrong on the `pill` `bg-bg-muted` track (mismatched halo) and clippable by `overflow-hidden` ancestors.
- **Disabled = `opacity-50` (LOCKED "disabled everywhere")** — tab `data-[disabled]:text-fg-disabled` gray-swap → `data-[disabled]:opacity-50` (retain color); dropped the count badge's `group-data-[disabled]:{bg-bg-muted,text-fg-disabled}` swaps (the tab's opacity now cascades). `--color-fg-disabled` no longer used by tabs.
- **No active-weight reflow** — base was `font-medium` + underline `data-[active]:font-semibold`, so an active tab grew wider, nudged its neighbors, and made the indicator width jump. Base is now `font-semibold` at ALL states (= house label weight + UUI tab labels); active differs by **color + indicator only**.

**Verify-only (already correct, confirmed):** Base UI Tab exposes `data-active` (our `data-[active]` styling is right) and the indicator reads `--active-tab-{width,height,left,top}` (our INDICATOR map is right); `INDICATOR.pill.horizontal`/`.vertical` are intentionally byte-identical (both set all four CSS vars → orientation-agnostic, correct). Active color kept at our `fg-brand` (NOT UUI `fg-brand-primary_alt`, which grays out in dark) for brand consistency across the library — documented, not a delta.

**Scope (house-rule defaults — user was away for the two scope Qs):** (1) reference target → **house-original polish**, do NOT reference UUI's PRO visuals (policy); (2) variants → keep **`underline`+`pill` only**, UUI's PRO button-gray/button-border/underline-shadow OUT (house §1 "few fixed variants"). A new public **`trailing`** node slot (added on `Tabs.Tab` alongside this audit) is now covered by the playground + tests + docs.

Added the first `src/components/tabs/Tabs.test.tsx` (10 tests — tablist/roles, click + arrow-key activation, disabled skip, semantic-class + no-raw-ramp assertions, count badge `aria-hidden`, leadingIcon/`trailing` decorative, `keepMounted`, dev-warn, axe). Playground `TabsPage`: added **With trailing content**, **Overflow & long labels** (edge case), and **Keeping panels mounted** (`keepMounted`) ExampleBlocks. Docs `tabs.md` synced (status draft→ready; States weight/focus/disabled rewritten; Tokens drop `--color-fg-disabled`). No new `@theme` token needed; no eval:visual reference crop is possible (would require the PRO source) — verified light+dark by manual screenshot. All gates green.

## Closed 2026-07-03 (combobox /audit — brought to Select parity + UUI ComboBox fidelity)

Goal (user): **Combobox as powerful as Select (1:1), differing only in that it can search.** Audited `src/components/combobox/Combobox.tsx` + `ComboboxPage.tsx` against Select and UUI free-tier `components/base/select/{combobox,tag-select,select-item,popover}.tsx`. Backlog items **210/211/213/214** for Select/Combobox were confirmed **STALE** (both already on `ring-1 ring-inset ring-border-strong → focus:ring-2`, `rounded-md`=8px, `shadow-xs`, `transition-shadow duration-100`, `opacity-50`; the "Combobox trigger 8px" TODO was likewise already done). Feature-parity + fidelity work applied:

- **Feature parity** — added `selectionIndicator="checkmark"|"checkbox"` (default multi→checkbox; mirrors Select's `SelectItemCheckbox` marker: box `ring-border-strong` → `group-data-[selected]:bg-bg-brand ring-border-brand-solid` + white `CheckGlyph`); a rich-option metadata channel enriching rows **and** chips by value + feeding ghost-text; aligned `Combobox.Item` avatar API `avatarSrc/avatarAlt` → `avatar={{src,name}}` (matches Select). Multi = **tags-only** (no `display="count"` — user call; UUI inline searchable multi = TagSelect is chips-only).
- **Search fidelity (UUI ComboBox)** — **ghost-text inline-autocomplete** (single-select + metadata): input text transparent (`caret-fg` visible), an overlay renders the typed prefix `font-medium text-fg` + the suggested remainder `text-fg-muted`; verified in-browser **pixel-aligned (leftDelta 0)**, correct light+dark colours. **`shortcut` prop** → trailing `⌘K` chip on `Combobox.Input` (`text-fg-subtle` + `ring-border`, hidden < md; inline, since our field also has a chevron Trigger — UUI's chevron-less ComboBox uses an absolute gradient-fade chip).
- **Shared UUI fidelity (applied to BOTH `Combobox.tsx` + `Select.tsx`, per user)** — popup `rounded-xl` + solid `border-border` → **`rounded-md`(8px) + `ring-1 ring-inset ring-border-alt`** (new token `--color-border-alt` = UUI `border-secondary_alt`: black/10% light, gray-800 dark); item selected-row (checkmark mode) `bg-bg-brand-soft` → **`bg-bg-subtle`** (UUI gates the selected fill on the indicator — the brand affordance is the check itself); item disabled `text-fg-disabled` → **`opacity-50`** (LOCKED). Verified in-browser: popup 8px + `oklch(0 0 0 / 0.1)` ring, checkmark selected row `#f9fafb` (not `#f9f5ff`), checkbox marker fills brand-600 on selected. **Bug caught in browser + fixed:** Combobox `ITEM_BASE` was missing the `group` class → the checkbox marker's `group-data-[selected]` never fired; added `group`.
- **Playground** — `ComboboxPage` upgraded to the completeness bar: keyed single/multi playground with `multiple`/`selectionIndicator`/`required`/`tooltip`/`shortcut`/ghost-text toggles + new ExampleBlocks (ghost-text, selection indicator, ⌘K, disabled item, label+hint+tooltip+required, multi sizes/invalid, items enrichment).
- **Tests** — `Combobox.test.tsx` extended (items enrichment, checkbox indicator, ghost-text `text-transparent` + remainder, ⌘K chip, avatar object); isolated `combobox`+`select` suites **21/21 green**; `check:component combobox`+`select` OK; `Combobox.tsx`/`Select.tsx` typecheck clean.

**Options migration — DONE 2026-07-03 (was paused, then completed after the parallel refactor landed).** The data-first `options` API (`src/components/field/options.ts`: `Option`/`ListboxOption`/`OptionOrGroup`/`buildOptionMap`/`mapOptions`; AGENTS §11) is now live on Combobox too: `ComboboxOption = ListboxOption`, `items`→`options` (flat or grouped, via `buildOptionMap`), a callable `<Combobox options=… />` data-first form (`Object.assign(ComboboxFlat, {...})`), and the `SelectOption` back-dependency is gone. All fidelity + ghost-text/⌘K/indicator work above survived the migration intact.

**Then hardened via an 18-agent adversarial review (2026-07-03) — 13 confirmed findings, all fixed + re-verified:**

- **[high] `itemToStringLabel`** — the canonical value≠label options (e.g. `{value:"ada",label:"Ada Lovelace"}`) made Base UI fill the input with the raw VALUE; combined with ghost-text's old transparent-mirror it rendered a **blank field** for any preselected value. Fix: `ComboboxRoot` now derives `itemToStringLabel` from `optionMap` (caller override still wins) → the input shows the LABEL. Browser-verified: PeoplePicker (`value="ada"`) now shows "Ada Lovelace".
- **[high] ghost-text redesign** — the real input is now **OPAQUE** (source of truth: shows the live/preselected value + scrolls its own overflow); the overlay adds ONLY the muted remainder, positioned by an `invisible whitespace-pre` copy of the query (no scroll-sync/measurement). Fixes the blank-preselection and overflow-hides-typing bugs. `ghostRemainder` gained a committed-selection guard (exact label match → no phantom remainder).
- **[high] item-row geometry 1:1 with Select** — added `min-h-9/min-h-9/min-h-10`, moved a uniform `rounded-sm`(6px) onto `ITEM_BASE` (was per-size `rounded-md`=8px at md/lg), lg `py-2.5`→`py-2`. Browser-verified 6px / 36px / py-2.
- **[med] callable reselect** — `isReselect` now keys off the tracked single-select value (`selectedSingle`, seeded from value/defaultValue + synced) instead of string-matching the query against labels (so typing a full name still filters). **[med]** GroupLabel `text-xs font-semibold`→`text-sm font-medium` (= Select); **[med]** checkmark `strokeWidth` 2.5→2 (= Select); **[med]** leading slot (avatar>icon>dot) resolves as a UNIT so an explicit Item slot / `dot={false}` isn't overridden by the option (fixed on **both** Combobox + Select).
- **[low]** popup `sideOffset` unified to **4** (UUI `offset=4`; Select was 6 → changed Select); chevron rotate `duration-150`→`200` (= Select); `shortcut` falsy-node guard (`|| null`); chip-remove aria-label `??`→`||` (empty alt falls through).

All gates green (check:component combobox+select, lint scoped 0-err, typecheck, 166 tests incl. new callable + itemToStringLabel cases, build); light+dark browser-verified. **Out of scope / handed back:** (1) `playground/pages/TagPage.tsx` has 2 lint errors from the parallel **Tag** Tier-A refactor (not Combobox); (2) `ComboboxPage` still leads with the compound form — SelectPage leads with callable `<Select options>` (§11), so ComboboxPage should be restructured to lead with `<Combobox options=…>` as part of the Tier-A page sweep. (See [[combobox-audit-paused-options]], [[list-api-policy]], [[select-combobox-multi-split]].)

## Closed 2026-07-03 — จัดเต็ม full-sweep: all 22 components (audit → fix → verify)

One coordinated sweep on `feat/newsdlc-harness`: **22 read-only /audit agents** scored every component on the 6-axis rubric against the local UUI MIT checkout, then **22 fix agents** applied findings (fix → re-verify, per [[audit-ask-dont-hold]]). Overall fidelity, before → after:

| component     | before → after | component     | before → after |
| ------------- | -------------- | ------------- | -------------- |
| avatar        | 0.85 → 0.98    | payment-input | 0.85 → 0.98    |
| badge         | 0.78 → 0.98    | radio         | 0.93 → 1.00    |
| button        | 0.87 → 0.99    | select        | 0.85 → 0.95    |
| checkbox      | 0.97 → 1.00    | switch        | 0.99 → 1.00    |
| combobox      | 0.92 → 0.99    | tabs          | 0.89 → 0.96    |
| date-input    | 0.97 → 1.00    | tag           | 0.80 → 0.96    |
| dialog        | 0.85 → 0.97    | tag-input     | 0.85 → 0.98    |
| dropdown-menu | 0.65 → 0.96    | textarea      | 0.98 → 1.00    |
| file-input    | 0.70 → 0.96    | toast         | 0.78 → 0.96    |
| form          | 0.98 → 0.98    | tooltip       | 0.85 → 0.98    |
| input         | 0.94 → 0.99    | number-input  | 0.88 → 0.97    |

**Shared-layer changes** (applied once by the main loop, verified per component):

- `theme.css` — utility categorical layer expanded to **×11 colors** with a per-color `-accent` stop (`-500` both modes, dot/icon); `--color-fg-brand-tertiary` (required-asterisk stop, brand-600 light / gray-400 dark) + `--color-fg-brand-secondary-hover`; **`--color-bg-inverse` retuned** to UUI-exact gray-950 light / gray-900 dark; `text-4xl`/`text-6xl` display steps added; teal-500 typo fixed `#15b39e`→`#15b79e`.
- `field/control-size.ts` — `CONTROL_ICON.sm` injects `stroke-[2.25px]`; sm bar-control gap → `gap-1.5` (6px, `BAR_SIZE.sm`/`SHELL_SIZE.sm`); `LISTBOX_PX_SM` (sm listbox-trigger asymmetric `pl-3 pr-2.5`).
- `FieldFrame` — required `*` → `text-fg-brand-tertiary`; `hideRequiredIndicator` (family-wide); label-level `tooltip`/`tooltipDescription` description slot.
- `overlay/motion.ts` — `DIALOG_POPUP_MOTION` (Dialog popup enter/exit, was inlined).

**Approved scope additions:** Button destructive tier (secondary/tertiary/link) + `link-gray` + `showTextWhileLoading` + `noTextPadding` + `ButtonUtility` + `CloseButton` · Input `shortcut` · PaymentInput `maxDigits` (default 19) · Textarea `rows` · `hideRequiredIndicator` family-wide · Select `selectionIndicatorAlign` + `NativeSelect` · DropdownMenu `selectionIndicator="checkbox"` + `DotsTrigger` · `AlertDialog` (Base UI AlertDialog primitive) · Tooltip `align` (8 placements) · `CheckboxGroup` (AGENTS §11 Tier-C gap closed) · Badge `lg` + icon-only `BadgeIcon` + image/flag slot + `BadgeGroup` · Avatar `count` + `focusable` + `placeholder` + `AvatarAddButton` (+ `border`) · Tag `dotColor` (+ kept `showCheck`) · TagInput roving pill-focus + `onTagAdded`/`onTagRemoved` · DateInput `segmentOrder` ("mdy"|"dmy") · NumberInput default variant → `vertical` · Form bound variants ×5 (NumberInput/DateInput/TagInput/PaymentInput/FileInput) + `useForm` options passthrough + RHF re-exports (`useWatch`/`useFieldArray`/`useController`) · `FileTrigger` (headless, + `defaultCamera`/`acceptDirectory`/`open()` render-fn; the styled `FileInput` it shipped beside was later deleted in favour of `Input trailingAddon`).

**New gates:** `check:component` now requires a test file per component; `pnpm check:components --all` runs the gate across the library (form WAIVED); `styles.css` built with `source(none)`.

**All global gates green:** typecheck · lint · **394 tests** · build · `check:components` 22/22.

Backlog reconciled in this closeout: 10 stale/closed open-backlog entries pruned (tooltip-dark, elevation, radius-10px, shadow-geometry, shadow-tint, Select border/hover, Select motion, Select/Combobox border→ring, avatar double-ring, radio unchecked-hover); per-component additions appended under "Added 2026-07-03"; stale §1/§2/§3/§4/§6 signature lines corrected (bg-primary-solid→`bg-inverse`, shadows pure-black + skeuomorphic mechanism, focus deltas none-remaining, input-family radius 8px, badge chip `rounded-sm`=6px, Select/Combobox ring recipe, tooltip dark stops, avatar double contrast treatment, radio hover removal, switch wrap divergence, tabs indicator motion).
