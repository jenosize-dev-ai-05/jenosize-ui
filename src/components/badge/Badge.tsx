import * as React from "react";

import { cn } from "../../lib/cn";
import { XIcon } from "../icons";

/** Feedback palette — available in every variant (subtle · solid · outline · modern). */
export type BadgeFeedbackColor = "gray" | "brand" | "success" | "warning" | "error";
/** Categorical (utility) palette — soft surfaces only (`subtle` / `modern`). */
export type BadgeUtilityColor = "blue" | "indigo" | "purple" | "pink" | "orange" | "teal";
export type BadgeColor = BadgeFeedbackColor | BadgeUtilityColor;
export type BadgeVariant = "subtle" | "solid" | "outline" | "modern";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeShape = "badge" | "pill";

export interface BadgeProps extends Omit<React.ComponentPropsWithoutRef<"span">, "color"> {
  /**
   * Semantic palette. Drives fill, text, ring, and dot color. The categorical
   * colors (`blue`/`indigo`/`purple`/`pink`/`orange`/`teal`) are **soft only** —
   * they render on `subtle`/`modern`; `solid`/`outline` accept the 5 feedback
   * colors only. @default "gray"
   */
  color?: BadgeColor;
  /**
   * Fill style: `subtle` soft surface · `solid` filled · `outline` 1px border ·
   * `modern` neutral chip with a colored dot/icon (Untitled UI's "modern" type). @default "subtle"
   */
  variant?: BadgeVariant;
  /** Corner treatment: `badge` rounded chip · `pill` fully rounded (Untitled UI's signature shape). @default "badge" */
  shape?: BadgeShape;
  /** Three fixed sizes (`sm` = text-xs · `md` = text-sm, default · `lg` = text-sm with taller py-1 padding). @default "md" */
  size?: BadgeSize;
  /** Leading status dot — Untitled UI's constant 8×8 Dot SVG (5px visual circle) at every size, tinted the palette's saturated -500 accent. Ignored if `leadingIcon` or `imageSrc` is set. @default false */
  dot?: boolean;
  /** Leading icon (a `ReactNode`); auto-sized (12px), tinted to the -500 accent (subtle/modern), forced `aria-hidden`. With no `children`, the badge becomes an icon-only square chip (Untitled UI's BadgeIcon). */
  leadingIcon?: React.ReactNode;
  /** Leading 16px round image (avatar / country flag) — Untitled UI's BadgeWithImage/BadgeWithFlag slot. Ignored if `leadingIcon` is set. */
  imageSrc?: string;
  /** Alt text for `imageSrc`. Defaults to `""` (decorative — screen readers announce only the label). */
  imageAlt?: string;
  /** Trailing icon (a `ReactNode`); auto-sized (12px), tinted like `leadingIcon`, forced `aria-hidden`. Renders before the dismiss button when both are set. */
  trailingIcon?: React.ReactNode;
  /**
   * Allow the label to **wrap onto multiple lines** (for unpredictable / user-generated
   * text). Off by default — a badge is normally a 1–3 word chip that stays on one line.
   * When wrapping, the leading dot/icon and the trailing icon/dismiss button align to the
   * **first line**. Needs a bounded width (a `max-w-*` in `className`, or a constrained
   * parent) to have anything to wrap against. Mutually exclusive with `truncate` (wins). @default false
   */
  wrap?: boolean;
  /**
   * Keep the label on a **single line and truncate it with an ellipsis** when it exceeds the
   * badge's width — the fixed-width-cell counterpart to `wrap`. Needs a bounded width (a
   * `max-w-*` in `className`, or a constrained parent); with none it never triggers. @default false
   */
  truncate?: boolean;
  /** When set, renders a trailing dismiss `<button>` that calls this on activate. */
  onDismiss?: () => void;
  /** Accessible label for the dismiss button. Only used when `onDismiss` is set. @default "Dismiss" */
  dismissLabel?: string;
  /** The label. Keep it short (1–3 words). Omit it with `leadingIcon` for an icon-only badge. */
  children?: React.ReactNode;
  /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
  className?: string;
}

// `whitespace-nowrap` is applied conditionally in the root (a wrapping badge drops it);
// slots stay `items-center` in every mode.
const BASE = "inline-flex items-center align-middle select-none font-sans font-medium";

