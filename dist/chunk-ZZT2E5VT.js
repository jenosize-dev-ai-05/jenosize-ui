import { useScrollFade } from './chunk-O2LG3PNI.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import * as React from 'react';
import { jsx } from 'react/jsx-runtime';

function PopupScrollViewport({ axis = "vertical", max, className, children }) {
  const ref = React.useRef(null);
  const { maskImage } = useScrollFade(ref, { axis });
  const overflow = axis === "vertical" ? "overflow-y-auto" : "overflow-x-auto";
  const capKey = axis === "vertical" ? "maxHeight" : "maxWidth";
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref,
      className: cn(overflow, "overscroll-contain outline-none", className),
      style: { [capKey]: max, ...maskImage && { maskImage, WebkitMaskImage: maskImage } },
      children
    }
  );
}

export { PopupScrollViewport };
//# sourceMappingURL=chunk-ZZT2E5VT.js.map
//# sourceMappingURL=chunk-ZZT2E5VT.js.map