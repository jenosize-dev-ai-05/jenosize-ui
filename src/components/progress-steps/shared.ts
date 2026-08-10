/* Shared ProgressSteps geometry + tokens, used by `ProgressSteps` and `StepPanel`.
 *
 * Intentionally NOT re-exported by the package barrel — the style maps stay internal; only the
 * public *types* are re-exported (from `ProgressSteps.tsx`) so consumers can name `StepSize` etc.
 * Same arrangement as `avatar/shared.ts`.
 *
 * Every value here traces to `.claude/plans/progress-steps/02-measure.md`, which measured the
 * rendered reference (transitions killed, `lab()` converted properly, each hex resolved to a ramp
 * STOP and then to OUR semantic role) rather than eyeballing it. The reference ships ONE size —
 * that size is our `md`; `sm` and `lg` are house-derived from it. */

import { cn } from "../../lib/cn";
import { BOXED_BOX, BOX_RING, SOLID, SOLID_BOX, SOLID_GLOSS } from "../../lib/color";
import { RULE_TONE, type RuleTexture } from "../../lib/rule";

import type { StepStatus } from "./steps";

/**
 * What stands in for each step.
 *
 * The first four are the round/rounded marker family. **`bar` is the odd member and owns its whole
 * layout**: it draws no marker at all — a 4px rule across the top of the cell (down its left, when
 * vertical) with the label beneath it — so the text goes LEFT rather than centred, the cells take a
 * real gap ({@link LIST_BAR}) because the bars themselves tile the rail, and `connector` is ignored,
 * there being nothing between two adjacent bars to draw. Per AGENTS §4 the member owns every
 * behaviour derived from it, and those behaviours live in {@link BAR} / {@link BAR_STATUS} /
 * {@link BAR_BODY} rather than being re-derived from the string anywhere else.
 */
export type StepMarker = "dot" | "number" | "icon" | "featured" | "bar";
/**
 * How the run between two steps is drawn — the library-wide texture vocabulary (`src/lib/rule.ts`,
 * the same one `<Separator>` and a panel's `dividers` take) plus the named off state.
 *
 * The connector is the one host where all three read cleanly at full strength: it is a 2px bar, not
 * a hairline, so a true 3-on/3-off dash renders crisply — and `dot` takes a third px on top of that
 * ({@link CONNECTOR_WEIGHT}) so its dot has somewhere to go when the paint rect snaps.
 */
export type StepConnector = RuleTexture | "none";
export type StepOrientation = "horizontal" | "vertical";
export type StepSize = "sm" | "md" | "lg";

/**
 * Per-size geometry. `md` is the measured reference (24px marker · 8px dot · 12px status glyph ·
 * 12px number · 40px featured box · 20px featured glyph · 14px label · 12px marker→text gap);
 * `sm` and `lg` step it one notch each way, keeping the dot ≈ box ÷ 3, glyph ≈ box ÷ 2 and
 * featured ≈ box × 1.67 ratios the measurement established.
 *
 * **`number` is its own key, not `text`.** The digit sits INSIDE the marker and the label sits
 * beside it, so the two scale against different boxes: the reference puts a `text-xs` digit in a
 * 24px circle under a `text-sm` label. Borrowing `text` for both is what rendered a 14px digit in a
 * 24px circle — a glyph so close to the ring that the marker read as a filled chip.
 */
export const STEP_SIZE: Record<
  StepSize,
  { marker: string; featured: string; glyph: string; featuredGlyph: string; dot: string; text: string; number: string; gap: string }
> = {
  sm: { marker: "size-5", featured: "size-8", glyph: "size-2.5", featuredGlyph: "size-4", dot: "size-1.5", text: "text-xs", number: "text-xs", gap: "gap-2" },
  md: { marker: "size-6", featured: "size-10", glyph: "size-3", featuredGlyph: "size-5", dot: "size-2", text: "text-sm", number: "text-xs", gap: "gap-3" },
  lg: { marker: "size-8", featured: "size-12", glyph: "size-4", featuredGlyph: "size-6", dot: "size-2.5", text: "text-md", number: "text-sm", gap: "gap-3.5" },
};

