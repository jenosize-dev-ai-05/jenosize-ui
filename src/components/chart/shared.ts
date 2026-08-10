/**
 * Every Tailwind class map AND every recharts prop constant the family shares.
 *
 * Values were read off `.refs/untitledui-react/components/application/charts/` and re-expressed on
 * our semantic roles. Structure follows `avatar/shared.ts` / `calendar/shared.ts`.
 *
 * **This file holds the recharts PROP OBJECTS, not just classes.** The reference repeats the same
 * `axisLine={false} tickLine={false} interval="preserveStartEnd"` on ten axes; one `AXIS` const
 * spread into each is what stops the ninth from drifting. It must not import recharts
 * (`primitives.ts` alone does), so the constants are typed structurally.
 *
 * Four substitutions from the reference are deliberate and are NOT 1:1:
 *
 * | reference | ours | why |
 * |---|---|---|
 * | tick text inherits `text-tertiary` | `text-quaternary` | the ~30-site named axis-label role; the reference just leans on inheritance |
 * | tooltip title `text-white` | `text-fg-white` | `fg-*` is the non-text foreground family; `text-white` is not a role here |
 * | legend swatch `ring-black/10` | `ring-secondary_alt` | `black/10` is a raw colour; `secondary_alt` is the library's alpha hairline for "over an unknown backdrop" |
 * | activeDot `stroke-utility-brand-600` on EVERY series | `stroke="currentColor"` under the series' colour class | the reference hardcodes brand on all three series — a bug at >1 series (see `DOT`/`ACTIVE_DOT` below for why the stroke must be an explicit prop) |
 */

import { cn } from "../../lib/cn";

import type { ChartSize, PieDonut } from "./types";

/** The chart root. `text-tertiary` is the inherited default; the `.recharts-text` cap is the reference's. */
export const CHART_ROOT = "text-tertiary [&_.recharts-text]:text-xs";

/** The polar root — the reference adds a weight and a grid colour hook on top of the cartesian one. */
export const POLAR_ROOT = "font-medium text-tertiary [&_.recharts-polar-grid]:text-utility-neutral-100 [&_.recharts-text]:text-xs";

/**
 * Margins. The reference varies these by breakpoint via a `useBreakpoint("lg")` hook we deliberately
 * do not have — a JS media query would desync from the pixel gate. Desktop values only; CSS handles
 * the rest.
 */
export const MARGIN = {
  line: { left: 5, right: 5, top: 12, bottom: 16 },
  bar: { left: 4, right: 0, top: 12, bottom: 18 },
  /** `bars` layout needs room for the category labels down the left edge. */
  barsLayout: { left: 12, right: 8, top: 12, bottom: 8 },
  /** Pie and Radial draw nothing outside the arc, so their box IS the disc. */
  polar: { left: 0, right: 0, top: 0, bottom: 0 },
  /**
   * The radar's is NOT `polar`, and the asymmetry is the whole point: **this margin IS the band its
   * spoke labels are painted in**, so it is half a text width to the sides and half a line height
   * above and below.
   *
   * Recharts derives the radius as `outerRadius × min(width − left − right, height − top − bottom) / 2`,
   * so pairing this with `outerRadius="100%"` makes the constraint exact — the ring grows until the
   * labels touch the box and stops. The previous pairing (a zero margin and a `72%` guess) got both
   * ends wrong at once: 45px of dead space above and below at a wide size, and clipped labels
   * ("Coverage" → "Cove") the moment a side legend narrowed the plot, because a percentage of
   * `min(w, h)` cannot know how wide a word is.
   *
   * The numbers are measured, not guessed: an angle tick is anchored `POLAR_ANGLE_TICK_SIZE` (17px)
   * outside the ring, and the widest label in the demos ("Coverage") is 56px × 15px, so 32 ends
   * clears a label with a little air. **The sides do NOT carry that same 17px**, which is why they
   * are 64 and not 73: a wide radar is bound by its HEIGHT, so the side band is never the binding
   * constraint there, and in a NARROW one every pixel of side margin comes straight off the radius
   * (a 147px-wide plot is already down to r≈10). **They are a band, not a guarantee** — SVG text
   * does not wrap, so a spoke label materially longer than that, in a plot materially narrower than
   * a card, will still run past the edge. Nothing short of measuring the text can fix that, and the
   * radius has to be decided before there is a tick to measure.
   */
  radar: { left: 64, right: 64, top: 32, bottom: 32 },
} as const;

