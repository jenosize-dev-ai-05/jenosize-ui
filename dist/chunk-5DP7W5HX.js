import { useCartesianColors, DEFAULT_PALETTE, BarChart, LineChart, AreaChart, MARGIN, ChartDataTable, formatNumber, ChartFrame, BAR_LAYOUT, CHART_ROOT, AREA_GRADIENT_STOPS, CartesianGrid, GRID, XAxis, X_AXIS_PADDING, AXIS_TICK, AXIS, Label, AXIS_LABEL, YAxis, ReferenceLine, ZERO_LINE, Tooltip, TOOLTIP_CURSOR, NO_ANIMATION, ChartTooltipContent, Area, AREA_FILL_OPACITY, AREA_SOLID_OPACITY, AREA_BAND, ACTIVE_DOT, Line, LINE_DASH, DOT, Bar, BAR_RADIUS_HORIZONTAL, BAR_RADIUS, MAX_BAR_SIZE, ChartLegendContent, BAND_SEPARATOR } from './chunk-22M75A3N.js';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

function toBands(groupValues) {
  const bands = [];
  for (const [index, label] of groupValues.entries()) {
    const last = bands.at(-1);
    if (last && last.label === label && last.endIndex === index - 1) {
      last.endIndex = index;
    } else {
      bands.push({ label, startIndex: index, endIndex: index });
    }
  }
  return bands;
}
function BandTick({ x = 0, y = 0, width = 0, height = 0, index = 0, visibleTicksCount = 1, bands = [], vertical = false }) {
  const band = bands.find((b) => b.startIndex === index);
  if (!band) return null;
  const span = vertical ? height : width;
  const bandSize = visibleTicksCount > 0 ? span / visibleTicksCount : 0;
  const shift = (band.endIndex - band.startIndex) / 2 * bandSize;
  const separator = band.startIndex > 0 ? bandSize / 2 : null;
  if (vertical) {
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      separator === null ? null : /* @__PURE__ */ jsx("line", { x1: x - 6, x2: x + 6, y1: y - separator, y2: y - separator, stroke: "currentColor", className: BAND_SEPARATOR }),
      /* @__PURE__ */ jsx("text", { x, y: y + shift, textAnchor: "end", dominantBaseline: "middle", fill: "currentColor", className: AXIS_TICK, children: band.label })
    ] });
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    separator === null ? null : /* @__PURE__ */ jsx("line", { x1: x - separator, x2: x - separator, y1: y - 4, y2: y + 12, stroke: "currentColor", className: BAND_SEPARATOR }),
    /* @__PURE__ */ jsx("text", { x: x + shift, y: y + 12, textAnchor: "middle", fill: "currentColor", className: AXIS_TICK, children: band.label })
  ] });
}
var ROOT_BY_KIND = {
  area: AreaChart,
  line: LineChart,
  bar: BarChart
};
function Cartesian({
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
  "aria-label": ariaLabel
}) {
  const colors = useCartesianColors(component, series, palette);
  const { colorMap, labelMap } = React.useMemo(() => {
    const colorMap2 = {};
    const labelMap2 = {};
    for (const [i, s] of series.entries()) {
      colorMap2[s.key] = colors[i] ?? "";
      labelMap2[s.key] = s.label;
    }
    return { colorMap: colorMap2, labelMap: labelMap2 };
  }, [series, colors]);
  const legendItems = React.useMemo(() => series.map((s, i) => ({ label: s.label, color: colors[i] ?? "" })), [series, colors]);
  const formatCategory = React.useCallback((value) => formatX ? formatX(value) : String(value ?? ""), [formatX]);
  const crossesZero = React.useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const row of data) {
      for (const s of series) {
        const v = row[s.key];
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
  const margin = mark.kind === "bar" ? isHorizontal ? MARGIN.barsLayout : MARGIN.bar : MARGIN.line;
  const xKey = x;
  const bands = React.useMemo(() => xGroup ? toBands(data.map((row) => String(row[xGroup] ?? ""))) : null, [data, xGroup]);
  const table = /* @__PURE__ */ jsx(
    ChartDataTable,
    {
      caption: ariaLabel,
      rowHeader: xLabel ?? x,
      columns: [...xGroup ? [xGroup] : [], ...series.map((s) => s.label)],
      rows: data.map((row) => [
        formatCategory(row[x]),
        ...xGroup ? [String(row[xGroup] ?? "")] : [],
        ...series.map((s) => {
          const v = row[s.key];
          return typeof v === "number" ? formatValue(v) : String(v ?? "");
        })
      ])
    }
  );
  return /* @__PURE__ */ jsx(
    ChartFrame,
    {
      component,
      ariaLabel,
      height,
      isEmpty: data.length === 0,
      emptyMessage,
      labels,
      className,
      table,
      legendAlign: "start",
      legendPlacement: legend === "none" ? void 0 : legend,
      legend: legend === "none" ? void 0 : /* @__PURE__ */ jsx(ChartLegendContent, { items: legendItems, placement: legend }),
      children: (gid) => /* @__PURE__ */ jsxs(Root, { data, className: CHART_ROOT, margin, layout: mark.kind === "bar" ? BAR_LAYOUT[mark.layout] : void 0, children: [
        mark.kind === "area" && mark.fill === "gradient" ? /* @__PURE__ */ jsx("defs", { children: series.map((s, i) => /* @__PURE__ */ jsxs("linearGradient", { id: `${gid}-${i}`, x1: "0", y1: "0", x2: "0", y2: "1", style: { color: colors[i] }, children: [
          /* @__PURE__ */ jsx("stop", { offset: AREA_GRADIENT_STOPS.fromOffset, stopColor: "currentColor", stopOpacity: AREA_GRADIENT_STOPS.from }),
          /* @__PURE__ */ jsx("stop", { offset: AREA_GRADIENT_STOPS.toOffset, stopColor: "currentColor", stopOpacity: AREA_GRADIENT_STOPS.to })
        ] }, s.key)) }) : null,
        grid ? /* @__PURE__ */ jsx(CartesianGrid, { vertical: isHorizontal, horizontal: !isHorizontal, stroke: "currentColor", className: GRID }) : null,
        /* @__PURE__ */ jsx(
          XAxis,
          {
            ...AXIS,
            type: isHorizontal ? "number" : "category",
            dataKey: isHorizontal ? void 0 : xKey,
            tick: { className: AXIS_TICK, fill: "currentColor" },
            tickFormatter: isHorizontal ? (v) => formatValue(Number(v)) : formatCategory,
            padding: mark.kind === "bar" ? void 0 : X_AXIS_PADDING,
            tickMargin: mark.kind === "bar" ? 11 : void 0,
            children: xLabel ? /* @__PURE__ */ jsx(Label, { value: xLabel, fill: "currentColor", className: AXIS_LABEL, position: "bottom" }) : null
          }
        ),
        /* @__PURE__ */ jsx(
          YAxis,
          {
            ...AXIS,
            type: isHorizontal ? "category" : "number",
            dataKey: isHorizontal ? xKey : void 0,
            tick: { className: AXIS_TICK, fill: "currentColor" },
            tickFormatter: isHorizontal ? formatCategory : (v) => formatValue(Number(v)),
            children: yLabel ? /* @__PURE__ */ jsx(Label, { value: yLabel, fill: "currentColor", className: AXIS_LABEL, style: { textAnchor: "middle" }, angle: -90, position: "insideLeft" }) : null
          }
        ),
        bands ? isHorizontal ? /* @__PURE__ */ jsx(
          YAxis,
          {
            yAxisId: "jz-band",
            type: "category",
            dataKey: xKey,
            orientation: "left",
            interval: 0,
            axisLine: false,
            tickLine: false,
            width: 72,
            tick: /* @__PURE__ */ jsx(BandTick, { bands, vertical: true })
          }
        ) : /* @__PURE__ */ jsx(
          XAxis,
          {
            xAxisId: "jz-band",
            type: "category",
            dataKey: xKey,
            orientation: "bottom",
            interval: 0,
            axisLine: false,
            tickLine: false,
            height: 28,
            tick: /* @__PURE__ */ jsx(BandTick, { bands })
          }
        ) : null,
        crossesZero ? /* @__PURE__ */ jsx(ReferenceLine, { ...isHorizontal ? { x: 0 } : { y: 0 }, stroke: "currentColor", className: ZERO_LINE, strokeWidth: 1 }) : null,
        tooltip ? /* @__PURE__ */ jsx(
          Tooltip,
          {
            ...NO_ANIMATION,
            cursor: mark.kind === "bar" ? TOOLTIP_CURSOR.bar : TOOLTIP_CURSOR.line,
            content: /* @__PURE__ */ jsx(ChartTooltipContent, { colors: colorMap, labels: labelMap, formatValue, formatLabel: formatCategory, tone: tooltipTone })
          }
        ) : null,
        series.map((s, i) => {
          const color = colors[i];
          const last = i === series.length - 1;
          const key = s.key;
          if (mark.kind === "area") {
            return /* @__PURE__ */ jsx(
              Area,
              {
                ...NO_ANIMATION,
                className: AREA_BAND[mark.band],
                style: { color },
                dataKey: key,
                name: s.label,
                type: mark.curve,
                stroke: "currentColor",
                strokeWidth: 2,
                fill: mark.fill === "none" ? "none" : mark.fill === "gradient" ? `url(#${gid}-${i})` : "currentColor",
                fillOpacity: mark.fill === "gradient" ? AREA_FILL_OPACITY : mark.fill === "solid" ? AREA_SOLID_OPACITY : 0,
                stackId: mark.stacked ? "a" : void 0,
                activeDot: ACTIVE_DOT(color)
              },
              s.key
            );
          }
          if (mark.kind === "line") {
            return /* @__PURE__ */ jsx(
              Line,
              {
                ...NO_ANIMATION,
                style: { color },
                dataKey: key,
                name: s.label,
                type: mark.curve,
                stroke: "currentColor",
                strokeWidth: 2,
                ...mark.dashed ? LINE_DASH : null,
                dot: mark.dots ? DOT(color) : false,
                activeDot: ACTIVE_DOT(color)
              },
              s.key
            );
          }
          const radius = isHorizontal ? BAR_RADIUS_HORIZONTAL : BAR_RADIUS;
          return /* @__PURE__ */ jsx(
            Bar,
            {
              ...NO_ANIMATION,
              style: { color },
              dataKey: key,
              name: s.label,
              fill: "currentColor",
              maxBarSize: MAX_BAR_SIZE,
              stackId: mark.stacked ? "a" : void 0,
              radius: mark.stacked && !last ? void 0 : [...radius]
            },
            s.key
          );
        })
      ] })
    }
  );
}

export { Cartesian };
//# sourceMappingURL=chunk-5DP7W5HX.js.map
//# sourceMappingURL=chunk-5DP7W5HX.js.map