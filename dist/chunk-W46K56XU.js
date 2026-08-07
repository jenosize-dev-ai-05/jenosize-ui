import { SOLID, SOLID_HOVER } from './chunk-CME4DIML.js';
import { overflowClasses } from './chunk-DWKILXHE.js';
import { useSeamlessSlot, SEAMLESS_CONTROL, SEAMLESS_INHERIT_FG, SEAMLESS_FILL_COUPLED_FG } from './chunk-KNYKWUYX.js';
import { Slot } from './chunk-52IFGFTL.js';
import { LoaderCircleIcon } from './chunk-24TO7E32.js';
import { warnNeedsName } from './chunk-GCVA3OIV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var BASE_CORE = "relative inline-flex items-center justify-center font-semibold cursor-pointer transition duration-100 ease-linear [&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";
var FOCUS_OUTSET = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var FOCUS_INSET = "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2";
var GLOSS = "before:pointer-events-none before:absolute before:inset-px before:rounded-[7px] before:border before:border-white/12 before:[mask-image:linear-gradient(to_bottom,black,transparent)]";
var ICON_SOLID = "[&_svg]:text-fg-white/60 hover:[&_svg]:text-fg-white/70";
var BOX_ICON = {
  neutral: "[&_svg]:text-fg-quaternary hover:[&_svg]:text-fg-quaternary_hover",
  brand: "[&_svg]:text-fg-brand-secondary hover:[&_svg]:text-fg-brand-secondary_hover",
  success: "[&_svg]:text-utility-green-500 hover:[&_svg]:text-utility-green-700",
  warning: "[&_svg]:text-utility-amber-500 hover:[&_svg]:text-utility-amber-700",
  error: "[&_svg]:text-fg-error-secondary hover:[&_svg]:text-error-primary",
  info: "[&_svg]:text-utility-blue-500 hover:[&_svg]:text-utility-blue-700"
};
var BOX_RING = {
  neutral: "ring-primary",
  brand: "ring-brand",
  success: "ring-success",
  warning: "ring-warning",
  error: "ring-error_subtle",
  info: "ring-utility-blue-200"
};
var FOCUS_TONE = { error: "outline-focus-ring-error" };
var SECONDARY_TEXT = {
  neutral: "text-secondary hover:text-secondary_hover",
  brand: "text-brand-secondary hover:text-brand-secondary_hover",
  success: "text-success-primary hover:text-utility-green-700",
  warning: "text-warning-primary hover:text-utility-amber-700",
  error: "text-error-primary hover:text-utility-red-700",
  info: "text-utility-blue-600 hover:text-utility-blue-700"
};
var GHOST_TEXT = {
  neutral: "text-tertiary hover:text-secondary",
  brand: "text-brand-secondary hover:text-brand-secondary_hover",
  success: "text-success-primary hover:text-utility-green-700",
  warning: "text-warning-primary hover:text-utility-amber-700",
  error: "text-error-primary hover:text-utility-red-700",
  info: "text-utility-blue-600 hover:text-utility-blue-700"
};
var SOFT_WASH = {
  neutral: "hover:bg-secondary data-[loading]:bg-secondary",
  brand: "hover:bg-brand-primary data-[loading]:bg-brand-primary",
  success: "hover:bg-success-primary data-[loading]:bg-success-primary",
  warning: "hover:bg-warning-primary data-[loading]:bg-warning-primary",
  error: "hover:bg-error-primary data-[loading]:bg-error-primary",
  info: "hover:bg-utility-blue-50 data-[loading]:bg-utility-blue-50"
};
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
      return cn(SOLID[color], SOLID_HOVER[color], "shadow-skeuomorphic ring-1 ring-transparent ring-inset", FOCUS_TONE[color], ICON_SOLID, GLOSS);
    }
    case "secondary": {
      return cn(
        "bg-primary shadow-skeuomorphic ring-1 ring-inset",
        BOX_RING[color],
        SECONDARY_TEXT[color],
        SOFT_WASH[color],
        FOCUS_TONE[color],
        BOX_ICON[color]
      );
    }
    case "tertiary": {
      return cn(GHOST_TEXT[color], SOFT_WASH[color], FOCUS_TONE[color], BOX_ICON[color]);
    }
    case "link": {
      return cn(LINK_BASE, GHOST_TEXT[color], FOCUS_TONE[color], BOX_ICON[color]);
    }
  }
}
var LINK_LABEL_BASE = "underline decoration-transparent transition-colors duration-100 ease-linear";
var LINK_LABEL = {
  neutral: cn(LINK_LABEL_BASE, "group-hover:decoration-fg-quaternary"),
  brand: cn(LINK_LABEL_BASE, "group-hover:decoration-fg-brand-secondary"),
  success: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
  warning: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
  error: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
  info: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current")
};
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
  const label = iconOnly ? /* @__PURE__ */ jsx("span", { className: "sr-only", children }) : isLinkType ? /* @__PURE__ */ jsx("span", { className: cn(LINK_LABEL[effColor], ovf.label, hideContent && "invisible"), children }) : /* @__PURE__ */ jsx("span", { className: cn(!noTextPadding && "px-0.5", ovf.label, hideContent && "invisible"), children });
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
//# sourceMappingURL=chunk-W46K56XU.js.map
//# sourceMappingURL=chunk-W46K56XU.js.map