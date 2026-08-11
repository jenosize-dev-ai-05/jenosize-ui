import { usePolarData, resolveMax } from './chunk-OLLD2BZN.js';
import { DEFAULT_PALETTE, RADIAL_SIZE, ChartDataTable, formatNumber, ChartFrame, RadialBarChart, MARGIN, PolarAngleAxis, Tooltip, NO_ANIMATION, ChartTooltipContent, RadialBar, RADIAL_TRACK, POLAR_ROOT, POLAR_HOVER, ChartLegendContent } from './chunk-22M75A3N.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { jsx, jsxs } from 'react/jsx-runtime';

function RadialChart({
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
  "aria-label": ariaLabel
}) {
  const { rows, legendItems, colorMap, labelMap } = usePolarData("RadialChart", data, palette);
  const geometry = RADIAL_SIZE[size];
  const domainMax = resolveMax(
    max,
    rows.map((row) => row.value)
  );
  const table = /* @__PURE__ */ jsx(ChartDataTable, { caption: ariaLabel, rowHeader: "Ring", columns: ["Value"], rows: rows.map((row) => [row.name, formatValue(row.value)]) });
  return /* @__PURE__ */ jsx(
    ChartFrame,
    {
      component: "RadialChart",
      ariaLabel,
      height: geometry.height,
      isEmpty: data.length === 0,
      emptyMessage,
      labels,
      className,
      table,
      legendPlacement: legend === "none" ? void 0 : legend,
      legend: legend === "none" ? void 0 : /* @__PURE__ */ jsx(ChartLegendContent, { items: legendItems, placement: legend }),
      children: () => /* @__PURE__ */ jsxs(
        RadialBarChart,
        {
          data: rows,
          className: cn(POLAR_ROOT, POLAR_HOVER),
          margin: MARGIN.polar,
          innerRadius: geometry.inner,
          outerRadius: geometry.outer,
          startAngle: 90,
          endAngle: 450,
          children: [
            /* @__PURE__ */ jsx(PolarAngleAxis, { tick: false, type: "number", domain: [0, domainMax], reversed: true }),
            tooltip ? /* @__PURE__ */ jsx(
              Tooltip,
              {
                ...NO_ANIMATION,
                cursor: false,
                content: /* @__PURE__ */ jsx(ChartTooltipContent, { colors: colorMap, labels: labelMap, formatValue, tone: tooltipTone })
              }
            ) : null,
            /* @__PURE__ */ jsx(RadialBar, { ...NO_ANIMATION, dataKey: "value", cornerRadius: 99, fill: "currentColor", background: track ? RADIAL_TRACK : false }),
            label || description ? /* @__PURE__ */ jsxs("text", { x: "50%", y: "50%", textAnchor: "middle", dominantBaseline: "middle", children: [
              description ? /* @__PURE__ */ jsx("tspan", { x: "50%", dy: geometry.descriptionDy, className: `fill-current text-tertiary ${geometry.description}`, children: description }) : null,
              label ? /* @__PURE__ */ jsx("tspan", { x: "50%", dy: description ? geometry.labelDy : "1%", className: `fill-current text-primary ${geometry.label}`, children: label }) : null
            ] }) : null
          ]
        }
      )
    }
  );
}

export { RadialChart };
//# sourceMappingURL=chunk-ULGCGKOE.js.map
//# sourceMappingURL=chunk-ULGCGKOE.js.map