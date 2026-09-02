#!/usr/bin/env node
// jenosize-ui a11y contrast + theme-parity gate.
//
//   pnpm contrast            — check WCAG AA contrast for the meaningful semantic
//                              role pairs in BOTH light and .dark, plus theme parity.
//   pnpm contrast --report   — print the full ratio table (no failure), for tuning.
//
// WHY: the whole system is token-driven in two themes, so contrast is COMPUTABLE —
// no eyeballing. A regression (someone lightens fg-muted, or a dark soft-surface
// drifts) is caught as a number, not a screenshot. This reads src/styles/theme.css
// (the single source of truth), resolves var()/color-mix()/oklch() to sRGB,
// composites translucent surfaces over their backdrop, and applies WCAG 2.1 AA.
//
// The theme.css parser and the sRGB resolver live in `scripts/theme-lib.mjs` — this file used to own
// them, and two other gates re-implemented the vocabulary half by hard-coding token stems as regex
// literals. One parser, one place to fix. Two defects were fixed in the extraction and both were
// SILENT:
//   · the declaration/`var()` regexes matched `[a-z0-9-]+`, with no underscore. Untitled UI's role
//     grammar is built on `_hover` / `_alt` / `_on-brand` / `_subtle`, so every such role would have
//     dropped out of LIGHT and DARK — and the theme-parity sweep below would then pass VACUOUSLY for
//     exactly those roles, because a name that never entered `LIGHT.keys()` can never be reported as
//     missing its `.dark` pairing.
//   · `isPrimitive` hard-coded the five ramp names, so a repalette would reclassify every stock ramp
//     stop as a semantic ROLE and demand a `.dark` pairing for all of them.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import { ROOT, assertDeclared, isPrimitive, over, ratio, readTheme, resolve, resolveValue, valueOf } from "./theme-lib.mjs";

const { light: LIGHT, dark: DARK } = readTheme();

// resolve a role for a theme, compositing over the page bg so translucent fg roles
// (rare) and translucent bg roles (soft surfaces in dark) get a real sRGB value.
function role(name, theme, backdropName = "bg-primary") {
  const c = resolve(name, theme);
  if (!c) return null;
  if (c.a >= 1) return c;
  const bdRaw = valueOf(backdropName, theme);
  const bd = bdRaw && resolveValue(bdRaw, theme);
  return bd ? over(c, bd.a < 1 ? over(bd, { r: 255, g: 255, b: 255, a: 1 }) : bd) : c;
}

/* ─────────────────────────── the thresholds ──────────────────────────────────
 *
 * FOUR named constants, three of which share a value. That is deliberate: the NAME is what carries
 * the justification into the failure message, and collapsing them re-creates the "everything that is
 * not text is UI" ambiguity these exist to remove.
 *
 * TEXT — WCAG 2.1 AA §1.4.3 for normal-size text, unqualified. The only category here that is a
 *   CONFORMANCE CLAIM; everything below is a declared house floor. Not one target value forces a
 *   deviation from it.
 *
 * STATUS — a status colour on its own surface, and a label on a solid status fill. DO NOT WRITE
 *   "AA-large" AS THE JUSTIFICATION: WCAG's large-text carve-out needs 18.66px bold or 24px regular,
 *   and every pair this covers is 14px (a solid Button label) or 12px (a Badge label). That
 *   justification is falsifiable in one line, and a falsifiable justification is exactly how a
 *   threshold gets argued away later. The real argument, stated plainly: these pairs are AA-FAIL FOR
 *   NORMAL TEXT AND ACCEPTED DELIBERATELY, because a status colour is never the sole carrier of its
 *   meaning (a warning Callout states it in `text-primary` copy and an icon; a Badge carries a label
 *   plus a wash plus a hairline; a solid Badge's tone is redundant with its text) and because the
 *   FILL is a non-text UI component, where §1.4.11's 3:1 IS the requirement.
 *
 * UI — WCAG 2.1 §1.4.11 Non-text Contrast, verbatim: 3:1 for a graphical object or an active
 *   control's visual boundary. The one category whose floor needs no argument at all.
 *
 * PLACEHOLDER — exactly one role, `text-placeholder`, and only on the `::placeholder` pseudo. It
 *   exists because Untitled UI holds that role at neutral-500 in BOTH themes on purpose, which
 *   measures 4.18 on the dark page. The defence is structural: every Field control in this library
 *   exposes `label` as part of one frame contract (AGENTS §6), and the seamless path requires
 *   `aria-label`, so a placeholder is never the accessible name and never the only copy of the
 *   field's purpose. */
const TEXT = 4.5;
const STATUS = 3.0;
const UI = 3.0;
const PLACEHOLDER = 3.0;

