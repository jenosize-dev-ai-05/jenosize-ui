/**
 * The **in-flow card surface** — one recipe for every bordered/rounded panel that sits in the
 * document flow, so the library stops shipping three spellings of the same box.
 *
 * Before this table there were three, and they disagreed on the edge technique alone:
 * `table/shared.ts` used `ring-1 ring-secondary` + `shadow-xs`, `field/option-row.tsx` used
 * `border border-secondary` + no shadow, and the playground had ~88 distinct strings approximating
 * both. The axis below is derived from what already shipped rather than invented.
 *
 * **One entry point: `surfaceBox(variant, shadow)`.** Card, `<Table>`'s shell, the `bordered` option
 * row and KanbanBoard's column/card all call it, so the box is composed in ONE place and a caller
 * cannot pick a fill without its matching edge. The tables it reads (`SURFACE_FILL`, `SURFACE_EDGE`,
 * `SURFACE_SHADOW`) stay exported for the few sites that need one layer alone.
 *
 * **Ring, never border.** `lib/color.ts`'s `OUTLINE` table already commits to `ring-1 ring-inset`
 * for exactly this reason: a `border` adds to the box, so a bordered card renders 2px larger than a
 * ringed sibling in the same row — the defect that got `Badge`'s `modern` variant deleted. Measured
 * on the `bordered` option row: the old `border` recipe boxed 200×50, the inset-ring one 200×48.
 * An inset ring paints *inside* the border-box, so a surface never changes size when its edge
 * changes weight — and a heavier selected edge cannot bleed onto whatever sits next to it.
 *
 * **Not the overlay family.** Dialog / Drawer / Toast / the four listbox popups are a separate,
 * already-consistent recipe — `ring-1 ring-secondary_alt ring-inset` + `shadow-lg`/`xl`, where the
 * alpha `border-alt` hairline reads correctly over whatever the popup floats above. Floating
 * elevation is a different concern from an in-flow card; do not merge them into this table.
 *
 * This module lives in `src/lib/` (not `src/components/`) so it is invisible to the dependency-graph
 * gate — `field/` is FOUNDATION and may import only foundation, so it could not reach a
 * `components/card/` module at all. Same reason `cn`, `slot` and `seamless` live here.
 */

/** The inner gutter. `none` means the caller owns all spacing (full-bleed content, e.g. a table). */
export type SurfacePadding = "none" | "sm" | "md" | "lg";

export const SURFACE_PADDINGS: readonly SurfacePadding[] = ["none", "sm", "md", "lg"];

/** Corner. `xl` (12px) is what all three prior recipes already used — do not vary it by size. */
export const SURFACE_BASE = "rounded-xl";

/**
 * The one card edge, in one place — declared here rather than retyped into every recipe below, so a
 * change to the technique (ring, never border — see the module doc) cannot land in three of four
 * tables. Every in-flow surface wears exactly this.
 */
export const SURFACE_EDGE = "ring-1 ring-secondary ring-inset";

/**
 * Which edge + fill a surface wears — **fill only; the lift is a separate axis** (`SurfaceShadow`).
 *
 * - `outlined` — flat, same fill as the page. The default, and the base a `shadow` lifts.
 *   Was `option-row.tsx`'s `bordered` card, and it is what `<Table>`'s shell wears.
 * - `subtle` — recedes instead of lifting; for a well/inset region (a control panel, a nested
 *   detail block) where the surface is a background, not an object.
 *
 * _There used to be a third, fused member — `elevated` (`bg-primary_alt shadow-sm`) — and a
 * `SURFACE_VARIANT` map keyed by all three. It is deleted, in two steps. First Card split it, because
 * a fused axis can only ever offer ONE step of a seven-step shadow scale and it made that step the
 * default. Then KanbanBoard, its last consumer, gave up its `surface`/`cardSurface` props for a fixed
 * recipe ＋ `bordered`, which left `elevated` with no caller at all. The measurement that shaped it
 * survives in `SURFACE_FILL` below — it is the reason a lifted card steps its fill._
 */
export type CardSurfaceVariant = "outlined" | "subtle";

export const CARD_SURFACE_VARIANTS: readonly CardSurfaceVariant[] = ["outlined", "subtle"];

/**
 * How far the surface lifts. The values are `theme.css`'s `--shadow-*`, which ARE the design
 * system's published scale 1:1 — `xs`(`0 1px 2px 0 /.05`) · `sm` · `md` · `lg` · `xl` ·
 * `2xl`(`0 24px 48px -12px /.18`) — so this table imports no new value, it only opens the scale to a
 * caller. `none` is a real member, not an unspellable default: it names the flat state, which is
 * what a card nested in an already-lifted surface or repeated down a dense list wants.
 *
 * (The published scale has a seventh step, `3xl`. `--shadow-3xl` is deliberately not declared here —
 * it had zero call sites and was deleted; a `2xl` at 48px of blur is already the heaviest thing the
 * library draws in flow.)
 */
export type SurfaceShadow = "none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

export const SURFACE_SHADOWS: readonly SurfaceShadow[] = ["none", "xs", "sm", "md", "lg", "xl", "2xl"];

export const SURFACE_SHADOW: Record<SurfaceShadow, string> = {
  none: "",
  xs: "shadow-xs",
  sm: "shadow-sm",
  md: "shadow-md",
  lg: "shadow-lg",
  xl: "shadow-xl",
  "2xl": "shadow-2xl",
};

