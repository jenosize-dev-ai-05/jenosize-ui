import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import * as React from "react";

import { DialogSurface, useControllableOpen, type DialogFooter, type DialogSize } from "./shared";

export type { DialogSize, DialogFooter } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Dialog — a flat, modal, focus-trapping dialog on Base UI Dialog.          */
/*                                                                             */
/*  No compound parts: the whole surface is prop-driven. Open it from a        */
/*  `trigger` (sync, focus-return for free) OR control `open` (async / open-   */
/*  from-anywhere). Header/footer are node props; children are the scrollable  */
/*  body. Closing is `onOpenChange(false)`, the close icon, Esc/backdrop, or   */
/*  the `close()` handed to a `footer` render-fn — no `Dialog.Close` needed.   */
/* -------------------------------------------------------------------------- */

export interface DialogProps {
  /** Opens the dialog from your own element (e.g. a `<Button>`) and wires focus-return
   *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
  trigger?: React.ReactElement;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires whenever the dialog requests to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Max width of the popup surface. @default "md" */
  size?: DialogSize;
  /** Render the top-right close icon button. @default true */
  showClose?: boolean;
  /** Draw a full-bleed hairline between the header and body, and the body and footer. @default true */
  dividers?: boolean;
  /** Keep the portal mounted (hidden) while closed, preserving body state instead of unmounting. @default false */
  keepMounted?: boolean;
  /** Allow closing via backdrop click and `Esc`. The close icon and footer still close when `false`. @default true */
  dismissible?: boolean;
  /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
  title?: React.ReactNode;
  /** Supporting description (wired to `aria-describedby`). */
  description?: React.ReactNode;
  /** Right-aligned action row; a render-fn receives a `close()` helper. */
  footer?: DialogFooter;
  /** Accessible name when no `title` is rendered. */
  "aria-label"?: string;
  /** Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim. */
  className?: string;
  /** Main content — rendered in the scrollable body (auto scroll-fade). */
  children?: React.ReactNode;
}

export function Dialog(props: DialogProps) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    size = "md",
    showClose = true,
    dividers = true,
    keepMounted = false,
    dismissible = true,
    title,
    description,
    footer,
    className,
    children,
  } = props;
  const ariaLabel = props["aria-label"];

  const [value, setOpen] = useControllableOpen(open, defaultOpen, onOpenChange);
  const close = React.useCallback(() => setOpen(false), [setOpen]);

  return (
    <BaseDialog.Root
      // Fixed by design: always modal (focus trap + scroll lock + inert background).
      modal
      open={value}
      // Backdrop / outside-press dismissal.
      disablePointerDismissal={!dismissible}
      onOpenChange={(nextOpen, details) => {
        // Esc has no dedicated "disable" prop on the primitive — gate it here.
        if (!dismissible && nextOpen === false && details.reason === "escape-key") {
          details.cancel();
          return;
        }
        setOpen(nextOpen);
      }}
    >
      {trigger ? <BaseDialog.Trigger render={trigger} /> : null}
      <DialogSurface
        size={size}
        showClose={showClose}
        dividers={dividers}
        keepMounted={keepMounted}
        title={title}
        description={description}
        footer={footer}
        className={className}
        aria-label={ariaLabel}
        close={close}
      >
        {children}
      </DialogSurface>
    </BaseDialog.Root>
  );
}

Dialog.displayName = "Dialog";

/* Family sub-component: role="alertdialog" confirmations (same styled surface). */
export * from "./AlertDialog";
