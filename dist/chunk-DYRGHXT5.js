import { useControllableOpen, DialogSurface } from './chunk-KCM4KEZ2.js';
import { EXPLICIT_CLOSE } from './chunk-S7NNXWIN.js';
import { Dialog as Dialog$1 } from '@base-ui/react/dialog';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

function Dialog(props) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    size = "md",
    backdrop = "scrim",
    showClose = true,
    dividers = "line",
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
  const close = React.useCallback(() => setOpen(false), [setOpen]);
  return /* @__PURE__ */ jsxs(
    Dialog$1.Root,
    {
      modal: true,
      open: value,
      disablePointerDismissal: !dismissible,
      onOpenChange: (nextOpen, details) => {
        if (!dismissible && nextOpen === false && !EXPLICIT_CLOSE.has(details.reason)) {
          details.cancel();
          return;
        }
        setOpen(nextOpen);
      },
      children: [
        trigger ? /* @__PURE__ */ jsx(Dialog$1.Trigger, { render: trigger }) : null,
        /* @__PURE__ */ jsx(
          DialogSurface,
          {
            size,
            backdrop,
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
            children
          }
        )
      ]
    }
  );
}
Dialog.displayName = "Dialog";

export { Dialog };
//# sourceMappingURL=chunk-DYRGHXT5.js.map
//# sourceMappingURL=chunk-DYRGHXT5.js.map