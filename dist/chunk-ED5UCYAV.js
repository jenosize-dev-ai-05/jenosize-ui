import { TOOLTIP_TONE, TOOLTIP_SWATCH } from './chunk-7LSUUEAF.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnPositiveInt, devWarn } from './chunk-SF3HCW4G.js';
import { token } from './chunk-3ZEEGXYF.js';
import { ResponsiveContainer } from 'recharts';
export { Area, AreaChart, Bar, BarChart, CartesianGrid, Label, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, RadialBar, RadialBarChart, ReferenceLine, Text, Tooltip, XAxis, YAxis } from 'recharts';
import * as React2 from 'react';
import { useRef, useLayoutEffect } from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

// src/components/chart/shared.ts
var CHART_ROOT = "text-tertiary [&_.recharts-text]:text-xs";
var POLAR_ROOT = "font-medium text-tertiary [&_.recharts-polar-grid]:text-utility-neutral-100 [&_.recharts-text]:text-xs";
var MARGIN = {
  line: { left: 5, right: 5, top: 12, bottom: 16 },
  bar: { left: 4, right: 0, top: 12, bottom: 18 },
  /** `bars` layout needs room for the category labels down the left edge. */
  barsLayout: { left: 12, right: 8, top: 12, bottom: 8 },
  /** Pie and Radial draw nothing outside the arc, so their box IS the disc. */
  polar: { left: 0, right: 0, top: 0, bottom: 0 },
  /**
   * The radar's is NOT `polar`, and the asymmetry is the whole point: **this margin IS the band its
   * spoke labels are painted in**, so it is half a text width to the sides and half a line height
   * above and below.
   *
   * Recharts derives the radius as `outerRadius × min(width − left − right, height − top − bottom) / 2`,
   * so pairing this with `outerRadius="100%"` makes the constraint exact — the ring grows until the
   * labels touch the box and stops. The previous pairing (a zero margin and a `72%` guess) got both
   * ends wrong at once: 45px of dead space above and below at a wide size, and clipped labels
   * ("Coverage" → "Cove") the moment a side legend narrowed the plot, because a percentage of
   * `min(w, h)` cannot know how wide a word is.
   *
   * The numbers are measured, not guessed: an angle tick is anchored `POLAR_ANGLE_TICK_SIZE` (17px)
   * outside the ring, and the widest label in the demos ("Coverage") is 56px × 15px, so 32 ends
   * clears a label with a little air. **The sides do NOT carry that same 17px**, which is why they
   * are 64 and not 73: a wide radar is bound by its HEIGHT, so the side band is never the binding
   * constraint there, and in a NARROW one every pixel of side margin comes straight off the radius
   * (a 147px-wide plot is already down to r≈10). **They are a band, not a guarantee** — SVG text
   * does not wrap, so a spoke label materially longer than that, in a plot materially narrower than
   * a card, will still run past the edge. Nothing short of measuring the text can fix that, and the
   * radius has to be decided before there is a tick to measure.
   */
  radar: { left: 64, right: 64, top: 32, bottom: 32 }
};
var AXIS = {
  fill: "currentColor",
  axisLine: false,
  tickLine: false,
  interval: "preserveStartEnd"
};
var X_AXIS_PADDING = { left: 10, right: 10 };
var AXIS_TICK = "text-quaternary";
var AXIS_LABEL = "text-xs! font-medium";
var GRID = "text-utility-neutral-100";
var ZERO_LINE = "text-utility-neutral-300";
var BAND_SEPARATOR = "text-utility-neutral-200";
var TOOLTIP_CURSOR = {
  line: { className: "stroke-utility-brand-600 stroke-2" },
  bar: { className: "fill-utility-neutral-200/20" }
};
var AREA_BAND = {
  detached: "[&_.recharts-area-area]:translate-y-1.5 [&_.recharts-area-area]:[clip-path:inset(0_0_6px_0)]",
  flush: ""
};
var AREA_FILL_OPACITY = 0.1;
var AREA_SOLID_OPACITY = 0.25;
var AREA_GRADIENT_STOPS = { from: 0.7, to: 0, fromOffset: "5%", toOffset: "95%" };
var LINE_DASH = { strokeDasharray: "6 4", strokeLinecap: "butt" };
var DOT_SIZE = { r: 3, activeR: 4, strokeWidth: 2 };
var dot = (color, r) => ({
  className: "fill-bg-primary",
  style: { color },
  stroke: "currentColor",
  strokeDasharray: "none",
  strokeWidth: DOT_SIZE.strokeWidth,
  r
});
var DOT = (color) => dot(color, DOT_SIZE.r);
var ACTIVE_DOT = (color) => dot(color, DOT_SIZE.activeR);
var NO_ANIMATION = { isAnimationActive: false };
var TOOLTIP_FOLLOW = "transform 400ms ease";
var MAX_BAR_SIZE = 32;
var BAR_RADIUS = [6, 6, 0, 0];
var BAR_RADIUS_HORIZONTAL = [0, 6, 6, 0];
var BAR_LAYOUT = { columns: "horizontal", bars: "vertical" };
var PIE_SIZE = {
  xs: { height: 160, outer: 80 },
  sm: { height: 200, outer: 100 },
  md: { height: 240, outer: 120 },
  lg: { height: 280, outer: 140 }
};
var PIE_DONUT = {
  thin: 0.65,
  regular: 0.5,
  thick: 0.35
};
var RADIAL_SIZE = {
  xs: {
    height: 172,
    inner: 52,
    outer: 86,
    label: "text-xl font-semibold",
    description: "text-xs font-medium",
    labelDy: "1.25em",
    descriptionDy: "-1.175em"
  },
  sm: {
    height: 220,
    inner: 61,
    outer: 110,
    label: "text-display-xs font-semibold",
    description: "text-xs font-medium",
    labelDy: "1.15em",
    descriptionDy: "-1.35em"
  },
  md: {
    height: 264,
    inner: 74,
    outer: 132,
    label: "text-display-sm font-semibold",
    description: "text-sm font-medium",
    labelDy: "1.075em",
    descriptionDy: "-1.45em"
  },
  lg: {
    height: 308,
    inner: 84,
    outer: 154,
    label: "text-display-md font-semibold",
    description: "text-sm font-medium",
    labelDy: "1.05em",
    descriptionDy: "-1.5em"
  }
};
var RADIAL_TRACK = { className: "fill-utility-neutral-100" };
var POLAR_HOVER = [
  "[&_.recharts-radial-bar-sector]:transition-opacity",
  "[&_.recharts-radial-bar-sectors:hover_.recharts-radial-bar-sector:not(:hover)]:opacity-40",
  "[&_.recharts-pie-sector]:transition-opacity",
  "[&_.recharts-pie:hover_.recharts-pie-sector:not(:hover)]:opacity-40"
].join(" ");
var POLAR_ANGLE_TICK = "fill-utility-neutral-700 text-xs font-medium";
var POLAR_RADIUS_PILL = "fill-utility-neutral-50 stroke-border-secondary_alt stroke-1";
var POLAR_ANGLE_TICK_LIFT = 9;
var POLAR_RADIUS_PILL_HEIGHT = 20;
var POLAR_RADIUS_PILL_PAD_X = 10;
var POLAR_RADIUS_PILL_BASELINE = 4;
var POLAR_RADIUS_RINGS_DEFAULT = 4;
var LEGEND = {
  list: "flex flex-wrap",
  horizontal: "flex-row justify-center gap-3",
  vertical: "flex-col items-start gap-1",
  item: "flex items-center gap-2 text-sm text-tertiary",
  swatch: "block size-2 shrink-0 rounded-full bg-current ring-[0.5px] ring-secondary_alt ring-inset"
};
var LEGEND_GAP = { vertical: "gap-4", horizontal: "gap-2" };
var TOOLTIP = {
  layout: "flex flex-col gap-0.5 px-2.5 py-1.5",
  /** The row box. Its `text-*` colour comes from the tone — see `ChartTooltip.tsx`. */
  row: "flex items-center gap-1.5"
};
var EMPTY = "flex items-center justify-center text-sm text-tertiary";
var formatNumber = (value) => value.toLocaleString();

