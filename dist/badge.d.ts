import * as React from 'react';
import { S as SemanticColor } from './color-CtSxc1Rh.js';
import { O as OverflowMode } from './overflow-Df0h42Oi.js';
import { B as BadgeLabels } from './labels-C992bt7G.js';

/**
 * BadgeGroup — Untitled UI's "badge group" announcement pill: a badge-in-badge
 * composition ("New feature | Check out the team dashboard →"). Ported 1:1 from
 * the free-tier `badge-groups.tsx` onto our semantic utility-* token layer.
 *
 * ONE look: the tinted pill-in-pill (UUI's `light` theme). UUI's second `modern` theme
 * — a neutral card with a colored halo dot — was removed alongside `Badge`'s `modern`
 * variant (2026-08-01), so there is no `theme` prop; the group is always tone-tinted.
 */
type BadgeGroupColor = SemanticColor;
type BadgeGroupSize = "md" | "lg";
type BadgeGroupAlign = "leading" | "trailing";
interface BadgeGroupProps extends Omit<React.ComponentPropsWithoutRef<"div">, "color"> {
    /** The inner sub-badge's text (the highlighted "New feature" / "Read more" part). */
    addonText: string;
    /** One of the six semantic tones. Colors the outer pill's surface/ring/text and the trailing arrow. @default "brand" */
    color?: BadgeGroupColor;
    /** Two fixed sizes: `md` = text-xs · `lg` = text-sm. @default "md" */
    size?: BadgeGroupSize;
    /** Where the sub-badge sits: `leading` (addon first) or `trailing` (addon last, after the message). @default "leading" */
    align?: BadgeGroupAlign;
    /** Leading icon (a `ReactNode`) rendered **inside the addon sub-badge, before `addonText`** — decorates the highlight (e.g. a sparkle). Auto-sized to 12px and tinted like the trailing arrow; the node keeps its own a11y semantics (`docs/slot-policy.md`). */
    leading?: React.ReactNode;
    /** Trailing arrow icon (a `ReactNode`). Defaults to an ArrowRight; pass `null` to hide it. */
    trailing?: React.ReactNode;
    /** The outer message text. */
    children?: React.ReactNode;
    /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
    className?: string;
}
declare function BadgeGroup(props: BadgeGroupProps): React.JSX.Element;

/** The library's six semantic tones — available in EVERY variant (subtle · solid · outline). */
type BadgeColor = SemanticColor;
type BadgeVariant = "subtle" | "solid" | "outline";
type BadgeSize = "sm" | "md" | "lg";
type BadgeShape = "badge" | "pill";
interface BadgeProps extends Omit<React.ComponentPropsWithoutRef<"span">, "color"> {
    /**
     * Semantic tone — one of the library's six (`neutral`/`brand`/`success`/`warning`/
     * `error`/`info`). Drives fill, text, ring, and dot color, and works in every
     * `variant`. There is no free-form/categorical color (opinionated). @default "neutral"
     */
    color?: BadgeColor;
    /**
     * Fill style: `subtle` soft tinted surface · `solid` filled · `outline` unfilled card
     * (surface + a 1px inset tone hairline + `shadow-xs`) — at `color="neutral"` that is
     * Untitled UI's "modern" chip, which no longer has a variant of its own. @default "subtle"
     */
    variant?: BadgeVariant;
    /** Corner treatment: `badge` rounded chip · `pill` fully rounded (Untitled UI's signature shape). @default "badge" */
    shape?: BadgeShape;
    /** Three fixed sizes (`sm` = text-xs · `md` = text-sm, default · `lg` = text-sm with taller py-1 padding). @default "md" */
    size?: BadgeSize;
    /**
     * Leading node — the ONE leading channel. Auto-sized (a bare `<svg>` is capped at 12px) and tinted
     * to the -500 accent, which reaches the node as `currentColor`, so a node that draws from it needs
     * no color of its own. The node keeps its own a11y semantics — decorative nodes hide themselves
     * (`docs/slot-policy.md`). With no `children`, the badge becomes an icon-only square chip
     * (Untitled UI's BadgeIcon).
     *
     * **A status dot is `leading={<Indicator seamless/>}`** and a 16px avatar/flag is
     * `leading={<Avatar size="xxs" src=…/>}`. Both used to be bespoke props (`dot`, `imageSrc`
     * ＋`imageAlt`) that occupied this same position while bypassing it — three channels for one slot,
     * with a dev-warn to police the contradiction. The caller composes the node and owns its size and
     * semantics (AGENTS.md §4 Slots).
     */
    leading?: React.ReactNode;
    /** Trailing icon (a `ReactNode`); auto-sized (12px), tinted like `leading`; keeps its own a11y semantics (`docs/slot-policy.md`). Renders before the dismiss button when both are set. */
    trailing?: React.ReactNode;
    /**
     * What the label does when it exceeds the chip's width — see {@link OverflowMode}. Either
     * non-`visible` mode needs a bounded width (a `max-w-*` in `className`, or a constrained flex
     * parent) to have anything to act against; with none, the badge just sizes to its label.
     * When wrapping, the leading dot/icon and the trailing icon/dismiss button align to the
     * **first line**. @default "visible"
     */
    overflow?: OverflowMode;
    /**
     * Drop the badge's OWN color **and vertical box** so it takes the HOST's instead — for a chip that
     * sits inside another control's `leading`/`trailing` slot (a tab's count, a tag's count). The host
     * already tints its slot per variant/state, so the chip follows by inheritance: `color`/`variant`
     * are ignored and the fill/ring derive from the inherited text color. It also stops emitting
     * `py-*`, so the chip can never be taller than the host's line — instead it floors to a square at
     * that line box (18px at `size="sm"`, 20px at `md`/`lg`), gets `tabular-nums` so a changing count
     * doesn't resize it. The corner is NOT the host's — `shape`'s own radius applies, so a chip in a
     * slot looks like a standalone badge of the same `shape`/`size`. The horizontal SCALE is still the
     * caller's (`size`/`shape` at the call site), but a bare `shape="badge"` chip pads a step tighter
     * (`SEAMLESS_CHIP_PX`) because that is Untitled UI's own tag-count span; `shape="pill"` keeps the
     * standalone padding, which is UUI's tab-count badge.
     * Standalone it just reads as the ambient text color. @default false
     */
    seamless?: boolean;
    /** When set, renders a trailing dismiss `<button>` that calls this on activate. */
    onDismiss?: () => void;
    /** Accessible label for the dismiss button. Only used when `onDismiss` is set. @default "Dismiss" */
    dismissLabel?: string;
    /** Override the component's own copy — the dismiss button's default name. Merges under
     *  `<JenosizeUIProvider labels={{ badge }}>`; see `docs/i18n-policy.md`. */
    labels?: BadgeLabels;
    /** The label. Keep it short (1–3 words). Omit it with `leading` for an icon-only badge. */
    children?: React.ReactNode;
    /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
    className?: string;
}
declare function Badge(props: BadgeProps): React.JSX.Element;

export { Badge, type BadgeColor, BadgeGroup, type BadgeGroupAlign, type BadgeGroupColor, type BadgeGroupProps, type BadgeGroupSize, type BadgeProps, type BadgeShape, type BadgeSize, type BadgeVariant };
