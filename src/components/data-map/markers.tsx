"use client";

/**
 * The marker vocabulary — **R5 §C.3's answer to "the whole shipped pin set is one shape, and it is a
 * text pill."**
 *
 * Seven shapes, one recipe each, and three properties every one of them must have. These are DOM
 * markers, so unlike everything in `paint.ts` they are coloured by **Tailwind classes over semantic
 * roles** — `src/lib/color.ts`'s own tables, not a resolved hex. That is not a shortcut; it is the
 * rule (§7), and the map is only an exception where a WebGL paint property makes a class impossible.
 *
 * ## The three properties, and why each is not optional
 *
 * 1. **Separation from an unknown ground.** A pin sits on a photo, a dark forest, a pale field or
 *    another pin. Measured on the shipped pill: **1.03:1** against its own basemap — invisible. Every
 *    shape here carries a **casing** in the page colour and a real shadow, which is the standard
 *    cartographic answer and costs no hue.
 * 2. **A selected state that is a Z-LIFT, not a growth.** R6 is explicit: growing a marker on
 *    selection moves its anchor, so the thing the reader clicked appears to jump away from the point
 *    it marks. Lifting it — a stronger shadow, a ring, and a higher `z-index` — says "this one" while
 *    the geometry stays honest.
 * 3. **A 44px TARGET under a mark of whatever size.** `25-mobile-and-touch.md`: the visual mark keeps
 *    R6's geometry (visual weight has to encode quantity — a 9px dot is CORRECT for one store), and a
 *    transparent hit area is inflated underneath it. That is the standard separation of mark from
 *    target, it costs nothing visually, and it is the only way a 9px dot is both right and tappable.
 */
import { cn } from "../../lib/cn";
import { ACCENT, FILL, SOLID } from "../../lib/color";

import type { MapMarkerShape } from "./layers";
import type { MapTone } from "./style-colors.generated";

/**
 * The transparent hit area, centred on the mark.
 *
 * 44px is the WCAG 2.5.5 AAA / Apple HIG minimum. `-z-1` keeps it behind the mark so a pointer that
 * lands on the visible pixel still hits the pin itself rather than the pad, which matters for the
 * cursor affordance: the pad has no shape and a `cursor: pointer` over empty space reads as a bug.
 */
const HIT_PAD = "absolute left-1/2 top-1/2 size-11 -translate-x-1/2 -translate-y-1/2 -z-1";

/** The casing every mark wears. See property 1 in the header — measured at 1.03:1 without it. */
const CASING = "ring-2 ring-bg-primary";

/** The lift. A shadow step plus a ring, never a scale — see property 2. */
const SELECTED = "shadow-lg ring-2 ring-focus-ring";

export interface MapMarkerProps {
  readonly shape: MapMarkerShape;
  readonly tone: MapTone;
  /** The pin's own text — a `label` shape shows it, every other shape uses it as the accessible name. */
  readonly name?: string;
  /** `0..1`, already normalised against the layer's own span. `undefined` ⇒ the natural step. */
  readonly scale?: number;
  readonly selected?: boolean;
  /** A caller-composed node, for `shape: "icon"` and `shape: "avatar"`. The caller owns its size AND
   *  its a11y semantics — the slot never `aria-hidden`s it. */
  readonly children?: React.ReactNode;
}

/** The radius ladder a `size` maps onto, matching `paint.ts`'s `SIZE_RANGE` md step so a layer that
 *  crosses the DOM→GL threshold does not visibly change size. */
const DOT_MIN = 8;
const DOT_MAX = 32;

function dotSize(scale: number | undefined): number {
  if (scale === undefined) return 12;
  const clamped = Math.min(1, Math.max(0, scale));
  // Square-rooted, because a circle's AREA is what the eye reads as quantity — a linear radius makes
  // a value twice as large look four times as big. Same curve as `paint.ts`'s GL circle.
  return Math.round(DOT_MIN + (DOT_MAX - DOT_MIN) * Math.sqrt(clamped));
}

/**
 * One mark.
 *
 * Every branch returns the SAME outer element — a relatively-positioned box with the hit pad inside
 * it — so the hit target, the z-lift and the anchor point cannot drift per shape. A shape that
 * rendered its own wrapper is how one of the seven ends up untappable.
 */