/* Six hues. `info` is GONE as a token family — it was six `var()` aliases of `blue` plus three
 * literal hexes, so under a real `blue` ramp it dissolves entirely. It survives as a `SemanticColor`
 * API tone; nothing public changed. Dropping it also retired two shipped defects that no gate could
 * see, because `pnpm contrast` measures RATIOS, not ramp membership, and both passed their ratios:
 * `utility-blue-soft` was blue-25 (one step lighter than its five siblings) and dark
 * `utility-blue-fg` `#84d4ff` matched no blue stop at all. */
const UTIL = ["neutral", "brand", "green", "amber", "red", "blue"];

/* Eight, and deliberately NOT `UTIL`. The prose palette is its own role family (`--color-prose-*`) —
 * see the block in `theme.css` — so it neither reads the badge ramp's stops nor owes its rows: three
 * of these hues have no `SemanticColor` tone at all, and adding them to `UTIL` would demand a badge
 * measurement for a badge that does not exist. Kept in `PROSE_COLOR_NAMES` order (`color.ts`), so the
 * failure message names the same chip the user pressed. */
const PROSE = ["neutral", "brand", "red", "amber", "green", "blue", "purple", "pink"];

/* The code block's five syntax roles. Measured against `bg-secondary`, NOT `bg-primary`: the `<pre>`
 * carries the fill, so the prose rows above measure the wrong ground for these. That is what chose
 * `-700` over `-600` in light — see the `--color-prose-syntax-*` block in `theme.css`. */
const SYNTAX = ["keyword", "string", "comment", "name", "value"];

/* ── ACCEPTED_NON_TEXT ────────────────────────────────────────────────────────────────
 * Sub-3:1 NON-TEXT pairs the owner has accepted with the number on the table. This is NOT the old
 * WAIVERS map wearing a new name. WAIVERS was a freeze-at-current-ratio escape hatch for ANY pair,
 * deliberately kept EMPTY because "a growing whitelist of 'sub-AA but accepted' pairs hides problems
 * instead of fixing them". This list is narrower in three ways and every one is load-bearing:
 *   1. TEXT pairs may never enter it. A text pair below 4.5 is a bug, not a decision.
 *   2. Every entry owes THREE fields — `ratio` (measured, both themes), `why` (one sentence), and
 *      `rescue` (the second state that carries the affordance). An entry with no rescue is not an
 *      accepted pair, it is an unfixed one.
 *   3. The rescue is ASSERTED, not annotated: the gate re-measures the rescue role and fails if IT
 *      drops below `UI`. Softening the hover "to match" the rest state is the failure mode this
 *      guards — that is the whole rescue.
 * Reversing an entry requires a measurement, not a preference. */
const ACCEPTED_NON_TEXT = new Map([
  [
    "bg-quaternary|bg-primary",
    {
      ratio: { light: 1.26, dark: 1.91 },
      why: "The carousel's IDLE indicator pip — Untitled UI's own value for it (`pagination-dot.tsx` / `-line.tsx` paint `bg-quaternary`). An idle pip carries no state: the ACTIVE one does, and it measures 4.96 / 13.3 against this page as `fg-brand-primary_alt`, so what a reader must tell apart is pip-from-pip, not pip-from-page.",
      rescue: "fg-quaternary_hover",
    },
  ],
  [
    "fg-quaternary|bg-primary",
    {
      ratio: { light: 2.58, dark: 2.53 },
      why: "The resting ICON tone (87 sites). Untitled UI's own value in both themes; our previous light value measured the SAME 2.58, so light is not a regression — dark is, deliberately, in exchange for 1:1.",
      rescue: "fg-quaternary_hover",
    },
  ],
]);

/* ── Thresholds outrank 1:1 ───────────────────────────────────────────────────────────
 * Colour values in this library are held 1:1 to Untitled UI v8 (AGENTS §8). That contract does NOT
 * outrank these thresholds, and the precedence is one-directional: a fidelity delta that fails this
 * gate is resolved by a measured, named entry in ACCEPTED_NON_TEXT — never by "UUI does it", and
 * never by widening a threshold. There is exactly ONE value-level deviation from UUI v8 in the token
 * layer (warning → amber, documented in theme.css with its table), and it exists because it is BOTH
 * more accessible AND more faithful than the reference.
 *
 * Two lists, and the difference between them is the point:
 *
 *   WAIVERS (below)          — EMPTY, and it stays empty. A freeze-at-current-ratio hatch for any
 *                              pair, INCLUDING TEXT. The owner's recorded stance: such a whitelist
 *                              "hides problems instead of fixing them, and ships genuinely sub-AA
 *                              text to users." Kept only so the mechanism exists if a future pair
 *                              genuinely needs freezing; adding an entry is a decision, not a fix.
 *   ACCEPTED_NON_TEXT (above) — NON-TEXT pairs only, each owing ratio + why + rescue, each with the
 *                              rescue role re-measured by the gate.
 *
 * When a target value fails, the fixes in order of preference are: (a) point the on-tint context at
 * the on-tint token instead of the neutral-surface one (error text on a wash — see the tripwire
 * below); (b) select a different stock hue whose whole ramp clears the floor (warning → amber
 * replaced FOUR stop-bumps with one hue selection); (c) an ACCEPTED_NON_TEXT entry with its rescue.
 * Bumping one stop in isolation is last, because it breaks the ramp's own mirror. */