/**
 * The step's own `<li>` gap between marker column and text, and the outer rail gap.
 *
 * Horizontal steps share the axis evenly (`flex-1`), so the rail's gap is 0 — the CONNECTOR fills
 * the space between markers and a flex gap on top of it would show as a break in the line.
 */
export const LIST: Record<StepOrientation, string> = {
  horizontal: "flex w-full flex-row items-start",
  vertical: "flex flex-col",
};

/**
 * The rail with the text column suppressed (`labels={false}`).
 *
 * There is nothing left to share the axis between, so the cells stop being equal-width columns and
 * HUG their markers; the run then centres itself in whatever width the caller gave the rail. The
 * connector becomes a fixed in-flow segment ({@link CONNECTOR_MINIMAL}) for the same reason — an
 * absolute line positioned from `50%` of a cell needs the cell to be a column, and here it is not.
 */
export const LIST_MINIMAL: Record<StepOrientation, string> = {
  horizontal: "flex w-full flex-row items-center justify-center",
  vertical: "flex flex-col items-start",
};

/** …and with no line between them the markers need a gap of their own. Connected, they must NOT
 *  have one: the segment already carries the whole distance, and a flex gap on top of it would
 *  read as a break in the run. */
export const LIST_MINIMAL_GAP = "gap-3";

/** `marker="bar"` tiles the rail — the cells ARE the indicator — so they need a real gap between
 *  them, where every other layout leaves the space to the connector. */
export const LIST_BAR = "gap-4";

/**
 * The `<li>`. `flex-1 basis-0` gives every step the SAME width, so connectors are equal length and
 * a long label cannot widen its own column at its neighbour's expense.
 *
 * There is ONE box per orientation. Horizontal is always marker-above-label and vertical is always
 * label-beside-marker; the `align` prop that used to fork this table is gone, because its `leading`
 * member named a horizontal layout the reference never ships and the only one whose connector could
 * not be absolute — with the label BESIDE the marker there is no band left at marker height for a
 * line to cross, so it ran straight through the label and read as a strikethrough.
 */
export const ITEM: Record<StepOrientation, string> = {
  horizontal: "relative flex min-w-0 flex-1 basis-0 flex-col",
  // `pb` is the connector's runway: the bar lives INSIDE the row (a full-bleed row cannot keep a
  // guide drawn between rows), so the row must be tall enough to hold it.
  vertical: "relative flex flex-row pb-6 last:pb-0",
};

/** …and with the text gone the horizontal cell hugs its marker instead of claiming a column. The
 *  vertical row already does the right thing — it is a row that now holds only a marker. */
export const ITEM_MINIMAL: Record<StepOrientation, string> = {
  horizontal: "relative flex shrink-0 flex-row items-center",
  vertical: "relative flex shrink-0 flex-row pb-6 last:pb-0",
};

/* ── the marker ─────────────────────────────────────────────────────────────
 *
 * `ring-inset`, never `border`: a border grows the border-box by 1px per side, so an incomplete
 * marker would render 3px wider than its complete sibling in the same rail — the same defect that
 * deleted Badge's `modern` variant. The measured reference uses an inset SHADOW for exactly this
 * reason; `ring-inset` is our spelling of it.
 *
 * `[1.5px]` is the measured width and there is no ring scale step at 1.5 — this is geometry, not a
 * colour, so it is not a raw-ramp violation. */

export const MARKER_BASE = "relative flex shrink-0 items-center justify-center rounded-full transition-colors";

/**
 * Per STATUS — the fill, the ring, the glyph tint and the label tint of ONE marker.
 *
 * Read alongside `steps.current === item.value`, NOT instead of it: a step can be complete AND
 * current (you finished it, then came Back), and `resolveStepStatus` answers `"complete"` there
 * because that is the fact about the work. The halo below is driven by the separate question.
 */
