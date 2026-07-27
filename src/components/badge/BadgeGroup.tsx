import * as React from "react";

import { cn } from "../../lib/cn";
import { ACCENT, type SemanticColor } from "../../lib/color";

/**
 * BadgeGroup — Untitled UI's "badge group" announcement pill: a badge-in-badge
 * composition ("New feature | Check out the team dashboard →"). Ported 1:1 from
 * the free-tier `badge-groups.tsx` onto our semantic utility-* token layer.
 */

export type BadgeGroupColor = SemanticColor;
export type BadgeGroupTheme = "light" | "modern";
export type BadgeGroupSize = "md" | "lg";
export type BadgeGroupAlign = "leading" | "trailing";

export interface BadgeGroupProps extends Omit<React.ComponentPropsWithoutRef<"div">, "color"> {
  /** The inner sub-badge's text (the highlighted "New feature" / "Read more" part). */
  addonText: string;
  /** One of the six semantic tones. Colors the `light` theme's surfaces and the `modern` theme's dot. @default "brand" */
  color?: BadgeGroupColor;
  /** `light` = tinted pill-in-pill (UUI's light theme) · `modern` = neutral card + colored halo dot. @default "light" */
  theme?: BadgeGroupTheme;
  /** Two fixed sizes: `md` = text-xs · `lg` = text-sm. @default "md" */
  size?: BadgeGroupSize;
  /** Where the sub-badge sits: `leading` (addon first) or `trailing` (addon last, after the message). @default "leading" */
  align?: BadgeGroupAlign;
  /** Leading icon (a `ReactNode`) rendered **inside the addon sub-badge, before `addonText`** — decorates the highlight (e.g. a sparkle). Auto-sized to 12px, forced `aria-hidden`, tinted like the trailing arrow. */
  leading?: React.ReactNode;
  /** Trailing arrow icon (a `ReactNode`). Defaults to an ArrowRight; pass `null` to hide it. */
  trailing?: React.ReactNode;
  /** The outer message text. */
  children?: React.ReactNode;
  /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
  className?: string;
}

// ── Theme bases (UUI baseClasses) ────────────────────────────────────────────
// modern root: UUI `rounded-[10px] bg-primary text-secondary shadow-xs ring-primary
// hover:bg-secondary`; modern addon: UUI `rounded-md` = 6px = OUR rounded-sm.
const THEME_BASE: Record<BadgeGroupTheme, { root: string; addon: string; icon?: string }> = {
  light: {
    root: "rounded-full ring-1 ring-inset",
    addon: "rounded-full ring-1 ring-inset",
  },
  modern: {
    root: "rounded-[10px] bg-bg text-fg-secondary shadow-xs ring-1 ring-inset ring-border-strong hover:bg-bg-subtle",
    addon: "rounded-sm bg-bg shadow-xs ring-1 ring-inset ring-border-strong",
    icon: "text-utility-gray-accent",
  },
};

// ── Light-theme colors (UUI colorClasses.light): root -50/-700/-200 + hover -100;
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

// Modern-theme halo dot (UUI: bg -500 + a 3px -100 outline ring inset 1px).
const MODERN_DOT: Record<BadgeGroupColor, string> = {
  neutral: "bg-utility-gray-accent outline-3 -outline-offset-1 outline-utility-gray-soft-hover",
  brand: "bg-utility-brand-accent outline-3 -outline-offset-1 outline-utility-brand-soft-hover",
  success: "bg-utility-success-accent outline-3 -outline-offset-1 outline-utility-success-soft-hover",
  warning: "bg-utility-warning-accent outline-3 -outline-offset-1 outline-utility-warning-soft-hover",
  error: "bg-utility-error-accent outline-3 -outline-offset-1 outline-utility-error-soft-hover",
  info: "bg-utility-info-accent outline-3 -outline-offset-1 outline-utility-info-soft-hover",
};

