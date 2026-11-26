import { resolveMax } from './chunk-OEYKTHG7.js';
import { useCartesianColors, DEFAULT_PALETTE, POLAR_RADIUS_RINGS_DEFAULT, ChartDataTable, formatNumber, ChartFrame, RadarChart, POLAR_ROOT, MARGIN, PolarGrid, GRID, PolarAngleAxis, PolarRadiusAxis, Tooltip, TOOLTIP_CURSOR, NO_ANIMATION, ChartTooltipContent, Radar, ACTIVE_DOT, ChartLegendContent, POLAR_ANGLE_TICK_LIFT, Text, POLAR_ANGLE_TICK, POLAR_RADIUS_PILL_HEIGHT, POLAR_RADIUS_PILL_PAD_X, POLAR_RADIUS_PILL, POLAR_RADIUS_PILL_BASELINE } from './chunk-ED5UCYAV.js';
import { devWarn } from './chunk-SF3HCW4G.js';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

function AngleTick({ x = 0, y = 0, textAnchor, verticalAnchor, payload }) {
  const lift = POLAR_ANGLE_TICK_LIFT * Math.sin((payload?.coordinate ?? 0) * Math.PI / 180);
  return /* @__PURE__ */ jsx(Text, { x, y: y - lift, textAnchor, verticalAnchor, fill: "currentColor", className: POLAR_ANGLE_TICK, children: payload?.value });
}
var PILL_FALLBACK_WIDTH = 40;
function RadiusTick({ x = 0, y = 0, textAnchor, payload }) {
  const textRef = React.useRef(null);
  const rectRef = React.useRef(null);
  React.useEffect(() => {
    const text = textRef.current;
    const rect = rectRef.current;
    if (!text || !rect || typeof text.getBBox !== "function") return;
    const box = text.getBBox();
    if (box.width === 0 && box.height === 0) return;
    const width = Math.max(POLAR_RADIUS_PILL_HEIGHT, box.width + POLAR_RADIUS_PILL_PAD_X);
    rect.setAttribute("width", String(width));
    rect.setAttribute("x", String(x - width / 2));
  }, [x, y, payload?.value]);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(
      "rect",
      {
        ref: rectRef,
        x: x - PILL_FALLBACK_WIDTH / 2,
        y: y - POLAR_RADIUS_PILL_HEIGHT / 2,
        width: PILL_FALLBACK_WIDTH,
        height: POLAR_RADIUS_PILL_HEIGHT,
        rx: POLAR_RADIUS_PILL_HEIGHT / 2,
        className: POLAR_RADIUS_PILL
      }
    ),
    /* @__PURE__ */ jsx("text", { ref: textRef, x, y: y + POLAR_RADIUS_PILL_BASELINE, textAnchor, className: "recharts-text", children: /* @__PURE__ */ jsx("tspan", { x, dy: "0em", className: POLAR_ANGLE_TICK, children: payload?.value }) })
  ] });
}
function RadarChart2({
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
  "aria-label": ariaLabel
}) {
  const colors = useCartesianColors("RadarChart", series, palette);
  if (!Number.isSafeInteger(gridRings) || gridRings < 2) {
    devWarn(`<RadarChart> \`gridRings\` must be an integer of at least 2 \u2014 got ${gridRings}. The engine floors to 2 (the centre and the outer ring).`);
  }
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
  const domainMax = React.useMemo(() => {
    const values = [];
    for (const row of data) {
      for (const s of series) {
        const v = row[s.key];
        if (typeof v === "number") values.push(v);
      }
    }
    return resolveMax(max, values);
  }, [data, series, max]);
  const angleKey = angle;
  const table = /* @__PURE__ */ jsx(
    ChartDataTable,
    {
      caption: ariaLabel,
      rowHeader: angle,
      columns: series.map((s) => s.label),
      rows: data.map((row) => [
        String(row[angle] ?? ""),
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
      component: "RadarChart",
      ariaLabel,
      height,
      isEmpty: data.length === 0,
      emptyMessage,
      labels,
      className,
      table,
      legendPlacement: legend === "none" ? void 0 : legend,
      legend: legend === "none" ? void 0 : /* @__PURE__ */ jsx(ChartLegendContent, { items: legendItems, placement: legend }),
      children: () => /* @__PURE__ */ jsxs(
        RadarChart,
        {
          cx: "50%",
          cy: "50%",
          outerRadius: "100%",
          margin: MARGIN.radar,
          data,
          className: POLAR_ROOT,
          children: [
            /* @__PURE__ */ jsx(PolarGrid, { stroke: "currentColor", className: GRID }),
            /* @__PURE__ */ jsx(PolarAngleAxis, { dataKey: angleKey, stroke: "currentColor", tickLine: false, axisLine: false, tick: /* @__PURE__ */ jsx(AngleTick, {}) }),
            /* @__PURE__ */ jsx(
              PolarRadiusAxis,
              {
                angle: 90,
                axisLine: false,
                domain: [0, domainMax],
                tickCount: gridRings,
                textAnchor: "middle",
                tick: /* @__PURE__ */ jsx(RadiusTick, {})
              }
            ),
            tooltip ? /* @__PURE__ */ jsx(
              Tooltip,
              {
                ...NO_ANIMATION,
                cursor: TOOLTIP_CURSOR.line,
                content: /* @__PURE__ */ jsx(ChartTooltipContent, { colors: colorMap, labels: labelMap, formatValue, tone: tooltipTone })
              }
            ) : null,
            series.map((s, i) => {
              const color = colors[i];
              const key = s.key;
              return /* @__PURE__ */ jsx(
                Radar,
                {
                  ...NO_ANIMATION,
                  style: { color },
                  dataKey: key,
                  name: s.label,
                  stroke: "currentColor",
                  strokeWidth: 2,
                  strokeLinejoin: "round",
                  fill: "currentColor",
                  fillOpacity: 0.2,
                  activeDot: ACTIVE_DOT(color)
                },
                s.key
              );
            })
          ]
        }
      )
    }
  );
}

export { RadarChart2 as RadarChart };
//# sourceMappingURL=chunk-LY7IJOUF.js.map
//# sourceMappingURL=chunk-LY7IJOUF.js.map