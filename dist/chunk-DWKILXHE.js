import { cn } from './chunk-ZSNJ6UA3.js';

// src/lib/overflow.ts
function overflowClasses(mode, opts) {
  const shrinkRoot = opts?.shrinkRoot ?? true;
  return {
    root: cn(mode !== "wrap" && "whitespace-nowrap", shrinkRoot && mode !== "visible" && "min-w-0"),
    label: mode === "visible" ? "" : cn("min-w-0", mode === "wrap" ? "text-left break-words" : "truncate")
  };
}
function overflowBounded(mode) {
  return mode !== "visible";
}

export { overflowBounded, overflowClasses };
//# sourceMappingURL=chunk-DWKILXHE.js.map
//# sourceMappingURL=chunk-DWKILXHE.js.map