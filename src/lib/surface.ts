/**
 * The **in-flow card surface** — one recipe for every bordered/rounded panel that sits in the
 * document flow, so the library stops shipping three spellings of the same box.
 *
 * Before this table there were three, and they disagreed on the edge technique alone:
 * `table/shared.ts` used `ring-1 ring-secondary` + `shadow-xs`, `field/option-row.tsx` used
 * `border border-secondary` + no shadow, and the playground had ~88 distinct strings approximating
 * both. Each `SURFACE_VARIANT` member below reproduces one of those, so the axis is derived from
 * what already shipped rather than invented.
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

/** Which edge + fill the surface wears. */
export type SurfaceVariant = "elevated" | "outlined" | "subtle";

/** The inner gutter. `none` means the caller owns all spacing (full-bleed content, e.g. a table). */
export type SurfacePadding = "none" | "sm" | "md" | "lg";

export const SURFACE_VARIANTS: readonly SurfaceVariant[] = ["elevated", "outlined", "subtle"];
export const SURFACE_PADDINGS: readonly SurfacePadding[] = ["none", "sm", "md", "lg"];

/** Corner. `xl` (12px) is what all three prior recipes already used — do not vary it by size. */
export const SURFACE_BASE = "rounded-xl";

/**
 * - `elevated` — the default page card. Lifts off its host.
 * - `outlined` — flat, same fill as the page; for a card inside an already-elevated surface, or a
 *   dense repeated row where a shadow per item would be noise. Was `option-row.tsx`'s `bordered` card.
 * - `subtle` — recedes instead of lifting; for a well/inset region (a control panel, a nested
 *   detail block) where the card is a background, not an object.
 *
 * **Each member must differ from its neighbours by FILL, not only by shadow.** `elevated` used to be
 * `outlined` plus `shadow-xs`, and that is not a variant — it is one box drawn twice. Measured:
 * `shadow-xs` is `0 1px 2px 0 oklch(0 0 0 / 0.05)`, so against white the darkest pixel it can paint
 * is `#F2F2F2` — *lighter than the card's own `#EAECF0` hairline*, 1px below it under a 2px blur, so
 * the ring out-contrasts the shadow it sits on. Against dark it is worse: 5% black over gray-950
 * `rgb(12,17,29)` composites to `rgb(11,16,28)`, a 1/255 step, on a host of the identical color. The
 * unit test passed the whole time because it asserted `/shadow-xs/` was *in the class string*.
 *
 * So the axis is spelled in fills, and each theme gets the direction it can actually render:
 *
 * | | light | dark |
 * | --- | --- | --- |
 * | `elevated` | `#FFF` + `shadow-sm` (shadow carries it against white) | neutral-900 — one stop UP (a black shadow cannot render on dark) |
 * | `outlined` | `#FFF`, flat | gray-950, flush with the page |
 * | `subtle` | neutral-50 | pure black — one stop DOWN (neutral-950 IS the page, so the well has nowhere else to go) |
 *
 * `shadow-sm` rather than `xs`: 2× the opacity, 1.5× the blur, and its second layer sits at a
 * negative spread so it is not swallowed by the hairline the way `xs` was.
 */
export const SURFACE_VARIANT: Record<SurfaceVariant, string> = {
  elevated: "bg-primary_alt shadow-sm ring-1 ring-secondary ring-inset",
  outlined: "bg-primary ring-1 ring-secondary ring-inset",
  subtle: "bg-sunken ring-1 ring-secondary ring-inset",
};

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
 * (harmless, identical) so the edge is still declared in ONE place, `SURFACE_VARIANT`.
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