export const MARKER_STATUS: Record<StepStatus, { box: string; glyph: string; label: string; description: string }> = {
  // Measured: white surface, `inset 0 0 0 1.5px` neutral-300, inner dot neutral-400.
  incomplete: {
    box: "bg-primary ring-[1.5px] ring-inset ring-primary",
    glyph: "text-fg-quaternary",
    label: "text-secondary",
    description: "text-tertiary",
  },
  // The fill is the brand solid; the dot/glyph go white. The HALO is added separately (MARKER_HALO)
  // so it can also ride a marker whose status resolved to `complete`.
  current: {
    box: "bg-brand-solid ring-0",
    glyph: "text-fg-white",
    label: "text-brand-secondary",
    // brand-600 in light; our token deliberately relaxes to neutral-400 in dark (see 02-measure
    // delta 5 — the token as designed, not a component-local exception).
    description: "text-brand-tertiary",
  },
  complete: {
    box: "bg-brand-solid ring-0",
    glyph: "text-fg-white",
    label: "text-secondary",
    description: "text-tertiary",
  },
  // Not in the reference — the house error tone from `lib/color.ts`'s SOLID axis, so a failed step
  // reads the same as every other error surface in the library.
  error: {
    box: "bg-error-solid ring-0",
    glyph: "text-fg-white",
    label: "text-error-primary",
    description: "text-error-primary",
  },
  // Muted all the way down: a skipped step is present but inert, so it must not compete with the
  // incomplete steps the user still has to do.
  skipped: {
    box: "bg-secondary ring-[1.5px] ring-inset ring-secondary",
    glyph: "text-fg-disabled",
    label: "text-quaternary",
    description: "text-quaternary",
  },
};

/**
 * The current-step halo: a gap ring in the PAGE SURFACE colour, then the brand ring outside it.
 * Measured as `0 0 0 2px #fff, 0 0 0 4px #9e77ed` — 2px of surface, then 2px of brand-500.
 *
 * A literal white would be invisible in dark, so both layers are token VARS, not colours — the
 * `bg-primary` role for the gap and `fg-brand-secondary` for the ring (02-measure delta 4).
 *
 * **Two explicit shadows, NOT `ring-2 ring-offset-2`** — which is what shipped first, and it was
 * silently flipped INSIDE the marker by its own status box. `ring-inset` sets a variable the ring
 * utilities all share and no later `ring-*` can unset it, so on any status whose box is inset
 * (`skipped`, and every `FEATURED_STATUS` row) the composed shadow measured as
 * `white 0 0 0 2px inset, brand 0 0 0 4px inset`: no halo at all, a 4px bite out of the marker's
 * interior, and the `ring-brand` hairline that row asked for overwritten. `shadow-*` is a different
 * variable, so it cannot be inverted by a sibling class.
 *
 * **The halo paints 4px OUTSIDE the marker box**, which is why the connector has to clear it — see
 * {@link CONNECTOR_CLEAR}.
 */
export const MARKER_HALO = "shadow-[0_0_0_2px_var(--color-bg-primary),0_0_0_4px_var(--color-fg-brand-secondary)]";

/**
 * `marker="featured"`: the measured 40px rounded SQUARE. **Shape only** — every colour it wears now
 * comes from {@link MARKER_STATUS}, the same table the round markers read.
 *
 * It used to carry its own status table (`FEATURED_STATUS`) on a different grammar: one fixed white
 * `shadow-skeuomorphic` secondary-control surface, with the RING carrying status and no halo. Both
 * arguments for that split failed when they were checked rather than repeated:
 *
 *   *"a brand fill would force the glyph white, which costs a 20px icon its own colour"* — a house
 *   icon is `IconProps` (`className` ＋ `strokeWidth`, and §4 forbids a `color`), so it strokes
 *   `currentColor` and has no colour of its own to lose.
 *
 *   *"then `complete` and `current` would differ only by check-vs-icon"* — already true of the round
 *   markers, where both are `bg-brand-solid` and the HALO is what separates them. It cannot disqualify
 *   featured while being accepted there.
 *
 * What the split actually cost, measured on the page: `complete` rendered identically to `incomplete`
 * apart from a glyph tint (both `bg-primary` ＋ `ring-primary`), so a finished step read as unfinished;
 * and `current` got a 1px rim where every other marker gets the 4px halo. Two grammars for one status
 * axis, with the weaker one on the biggest marker. The variant survives as what it always really was —
 * a bigger, squarer marker.
 *
 * Losing the skeuomorphic shadow also dissolves the mechanical objection that used to live here: the
 * halo could not ride this box because `MARKER_HALO` and `shadow-skeuomorphic` are both `shadow-*`, so
 * tailwind-merge kept exactly one. With no shadow of its own, the halo simply applies — and the OTHER
 * historical failure (`ring-inset` flipping the halo inward) cannot return either, because
 * `MARKER_STATUS.current` is `ring-0` and the halo is a `shadow-*`, not a ring.
 *
 * The connector needs no change for this: it runs centre-to-centre under a `z-0` line while the step
 * body is `relative z-1`, so the halo — an outer box-shadow in the body's stacking level — covers the
 * line's ends exactly as it already does for a round marker.
 */
