import * as React from "react";

import { cn } from "../../lib/cn";
import { FILL, SOLID, type SemanticColor } from "../../lib/color";
import { SEAMLESS_DOT } from "../../lib/seamless";

/* -------------------------------------------------------------------------- */
/*  Indicator — the small corner/status marker family, in ONE primitive.       */
/*                                                                             */
/*  Three orthogonal knobs (NOT four hard-wired modes):                         */
/*    • content — `count` (numeric badge) · `icon` (a glyph) · none (a dot).    */
/*    • shape   — `round` (default) or `scalloped` (Untitled UI's seal edge).   */
/*    • color   — the fill tone, applied to EVERY content/shape combination.    */
/*                                                                             */
/*  So a "verified" seal is not a mode — it is just                             */
/*    <Indicator shape="scalloped" color="info" icon={<Check/>} />              */
/*  and a company badge is <Indicator color="brand" icon={<Building/>} />.      */
/*                                                                             */
/*  Extra dot-only knobs: `raised` (skeuomorphic gloss), `pulse` (live ring).   */
/*  `bordered` adds a contrast cutout ring. It renders the MARKER only — a host  */
/*  positions it (Avatar's corner slot, a tab's trailing slot) via `className`. */
/* -------------------------------------------------------------------------- */

/** The marker fill tone — the library's shared 6-tone `color` axis. */
export type IndicatorColor = SemanticColor;
/** @deprecated legacy alias of {@link IndicatorColor} — the prop is now `color`. */
export type IndicatorTone = SemanticColor;
export type IndicatorShape = "round" | "scalloped";
export type IndicatorSize = "sm" | "md" | "lg";

// Solid fills — existing semantic roles (online = the dedicated status-online step;
// info = the conventional "verified blue"). One map drives BOTH shapes: `round`
// paints it as a `bg` + `rounded-full`, `scalloped` paints the same `bg` behind a
// flower-shaped CSS mask (below).
/**
 * The fill for a BARE DOT — the shared {@link FILL} with the TWO cells a presence dot must change.
 *
 * `success` is the ONLINE green, not the label-safe solid: a presence dot is recognised by its hue,
 * and the darker stop would change what the dot MEANS. `neutral` is the OFFLINE gray — a hairline
 * stop rather than a solid, because "offline" must read as absent; `FILL`'s `bg-secondary-solid`
 * would render a 6px dot that looks switched ON. `info` needs no override: the seal blue IS `FILL`'s
 * info, for the same reason (nothing is printed on top, so there is no contrast pair to satisfy).
 *
 * Spelled as a spread on purpose. This table and Toast's countdown bar used to be two independent
 * six-row maps that each claimed to be "a status hue carrying no text" — Toast's comment cited THIS
 * one — while disagreeing in exactly these two cells, and no gate could see it. Four rows are now
 * one value; the two that differ say so.
 */
const DOT_FILL: Record<SemanticColor, string> = {
  ...FILL,
  neutral: "bg-border-primary",
  success: "bg-fg-success-secondary",
};

// Standalone box dimensions; a host (Avatar) overrides these via `className`
// (a layout-only size class wins through tailwind-merge) for its finer size ramp.
const DOT_SIZE: Record<IndicatorSize, string> = { sm: "size-2", md: "size-2.5", lg: "size-3" };
const BOX_SIZE: Record<IndicatorSize, string> = { sm: "size-3.5", md: "size-4", lg: "size-5" };
// A one-digit count is a clean square (a host's `size-N` className overrides it with no
// width leak); multi-digit grows into a pill (min-width floor + horizontal padding).
const COUNT_SQUARE: Record<IndicatorSize, string> = { sm: "size-4", md: "size-[1.125rem]", lg: "size-5" };
const COUNT_PILL: Record<IndicatorSize, string> = { sm: "h-4 min-w-4 px-1", md: "h-[1.125rem] min-w-[1.125rem] px-1", lg: "h-5 min-w-5 px-1" };
const COUNT_TEXT: Record<IndicatorSize, string> = { sm: "text-2xs", md: "text-xs", lg: "text-sm" };

// Contrast cutout painted in the page background so the marker reads on any
// surface (a busy photo, a colored tab). Off by default (a plain surface needs none).
const RING = "ring-[1.5px] ring-bg-primary";

