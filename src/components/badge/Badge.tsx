import * as React from "react";

import { cn } from "../../lib/cn";
import { ACCENT, DISMISS, OUTLINE, SOLID, SUBTLE, type SemanticColor } from "../../lib/color";
import { overflowBounded, overflowClasses, type OverflowMode } from "../../lib/overflow";
import { SEAMLESS_CHIP, SEAMLESS_CHIP_NUM, SEAMLESS_CHIP_PX, SEAMLESS_COLOR } from "../../lib/seamless";
import { Slot } from "../../lib/slot";
import { XIcon } from "../icons";

import { ELEVATION } from "./shared";

/** The library's six semantic tones — available in EVERY variant (subtle · solid · outline). */
export type BadgeColor = SemanticColor;
export type BadgeVariant = "subtle" | "solid" | "outline";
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
   * Fill style: `subtle` soft tinted surface · `solid` filled · `outline` unfilled card
   * (surface + a 1px inset tone hairline + `shadow-xs`) — at `color="neutral"` that is
   * Untitled UI's "modern" chip, which no longer has a variant of its own. @default "subtle"
   */
  variant?: BadgeVariant;
  /** Corner treatment: `badge` rounded chip · `pill` fully rounded (Untitled UI's signature shape). @default "badge" */
  shape?: BadgeShape;
  /** Three fixed sizes (`sm` = text-xs · `md` = text-sm, default · `lg` = text-sm with taller py-1 padding). @default "md" */
  size?: BadgeSize;
  /** Leading status dot — Untitled UI's constant 8×8 Dot SVG (5px visual circle) at every size, tinted the palette's saturated -500 accent. Ignored if `leading` or `imageSrc` is set. @default false */
  dot?: boolean;
  /** Leading icon (a `ReactNode`); auto-sized (12px), tinted to the -500 accent (subtle/outline). The node keeps its own a11y semantics — decorative nodes hide themselves (`docs/slot-policy.md`). With no `children`, the badge becomes an icon-only square chip (Untitled UI's BadgeIcon). */
  leading?: React.ReactNode;
  /** Leading 16px round image (avatar / country flag) — Untitled UI's BadgeWithImage/BadgeWithFlag slot. Ignored if `leading` is set. */
  imageSrc?: string;
  /** Alt text for `imageSrc`. Defaults to `""` (decorative — screen readers announce only the label). */
  imageAlt?: string;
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
  /** The label. Keep it short (1–3 words). Omit it with `leading` for an icon-only badge. */
  children?: React.ReactNode;
  /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
  className?: string;
}

// `whitespace-nowrap` is applied conditionally in the root (a wrapping badge drops it);
// slots stay `items-center` in every mode. `justify-center` is inert until a width floor
// (`MIN_W` / `SEAMLESS_CHIP`) makes the box wider than its content — then it is what centers a
// single digit instead of leaving it against the left padding.
const BASE = "inline-flex items-center justify-center align-middle select-none font-sans font-medium";

// Untitled UI radii: pill = fully rounded; the `color` chip is Tailwind's DEFAULT
// rounded-md (6px = OUR rounded-sm); the lg chip steps up to rounded-lg (8px = OUR
// rounded-md). UUI declares no --radius override, so their stops map one down.
//
// `seamless` is NOT an exception here. It takes the color and the vertical box from the host,
// but the CORNER is the badge's own — it belongs to `shape`, which the caller still picks at
// the call site (like `size`, and for the same reason: inheritance can't hand over a scale).
// A chip that quietly used a tighter radius than the `shape` it was given made the same
// `shape="badge"` render two different corners depending on where it sat, which is exactly the
// drift `shape` exists to prevent. (It used to be `rounded-[3px]`, from UUI's `tags.tsx`.)
function shapeClasses(shape: BadgeShape, size: BadgeSize): string {
  if (shape === "pill") return "rounded-full";
  return size === "lg" ? "rounded-md" : "rounded-sm";
}