// src/components/chart/labels.ts
var CHART_LABELS = {
  empty: "No data to display"
};
function ChartFrame({
  ariaLabel,
  height,
  isEmpty,
  emptyMessage,
  labels,
  component,
  className,
  table,
  legend,
  legendPlacement = "bottom",
  legendAlign = "center",
  children
}) {
  warnPositiveInt(component, "height", height);
  const t = useLabels("chart", CHART_LABELS, labels);
  const gradientId = `jz-chart-${React2.useId().replaceAll(/[^a-zA-Z0-9]/g, "")}`;
  const legendNode = !isEmpty && legend ? legend : null;
  const isBeside = legendPlacement === "left" || legendPlacement === "right";
  const isFirst = legendPlacement === "top" || legendPlacement === "left";
  const plot = isEmpty ? /* @__PURE__ */ jsx("div", { className: EMPTY, style: { height }, children: emptyMessage ?? t.empty }) : (
    /*
     * The plot is hidden from assistive tech, and the table below is the WHOLE accessible story.
     *
     * The alternative was recharts' `accessibilityLayer`, which buys keyboard tooltip traversal.
     * Measured, it puts `role="application"` and `tabindex="0"` on the `<svg>` — axe passes it,
     * but `role="application"` tells a screen reader to hand every keystroke to the widget, and
     * that is a large claim for a static plot. Leaving the SVG exposed instead is worse: its
     * axis and legend text would be announced as loose fragments AROUND the table, so the same
     * numbers get read twice, once meaninglessly. One representation, and it is the real one.
     *
     * **It defaults to `true` in recharts 3, so declining it means saying so.** The clone below
     * is that declaration, and it is done HERE rather than at four chart roots so a fifth chart
     * cannot forget it. Two things it fixes at once: the UA focus ring the tabbable `<svg>` drew
     * around the whole plot on click, and the `aria-hidden` + focusable contradiction that ring
     * was the visible symptom of — a wrapper cannot hide something the tab order still reaches.
     *
     * `[&_:focus]:outline-none` covers what that clone CANNOT reach. recharts 3 renders its
     * paint order as a stack of `<g class="recharts-zIndex-layer_*" tabindex="-1">` portals, and
     * `tabindex="-1"` is set unconditionally — no prop turns it off. An SVG element does not get
     * the mouse-focus exemption a `<div>` does, so a plain CLICK anywhere on the plot focuses
     * whichever layer was hit and Chrome paints its UA ring (`auto 5px`) around that layer's
     * bounding box: the whole plot rect on a cartesian chart, the hovered wedge's box on a pie.
     * A blanket `:focus` reset is safe HERE and only here — the subtree is `aria-hidden`, holds
     * nothing interactive, and nothing in it is reachable by keyboard to need a ring.
     */
    /*
     * `min-w-0` is load-bearing beside a legend: a flex item's `min-width: auto` floors it at
     * min-content, and `ResponsiveContainer` reports the width it is GIVEN, so without this the plot
     * refuses to shrink and pushes the legend off the card instead.
     */
    /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: cn("[&_:focus]:outline-none", isBeside && legendNode && "min-w-0 flex-1"), style: { height }, children: /* @__PURE__ */ jsx(ResponsiveContainer, { initialDimension: { width: 1, height: 1 }, width: "100%", height: "100%", children: React2.cloneElement(children(gradientId), { accessibilityLayer: false }) }) })
  );
  return /* @__PURE__ */ jsxs("figure", { "aria-label": ariaLabel, className: cn("m-0 w-full", className), children: [
    legendNode ? /* @__PURE__ */ jsxs(
      "div",
      {
        className: cn(
          "flex",
          isBeside ? cn("flex-row", LEGEND_GAP.vertical, legendAlign === "start" ? "items-start" : "items-center") : cn("flex-col", LEGEND_GAP.horizontal)
        ),
        children: [
          isFirst ? /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: "shrink-0", children: legendNode }) : null,
          plot,
          isFirst ? null : /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: "shrink-0", children: legendNode })
        ]
      }
    ) : plot,
    table
  ] });
}
function ChartLegendContent({ items, placement }) {
  const isVertical = placement === "left" || placement === "right";
  return /* @__PURE__ */ jsx("ul", { className: cn(LEGEND.list, isVertical ? LEGEND.vertical : LEGEND.horizontal), children: items.map((item, index) => /* @__PURE__ */ jsxs("li", { className: LEGEND.item, style: { color: item.color }, children: [
    /* @__PURE__ */ jsx("span", { className: LEGEND.swatch }),
    /* @__PURE__ */ jsx("span", { className: "text-tertiary", children: item.label })
  ] }, `${item.label}-${index}`)) });
}
var keyOf = (entry, labels) => {
  const datum = entry.payload?.["name"];
  for (const candidate of [entry.dataKey, entry.name, datum]) {
    const key = typeof candidate === "string" || typeof candidate === "number" ? String(candidate) : "";
    if (key && labels[key] !== void 0) return key;
  }
  return String(datum ?? entry.name ?? entry.dataKey ?? "");
};
var APPEARANCE_FRAMES = 2;
function usePointerFollow(active) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!active) return;
    const wrapper = ref.current?.closest(".recharts-tooltip-wrapper");
    if (!wrapper) return;
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    wrapper.style.transition = "none";
    let frame = 0;
    let remaining = APPEARANCE_FRAMES;
    const arm = () => {
      if (remaining-- > 0) {
        frame = requestAnimationFrame(arm);
        return;
      }
      wrapper.style.transition = TOOLTIP_FOLLOW;
    };
    frame = requestAnimationFrame(arm);
    return () => {
      cancelAnimationFrame(frame);
      wrapper.style.transition = "";
    };
  }, [active]);
  return ref;
}
function ChartTooltipContent({ colors, labels, formatValue, formatLabel, tone = "surface", active, payload, label }) {
  const ref = usePointerFollow(active === true);
  if (!active || !payload || payload.length === 0) return null;
  const t = TOOLTIP_TONE[tone];
  const surface = cn(TOOLTIP.layout, t.surface);
  const format = (value) => typeof value === "number" ? formatValue(value) : String(value ?? "");
  if (payload.length === 1) {
    const entry = payload[0];
    const key = keyOf(entry, labels);
    return /* @__PURE__ */ jsxs("div", { ref, className: surface, children: [
      /* @__PURE__ */ jsx("p", { className: t.title, children: format(entry.value) }),
      /* @__PURE__ */ jsx("p", { className: cn(TOOLTIP.row, t.supporting), children: labels[key] ?? key })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { ref, className: surface, children: [
    /* @__PURE__ */ jsx("p", { className: t.title, children: formatLabel ? formatLabel(label) : String(label ?? "") }),
    payload.map((entry, index) => {
      const key = keyOf(entry, labels);
      return (
        /* The series colour rides as an inline `style` — on this row it is not type, it is what the
           `bg-current` swatch reads, and a style always beats the tone's `text-*` class. The tone's
           own colour is re-applied to the inner span, which IS type. */
        /* @__PURE__ */ jsxs("p", { className: cn(TOOLTIP.row, t.supporting), style: { color: colors[key] }, children: [
          /* @__PURE__ */ jsx("span", { className: TOOLTIP_SWATCH }),
          /* @__PURE__ */ jsxs("span", { className: t.supporting, children: [
            labels[key] ?? key,
            ": ",
            format(entry.value)
          ] })
        ] }, `${key}-${index}`)
      );
    })
  ] });
}
function ChartDataTable({ caption, rowHeader, columns, rows }) {
  return /* @__PURE__ */ jsx("div", { className: "sr-only", children: /* @__PURE__ */ jsxs("table", { children: [
    caption ? /* @__PURE__ */ jsx("caption", { children: caption }) : null,
    /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
      /* @__PURE__ */ jsx("th", { scope: "col", children: rowHeader }),
      columns.map((column, i) => /* @__PURE__ */ jsx("th", { scope: "col", children: column }, `${column}-${i}`))
    ] }) }),
    /* @__PURE__ */ jsx("tbody", { children: rows.map((row, i) => /* @__PURE__ */ jsxs("tr", { children: [
      /* @__PURE__ */ jsx("th", { scope: "row", children: row[0] }),
      row.slice(1).map((cell, j) => /* @__PURE__ */ jsx("td", { children: cell }, j))
    ] }, i)) })
  ] }) });
}
var BRAND = [
  // `token()` rather than the literal it returns: identical string, but the NAME is checked against the
  // generated union, so a mistyped stop is a compile error instead of a series that paints nothing.
  token("utility-brand-700"),
  token("utility-brand-600"),
  token("utility-brand-500"),
  token("utility-brand-400"),
  token("utility-brand-300"),
  token("utility-brand-200")
];
BRAND.length;
var DEFAULT_PALETTE = [];
function paletteRamp(palette) {
  return palette.length > 0 ? palette : BRAND;
}
function paletteLength(palette) {
  return paletteRamp(palette).length;
}
function seriesColor(color, index, palette) {
  if (color) return color;
  const ramp = paletteRamp(palette);
  return ramp[index % ramp.length];
}
var FORMER_HUES = {
  brand: "utility-brand-600",
  blue: "utility-blue-600",
  green: "utility-green-600",
  amber: "utility-amber-600",
  red: "utility-red-600",
  neutral: "utility-neutral-600"
};
function warnChartColor(component, where, value) {
  const replacement = FORMER_HUES[value];
  if (replacement) {
    devWarn(
      `<${component}> ${where} is "${value}", which is now the CSS colour of that name, not the house token it used to mean. Use token("${replacement}").`
    );
    return;
  }
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) {
    devWarn(
      `<${component}> ${where} is "${value}", which is not a CSS colour. Pass a colour VALUE ("#e11d48", "oklch(62% .21 25)") or token("utility-blue-600") \u2014 not a class name.`
    );
  }
}
function useSeriesColors(component, total, resolve, steps) {
  const colors = React2.useMemo(() => Array.from({ length: total }, (_, i) => resolve(i)), [total, resolve]);
  const joined = colors.join("|");
  React2.useEffect(() => {
    if (total > steps) {
      devWarn(
        `<${component}> has ${total} series but the palette has ${steps} steps \u2014 colours repeat from series ${steps + 1}. Give the extra series an explicit \`color\`, or pass a longer \`palette\`.`
      );
    }
    const seen = /* @__PURE__ */ new Set();
    for (const [i, value] of joined.split("|").entries()) {
      if (!value || seen.has(value)) continue;
      seen.add(value);
      warnChartColor(component, `series ${i + 1}'s colour`, value);
    }
  }, [component, total, steps, joined]);
  return colors;
}
function useCartesianColors(component, series, palette) {
  const resolve = React2.useCallback((i) => seriesColor(series[i]?.color, i, palette), [series, palette]);
  return useSeriesColors(component, series.length, resolve, paletteLength(palette));
}

