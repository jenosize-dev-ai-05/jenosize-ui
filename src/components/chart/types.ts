/**
 * The public type surface for the chart family. No JSX, no recharts — `primitives.ts` alone names
 * the engine, and nothing in here leaks its vocabulary.
 *
 * **This surface is frozen at phase 1.** The six components consume it; they do not extend it. If a
 * component needs a field that is not here, it comes back to this file and the change is deliberate.
 */

/* Re-exported so this file stays the six components' ONE type surface (they import from here, never
 * from `src/lib`). It is deliberately absent from `src/index.ts`'s explicit chart-type list: callers
 * reach the union through `components/tooltip/Tooltip`, the public face of it, and a second export of
 * the same name would make the root barrel ambiguous. */
import type { TooltipTone } from "../../lib/tooltip-surface";

export type { TooltipTone } from "../../lib/tooltip-surface";

/**
 * A series' colour — a closed set over the six hues `theme.css` actually declares
 * (neutral · brand · red · amber · green · blue). Never a hex, never a class string, never a ramp
 * stop: an UNDECLARED token emits no class at all — no warning, no error, no gate — so an open
 * string here would paint nothing and look like a rendering bug.
 */
export type ChartColor = "brand" | "blue" | "green" | "amber" | "red" | "neutral";

/**
 * How series with no explicit `color` are coloured.
 *
 * - `brand` — the monochrome brand ramp. Correct for ORDINAL series (this year / last year /
 *   forecast), where a hue would imply a category that isn't there.
 * - `categorical` — six distinct hues, for series that genuinely are separate categories.
 *
 * @default "brand"
 */
export type ChartPalette = "brand" | "categorical";

/**
 * One plotted series.
 *
 * `key` must name a column of `data` — the generic is threaded from the sibling `data` prop with
 * `NoInfer`, the same guarantee `value`↔`options` gives every list control. A widened annotation on
 * `data` degrades `key` to `string`; that is what `Chart.test-d.tsx` pins.
 */
export interface ChartSeries<T> {
  /** The column of `data` this series plots. */
  key: keyof T & string;
  /** The name shown in the legend, the tooltip and the screen-reader table. */
  label: string;
  /** Overrides `palette` for this series only. */
  color?: ChartColor;
}

/** A single-value datum — the POLAR channel (Pie / Radial), which has no x-axis to key against. */
export interface ChartDatum {
  label: string;
  value: number;
  color?: ChartColor;
}

/**
 * Legend placement. ONE union, never a `showLegend` + `legendPosition` pair.
 *
 * **Every member names where the legend actually goes**, which was not true of the first cut: it
 * shipped `"top"` for the reference's desktop layout, a VERTICAL stack pinned to the RIGHT. A member
 * that lies about its own side is the §4 failure exactly — the name is the vocabulary we own, so it
 * has to describe the thing. `"right"` is that layout under its real name, and it is the cartesian
 * default, so the pixels did not move; `"top"` now means a horizontal row ABOVE the plot.
 *
 * `top`/`bottom` are horizontal rows, centred. `left`/`right` are vertical stacks. `none` is the off
 * switch and stays inside the union — a `legend={false}` + `legendPosition` pair could express the
 * contradiction `{ legend: false, legendPosition: "top" }`, and policing that with a dev-warn is a
 * warning for a state the type invented.
 */
export type ChartLegendPlacement = "top" | "right" | "bottom" | "left" | "none";

/** Everything but the off switch — what the internal legend renderer and the frame actually take. */
export type ChartLegendSide = Exclude<ChartLegendPlacement, "none">;

/** Interpolation between points. @default "monotone" (the reference's choice on all four demos) */
export type ChartCurve = "monotone" | "linear" | "step";

/** The POLAR radius ladder. Cartesian charts size by `height`, not by this. */
export type ChartSize = "xs" | "sm" | "md" | "lg";

