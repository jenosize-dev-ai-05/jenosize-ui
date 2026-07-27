import * as React from "react";

import { cn } from "../../lib/cn";
import { ACCENT, DISMISS, OUTLINE, SOLID, SUBTLE, type SemanticColor } from "../../lib/color";
import { useHostBadgeRecipe } from "../../lib/host-badge";
import { XIcon } from "../icons";

/** The library's six semantic tones — available in EVERY variant (subtle · solid · outline · modern). */
export type BadgeColor = SemanticColor;
export type BadgeVariant = "subtle" | "solid" | "outline" | "modern";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeShape = "badge" | "pill";

export interface BadgeProps extends Omit<React.ComponentPropsWithoutRef<"span">, "color"> {
  /**
   * Semantic tone — one of the library's six (`neutral`/`brand`/`success`/`warning`/
   * `error`/`info`). Drives fill, text, ring, and dot color, and works in every
   * `variant`. There is no free-form/categorical color (opinionated). @default "neutral"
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
  /** Leading status dot — Untitled UI's constant 8×8 Dot SVG (5px visual circle) at every size, tinted the palette's saturated -500 accent. Ignored if `leading` or `imageSrc` is set. @default false */
  dot?: boolean;
  /** Leading icon (a `ReactNode`); auto-sized (12px), tinted to the -500 accent (subtle/modern), forced `aria-hidden`. With no `children`, the badge becomes an icon-only square chip (Untitled UI's BadgeIcon). */
  leading?: React.ReactNode;
  /** Leading 16px round image (avatar / country flag) — Untitled UI's BadgeWithImage/BadgeWithFlag slot. Ignored if `leading` is set. */
  imageSrc?: string;
  /** Alt text for `imageSrc`. Defaults to `""` (decorative — screen readers announce only the label). */
  imageAlt?: string;
  /** Trailing icon (a `ReactNode`); auto-sized (12px), tinted like `leading`, forced `aria-hidden`. Renders before the dismiss button when both are set. */
  trailing?: React.ReactNode;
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
  /** The label. Keep it short (1–3 words). Omit it with `leading` for an icon-only badge. */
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

// ── Root color recipe ────────────────────────────────────────────────────────
// Every color surface comes from the shared `src/lib/color.ts` config (the single
// source of truth for the 6-tone `color` axis) — Badge no longer re-declares its own
// per-color maps. `subtle` → SUBTLE (soft wash + -700 text + hairline ring), `solid`
// → SOLID (filled + white label, AA-safe), `outline` → OUTLINE (1px border + tone
// text). The leading dot/icon carries the saturated -500 ACCENT on soft variants;
// the dismiss-X uses DISMISS. All four now cover every one of the six tones.

// Untitled UI "modern" type: a neutral chip for every color; the tone survives only on
// the leading dot/icon (see ACCENT). Ring = UUI `ring-primary` — one stop stronger than
// the subtle hairline.
const MODERN_ROOT = "bg-bg text-fg-secondary ring-1 ring-inset ring-border-strong shadow-xs";

function rootClasses(color: BadgeColor, variant: BadgeVariant): string {
  if (variant === "modern") return MODERN_ROOT;
  if (variant === "solid") return SOLID[color];
  if (variant === "outline") return OUTLINE[color];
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
    color = "neutral",
    variant = "subtle",
    shape = "badge",
    size = "md",
    dot = false,
    leading,
    imageSrc,
    imageAlt = "",
    trailing,
    wrap = false,
    truncate = false,
    onDismiss,
    dismissLabel = "Dismiss",
    className,
    children,
    ...rest
  } = props;

  // Inside a HOST control (a Tab strip, a Tag pill) the host is like an <Input> add-on slot for a
  // `seamless` control: the Badge drops its OWN color recipe and adopts the host's badge look. The
  // host supplies the exact recipe string via context (a tab's neutral→brand-soft-active pill; a
  // tag's muted count chip), so only the label (`children`) and layout `className` carry through —
  // color / variant / shape / size / slots are the host recipe's job. `trailing={<Badge>8</Badge>}`
  // then renders the exact host badge with no extra props. See `src/lib/host-badge.tsx`.
  const hostBadgeRecipe = useHostBadgeRecipe();
  if (hostBadgeRecipe) {
    return (
      <span className={cn(hostBadgeRecipe, className)} {...rest}>
        {children}
      </span>
    );
  }

  const isDev = typeof process !== "undefined" && process.env.NODE_ENV !== "production";
  if (isDev && (dot || imageSrc) && leading) {
    console.warn("[jenosizeui] <Badge> received `leading` alongside `dot`/`imageSrc`; `leading` wins and the others are ignored.");
  } else if (isDev && dot && imageSrc) {
    console.warn("[jenosizeui] <Badge> received both `dot` and `imageSrc`; `imageSrc` wins and `dot` is ignored.");
  }
  if (isDev && wrap && truncate) {
    console.warn("[jenosizeui] <Badge> received both `wrap` and `truncate`; they are mutually exclusive — `wrap` wins and `truncate` is ignored.");
  }

  // Leading slots are mutually exclusive — icon > image > dot.
  const leadingKind: LeadingKind = leading ? "icon" : imageSrc ? "image" : dot ? "dot" : "none";
  const hasLabel = children !== undefined && children !== null && children !== false && children !== "";
  // A leading dot/icon/image with no label (and nothing trailing) collapses to a square
  // chip with uniform padding — the glyph centers instead of inheriting label geometry.
  const slotOnly = leadingKind !== "none" && !hasLabel && !trailing && !onDismiss;
  // A badge with NO text label but an accessible name (a dot-only status chip, an icon-only
  // chip) needs a role that PERMITS naming: `aria-label`/`aria-labelledby` is prohibited on a
  // role-less <span> (role=generic — axe `aria-prohibited-attr`), so the name would be dropped
  // and the status announced to nobody. `img` is the minimal role for a graphic-only chip. A
  // labelled badge stays a plain role-less span (a badge is content, not a live region), and an
  // unnamed slot-only chip stays decorative.
  const isNamed = rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;
  const role = rest.role ?? (!hasLabel && isNamed ? "img" : undefined);
  const isSoft = variant === "subtle" || variant === "modern";
  // The -500 accent tint applies to soft variants; solid/outline inherit badge text color.
  const accent = isSoft ? ACCENT[color] : undefined;

  // When wrapping, the leading dot/icon/image and trailing icon/dismiss stay VERTICALLY
  // CENTERED against the whole multi-line badge (plain `items-center`) — pinning them to the
  // first line reads as detached from a tall rounded `pill`.
  const leadingSlot =
    leadingKind === "icon" ? (
      <span aria-hidden="true" className={cn("inline-flex shrink-0", accent, GLYPH)}>
        {leading}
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
        slotOnly ? SLOT_ONLY_PAD[size] : badgeGeometry(shape, size, leadingKind, !!onDismiss, !!trailing),
        TEXT_SIZE[size],
        className
      )}
      {...rest}
      role={role}
    >
      {leadingSlot}
      {hasLabel && (wrap || truncate) ? <span className={cn("min-w-0", truncate && !wrap && "truncate")}>{children}</span> : children}
      {trailing ? (
        <span aria-hidden="true" className={cn("inline-flex shrink-0", accent, GLYPH)}>
          {trailing}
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
            isSoft ? DISMISS[color] : "text-current hover:bg-current/10",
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
