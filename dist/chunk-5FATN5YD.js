import { SOLID } from './chunk-CME4DIML.js';
import { SEAMLESS_DOT } from './chunk-KNYKWUYX.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import * as React from 'react';
import { jsxs, Fragment, jsx } from 'react/jsx-runtime';

var DOT_FILL = {
  neutral: "bg-border-primary",
  brand: "bg-brand-solid",
  success: "bg-fg-success-secondary",
  warning: "bg-warning-solid",
  error: "bg-error-solid",
  info: "bg-utility-blue-500"
};
var DOT_SIZE = { sm: "size-2", md: "size-2.5", lg: "size-3" };
var BOX_SIZE = { sm: "size-3.5", md: "size-4", lg: "size-5" };
var COUNT_SQUARE = { sm: "size-4", md: "size-[1.125rem]", lg: "size-5" };
var COUNT_PILL = { sm: "h-4 min-w-4 px-1", md: "h-[1.125rem] min-w-[1.125rem] px-1", lg: "h-5 min-w-5 px-1" };
var COUNT_TEXT = { sm: "text-2xs", md: "text-xs", lg: "text-sm" };
var RING = "ring-[1.5px] ring-bg-primary";
var ICON_GLYPH = "text-fg-white [&_img]:size-full [&_img]:object-cover";
var ICON_GLYPH_SIZE = { round: "[&_svg]:size-[68%]", scalloped: "[&_svg]:size-[58%]" };
var SCALLOP_PATH = "M7.72237 1.77098C7.81734 2.00068 7.99965 2.18326 8.2292 2.27858L9.03413 2.61199C9.26384 2.70714 9.44635 2.88965 9.5415 3.11936C9.63665 3.34908 9.63665 3.60718 9.5415 3.83689L9.20833 4.64125C9.11313 4.87106 9.113 5.12943 9.20863 5.35913L9.54122 6.16325C9.58839 6.27702 9.61268 6.39897 9.6127 6.52214C9.61272 6.6453 9.58847 6.76726 9.54134 6.88105C9.4942 6.99484 9.42511 7.09823 9.33801 7.18531C9.2509 7.27238 9.14749 7.34144 9.03369 7.38854L8.22934 7.72171C7.99964 7.81669 7.81706 7.99899 7.72174 8.22855L7.38833 9.03348C7.29318 9.26319 7.11067 9.4457 6.88096 9.54085C6.65124 9.636 6.39314 9.636 6.16343 9.54085L5.35907 9.20767C5.12935 9.11276 4.87134 9.11295 4.64177 9.20821L3.83684 9.54115C3.60725 9.63608 3.34937 9.636 3.11984 9.54092C2.89032 9.44585 2.70791 9.26356 2.6127 9.03409L2.27918 8.22892C2.18421 7.99923 2.0019 7.81665 1.77235 7.72133L0.967421 7.38792C0.737807 7.29281 0.555355 7.11041 0.460169 6.88083C0.364983 6.65125 0.364854 6.39327 0.45981 6.16359L0.792984 5.35924C0.8879 5.12952 0.887707 4.87151 0.792445 4.64193L0.459749 3.83642C0.41258 3.72265 0.388291 3.60069 0.388272 3.47753C0.388252 3.35436 0.412501 3.2324 0.459634 3.11861C0.506767 3.00482 0.57586 2.90144 0.662965 2.81436C0.75007 2.72728 0.853479 2.65822 0.967283 2.61113L1.77164 2.27795C2.00113 2.18306 2.1836 2.00099 2.27899 1.7717L2.6124 0.966768C2.70755 0.737054 2.89006 0.554547 3.11978 0.459397C3.34949 0.364246 3.60759 0.364246 3.83731 0.459397L4.64166 0.792571C4.87138 0.887487 5.12939 0.887293 5.35897 0.792031L6.16424 0.459913C6.39392 0.364816 6.65197 0.364836 6.88164 0.459968C7.11131 0.555099 7.29379 0.737554 7.38895 0.967208L7.72247 1.77238L7.72237 1.77098Z";
var SCALLOP_MASK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='${SCALLOP_PATH}' fill='black'/%3E%3C/svg%3E")`;
var scallopStyle = {
  maskImage: SCALLOP_MASK,
  WebkitMaskImage: SCALLOP_MASK,
  maskSize: "100% 100%",
  WebkitMaskSize: "100% 100%",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat"
};
var DOT_GRADIENTS = "radial-gradient(43.75% 43.75% at 50% 28.75%, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.00) 100%), radial-gradient(50% 50% at 50% 50%, rgba(255, 255, 255, 0.00) 74.66%, rgba(255, 255, 255, 0.18) 100%), radial-gradient(75% 75% at 50% 0%, rgba(255, 255, 255, 0.00) 0%, rgba(255, 255, 255, 0.00) 50%, rgba(255, 255, 255, 0.08) 99%, rgba(255, 255, 255, 0.00) 100%)";
function DotReflection() {
  const id = React.useId();
  return /* @__PURE__ */ jsxs("svg", { viewBox: "0 0 7.2 2.85", fill: "none", className: "mt-[10%] h-[20%] w-[60%]", "aria-hidden": "true", children: [
    /* @__PURE__ */ jsx(
      "path",
      {
        d: "M7.2 1.83107C7.2 2.84235 5.58823 2.19729 3.6 2.19729C1.61177 2.19729 0 2.84235 0 1.83107C0 0.8198 1.61177 0 3.6 0C5.58823 0 7.2 0.8198 7.2 1.83107Z",
        fill: `url(#${id})`,
        fillOpacity: "0.4"
      }
    ),
    /* @__PURE__ */ jsx("defs", { children: /* @__PURE__ */ jsxs("linearGradient", { id, x1: "3.6", y1: "0", x2: "3.6", y2: "2.4", gradientUnits: "userSpaceOnUse", children: [
      /* @__PURE__ */ jsx("stop", { stopColor: "white" }),
      /* @__PURE__ */ jsx("stop", { offset: "1", stopColor: "white", stopOpacity: "0.1" })
    ] }) })
  ] });
}
function Indicator(props) {
  const { count, max, icon, shape = "round", color, size = "md", raised = false, pulse = false, bordered = false, seamless = false, label, className } = props;
  const isCount = count != null;
  const isIcon = !isCount && icon != null;
  const isSeamless = seamless && !isCount && !isIcon;
  const tone = color ?? (isCount ? "error" : isIcon ? "brand" : "neutral");
  const glyphNeedsSafeFill = isIcon && (tone === "neutral" || tone === "success");
  const fill = isSeamless ? SEAMLESS_DOT.fill : isCount || glyphNeedsSafeFill ? SOLID[tone] : DOT_FILL[tone];
  const scalloped = shape === "scalloped";
  const ring = bordered && !scalloped ? RING : "";
  const shapeClass = scalloped ? "" : "rounded-full";
  const shapeStyle = scalloped ? scallopStyle : void 0;
  const sr = label ? /* @__PURE__ */ jsx("span", { className: "sr-only", children: label }) : null;
  if (isCount) {
    const display = max != null && count > max ? `${max}+` : String(count);
    const box = display.length > 1 ? COUNT_PILL[size] : COUNT_SQUARE[size];
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(
        "span",
        {
          "aria-hidden": "true",
          style: shapeStyle,
          className: cn("inline-flex items-center justify-center rounded-full font-semibold text-fg-white", box, fill, ring, className),
          children: /* @__PURE__ */ jsx("span", { className: cn("leading-none", COUNT_TEXT[size]), children: display })
        }
      ),
      sr
    ] });
  }
  if (isIcon) {
    return /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(
        "span",
        {
          "aria-hidden": "true",
          style: shapeStyle,
          className: cn(
            "inline-flex items-center justify-center overflow-hidden",
            ICON_GLYPH,
            ICON_GLYPH_SIZE[shape],
            shapeClass,
            BOX_SIZE[size],
            fill,
            ring,
            className
          ),
          children: icon
        }
      ),
      sr
    ] });
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsxs("span", { "aria-hidden": "true", className: cn("relative inline-flex", isSeamless ? SEAMLESS_DOT.box : DOT_SIZE[size], className), children: [
      pulse ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("absolute -inset-[18%] animate-ping rounded-full opacity-60", fill) }) : null,
      /* @__PURE__ */ jsx("span", { style: raised ? { backgroundImage: DOT_GRADIENTS } : void 0, className: cn("relative flex size-full justify-center rounded-full", fill, ring), children: raised ? /* @__PURE__ */ jsx(DotReflection, {}) : null })
    ] }),
    sr
  ] });
}
Indicator.displayName = "Indicator";

export { Indicator };
//# sourceMappingURL=chunk-5FATN5YD.js.map
//# sourceMappingURL=chunk-5FATN5YD.js.map