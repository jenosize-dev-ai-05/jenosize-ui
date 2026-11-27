import * as React from 'react';
import { S as SemanticColor } from './color-CtSxc1Rh.js';

/**
 * The compact in-flow notice: a message ABOUT the content beside it.
 *
 * This is the component `Callout`'s own naming note has been pointing at — that one is the
 * FULL-PANEL block that stands in for a region with no content, which is why everything in it
 * centres and why it offers a `size` up to page scale. A notice sits beside content that is
 * present, so it is one size, left-aligned, and tinted by tone.
 *
 * Persistent by design: it states a condition that is still true. When the condition ends the
 * caller unmounts it — that is the line against `toast`, which leaves on a timer.
 */
interface InlineBannerAction {
    label: string;
    onClick?: () => void;
    href?: string;
    /**
     * A node placed before the label. Handed straight to the `Button`'s own `leading` slot, so the
     * caller owns its size AND its a11y semantics. This file never renders it.
     */
    leading?: React.ReactNode;
    /** `primary` is the one thing you want pressed; `tertiary` is the boxless second choice.
     *  @default "secondary" */
    variant?: "primary" | "secondary" | "tertiary";
}
/** How the banner reaches assistive tech. Derived from `tone` unless set. */
type BannerAnnounce = "polite" | "assertive" | "off";
interface InlineBannerProps {
    /** The message. Say what is true, then what to do about it. */
    title: React.ReactNode;
    /** One line. Longer than that and it wants to be a panel, not a strip. */
    description?: React.ReactNode;
    /** Replaces the tone's default glyph. Sized by the component, so a bare `<Icon />` needs no class. */
    icon?: React.ReactNode;
    /**
     * Tints the strip and its glyph, picks the default glyph, and sets the derived politeness.
     * @default "info"
     */
    tone?: SemanticColor;
    /** Overrides the politeness derived from `tone`. `off` renders no role at all. */
    announce?: BannerAnnounce;
    /**
     * Draws the tone's 1px hairline around the strip — an inset ring, so the box does not grow and the
     * copy stays on the same grid as a ringless sibling. Off by default in every tone, including
     * `neutral`: the tint carries the tone and `rounded-xl` carries the bounds.
     *
     * Reach for it where the strip sits on a surface its own fill barely clears — `neutral` is 1.05:1
     * against `bg-primary`, so an FYI on a plain page is the case this exists for — or where a column of
     * banners needs each one's extent legible.
     * @default false
     */
    bordered?: boolean;
    /**
     * Bounded action rows — a label plus a handler or an href. Deliberately not a node slot: it is
     * what lets an `href` reach the app's configured link component.
     */
    actions?: readonly InlineBannerAction[];
    /** Layout/spacing only. Never restyles internals. */
    className?: string;
}
declare function InlineBanner({ title, description, icon, tone, announce, bordered, actions, className }: InlineBannerProps): React.JSX.Element;
declare namespace InlineBanner {
    var displayName: string;
}

export { type BannerAnnounce, InlineBanner, type InlineBannerAction, type InlineBannerProps };
