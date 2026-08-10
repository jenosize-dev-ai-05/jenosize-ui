"use client";

import { Cartesian, type AreaBand, type AreaFill } from "../chart/Cartesian";

import type { CartesianChartBaseProps, ChartCurve } from "../chart/types";

export interface AreaChartProps<T extends object> extends CartesianChartBaseProps<T> {
  /**
   * How the band under each line is painted. ONE union, never a `gradient` + `solid` boolean pair —
   * they answer the same question and only one can win.
   *
   * `"none"` is the reference's own line treatment (series B and C in all four of its line demos).
   * Keeping it here rather than routing to `<LineChart>` lets a caller emphasise ONE series in an
   * area chart without switching component.
   *
   * @default "gradient"
   */
  fill?: AreaFill;
  /**
   * Where the band sits relative to its own line — a separate question from `fill`, because it
   * applies to `gradient` and `solid` alike.
   *
   * `"detached"` is the reference's look: the fill is pushed 6px down, so a hairline of background
   * shows between the line and the wash. `"flush"` removes that seam — the wash starts at the
   * stroke. Prefer `flush` when the bands are `stacked` (a gap per member reads as missing data) or
   * when the plot is short enough that 6px is a visible slice of it.
   *
   * A union, not a `gap` boolean: both states are a deliberate look and both are worth naming.
   *
   * @default "detached"
   */
  band?: AreaBand;
  /**
   * Stack the series instead of overlaying them.
   *
   * Forces `fill` to `"solid"` when it would otherwise be `"none"` — a stacked outline is
   * unreadable, so this is a derived cascade rather than a dev-warn about a state the type allows.
   *
   * @default false
   */
  stacked?: boolean;
  /** @default "monotone" */
  curve?: ChartCurve;
}

/**
 * A filled trend over a category axis.
 *
 * Built on a hidden recharts engine — none of its vocabulary is public, there are no compound parts
 * and there is no prop passthrough. Chrome is plot-only: no `title`/`description`, because the
 * caller wraps it in a `<Card>` and writes their own header.
 */
export function AreaChart<T extends object>({ fill = "gradient", band = "detached", stacked = false, curve = "monotone", ...rest }: AreaChartProps<T>) {
  return <Cartesian {...rest} component="AreaChart" mark={{ kind: "area", fill: stacked && fill === "none" ? "solid" : fill, band, stacked, curve }} />;
}

export { type AreaBand, type AreaFill } from "../chart/Cartesian";