const WAIVERS = new Map();

// Roles intentionally identical in both themes (no `.dark` override on purpose, documented in
// theme.css): solid feedback fills, the scrim, the verified seal, the presence dot, and every
// `utility-*-accent` dot/icon tint (UUI keeps the saturated -500 stop in both modes). Anything ELSE
// that is light-only is a forgotten pairing. This turns the tribal "this one is constant on purpose"
// knowledge into an enforced allowlist — declare a constant by ABSENCE from `.dark` plus an entry
// here, never by re-declaring it identically, because a redundant restatement is invisible to this
// check and reads as an accident.
const CONSTANT_IN_DARK = new Set([
  // A solid fill carries a white label; the stop reads the same on either page.
  "bg-secondary-solid",
  "bg-success-solid",
  "bg-warning-solid",
  "bg-brand-solid",
  // Untitled UI ships no `_hover` for these three, so there is no direction to restore and they hold
  // their darker light-mode stop. (brand/error DO lighten in dark — see theme.css.)
  "bg-secondary-solid_hover",
  "bg-success-solid_hover",
  "bg-warning-solid_hover",
  "bg-error-solid",
  // A focus ring must read identically in both themes so the affordance is learnable (= UUI v8).
  "focus-ring",
  "focus-ring-error",
  // The surface under it is always dark; white is white.
  "tooltip-supporting-text",
  "fg-white",
  // An edge drawn ON an unknown colour — a colour swatch, a hue track, a gradient preview. It must
  // read against the SWATCH, not the page, and the swatch can be any colour the user picked, so a
  // `.dark` pairing would be wrong by construction: `border-secondary_alt` is this exact value in
  // light and OPAQUE neutral-800 in dark, which would ring a bright yellow swatch in grey.
  "border-on-color",
  // Its foreground twin — the gradient picker's dashed angle guide, drawn ON the user's gradient
  // rather than on the page, so there is no page tone for a `.dark` value to respond to.
  "fg-on-color",
  // `bg-on-color` USED TO SIT HERE and no longer does — it gained a `.dark` pairing on 2026-08-19.
  // The retired argument was the one its two neighbours above still carry (drawn on media, so no
  // page tone to answer to). Measuring the carousel refuted it: Untitled UI's `alpha-white` inverts
  // (white -> `rgb(12 14 18)`), so their pill and their overlay arrows flip together, while ours
  // held white and produced a near-black arrow disc beside a white pill on ONE photograph. A
  // SURFACE that hosts the page's own controls belongs to the page; a hairline and a glyph do not.
  // Do not re-add it without re-measuring both themes on media. See theme.css for the full note.
  // A scrim must stay dark in both themes. (The token is constant; the COMPOSITED result is not.)
  "bg-overlay",
  // Its 20% sibling, worn by `<Dialog backdrop="blur">` — same argument, and in DARK it composites to
  // nothing either way: neutral-950 at any alpha over a neutral-950 page is neutral-950, which is why
  // the dialog's boundary there is its hairline and never a tonal step. See overlay/backdrop.ts.
  "bg-overlay-soft",
  // The `::placeholder` tone, held constant on purpose — see the PLACEHOLDER threshold above.
  "text-placeholder",
  // Untitled UI holds the quaternary HOVER at neutral-500 in both themes. Against a neutral-600 rest
  // in dark that still steps LIGHTER, which is the direction a dark hover must go.
  "fg-quaternary_hover",
  // The mirror's FIXED POINT (500↔500), so every `-500` is theme-constant BY CONSTRUCTION rather
  // than by assertion — the one entry here that is a consequence rather than a decision.
  ...UTIL.map((c) => `utility-${c}-500`),
]);

