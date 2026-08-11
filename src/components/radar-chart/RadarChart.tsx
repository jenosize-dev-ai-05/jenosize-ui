"use client";

import * as React from "react";

import { devWarn } from "../../lib/dev-warn";
import { ChartFrame } from "../chart/ChartFrame";
import { ChartLegendContent } from "../chart/ChartLegend";
import { ChartTooltipContent } from "../chart/ChartTooltip";
import { ChartDataTable } from "../chart/DataTable";
import { DEFAULT_PALETTE, useCartesianColors } from "../chart/palette";
import { resolveMax } from "../chart/polar";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart as RechartsRadarChart, Text, Tooltip } from "../chart/primitives";
import {
  ACTIVE_DOT,
  GRID,
  MARGIN,
  NO_ANIMATION,
  POLAR_ANGLE_TICK,
  POLAR_ANGLE_TICK_LIFT,
  POLAR_RADIUS_PILL,
  POLAR_RADIUS_PILL_BASELINE,
  POLAR_RADIUS_PILL_HEIGHT,
  POLAR_RADIUS_PILL_PAD_X,
  POLAR_RADIUS_RINGS_DEFAULT,
  POLAR_ROOT,
  TOOLTIP_CURSOR,
  formatNumber,
} from "../chart/shared";

import type { ChartLabels } from "../chart/labels";
import type { ChartLegendPlacement, ChartPalette, ChartSeries, TooltipTone } from "../chart/types";

