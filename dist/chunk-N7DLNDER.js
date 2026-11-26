import { usePolarData } from './chunk-OEYKTHG7.js';
import { DEFAULT_PALETTE, PIE_SIZE, PIE_DONUT, ChartDataTable, formatNumber, ChartFrame, PieChart, MARGIN, Tooltip, NO_ANIMATION, ChartTooltipContent, Pie, POLAR_ROOT, POLAR_HOVER, ChartLegendContent } from './chunk-ED5UCYAV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { jsx, jsxs } from 'react/jsx-runtime';

function PieChart2({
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
  "aria-label": ariaLabel
}) {
  const { rows, legendItems, colorMap, labelMap } = usePolarData("PieChart", data, palette);
  const geometry = PIE_SIZE[size];
  const innerRadius = donut === false ? 0 : Math.round(geometry.outer * PIE_DONUT[donut]);
  const table = /* @__PURE__ */ jsx(ChartDataTable, { caption: ariaLabel, rowHeader: "Category", columns: ["Value"], rows: rows.map((row) => [row.name, formatValue(row.value)]) });
  return /* @__PURE__ */ jsx(
    ChartFrame,
    {
      component: "PieChart",
      ariaLabel,
      height: geometry.height,
      isEmpty: data.length === 0,
      emptyMessage,
      labels,
      className,
      table,
      legendPlacement: legend === "none" ? void 0 : legend,
      legend: legend === "none" ? void 0 : /* @__PURE__ */ jsx(ChartLegendContent, { items: legendItems, placement: legend }),
      children: () => /* @__PURE__ */ jsxs(PieChart, { className: cn(POLAR_ROOT, POLAR_HOVER), margin: MARGIN.polar, children: [
        tooltip ? /* @__PURE__ */ jsx(Tooltip, { ...NO_ANIMATION, content: /* @__PURE__ */ jsx(ChartTooltipContent, { colors: colorMap, labels: labelMap, formatValue, tone: tooltipTone }) }) : null,
        /* @__PURE__ */ jsx(
          Pie,
          {
            ...NO_ANIMATION,
            rootTabIndex: -1,
            data: rows,
            dataKey: "value",
            nameKey: "name",
            startAngle: -270,
            endAngle: -630,
            stroke: "none",
            fill: "currentColor",
            innerRadius,
            outerRadius: geometry.outer
          }
        )
      ] })
    }
  );
}

export { PieChart2 as PieChart };
//# sourceMappingURL=chunk-N7DLNDER.js.map
//# sourceMappingURL=chunk-N7DLNDER.js.map