// Untitled UI radii: pill = fully rounded; the `color` chip is Tailwind's DEFAULT
// rounded-md (6px = OUR rounded-sm); the lg chip steps up to rounded-lg (8px = OUR
// rounded-md). UUI declares no --radius override, so their stops map one down.
function shapeClasses(shape: BadgeShape, size: BadgeSize): string {
  if (shape === "pill") return "rounded-full";
  return size === "lg" ? "rounded-md" : "rounded-sm";
}

// ── Root color maps ──────────────────────────────────────────────────────────
// Untitled UI badges consume the utility-* layer for EVERY color: `bg -50 /
// text -700 / ring -200` (dark: soft 24% mix / -300 / 40% mix; gray follows the
// neutral ladder). `solid` and `outline` are house extensions (UUI ships neither)
// and stay feedback-only.

const SUBTLE: Record<BadgeColor, string> = {
  gray: "bg-utility-gray-soft text-utility-gray-fg ring-1 ring-inset ring-utility-gray-border",
  brand: "bg-utility-brand-soft text-utility-brand-fg ring-1 ring-inset ring-utility-brand-border",
  success: "bg-utility-success-soft text-utility-success-fg ring-1 ring-inset ring-utility-success-border",
  warning: "bg-utility-warning-soft text-utility-warning-fg ring-1 ring-inset ring-utility-warning-border",
  error: "bg-utility-error-soft text-utility-error-fg ring-1 ring-inset ring-utility-error-border",
  blue: "bg-utility-blue-soft text-utility-blue-fg ring-1 ring-inset ring-utility-blue-border",
  indigo: "bg-utility-indigo-soft text-utility-indigo-fg ring-1 ring-inset ring-utility-indigo-border",
  purple: "bg-utility-purple-soft text-utility-purple-fg ring-1 ring-inset ring-utility-purple-border",
  pink: "bg-utility-pink-soft text-utility-pink-fg ring-1 ring-inset ring-utility-pink-border",
  orange: "bg-utility-orange-soft text-utility-orange-fg ring-1 ring-inset ring-utility-orange-border",
  teal: "bg-utility-teal-soft text-utility-teal-fg ring-1 ring-inset ring-utility-teal-border",
};

// Solid fills map to semantic roles only: neutral/success/warning use the dedicated
// --color-bg-*-solid roles; brand/error reuse --color-bg-brand / --color-bg-error.
const SOLID: Record<BadgeFeedbackColor, string> = {
  gray: "bg-bg-neutral-solid text-fg-on-brand",
  brand: "bg-bg-brand text-fg-on-brand",
  success: "bg-bg-success-solid text-fg-on-brand",
  warning: "bg-bg-warning-solid text-fg-on-brand",
  error: "bg-bg-error text-fg-on-brand",
};

const OUTLINE: Record<BadgeFeedbackColor, string> = {
  gray: "border border-border-strong text-fg",
  brand: "border border-border-brand text-fg-brand",
  success: "border border-fg-success text-fg-success",
  warning: "border border-fg-warning text-fg-warning",
  error: "border border-fg-error text-fg-error",
};

// Untitled UI "modern" type: neutral chip for every color; the palette survives
// only on the leading dot/icon (see ACCENT_TEXT). Ring = UUI `ring-primary`
// (border-primary, gray-300/700) — one stop stronger than the subtle hairline.
const MODERN_ROOT = "bg-bg text-fg-secondary ring-1 ring-inset ring-border-strong shadow-xs";

// Saturated -500 accent for the leading dot/icon (UUI's `addon` tint = utility-*-500
// in BOTH modes), applied on `subtle` + `modern`. `solid`/`outline` inherit the
// badge text color instead.
const ACCENT_TEXT: Record<BadgeColor, string> = {
  gray: "text-utility-gray-accent",
  brand: "text-utility-brand-accent",
  success: "text-utility-success-accent",
  warning: "text-utility-warning-accent",
  error: "text-utility-error-accent",
  blue: "text-utility-blue-accent",
  indigo: "text-utility-indigo-accent",
  purple: "text-utility-purple-accent",
  pink: "text-utility-pink-accent",
  orange: "text-utility-orange-accent",
  teal: "text-utility-teal-accent",
};

