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
type SurfaceVariant = "elevated" | "outlined" | "subtle";
/** The inner gutter. `none` means the caller owns all spacing (full-bleed content, e.g. a table). */
type SurfacePadding = "none" | "sm" | "md" | "lg";
declare const SURFACE_VARIANTS: readonly SurfaceVariant[];
declare const SURFACE_PADDINGS: readonly SurfacePadding[];

export { SURFACE_PADDINGS as S, SURFACE_VARIANTS as a, type SurfacePadding as b, type SurfaceVariant as c };