const PAIRS = [
  // ── TEXT (4.5) — the conformance claim ──────────────────────────────────────
  ["text-primary", "bg-primary", TEXT, "body text"],
  ["text-primary", "bg-secondary", TEXT, "body text on the secondary surface"],
  ["text-primary", "bg-tertiary", TEXT, "body text on the tertiary surface"],
  // A neutral selected row (Tree) keeps `text-primary`, and both washes are translucent — the script
  // composites them over the page bg, so these two pairs measure the real pixels.
  ["text-primary", "bg-selected", TEXT, "label on a selected row"],
  ["text-primary", "bg-selected-hover", TEXT, "label on a selected+hovered row"],
  ["text-secondary", "bg-primary", TEXT, "form label"],
  ["text-secondary", "bg-secondary", TEXT, "form label on the secondary surface"],
  ["text-secondary_hover", "bg-primary", TEXT, "form label, hovered"],
  ["text-tertiary", "bg-primary", TEXT, "secondary text"],
  ["text-tertiary", "bg-secondary", TEXT, "secondary text on the secondary surface"],
  ["text-quaternary", "bg-primary", TEXT, "supplementary text"],
  ["text-brand-secondary", "bg-primary", TEXT, "link text"],
  ["text-brand-secondary_hover", "bg-primary", TEXT, "link text, hovered"],
  ["text-error-primary", "bg-primary", TEXT, "error text"],
  /* NOTE: there is deliberately NO ["text-error-primary","bg-error-primary"] pair, and the ABSENCE
   * is as load-bearing as any row here. `text-error-primary` (-600) is error text on the NEUTRAL
   * surface; on a red WASH the on-tint `utility-red-700` is used instead, and that pair IS measured
   * below. Composing the two would be 4.36 — which is why the source tripwire at the bottom of this
   * file bans it. Do NOT "complete the matrix": you would get a red gate with no fix except merging
   * the two tokens back, which re-ships 4.36:1 on every Toast. Untitled UI v8 encodes the same
   * two-token split by design, so here 1:1 and our own a11y work AGREE. */
  ["fg-white", "bg-primary-solid", TEXT, "tooltip text"],
  ["tooltip-supporting-text", "bg-primary-solid", TEXT, "tooltip supporting text"],
  // The badge LABEL on its own wash, every hue, both themes.
  ...UTIL.map((c) => [`utility-${c}-700`, `utility-${c}-50`, TEXT, `badge ${c} label`]),
  /* ── The map's cluster bubble — TEXT, and the category is the point ────────────────────────────
   *
   * A cluster's count IS the information: nothing else on the mark says "6.8k". So this is §1.4.3 for
   * normal text at the 12px it renders, not a STATUS pair, and it may never enter ACCEPTED_NON_TEXT.
   *
   * It shipped as `fg-white` on `utility-brand-{300,500,700}` and, because the bubble takes the
   * LAYER's hue, that pairing covered six hues — failing **22 of 36** hue × band × mode cells, worst
   * 1.40:1. One cause: `fg-white` is theme-CONSTANT and every `utility-*` stop INVERTS, so a pairing
   * chosen in light desynchronises in dark and no pixel baseline can tell (a baseline records what was
   * painted, never whether it could be read).
   *
   * The fix is the ROLE: `text-primary` inverts with the fill, so one token serves both themes at a
   * measured worst case of 6.79:1 (light 12.3–14.9, dark 6.8–9.9). These six rows are that claim in
   * this gate's own vocabulary — one per hue a cluster can take — so a retune of either the stop or
   * `text-primary` fails here as well as in `gen-map-style.mjs`. */
  ...UTIL.map((hue) => ["text-primary", `utility-${hue}-200`, TEXT, `map cluster count on a ${hue} bubble`]),
  /* ── The prose palette — a RichTextEditor document's nine colours ──────────────────────────────
   *
   * Three claims, and the THIRD is the one that chose the stops. A user composes these: colour a run
   * blue, then highlight the same run amber, and the pixels are a pair nothing else in this file
   * measures — 64 of them per theme, all reachable from two clicks, none of them a token pairing any
   * component author decided on. That is exactly the case a contrast gate is for, and leaving it to
   * a hand check is what "settle by measurement" in the phase plan meant.
   *
   * It is also what set the wash. The obvious `-100` (the badge wash's neighbour) puts a fifth of
   * them below 4.5 in LIGHT, worst 4.05 — green text on a blue highlight — while dark stays clean,
   * so the defect would have shipped invisible in exactly one theme. At `-50` the worst case is 4.52
   * light and 7.61 dark and every cell clears AA. The measurement is in `theme.css`'s `--color-prose-*`
   * block; these rows are what keep it true. */
  ...PROSE.map((c) => [`prose-${c}`, "bg-primary", TEXT, `${c} prose text`]),
  ...PROSE.map((c) => ["text-primary", `prose-${c}-mark`, TEXT, `prose text on the ${c} highlight`]),
  ...PROSE.flatMap((fg) => PROSE.map((bg) => [`prose-${fg}`, `prose-${bg}-mark`, TEXT, `${fg} prose text on the ${bg} highlight`])),
  /* ── The syntax palette — what the code block's `codeLanguage` Select finally paints ──────────
   *
   * Five roles on the `<pre>`'s own fill. The pair is tight in LIGHT by construction (worst 4.74
   * green, 4.82 amber) and comfortable in dark, so these rows are what turn any future nudge of
   * `bg-secondary` — or a "one step lighter for warmth" tweak to a role — into a failing number
   * rather than a silent regression in one theme. */
  ...SYNTAX.map((r) => [`prose-syntax-${r}`, "bg-secondary", TEXT, `${r} token in a code block`]),
  /* `InlineBanner` puts NEUTRAL copy on a TONE wash — the rule Callout and Toast both state (the
   * message, not the colour, carries the meaning). That combination was new when the banner landed:
   * every wash row above measures a TONE foreground on its own tint, so nothing here had ever proven
   * that the muted `text-tertiary` survives being tinted. It does, on all five hues in both themes —
   * worst case 5.65 on the brand wash in dark — which is why the description keeps the muted role
   * instead of stepping to `text-secondary`. `neutral` needs no row: its wash IS `bg-secondary`, and
   * both foregrounds on it are already measured above. */
  ...[
    ["bg-brand-primary", "brand"],
    ["bg-success-primary", "success"],
    ["bg-warning-primary", "warning"],
    ["bg-error-primary", "error"],
    ["utility-blue-50", "info"],
  ].flatMap(([wash, tone]) => [
    ["text-primary", wash, TEXT, `banner title on the ${tone} wash`],
    ["text-tertiary", wash, TEXT, `banner description on the ${tone} wash`],
  ]),

  // ── STATUS (3.0) — a reinforcing signal, never the sole carrier ─────────────
  // A WHITE label on a solid status fill, resting and hovered. See the threshold note above for why
  // this is STATUS and not TEXT, and why "AA-large" is NOT the justification.
  ["fg-white", "bg-brand-solid", STATUS, "primary button label"],
  ["fg-white", "bg-error-solid", STATUS, "destructive button label"],
  ["fg-white", "bg-secondary-solid", STATUS, "neutral solid button label"],
  ["fg-white", "bg-success-solid", STATUS, "success solid button label"],
  ["fg-white", "bg-warning-solid", STATUS, "warning solid button label"],
  /* The HOVER halves. A label has to stay legible for the WHOLE gesture, and these were once
   * missing — which is how a dark `bg-brand-solid_hover` sat at 3.33:1 with this gate green. Each is
   * also a submit-in-progress state, because `data-[loading]` takes the hover fill too. */
  ["fg-white", "bg-brand-solid_hover", STATUS, "primary button label, hovered"],
  ["fg-white", "bg-error-solid_hover", STATUS, "destructive button label, hovered"],
  ["fg-white", "bg-secondary-solid_hover", STATUS, "neutral solid button label, hovered"],
  ["fg-white", "bg-success-solid_hover", STATUS, "success solid button label, hovered"],
  ["fg-white", "bg-warning-solid_hover", STATUS, "warning solid button label, hovered"],
  // Status text on the page and on its own wash.
  ["text-success-primary", "bg-primary", STATUS, "success text"],
  ["text-success-primary", "bg-success-primary", STATUS, "success text on the success wash"],
  ["text-warning-primary", "bg-primary", STATUS, "warning text"],
  ["text-warning-primary", "bg-warning-primary", STATUS, "warning text on the warning wash"],

  // ── UI (3.0) — WCAG 1.4.11 non-text contrast ───────────────────────────────
  ["focus-ring", "bg-primary", UI, "focus ring"],
  ["focus-ring-error", "bg-primary", UI, "focus ring, invalid"],
  ["text-brand-tertiary", "bg-primary", UI, "required asterisk"],
  /* The resting ICON tone, and its rescue. `fg-quaternary` is an ACCEPTED_NON_TEXT entry (2.58/2.53);
   * the hover is NOT — it is the thing that carries the affordance, so the gate holds it to UI and
   * fails if it is ever softened "to match" the rest state. */
  /* The RichTextEditor's table selection: a 2px perimeter ring around the selected cells, measured
   * against the wash it encloses rather than against the page. That distinction is the whole reason
   * this row exists — `focus-ring`, the role every other selected-node mark in the editor wears,
   * measures 3.33 on the page and 2.91 on this wash, i.e. it passes the pair nobody looks at and fails
   * the pair the eye actually resolves. `border-brand-solid` is what shipped instead (4.67 / 3.47), and
   * this row is what stops a future edit softening it back. The ring is spelled `border-brand-solid` in
   * `prose.ts`, which is the property-scoped MIRROR of `--color-bg-brand-solid` (`theme.css` § two
   * spellings) — the row names the colour token, because that is the vocabulary this gate resolves. */
  ["bg-brand-solid", "bg-selected", UI, "table range ring, on the wash it encloses"],
  ["fg-quaternary", "bg-primary", UI, "resting icon"],
  ["fg-quaternary_hover", "bg-primary", UI, "icon, hovered"],
  /* The carousel's IDLE indicator pip. It FAILS `UI` at 1.26/1.91 and is rescued into a frozen
   * warning by its ACCEPTED_NON_TEXT entry — which is the only reason that entry is worth having:
   * an accepted pair with no row here is never measured, so it would freeze nothing. */
  ["bg-quaternary", "bg-primary", UI, "idle carousel pip"],
  /* The carousel's ACTIVE indicator pip. This is the row that licenses the sub-3:1 idle pip in
   * ACCEPTED_NON_TEXT above: the pair a reader actually resolves is active-against-idle, and this
   * role is what must never soften. Brand in light, neutral-300 in dark — the `_alt` split. */
  ["fg-brand-primary_alt", "bg-primary", UI, "active carousel pip"],
  /* Callout's featured icon — a non-text glyph on the RAISED box, the one treatment every tone takes.
   * `bg-primary_alt` is `bg-primary` in light, so these differ from the rows above only in DARK,
   * where the box sits one stop up from the page. */
  ["text-tertiary", "bg-primary_alt", UI, "callout neutral glyph"],
  ["text-brand-secondary", "bg-primary_alt", UI, "callout brand glyph"],
  ["text-success-primary", "bg-primary_alt", UI, "callout success glyph"],
  ["text-warning-primary", "bg-primary_alt", UI, "callout warning glyph"],
  ["text-error-primary", "bg-primary_alt", UI, "callout error glyph"],
  /* `WASH.brand`'s glyph on its own tint — the one `WASH` row whose foreground had no consumer until
   * `InlineBanner`, and therefore the one cell of that table this gate had never measured. Its five
   * siblings already are: neutral is `text-tertiary`/`bg-secondary` above, success and warning are
   * the STATUS wash rows, and `bg-error-primary` / `bg-utility-blue-50` resolve byte-identically to
   * `utility-red-50` / `utility-blue-50`, so the badge-label and dismiss-glyph rows cover those two
   * exactly. Adding the sixth closes the table. */
  ["text-brand-secondary", "bg-brand-primary", UI, "banner brand glyph on the brand wash"],
  // The badge DISMISS GLYPH on its own wash — an interactive non-text control. Rest is `-600` and
  // hover is `-700`, one table for all six hues with no per-tone exception: `-600` clears 3.0 for
  // every hue in both themes, and the hover step is monotonic BY CONSTRUCTION because the mirror
  // sends -600→-400 and -700→-300, so dark hovers lighter. (Untitled UI documents -400→-500 over a
  // -100 wash; measured, that recipe was sub-3:1 in 10 of 12 pairs.)
  ...UTIL.map((c) => [`utility-${c}-600`, `utility-${c}-50`, UI, `${c} badge dismiss glyph`]),
  /* ButtonUtility's `color` axis (`GLYPH` in `src/lib/color.ts`) — an interactive non-text glyph.
   * Rest sits on the page surface; the hover value is measured on BOTH hover fills, because
   * `variant="secondary"` washes to `bg-secondary` and `tertiary` to the translucent `bg-ghost-hover`
   * (the script composites it, so these are the real pixels). `neutral` is the resting-icon pair two
   * blocks up, and `info` reaches the blue ramp directly — it is not a token family (see UTIL).
   *
   * Rest is deliberately NOT measured on the hover fills: by then the glyph has stepped. That is the
   * whole recipe, and it exists because success/warning at rest measure 2.97/2.95 over
   * `bg-ghost-hover` — the pointer would be ON a sub-3:1 control. */
  ...[
    ["fg-brand-secondary", "fg-brand-secondary_hover", "brand"],
    ["fg-success-primary", "fg-success-primary_hover", "success"],
    ["fg-warning-primary", "fg-warning-primary_hover", "warning"],
    ["fg-error-primary", "fg-error-primary_hover", "error"],
    ["utility-blue-600", "utility-blue-700", "info"],
  ].flatMap(([rest, hover, tone]) => [
    [rest, "bg-primary", UI, `${tone} icon-button glyph`],
    [hover, "bg-secondary", UI, `${tone} icon-button glyph, hovered (secondary)`],
    [hover, "bg-ghost-hover", UI, `${tone} icon-button glyph, hovered (ghost)`],
  ]),

  // ── PLACEHOLDER (3.0) — one role, one pseudo ───────────────────────────────
  ["text-placeholder", "bg-primary", PLACEHOLDER, "placeholder text"],
];

