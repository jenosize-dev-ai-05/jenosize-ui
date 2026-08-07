import { useControllableOpen } from './chunk-CYPPEUX5.js';
import { PanelChrome } from './chunk-J7ZQQFPT.js';
import { CloseButton } from './chunk-MQGD2OUF.js';
import { EXPLICIT_CLOSE, NO_RETURN_FOCUS } from './chunk-S7NNXWIN.js';
import { useScrollFade } from './chunk-O2LG3PNI.js';
import { POPUP_MOTION } from './chunk-O4GRKO3I.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { Popover as Popover$1 } from '@base-ui/react/popover';
import * as React2 from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var POPOVER_SIZE = {
  sm: "max-w-64",
  md: "max-w-80",
  lg: "max-w-96"
};
var POPUP_SURFACE = cn("rounded-lg bg-primary shadow-lg ring-1 ring-secondary_alt ring-inset", "text-primary");
var POPUP_MAX_H = "max-h-[min(var(--available-height),24rem)]";
function PopoverSurface(props) {
  const {
    size,
    side,
    align,
    sideOffset,
    alignOffset,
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
    close,
    closeReasonRef
  } = props;
  const ariaLabel = props["aria-label"];
  const bodyRef = React2.useRef(null);
  const { maskImage } = useScrollFade(bodyRef, { axis: "vertical" });
  return /* @__PURE__ */ jsx(Popover$1.Portal, { keepMounted, children: /* @__PURE__ */ jsx(Popover$1.Positioner, { side, align, sideOffset, alignOffset, className: "z-50 outline-none", children: /* @__PURE__ */ jsx(
    PanelChrome,
    {
      render: /* @__PURE__ */ jsx(
        Popover$1.Popup,
        {
          "aria-label": ariaLabel,
          finalFocus: () => !NO_RETURN_FOCUS.has(closeReasonRef.current ?? "none")
        }
      ),
      className: cn("relative w-max outline-none", POPUP_MAX_H, POPUP_SURFACE, POPUP_MOTION, POPOVER_SIZE[size], className),
      padding: "md",
      titleScale: "md",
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
      renderTitle: (p) => /* @__PURE__ */ jsx(Popover$1.Title, { ...p }),
      renderDescription: (p) => /* @__PURE__ */ jsx(Popover$1.Description, { ...p }),
      closeSlot: showClose ? (cls) => /* @__PURE__ */ jsx(Popover$1.Close, { render: /* @__PURE__ */ jsx(CloseButton, { size: "sm" }), className: cls }) : void 0,
      children
    }
  ) }) });
}
function Popover(props) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    side = "bottom",
    align = "center",
    sideOffset = 8,
    alignOffset = 0,
    size = "md",
    showClose = false,
    dividers = false,
    modal = false,
    keepMounted = false,
    dismissible = true,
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
  const close = React2.useCallback(() => setOpen(false), [setOpen]);
  const closeReasonRef = React2.useRef(void 0);
  return /* @__PURE__ */ jsxs(
    Popover$1.Root,
    {
      modal,
      open: value,
      onOpenChange: (nextOpen, details) => {
        if (!dismissible && nextOpen === false && !EXPLICIT_CLOSE.has(details.reason)) {
          details.cancel();
          return;
        }
        if (!nextOpen) closeReasonRef.current = details.reason;
        setOpen(nextOpen);
      },
      children: [
        trigger ? /* @__PURE__ */ jsx(Popover$1.Trigger, { render: trigger }) : null,
        /* @__PURE__ */ jsx(
          PopoverSurface,
          {
            size,
            side,
            align,
            sideOffset,
            alignOffset,
            showClose,
            dividers,
            keepMounted,
            title,
            description,
            leading,
            trailing,
            footer,
            className,
            "aria-label": ariaLabel,
            close,
            closeReasonRef,
            children
          }
        )
      ]
    }
  );
}
Popover.displayName = "Popover";

export { Popover };
//# sourceMappingURL=chunk-3Y5X7B5C.js.map
//# sourceMappingURL=chunk-3Y5X7B5C.js.map