export interface RadarChartProps<T extends object> {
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

/** What recharts hands a custom tick renderer. Typed structurally — this file may not import it. */
interface RadiusTickProps {
  x?: number;
  y?: number;
  textAnchor?: "start" | "middle" | "end" | "inherit";
  payload?: { value?: string | number };
}

/** What recharts hands the angle axis' tick renderer. Typed structurally — this file may not import it. */
interface AngleTickProps {
  x?: number;
  y?: number;
  textAnchor?: "start" | "middle" | "end" | "inherit";
  verticalAnchor?: "start" | "middle" | "end";
  /** `coordinate` is the spoke's angle in DEGREES, counter-clockwise from east — 90 is straight up. */
  payload?: { coordinate?: number; value?: string | number };
}

/**
 * A spoke label, lifted clear of the radius pills.
 *
 * The whole custom renderer exists for the one `y` term: recharts anchors the label 8px out along
 * its spoke, and `POLAR_ANGLE_TICK_LIFT` adds the rest of the gap VERTICALLY (see that constant for
 * why not radially). `sin(coordinate)` is what makes it free at the sides — a label due east moves
 * not at all, the one straight up moves the whole 9px. Everything else is delegated to the engine's
 * own `<Text>` so the labels that need no lift land exactly where they always did.
 *
 * The reference nudges this tick by INDEX instead (`index === 0 ? y - 14 : …`), which is hardcoded
 * for its own 7-spoke weekday radar and silently mis-places labels at any other spoke count. The
 * angle is the thing that actually decides the offset, so we read the angle.
 */
function AngleTick({ x = 0, y = 0, textAnchor, verticalAnchor, payload }: AngleTickProps) {
  const lift = POLAR_ANGLE_TICK_LIFT * Math.sin(((payload?.coordinate ?? 0) * Math.PI) / 180);

  return (
    <Text x={x} y={y - lift} textAnchor={textAnchor} verticalAnchor={verticalAnchor} fill="currentColor" className={POLAR_ANGLE_TICK}>
      {payload?.value}
    </Text>
  );
}

/** A fallback wide enough for a 4-digit label, used wherever the text cannot be measured. */
const PILL_FALLBACK_WIDTH = 40;

/**
 * The reference's pill-backed radius tick — the WIDTH measured, everything else fixed.
 *
 * Both of those are departures from the reference, which sizes the whole rect off `getBBox()` and
 * anchors it to the text's own box:
 *
 * - **The pill is centred on the TICK POINT (`x`/`y`), not on the text box.** Hanging it off the
 *   text left it ~1px below the ring it labels, because a font box carries descender space a row of
 *   DIGITS never fills. Same reason the baseline is `y + POLAR_RADIUS_PILL_BASELINE` (half a cap
 *   height) rather than the reference's `y + 5` (half a font box).
 * - **The height is a constant**, so the pill is the same size in every renderer. It cannot vary
 *   anyway — the tick font is a fixed `text-xs`.
 *
 * **`getBBox()` does not exist in jsdom** and throws there, which would take the whole chart suite
 * down with it. Guarded, with a fixed fallback width: the visual gate is what proves the measured
 * path, and the unit suite only needs it not to crash.
 */
function RadiusTick({ x = 0, y = 0, textAnchor, payload }: RadiusTickProps) {
  const textRef = React.useRef<SVGTextElement>(null);
  const rectRef = React.useRef<SVGRectElement>(null);

  React.useEffect(() => {
    const text = textRef.current;
    const rect = rectRef.current;
    if (!text || !rect || typeof text.getBBox !== "function") return;

    const box = text.getBBox();
    // A zero box means the text has not been laid out (jsdom, or a hidden chart) — keep the fallback.
    if (box.width === 0 && box.height === 0) return;

    const width = Math.max(POLAR_RADIUS_PILL_HEIGHT, box.width + POLAR_RADIUS_PILL_PAD_X);
    rect.setAttribute("width", String(width));
    rect.setAttribute("x", String(x - width / 2));
  }, [x, y, payload?.value]);

  return (
    <>
      <rect
        ref={rectRef}
        x={x - PILL_FALLBACK_WIDTH / 2}
        y={y - POLAR_RADIUS_PILL_HEIGHT / 2}
        width={PILL_FALLBACK_WIDTH}
        height={POLAR_RADIUS_PILL_HEIGHT}
        rx={POLAR_RADIUS_PILL_HEIGHT / 2}
        className={POLAR_RADIUS_PILL}
      />
      <text ref={textRef} x={x} y={y + POLAR_RADIUS_PILL_BASELINE} textAnchor={textAnchor} className="recharts-text">
        <tspan x={x} dy="0em" className={POLAR_ANGLE_TICK}>
          {payload?.value}
        </tspan>
      </text>
    </>
  );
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
export function RadarChart<T extends object>({
  data,
  angle,
  series,
  palette = DEFAULT_PALETTE,
  max = "auto",
  gridRings = POLAR_RADIUS_RINGS_DEFAULT,
  height = 320,
  legend = "bottom",
  formatValue = formatNumber,
  tooltip = true,
  tooltipTone = "surface",
  emptyMessage,
  labels,
  className,
  "aria-label": ariaLabel,
}: RadarChartProps<T>) {
  const colors = useCartesianColors("RadarChart", series, palette);

  /* Not `warnPositiveInt`: the floor here is 2, not 1, and the engine ABSORBS anything under it —
     `tickCount={1}` renders the same two ticks as `{2}`, so a `1` reads as "it just ignored me". */
  if (!Number.isSafeInteger(gridRings) || gridRings < 2) {
    devWarn(`<RadarChart> \`gridRings\` must be an integer of at least 2 — got ${gridRings}. The engine floors to 2 (the centre and the outer ring).`);
  }

  const { colorMap, labelMap } = React.useMemo(() => {
    const colorMap: Record<string, string> = {};
    const labelMap: Record<string, string> = {};
    for (const [i, s] of series.entries()) {
      colorMap[s.key] = colors[i] ?? "";
      labelMap[s.key] = s.label;
    }
    return { colorMap, labelMap };
  }, [series, colors]);

  const legendItems = React.useMemo(() => series.map((s, i) => ({ label: s.label, color: colors[i] ?? "" })), [series, colors]);

  const domainMax = React.useMemo(() => {
    const values: number[] = [];
    for (const row of data) {
      for (const s of series) {
        const v = row[s.key as keyof T];
        if (typeof v === "number") values.push(v);
      }
    }
    return resolveMax(max, values);
  }, [data, series, max]);

  // Widened at the engine boundary — see the same note in `Cartesian.tsx`.
  const angleKey: string = angle;

  const table = (
    <ChartDataTable
      caption={ariaLabel}
      rowHeader={angle}
      columns={series.map((s) => s.label)}
      rows={data.map((row) => [
        String(row[angle as keyof T] ?? ""),
        ...series.map((s) => {
          const v = row[s.key as keyof T];
          return typeof v === "number" ? formatValue(v) : String(v ?? "");
        }),
      ])}
    />
  );

  return (
    <ChartFrame
      component="RadarChart"
      ariaLabel={ariaLabel}
      height={height}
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
        <RechartsRadarChart
          cx="50%"
          cy="50%"
          // `100%` of a box already inset by `MARGIN.radar`, which IS the spoke labels' band — see
          // that constant for why the two are one decision and neither number means anything alone.
          outerRadius="100%"
          margin={MARGIN.radar}
          data={data as T[]}
          className={POLAR_ROOT}
        >
          <PolarGrid stroke="currentColor" className={GRID} />

          {/* Passed as an ELEMENT, same as the radius tick below — see `AngleTick` for the one thing it does. */}
          <PolarAngleAxis dataKey={angleKey} stroke="currentColor" tickLine={false} axisLine={false} tick={<AngleTick />} />

          <PolarRadiusAxis
            angle={90}
            axisLine={false}
            domain={[0, domainMax]}
            // A ring IS a labelled tick — see `gridRings` for why this is a target rather than a count.
            tickCount={gridRings}
            textAnchor="middle"
            // Passed as an ELEMENT, not a render function: recharts clones it with the tick props,
            // and a function would have to name the engine's own param type to be assignable.
            tick={<RadiusTick />}
          />

          {tooltip ? (
            <Tooltip
              {...NO_ANIMATION}
              cursor={TOOLTIP_CURSOR.line}
              content={<ChartTooltipContent colors={colorMap} labels={labelMap} formatValue={formatValue} tone={tooltipTone} />}
            />
          ) : null}

          {series.map((s, i) => {
            const color = colors[i];
            const key: string = s.key;
            return (
              <Radar
                key={s.key}
                {...NO_ANIMATION}
                style={{ color }}
                dataKey={key}
                name={s.label}
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
                fill="currentColor"
                fillOpacity={0.2}
                activeDot={ACTIVE_DOT(color)}
              />
            );
          })}
        </RechartsRadarChart>
      )}
    </ChartFrame>
  );
}
