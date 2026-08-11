import { ScrollView } from './chunk-FKVPAEJ6.js';
import 'react';
import { jsx } from 'react/jsx-runtime';

// src/components/scroll-area/shared.ts
function maskAxis(axis, fade) {
  if (fade === false) return false;
  if (fade === void 0 && axis === "both") return false;
  return axis === "both" ? "vertical" : axis;
}
function ScrollArea({ axis = "vertical", fade, composite = false, className, style, viewportRef, children }) {
  return /* @__PURE__ */ jsx(ScrollView, { axis, fade: maskAxis(axis, fade), composite, className, style, viewportRef, children });
}

export { ScrollArea };
//# sourceMappingURL=chunk-X2X7Q7NW.js.map
//# sourceMappingURL=chunk-X2X7Q7NW.js.map