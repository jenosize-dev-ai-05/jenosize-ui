// src/lib/surface.ts
var SURFACE_VARIANTS = ["elevated", "outlined", "subtle"];
var SURFACE_PADDINGS = ["none", "sm", "md", "lg"];
var SURFACE_BASE = "rounded-xl";
var SURFACE_VARIANT = {
  elevated: "bg-primary_alt shadow-sm ring-1 ring-secondary ring-inset",
  outlined: "bg-primary ring-1 ring-secondary ring-inset",
  subtle: "bg-sunken ring-1 ring-secondary ring-inset"
};
var SURFACE_EDGE_OVERLAY = "relative isolate after:pointer-events-none after:absolute after:inset-0 after:z-4 after:rounded-[inherit] after:ring-1 after:ring-secondary after:ring-inset";
var SURFACE_PADDING = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-6"
};

export { SURFACE_BASE, SURFACE_EDGE_OVERLAY, SURFACE_PADDING, SURFACE_PADDINGS, SURFACE_VARIANT, SURFACE_VARIANTS };
//# sourceMappingURL=chunk-MFJP5FA7.js.map
//# sourceMappingURL=chunk-MFJP5FA7.js.map