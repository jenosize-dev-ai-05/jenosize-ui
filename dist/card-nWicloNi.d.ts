import * as React from 'react';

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

type CardVariant = SurfaceVariant;
type CardPadding = SurfacePadding;
/** `title` is a `ReactNode` here, which collides with the DOM's `title?: string` tooltip attribute. */
interface CardProps extends Omit<React.ComponentPropsWithoutRef<"div">, "title"> {
    /**
     * Edge + fill. Every member differs from its neighbours by FILL — `elevated` is a raised surface
     * (＋ `shadow-sm` in light, where a shadow can be seen) · `outlined` sits flush with the page,
     * for a card nested in an already-elevated surface or repeated in a dense list · `subtle` is a
     * sunken well that reads as background rather than as an object. @default "elevated"
     */
    variant?: CardVariant;
    /**
     * Inner gutter. `none` hands ALL spacing to the caller — use it for full-bleed content that must
     * reach the radius (a table, a media header). @default "md"
     */
    padding?: CardPadding;
    /**
     * Draw a full-bleed hairline between the header and the body, and the body and the footer.
     * @default false
     */
    dividers?: boolean;
    /**
     * The card's headline. A `ReactNode`, so pass a heading element (`<h3>`) when the card should sit
     * in the document outline — the wrapper is a `<div>` precisely so that stays valid HTML.
     */
    title?: React.ReactNode;
    /** One supporting line under the title. */
    description?: React.ReactNode;
    /** Leading header node — an `<Avatar>`, an icon. The node keeps its own a11y semantics. */
    leading?: React.ReactNode;
    /** Trailing header node — a `<Badge>`, a `<DropdownMenu>` trigger, an action `<Button>`. */
    trailing?: React.ReactNode;
    /** Footer row, below the body. */
    footer?: React.ReactNode;
    /** **Layout/spacing only** (width, margin, grid/flex), merged via `cn()`. Never restyles the surface. */
    className?: string;
    /** The body. */
    children?: React.ReactNode;
}
declare function Card({ variant, padding, dividers, title, description, leading, trailing, footer, className, children, ...rest }: CardProps): React.JSX.Element;
declare namespace Card {
    var displayName: string;
}

export { Card as C, SURFACE_PADDINGS as S, type CardPadding as a, type CardProps as b, type CardVariant as c, SURFACE_VARIANTS as d, type SurfacePadding as e, type SurfaceVariant as f };