// Untitled UI dismiss-X recipe (`addonButton`): resting glyph one stop LIGHTER than
// the label (-400), hover restores the -500 accent + a -100 soft wash. Applied on
// `subtle`/`modern`; `solid`/`outline` fall back to the currentColor overlay.
const DISMISS_TINT: Record<BadgeColor, string> = {
  gray: "text-utility-gray-accent-muted hover:text-utility-gray-accent hover:bg-utility-gray-soft-hover",
  brand: "text-utility-brand-accent-muted hover:text-utility-brand-accent hover:bg-utility-brand-soft-hover",
  success: "text-utility-success-accent-muted hover:text-utility-success-accent hover:bg-utility-success-soft-hover",
  warning: "text-utility-warning-accent-muted hover:text-utility-warning-accent hover:bg-utility-warning-soft-hover",
  error: "text-utility-error-accent-muted hover:text-utility-error-accent hover:bg-utility-error-soft-hover",
  blue: "text-utility-blue-accent-muted hover:text-utility-blue-accent hover:bg-utility-blue-soft-hover",
  indigo: "text-utility-indigo-accent-muted hover:text-utility-indigo-accent hover:bg-utility-indigo-soft-hover",
  purple: "text-utility-purple-accent-muted hover:text-utility-purple-accent hover:bg-utility-purple-soft-hover",
  pink: "text-utility-pink-accent-muted hover:text-utility-pink-accent hover:bg-utility-pink-soft-hover",
  orange: "text-utility-orange-accent-muted hover:text-utility-orange-accent hover:bg-utility-orange-soft-hover",
  teal: "text-utility-teal-accent-muted hover:text-utility-teal-accent hover:bg-utility-teal-soft-hover",
};

const UTILITY_COLORS: readonly BadgeUtilityColor[] = ["blue", "indigo", "purple", "pink", "orange", "teal"];
function isUtilityColor(color: BadgeColor): color is BadgeUtilityColor {
  return (UTILITY_COLORS as readonly string[]).includes(color);
}

function rootClasses(color: BadgeColor, variant: BadgeVariant): string {
  if (variant === "modern") return MODERN_ROOT;
  if (variant === "solid") return SOLID[color as BadgeFeedbackColor] ?? SUBTLE[color];
  if (variant === "outline") return OUTLINE[color as BadgeFeedbackColor] ?? SUBTLE[color];
  return SUBTLE[color];
}

// ── Slot-aware geometry (Untitled UI padding, sm/md/lg) ──────────────────────
// A leading dot/icon/image tightens the left; a trailing icon or dismiss button
// tightens the right. `pill` mirrors UUI's `pill-color`; `badge` its `color` chip.
type LeadingKind = "none" | "dot" | "icon" | "image";
type Geo = { pl: string; pr: string; gap: string };

const PY: Record<BadgeSize, string> = { sm: "py-0.5", md: "py-0.5", lg: "py-1" };

const GEO_BASE: Record<BadgeShape, Record<BadgeSize, { pl: string; pr: string }>> = {
  pill: { sm: { pl: "pl-2", pr: "pr-2" }, md: { pl: "pl-2.5", pr: "pr-2.5" }, lg: { pl: "pl-3", pr: "pr-3" } },
  badge: { sm: { pl: "pl-1.5", pr: "pr-1.5" }, md: { pl: "pl-2", pr: "pr-2" }, lg: { pl: "pl-2.5", pr: "pr-2.5" } },
};