/* ── guide-rule-vs-row-fill tripwire ─────────────────────────────────────────
 *
 * `Tree` draws its guide rules as children of the row, ON TOP of the row's own fill, so the rule and
 * every fill it can be drawn over must stay distinguishable. This is not a text-contrast question and
 * it bit twice: `bg-muted` is byte-identical to `--color-border-secondary` in dark (both gray-800) and
 * `bg-muted-hover` is byte-identical to it in light (both gray-200) — so the rules vanished exactly
 * where a fill covered them, in one theme each, with every other gate green.
 *
 * 1.2:1 is a deliberately low bar: a 1px hairline needs separation, not AA. The point is to fail LOUD
 * on "these two are the same colour", which no other check in the repo can see. */
const RULE_ROLE = "border-primary";
const RULE_OVER = ["bg-primary", "bg-selected", "bg-selected-hover", "bg-ghost-hover"];
const RULE_MIN = 1.2;

/* Every role this gate NAMES must actually be declared. Without this, a rename that misses the gate
 * does not make it fail — the named pair simply stops resolving or the parity sweep silently skips a
 * role, and the gate reports a smaller, greener sweep. `PAIRS.length` in the success line is the only
 * other signal, and nobody reads a count. */
assertDeclared(new Set([...PAIRS.flatMap(([fg, bg]) => [fg, bg]), ...CONSTANT_IN_DARK, RULE_ROLE, ...RULE_OVER]), "check-contrast.mjs");