export const FEATURED_BASE = "relative flex shrink-0 items-center justify-center rounded-lg transition-colors";

/**
 * `featured`'s BOX, per status — the house **button** box, with each status mapped onto the Button
 * variant it corresponds to. The glyph tint is NOT here: it stays {@link MARKER_STATUS}'s, so there is
 * exactly one glyph table for every marker shape.
 *
 *   incomplete → Button `secondary` / neutral   (`BOXED_BOX` ＋ `BOX_RING.neutral`)
 *   current    → Button `primary`   / brand     (＋ the halo, composed — see below)
 *   complete   → Button `primary`   / brand
 *   error      → Button `primary`   / error
 *   skipped    → boxed, but with NO shadow: an inert step must not look like a control at all.
 *
 * Every layer comes from `src/lib/color.ts`, the same tables `Button` composes — never a copy of its
 * string. That is the whole point of the extraction: the previous featured marker DID copy Button's
 * secondary box, and having its own copy is what let it drift onto a different STATE grammar (one
 * fixed surface, the ring carrying status, no halo) until `complete` rendered identically to
 * `incomplete`.
 *
 * So `featured` keeps the button-like shape it is named for AND takes the status vocabulary every
 * other marker uses. Those were never in conflict; only the copy made them look like they were.
 */
export const FEATURED_BOX: Record<StepStatus, string> = {
  incomplete: cn(BOXED_BOX, BOX_RING.neutral),
  current: cn(SOLID.brand, SOLID_BOX, SOLID_GLOSS),
  complete: cn(SOLID.brand, SOLID_BOX, SOLID_GLOSS),
  error: cn(SOLID.error, SOLID_BOX, SOLID_GLOSS),
  // No `shadow-*` at all — the rail is read-only, and a skipped step is the one status that should not
  // read as a control even in the variant whose whole point is looking like one.
  skipped: "bg-secondary ring-1 ring-inset ring-secondary",
};

/**
 * The featured marker's current-step halo, **composed with the skeuomorphic box in ONE value** because
 * it has to be: `src/lib/cn.ts` registers `skeuomorphic` in the box-shadow merge group, so two
 * `shadow-*` classes never both survive, and `--shadow-skeuomorphic` is an `@theme` shadow that
 * Tailwind v4 inlines into the utility rather than publishing as a custom property (measured:
 * `shadow-[var(--shadow-skeuomorphic),…]` composes to `none`). Hence {@link SKEUOMORPHIC_LAYERS}.
 *
 * Applied AFTER {@link FEATURED_BOX} and keyed off `isCurrent`, not off the status — a step can be
 * complete AND current. tailwind-merge keeps this one because it is later, and that is safe precisely
 * because it carries the skeuomorphic layers itself.
 *
 * The round markers need none of this: `MARKER_STATUS.current` is `ring-0` with no shadow, so plain
 * {@link MARKER_HALO} composes with nothing.
 */
