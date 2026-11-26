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
var SOLID_BOX = "shadow-skeuomorphic ring-1 ring-transparent ring-inset";
var SOLID_GLOSS = "before:pointer-events-none before:absolute before:inset-px before:rounded-[7px] before:border before:border-white/12 before:[mask-image:linear-gradient(to_bottom,black,transparent)]";
var BOXED_BOX = "bg-primary shadow-skeuomorphic ring-1 ring-inset";
var BOX_RING = {
  neutral: "ring-primary",
  brand: "ring-brand",
  success: "ring-success",
  warning: "ring-warning",
  error: "ring-error_subtle",
  info: "ring-utility-blue-200"
};
var SUBTLE = {
  neutral: "bg-utility-neutral-50 text-utility-neutral-700 ring-1 ring-inset ring-utility-neutral-200",
  brand: "bg-utility-brand-50 text-utility-brand-700 ring-1 ring-inset ring-utility-brand-200",
  success: "bg-utility-green-50 text-utility-green-700 ring-1 ring-inset ring-utility-green-200",
  warning: "bg-utility-amber-50 text-utility-amber-700 ring-1 ring-inset ring-utility-amber-200",
  error: "bg-utility-red-50 text-utility-red-700 ring-1 ring-inset ring-utility-red-200",
  info: "bg-utility-blue-50 text-utility-blue-700 ring-1 ring-inset ring-utility-blue-200"
};
var FILL = {
  neutral: "bg-secondary-solid",
  brand: "bg-brand-solid",
  success: "bg-success-solid",
  warning: "bg-warning-solid",
  error: "bg-error-solid",
  info: "bg-utility-blue-500"
};
var WASH = {
  neutral: "bg-secondary text-tertiary",
  brand: "bg-brand-primary text-brand-secondary",
  success: "bg-success-primary text-success-primary",
  warning: "bg-warning-primary text-warning-primary",
  error: "bg-error-primary text-utility-red-700",
  info: "bg-utility-blue-50 text-utility-blue-600"
};
var WASH_RING = {
  neutral: "ring-1 ring-secondary ring-inset",
  brand: "ring-1 ring-utility-brand-200 ring-inset",
  success: "ring-1 ring-utility-green-200 ring-inset",
  warning: "ring-1 ring-utility-amber-200 ring-inset",
  error: "ring-1 ring-utility-red-200 ring-inset",
  info: "ring-1 ring-utility-blue-200 ring-inset"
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
var FG_HOVER = {
  neutral: "text-tertiary hover:text-secondary",
  brand: "text-brand-secondary hover:text-brand-secondary_hover",
  success: "text-success-primary hover:text-utility-green-700",
  warning: "text-warning-primary hover:text-utility-amber-700",
  error: "text-error-primary hover:text-utility-red-700",
  info: "text-utility-blue-600 hover:text-utility-blue-700"
};
var WASH_HOVER = {
  neutral: "hover:bg-secondary data-[loading]:bg-secondary",
  brand: "hover:bg-brand-primary data-[loading]:bg-brand-primary",
  success: "hover:bg-success-primary data-[loading]:bg-success-primary",
  warning: "hover:bg-warning-primary data-[loading]:bg-warning-primary",
  error: "hover:bg-error-primary data-[loading]:bg-error-primary",
  info: "hover:bg-utility-blue-50 data-[loading]:bg-utility-blue-50"
};
var ACCENT = {
  neutral: "text-utility-neutral-500",
  brand: "text-utility-brand-500",
  success: "text-utility-green-500",
  warning: "text-utility-amber-500",
  error: "text-utility-red-500",
  info: "text-utility-blue-500"
};
var GLYPH = {
  neutral: "text-fg-quaternary hover:text-fg-quaternary_hover",
  brand: "text-fg-brand-secondary hover:text-fg-brand-secondary_hover",
  success: "text-fg-success-primary hover:text-fg-success-primary_hover",
  warning: "text-fg-warning-primary hover:text-fg-warning-primary_hover",
  error: "text-fg-error-primary hover:text-fg-error-primary_hover",
  info: "text-utility-blue-600 hover:text-utility-blue-700"
};
var DISMISS = {
  neutral: "text-utility-neutral-600 hover:text-utility-neutral-700 hover:bg-utility-neutral-100",
  brand: "text-utility-brand-600 hover:text-utility-brand-700 hover:bg-utility-brand-100",
  success: "text-utility-green-600 hover:text-utility-green-700 hover:bg-utility-green-100",
  warning: "text-utility-amber-600 hover:text-utility-amber-700 hover:bg-utility-amber-100",
  error: "text-utility-red-600 hover:text-utility-red-700 hover:bg-utility-red-100",
  info: "text-utility-blue-600 hover:text-utility-blue-700 hover:bg-utility-blue-100"
};

export { ACCENT, BOXED_BOX, BOX_RING, DISMISS, FG, FG_HOVER, FILL, GLYPH, OUTLINE, SEMANTIC_COLORS, SOLID, SOLID_BOX, SOLID_GLOSS, SOLID_HOVER, SUBTLE, WASH, WASH_HOVER, WASH_RING, isSemanticColor };
//# sourceMappingURL=chunk-6T3QAO5K.js.map
//# sourceMappingURL=chunk-6T3QAO5K.js.map