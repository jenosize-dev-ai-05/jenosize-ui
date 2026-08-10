import { SURFACE_BASE, SURFACE_VARIANT, SURFACE_PADDING } from './chunk-MFJP5FA7.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var OPTION_ROW_GAP = {
  md: "gap-2",
  lg: "gap-3"
};
var OPTION_TEXT_GAP = {
  md: "",
  lg: "gap-0.5"
};
var OPTION_TEXT_SIZE = {
  md: "text-sm",
  lg: "text-md"
};
function optionLabelClass(size) {
  return cn("font-medium text-secondary", OPTION_TEXT_SIZE[size]);
}
function optionHintClass(size) {
  return cn("font-normal text-tertiary", OPTION_TEXT_SIZE[size]);
}
function optionCardClasses(size, opts = {}) {
  return cn(
    SURFACE_BASE,
    SURFACE_VARIANT.outlined,
    "w-full transition-colors duration-100 ease-linear",
    size === "md" ? SURFACE_PADDING.sm : SURFACE_PADDING.md,
    "has-[[data-checked]]:ring-2 has-[[data-checked]]:ring-brand",
    opts.disabled && "cursor-not-allowed"
  );
}
function ControlText(props) {
  const { size, label, hint, labelId, hintId, className } = props;
  const hasLabel = label != null && label !== "";
  const hasHint = hint != null && hint !== "";
  if (!hasLabel && !hasHint) return null;
  return /* @__PURE__ */ jsxs("span", { className: cn("flex flex-col", OPTION_TEXT_GAP[size], className), children: [
    hasLabel ? /* @__PURE__ */ jsx("span", { id: labelId, className: optionLabelClass(size), children: label }) : null,
    hasHint ? /* @__PURE__ */ jsx(
      "span",
      {
        id: hintId,
        "aria-hidden": hasLabel ? void 0 : true,
        className: optionHintClass(size),
        children: hint
      }
    ) : null
  ] });
}
ControlText.displayName = "ControlText";
function OptionRow(props) {
  const { size, control, label, hint, labelId, hintId, bordered = false, disabled = false, className, ...labelProps } = props;
  return /* @__PURE__ */ jsxs(
    "label",
    {
      className: cn(
        "inline-flex items-start select-none",
        OPTION_ROW_GAP[size],
        disabled ? "cursor-not-allowed" : "cursor-pointer",
        bordered && optionCardClasses(size, { disabled }),
        className
      ),
      ...labelProps,
      children: [
        control,
        /* @__PURE__ */ jsx(ControlText, { size, label, hint, labelId, hintId })
      ]
    }
  );
}
OptionRow.displayName = "OptionRow";

export { OptionRow };
//# sourceMappingURL=chunk-GTHJWR3Q.js.map
//# sourceMappingURL=chunk-GTHJWR3Q.js.map