/** Spread into every `<XAxis>`/`<YAxis>`. One const is what stops the ninth axis drifting. */
export const AXIS = {
  fill: "currentColor",
  axisLine: false,
  tickLine: false,
  interval: "preserveStartEnd",
} as const;

/** Line/area only — keeps the first and last point off the plot edge. */
export const X_AXIS_PADDING = { left: 10, right: 10 } as const;

/** The named axis-label role. The reference just inherits `text-tertiary`; we file it properly. */
export const AXIS_TICK = "text-quaternary";

/** An axis TITLE (`xLabel`/`yLabel`), not a tick. */
export const AXIS_LABEL = "text-xs! font-medium";

/** Horizontal rules only, matching the reference. */
export const GRID = "text-utility-neutral-100";

/** The zero baseline, drawn only when the value domain crosses zero. */
export const ZERO_LINE = "text-utility-neutral-300";

/** The rule between two bands of a banded category axis. */
export const BAND_SEPARATOR = "text-utility-neutral-200";

/** The hover cursor: a brand rule under a line/area, a neutral wash under a bar. */
export const TOOLTIP_CURSOR = {
  line: { className: "stroke-utility-brand-600 stroke-2" },
  bar: { className: "fill-utility-neutral-200/20" },
} as const;

/**
 * Where the band sits relative to its own stroke — the `band` prop's ONE table.
 *
 * `detached` is the reference's clip hack, ported verbatim and **not decoration**:
 * `translate-y-1.5` pushes the fill 6px DOWN, which opens the hairline gap under the line, and
 * `clip-path: inset(0 0 6px 0)` takes the same 6px back off the bottom so the shifted fill lands on
 * the axis rule instead of overhanging it. It looks like a hack because it is one — the two halves
 * are one decision and neither works alone.
 *
 * `flush` is the absence of it: the fill meets its stroke with no seam, which is what a stack wants
 * (a 6px gap per member reads as a gap in the DATA) and what a single dense series wants.
 */
export const AREA_BAND = {
  detached: "[&_.recharts-area-area]:translate-y-1.5 [&_.recharts-area-area]:[clip-path:inset(0_0_6px_0)]",
  flush: "",
} as const;

/** The reference's gradient fill opacity. A `solid` fill uses 1 and a flatter alpha instead. */
export const AREA_FILL_OPACITY = 0.1;
/** A `fill="solid"` area — opaque enough to read as a band, sheer enough to stack. */
export const AREA_SOLID_OPACITY = 0.25;
/** The gradient's own stops, top → bottom. */
export const AREA_GRADIENT_STOPS = { from: 0.7, to: 0, fromOffset: "5%", toOffset: "95%" } as const;

/*
 * A real DASH — the one place we depart from the reference's chart vocabulary on purpose. UUI ships
 * `"0.1 8"` + `round`, which is a 2px DOT every 8.1px: legible there because it marks ONE secondary
 * series against a solid primary, and the contrast carries the meaning. Ours is per chart (see
 * `LineChartProps.dashed`), so at 2+ series EVERY line becomes that scatter, in near-identical brand
 * hues — the run stops reading as a line at all. A `6 4` butt-cap dash reads as one line at a glance
 * and makes the prop name true.
 */
export const LINE_DASH = { strokeDasharray: "6 4", strokeLinecap: "butt" } as const;

