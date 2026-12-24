import { cn } from './chunk-ZSNJ6UA3.js';
import { warnPositiveInt } from './chunk-SF3HCW4G.js';
import 'react';
import { jsx } from 'react/jsx-runtime';

// src/lib/skeleton.ts
var SKELETON_WIDTHS = ["w-3/5", "w-4/5", "w-2/3", "w-11/12", "w-1/2", "w-3/4"];
function skeletonWidth(index) {
  return SKELETON_WIDTHS[index % SKELETON_WIDTHS.length];
}
var SHAPE = { bar: "rounded-lg", circle: "rounded-full" };
var TEXT_LINE = { sm: "h-3", md: "h-4", lg: "h-5" };
var BASE = "animate-pulse bg-tertiary motion-reduce:animate-none";
function Skeleton({ shape = "bar", className }) {
  return /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: cn(BASE, SHAPE[shape], className) });
}
Skeleton.displayName = "Skeleton";
function SkeletonText({ lines = 3, size = "md", className }) {
  warnPositiveInt("SkeletonText", "lines", lines);
  return /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: cn("flex flex-col gap-2", className), children: Array.from({ length: Math.max(0, Math.floor(lines)) }, (_, index) => /* @__PURE__ */ jsx(Skeleton, { className: cn(TEXT_LINE[size], skeletonWidth(index)) }, index)) });
}
SkeletonText.displayName = "SkeletonText";

export { SKELETON_WIDTHS, Skeleton, SkeletonText, skeletonWidth };
//# sourceMappingURL=chunk-MTOTPAYZ.js.map
//# sourceMappingURL=chunk-MTOTPAYZ.js.map