// The icon glyph renders at a fraction of the box so every icon marker (a verified
// check, a company mark, an arbitrary glyph) is the same relative size regardless of
// the source SVG's own viewBox. Images fill the box (a logo). The fraction is
// shape-aware: a scalloped seal's usable inner area is smaller than the round box,
// so its glyph stays a touch smaller to clear the flower's bumps.
const ICON_GLYPH = "text-fg-white [&_img]:size-full [&_img]:object-cover";
const ICON_GLYPH_SIZE: Record<IndicatorShape, string> = { round: "[&_svg]:size-[68%]", scalloped: "[&_svg]:size-[58%]" };

/** Untitled UI's exact VerifiedTick outline — a scalloped 10×10 "flower". Used as a
 *  CSS mask so the tone fill is clipped into that shape (the `scalloped` edge). */
const SCALLOP_PATH =
  "M7.72237 1.77098C7.81734 2.00068 7.99965 2.18326 8.2292 2.27858L9.03413 2.61199C9.26384 2.70714 9.44635 2.88965 9.5415 3.11936C9.63665 3.34908 9.63665 3.60718 9.5415 3.83689L9.20833 4.64125C9.11313 4.87106 9.113 5.12943 9.20863 5.35913L9.54122 6.16325C9.58839 6.27702 9.61268 6.39897 9.6127 6.52214C9.61272 6.6453 9.58847 6.76726 9.54134 6.88105C9.4942 6.99484 9.42511 7.09823 9.33801 7.18531C9.2509 7.27238 9.14749 7.34144 9.03369 7.38854L8.22934 7.72171C7.99964 7.81669 7.81706 7.99899 7.72174 8.22855L7.38833 9.03348C7.29318 9.26319 7.11067 9.4457 6.88096 9.54085C6.65124 9.636 6.39314 9.636 6.16343 9.54085L5.35907 9.20767C5.12935 9.11276 4.87134 9.11295 4.64177 9.20821L3.83684 9.54115C3.60725 9.63608 3.34937 9.636 3.11984 9.54092C2.89032 9.44585 2.70791 9.26356 2.6127 9.03409L2.27918 8.22892C2.18421 7.99923 2.0019 7.81665 1.77235 7.72133L0.967421 7.38792C0.737807 7.29281 0.555355 7.11041 0.460169 6.88083C0.364983 6.65125 0.364854 6.39327 0.45981 6.16359L0.792984 5.35924C0.8879 5.12952 0.887707 4.87151 0.792445 4.64193L0.459749 3.83642C0.41258 3.72265 0.388291 3.60069 0.388272 3.47753C0.388252 3.35436 0.412501 3.2324 0.459634 3.11861C0.506767 3.00482 0.57586 2.90144 0.662965 2.81436C0.75007 2.72728 0.853479 2.65822 0.967283 2.61113L1.77164 2.27795C2.00113 2.18306 2.1836 2.00099 2.27899 1.7717L2.6124 0.966768C2.70755 0.737054 2.89006 0.554547 3.11978 0.459397C3.34949 0.364246 3.60759 0.364246 3.83731 0.459397L4.64166 0.792571C4.87138 0.887487 5.12939 0.887293 5.35897 0.792031L6.16424 0.459913C6.39392 0.364816 6.65197 0.364836 6.88164 0.459968C7.11131 0.555099 7.29379 0.737554 7.38895 0.967208L7.72247 1.77238L7.72237 1.77098Z";
const SCALLOP_MASK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='${SCALLOP_PATH}' fill='black'/%3E%3C/svg%3E")`;
const scallopStyle: React.CSSProperties = {
  maskImage: SCALLOP_MASK,
  WebkitMaskImage: SCALLOP_MASK,
  maskSize: "100% 100%",
  WebkitMaskSize: "100% 100%",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
};

/** Untitled UI's skeuomorphic presence-dot treatment: three stacked radial white
 *  overlays (faint top sheen, edge rim light, soft upper glow). Pure white alphas —
 *  theme-agnostic, so no token is needed. Applied only when `raised`. */