/**
 * Card's fill — **the variant × whether it is lifted**, in ONE table, because the two cannot be
 * decided separately.
 *
 * A `box-shadow` is black at 3–18% opacity, so on dark it composites to a step of 1–2/255 against a
 * host of the same colour: **every member of `SURFACE_SHADOW` is invisible in dark theme.** Measured:
 * `shadow-xs`, the faintest step, is `0 1px 2px 0 oklch(0 0 0 / 0.05)`, so against white the darkest
 * pixel it can paint is `#F2F2F2` — *lighter than the surface's own `#EAECF0` hairline*, 1px below it
 * under a 2px blur; and against dark it composites gray-950 `rgb(12,17,29)` to `rgb(11,16,28)`, a
 * 1/255 step, on a host of the identical colour. So a lifted card must ALSO step its
 * fill, and each theme gets the direction it can render: in light the fill is `#FFF` either way and
 * the shadow does the work; in dark the shadow does nothing and `bg-primary_alt`'s neutral-900 — one
 * stop up from the page — does it instead.
 *
 * **`subtle` has no lifted fill, on purpose.** It is a well ("reads as background, not as an
 * object"); giving it `bg-primary_alt` would render it as a lifted `outlined`, which is exactly the
 * one-box-drawn-twice defect above. It still takes the `box-shadow` (visible in light), but its fill
 * never moves — so no two (variant, lifted) pairs can ever paint the same box.
 *
 * The fill is PICKED from this table rather than layered by `cn()`: `bg-primary` and `bg-primary_alt`
 * would be two background classes racing in one tailwind-merge group, and exactly one must be emitted.
 */
export const SURFACE_FILL: Record<CardSurfaceVariant, { readonly flat: string; readonly lifted: string }> = {
  outlined: { flat: "bg-primary", lifted: "bg-primary_alt" },
  subtle: { flat: "bg-sunken", lifted: "bg-sunken" },
};

/**
 * **The in-flow surface box: fill ＋ edge ＋ lift, composed in one place.**
 *
 * Every consumer goes through this — `<Card>` (from its `variant`/`shadow` props), `<Table>`'s shell,
 * the `bordered` option row, and KanbanBoard's column and card (at fixed arguments). It replaces the
 * old `SURFACE_VARIANT` map, whose keys fused fill and lift into three presets; a function takes the
 * two axes separately without minting a member per combination.
 *
 * Both arguments are REQUIRED. A default here would let a call site inherit a look it never states,
 * and the four callers disagree on both axes — Kanban's card is `("outlined", "sm")` where its column
 * is `("outlined", "none")`.
 *
 * It does NOT add the corner (`SURFACE_BASE`) or the gutter (`SURFACE_PADDING`): a `<Table>` shell and
 * a Kanban column own their own geometry, and only Card wears the full set.
 */
export function surfaceBox(variant: CardSurfaceVariant, shadow: SurfaceShadow): string {
  const fill = SURFACE_FILL[variant][shadow === "none" ? "flat" : "lifted"];
  // Plain concatenation, not `cn()`: these three layers are disjoint by construction (one background,
  // one ring, one shadow), so there is nothing for tailwind-merge to resolve — and `lib/surface.ts`
  // stays dependency-free, which is what lets `field/` (FOUNDATION) import it. See the module doc.
  return shadow === "none" ? `${fill} ${SURFACE_EDGE}` : `${fill} ${SURFACE_EDGE} ${SURFACE_SHADOW[shadow]}`;
}

/**
 * The same 1px edge, redrawn **above** the content.
 *
 * An inset ring is a box-shadow on the surface's OWN background layer, so any CHILD that paints a
 * background out to the border box covers it. A padded card never notices; a full-bleed one
 * (`padding: "none"`) does — the table's `<thead>` fill and its row-hover fill both run edge to
 * edge, so they were erasing the card's left and right hairline for exactly the height of the
 * header and of whichever row the pointer was over. (The horizontal rules survived because the
 * header/rows stop short of the top and bottom edges — only the vertical sides were eaten, which
 * is why it reads as a notch rather than a missing border.)
 *
 * Overlay this on a full-bleed surface: it takes no space, no pointer events, inherits the radius,
 * and sits above the sticky header's `z-3`. Composes with the variant — the underlying ring stays
 * (harmless, identical) so the edge is still declared in ONE place, `SURFACE_EDGE`.
 *
 * `isolate` keeps that `z-4` INSIDE the card. Without it the pseudo-element competes in whatever
 * stacking context the page happens to provide, so a card could paint its own hairline over an
 * overlapping neighbour; with it, the surface's internal ladder (focus `z-1` · pinned cell `z-2` ·
 * sticky header `z-3` · this edge `z-4`) is self-contained. Portalled popups are unaffected — they
 * leave the subtree entirely.
 */
export const SURFACE_EDGE_OVERLAY =
  "relative isolate after:pointer-events-none after:absolute after:inset-0 after:z-4 after:rounded-[inherit] after:ring-1 after:ring-secondary after:ring-inset";

/** Measured from real usage: `p-3` is the option row's, `p-4` the default, `p-6` the page card's. */
export const SURFACE_PADDING: Record<SurfacePadding, string> = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-6",
};