// ── Geometry (UUI getSizeClasses) — md = text-xs, lg = text-sm. In `leading`
// the arrow rides the root (16px); in `trailing` it rides the addon (12px, 3px stroke).
type SizeGeo = { root: string; rootModern?: string; addon: string; addonModern?: string; icon: string; dot?: string };

const GEO: Record<BadgeGroupAlign, Record<BadgeGroupSize, SizeGeo>> = {
  leading: {
    md: {
      root: "py-1 pr-2 pl-1 text-xs font-medium",
      addon: "px-2 py-0.5",
      addonModern: "gap-1 px-1.5",
      icon: "ml-1 [&_svg]:size-4",
    },
    lg: {
      root: "py-1 pr-2 pl-1 text-sm font-medium",
      addon: "px-2.5 py-0.5",
      addonModern: "gap-1.5 px-2",
      icon: "ml-1 [&_svg]:size-4",
    },
  },
  trailing: {
    md: {
      root: "py-1 pr-1 pl-3 text-xs font-medium",
      // UUI: the modern trailing-md card hugs the dot closer (pl-2.5).
      rootModern: "pl-2.5",
      addon: "py-0.5 pr-1.5 pl-2",
      icon: "ml-0.5 [&_svg]:size-3 [&_svg]:[stroke-width:3px]",
      dot: "mr-1.5",
    },
    lg: {
      root: "py-1 pr-1 pl-3 text-sm font-medium",
      addon: "py-0.5 pr-2 pl-2.5",
      addonModern: "pr-1.5 pl-2",
      icon: "ml-1 [&_svg]:size-3 [&_svg]:[stroke-width:3px]",
      dot: "mr-2",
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
  const { addonText, color = "brand", theme = "light", size = "md", align = "leading", leading, trailing, className, children, ...rest } = props;

  const geo = GEO[align][size];
  const isModern = theme === "modern";
  // UUI modern trailing-md keeps the addon geometry; other cells add a modern override.
  const modernAddonGeo = isModern ? geo.addonModern : undefined;
  const hasText = children !== undefined && children !== null && children !== false && children !== "";

  const icon = trailing === undefined ? <ArrowRightIcon /> : trailing;
  const iconNode = icon ? (
    <span aria-hidden="true" className={cn("inline-flex shrink-0", geo.icon, isModern ? THEME_BASE.modern.icon : ACCENT[color])}>
      {icon}
    </span>
  ) : null;

  // Leading icon: a 12px decoration inside the addon, before addonText. Tinted like the
  // trailing arrow (accent in `light`, neutral in `modern`); a `mr-1` gap before the text.
  const leadingIconNode = leading ? (
    <span
      aria-hidden="true"
      className={cn("mr-1 inline-flex shrink-0 [&_svg]:size-3 [&_svg]:[stroke-width:3px]", isModern ? THEME_BASE.modern.icon : ACCENT[color])}
    >
      {leading}
    </span>
  ) : null;

  const rootClasses = cn(
    "inline-flex w-max cursor-pointer items-center font-sans whitespace-nowrap transition duration-100 ease-linear",
    THEME_BASE[theme].root,
    geo.root,
    isModern && geo.rootModern,
    // UUI: an addon-only leading pill (no message, no arrow) tightens the right edge.
    align === "leading" && !hasText && !icon && "pr-1",
    !isModern && LIGHT_ROOT[color],
    className
  );

  const addonClasses = cn(
    "inline-flex items-center",
    THEME_BASE[theme].addon,
    geo.addon,
    modernAddonGeo,
    // UUI: the addon↔message spacing is a margin on the addon, not a root gap.
    hasText && (align === "leading" ? "mr-2" : "ml-2"),
    !isModern && LIGHT_ADDON[color]
  );

  const dot = isModern ? <span aria-hidden="true" className={cn("inline-block size-2 shrink-0 rounded-full", geo.dot, MODERN_DOT[color])} /> : null;

  if (align === "trailing") {
    return (
      <div className={rootClasses} {...rest}>
        {dot}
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
        {dot}
        {leadingIconNode}
        {addonText}
      </span>
      {children}
      {iconNode}
    </div>
  );
}