export function MapMarker({ shape, tone, name, scale, selected, children }: MapMarkerProps) {
  const size = dotSize(scale);

  const inner = (() => {
    switch (shape) {
      case "dot": {
        return <span className={cn("block rounded-full", FILL[tone], CASING, selected && SELECTED)} style={{ width: size, height: size }} aria-hidden />;
      }
      case "ring": {
        /* A ring reads as "a place" rather than "a thing", which is what a catchment centre or a
         * proposed site is. The hole is the page colour, so it works on any ground.
         *
         * **`ACCENT[tone]` goes on the ring ITSELF, and that is a bug fix.** The tone class used to
         * sit on an `sr-only` CHILD while the border read `currentColor` — and a child cannot set its
         * parent's colour, so the ring painted in whatever text colour it happened to inherit. On a
         * map that is the container's colour; in the reference appendix it came out near-black. One of
         * the seven shapes was not taking its `tone` at all, and the old hand-rolled swatch row hid it
         * by hard-coding the brand colour instead of rendering this component.
         *
         * The `sr-only` span is gone with it: the shape is `aria-hidden` like every other mark, and
         * the accessible name comes from the wrapping button in `dom-markers.tsx`. */
        return (
          <span
            className={cn("block rounded-full bg-primary", ACCENT[tone], CASING, selected && SELECTED)}
            style={{ width: size, height: size, borderWidth: Math.max(3, size / 4), borderStyle: "solid", borderColor: "currentColor" }}
            aria-hidden
          />
        );
      }
      case "teardrop": {
        /* The classic map pin: a circle whose bottom is drawn to a point, so the ANCHOR is the tip
         * rather than the centre. That is why the wrapper translates it up by half its height. */
        return (
          <span
            className={cn("block rotate-45 rounded-tl-full rounded-tr-full rounded-br-full", FILL[tone], CASING, selected && SELECTED)}
            style={{ width: size, height: size }}
            aria-hidden
          />
        );
      }
      case "icon":
      case "avatar": {
        return <span className={cn("flex items-center justify-center rounded-full bg-primary p-1 shadow-md", CASING, selected && SELECTED)}>{children}</span>;
      }
      case "label": {
        return (
          <span className={cn("block max-w-40 truncate rounded-full px-2 py-0.5 text-xs font-medium shadow-sm", SOLID[tone], CASING, selected && SELECTED)}>
            {name}
          </span>
        );
      }
      case "pin": {
        /* The default. A filled circle with the tone, a casing, and a shadow — legible at 12px on any
         * ground, and the shape a reader already knows means "one thing is here". */
        return (
          <span
            className={cn("flex items-center justify-center rounded-full shadow-md", FILL[tone], CASING, selected && SELECTED)}
            style={{ width: size + 4, height: size + 4 }}
          >
            <span className="size-1.5 rounded-full bg-fg-white/80" aria-hidden />
          </span>
        );
      }
    }
  })();

  return (
    <span className={cn("relative isolate inline-flex items-center justify-center", selected && "z-10", shape === "teardrop" && "-translate-y-1/2")}>
      <span className={HIT_PAD} aria-hidden />
      {inner}
    </span>
  );
}

/**
 * A cluster bubble — **the mark R5 §C.1–C.2 named as the single most visible defect**: a cluster of 3
 * and a cluster of 300 rendered identically, and that is literally the benchmark's whole look.
 *
 * Encoded **twice, redundantly**: three sizes and three tints, on the choropleth's own ramp
 * (decision 3). Redundant encoding is what makes the reference's clusters pre-attentive — you know
 * "a lot" before you read the number.
 *
 * **The thresholds are data-relative, not absolute.** R6 §2.3: the benchmark's fixed 100/750 conveys
 * nothing at N=40, and the Google convention is to band against the SET. So the caller-facing steps
 * come from the layer's own distribution and this component only renders the band it is handed.
 */
export interface ClusterBubbleProps {
  /** Already formatted for display — the component owns locale, the label only orders words. */
  readonly count: string;
  /** `0 | 1 | 2` — which of the three SIZE bands this cluster falls in. Size only: the tint says which
   *  LAYER the bubble belongs to, not how many marks are in it (see `BUBBLE_FILL`). */
  readonly band: 0 | 1 | 2;
  /** The layer's dominant tone — what gives the bubble its hue. */
  readonly tone: MapTone;
  readonly label: string;
  readonly onClick?: () => void;
}

