import { FG_HOVER, WASH_HOVER, BOXED_BOX, BOX_RING, SOLID, SOLID_HOVER, SOLID_BOX, SOLID_GLOSS } from './chunk-MCQG4H6T.js';
import { overflowClasses } from './chunk-DWKILXHE.js';
import { useSeamlessSlot, SEAMLESS_CONTROL, SEAMLESS_INHERIT_FG, SEAMLESS_FILL_COUPLED_FG } from './chunk-7ZM7SNCZ.js';
import { Slot } from './chunk-52IFGFTL.js';
import { LoaderCircleIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnNeedsName } from './chunk-QDYE5LVT.js';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var BASE_CORE = "relative inline-flex items-center justify-center font-semibold cursor-pointer transition duration-100 ease-linear [&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";
var FOCUS_OUTSET = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var FOCUS_INSET = "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2";
var FOCUS_TONE = { error: "outline-focus-ring-error" };
var SECONDARY_TEXT = { ...FG_HOVER, neutral: "text-secondary hover:text-secondary_hover" };
var GHOST_TEXT = FG_HOVER;
var SOFT_WASH = WASH_HOVER;
var LINK_BASE = "group justify-normal rounded-sm";
var DEFAULT_COLOR = {
  primary: "brand",
  secondary: "neutral",
  tertiary: "neutral",
  link: "brand"
};
function variantClasses(variant, color) {
  switch (variant) {
    case "primary": {
      return cn(SOLID[color], SOLID_HOVER[color], SOLID_BOX, FOCUS_TONE[color], SOLID_GLOSS);
    }
    case "secondary": {
      return cn(BOXED_BOX, BOX_RING[color], SECONDARY_TEXT[color], SOFT_WASH[color], FOCUS_TONE[color]);
    }
    case "tertiary": {
      return cn(GHOST_TEXT[color], SOFT_WASH[color], FOCUS_TONE[color]);
    }
    case "link": {
      return cn(LINK_BASE, GHOST_TEXT[color], FOCUS_TONE[color]);
    }
  }
}
var LINK_LABEL = cn("underline decoration-transparent transition-colors duration-100 ease-linear", "underline-offset-2 group-hover:decoration-current");
var XS_ICON = "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]";
var SLOT_ICON = {
  xs: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  sm: "[&>svg]:size-5",
  md: "[&>svg]:size-5",
  lg: "[&>svg]:size-5",
  xl: "[&>svg]:size-5"
};
var SPINNER_SIZE = { xs: "size-4", sm: "size-5", md: "size-5", lg: "size-5", xl: "size-5" };
var SIZE = {
  xs: "h-8 px-2.5 text-sm gap-1 rounded-lg " + XS_ICON,
  sm: "h-9 px-3 text-sm gap-1 rounded-lg",
  md: "h-10 px-3.5 text-sm gap-1 rounded-lg",
  lg: "h-11 px-4 text-md gap-1.5 rounded-lg",
  xl: "h-12 px-4.5 text-md gap-1.5 rounded-lg"
};
var ICON_ONLY_SIZE = {
  xs: "h-8 w-8 p-0 gap-0 rounded-lg " + XS_ICON,
  sm: "h-9 w-9 p-0 gap-0 rounded-lg",
  md: "h-10 w-10 p-0 gap-0 rounded-lg",
  lg: "h-11 w-11 p-0 gap-0 rounded-lg",
  xl: "h-12 w-12 p-0 gap-0 rounded-lg"
};
var WRAP_SIZE = {
  xs: "h-auto min-h-8 py-1.5",
  sm: "h-auto min-h-9 py-2",
  md: "h-auto min-h-10 py-2.5",
  lg: "h-auto min-h-11 py-2.5",
  xl: "h-auto min-h-12 py-3"
};
var LINK_SIZE = {
  xs: "text-sm gap-1 underline-offset-[3px] " + XS_ICON,
  sm: "text-sm gap-1 underline-offset-[3px]",
  md: "text-sm gap-1 underline-offset-4",
  lg: "text-md gap-1.5 underline-offset-4",
  xl: "text-md gap-1.5 underline-offset-4"
};
function Glyph({ className, children }) {
  return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex shrink-0", className), children });
}
function Button(props) {
  const {
    render,
    variant = "primary",
    color,
    size = "md",
    leading,
    trailing,
    iconOnly = false,
    loading = false,
    showTextWhileLoading = false,
    noTextPadding = false,
    fullWidth = false,
    overflow = "truncate",
    seamless = false,
    disabled = false,
    type = "button",
    className,
    children,
    ...rest
  } = props;
  const seamlessSlot = useSeamlessSlot();
  warnNeedsName("Button iconOnly", !iconOnly || "aria-label" in rest || "aria-labelledby" in rest, "`aria-label` or `aria-labelledby`");
  const isLinkType = variant === "link";
  const effColor = color ?? DEFAULT_COLOR[variant];
  const isDisabled = disabled || loading;
  const hideContent = loading && !showTextWhileLoading;
  const inlineSpinner = loading && showTextWhileLoading;
  const effSize = seamlessSlot ? seamlessSlot.size : size;
  const sizeClasses = isLinkType ? LINK_SIZE[effSize] : iconOnly ? ICON_ONLY_SIZE[effSize] : SIZE[effSize];
  const effOverflow = iconOnly ? "visible" : overflow;
  const ovf = overflowClasses(effOverflow, { shrinkRoot: false });
  const wrapSize = effOverflow === "wrap" && !isLinkType ? WRAP_SIZE[effSize] : void 0;
  const focusCls = !seamless ? FOCUS_OUTSET : seamlessSlot ? "outline-hidden" : FOCUS_INSET;
  const seamlessCls = seamless ? cn(SEAMLESS_CONTROL, SEAMLESS_FILL_COUPLED_FG.has(variant) && SEAMLESS_INHERIT_FG) : void 0;
  const className_ = cn(
    BASE_CORE,
    ovf.root,
    focusCls,
    variantClasses(variant, effColor),
    sizeClasses,
    wrapSize,
    seamlessCls,
    // UUI loading: FULL opacity + pointer lock (the `disabled` attribute stays for
    // behavior/a11y, but its opacity-50 fade must not apply). Resolved here in JS
    // instead of a data-[loading]:opacity-100 override so CSS order can't flip it.
    loading ? "pointer-events-none cursor-default" : "disabled:cursor-not-allowed disabled:opacity-50",
    fullWidth && "w-full",
    className
  );
  const label = iconOnly ? /* @__PURE__ */ jsx("span", { className: "sr-only", children }) : isLinkType ? /* @__PURE__ */ jsx("span", { className: cn(LINK_LABEL, ovf.label, hideContent && "invisible"), children }) : /* @__PURE__ */ jsx("span", { className: cn(!noTextPadding && "px-0.5", ovf.label, hideContent && "invisible"), children });
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    inlineSpinner ? /* @__PURE__ */ jsx(Glyph, { children: /* @__PURE__ */ jsx(LoaderCircleIcon, { className: cn(SPINNER_SIZE[effSize], "animate-spin") }) }) : leading ? /* @__PURE__ */ jsx(Slot, { className: cn(SLOT_ICON[effSize], hideContent && "invisible"), children: leading }) : null,
    hideContent ? /* @__PURE__ */ jsx(LoaderCircleIcon, { className: cn(SPINNER_SIZE[effSize], "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-spin") }) : null,
    label,
    !iconOnly && !inlineSpinner && trailing ? /* @__PURE__ */ jsx(Slot, { className: cn(SLOT_ICON[effSize], hideContent && "invisible"), children: trailing }) : null
  ] });
  const element = useRender({
    defaultTagName: "button",
    render,
    props: mergeProps(
      {
        type,
        className: className_,
        children: content,
        disabled: isDisabled,
        "aria-busy": loading || void 0,
        // Hook for the per-variant data-[loading] hover-fill styles (UUI parity).
        ...loading && { "data-loading": "" }
      },
      rest
    )
  });
  return element;
}

export { Button };
//# sourceMappingURL=chunk-OACWA4TC.js.map
//# sourceMappingURL=chunk-OACWA4TC.js.map