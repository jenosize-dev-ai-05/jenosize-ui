import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import * as React from "react";

import { cn } from "../../lib/cn";

import { DialogBody, DialogContentImpl, DialogDescription, DialogFooter, DialogHeader, DialogTitle, type DialogContentProps } from "./shared";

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
/*  Public dotted `displayName`s                                              */
/*                                                                             */
/*  The layout slots (Header/Title/Description/Body/Footer) are shared verbatim */
/*  with Dialog from `./shared`, so we CANNOT set their displayName directly    */
/*  (the same object can't be both `Dialog.Title` and `AlertDialog.Title`).     */
/*  Wrap each in a thin passthrough that carries the `AlertDialog`-namespaced   */
/*  name so serialized code / React devtools show the PUBLIC part name.         */
/* -------------------------------------------------------------------------- */

AlertDialogRoot.displayName = "AlertDialog.Root";
AlertDialogTrigger.displayName = "AlertDialog.Trigger";
AlertDialogContent.displayName = "AlertDialog.Content";
AlertDialogClose.displayName = "AlertDialog.Close";

function AlertDialogHeaderPart(props: React.ComponentProps<typeof DialogHeader>) {
  return <DialogHeader {...props} />;
}
AlertDialogHeaderPart.displayName = "AlertDialog.Header";

function AlertDialogTitlePart(props: React.ComponentProps<typeof DialogTitle>) {
  return <DialogTitle {...props} />;
}
AlertDialogTitlePart.displayName = "AlertDialog.Title";

function AlertDialogDescriptionPart(props: React.ComponentProps<typeof DialogDescription>) {
  return <DialogDescription {...props} />;
}
AlertDialogDescriptionPart.displayName = "AlertDialog.Description";

function AlertDialogBodyPart(props: React.ComponentProps<typeof DialogBody>) {
  return <DialogBody {...props} />;
}
AlertDialogBodyPart.displayName = "AlertDialog.Body";

function AlertDialogFooterPart(props: React.ComponentProps<typeof DialogFooter>) {
  return <DialogFooter {...props} />;
}
AlertDialogFooterPart.displayName = "AlertDialog.Footer";

/* -------------------------------------------------------------------------- */
/*  Compound export — layout slots are shared with Dialog verbatim.           */
/* -------------------------------------------------------------------------- */

export const AlertDialog = {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Content: AlertDialogContent,
  Header: AlertDialogHeaderPart,
  Title: AlertDialogTitlePart,
  Description: AlertDialogDescriptionPart,
  Body: AlertDialogBodyPart,
  Footer: AlertDialogFooterPart,
  Close: AlertDialogClose,
};

// Tier-B object-literal namespace has no callable root to attach the bare name to
// (cf. `TabsRoot.displayName = "Tabs"`), so stamp it on the namespace object.
(AlertDialog as { displayName?: string }).displayName = "AlertDialog";