// ─────────────────────────── run ────────────────────────────────────────────
const report = process.argv.includes("--report");
const themes = ["light", "dark"];
const round2 = (n) => Math.round(n * 100) / 100;
const failures = [];
const warnings = [];
const rows = [];

for (const theme of themes) {
  for (const [fgName, bgName, min, label] of PAIRS) {
    const bg = role(bgName, theme);
    const fg = role(fgName, theme, bgName);
    if (!fg || !bg) {
      rows.push({ theme, label, fgName, bgName, r: null, min });
      continue; // a role that doesn't resolve is a parity/typo problem, flagged below
    }
    const r = round2(ratio(over(fg, bg), bg));
    const waiver = WAIVERS.get(`${theme}|${fgName}|${bgName}`);
    const accepted = ACCEPTED_NON_TEXT.get(`${fgName}|${bgName}`);
    rows.push({ theme, label, fgName, bgName, r, min, waiver, accepted });
    if (waiver) {
      if (r < waiver.floor) failures.push({ theme, label, fgName, bgName, r, min: waiver.floor, regressed: true });
      else warnings.push({ theme, label, fgName, bgName, r, min: waiver.floor, note: waiver.note });
    } else if (accepted) {
      // A TEXT pair may never be accepted here — that would launder a real bug into a decision.
      if (min >= TEXT) failures.push({ theme, label, fgName, bgName, r, min, note: "TEXT pairs may not enter ACCEPTED_NON_TEXT" });
      // Frozen at the recorded ratio: a further REGRESSION is still a failure.
      else if (r < accepted.ratio[theme] - 0.01) failures.push({ theme, label, fgName, bgName, r, min: accepted.ratio[theme], regressed: true });
      else warnings.push({ theme, label, fgName, bgName, r, min, note: `${accepted.why} Rescue: \`${accepted.rescue}\`.` });
    } else if (r < min) {
      failures.push({ theme, label, fgName, bgName, r, min });
    }
  }
}

