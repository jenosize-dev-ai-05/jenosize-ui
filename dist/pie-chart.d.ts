import * as React from 'react';
import { C as ChartLabels } from './labels-CXcnT2wJ.js';
import { c as ChartDatum, P as PieDonut, g as ChartSize, e as ChartPalette, d as ChartLegendPlacement } from './types-BBMRxiSD.js';
import { T as TooltipTone } from './tooltip-surface-C2I9o2QM.js';

interface PieChartProps {
    data: readonly ChartDatum[];
    /**
     * The centre: how fat the ring is, or `false` for a solid disc.
     *
     * ONE union rather than a boolean plus a separate `thickness`, which could spell
     * `donut={false} thickness="thick"` — a contradiction only a dev-warn could police. The band is a
     * FRACTION of the radius (`PIE_DONUT`), so it stays proportional across the `size` ladder.
     *
     * @default "regular" — the reference's pie, and the only ring it draws.
     */
    donut?: PieDonut;
    /**
     * The radius ladder. **This also sets the height** — a donut's box is its diameter, so a pie sized
     * by an arbitrary pixel height would just letterbox. It is the one chart in the family with no
     * `height` prop.
     *
     * @default "md"
     */
    size?: ChartSize;
    /** @default "brand" */
    palette?: ChartPalette;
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
    /** **Layout/spacing only**, merged via `cn()`. Never restyles a slice or the legend. */
    className?: string;
}
/**
 * A part-to-whole breakdown.
 *
 * Built on a hidden recharts engine — none of its vocabulary is public, there are no compound parts
 * and there is no prop passthrough. Chrome is plot-only: the caller wraps it in a `<Card>` and
 * writes their own header.
 */
declare function PieChart({ data, donut, size, palette, legend, formatValue, tooltip, tooltipTone, emptyMessage, labels, className, "aria-label": ariaLabel, }: PieChartProps): React.JSX.Element;

export { PieChart, type PieChartProps };
