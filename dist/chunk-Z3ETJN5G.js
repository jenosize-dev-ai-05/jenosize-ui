import { useControllableOpen } from './chunk-CYPPEUX5.js';
import { PanelChrome } from './chunk-J7ZQQFPT.js';
import { CloseButton } from './chunk-MQGD2OUF.js';
import { EXPLICIT_CLOSE } from './chunk-S7NNXWIN.js';
import { useScrollFade } from './chunk-O2LG3PNI.js';
import { DRAWER_BACKDROP_MOTION, DRAWER_POPUP_MOTION, DRAWER_SLIDE } from './chunk-O4GRKO3I.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { Drawer as Drawer$1 } from '@base-ui/react/drawer';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var SIZE_INLINE = {
  sm: "w-full max-w-80",
  md: "w-full max-w-100",
  lg: "w-full max-w-128",
  fit: "w-auto max-w-full"
};
var SIZE_BLOCK = {
  sm: "h-full max-h-80",
  md: "h-full max-h-100",
  lg: "h-full max-h-128",
  fit: "h-auto max-h-full"
};
var SIDE_POSITION = {
  left: "inset-y-0 left-0 h-full",
  right: "inset-y-0 right-0 h-full",
  top: "inset-x-0 top-0 w-full",
  bottom: "inset-x-0 bottom-0 w-full"
};
var SIDE_EDGE = {
  left: "border-r",
  right: "border-l",
  top: "border-b",
  bottom: "border-t"
};
var SIDE_SWIPE = {
  left: "left",
  right: "right",
  top: "up",
  bottom: "down"
};
var isHorizontal = (side) => side === "left" || side === "right";
function Drawer(props) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    side = "right",
    size = "md",
    showClose = true,
    dividers = true,
    keepMounted = false,
    dismissible = true,
    container,
    title,
    description,
    leading,
    trailing,
    footer,
    className,
    children
  } = props;
  const ariaLabel = props["aria-label"];
  const [value, setOpen] = useControllableOpen(open, defaultOpen, onOpenChange);
  const close = React.useCallback(() => setOpen(false), [setOpen]);
  const bodyRef = React.useRef(null);
  const { maskImage } = useScrollFade(bodyRef, { axis: "vertical" });
  const horizontal = isHorizontal(side);
  const contained = container != null;
  const anchor = contained ? "absolute" : "fixed";
  return /* @__PURE__ */ jsxs(
    Drawer$1.Root,
    {
      modal: contained ? "trap-focus" : true,
      open: value,
      swipeDirection: SIDE_SWIPE[side],
      disablePointerDismissal: !dismissible,
      onOpenChange: (nextOpen, details) => {
        if (!dismissible && nextOpen === false && !EXPLICIT_CLOSE.has(details.reason)) {
          details.cancel();
          return;
        }
        setOpen(nextOpen);
      },
      children: [
        trigger ? /* @__PURE__ */ jsx(Drawer$1.Trigger, { render: trigger }) : null,
        /* @__PURE__ */ jsxs(Drawer$1.Portal, { keepMounted, container, children: [
          /* @__PURE__ */ jsx(Drawer$1.Backdrop, { className: cn(anchor, "inset-0 z-50 bg-overlay", DRAWER_BACKDROP_MOTION) }),
          /* @__PURE__ */ jsx(Drawer$1.Viewport, { className: cn("pointer-events-none z-50", anchor, "inset-0"), children: /* @__PURE__ */ jsx(
            PanelChrome,
            {
              render: /* @__PURE__ */ jsx(Drawer$1.Popup, { "aria-label": ariaLabel }),
              className: cn(
                "pointer-events-auto absolute outline-none",
                // Floating-surface edge: an alpha hairline (border-alt) on the ONE side
                // facing the page (`SIDE_EDGE`) — the other three are flush to the viewport,
                // so a ring there draws a stray rule along the screen edge. No radius, same reason.
                "border-secondary_alt bg-primary shadow-xl",
                "text-primary",
                SIDE_POSITION[side],
                SIDE_EDGE[side],
                horizontal ? SIZE_INLINE[size] : SIZE_BLOCK[size],
                DRAWER_POPUP_MOTION,
                DRAWER_SLIDE[side],
                className
              ),
              padding: "md",
              paddingMd: "lg",
              titleScale: "lg",
              footerAlign: "end",
              scrollBody: true,
              bodyRef,
              bodyMask: maskImage,
              dividers,
              title,
              description,
              leading,
              trailing,
              footer: footer != null ? typeof footer === "function" ? footer(close) : footer : null,
              renderTitle: (p) => /* @__PURE__ */ jsx(Drawer$1.Title, { ...p }),
              renderDescription: (p) => /* @__PURE__ */ jsx(Drawer$1.Description, { ...p }),
              closeSlot: showClose ? (cls) => /* @__PURE__ */ jsx(Drawer$1.Close, { render: /* @__PURE__ */ jsx(CloseButton, { size: "sm" }), className: cls }) : void 0,
              children
            }
          ) })
        ] })
      ]
    }
  );
}
Drawer.displayName = "Drawer";

export { Drawer };
//# sourceMappingURL=chunk-Z3ETJN5G.js.map
//# sourceMappingURL=chunk-Z3ETJN5G.js.map