import { cn } from './chunk-ZSNJ6UA3.js';
import 'react';
import { jsx } from 'react/jsx-runtime';

var MEASURE_CAP = 24;
function widestCandidates(labels) {
  if (labels.length <= MEASURE_CAP) return labels;
  return [...labels].sort((a, b) => b.length - a.length).slice(0, MEASURE_CAP);
}
function IntrinsicWidth({ candidates, className }) {
  if (candidates.length === 0) return null;
  return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("invisible col-start-1 row-start-1 h-0 overflow-hidden", className), children: widestCandidates(candidates).map((label, i) => (
    // `block` so each candidate is its own line box: the parent's max-content width then
    // resolves to the widest LINE, which is exactly the number we want.
    /* @__PURE__ */ jsx("span", { className: "block whitespace-nowrap", children: label }, `${label}-${i}`)
  )) });
}
var INTRINSIC_STACK = "grid min-w-0 flex-1";
var INTRINSIC_CELL = "col-start-1 row-start-1 min-w-0";

export { INTRINSIC_CELL, INTRINSIC_STACK, IntrinsicWidth };
//# sourceMappingURL=chunk-7S2TBALK.js.map
//# sourceMappingURL=chunk-7S2TBALK.js.map