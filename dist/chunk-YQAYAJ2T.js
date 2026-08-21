import { useControllableOpen } from './chunk-KCM4KEZ2.js';
import { PanelChrome } from './chunk-HNNNJP3A.js';
import { EXPLICIT_CLOSE, NO_RETURN_FOCUS } from './chunk-S7NNXWIN.js';
import { CloseButton } from './chunk-PFAFTLN3.js';
import { POPUP_MOTION } from './chunk-O4GRKO3I.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { devWarn } from './chunk-SF3HCW4G.js';
import { Popover as Popover$1 } from '@base-ui/react/popover';
import * as React2 from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var POPOVER_SIZE = {
  sm: "max-w-64",
  md: "max-w-80",
  lg: "max-w-96",
  panel: "max-w-[var(--available-width)]"
};
var POPUP_SURFACE = cn("rounded-lg bg-primary shadow-lg ring-1 ring-secondary_alt ring-inset", "text-primary");
var POPUP_MAX_H = {
  sm: "max-h-[min(var(--available-height),24rem)]",
  md: "max-h-[min(var(--available-height),24rem)]",
  lg: "max-h-[min(var(--available-height),24rem)]",
  panel: "max-h-[var(--available-height)]"
};
function PopoverSurface(props) {
  const {
    size,
    side,
    align,
    anchor,
    sideOffset,
    alignOffset,
    padding,
    autoFocus,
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
  return /* @__PURE__ */ jsx(Popover$1.Portal, { keepMounted, children: /* @__PURE__ */ jsx(Popover$1.Positioner, { anchor, side, align, sideOffset, alignOffset, className: "z-50 outline-none", children: /* @__PURE__ */ jsx(
    PanelChrome,
    {
      render: /* @__PURE__ */ jsx(
        Popover$1.Popup,
        {
          "aria-label": ariaLabel,
          initialFocus: autoFocus ? void 0 : false,
          finalFocus: () => autoFocus && !NO_RETURN_FOCUS.has(closeReasonRef.current ?? "none")
        }
      ),
      className: cn("relative w-max outline-none", POPUP_MAX_H[size], POPUP_SURFACE, POPUP_MOTION, POPOVER_SIZE[size], className),
      padding,
      titleScale: "md",
      footerAlign: "end",
      scrollBody: true,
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
    anchor,
    side = "bottom",
    align = "center",
    sideOffset = 8,
    alignOffset = 0,
    size = "md",
    padding = "md",
    showClose = false,
    dividers = "none",
    modal = false,
    keepMounted = false,
    dismissible = true,
    autoFocus = true,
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
  if (padding === "none" && showClose) {
    devWarn(
      '<Popover> has `padding="none"` and `showClose`, which puts the \u2715 hard against the corner with no inset \u2014 `padding="none"` hands ALL spacing to the caller, that one included. Draw your own close control in a padded row, or use a padded surface.'
    );
  }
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
            padding,
            autoFocus,
            side,
            align,
            anchor: trigger ? void 0 : anchor,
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
//# sourceMappingURL=chunk-YQAYAJ2T.js.map
//# sourceMappingURL=chunk-YQAYAJ2T.js.map