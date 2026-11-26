import * as React from 'react';
import { C as ChartLabels } from './labels-CuSlirP_.js';
import { c as ChartDatum, g as ChartSize, e as ChartPalette, d as ChartLegendPlacement } from './types-BoZ6XeLB.js';
import { T as TooltipTone } from './tooltip-surface-C2I9o2QM.js';

interface RadialChartProps {
    /**
     * One entry reads as a progress ring; N entries as a multi-ring activity gauge — the same tree
     * with a different data length, which is why they are one component rather than two.
     *
     * **`data[0]` is the INNERMOST ring**, and each entry after it steps outward. The legend follows
     * the same order, so a row read top-down matches a ring read inside-out.
     */
    data: readonly ChartDatum[];
    /**
     * The radius ladder. Also sets the height and the centre readout's type step — a gauge's box is
     * its diameter, so there is no `height` prop.
     *
     * @default "md"
     */
    size?: ChartSize;
    /** @default "brand" */
    palette?: ChartPalette;
    /**
     * The big centre figure, e.g. `"40%"`.
     *
     * This and `description` are the ONE exception to the family's plot-only chrome, and the reason is
     * structural rather than stylistic: they are SVG `<text>` painted inside the ring, not a card
     * header. A gauge without its centre readout is not a gauge.
     */
    label?: string;
    /** The small centre caption above it, e.g. `"Active users"`. */
    description?: string;
    /** Arc domain. A fixed value is what makes two gauges comparable side by side. @default "auto" */
    max?: number | "auto";
    /** The neutral background ring behind each bar. @default true */
    track?: boolean;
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
    /** **Layout/spacing only**, merged via `cn()`. Never restyles a ring or the centre readout. */
    className?: string;
}
/**
 * A progress ring, or a concentric activity gauge.
 *
 * Built on a hidden recharts engine — none of its vocabulary is public, there are no compound parts
 * and there is no prop passthrough.
 */
declare function RadialChart({ data, size, palette, label, description, max, track, legend, formatValue, tooltip, tooltipTone, emptyMessage, labels, className, "aria-label": ariaLabel, }: RadialChartProps): React.JSX.Element;

export { RadialChart, type RadialChartProps };