const DOT_GRADIENTS =
  "radial-gradient(43.75% 43.75% at 50% 28.75%, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.00) 100%), " +
  "radial-gradient(50% 50% at 50% 50%, rgba(255, 255, 255, 0.00) 74.66%, rgba(255, 255, 255, 0.18) 100%), " +
  "radial-gradient(75% 75% at 50% 0%, rgba(255, 255, 255, 0.00) 0%, rgba(255, 255, 255, 0.00) 50%, rgba(255, 255, 255, 0.08) 99%, rgba(255, 255, 255, 0.00) 100%)";

/** The top "reflection" ellipse Untitled UI paints inside a raised presence dot. */
function DotReflection() {
  const id = React.useId();
  return (
    <svg viewBox="0 0 7.2 2.85" fill="none" className="mt-[10%] h-[20%] w-[60%]" aria-hidden="true">
      <path
        d="M7.2 1.83107C7.2 2.84235 5.58823 2.19729 3.6 2.19729C1.61177 2.19729 0 2.84235 0 1.83107C0 0.8198 1.61177 0 3.6 0C5.58823 0 7.2 0.8198 7.2 1.83107Z"
        fill={`url(#${id})`}
        fillOpacity="0.4"
      />
      <defs>
        <linearGradient id={id} x1="3.6" y1="0" x2="3.6" y2="2.4" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0.1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export interface IndicatorProps {
  /** Numeric micro-badge; single digit is a circle, more grow into a pill. Wins over `icon`. */
  count?: number;
  /** Cap for `count` — renders `${max}+` beyond it (e.g. `max={9}` → "9+"). */
  max?: number;
  /** A glyph rendered on the color fill (contrast-tinted, size-normalized). With no `count`/`icon` a plain dot renders. */
  icon?: React.ReactNode;
  /** Edge shape of the marker. `scalloped` is Untitled UI's seal outline (the "verified" look). @default "round" */
  shape?: IndicatorShape;
  /** Marker fill tone — applies to dot, count, AND icon/scalloped. @default per content (dot→neutral, count→error, icon→brand) */
  color?: SemanticColor;
  /** Marker scale. A host may override the exact box via `className`. @default "md" */
  size?: IndicatorSize;
  /** Skeuomorphic gloss + reflection on a `dot` (Untitled UI presence treatment). @default false */
  raised?: boolean;
  /** A pulsing "live / active now" ring behind a `dot`. @default false */
  pulse?: boolean;
  /** Contrast cutout ring, so the marker reads on a busy surface (a photo). @default false */
  bordered?: boolean;
  /**
   * Drop the dot's OWN color and size so it takes the HOST's instead — for a dot that sits inside
   * another control's `leading`/`trailing` slot (a `<Badge>`'s status dot, a row's presence dot). The
   * host already tints its slot per color/variant/state, so the dot follows by plain CSS inheritance:
   * `color` is ignored and the fill becomes the inherited text color at full strength.
   *
   * **Dot content only** — a `count` or an `icon` needs a fill it can print white on, which is
   * exactly what inheriting an arbitrary host color cannot promise, so `seamless` is ignored on both.
   * The size is a flat 6px at every `size` (see `SEAMLESS_DOT`): the badge dot this replaces was a
   * constant 5.5px at every badge size. @default false
   */
  seamless?: boolean;
  /** Accessible name. Omit → the marker is decorative (aria-hidden). */
  label?: string;
  /** Layout/spacing only (corner position + exact box size when hosted), merged via `cn()`. */
  className?: string;
}

export function Indicator(props: IndicatorProps) {
  const { count, max, icon, shape = "round", color, size = "md", raised = false, pulse = false, bordered = false, seamless = false, label, className } = props;

  const isCount = count != null;
  const isIcon = !isCount && icon != null;

  // `seamless` is a DOT affordance: a count/icon prints white on the fill, and an inherited host
  // color carries no contrast promise, so content wins and the request is dropped. Gating here (not
  // at the dot branch below) keeps `tone`/`fill` honest for the content markers.
  const isSeamless = seamless && !isCount && !isIcon;

  // Default fill per content — a plain dot idles neutral, a count is the notification
  // red, an icon marker leans brand. Any `color` (incl. `info`) overrides.
  const tone = color ?? (isCount ? "error" : isIcon ? "brand" : "neutral");

  /*
   * A marker that carries white content takes a fill that can actually hold it.
   *
   * The bar differs by what is printed: a `count` is TEXT (WCAG AA, 4.5:1), a glyph is non-text
   * (1.4.11, 3:1), and a bare dot carries nothing at all. Measured with the contrast gate's own
   * resolver, white on each dot hue: `border-strong` 1.47 · `status-online` 2.76 ·
   * `bg-utility-blue-500` 3.24 · brand 4.96 · warning 5.43 · error 4.83. The label-safe stops in
   * `lib/color.ts` are 7.69 / 5.69 / 4.57.
   *
   * So a count always takes `SOLID`, and a glyph takes it only for the two hues under 3:1. `info`
   * stays on its own token for a glyph: 3.24 clears the non-text bar, and `--color-utility-blue-500` is a
   * deliberate brand mark — recolouring the verified seal to blue-600 would change what it IS.
   *
   * `pnpm contrast` could never see any of this: `PAIRS` tests declared role pairs, and this was a
   * pair COMPOSED across two maps inside a component. And the map itself was a fourth
   * per-component `Record<SemanticColor, string>` — precisely what `lib/color.ts` says it exists to
   * end — which had drifted in exactly the cells carrying a contrast requirement.
   */
  const glyphNeedsSafeFill = isIcon && (tone === "neutral" || tone === "success");
  // A seamless dot takes `bg-current` — the host's inherited text color at full strength — in place
  // of the whole token pair. Its 6px box is the other half of the same recipe and lands on the outer
  // span below; both live in `src/lib/seamless.tsx` because size and fill are one decision.
  const fill = isSeamless ? SEAMLESS_DOT.fill : isCount || glyphNeedsSafeFill ? SOLID[tone] : DOT_FILL[tone];

  const scalloped = shape === "scalloped";
  // A CSS mask does not clip a box-shadow, so `bordered` (a ring) would leak a
  // rectangular halo around a scalloped marker — the seal never carries one anyway.
  const ring = bordered && !scalloped ? RING : "";
  const shapeClass = scalloped ? "" : "rounded-full";
  const shapeStyle = scalloped ? scallopStyle : undefined;
  const sr = label ? <span className="sr-only">{label}</span> : null;

  // COUNT — one digit is a circle; multiple digits grow into a pill (`max` → "N+").
  if (isCount) {
    const display = max != null && count > max ? `${max}+` : String(count);
    const box = display.length > 1 ? COUNT_PILL[size] : COUNT_SQUARE[size];
    return (
      <>
        <span
          aria-hidden="true"
          style={shapeStyle}
          className={cn("inline-flex items-center justify-center rounded-full font-semibold text-fg-white", box, fill, ring, className)}
        >
          <span className={cn("leading-none", COUNT_TEXT[size])}>{display}</span>
        </span>
        {sr}
      </>
    );
  }

  // ICON — a glyph on the tone fill, tinted for contrast and size-normalized.
  if (isIcon) {
    return (
      <>
        <span
          aria-hidden="true"
          style={shapeStyle}
          className={cn(
            "inline-flex items-center justify-center overflow-hidden",
            ICON_GLYPH,
            ICON_GLYPH_SIZE[shape],
            shapeClass,
            BOX_SIZE[size],
            fill,
            ring,
            className
          )}
        >
          {icon}
        </span>
        {sr}
      </>
    );
  }

  // DOT — the default. Always round; `raised` adds the skeuomorphic gloss, `pulse` a live ring.
  return (
    <>
      <span aria-hidden="true" className={cn("relative inline-flex", isSeamless ? SEAMLESS_DOT.box : DOT_SIZE[size], className)}>
        {/* Live "pulse" ring — sized a touch LARGER than the dot (`-inset-[18%]`) so it is a
            visible halo at rest and reads clearly as it pings outward (peak ~2.4× the dot),
            instead of the faint edge-only shimmer a dot-sized ring hidden behind the opaque
            dot would give — but not so large it dominates. */}
        {pulse ? <span aria-hidden="true" className={cn("absolute -inset-[18%] animate-ping rounded-full opacity-60", fill)} /> : null}
        <span style={raised ? { backgroundImage: DOT_GRADIENTS } : undefined} className={cn("relative flex size-full justify-center rounded-full", fill, ring)}>
          {raised ? <DotReflection /> : null}
        </span>
      </span>
      {sr}
    </>
  );
}

Indicator.displayName = "Indicator";