/* THE RESCUE IS ASSERTED, NOT ANNOTATED. Every ACCEPTED_NON_TEXT entry names a second state that
 * carries the affordance, and that state is re-measured here against `UI`. Softening the hover "to
 * match" the rest state is the exact failure mode the list guards, and a `rescue:` field nobody
 * checks would not guard it — it would just record an intention. */
for (const theme of themes) {
  for (const [key, entry] of ACCEPTED_NON_TEXT) {
    const bgName = key.split("|")[1];
    const bg = role(bgName, theme);
    const fg = role(entry.rescue, theme, bgName);
    if (!fg || !bg) {
      failures.push({ theme, label: `rescue for ${key}`, fgName: entry.rescue, bgName, r: 0, min: UI, note: "rescue role does not resolve" });
      continue;
    }
    const r = round2(ratio(over(fg, bg), bg));
    if (r < UI) failures.push({ theme, label: `RESCUE for ${key} was softened`, fgName: entry.rescue, bgName, r, min: UI });
  }
}

// theme parity: semantic roles present in light must have a dark pairing, unless
// intentionally constant across themes — the allowlist is hoisted to the top of the
// file so the existence assertion can cover it.
const parityMissing = [];
for (const name of LIGHT.keys()) {
  // `readTheme()` returns EVERY custom property, not just colours — the radius, shadow, motion and
  // type tokens live in the same `@theme` block and are theme-constant by construction. Only colour
  // roles owe a `.dark` pairing.
  if (!name.startsWith("--color-")) continue;
  if (isPrimitive(name)) continue;
  const short = name.replace("--color-", "");
  if (DARK.has(name) || CONSTANT_IN_DARK.has(short)) continue;
  parityMissing.push(short);
}