/**
 * **Every dot in the family — one recipe, one size knob.** A white disc ringed in the SERIES' colour,
 * used at rest (LineChart `dots`) and on hover (line / area / radar `activeDot`).
 *
 * `stroke: "currentColor"` is load-bearing and is the whole reason this is a function rather than an
 * inline object at each call site: recharts hard-codes `stroke: '#fff'` on the active dot
 * (`component/ActivePoints.js`, the SAME module Line, Area and Radar all render through) and an SVG
 * presentation attribute is only overridden by a real CSS *declaration*. The `text-utility-*` class
 * sets `color`, not `stroke`, so without this the ring stays white — a white disc with a white ring,
 * which reads as a HOLE punched in the plot, not a dot. (The `fill` needs no such escape:
 * `fill-bg-primary` IS a declaration, so it beats recharts' `fill` attribute on its own.)
 *
 * `strokeDasharray: "none"` is the second escape, and it is `dashed`-only: recharts renders the
 * resting dots through `<Dots baseProps={svgPropertiesNoEvents(lineProps)}>` (`cartesian/Line.js` →
 * `component/Dots.js`), so EVERY svg prop on the `<Line>` — `LINE_DASH` included — is spread onto the
 * dot's `<circle>` first, and our object only overrides the keys it names. Unset, a dashed series
 * draws its dots as broken arcs: the ring is a 2πr stroke, so a `6 4` pattern chops it into two
 * hooks. A dot marks ONE point and is never a run, so it is never dashed. (The active dot is built by
 * `component/ActivePoints.js`, which does NOT inherit from the line — this is belt-and-braces there,
 * and keeping it in the one recipe is worth more than splitting them.)
 *
 * It lives here, not in `Cartesian.tsx`, because a copy there is a copy RadarChart cannot see — which
 * is exactly how the polar family shipped the white-ring bug the cartesian one had already fixed.
 */
export const DOT_SIZE = { r: 3, activeR: 4, strokeWidth: 2 } as const;

const dot = (color: string | undefined, r: number) => ({
  className: cn("fill-bg-primary", color),
  stroke: "currentColor",
  strokeDasharray: "none",
  strokeWidth: DOT_SIZE.strokeWidth,
  r,
});

/** The resting dot at every point (`dots`). */
export const DOT = (color: string | undefined) => dot(color, DOT_SIZE.r);

/** The hovered point's dot — one step larger. */
export const ACTIVE_DOT = (color: string | undefined) => dot(color, DOT_SIZE.activeR);

/**
 * Every mark carries this. No prop, no exception — a mount animation is what would flake the pixel gate.
 *
 * **The `<Tooltip>` carries it too, and there it means something different: recharts does not own the
 * tooltip's motion, WE do** (`TOOLTIP_FOLLOW` below). It is not a decision to have no motion — the
 * glide from one x-position to the next is kept, and is the whole reason the readout reads as one
 * object moving rather than four tooltips blinking.
 *
 * What recharts cannot do is have that glide WITHOUT a broken first frame. Its wrapper stays MOUNTED
 * at `translate(0, 0)` while inactive, hidden by `visibility`, and on activation it flips to visible,
 * moves to the cursor, AND gets `transition: transform 400ms` — all in the same style recalculation
 * (`component/TooltipBoundingBox.js`). The pointer is therefore never where the readout starts: it
 * flies in from the plot's top-left corner and catches up 400ms later. There is no prop for "skip the
 * first transition" (`isAnimationActive` is all-or-nothing), so the ownership moves: recharts is told
 * never to transition, and `TOOLTIP_FOLLOW` is applied by us one recalculation AFTER the appearance.
 */
export const NO_ANIMATION = { isAnimationActive: false } as const;

/**
 * How the tooltip FOLLOWS the pointer once it is on screen — recharts' own default value
 * (`defaultTooltipProps.animationDuration` / `animationEasing`), so the glide is unchanged from what
 * the engine used to apply; only WHEN it is applied moved. See `NO_ANIMATION` for why.
 *
 * It is an inline style, not a class, because the element it lands on is recharts' wrapper — not ours.
 * A class would not survive: the wrapper's `className` is recomputed from its own position on every
 * move (`recharts-tooltip-wrapper-right`, `-bottom`, …), so React rewrites the attribute and anything
 * we added to `classList` is wiped mid-glide. `style.transition` is the one channel React never
 * touches here, precisely BECAUSE `NO_ANIMATION` leaves recharts' own `transition` undefined at every
 * render — so there is no value for its style diff to write back over ours.
 *
 * `transform` and nothing else: `all` would drag `visibility` into the transition, which is what hides
 * the tooltip on mouse-out, and a 400ms delay on that reads as a readout that refuses to leave.
 */