// ── Root color recipe ────────────────────────────────────────────────────────
// Every color surface comes from the shared `src/lib/color.ts` config (the single
// source of truth for the 6-tone `color` axis) — Badge no longer re-declares its own
// per-color maps. `subtle` → SUBTLE (soft wash + -700 text + hairline ring), `solid`
// → SOLID (filled + white label, AA-safe), `outline` → OUTLINE (surface card + tone
// hairline + -700 text). The leading dot/icon carries the saturated -500 ACCENT on the
// two unfilled variants; the dismiss-X uses DISMISS. All three cover every one of the
// six tones.
//
// There is no separate `modern` variant (removed 2026-08-01). UUI's "modern" chip is
// `<Badge variant="outline">` at the default neutral tone — same surface, same
// gray-300 hairline, same shadow — so the look survives without a fourth variant whose
// `color` prop was inert on the box.

// Elevation is a FAMILY-WIDE constant, not a per-variant one — see `ELEVATION` in
// `./shared.ts` (shared with BadgeGroup) for the full rationale. `seamless` opts out.

function rootClasses(color: BadgeColor, variant: BadgeVariant): string {
  if (variant === "solid") return SOLID[color];
  if (variant === "outline") return OUTLINE[color];
  return SUBTLE[color];
}

// `seamless` — the host dictates the color AND the vertical box. Both recipes live in
// `src/lib/seamless.tsx` (Mechanism A: `SEAMLESS_COLOR` + `SEAMLESS_CHIP`), next to the box-strip
// recipe Button/Select use, so the affordance is readable in one place. The chip keeps its OWN
// horizontal scale (the caller picks `size`/`shape`) but gives up `py-*`: it sits in the host's
// line, so a chip taller than that line makes ITSELF set the host's height — which is exactly how a
// count pushed a `<Tag>` 2–4px past its plain siblings.

// ── Slot-aware geometry (Untitled UI padding, sm/md/lg) ──────────────────────
// A leading dot/icon/image tightens the left; a trailing icon or dismiss button
// tightens the right. `pill` mirrors UUI's `pill-color`; `badge` its `color` chip.
type LeadingKind = "none" | "dot" | "icon" | "image";
type Geo = { pl: string; pr: string; gap: string };

const PY: Record<BadgeSize, string> = { sm: "py-0.5", md: "py-0.5", lg: "py-1" };

// "At least square" floor — one value per size, each equal to that size's own HEIGHT
// (line-height + 2·PY): sm 18+4, md 20+4, lg 20+8. A one-character badge is otherwise a portrait
// sliver, because the horizontal padding is smaller than the vertical line box (a `5` measured
// 19.2×22 before this). A house deviation: UUI floors nothing, so their single digits are narrow.
// The root pairs it with `justify-center` (in BASE) — without that the digit hugs the left edge as
// soon as the floor bites. `slotOnly` chips are already square via uniform padding and take NO
// floor: an 8px dot at `sm` is 18×18, and a 22px floor would turn it landscape.
const MIN_W: Record<BadgeSize, string> = { sm: "min-w-5.5", md: "min-w-6", lg: "min-w-7" };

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
// center instead of inheriting the asymmetric label geometry. A `seamless` one keeps only the
// HORIZONTAL half — its height comes from `SEAMLESS_CHIP`, like every other in-host chip.
const SLOT_ONLY_PAD: Record<BadgeSize, string> = { sm: "p-1.25", md: "p-1.5", lg: "p-2" };
const SLOT_ONLY_PX: Record<BadgeSize, string> = { sm: "px-1.25", md: "px-1.5", lg: "px-2" };

function slotOnlyGeometry(size: BadgeSize, seamless: boolean): string {
  return seamless ? SLOT_ONLY_PX[size] : SLOT_ONLY_PAD[size];
}

function badgeGeometry(shape: BadgeShape, size: BadgeSize, leading: LeadingKind, dismiss: boolean, trailing: boolean, seamless: boolean): string {
  // A bare `seamless` chip in `badge` shape is UUI's TAG count span, which is a step tighter than a
  // standalone badge (`SEAMLESS_CHIP_PX`). In `pill` shape it is UUI's TAB count badge instead — a
  // real `pill-color` Badge — so that row keeps `GEO_BASE`, which already matches it exactly. Only
  // the slot-less base row moves: a chip carrying a dot/icon still wants the roomier slot geometry
  // (and UUI's count span never has one), so `GEO_LEADING`/`GEO_TRAILING` win below as before.
  const base = seamless && shape === "badge" ? { pl: SEAMLESS_CHIP_PX[size], pr: SEAMLESS_CHIP_PX[size] } : GEO_BASE[shape][size];
  const lead = leading === "none" ? null : GEO_LEADING[shape][leading][size];
  const trail = trailing ? GEO_TRAILING[shape][size] : null;
  const pl = (lead ?? trail ?? base).pl;
  const pr = dismiss ? GEO_DISMISS_PR[shape][size] : (trail ?? lead ?? base).pr;
  const gap = lead ? lead.gap : trail ? trail.gap : dismiss ? "gap-0.5" : "";
  // The vertical axis is the ONE thing `seamless` takes from the host: no `py-*` (the floor comes
  // from `badgeFloor` below). The gap stays the badge's own at every size.
  const vertical = seamless ? SEAMLESS_CHIP_NUM : PY[size];
  return cn(vertical, pl, pr, gap);
}

