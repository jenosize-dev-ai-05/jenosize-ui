import { FILL } from './chunk-MCQG4H6T.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnNeedsName, warnRange, devWarn } from './chunk-QDYE5LVT.js';
import 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var TRACK = "relative w-full overflow-hidden rounded-full bg-tertiary";
var TRACK_SIZE = { sm: "h-1.5", md: "h-2" };
var FILL_BASE = "size-full rounded-full transition-transform duration-75 ease-linear";
var NOTCH = "absolute inset-y-0 w-1 -translate-x-1/2 bg-primary transition-[left] duration-75 ease-linear";
var VALUE_TEXT = "shrink-0 text-sm font-medium text-tertiary tabular-nums";
var BUBBLE = "absolute rounded-[10px] bg-primary_alt px-3 py-2 shadow-lg ring-1 ring-secondary_alt ring-inset";
var BUBBLE_TEXT = "text-xs font-semibold text-tertiary tabular-nums";
var POSITION = {
  right: { wrap: "flex items-center gap-3" },
  bottom: { wrap: "flex flex-col items-end gap-2" },
  "top-floating": { wrap: "relative flex flex-col items-end gap-2", bubble: "-top-2 -translate-x-1/2 -translate-y-full" },
  "bottom-floating": { wrap: "relative flex flex-col items-end gap-2", bubble: "-bottom-2 -translate-x-1/2 translate-y-full" }
};
var DEFAULT_FORMAT_VALUE = (_value, percent) => `${Math.round(percent)}%`;
function Progress(props) {
  const {
    value,
    min = 0,
    max = 100,
    overage = false,
    valuePosition = "none",
    formatValue,
    size = "md",
    color = "brand",
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    className
  } = props;
  warnNeedsName("Progress", Boolean(ariaLabel || ariaLabelledBy), "`aria-label` or `aria-labelledby`");
  warnRange("Progress", "value", value, min, overage ? null : max);
  if (max <= min) devWarn(`<Progress> \`max\` (${max}) must be greater than \`min\` (${min}).`);
  const span = max - min;
  const rawPercent = span > 0 ? (value - min) * 100 / span : 0;
  const overflowing = overage && Number.isFinite(rawPercent) && rawPercent > 100;
  const paintPercent = Math.min(100, Math.max(0, rawPercent));
  const readoutPercent = overflowing ? rawPercent : paintPercent;
  const notchPercent = overflowing ? 1e4 / rawPercent : null;
  const text = (formatValue ?? DEFAULT_FORMAT_VALUE)(value, readoutPercent);
  const track = /* @__PURE__ */ jsxs(
    "div",
    {
      role: "progressbar",
      "aria-valuenow": value,
      "aria-valuemin": min,
      "aria-valuemax": max,
      "aria-valuetext": formatValue || overflowing ? text : void 0,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      className: cn(TRACK, TRACK_SIZE[size], valuePosition === "none" && className),
      children: [
        /* @__PURE__ */ jsx("div", { className: cn(FILL_BASE, FILL[color]), style: { transform: `translateX(-${100 - paintPercent}%)` } }),
        notchPercent !== null && /* @__PURE__ */ jsx("div", { "aria-hidden": true, className: NOTCH, style: { left: `${notchPercent}%` } })
      ]
    }
  );
  if (valuePosition === "none") return track;
  const position = POSITION[valuePosition];
  const floating = position.bubble;
  return /* @__PURE__ */ jsxs("div", { className: cn(position.wrap, className), children: [
    track,
    floating ? /* @__PURE__ */ jsx("div", { className: cn(BUBBLE, floating), style: { left: `${paintPercent}%` }, children: /* @__PURE__ */ jsx("div", { className: BUBBLE_TEXT, children: text }) }) : /* @__PURE__ */ jsx("span", { className: VALUE_TEXT, children: text })
  ] });
}

export { Progress };
//# sourceMappingURL=chunk-33TOK7ES.js.map
//# sourceMappingURL=chunk-33TOK7ES.js.map