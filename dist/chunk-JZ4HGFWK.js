import { useControllableOpen, DialogSurface } from './chunk-KCM4KEZ2.js';
import { AlertDialog as AlertDialog$1 } from '@base-ui/react/alert-dialog';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

function AlertDialog(props) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    size = "md",
    backdrop = "scrim",
    showClose = false,
    dividers = "line",
    keepMounted = false,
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
  return (
    // Fixed by the primitive: always modal, role="alertdialog", and backdrop /
    // outside-press dismissal is disabled (no `dismissible` escape hatch here).
    /* @__PURE__ */ jsxs(AlertDialog$1.Root, { open: value, onOpenChange: (nextOpen) => setOpen(nextOpen), children: [
      trigger ? /* @__PURE__ */ jsx(AlertDialog$1.Trigger, { render: trigger }) : null,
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
    ] })
  );
}
AlertDialog.displayName = "AlertDialog";

export { AlertDialog };
//# sourceMappingURL=chunk-JZ4HGFWK.js.map
//# sourceMappingURL=chunk-JZ4HGFWK.js.map