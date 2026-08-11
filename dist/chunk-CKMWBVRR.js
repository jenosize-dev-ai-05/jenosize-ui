import { PanelChrome } from './chunk-LO22VQL5.js';
import { CloseButton } from './chunk-CGHYXWTT.js';
import { BACKDROP_MOTION, DIALOG_POPUP_MOTION } from './chunk-O4GRKO3I.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { Dialog } from '@base-ui/react/dialog';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

// src/components/overlay/backdrop.ts
var OVERLAY_BACKDROPS = ["scrim", "blur"];
var BACKDROP_TREATMENT = {
  scrim: "bg-overlay",
  blur: "bg-overlay-soft backdrop-blur-overlay"
};
var DIALOG_SIZE = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl"
};
function useControllableOpen(open, defaultOpen, onOpenChange) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const isControlled = open !== void 0;
  const value = isControlled ? open : uncontrolled;
  const setOpen = React.useCallback(
    (next) => {
      if (!isControlled) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );
  return [value, setOpen];
}
function DialogSurface(props) {
  const {
    size = "md",
    backdrop = "scrim",
    showClose,
    dividers,
    keepMounted,
    title,
    description,
    leading,
    trailing,
    footer,
    className,
    children,
    close
  } = props;
  const ariaLabel = props["aria-label"];
  return /* @__PURE__ */ jsxs(Dialog.Portal, { keepMounted, children: [
    /* @__PURE__ */ jsx(Dialog.Backdrop, { className: cn("fixed inset-0 z-50", BACKDROP_TREATMENT[backdrop], BACKDROP_MOTION) }),
    /* @__PURE__ */ jsx("div", { className: "pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4", children: /* @__PURE__ */ jsx(
      PanelChrome,
      {
        render: /* @__PURE__ */ jsx(Dialog.Popup, { "aria-label": ariaLabel }),
        className: cn(
          "pointer-events-auto relative w-full outline-none",
          "max-h-[calc(100dvh-2rem)]",
          // Floating-surface edge: inset alpha ring (border-alt), not a layout
          // border — the locked recipe shared with the Select/Combobox popups.
          "rounded-2xl bg-primary shadow-xl ring-1 ring-secondary_alt ring-inset",
          "text-primary",
          DIALOG_POPUP_MOTION,
          DIALOG_SIZE[size],
          className
        ),
        padding: "lg",
        titleScale: "lg",
        footerAlign: "end",
        scrollBody: true,
        dividers,
        title,
        description,
        leading,
        trailing,
        footer: footer != null ? typeof footer === "function" ? footer(close) : footer : null,
        renderTitle: (p) => /* @__PURE__ */ jsx(Dialog.Title, { ...p }),
        renderDescription: (p) => /* @__PURE__ */ jsx(Dialog.Description, { ...p }),
        closeSlot: showClose ? (cls) => /* @__PURE__ */ jsx(Dialog.Close, { render: /* @__PURE__ */ jsx(CloseButton, { size: "sm" }), className: cls }) : void 0,
        children
      }
    ) })
  ] });
}

export { BACKDROP_TREATMENT, DialogSurface, OVERLAY_BACKDROPS, useControllableOpen };
//# sourceMappingURL=chunk-CKMWBVRR.js.map
//# sourceMappingURL=chunk-CKMWBVRR.js.map