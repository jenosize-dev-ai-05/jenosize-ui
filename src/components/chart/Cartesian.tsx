/**
 * The cartesian renderer — **internal. Never exported from the barrel, never named in a doc, never
 * in `src/index.ts`.** It is not a fourth component and `compound:check` must never see it.
 *
 * `00-overview`'s flagged decision — `AreaChart` and `LineChart` are ~90% the same component — is
 * contained by this file and only this file: the axis / grid / legend / tooltip wiring exists ONCE,
 * and each public component is a thin type plus a `<Cartesian mark={…}>` call. If you find yourself
 * copying an `<XAxis>` between `AreaChart.tsx`, `BarChart.tsx` and `LineChart.tsx`, stop — it
 * belongs here.
 *
 * The `mark` is a **discriminated union, not three booleans**. That is what makes "a bar chart has
 * no `curve`" a type fact rather than a comment.
 */

import * as React from "react";

import { BandTick, toBands } from "./band";
import { ChartFrame } from "./ChartFrame";
import { ChartLegendContent } from "./ChartLegend";
import { ChartTooltipContent } from "./ChartTooltip";
import { ChartDataTable } from "./DataTable";
import { DEFAULT_PALETTE, useCartesianColors } from "./palette";
import {
  Area,
  AreaChart as RechartsAreaChart,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Label,
  Line,
  LineChart as RechartsLineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "./primitives";
import {
  ACTIVE_DOT,
  AREA_BAND,
  AREA_FILL_OPACITY,
  AREA_GRADIENT_STOPS,
  AREA_SOLID_OPACITY,
  AXIS,
  AXIS_LABEL,
  AXIS_TICK,
  BAR_LAYOUT,
  BAR_RADIUS,
  BAR_RADIUS_HORIZONTAL,
  CHART_ROOT,
  DOT,
  GRID,
  LINE_DASH,
  MARGIN,
  MAX_BAR_SIZE,
  NO_ANIMATION,
  TOOLTIP_CURSOR,
  X_AXIS_PADDING,
  ZERO_LINE,
  formatNumber,
} from "./shared";

import type { CartesianChartBaseProps, ChartCurve } from "./types";

/** `gradient` fades to nothing; `solid` is a flat wash; `none` is an outline. ONE union, no boolean pair. */
export type AreaFill = "gradient" | "solid" | "none";

/**
 * Where the band sits relative to the line above it. A union rather than a `gap?: boolean`, because
 * BOTH states are a deliberate look and both deserve a name — the reference's detached band and the
 * seamless one a stack needs. Every class it implies is in `AREA_BAND`.
 */
export type AreaBand = "detached" | "flush";

/** `columns` = upright bars. `bars` = horizontal. Recharts' own spelling is inverted; see `BAR_LAYOUT`. */
export type BarLayout = "columns" | "bars";

export type CartesianMark =
  | { kind: "area"; fill: AreaFill; band: AreaBand; stacked: boolean; curve: ChartCurve }
  | { kind: "line"; dashed: boolean; dots: boolean; curve: ChartCurve }
  | { kind: "bar"; stacked: boolean; layout: BarLayout };

export interface CartesianProps<T extends object> extends CartesianChartBaseProps<T> {
  mark: CartesianMark;
  /** The public component's own name — for the `height` and palette dev warnings. */
  component: string;
}

const ROOT_BY_KIND = {
  area: RechartsAreaChart,
  line: RechartsLineChart,
  bar: RechartsBarChart,
} as const;

export function Cartesian<T extends object>({
  data,
  x,
  xGroup,
  series,
  mark,
  component,
  palette = DEFAULT_PALETTE,
  height = 240,
  legend = "right",
  grid = true,
  xLabel,
  yLabel,
  formatX,
  formatValue = formatNumber,
  tooltip = true,
  tooltipTone = "surface",
  emptyMessage,
  labels,
  className,
  "aria-label": ariaLabel,
}: CartesianProps<T>) {
  const colors = useCartesianColors(component, series, palette);

  /* The tooltip and the legend read colour + label from the same maps the marks do, keyed by the
   * series' own `key`, so a swatch and its mark can never disagree. */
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

  const formatCategory = React.useCallback((value: unknown) => (formatX ? formatX(value as T[keyof T]) : String(value ?? "")), [formatX]);

  /*
   * The zero baseline. Recharts draws bars downward from zero on its own once the domain includes
   * negatives, but it draws no distinguishable zero RULE — so we add one, computed from the data
   * rather than exposed as a prop. Non-negative data draws none.
   */
  const crossesZero = React.useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const row of data) {
      for (const s of series) {
        const v = row[s.key as keyof T];
        if (typeof v === "number" && Number.isFinite(v)) {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
    }
    return min < 0 && max > 0;
  }, [data, series]);

  const isHorizontal = mark.kind === "bar" && mark.layout === "bars";
  const Root = ROOT_BY_KIND[mark.kind];
  const margin = mark.kind === "bar" ? (isHorizontal ? MARGIN.barsLayout : MARGIN.bar) : MARGIN.line;

  /*
   * Widened to a plain `string` at the engine boundary, deliberately. OUR generic has already proved
   * that `x` and every `series[].key` name a column of `data` — that is the guarantee the caller
   * gets. The engine's own `dataKey` type is a mapped conditional over the row shape, which
   * TypeScript cannot evaluate against a still-unresolved `T`, so it would reject the very keys it
   * just accepted. Handing it a key it can read costs nothing: the proof already happened upstream.
   */
  const xKey: string = x;

  /*
   * The band tier is keyed on the SAME categories as tier 1 and reuses its scale — see `band.tsx`
   * for why the obvious `allowDuplicatedCategory={false}` recipe silently mis-places labels once the
   * groups are unequal in size.
   */
  const bands = React.useMemo(() => (xGroup ? toBands(data.map((row) => String(row[xGroup as keyof T] ?? ""))) : null), [data, xGroup]);

  /* The screen-reader table: x + one column per series, formatted exactly like the plot. */
  /*
   * The screen-reader table. When the axis is banded the group is a real column here rather than a
   * visual flourish — a reader who cannot see the band tier still needs to know which quarter a
   * month belongs to.
   */
  const table = (
    <ChartDataTable
      caption={ariaLabel}
      rowHeader={xLabel ?? x}
      columns={[...(xGroup ? [xGroup] : []), ...series.map((s) => s.label)]}
      rows={data.map((row) => [
        formatCategory(row[x as keyof T]),
        ...(xGroup ? [String(row[xGroup as keyof T] ?? "")] : []),
        ...series.map((s) => {
          const v = row[s.key as keyof T];
          return typeof v === "number" ? formatValue(v) : String(v ?? "");
        }),
      ])}
    />
  );

  return (
    <ChartFrame
      component={component}
      ariaLabel={ariaLabel}
      height={height}
      isEmpty={data.length === 0}
      emptyMessage={emptyMessage}
      labels={labels}
      className={className}
      table={table}
      /* `start`, not `center`: a cartesian plot's ink begins at the top grid rule, so a legend
         hanging off that line reads as labelling it. The polar three pass `center`. */
      legendAlign="start"
      legendPlacement={legend === "none" ? undefined : legend}
      legend={legend === "none" ? undefined : <ChartLegendContent items={legendItems} placement={legend} />}
    >
      {(gid) => (
        <Root data={data as T[]} className={CHART_ROOT} margin={margin} layout={mark.kind === "bar" ? BAR_LAYOUT[mark.layout] : undefined}>
          {mark.kind === "area" && mark.fill === "gradient" ? (
            <defs>
              {series.map((s, i) => (
                <linearGradient key={s.key} id={`${gid}-${i}`} x1="0" y1="0" x2="0" y2="1" style={{ color: colors[i] }}>
                  <stop offset={AREA_GRADIENT_STOPS.fromOffset} stopColor="currentColor" stopOpacity={AREA_GRADIENT_STOPS.from} />
                  <stop offset={AREA_GRADIENT_STOPS.toOffset} stopColor="currentColor" stopOpacity={AREA_GRADIENT_STOPS.to} />
                </linearGradient>
              ))}
            </defs>
          ) : null}

          {grid ? <CartesianGrid vertical={isHorizontal} horizontal={!isHorizontal} stroke="currentColor" className={GRID} /> : null}

          {/*
           * `layout="bars"` swaps the axes' ROLES, not just recharts' `layout` string: the category
           * moves to Y and the value to X. Get this half wrong and the chart renders empty with no
           * error at all.
           */}
          <XAxis
            {...AXIS}
            type={isHorizontal ? "number" : "category"}
            dataKey={isHorizontal ? undefined : xKey}
            tick={{ className: AXIS_TICK, fill: "currentColor" }}
            tickFormatter={isHorizontal ? (v: unknown) => formatValue(Number(v)) : formatCategory}
            padding={mark.kind === "bar" ? undefined : X_AXIS_PADDING}
            tickMargin={mark.kind === "bar" ? 11 : undefined}
          >
            {xLabel ? <Label value={xLabel} fill="currentColor" className={AXIS_LABEL} position="bottom" /> : null}
          </XAxis>

          <YAxis
            {...AXIS}
            type={isHorizontal ? "category" : "number"}
            dataKey={isHorizontal ? xKey : undefined}
            tick={{ className: AXIS_TICK, fill: "currentColor" }}
            tickFormatter={isHorizontal ? formatCategory : (v: unknown) => formatValue(Number(v))}
          >
            {yLabel ? (
              <Label value={yLabel} fill="currentColor" className={AXIS_LABEL} style={{ textAnchor: "middle" }} angle={-90} position="insideLeft" />
            ) : null}
          </YAxis>

          {/*
           * The BAND tier — a second axis on the same categories and the same scale as tier 1, so a
           * band centre is exact at any group size. It carries no line and no ticks of its own; the
           * custom tick draws one label per run plus the rule between runs.
           */}
          {bands ? (
            isHorizontal ? (
              <YAxis
                yAxisId="jz-band"
                type="category"
                dataKey={xKey}
                orientation="left"
                interval={0}
                axisLine={false}
                tickLine={false}
                width={72}
                tick={<BandTick bands={bands} vertical />}
              />
            ) : (
              <XAxis
                xAxisId="jz-band"
                type="category"
                dataKey={xKey}
                orientation="bottom"
                interval={0}
                axisLine={false}
                tickLine={false}
                height={28}
                tick={<BandTick bands={bands} />}
              />
            )
          ) : null}

          {crossesZero ? <ReferenceLine {...(isHorizontal ? { x: 0 } : { y: 0 })} stroke="currentColor" className={ZERO_LINE} strokeWidth={1} /> : null}

          {tooltip ? (
            <Tooltip
              {...NO_ANIMATION}
              cursor={mark.kind === "bar" ? TOOLTIP_CURSOR.bar : TOOLTIP_CURSOR.line}
              content={<ChartTooltipContent colors={colorMap} labels={labelMap} formatValue={formatValue} formatLabel={formatCategory} tone={tooltipTone} />}
            />
          ) : null}

          {series.map((s, i) => {
            const color = colors[i];
            const last = i === series.length - 1;
            const key: string = s.key; // widened at the engine boundary — see `xKey` above

            if (mark.kind === "area") {
              return (
                <Area
                  key={s.key}
                  {...NO_ANIMATION}
                  className={AREA_BAND[mark.band]}
                  style={{ color }}
                  dataKey={key}
                  name={s.label}
                  type={mark.curve}
                  stroke="currentColor"
                  strokeWidth={2}
                  fill={mark.fill === "none" ? "none" : mark.fill === "gradient" ? `url(#${gid}-${i})` : "currentColor"}
                  fillOpacity={mark.fill === "gradient" ? AREA_FILL_OPACITY : mark.fill === "solid" ? AREA_SOLID_OPACITY : 0}
                  stackId={mark.stacked ? "a" : undefined}
                  activeDot={ACTIVE_DOT(color)}
                />
              );
            }

            if (mark.kind === "line") {
              return (
                <Line
                  key={s.key}
                  {...NO_ANIMATION}
                  style={{ color }}
                  dataKey={key}
                  name={s.label}
                  type={mark.curve}
                  stroke="currentColor"
                  strokeWidth={2}
                  {...(mark.dashed ? LINE_DASH : null)}
                  dot={mark.dots ? DOT(color) : false}
                  activeDot={ACTIVE_DOT(color)}
                />
              );
            }

            /*
             * The rounded cap goes on the TOPMOST stack member ONLY. Put one on every member and the
             * stack reads as separate floating bars — the single detail most easily missed here.
             */
            const radius = isHorizontal ? BAR_RADIUS_HORIZONTAL : BAR_RADIUS;
            return (
              <Bar
                key={s.key}
                {...NO_ANIMATION}
                style={{ color }}
                dataKey={key}
                name={s.label}
                fill="currentColor"
                maxBarSize={MAX_BAR_SIZE}
                stackId={mark.stacked ? "a" : undefined}
                radius={mark.stacked && !last ? undefined : [...radius]}
              />
            );
          })}
        </Root>
      )}
    </ChartFrame>
  );
}
