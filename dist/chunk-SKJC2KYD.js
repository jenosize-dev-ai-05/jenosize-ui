import { useScrollFade } from './chunk-O2LG3PNI.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { ScrollArea } from '@base-ui/react/scroll-area';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var ROOT = "flex flex-col";
var VIEWPORT = "min-h-0 flex-1 outline-none data-[has-overflow-x]:overscroll-x-contain data-[has-overflow-y]:overscroll-y-contain";
var BAR = "z-10 flex touch-none opacity-0 transition-opacity duration-150 select-none data-[hovering]:opacity-100 data-[scrolling]:opacity-100";
var BAR_V = cn(BAR, "w-1.5 px-px py-2");
var BAR_H = cn(BAR, "h-1.5 flex-col px-2 py-px");
var THUMB = "flex-1 rounded-full bg-border-primary";
function ScrollView(props) {
  const { axis = "vertical", fade, composite = false, className, style, viewportClassName, viewportRef, viewportStyle, children } = props;
  const showV = axis === "vertical" || axis === "both";
  const showH = axis === "horizontal" || axis === "both";
  const fadeAxis = fade === void 0 ? axis === "both" ? false : axis : fade;
  const innerRef = React.useRef(null);
  const { maskImage } = useScrollFade(innerRef, { axis: fadeAxis === false ? "vertical" : fadeAxis, enabled: fadeAxis !== false });
  const setViewport = React.useCallback(
    (node) => {
      innerRef.current = node;
      if (typeof viewportRef === "function") viewportRef(node);
      else if (viewportRef != null) viewportRef.current = node;
    },
    [viewportRef]
  );
  return (
    // `role={undefined}` on both boxes, deliberately. Base UI stamps `role="presentation"` to say
    // "I am a wrapper" — but a scroll region is frequently wrapped AROUND something with a required
    // child list, and `presentation` is the one wrapper role that BREAKS that: axe's
    // `aria-required-children` reports "Element has children which are not allowed:
    // [role=presentation]" for a `role="menu"` whose rows now sit two presentational divs down. A
    // div with no role is generic — transparent to that traversal and identical to AT — which is
    // exactly what every scroller in this library was before it came through here.
    /* @__PURE__ */ jsxs(ScrollArea.Root, { role: void 0, className: cn(ROOT, className), style, children: [
      /* @__PURE__ */ jsx(
        ScrollArea.Viewport,
        {
          role: void 0,
          "data-scroll-viewport": "",
          ...composite ? { tabIndex: void 0 } : {},
          ref: setViewport,
          className: cn(VIEWPORT, viewportClassName),
          style: { ...viewportStyle, ...maskImage != null && { maskImage, WebkitMaskImage: maskImage } },
          children
        }
      ),
      showV ? /* @__PURE__ */ jsx(ScrollArea.Scrollbar, { orientation: "vertical", className: BAR_V, children: /* @__PURE__ */ jsx(ScrollArea.Thumb, { className: THUMB }) }) : null,
      showH ? /* @__PURE__ */ jsx(ScrollArea.Scrollbar, { orientation: "horizontal", className: BAR_H, children: /* @__PURE__ */ jsx(ScrollArea.Thumb, { className: THUMB }) }) : null,
      showV && showH ? /* @__PURE__ */ jsx(ScrollArea.Corner, {}) : null
    ] })
  );
}

export { ScrollView };
//# sourceMappingURL=chunk-SKJC2KYD.js.map
//# sourceMappingURL=chunk-SKJC2KYD.js.map