export const TOOLTIP_FOLLOW = "transform 400ms ease";

/** The reference's desktop bar width. Geometry, not caller choice. */
export const MAX_BAR_SIZE = 32;
/** The cap on the TOPMOST stack member only — one rounded cap per stack, or it reads as floating bars. */
export const BAR_RADIUS = [6, 6, 0, 0] as const;
/** Same cap rotated for `layout="bars"`, where a bar grows to the right. */
export const BAR_RADIUS_HORIZONTAL = [0, 6, 6, 0] as const;

/**
 * Recharts spells upright bars `layout="vertical"`, which reads backwards to every human. ONE table
 * owns that inversion — §4's "the member owns every derived behaviour".
 */
export const BAR_LAYOUT = { columns: "horizontal", bars: "vertical" } as const;

/** POLAR geometry ladders — the reference's own numbers, minus its `xxs` step. */
export const PIE_SIZE: Record<ChartSize, { height: number; outer: number }> = {
  xs: { height: 160, outer: 80 },
  sm: { height: 200, outer: 100 },
  md: { height: 240, outer: 120 },
  lg: { height: 280, outer: 140 },
};

/**
 * The ring band, as the inner radius' fraction of the outer — the ONE table `PieDonut` derives from
 * (§4: the member owns every behaviour derived from it).
 *
 * A RATIO rather than a per-size pixel column because the band has to stay proportional: `size` is a
 * radius ladder, so a fixed band would read as thick at `xs` and hairline at `lg`. `regular` is
 * `0.5`, which reproduces the reference's own `inner` column exactly at every step (40/80 · 50/100 ·
 * 60/120 · 70/140) — that column used to live in `PIE_SIZE` above, and folding it in here is what
 * keeps ONE source for a value two tables could otherwise disagree about.
 *
 * `Math.round` at the call site is not cosmetic: `0.65` has no exact binary form, so `0.65 * 120`
 * lands a hair off 78 and recharts would emit a fractional path.
 */
export const PIE_DONUT: Record<Exclude<PieDonut, false>, number> = {
  thin: 0.65,
  regular: 0.5,
  thick: 0.35,
};

/**
 * The gauge ladder, plus the centre readout's type step and `dy` offsets — the reference tunes all
 * four per size, and a shared value visibly mis-centres the small steps.
 *
 * **`height` is `2 × outer` at every step, exactly like `PIE_SIZE` above.** The reference's own
 * heights ran 24px taller than the gauge at every step (312 for a 264px ring at `md`), and that
 * slack is invisible until something has to sit next to the plot: a legend below it looked ~40px
 * adrift while measuring 8px from the box it was actually placed against. A box that is not the
 * drawing cannot be laid out against, so the box is the drawing. The rings carry no stroke, so
 * touching the edge clips nothing — the same reason a pie has always been able to do this.
 */
export const RADIAL_SIZE: Record<
  ChartSize,
  {
    height: number;
    inner: number;
    outer: number;
    label: string;
    description: string;
    labelDy: string;
    descriptionDy: string;
  }
> = {
  xs: {
    height: 172,
    inner: 52,
    outer: 86,
    label: "text-xl font-semibold",
    description: "text-xs font-medium",
    labelDy: "1.25em",
    descriptionDy: "-1.175em",
  },
  sm: {
    height: 220,
    inner: 61,
    outer: 110,
    label: "text-display-xs font-semibold",
    description: "text-xs font-medium",
    labelDy: "1.15em",
    descriptionDy: "-1.35em",
  },
  md: {
    height: 264,
    inner: 74,
    outer: 132,
    label: "text-display-sm font-semibold",
    description: "text-sm font-medium",
    labelDy: "1.075em",
    descriptionDy: "-1.45em",
  },
  lg: {
    height: 308,
    inner: 84,
    outer: 154,
    label: "text-display-md font-semibold",
    description: "text-sm font-medium",
    labelDy: "1.05em",
    descriptionDy: "-1.5em",
  },
};