if (report) {
  for (const theme of themes) {
    console.log(`\n${theme.toUpperCase()}`);
    for (const row of rows.filter((r) => r.theme === theme)) {
      const val = row.r == null ? "UNRESOLVED" : row.r.toFixed(2);
      const mark = row.r == null ? "?" : row.waiver ? (row.r < row.waiver.floor ? "✖" : "~") : row.r < row.min ? "✖" : "✓";
      console.log(`  ${mark} ${val.padStart(10)}  (min ${row.min})  ${row.label}  [${row.fgName} on ${row.bgName}]`);
    }
  }
  console.log(
    `\nparity: ${parityMissing.length ? "MISSING → " + parityMissing.join(", ") : "all light roles have a dark pairing or are allow-listed constants"}`
  );
  process.exit(0);
}

// ─────────────────── error-on-wash source tripwire ───────────────────────────
// The computed pairs above prove each TOKEN pair is ≥AA; this proves COMPONENTS pick
// the right token for their background. `fg-error` (-600) clears AA on the neutral
// surface but only 4.44 on the error soft wash — so error text sitting on the wash must
// use the on-tint `utility-error-fg` (-700) instead. We scan component sources for a
// className that puts `text-error-primary` on a `*bg-error-soft` surface WITHOUT the
// `text-utility-red-700` override on the same line. Per-line (class maps here are
// one-line-per-variant); a legitimately multi-line cn() could slip past, but the check
// only ever under-reports — it never false-positives on correct code.
const COMPONENTS_DIR = join(ROOT, "src/components");
const FG_ERROR = /text-error-primary(?![\w-])/; // not text-fg-error-secondary
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return e.isFile() && e.name.endsWith(".tsx") && !e.name.endsWith(".test.tsx") ? [p] : [];
  });
const washViolations = [];
for (const file of walk(COMPONENTS_DIR)) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (line.includes("bg-error-primary") && FG_ERROR.test(line) && !line.includes("text-utility-red-700")) {
      washViolations.push({ file: file.replace(ROOT + "/", ""), line: i + 1 });
    }
  });
}

// The guide-rule tripwire itself. `RULE_ROLE` / `RULE_OVER` / `RULE_MIN` are declared beside PAIRS.
const ruleCollisions = [];
for (const theme of themes) {
  const rule = role(RULE_ROLE, theme);
  for (const fillName of RULE_OVER) {
    const fill = role(fillName, theme);
    if (!rule || !fill) continue;
    const r = ratio(rule, fill);
    if (r < RULE_MIN) ruleCollisions.push({ theme, fillName, r });
  }
}

let ok = true;
if (ruleCollisions.length) {
  ok = false;
  console.error(`✖ Tree's guide rule (--color-${RULE_ROLE}) is indistinguishable from a row fill it is drawn over:`);
  for (const c of ruleCollisions) console.error(`  [${c.theme}] vs --color-${c.fillName}: ${c.r.toFixed(3)} < ${RULE_MIN}`);
  console.error("");
}
if (washViolations.length) {
  ok = false;
  console.error("✖ error text on a soft wash must use `text-utility-red-700` (-700), not `text-error-primary` (-600 → 4.44 on the wash):");
  for (const v of washViolations) console.error(`  ${v.file}:${v.line}`);
  console.error("");
}
if (failures.length) {
  ok = false;
  console.error("✖ WCAG AA contrast failures:\n");
  for (const f of failures)
    console.error(
      `  [${f.theme}] ${f.label}: ${f.r.toFixed(2)} < ${f.min}${f.regressed ? " (REGRESSED below its frozen waiver floor)" : ""}  (${f.fgName} on ${f.bgName})`
    );
}
const unresolved = rows.filter((r) => r.r == null);
if (unresolved.length) {
  ok = false;
  console.error("\n✖ roles that failed to resolve (typo or missing token?):");
  for (const u of unresolved) console.error(`  [${u.theme}] ${u.fgName} on ${u.bgName} (${u.label})`);
}
if (parityMissing.length) {
  ok = false;
  console.error("\n✖ semantic roles defined in light but missing a .dark pairing:");
  for (const p of parityMissing) console.error(`  --color-${p}`);
  console.error("  Add a .dark override, or add it to CONSTANT_IN_DARK in scripts/check-contrast.mjs if it is intentionally theme-constant.");
}

if (warnings.length) {
  console.error(`${ok ? "" : "\n"}⚠ below WCAG AA but waived + frozen (regression-gated, not a failure):`);
  for (const w of warnings) console.error(`  [${w.theme}] ${w.label}: ${w.r.toFixed(2)} < ${w.min} — ${w.note}  (${w.fgName} on ${w.bgName})`);
}

if (ok) {
  const suffix = warnings.length ? `, ${warnings.length} frozen sub-AA warning${warnings.length === 1 ? "" : "s"}` : "";
  console.log(`\n✓ contrast + parity OK — ${PAIRS.length} pairs × ${themes.length} themes${suffix}`);
  process.exit(0);
}
process.exit(1);
