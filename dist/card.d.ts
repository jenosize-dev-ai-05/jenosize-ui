import * as React from 'react';
import { a as CardSurfaceVariant, d as SurfaceShadow, c as SurfacePadding, P as PanelDividers } from './panel-CUGm_Mxy.js';
import './rule-BqzaIwJy.js';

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

export { Card, type CardPadding, type CardProps, type CardShadow, type CardVariant };
