// src/lib/drag-ghost.ts
var GHOST_OFFSET = 12;
var DRAG_GHOST = "pointer-events-none fixed z-50 rounded-lg bg-primary_alt shadow-lg ring-1 ring-secondary ring-inset";
var dragGhostProps = { "aria-hidden": true, "data-drag-ghost": "" };
function ghostPosition(point, width, height = GHOST_OFFSET * 4) {
  if (globalThis.window === void 0) return { left: point.x + GHOST_OFFSET, top: point.y + GHOST_OFFSET };
  const left = Math.min(point.x + GHOST_OFFSET, globalThis.innerWidth - width - GHOST_OFFSET);
  const top = Math.min(point.y + GHOST_OFFSET, globalThis.innerHeight - height);
  return { left: Math.max(GHOST_OFFSET, left), top: Math.max(GHOST_OFFSET, top) };
}

// src/lib/drop-line.ts
var DROP_LINE = "pointer-events-none rounded-full bg-brand-solid";
var DROP_LINE_Y = "h-0.5";
var DROP_LINE_X = "w-0.5";

export { DRAG_GHOST, DROP_LINE, DROP_LINE_X, DROP_LINE_Y, dragGhostProps, ghostPosition };
//# sourceMappingURL=chunk-5ZPUAGOP.js.map
//# sourceMappingURL=chunk-5ZPUAGOP.js.map