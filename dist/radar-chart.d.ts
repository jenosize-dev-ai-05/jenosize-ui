import * as React from 'react';
import { C as ChartLabels } from './labels-CuSlirP_.js';
import { f as ChartSeries, e as ChartPalette, d as ChartLegendPlacement } from './types-BoZ6XeLB.js';
import { T as TooltipTone } from './tooltip-surface-C2I9o2QM.js';

interface RadarChartProps<T extends object> {
    /** One row per spoke, with a column per series. */
    data: readonly T[];
    /**
     * The category-axis column — one spoke per row.
     *
     * Named `angle` rather than `x` because there is no x here and calling it one would be a lie.
     */
    angle: keyof T & string;
    /** ORDER drives colour order. */
    series: readonly ChartSeries<NoInfer<T>>[];
    /** @default "brand" */
    palette?: ChartPalette;
    /** Radius domain. A fixed value is what makes two radars comparable side by side. @default "auto" */
    max?: number | "auto";
    /**
     * How many concentric grid rings to draw — **and therefore which values the pills read**, since a
     * ring IS a labelled tick. Raising it tightens the grid; lowering it opens it up.
     *
     * **It is a TARGET, not a guarantee**, which is why it is a `number` and not a union of the counts
     * we like. The engine rounds the domain into whole steps and returns however many that took, so a
     * small domain quietly yields fewer: `gridRings={5}` on `[0, 5]` renders 4, and anything below 2
     * floors to 2 (an outer ring and the centre). A union would name outcomes it cannot deliver.
     *
     * **Round labels are arithmetic, not a setting.** `n` rings is `n − 1` gaps, so on a `[0, 100]`
     * domain 3 gives `0/50/100` and 5 gives `0/25/50/75/100`, while the default 4 gives
     * `0/35/70/100`. Pick by whether the labels or the spacing matters more for your data.
     *
     * @default 4
     */
    gridRings?: number;
    /** @default 320 */
    height?: number;
    /** @default "bottom" */
    legend?: ChartLegendPlacement;
    /** @default (v) => v.toLocaleString() */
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
     * @default "surface"
     */
    tooltipTone?: TooltipTone;
    /** @default "No data to display" */
    emptyMessage?: string;
    /** Override the chart family's own copy — what `emptyMessage` defaults to. One scope for all six
     *  charts. Merges under `<JenosizeUIProvider labels={{ chart }}>`; see `docs/i18n-policy.md`. */
    labels?: ChartLabels;
    /** Names the figure and captions the screen-reader data table. */
    "aria-label"?: string;
    /** **Layout/spacing only**, merged via `cn()`. Never restyles a spoke or the grid. */
    className?: string;
}
/**
 * A multi-series comparison over a shared set of spokes.
 *
 * Wide rows plus a `series[]`, exactly like the cartesian trio — a radar IS a multi-series chart
 * over a category axis; only the projection differs.
 *
 * Built on a hidden recharts engine — none of its vocabulary is public, there are no compound parts
 * and there is no prop passthrough.
 */
declare function RadarChart<T extends object>({ data, angle, series, palette, max, gridRings, height, legend, formatValue, tooltip, tooltipTone, emptyMessage, labels, className, "aria-label": ariaLabel, }: RadarChartProps<T>): React.JSX.Element;

export { RadarChart, type RadarChartProps };
