import * as React from 'react';
import { P as PanelDividers } from './panel-El4oI68p.js';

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
type SurfacePadding = "none" | "sm" | "md" | "lg";
declare const SURFACE_PADDINGS: readonly SurfacePadding[];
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
type CardSurfaceVariant = "outlined" | "subtle";
declare const CARD_SURFACE_VARIANTS: readonly CardSurfaceVariant[];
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
type SurfaceShadow = "none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
declare const SURFACE_SHADOWS: readonly SurfaceShadow[];

type CardVariant = CardSurfaceVariant;
type CardPadding = SurfacePadding;
type CardShadow = SurfaceShadow;
/** `title` is a `ReactNode` here, which collides with the DOM's `title?: string` tooltip attribute. */
interface CardProps extends Omit<React.ComponentPropsWithoutRef<"div">, "title"> {
    /**
     * Edge + fill — **not** the lift, which is `shadow`. `outlined` sits flush with the page ·
     * `subtle` is a sunken well that reads as background rather than as an object. The two differ by
     * FILL, in both themes and at every `shadow` step, so no two combinations paint the same box.
     * @default "outlined"
     */
    variant?: CardVariant;
    /**
     * How far the card lifts, over the design system's published scale — `none` (flat) · `xs` · `sm` ·
     * `md` · `lg` · `xl` · `2xl`. Any step other than `none` draws `theme.css`'s `--shadow-*` **and**
     * raises `outlined`'s fill one stop to `bg-primary_alt`, because a black shadow at 3–18% opacity
     * composites to a 1/255 step on dark: in light the shadow carries the lift, in dark the fill does.
     * `subtle` is a well, so it takes the shadow but never the lifted fill. @default "none"
     */
    shadow?: CardShadow;
    /**
     * Inner gutter. `none` hands ALL spacing to the caller — use it for full-bleed content that must
     * reach the radius (a table, a media header). @default "md"
     */
    padding?: CardPadding;
    /**
     * Full-bleed rule between the header and body, and the body and footer — in the library-wide
     * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
     * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
     * @default "none"
     */
    dividers?: PanelDividers;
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
declare function Card({ variant, shadow, padding, dividers, title, description, leading, trailing, footer, className, children, ...rest }: CardProps): React.JSX.Element;
declare namespace Card {
    var displayName: string;
}

export { CARD_SURFACE_VARIANTS as C, SURFACE_PADDINGS as S, Card as a, type CardPadding as b, type CardProps as c, type CardShadow as d, type CardSurfaceVariant as e, type CardVariant as f, SURFACE_SHADOWS as g, type SurfacePadding as h, type SurfaceShadow as i };
