"use client";

import { cn } from "../../lib/cn";
import { ChartFrame } from "../chart/ChartFrame";
import { ChartLegendContent } from "../chart/ChartLegend";
import { ChartTooltipContent } from "../chart/ChartTooltip";
import { ChartDataTable } from "../chart/DataTable";
import { DEFAULT_PALETTE } from "../chart/palette";
import { resolveMax, usePolarData } from "../chart/polar";
import { PolarAngleAxis, RadialBar, RadialBarChart, Tooltip } from "../chart/primitives";
import { MARGIN, NO_ANIMATION, POLAR_ROOT, POLAR_HOVER, RADIAL_SIZE, RADIAL_TRACK, formatNumber } from "../chart/shared";

import type { ChartLabels } from "../chart/labels";
import type { ChartDatum, ChartLegendPlacement, ChartPalette, ChartSize, TooltipTone } from "../chart/types";

export interface RadialChartProps {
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
export function RadialChart({
  data,
  size = "md",
  palette = DEFAULT_PALETTE,
  label,
  description,
  max = "auto",
  track = true,
  legend = "bottom",
  formatValue = formatNumber,
  tooltip = true,
  tooltipTone = "surface",
  emptyMessage,
  labels,
  className,
  "aria-label": ariaLabel,
}: RadialChartProps) {
  const { rows, legendItems, colorMap, labelMap } = usePolarData("RadialChart", data, palette);
  const geometry = RADIAL_SIZE[size];
  const domainMax = resolveMax(
    max,
    rows.map((row) => row.value)
  );

  const table = <ChartDataTable caption={ariaLabel} rowHeader="Ring" columns={["Value"]} rows={rows.map((row) => [row.name, formatValue(row.value)])} />;

  return (
    <ChartFrame
      component="RadialChart"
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
        <RadialBarChart
          data={rows}
          className={cn(POLAR_ROOT, POLAR_HOVER)}
          margin={MARGIN.polar}
          innerRadius={geometry.inner}
          outerRadius={geometry.outer}
          // Top-start, clockwise. `reversed` on the angle axis below is required by this sweep
          // direction — drop it and every arc runs backwards.
          startAngle={90}
          endAngle={450}
        >
          {/*
           * This is what maps a VALUE to an arc length. Without it recharts spreads the bars over
           * the full circle regardless of value and the gauge means nothing. Port all four props
           * together or none.
           */}
          <PolarAngleAxis tick={false} type="number" domain={[0, domainMax]} reversed />

          {/* `cursor={false}` kills recharts' grey hairline circle — the affordance is `POLAR_HOVER`. */}
          {tooltip ? (
            <Tooltip
              {...NO_ANIMATION}
              cursor={false}
              content={<ChartTooltipContent colors={colorMap} labels={labelMap} formatValue={formatValue} tone={tooltipTone} />}
            />
          ) : null}

          <RadialBar {...NO_ANIMATION} dataKey="value" cornerRadius={99} fill="currentColor" background={track ? RADIAL_TRACK : false} />

          {label || description ? (
            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
              {description ? (
                <tspan x="50%" dy={geometry.descriptionDy} className={`fill-current text-tertiary ${geometry.description}`}>
                  {description}
                </tspan>
              ) : null}
              {label ? (
                <tspan x="50%" dy={description ? geometry.labelDy : "1%"} className={`fill-current text-primary ${geometry.label}`}>
                  {label}
                </tspan>
              ) : null}
            </text>
          ) : null}
        </RadialBarChart>
      )}
    </ChartFrame>
  );
}
