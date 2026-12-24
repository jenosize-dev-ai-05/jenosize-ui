import * as React from 'react';
import { S as SemanticColor } from './color-CtSxc1Rh.js';
import { IllustrationType } from './illustration.js';

/**
 * A full-panel state block: the final, intended UI for a region that has no content.
 *
 * It covers four situations that look identical and read differently — nothing matched a search,
 * there is no data yet, a request failed, you are offline — so the component is one shape with a
 * `color` and a caller-supplied `icon`/copy rather than four components.
 *
 * **Naming.** `Callout` here is the FULL-PANEL block. An inline banner/alert (a form-level notice,
 * a docs admonition) is a different component, and it now exists: **`<InlineBanner>`**. Do not
 * overload this one. The split is the reason both ship — this one stands IN for content that is
 * absent, which is why everything in it centres and why it offers a `size` up to page scale; that
 * one sits BESIDE content that is present, so it is one left-aligned tinted strip.
 *
 * Drop it into a `<Table empty>`, an empty tab, an empty list, a 404 body — anywhere a region
 * would otherwise render nothing and leave the user wondering whether it broke.
 */
interface CalloutAction {
    label: string;
    onClick?: () => void;
    href?: string;
    /**
     * A node placed before the label — an icon, usually. It is handed straight to the `Button`'s own
     * `leading` slot, so the caller owns its size AND its a11y semantics (a bare `<svg>` has no
     * accessible name; anything that speaks keeps its voice). This file never renders it.
     */
    leading?: React.ReactNode;
    /** `primary` is the one thing you want pressed; everything else is `secondary`. @default "secondary" */
    variant?: "primary" | "secondary";
}
type CalloutSize = "sm" | "md" | "lg";
interface CalloutBaseProps {
    /** The headline. Say what is true, not what is missing — "No approvals waiting" beats "Empty". */
    title: React.ReactNode;
    /** One line explaining what would put content here, or what to do next. */
    description?: React.ReactNode;
    /** @default "md" */
    size?: CalloutSize;
    /**
     * Bounded action rows — a label plus a handler or an href. Deliberately not a node slot: an
     * empty state offers a next step, it is not a layout surface.
     */
    actions?: readonly CalloutAction[];
    /** Layout/spacing only. Never restyles internals. */
    className?: string;
}
type CalloutVisual = {
    /** A glyph, shown in a raised rounded-square container. Sized and tinted by the component. */
    icon?: React.ReactNode;
    /** Tints the icon container's GLYPH. The container itself is one treatment for every colour.
     *  @default "neutral" */
    color?: SemanticColor;
    illustration?: never;
} | {
    /**
     * A full line-art drawing instead of a glyph — the page-scale visual. Sized from the
     * Callout's own `size`, and always the reference gray, so there is no `color` on this branch.
     */
    illustration: IllustrationType;
    icon?: never;
    color?: never;
};
type CalloutProps = CalloutBaseProps & CalloutVisual;
declare function Callout({ title, description, icon, illustration, color, size, actions, className }: CalloutProps): React.JSX.Element;
declare namespace Callout {
    var displayName: string;
}

export { Callout, type CalloutAction, type CalloutProps, type CalloutSize, type CalloutVisual };
