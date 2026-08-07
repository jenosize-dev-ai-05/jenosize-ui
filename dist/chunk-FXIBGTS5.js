import { cn } from './chunk-ZSNJ6UA3.js';
import { jsx } from 'react/jsx-runtime';

function SkeletonBar({ className }) {
  return /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: cn("animate-pulse rounded-lg bg-tertiary", className) });
}
var SKELETON_WIDTHS = ["w-3/5", "w-4/5", "w-2/3", "w-11/12", "w-1/2", "w-3/4"];
function skeletonWidth(index) {
  return SKELETON_WIDTHS[index % SKELETON_WIDTHS.length];
}

export { SKELETON_WIDTHS, SkeletonBar, skeletonWidth };
//# sourceMappingURL=chunk-FXIBGTS5.js.map
//# sourceMappingURL=chunk-FXIBGTS5.js.map