/* A COMPLETE literal, and it has to be: this shipped for one render as
 * `` `shadow-[${SKEUOMORPHIC_LAYERS},…]` `` — Tailwind's JIT scans source TEXT, so an interpolated
 * class generates no CSS at all. The class name landed in the DOM and the computed `box-shadow` was one
 * layer (the transparent ring) instead of five: no skeuomorphic box, no halo, and nothing failing. Same
 * trap `src/lib/rule.ts` and `panel.tsx:72` already record. `color.test.ts` pins the three skeuomorphic
 * layers below against `theme.css`, which is what makes the duplication safe rather than a copy. */
export const FEATURED_HALO =
  "shadow-[0_1px_2px_0_oklch(0_0_0/0.05),inset_0_0_0_1px_oklch(0_0_0/0.18),inset_0_-2px_0_0_oklch(0_0_0/0.05),0_0_0_2px_var(--color-bg-primary),0_0_0_4px_var(--color-fg-brand-secondary)]";

/* ── `marker="bar"` ─────────────────────────────────────────────────────────
 *
 * No marker at all: a 4px rule across the top of the cell (down its left, vertically) with the
 * label beneath. It is the one marker that is also its own connector — the bars tile the rail with
 * a gap between them ({@link LIST_BAR}), so `connector` has nothing left to draw.
 *
 * **Square, not rounded** — measured off the reference, which paints a plain `h-1` with no radius.
 * Every other rule in the component (`CONNECTOR_BASE`) is `rounded-sm`, so this is a deliberate
 * difference rather than an oversight: a 4px bar is thick enough for a 2px radius to read as a
 * lozenge, and the reference's flat ends are what make four of them read as one segmented track. */

export const BAR: Record<StepOrientation, string> = {
  horizontal: "pointer-events-none absolute inset-x-0 top-0 h-1",
  vertical: "pointer-events-none absolute inset-y-0 left-0 w-1",
};

/** `bar`'s own `<li>`. It is the marker family's box minus the connector runway: a vertical row
 *  keeps NO `pb`, because the space between two bars is the rail's gap ({@link LIST_BAR}) in both
 *  orientations — there is no line between them that a row's padding has to hold. */
export const ITEM_BAR: Record<StepOrientation, string> = {
  horizontal: "relative flex min-w-0 flex-1 basis-0 flex-col",
  vertical: "relative flex flex-row",
};

/** …and with `labels={false}` on top, the cell has no content at all to give it a size, so an
 *  absolute bar would paint into a zero box. Horizontal is constant on purpose — a bare segmented
 *  bar IS 4px tall at every size — while a vertical segment takes the marker's box, so a bar rail
 *  and a marker rail read at the same scale. */
export const BAR_ALONE: Record<StepOrientation, Record<StepSize, string>> = {
  horizontal: { sm: "min-h-1", md: "min-h-1", lg: "min-h-1" },
  vertical: { sm: "min-h-5", md: "min-h-6", lg: "min-h-8" },
};

/** The bar's own colour per status. Done and current are both the brand fill (the reference paints
 *  them identically — the label is what says which is which); everything ahead is the flat
 *  `bg-quaternary` track. `error`/`skipped` are house additions in the same solid vocabulary the
 *  round marker uses. */
export const BAR_STATUS: Record<StepStatus, string> = {
  incomplete: "bg-quaternary",
  current: "bg-brand-solid",
  complete: "bg-brand-solid",
  error: "bg-error-solid",
  skipped: "bg-tertiary",
};

/** The text under (or beside) a bar. The padding is measured from the CELL edge, so it is the 4px
 *  bar plus an 8px gap; the text goes LEFT in both orientations, which is the one thing `bar` keeps
 *  from the deleted `align="leading"` — and it keeps it because the reference does. */
export const BAR_BODY: Record<StepOrientation, string> = {
  horizontal: "flex-col items-start pt-3 text-left",
  vertical: "flex-col items-start pl-3 text-left",
};

