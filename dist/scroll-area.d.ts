import * as React from 'react';

/** Which scrollbars to render. */
type ScrollAreaAxis = "vertical" | "horizontal" | "both";

interface ScrollAreaProps {
    /**
     * Which scrollbars to render — ONE union rather than a `vertical`/`horizontal` boolean pair, per
     * AGENTS §4: the members are mutually exclusive answers to one question, and `"both"` names the
     * state a pair could only spell as "set them both". @default "vertical"
     */
    axis?: ScrollAreaAxis;
    /**
     * Fade the content out at the cut edge — the library's persistent overflow cue, which the bar
     * (revealed only on hover/scroll) deliberately does not duplicate.
     *
     * Defaults to `true` for a single axis and to `false` for `"both"`, where two gradients would
     * need `mask-composite: intersect` and two bars are already unambiguous. Set explicitly on
     * `"both"` and the mask follows the VERTICAL axis, the primary reading direction.
     *
     * Turn it off when the content must not dim — a chart, a map, edge-to-edge imagery — where a
     * gradient over the last row reads as a rendering fault rather than as an affordance.
     * @default true (`false` when `axis` is `"both"`)
     */
    fade?: boolean;
    /**
     * The scroll region wraps a COMPOSITE widget — a `role="menu"`, `listbox`, `tree` or `grid` you
     * built yourself. Those roles constrain what their children may be, and a scroll viewport is a
     * tab stop by default; both are wrong there, because the composite owns its own keyboard model
     * and an interposed `div[tabindex]` fails `aria-required-children`. Set it and the wrapper
     * becomes transparent to that traversal.
     *
     * Leave it `false` for a plain scrolling container — there the tab stop is what makes the region
     * reachable by keyboard at all. @default false
     */
    composite?: boolean;
    /**
     * **Layout/spacing only** (the `max-h-*`/`max-w-*` cap, width, margin, grid/flex), merged via
     * `cn()`. Never restyles the bar or the thumb. The cap belongs HERE and not on a parent: the
     * scrollbars position against this box, so it is what the bar is flush with.
     */
    className?: string;
    /** Inline style, for a cap that can only be expressed as a computed length. */
    style?: React.CSSProperties;
    /**
     * A ref to the node that actually SCROLLS — the viewport, not this element. It is the only handle
     * on `scrollTop`/`scrollHeight`, and the right `root` for an `IntersectionObserver` (infinite
     * scroll, a scroll-to-top button, a sticky-header sentinel). Without it the scrolling node is
     * unreachable, because the box this component's own `className` lands on does not scroll.
     */
    viewportRef?: React.Ref<HTMLDivElement>;
    /**
     * The scrolling content. **Padding goes on a wrapper INSIDE here, never on this component** — a
     * gutter on the scrolling box scrolls with the content (so the last row clears the edge), while a
     * gutter on an ancestor would inset the bar off the panel edge, which is the defect this
     * component exists to prevent.
     */
    children: React.ReactNode;
}
declare function ScrollArea({ axis, fade, composite, className, style, viewportRef, children }: ScrollAreaProps): React.JSX.Element;

export { ScrollArea, type ScrollAreaAxis, type ScrollAreaProps };
