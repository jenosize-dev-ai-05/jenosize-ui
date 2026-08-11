import { ScrollView } from './chunk-FKVPAEJ6.js';
import 'react';
import { jsx } from 'react/jsx-runtime';

function PopupScrollViewport({ axis = "vertical", max, className, children }) {
  const capKey = axis === "vertical" ? "maxHeight" : "maxWidth";
  return (
    // `composite` unconditionally: every caller of this wraps a `role="menu"` or `role="listbox"`
    // row list, and those roles both own their own keyboard model and constrain what their children
    // may be. A focusable wrapper there is a second tab stop AND an axe violation.
    /* @__PURE__ */ jsx(ScrollView, { composite: true, axis, viewportClassName: className, viewportStyle: { [capKey]: max }, children })
  );
}

export { PopupScrollViewport };
//# sourceMappingURL=chunk-PO2TYK3C.js.map
//# sourceMappingURL=chunk-PO2TYK3C.js.map