/**
 * A pie's centre: how fat the ring is, or `false` for a solid disc.
 *
 * ONE union rather than a `donut: boolean` + `thickness` pair — the pair can spell
 * `{ donut: false, thickness: "thick" }`, a state whose only possible fix is a dev-warn policing
 * something the type invented (§4). The off switch stays inside the union for the same reason
 * `ChartLegendPlacement` keeps `"none"`, and it keeps the existing `donut={false}` call sites
 * compiling unchanged.
 *
 * The members are spelled `thin`/`regular`/`thick` and NOT the `sm`/`md`/`lg` ladder on purpose:
 * `size` already owns that vocabulary here, and `<PieChart size="sm" donut="md">` would read as two
 * size scales fighting. This is a weight axis, so it takes weight words.
 *
 * @default "regular"
 */
export type PieDonut = false | "thin" | "regular" | "thick";

/**
 * Everything the three cartesian charts share.
 *
 * @internal — Area/Bar/Line each re-declare their own public interface extending this, so a caller
 * reading `AreaChartProps` sees one list rather than chasing a base.
 */
export interface CartesianChartBaseProps<T extends object> {
  /** One row per x-value, with a column per series. */
  data: readonly T[];
  /** The category-axis column. */
  x: keyof T & string;
  /**
   * A SECOND column that groups adjacent categories into bands — a two-tier category axis.
   *
   * Bands are **runs in data order**, never a re-sort: two non-adjacent runs sharing a label render
   * as two bands, because that is what the data says. Nests ONE level, matching Table's banded
   * headers.
   *
   * It is a key rather than a nested `{ label, categories }` shape because the grouping already
   * lives in a column of these wide rows — a nested prop would be a second copy of the same fact,
   * able to disagree with the data. And it is **not** `groupBy`: nothing is aggregated here, the
   * chart plots the rows it is given.
   */
  xGroup?: keyof T & string;
  /** ORDER drives colour order — deterministic, unlike a keyed record. */
  series: readonly ChartSeries<NoInfer<T>>[];
  /** @default "brand" */
  palette?: ChartPalette;
  /** Plot height in px. @default 240 — the reference's `h-60`. */
  height?: number;
  /** @default "right" */
  legend?: ChartLegendPlacement;
  /** Horizontal rules only, matching the reference. @default true */
  grid?: boolean;
  /** Axis title under the category axis. */
  xLabel?: string;
  /** Axis title beside the value axis. */
  yLabel?: string;
  /** Formats the category tick, the tooltip title and the screen-reader table's row headers. */
  formatX?: (value: T[keyof T]) => string;
  /**
   * Formats the value ticks, the tooltip rows AND the screen-reader table, from ONE prop — a
   * tooltip showing `1204` beside an axis showing `1.2k` is the drift this prevents.
   *
   * @default (v) => v.toLocaleString()
   */
  formatValue?: (value: number) => string;
  /** @default true */
  tooltip?: boolean;
  /**
   * The hover tooltip's surface — the same union `<Tooltip>` takes, so a chart tooltip and a real
   * tooltip on the same page are one object. **Both members are correct in both themes**; this is
   * not a theme switch, the light/dark split already lives in the tokens.
   *
   * - `surface` — a raised panel (default), like every other floating readout in the library.
   * - `inverse` — the always-dark chip. For a chart on a dark stage or over imagery.
   *
   * Dead when `tooltip` is `false`, which is the one seam here worth naming: §11 would fold a switch
   * and its settings into one prop (`tooltip?: false | { tone }`). Kept flat deliberately — see
   * `docs/components/chart.md`.
   *
   * @default "surface"
   */
  tooltipTone?: TooltipTone;
  /** Shown instead of the plot when `data` is empty. @default "No data to display" */
  emptyMessage?: string;
  /** Names the figure and captions the screen-reader data table. */
  "aria-label"?: string;
  /** **Layout/spacing only**, merged via `cn()`. Never restyles an axis, a mark or the tooltip. */
  className?: string;
}
