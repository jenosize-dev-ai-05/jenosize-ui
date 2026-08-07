// src/lib/color.ts
var SEMANTIC_COLORS = ["neutral", "brand", "success", "warning", "error", "info"];
function isSemanticColor(x) {
  return typeof x === "string" && SEMANTIC_COLORS.includes(x);
}
var SOLID = {
  neutral: "bg-secondary-solid text-fg-white",
  brand: "bg-brand-solid text-fg-white",
  success: "bg-success-solid text-fg-white",
  warning: "bg-warning-solid text-fg-white",
  error: "bg-error-solid text-fg-white",
  info: "bg-utility-blue-600 text-fg-white"
};
var SOLID_HOVER = {
  neutral: "hover:bg-secondary-solid_hover data-[loading]:bg-secondary-solid_hover",
  brand: "hover:bg-brand-solid_hover data-[loading]:bg-brand-solid_hover",
  success: "hover:bg-success-solid_hover data-[loading]:bg-success-solid_hover",
  warning: "hover:bg-warning-solid_hover data-[loading]:bg-warning-solid_hover",
  error: "hover:bg-error-solid_hover data-[loading]:bg-error-solid_hover",
  info: "hover:bg-utility-blue-700 data-[loading]:bg-utility-blue-700"
};
var SUBTLE = {
  neutral: "bg-utility-neutral-50 text-utility-neutral-700 ring-1 ring-inset ring-utility-neutral-200",
  brand: "bg-utility-brand-50 text-utility-brand-700 ring-1 ring-inset ring-utility-brand-200",
  success: "bg-utility-green-50 text-utility-green-700 ring-1 ring-inset ring-utility-green-200",
  warning: "bg-utility-amber-50 text-utility-amber-700 ring-1 ring-inset ring-utility-amber-200",
  error: "bg-utility-red-50 text-utility-red-700 ring-1 ring-inset ring-utility-red-200",
  info: "bg-utility-blue-50 text-utility-blue-700 ring-1 ring-inset ring-utility-blue-200"
};
var OUTLINE = {
  neutral: "bg-primary text-secondary ring-1 ring-inset ring-primary",
  brand: "bg-primary text-utility-brand-700 ring-1 ring-inset ring-utility-brand-200",
  success: "bg-primary text-utility-green-700 ring-1 ring-inset ring-utility-green-200",
  warning: "bg-primary text-utility-amber-700 ring-1 ring-inset ring-utility-amber-200",
  error: "bg-primary text-utility-red-700 ring-1 ring-inset ring-utility-red-200",
  info: "bg-primary text-utility-blue-700 ring-1 ring-inset ring-utility-blue-200"
};
var FG = {
  neutral: "text-tertiary",
  brand: "text-brand-secondary",
  success: "text-success-primary",
  warning: "text-warning-primary",
  error: "text-error-primary",
  info: "text-utility-blue-600"
};
var ACCENT = {
  neutral: "text-utility-neutral-500",
  brand: "text-utility-brand-500",
  success: "text-utility-green-500",
  warning: "text-utility-amber-500",
  error: "text-utility-red-500",
  info: "text-utility-blue-500"
};
var DISMISS = {
  neutral: "text-utility-neutral-600 hover:text-utility-neutral-700 hover:bg-utility-neutral-100",
  brand: "text-utility-brand-600 hover:text-utility-brand-700 hover:bg-utility-brand-100",
  success: "text-utility-green-600 hover:text-utility-green-700 hover:bg-utility-green-100",
  warning: "text-utility-amber-600 hover:text-utility-amber-700 hover:bg-utility-amber-100",
  error: "text-utility-red-600 hover:text-utility-red-700 hover:bg-utility-red-100",
  info: "text-utility-blue-600 hover:text-utility-blue-700 hover:bg-utility-blue-100"
};

export { ACCENT, DISMISS, FG, OUTLINE, SEMANTIC_COLORS, SOLID, SOLID_HOVER, SUBTLE, isSemanticColor };
//# sourceMappingURL=chunk-CME4DIML.js.map
//# sourceMappingURL=chunk-CME4DIML.js.map