/**
 * The width/height floor, in ONE place so it can't collide with the `min-w-0` a bounded badge needs.
 * `bounded` (any `overflow` but `visible`) opts out entirely: that badge exists to shrink inside a
 * `max-w-*` parent, and since both land in the same `cn()` a floor would simply out-merge `min-w-0`.
 */
function badgeFloor(size: BadgeSize, seamless: boolean, slotOnly: boolean, bounded: boolean): string | false {
  if (bounded) return false;
  if (seamless) return SEAMLESS_CHIP[size]; // the host's line box, squared
  return slotOnly ? false : MIN_W[size]; // uniform padding already squares a slot-only chip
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
    overflow = "visible",
    seamless = false,
    onDismiss,
    dismissLabel = "Dismiss",
    className,
    children,
    ...rest
  } = props;

  const isDev = typeof process !== "undefined" && process.env.NODE_ENV !== "production";
  // Same shape as `warnSeamlessFieldChrome`: a dev-only note for the props `seamless` silently
  // drops, so a caller never wonders why `color="success"` did nothing inside a tab.
  if (isDev && seamless && (props.color !== undefined || props.variant !== undefined)) {
    console.warn("[jenosizeui] <Badge seamless> takes its color from the host — `color`/`variant` are ignored.");
  }
  if (isDev && (dot || imageSrc) && leading) {
    console.warn("[jenosizeui] <Badge> received `leading` alongside `dot`/`imageSrc`; `leading` wins and the others are ignored.");
  } else if (isDev && dot && imageSrc) {
    console.warn("[jenosizeui] <Badge> received both `dot` and `imageSrc`; `imageSrc` wins and `dot` is ignored.");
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
  // `seamless` has no tone of its own, so the dot/icon/dismiss glyphs inherit the host color too
  // (no -500 ACCENT tint, which only makes sense against a token-paired soft wash).
  const isSoft = !seamless && variant !== "solid";
  // The -500 accent tint applies to the unfilled variants (subtle/outline — both sit on a
  // light surface); `solid` inherits the badge's own white-on-fill text color instead.
  const accent = isSoft ? ACCENT[color] : undefined;

  const ovf = overflowClasses(overflow);
  const bounded = overflowBounded(overflow);

  // When wrapping, the leading dot/icon/image and trailing icon/dismiss stay VERTICALLY
  // CENTERED against the whole multi-line badge (plain `items-center`) — pinning them to the
  // first line reads as detached from a tall rounded `pill`.
  const leadingSlot =
    leadingKind === "icon" ? (
      // The caller's node — no blanket `aria-hidden` (docs/slot-policy.md). The `dot` below IS the
      // badge's own glyph (an 8×8 svg it authors), so it stays decorative.
      <Slot className={cn(accent, GLYPH)}>{leading}</Slot>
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
        ovf.root,
        shapeClasses(shape, size),
        seamless ? SEAMLESS_COLOR : cn(rootClasses(color, variant), ELEVATION),
        slotOnly ? slotOnlyGeometry(size, seamless) : badgeGeometry(shape, size, leadingKind, !!onDismiss, !!trailing, seamless),
        badgeFloor(size, seamless, slotOnly, bounded),
        TEXT_SIZE[size],
        className
      )}
      {...rest}
      role={role}
    >
      {leadingSlot}
      {hasLabel && bounded ? <span className={ovf.label}>{children}</span> : children}
      {trailing ? <Slot className={cn(accent, GLYPH)}>{trailing}</Slot> : null}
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