const GEO_LEADING: Record<BadgeShape, Record<"dot" | "icon" | "image", Record<BadgeSize, Geo>>> = {
  pill: {
    dot: {
      sm: { pl: "pl-1.5", pr: "pr-2", gap: "gap-1" },
      md: { pl: "pl-2", pr: "pr-2.5", gap: "gap-1.5" },
      lg: { pl: "pl-2.5", pr: "pr-3", gap: "gap-1.5" },
    },
    icon: {
      sm: { pl: "pl-1.5", pr: "pr-2", gap: "gap-0.5" },
      md: { pl: "pl-2", pr: "pr-2.5", gap: "gap-1" },
      lg: { pl: "pl-2.5", pr: "pr-3", gap: "gap-1" },
    },
    image: {
      sm: { pl: "pl-0.75", pr: "pr-2", gap: "gap-1" },
      md: { pl: "pl-1", pr: "pr-2.5", gap: "gap-1.5" },
      lg: { pl: "pl-1.5", pr: "pr-3", gap: "gap-1.5" },
    },
  },
  badge: {
    dot: {
      sm: { pl: "pl-1.5", pr: "pr-1.5", gap: "gap-1" },
      md: { pl: "pl-2", pr: "pr-2", gap: "gap-1.5" },
      lg: { pl: "pl-2.5", pr: "pr-2.5", gap: "gap-1.5" },
    },
    icon: {
      sm: { pl: "pl-1.5", pr: "pr-2", gap: "gap-0.5" },
      md: { pl: "pl-1.5", pr: "pr-2", gap: "gap-1" },
      lg: { pl: "pl-2", pr: "pr-2.5", gap: "gap-1" },
    },
    image: {
      sm: { pl: "pl-1", pr: "pr-1.5", gap: "gap-1" },
      md: { pl: "pl-1.5", pr: "pr-2", gap: "gap-1.5" },
      lg: { pl: "pl-2", pr: "pr-2.5", gap: "gap-1.5" },
    },
  },
};

// Trailing icon tightens the RIGHT (UUI BadgeWithIcon `trailing`): the gap scales
// gap-0.5 (sm) → gap-1 (md/lg), mirroring GEO_LEADING.icon.
const GEO_TRAILING: Record<BadgeShape, Record<BadgeSize, Geo>> = {
  pill: {
    sm: { pl: "pl-2", pr: "pr-1.5", gap: "gap-0.5" },
    md: { pl: "pl-2.5", pr: "pr-2", gap: "gap-1" },
    lg: { pl: "pl-3", pr: "pr-2.5", gap: "gap-1" },
  },
  badge: {
    sm: { pl: "pl-2", pr: "pr-1.5", gap: "gap-0.5" },
    md: { pl: "pl-2", pr: "pr-1.5", gap: "gap-1" },
    lg: { pl: "pl-2.5", pr: "pr-2", gap: "gap-1" },
  },
};

const GEO_DISMISS_PR: Record<BadgeShape, Record<BadgeSize, string>> = {
  pill: { sm: "pr-0.75", md: "pr-1", lg: "pr-1.5" },
  badge: { sm: "pr-0.75", md: "pr-1", lg: "pr-1.5" },
};

// Slot-only chip (a leading dot/icon/image with no label, trailing icon, or dismiss —
// UUI's BadgeIcon, generalized): uniform padding on all sides so the glyph sits dead
// center instead of inheriting the asymmetric label geometry.
const SLOT_ONLY_PAD: Record<BadgeSize, string> = { sm: "p-1.25", md: "p-1.5", lg: "p-2" };

function badgeGeometry(shape: BadgeShape, size: BadgeSize, leading: LeadingKind, dismiss: boolean, trailing: boolean): string {
  const base = GEO_BASE[shape][size];
  const lead = leading === "none" ? null : GEO_LEADING[shape][leading][size];
  const trail = trailing ? GEO_TRAILING[shape][size] : null;
  const pl = (lead ?? trail ?? base).pl;
  const pr = dismiss ? GEO_DISMISS_PR[shape][size] : (trail ?? lead ?? base).pr;
  const gap = lead ? lead.gap : trail ? trail.gap : dismiss ? "gap-0.5" : "";
  return cn(PY[size], pl, pr, gap);
}

const TEXT_SIZE: Record<BadgeSize, string> = { sm: "text-xs", md: "text-sm", lg: "text-sm" };

// Untitled UI badge glyphs are 12px with a bold 3px stroke, at every size.
const GLYPH = "[&_svg]:size-3 [&_svg]:[stroke-width:3px]";

// Untitled UI's foundations Dot at size="sm": a constant 8×8 SVG with a 2.5r circle
// (5px visual dot) — the SAME at every badge size.
function DotIcon({ className }: { className?: string }) {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <circle cx="4" cy="4" r="2.5" fill="currentColor" stroke="currentColor" />
    </svg>
  );
}