export { ACTIVE_DOT, AREA_BAND, AREA_FILL_OPACITY, AREA_GRADIENT_STOPS, AREA_SOLID_OPACITY, AXIS, AXIS_LABEL, AXIS_TICK, BAND_SEPARATOR, BAR_LAYOUT, BAR_RADIUS, BAR_RADIUS_HORIZONTAL, CHART_ROOT, ChartDataTable, ChartFrame, ChartLegendContent, ChartTooltipContent, DEFAULT_PALETTE, DOT, GRID, LINE_DASH, MARGIN, MAX_BAR_SIZE, NO_ANIMATION, PIE_DONUT, PIE_SIZE, POLAR_ANGLE_TICK, POLAR_ANGLE_TICK_LIFT, POLAR_HOVER, POLAR_RADIUS_PILL, POLAR_RADIUS_PILL_BASELINE, POLAR_RADIUS_PILL_HEIGHT, POLAR_RADIUS_PILL_PAD_X, POLAR_RADIUS_RINGS_DEFAULT, POLAR_ROOT, RADIAL_SIZE, RADIAL_TRACK, TOOLTIP_CURSOR, X_AXIS_PADDING, ZERO_LINE, formatNumber, paletteLength, seriesColor, useCartesianColors, useSeriesColors };
//# sourceMappingURL=chunk-ED5UCYAV.js.map
//# sourceMappingURL=chunk-ED5UCYAV.js.map