/** The three sizes. Matched to `paint.ts`'s `CLUSTER_RADII` (×2, since those are radii) so a layer
 *  that crosses the DOM→GL threshold does not visibly resize. */
const BUBBLE = [36, 44, 56] as const;

/**
 * The bubble's fill and its label, in the LAYER'S OWN HUE — **one table, both renderers.**
 *
 * ## Two things changed here, and both were shipped defects
 *
 * **The foreground is no longer a constant.** This read `bg-utility-brand-{300,500,700}` against a
 * white label, on the reasoning that every band was a mid-to-deep stop. `utility-*` INVERTS between
 * themes and `text-fg-white` does not, so in dark the top band resolved to `#d6bbfb` and its count
 * measured **1.70:1**. Across the six hues a cluster can actually take, the same pairing failed
 * **22 of 36** hue × band × mode cells. The general rule: **never pair a theme-CONSTANT foreground
 * with a token that inverts.**
 *
 * **The tint encodes IDENTITY, not count.** Stepping it by count was measured impossible — only
 * stops 50–300 clear 4.5 for every hue in both themes, and that is exactly where `amber` and `green`
 * bunch, so no three-stop ladder is both readable and separable. The count is still carried twice:
 * printed on the bubble, and in `BUBBLE`'s three diameters. `gen-map-style.mjs`'s `CLUSTER_BAND_STOP`
 * holds the whole table to `CLUSTER_LABEL_MIN`, so this cannot regress silently again.
 *
 * **Classes, keyed by the same tone `paint.ts` resolves to hex.** §7: a DOM mark can reach a class,
 * so it must — and the two renderers MUST agree, because a layer crossing the ~300-point threshold
 * would otherwise visibly change colour. `markers.test.ts` is what proves they still do.
 */
export const BUBBLE_FILL: Record<MapTone, string> = {
  neutral: "bg-utility-neutral-200 text-primary",
  brand: "bg-utility-brand-200 text-primary",
  success: "bg-utility-green-200 text-primary",
  warning: "bg-utility-amber-200 text-primary",
  error: "bg-utility-red-200 text-primary",
  info: "bg-utility-blue-200 text-primary",
};

/**
 * The bubble's own boundary, and it is load-bearing rather than decoration.
 *
 * `CASING` is the PAGE colour — the cartographic answer to an unknown ground — which is exactly what
 * makes a pale fill disappear on a pale basemap: the `-200` stop measures as little as **1.21:1**
 * against `bg-primary`. So the fill is not what makes the mark visible; this hairline is.
 * `border-strong` is the house's emphatic edge (2.58 light / 2.53 dark against the page, held by
 * `CLUSTER_EDGE_MIN`), and a `border` rather than a second `ring` because the two would collapse into
 * one tailwind-merge group. Box-sizing is `border-box`, so it costs the bubble no diameter.
 */
const BUBBLE_EDGE = "border border-strong";

export function ClusterBubble({ count, band, tone, label, onClick }: ClusterBubbleProps) {
  const size = BUBBLE[band];
  return (
    <button
      type="button"
      // Already ≥ 44px at every band except the smallest, which the pad covers. A cluster is the one
      // mark where the TARGET and the mark nearly coincide, because it is the thing a finger aims at.
      className={cn(
        "relative flex items-center justify-center rounded-full text-xs font-semibold tabular-nums shadow-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        BUBBLE_FILL[tone],
        BUBBLE_EDGE,
        CASING
      )}
      style={{ width: size, height: size }}
      aria-label={label}
      onClick={onClick}
    >
      <span className={HIT_PAD} aria-hidden />
      {count}
    </button>
  );
}

/** Which band a count falls in, against the SET rather than an absolute ladder. Exported so the
 *  legend and the marker cannot disagree about where a band starts. */
export function clusterBand(count: number, largest: number): 0 | 1 | 2 {
  if (largest <= 1) return 0;
  // Log-scaled, because cluster counts are heavy-tailed: on a linear split of a set whose largest is
  // 4,000, every bubble under 1,300 lands in band 0 and the encoding says nothing.
  const position = Math.log(count) / Math.log(largest);
  if (position < 0.5) return 0;
  if (position < 0.8) return 1;
  return 2;
}
