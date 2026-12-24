// src/lib/surface.ts
var SURFACE_PADDINGS = ["none", "sm", "md", "lg"];
var SURFACE_BASE = "rounded-xl";
var SURFACE_EDGE = "ring-1 ring-secondary ring-inset";
var CARD_SURFACE_VARIANTS = ["outlined", "subtle"];
var SURFACE_SHADOWS = ["none", "xs", "sm", "md", "lg", "xl", "2xl"];
var SURFACE_SHADOW = {
  none: "",
  xs: "shadow-xs",
  sm: "shadow-sm",
  md: "shadow-md",
  lg: "shadow-lg",
  xl: "shadow-xl",
  "2xl": "shadow-2xl"
};
var SURFACE_FILL = {
  outlined: { flat: "bg-primary", lifted: "bg-primary_alt" },
  subtle: { flat: "bg-sunken", lifted: "bg-sunken" }
};
function surfaceBox(variant, shadow) {
  const fill = SURFACE_FILL[variant][shadow === "none" ? "flat" : "lifted"];
  return shadow === "none" ? `${fill} ${SURFACE_EDGE}` : `${fill} ${SURFACE_EDGE} ${SURFACE_SHADOW[shadow]}`;
}
var SURFACE_EDGE_OVERLAY = "relative isolate after:pointer-events-none after:absolute after:inset-0 after:z-4 after:rounded-[inherit] after:ring-1 after:ring-secondary after:ring-inset";
var SURFACE_PADDING = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-6"
};

export { CARD_SURFACE_VARIANTS, SURFACE_BASE, SURFACE_EDGE_OVERLAY, SURFACE_PADDING, SURFACE_PADDINGS, SURFACE_SHADOWS, surfaceBox };
//# sourceMappingURL=chunk-45Y2ZGNK.js.map
//# sourceMappingURL=chunk-45Y2ZGNK.js.map