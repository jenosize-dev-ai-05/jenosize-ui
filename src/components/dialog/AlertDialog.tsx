import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import * as React from "react";

import { cn } from "../../lib/cn";

import {
  DialogBody,
  DialogContentImpl,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  type DialogContentProps,
} from "./shared";

/* -------------------------------------------------------------------------- */
/*  AlertDialog — a blocking confirmation on Base UI's AlertDialog primitive. */
/*                                                                             */
/*  Same styled surface as Dialog (Base UI's AlertDialog reuses Dialog's       */
/*  Portal/Backdrop/Popup/Title/Description/Close parts), but the popup gets   */
/*  role="alertdialog" and the primitive is non-dismissible by design: a       */
/*  backdrop click never closes it (Esc still works, per WAI-ARIA). Use it     */
/*  for destructive or irreversible confirmations.                             */
/* -------------------------------------------------------------------------- */

export interface AlertDialogRootProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Called when the alert dialog requests to open/close. */
  onOpenChange?: (open: boolean, event: Event) => void;
  /** `AlertDialog.Trigger` + `AlertDialog.Content`. */
  children?: React.ReactNode;
}

function AlertDialogRoot(props: AlertDialogRootProps) {
  const { open, defaultOpen = false, onOpenChange, children } = props;

  return (
    // Fixed by the primitive: always modal, role="alertdialog", and backdrop /
    // outside-press dismissal is disabled (no `dismissible` escape hatch here).
    <BaseAlertDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(nextOpen, details) => {
        onOpenChange?.(nextOpen, details.event);
      }}
    >
      {children}
    </BaseAlertDialog.Root>
  );
}

/* -------------------------------------------------------------------------- */
/*  AlertDialog.Trigger — behavior-only; wrap your own element via `render`.  */
/* -------------------------------------------------------------------------- */

export interface AlertDialogTriggerProps extends Omit<BaseAlertDialog.Trigger.Props, "className"> {
  /** Layout/spacing overrides only (merged via `cn()`). No styling applied. */
  className?: string;
}

function AlertDialogTrigger(props: AlertDialogTriggerProps) {
  const { className, ...rest } = props;
  return <BaseAlertDialog.Trigger className={className ? cn(className) : undefined} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  AlertDialog.Content — same surface as Dialog.Content; no close icon by    */
/*  default (a blocking confirm should be answered, not escaped).             */
/* -------------------------------------------------------------------------- */

export type AlertDialogContentProps = DialogContentProps;

function AlertDialogContent(props: AlertDialogContentProps) {
  const { size = "md", showClose = false, className, children } = props;
  return (
    <DialogContentImpl size={size} showClose={showClose} className={className}>
      {children}
    </DialogContentImpl>
  );
}

/* -------------------------------------------------------------------------- */
/*  AlertDialog.Close — behavior-only; wrap your own element via `render`.    */
/* -------------------------------------------------------------------------- */

export interface AlertDialogCloseProps extends Omit<BaseAlertDialog.Close.Props, "className"> {
  /** Layout/spacing overrides only (merged via `cn()`). No styling applied. */
  className?: string;
}

function AlertDialogClose(props: AlertDialogCloseProps) {
  const { className, ...rest } = props;
  return <BaseAlertDialog.Close className={className ? cn(className) : undefined} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  Compound export — layout slots are shared with Dialog verbatim.           */
/* -------------------------------------------------------------------------- */

export const AlertDialog = {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Content: AlertDialogContent,
  Header: DialogHeader,
  Title: DialogTitle,
  Description: DialogDescription,
  Body: DialogBody,
  Footer: DialogFooter,
  Close: AlertDialogClose,
};
