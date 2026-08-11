"use client";

import { cn } from "../../lib/cn";
import { ChartFrame } from "../chart/ChartFrame";
import { ChartLegendContent } from "../chart/ChartLegend";
import { ChartTooltipContent } from "../chart/ChartTooltip";
import { ChartDataTable } from "../chart/DataTable";
import { DEFAULT_PALETTE } from "../chart/palette";
import { usePolarData } from "../chart/polar";
import { Pie, PieChart as RechartsPieChart, Tooltip } from "../chart/primitives";
import { MARGIN, NO_ANIMATION, PIE_DONUT, PIE_SIZE, POLAR_HOVER, POLAR_ROOT, formatNumber } from "../chart/shared";

import type { ChartLabels } from "../chart/labels";
import type { ChartDatum, ChartLegendPlacement, ChartPalette, ChartSize, PieDonut, TooltipTone } from "../chart/types";

export interface PieChartProps {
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
export function PieChart({
  data,
  donut = "regular",
  size = "md",
  palette = DEFAULT_PALETTE,
  legend = "bottom",
  formatValue = formatNumber,
  tooltip = true,
  tooltipTone = "surface",
  emptyMessage,
  labels,
  className,
  "aria-label": ariaLabel,
}: PieChartProps) {
  const { rows, legendItems, colorMap, labelMap } = usePolarData("PieChart", data, palette);
  const geometry = PIE_SIZE[size];
  /* Rounded because the ratios have no exact binary form — `0.65 * 120` lands a hair off 78, and an
     un-rounded inner radius puts a fractional coordinate into every sector path. */
  const innerRadius = donut === false ? 0 : Math.round(geometry.outer * PIE_DONUT[donut]);

  const table = <ChartDataTable caption={ariaLabel} rowHeader="Category" columns={["Value"]} rows={rows.map((row) => [row.name, formatValue(row.value)])} />;

  return (
    <ChartFrame
      component="PieChart"
      ariaLabel={ariaLabel}
      height={geometry.height}
      isEmpty={data.length === 0}
      emptyMessage={emptyMessage}
      labels={labels}
      className={className}
      table={table}
      /* The legend is laid out in NORMAL FLOW by the frame, on whichever side `legend` names — there
         is no `<Legend>` in this tree. A polar radius is a fixed pixel ladder, so the plot cannot
         shrink to make room: inside the surface a horizontal legend printed over the marks and a
         vertical one sat ~180px away, pinned to the container's edge. */
      legendPlacement={legend === "none" ? undefined : legend}
      legend={legend === "none" ? undefined : <ChartLegendContent items={legendItems} placement={legend} />}
    >
      {() => (
        <RechartsPieChart className={cn(POLAR_ROOT, POLAR_HOVER)} margin={MARGIN.polar}>
          {tooltip ? (
            <Tooltip {...NO_ANIMATION} content={<ChartTooltipContent colors={colorMap} labels={labelMap} formatValue={formatValue} tone={tooltipTone} />} />
          ) : null}

          {/*
           * `startAngle={-270} endAngle={-630}` is LOAD-BEARING. Recharts' default starts at 3
           * o'clock and runs counter-clockwise; this pair starts at 12 and runs clockwise, which is
           * what every reader expects. Do not "simplify" it to `90 / -270` without re-checking the
           * sweep direction in a browser.
           *
           * Per-slice colour rides on the datum's own `style` — recharts spreads the whole entry into
           * its sector props — so there are no `<Cell>` children and the tree stays flat.
           */}
          <Pie
            {...NO_ANIMATION}
            /* `<Pie>` carries its OWN `rootTabIndex`, defaulted to 0 and read independently of the
               root's `accessibilityLayer` — so the slice group stays tabbable (and draws a focus
               ring inside the `aria-hidden` plot) even once the frame has turned the layer off. */
            rootTabIndex={-1}
            data={rows}
            dataKey="value"
            nameKey="name"
            startAngle={-270}
            endAngle={-630}
            stroke="none"
            fill="currentColor"
            innerRadius={innerRadius}
            outerRadius={geometry.outer}
          />
        </RechartsPieChart>
      )}
    </ChartFrame>
  );
}