/* ── the connector ──────────────────────────────────────────────────────────
 *
 * It lives INSIDE the `<li>`, absolutely positioned against it — never as a flex sibling in the
 * `<ol>`. A full-bleed row cannot keep a guide drawn between rows: the moment a row has its own
 * padding or hover surface, a between-rows element is in the wrong box.
 *
 * **The run is CENTRE-TO-CENTRE and the markers paint over it — there is no end gap in either
 * orientation.** It shipped with a symmetric 4px gap, plus a second table clearing the current
 * step's halo, on the reading that an overlapping bar only works while the marker is opaque and
 * paints above it. Both halves of that are simply true: the marker IS opaque (`bg-primary` /
 * `bg-brand-solid` / `bg-secondary` — there is no translucent status), and the step body carries
 * `relative z-1` against this element's `z-0`, so the whole subtree — including `MARKER_HALO`, which
 * is an outer box-shadow and therefore paints in the body's stacking level — covers the line's ends.
 * What the gap actually bought was two ragged joints per current step and a clearance table to
 * hide them.
 *
 * The colour follows the status of the step it leads AWAY from, not the one it points at. Backwards
 * and the whole rail is off by one. */

export const CONNECTOR_BASE = "pointer-events-none absolute z-0 rounded-sm";

/**
 * The connector's POSITION — absolutely placed against the `<li>`, keyed by orientation and size.
 *
 * Every labelled layout reaches this table: horizontal draws from the cell's midpoint (the marker is
 * centred over its column), vertical runs down the marker column. The one layout that does NOT is
 * `labels={false}` ({@link CONNECTOR_MINIMAL}) — its cells hug their markers instead of being
 * columns, and an offset measured from `50%` of a hugging cell means nothing.
 *
 * Every offset is spelled as a LITERAL arbitrary value rather than computed, because Tailwind's JIT
 * scans source text: a generated `left-[calc(50%+${n}px)]` produces no class at all.
 *
 * Given a marker of size `M` (radius `R`), running centre to centre:
 *   horizontal → `left: 50%` · `right: -50%` (the next cell's midpoint) · `top: R − 1` (a 2px bar)
 *   vertical   → `top: R` · `bottom: −R` (the next row's marker centre) · `left: R − 1`
 *
 * The horizontal pair is the SAME at every size now that the ends are not inset by the radius; the
 * table stays keyed by size because `top` still is, and one row per size beats a second table.
 *
 * The bar's THICKNESS is not here — it is per texture ({@link CONNECTOR_WEIGHT}), because a `dot`
 * connector needs a 3px box and `line`/`dashed` keep the measured 2px.
 */
export const CONNECTOR: Record<StepOrientation, Record<StepSize, string>> = {
  // marker 20 / 24 / 32 → radius 10 / 12 / 16.
  horizontal: {
    sm: "top-[9px] left-[50%] right-[-50%]",
    md: "top-[11px] left-[50%] right-[-50%]",
    lg: "top-[15px] left-[50%] right-[-50%]",
  },
  // Runs down the marker column, from this marker's centre to the next row's marker centre.
  vertical: {
    sm: "left-[9px] top-[10px] bottom-[-10px]",
    md: "left-[11px] top-[12px] bottom-[-12px]",
    lg: "left-[15px] top-[16px] bottom-[-16px]",
  },
};

/** …and the same for a `featured` marker — a rounded SQUARE, so 32 / 40 / 48 → half-width 16/20/24. */
export const CONNECTOR_FEATURED: Record<StepOrientation, Record<StepSize, string>> = {
  horizontal: {
    sm: "top-[15px] left-[50%] right-[-50%]",
    md: "top-[19px] left-[50%] right-[-50%]",
    lg: "top-[23px] left-[50%] right-[-50%]",
  },
  vertical: {
    sm: "left-[15px] top-[16px] bottom-[-16px]",
    md: "left-[19px] top-[20px] bottom-[-20px]",
    lg: "left-[23px] top-[24px] bottom-[-24px]",
  },
};

