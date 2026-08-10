import * as React from 'react';
import { P as PanelDividers } from './panel-El4oI68p.js';
import { c as SurfaceVariant, b as SurfacePadding } from './surface-DFyDnrTJ.js';
import './rule-BqzaIwJy.js';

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
declare function Card({ variant, padding, dividers, title, description, leading, trailing, footer, className, children, ...rest }: CardProps): React.JSX.Element;
declare namespace Card {
    var displayName: string;
}

export { Card, type CardPadding, type CardProps, type CardVariant };