/** The neutral ring behind each radial bar. */
export const RADIAL_TRACK = { className: "fill-utility-neutral-100" } as const;

/**
 * The polar hover affordance — and the REASON `RadialChart` passes `cursor={false}`.
 *
 * Recharts' default polar cursor is a full grey `<Sector>` stroke, i.e. a hairline circle drawn
 * right through the gauge on every hover. There is nothing to tune on it: it is neither a token
 * colour nor a shape the design uses, so it is switched off and the affordance moves to the marks
 * themselves — the arc under the pointer keeps its colour, its siblings drop back. (`PieChart`
 * draws no cursor of its own, so it takes only the second half.)
 *
 * ONE const carries BOTH sector families deliberately. A chart renders exactly one of them, so the
 * other selector matches nothing — and that is cheaper than two constants that drift on the dim
 * step. **The two halves are not symmetrical, because the DOM isn't:** a radial sector is the
 * `<path>` itself under a named `…-sectors` group, while a pie sector is a `<g>` wrapper with no
 * classed parent, so the trigger there is `.recharts-pie` (whose only descendants are slices).
 *
 * **`:not(:hover)` rather than a hovered/unhovered PAIR** — two rules on the same property would
 * race on Tailwind's own ordering rather than on source order, and the dim one (two classes) wins
 * over the lift one (one class) on specificity. One rule cannot disagree with itself.
 *
 * A one-ring gauge therefore shows no dim, correctly: there is no sibling to fall back, and the
 * tooltip is already the feedback.
 */
export const POLAR_HOVER = [
  "[&_.recharts-radial-bar-sector]:transition-opacity",
  "[&_.recharts-radial-bar-sectors:hover_.recharts-radial-bar-sector:not(:hover)]:opacity-40",
  "[&_.recharts-pie-sector]:transition-opacity",
  "[&_.recharts-pie:hover_.recharts-pie-sector:not(:hover)]:opacity-40",
].join(" ");

/** The radar's angle-axis tick text. */
export const POLAR_ANGLE_TICK = "fill-utility-neutral-700 text-xs font-medium";
/** The radar's pill-backed radius tick. */
export const POLAR_RADIUS_PILL = "fill-utility-neutral-50 stroke-border-secondary_alt stroke-1";

/**
 * Extra clearance for a SPOKE label, on top of the 8px recharts anchors it at.
 *
 * **This number is set by the radius pill, not by the label.** The radius axis is drawn up the
 * vertical spoke, so its outermost pill is centred on the ring vertex the top spoke label points at
 * — at the engine default the label overlapped that pill by 5.5px ("Speed" sitting on top of "100").
 * Clearing it needs `POLAR_RADIUS_PILL_HEIGHT / 2` plus air, and `MARGIN.radar`'s ends carry that
 * plus a label height. Change one of the three and re-measure the other two.
 *
 * **It is applied VERTICALLY, not radially** — which is why this is a hand-rolled offset in
 * `RadarChart`'s tick rather than recharts' own `tickSize` prop. `tickSize` pushes every label
 * outward along its own spoke, so paying 9px at the top also spends 9px SIDEWAYS, and the side band
 * is exactly what a narrow radar cannot afford: at 147px wide the plot is already down to r≈10, and
 * the side labels ran off the surface. The thing being cleared is a vertical column of pills, so the
 * clearance is vertical too — full at the top spoke, `sin(angle)` of it elsewhere, zero at the sides.
 */
export const POLAR_ANGLE_TICK_LIFT = 9;