/**
 * How THICK the connector is — the one part of its geometry that is the TEXTURE's, not the size's.
 *
 * `line` and `dashed` keep the measured 2px bar. `dot` takes 3px, because a 2px dot on a 2px tile in
 * a 2px box fits EXACTLY, and an exact fit has nothing to give when the browser snaps the paint rect
 * to device pixels — measured at DPR 1 / 1.25 / 1.5, it shaved an edge off every dot. The spare px is
 * `src/lib/rule.ts`'s rule, and {@link RULE_WEIGHT} is where the measurements are written down; this
 * table exists rather than reading that one because a connector's `line` is a 2px bar where the
 * library's hairline is 1px.
 *
 * **The offsets above do not move for it.** They put the bar's TOP (or LEFT) edge one px inside the
 * marker's centre line, so the third px lands on the far side and the bar's centre shifts half a
 * pixel — invisible, where a `top-[8.5px]` that centred it exactly would reintroduce the very
 * snapping this is fixing.
 */
export const CONNECTOR_WEIGHT: Record<RuleTexture, Record<StepOrientation, string>> = {
  line: { horizontal: "h-0.5", vertical: "w-0.5" },
  dot: { horizontal: "h-[3px]", vertical: "w-[3px]" },
  dashed: { horizontal: "h-0.5", vertical: "w-0.5" },
};

/**
 * The IN-FLOW connector — `labels={false}` horizontal only (see {@link LIST_MINIMAL}).
 *
 * A fixed segment rather than `flex-1`, because the rail it lives in is `justify-center` around
 * hugging cells: there is no leftover space for a flexible line to claim, so `flex-1` would collapse
 * it to its floor. The width is the reference's 80px at `md`, stepped with the marker.
 *
 * It needs **no vertical offset at all** — the cell is `items-center`, so a 2px line centres itself
 * against the marker for free. Its thickness comes from {@link CONNECTOR_WEIGHT} like every other
 * variant's, so `dot` gets its spare px here too.
 *
 * **No end margins either** — it butts against both markers, the same zero gap the absolute variants
 * take. This one genuinely cannot run UNDER them (it is a flex sibling, not an absolute box), so the
 * halo does overlap its first 4px; that is what the reference renders too, and a brand ring over a
 * brand line is invisible while a brand ring over a grey one is the joint doing its job.
 */
export const CONNECTOR_MINIMAL: Record<StepSize, string> = {
  sm: "relative w-16",
  md: "relative w-20",
  lg: "relative w-24",
};

/**
 * Measured: brand-500 once the step behind it is done, neutral-200 otherwise.
 *
 * These publish `--rule`, the colour half of the shared paint (`src/lib/rule.ts`) — they are NOT a
 * `RuleTone`. A tone is structural; this is a STATUS, and a table of two neutral weights is the
 * wrong place for a brand colour. Same split `drop-line.ts` draws for its own brand cursor.
 */
export const CONNECTOR_TONE = {
  done: "[--rule:var(--color-fg-brand-secondary)]",
  todo: RULE_TONE.default,
} as const;

/* ── states ─────────────────────────────────────────────────────────────────
 *
 * The rail is READ-ONLY: no step is a button, so there is no hover wash, no cursor change and no
 * focus outline anywhere in it. The step changes from code (`next`/`back`/`goTo`) — see `useSteps`.
 *
 * That is also why a disabled step gets NO `cursor-not-allowed`: a "you can't click this" cursor
 * on one row implies the others can be clicked, which is the exact affordance this rail is
 * deliberately not offering. `disabled` still means something — `next()`/`back()` skip the step and
 * `goTo()` refuses it as a target — it just says so by fading, not by a pointer. */

/** A disabled step fades its GLYPH and LABEL, never the marker box that carries the ring — a
 *  child's `opacity` eats an inset outline, so fading the box would erase the hairline it draws. */
export const STEP_DISABLED = "[&_[data-step-glyph]]:opacity-50 [&_[data-step-text]]:opacity-50";

/* ── ids ────────────────────────────────────────────────────────────────────
 *
 * ONE derivation, called from both files. `<StepPanel>` names its region from the rail's label
 * element, and two derivations of one id is how Tree shipped a chevron that disagreed with the
 * group it controlled. */

export const stepLabelId = (baseId: string, value: string) => `${baseId}-label-${value}`;
