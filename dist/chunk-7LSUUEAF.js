import { token } from './chunk-3ZEEGXYF.js';

// src/lib/tooltip-surface.ts
var TOOLTIP_SWATCH = "block size-1.5 shrink-0 rounded-full bg-current";
var TOOLTIP_BOX = "rounded-lg shadow-lg";
var TOOLTIP_TONE = {
  surface: {
    surface: `${TOOLTIP_BOX} bg-primary_alt ring-1 ring-inset ring-secondary_alt`,
    title: "text-xs font-semibold text-primary",
    supporting: "text-xs font-medium text-tertiary",
    arrowFill: token("bg-primary_alt"),
    arrowStroke: token("border-secondary_alt")
  },
  inverse: {
    surface: `${TOOLTIP_BOX} bg-primary-solid`,
    title: "text-xs font-semibold text-fg-white",
    supporting: "text-xs font-medium text-tooltip-supporting-text",
    arrowFill: token("bg-primary-solid"),
    arrowStroke: null
  }
};

export { TOOLTIP_SWATCH, TOOLTIP_TONE };
//# sourceMappingURL=chunk-7LSUUEAF.js.map
//# sourceMappingURL=chunk-7LSUUEAF.js.map