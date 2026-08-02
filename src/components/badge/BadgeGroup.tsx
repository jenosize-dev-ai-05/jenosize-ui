import * as React from "react";

import { cn } from "../../lib/cn";
import { ACCENT, type SemanticColor } from "../../lib/color";
import { Slot } from "../../lib/slot";

import { ELEVATION } from "./shared";

/**
 * BadgeGroup — Untitled UI's "badge group" announcement pill: a badge-in-badge
 * composition ("New feature | Check out the team dashboard →"). Ported 1:1 from
 * the free-tier `badge-groups.tsx` onto our semantic utility-* token layer.
 *
 * ONE look: the tinted pill-in-pill (UUI's `light` theme). UUI's second `modern` theme
 * — a neutral card with a colored halo dot — was removed alongside `Badge`'s `modern`
 * variant (2026-08-01), so there is no `theme` prop; the group is always tone-tinted.
 */

export type BadgeGroupColor = SemanticColor;
export type BadgeGroupSize = "md" | "lg";
export type BadgeGroupAlign = "leading" | "trailing";

export interface BadgeGroupProps extends Omit<React.ComponentPropsWithoutRef<"div">, "color"> {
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

// ── Base geometry (UUI baseClasses.light) — both pills are fully rounded ─────
// Both carry the family `ELEVATION`: the outer pill and the nested addon are each a chip,
// and a standalone `<Badge>` now always has it, so a flat addon inside a raised pill would
// read as the odd one out. This is what the deleted `modern` theme did (it shadowed root
// AND addon); UUI's `light` theme shadowed neither.
const ROOT_BASE = cn("rounded-full ring-1 ring-inset", ELEVATION);
const ADDON_BASE = cn("rounded-full ring-1 ring-inset", ELEVATION);

// ── Colors (UUI colorClasses.light): root -50/-700/-200 + hover -100;
// addon = white surface + current text + -200 ring; arrow = the -500 accent. ─────
const LIGHT_ROOT: Record<BadgeGroupColor, string> = {
  neutral: "bg-utility-gray-soft text-utility-gray-fg ring-utility-gray-border hover:bg-utility-gray-soft-hover",
  brand: "bg-utility-brand-soft text-utility-brand-fg ring-utility-brand-border hover:bg-utility-brand-soft-hover",
  success: "bg-utility-success-soft text-utility-success-fg ring-utility-success-border hover:bg-utility-success-soft-hover",
  warning: "bg-utility-warning-soft text-utility-warning-fg ring-utility-warning-border hover:bg-utility-warning-soft-hover",
  error: "bg-utility-error-soft text-utility-error-fg ring-utility-error-border hover:bg-utility-error-soft-hover",
  info: "bg-utility-info-soft text-utility-info-fg ring-utility-info-border hover:bg-utility-info-soft-hover",
};

const LIGHT_ADDON: Record<BadgeGroupColor, string> = {
  neutral: "bg-bg text-current ring-utility-gray-border",
  brand: "bg-bg text-current ring-utility-brand-border",
  success: "bg-bg text-current ring-utility-success-border",
  warning: "bg-bg text-current ring-utility-warning-border",
  error: "bg-bg text-current ring-utility-error-border",
  info: "bg-bg text-current ring-utility-info-border",
};

// The leading/arrow tint reuses the shared -500 ACCENT map (src/lib/color.ts).

// ── Geometry (UUI getSizeClasses) — md = text-xs, lg = text-sm. In `leading`
// the arrow rides the root (16px); in `trailing` it rides the addon (12px, 3px stroke).
type SizeGeo = { root: string; addon: string; icon: string };

const GEO: Record<BadgeGroupAlign, Record<BadgeGroupSize, SizeGeo>> = {
  leading: {
    md: {
      root: "py-1 pr-2 pl-1 text-xs font-medium",
      addon: "px-2 py-0.5",
      icon: "ml-1 [&_svg]:size-4",
    },
    lg: {
      root: "py-1 pr-2 pl-1 text-sm font-medium",
      addon: "px-2.5 py-0.5",
      icon: "ml-1 [&_svg]:size-4",
    },
  },
  trailing: {
    md: {
      root: "py-1 pr-1 pl-3 text-xs font-medium",
      addon: "py-0.5 pr-1.5 pl-2",
      icon: "ml-0.5 [&_svg]:size-3 [&_svg]:[stroke-width:3px]",
    },
    lg: {
      root: "py-1 pr-1 pl-3 text-sm font-medium",
      addon: "py-0.5 pr-2 pl-2.5",
      icon: "ml-1 [&_svg]:size-3 [&_svg]:[stroke-width:3px]",
    },
  },
};

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

export function BadgeGroup(props: BadgeGroupProps) {
  const { addonText, color = "brand", size = "md", align = "leading", leading, trailing, className, children, ...rest } = props;

  const geo = GEO[align][size];
  const hasText = children !== undefined && children !== null && children !== false && children !== "";

  // Ownership decides the semantics (docs/slot-policy.md): the DEFAULT arrow is the group's own
  // glyph → decorative; a node the caller passed to `trailing` speaks for itself.
  const iconCls = cn(geo.icon, ACCENT[color]);
  const iconNode =
    trailing === undefined ? (
      // The group's OWN glyph — decorative by construction, so it is `aria-hidden` here and does
      // NOT go through `Slot` (which never adds semantics to a caller's node).
      <span aria-hidden="true" className={cn("inline-flex shrink-0", iconCls)}>
        <ArrowRightIcon />
      </span>
    ) : trailing ? (
      <Slot className={iconCls}>{trailing}</Slot>
    ) : null;

  // Leading icon: a 12px decoration inside the addon, before addonText. Tinted like the
  // trailing arrow (the -500 accent); a `mr-1` gap before the text.
  const leadingIconNode = leading ? <Slot className={cn("mr-1 [&_svg]:size-3 [&_svg]:[stroke-width:3px]", ACCENT[color])}>{leading}</Slot> : null;

  const rootClasses = cn(
    "inline-flex w-max cursor-pointer items-center font-sans whitespace-nowrap transition duration-100 ease-linear",
    ROOT_BASE,
    geo.root,
    // UUI: an addon-only leading pill (no message, no arrow) tightens the right edge.
    align === "leading" && !hasText && !iconNode && "pr-1",
    LIGHT_ROOT[color],
    className
  );

  const addonClasses = cn(
    "inline-flex items-center",
    ADDON_BASE,
    geo.addon,
    // UUI: the addon↔message spacing is a margin on the addon, not a root gap.
    hasText && (align === "leading" ? "mr-2" : "ml-2"),
    LIGHT_ADDON[color]
  );

  if (align === "trailing") {
    return (
      <div className={rootClasses} {...rest}>
        {children}
        <span className={addonClasses}>
          {leadingIconNode}
          {addonText}
          {iconNode}
        </span>
      </div>
    );
  }

  return (
    <div className={rootClasses} {...rest}>
      <span className={addonClasses}>
        {leadingIconNode}
        {addonText}
      </span>
      {children}
      {iconNode}
    </div>
  );
}