/**
 * The radius pill's box. A FIXED height, not a measured one: the tick font is a fixed `text-xs`, so
 * a height derived from `getBBox()` only ever reproduced the font box (14.5px) plus padding — and it
 * made the pill a different size under jsdom, where there is no box to read. Only the WIDTH varies,
 * because "0" and "1,000" genuinely differ; `minWidth` keeps a single digit a circle rather than a
 * squashed pill.
 */
export const POLAR_RADIUS_PILL_HEIGHT = 20;
export const POLAR_RADIUS_PILL_PAD_X = 10;
/** Half the cap height of the 12px tick font — the baseline that puts a DIGIT's optical centre on the ring. */
export const POLAR_RADIUS_PILL_BASELINE = 4;

/**
 * `RadarChart`'s default ring count — the engine's own default is 5, which spends every tick across
 * a RADIUS rather than a full plot height, so the rings landed 32px apart where the cartesian grid
 * sits at 45–56px. 4 opens that to ~43px.
 *
 * **The ring count and the pill values are ONE knob**, and the pills are not free: 4 rings is 3
 * gaps, and 100/3 is not round, so a `[0, 100]` domain reads `0/35/70/100`. That is ARITHMETIC, not
 * the engine — no tick algorithm can quarter a hundred into three. 3 (`0/50/100`) and 5
 * (`0/25/50/75/100`) are the counts that stay round; `gridRings` exists so a caller whose data wants
 * round labels can take one.
 *
 * The count does NOT move the outermost ring, so `MARGIN.radar` and `POLAR_ANGLE_TICK_LIFT` are
 * untouched: the spoke-label clearance those two encode is measured against the OUTER ring only.
 */
export const POLAR_RADIUS_RINGS_DEFAULT = 4;

/**
 * The legend list and its rows. The swatch inherits its colour via `bg-current`.
 *
 * **Neither orientation carries its own offset any more** — the vertical one had `pl-4` and the
 * horizontal one an `-translate-y-2` nudge, both compensating for where recharts' `<Legend>` box
 * happened to land. The frame lays the legend out in flow now (`LEGEND_GAP`), so an offset here
 * would stack on top of a real gap instead of standing in for one.
 */
export const LEGEND = {
  list: "flex flex-wrap",
  horizontal: "flex-row justify-center gap-3",
  vertical: "flex-col items-start gap-1",
  item: "flex items-center gap-2 text-sm text-tertiary",
  swatch: "block size-2 shrink-0 rounded-full bg-current ring-[0.5px] ring-secondary_alt ring-inset",
} as const;

/**
 * The gap between the plot and its legend — the ONE number that answers "how close".
 *
 * Wider beside than below because the two gaps are read differently: a vertical legend is separated
 * from the marks by whitespace alone, while a horizontal one already has the axis ticks (or, on a
 * radar, the spoke labels) sitting between it and the ink.
 */
export const LEGEND_GAP = { vertical: "gap-4", horizontal: "gap-2" } as const;

/**
 * The chart tooltip's LAYOUT — its box, and nothing about its colour.
 *
 * The surface itself now comes from **`src/lib/tooltip-surface.ts`**, the one table `<Tooltip>` reads
 * too. It used to live here as a full class string that merely *promised* (in a comment, in both
 * files) to stay identical to `Tooltip.tsx`'s `POPUP`. Nothing gated that promise: a chart tooltip
 * and a real tooltip never appear in the same screenshot, so the two could drift on any edit with no
 * test, gate or pixel baseline noticing. Sharing the table is what makes them one thing.
 *
 * Padding stays here because it is the chart tooltip's own: `<Tooltip>` derives padding from `size`,
 * and a chart tooltip has no `size` — it is always the compact step.
 */
export const TOOLTIP = {
  layout: "flex flex-col gap-0.5 px-2.5 py-1.5",
  /** The row box. Its `text-*` colour comes from the tone — see `ChartTooltip.tsx`. */
  row: "flex items-center gap-1.5",
} as const;

/** The empty state, centred in the plot box where the chart would have been. */
export const EMPTY = "flex items-center justify-center text-sm text-tertiary";

/** The default value formatter — thousands separators, the reference's own choice. */
export const formatNumber = (value: number): string => value.toLocaleString();
