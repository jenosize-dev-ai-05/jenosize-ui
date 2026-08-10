/**
 * The two things Pie and Radial genuinely share — **internal, never exported.**
 *
 * **`ChartDatum` never reaches the engine, and the engine's datum never reaches a caller.** Our
 * public shape is `{ label, value, color? }`; recharts wants `{ name, value, className }`. This file
 * owns that one mapping, and it is the containment boundary for the polar half exactly as
 * `primitives.ts` is for the imports.
 *
 * `usePolarData` returns the mapped rows AND the resolved colour class per entry from ONE pass, so
 * the legend, the tooltip and the marks all read from a single source and cannot disagree.
 */

import * as React from "react";

import { seriesColorClass, useSeriesColors } from "./palette";

import type { ChartLegendItem } from "./ChartLegend";
import type { ChartDatum, ChartPalette } from "./types";

/** What the engine sees. Never public — recharts' `name` is our `label`, and that is the whole point. */
export interface PolarRow {
  name: string;
  value: number;
  className: string;
}

export interface PolarData {
  rows: PolarRow[];
  legendItems: ChartLegendItem[];
  /** Keyed by the datum's LABEL, which is what the engine round-trips as `name`. */
  colorMap: Record<string, string>;
  labelMap: Record<string, string>;
}

export function usePolarData(component: string, data: readonly ChartDatum[], palette: ChartPalette): PolarData {
  const resolve = React.useCallback((i: number) => seriesColorClass(data[i]?.color, i, palette), [data, palette]);
  const colors = useSeriesColors(component, data.length, resolve);

  return React.useMemo(() => {
    const rows: PolarRow[] = [];
    const legendItems: ChartLegendItem[] = [];
    const colorMap: Record<string, string> = {};
    const labelMap: Record<string, string> = {};

    for (const [i, datum] of data.entries()) {
      const className = colors[i] ?? "";
      rows.push({ name: datum.label, value: datum.value, className });
      legendItems.push({ label: datum.label, colorClass: className });
      colorMap[datum.label] = className;
      labelMap[datum.label] = datum.label;
    }

    return { rows, legendItems, colorMap, labelMap };
  }, [data, colors]);
}

/**
 * Resolve a `max` domain.
 *
 * A fixed `max` is what makes two gauges comparable side by side — which is the actual use case for
 * the prop. `"auto"` takes the largest value present, and floors at 1 so an all-zero dataset cannot
 * produce a degenerate `[0, 0]` domain (which renders every arc at full sweep).
 */
export function resolveMax(max: number | "auto", values: readonly number[]): number {
  if (max !== "auto") return max;
  let largest = 0;
  for (const v of values) {
    if (Number.isFinite(v) && v > largest) largest = v;
  }
  return largest > 0 ? largest : 1;
}