export function Badge(props: BadgeProps) {
  const {
    color = "gray",
    variant = "subtle",
    shape = "badge",
    size = "md",
    dot = false,
    leadingIcon,
    imageSrc,
    imageAlt = "",
    trailingIcon,
    wrap = false,
    truncate = false,
    onDismiss,
    dismissLabel = "Dismiss",
    className,
    children,
    ...rest
  } = props;

  const isDev = typeof process !== "undefined" && process.env.NODE_ENV !== "production";
  if (isDev && (dot || imageSrc) && leadingIcon) {
    console.warn("[jenosizeui] <Badge> received `leadingIcon` alongside `dot`/`imageSrc`; `leadingIcon` wins and the others are ignored.");
  } else if (isDev && dot && imageSrc) {
    console.warn("[jenosizeui] <Badge> received both `dot` and `imageSrc`; `imageSrc` wins and `dot` is ignored.");
  }
  if (isDev && (variant === "solid" || variant === "outline") && isUtilityColor(color)) {
    console.warn(
      `[jenosizeui] <Badge> color="${color}" is a categorical color; it is soft-only and unsupported for variant="${variant}". Rendering as \`subtle\`.`
    );
  }
  if (isDev && wrap && truncate) {
    console.warn("[jenosizeui] <Badge> received both `wrap` and `truncate`; they are mutually exclusive — `wrap` wins and `truncate` is ignored.");
  }

  // Leading slots are mutually exclusive — icon > image > dot.
  const leadingKind: LeadingKind = leadingIcon ? "icon" : imageSrc ? "image" : dot ? "dot" : "none";
  const hasLabel = children !== undefined && children !== null && children !== false && children !== "";
  // A leading dot/icon/image with no label (and nothing trailing) collapses to a square
  // chip with uniform padding — the glyph centers instead of inheriting label geometry.
  const slotOnly = leadingKind !== "none" && !hasLabel && !trailingIcon && !onDismiss;
  const isSoft = variant === "subtle" || variant === "modern";
  // The -500 accent tint applies to soft variants; solid/outline inherit badge text color.
  const accent = isSoft ? ACCENT_TEXT[color] : undefined;

  // When wrapping, the leading dot/icon/image and trailing icon/dismiss stay VERTICALLY
  // CENTERED against the whole multi-line badge (plain `items-center`) — pinning them to the
  // first line reads as detached from a tall rounded `pill`.
  const leading =
    leadingKind === "icon" ? (
      <span aria-hidden="true" className={cn("inline-flex shrink-0", accent, GLYPH)}>
        {leadingIcon}
      </span>
    ) : leadingKind === "image" ? (
      // 16px round image (UUI BadgeWithImage / BadgeWithFlag); alt="" = decorative.
      <img src={imageSrc} alt={imageAlt} className="size-4 max-w-none shrink-0 rounded-full" />
    ) : leadingKind === "dot" ? (
      <DotIcon className={accent} />
    ) : null;

  return (
    <span
      className={cn(
        BASE,
        !wrap && "whitespace-nowrap",
        (wrap || truncate) && "min-w-0",
        shapeClasses(shape, size),
        rootClasses(color, variant),
        slotOnly ? SLOT_ONLY_PAD[size] : badgeGeometry(shape, size, leadingKind, !!onDismiss, !!trailingIcon),
        TEXT_SIZE[size],
        className
      )}
      {...rest}
    >
      {leading}
      {hasLabel && (wrap || truncate) ? <span className={cn("min-w-0", truncate && !wrap && "truncate")}>{children}</span> : children}
      {trailingIcon ? (
        <span aria-hidden="true" className={cn("inline-flex shrink-0", accent, GLYPH)}>
          {trailingIcon}
        </span>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={onDismiss}
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center justify-center p-0.5",
            shape === "pill" ? "rounded-full" : "rounded-[3px]",
            // UUI BadgeWithButton: 100ms linear motion + a plain CSS focus outline
            // (2px, no offset) — no pressed/active restyle.
            "outline-ring transition duration-100 ease-linear focus-visible:outline-2",
            isSoft ? DISMISS_TINT[color] : "text-current hover:bg-current/10",
            GLYPH
          )}
        >
          <XIcon strokeWidth={3} />
        </button>
      ) : null}
    </span>
  );
}

export * from "./BadgeGroup";
