import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import * as React from "react";

import { cn } from "../../lib/cn";

import { DialogBody, DialogContentImpl, DialogDescription, DialogFooter, DialogHeader, DialogTitle, type DialogContentProps } from "./shared";

export type { DialogSize, DialogContentProps, DialogHeaderProps, DialogTitleProps, DialogDescriptionProps, DialogBodyProps, DialogFooterProps } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Dialog.Root — open state, forced-modal focus trap, dismiss policy.        */
/* -------------------------------------------------------------------------- */

export interface DialogRootProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Called when the dialog requests to open/close. */
  onOpenChange?: (open: boolean, event: Event) => void;
  /**
   * Allow closing via backdrop click and `Esc`. The close icon and
   * `Dialog.Close` still work when `false`. @default true
   */
  dismissible?: boolean;
  /** `Dialog.Trigger` + `Dialog.Content`. */
  children?: React.ReactNode;
}

function DialogRoot(props: DialogRootProps) {
  const { open, defaultOpen = false, onOpenChange, dismissible = true, children } = props;

  return (
    <BaseDialog.Root
      // Fixed by design: always modal (focus trap + scroll lock + inert background).
      modal
      open={open}
      defaultOpen={defaultOpen}
      // Backdrop / outside-press dismissal.
      disablePointerDismissal={!dismissible}
      onOpenChange={(nextOpen, details) => {
        // Esc has no dedicated "disable" prop on the primitive — gate it here.
        if (!dismissible && nextOpen === false && details.reason === "escape-key") {
          details.cancel();
          return;
        }
        onOpenChange?.(nextOpen, details.event);
      }}
    >
      {children}
    </BaseDialog.Root>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Trigger — behavior-only; wrap your own element via `render`.       */
/* -------------------------------------------------------------------------- */

export interface DialogTriggerProps extends Omit<BaseDialog.Trigger.Props, "className"> {
  /** Layout/spacing overrides only (merged via `cn()`). No styling applied. */
  className?: string;
}

function DialogTrigger(props: DialogTriggerProps) {
  const { className, ...rest } = props;
  return <BaseDialog.Trigger className={className ? cn(className) : undefined} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Content — Portal + Backdrop (scrim) + centered Popup surface.      */
/* -------------------------------------------------------------------------- */

function DialogContent(props: DialogContentProps) {
  const { size = "md", showClose = true, className, children } = props;
  return (
    <DialogContentImpl size={size} showClose={showClose} className={className}>
      {children}
    </DialogContentImpl>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Close — behavior-only; wrap your own element via `render`.         */
/* -------------------------------------------------------------------------- */

export interface DialogCloseProps extends Omit<BaseDialog.Close.Props, "className"> {
  /** Layout/spacing overrides only (merged via `cn()`). No styling applied. */
  className?: string;
}

function DialogClose(props: DialogCloseProps) {
  const { className, ...rest } = props;
  return <BaseDialog.Close className={className ? cn(className) : undefined} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  Public dotted `displayName`s                                              */
/*                                                                             */
/*  So serialized playground code / React devtools show the PUBLIC part name   */
/*  (`Dialog.Title`), never the internal function name. The layout slots        */
/*  (Header/Title/Description/Body/Footer) are shared verbatim with AlertDialog */
/*  from `./shared`, so we CANNOT set their displayName directly (the same      */
/*  object can't be both `Dialog.Title` and `AlertDialog.Title`). Each compound */
/*  wraps them in its own thin passthrough that carries its namespaced name.    */
/* -------------------------------------------------------------------------- */

DialogRoot.displayName = "Dialog.Root";
DialogTrigger.displayName = "Dialog.Trigger";
DialogContent.displayName = "Dialog.Content";
DialogClose.displayName = "Dialog.Close";

function DialogHeaderPart(props: React.ComponentProps<typeof DialogHeader>) {
  return <DialogHeader {...props} />;
}
DialogHeaderPart.displayName = "Dialog.Header";

function DialogTitlePart(props: React.ComponentProps<typeof DialogTitle>) {
  return <DialogTitle {...props} />;
}
DialogTitlePart.displayName = "Dialog.Title";

function DialogDescriptionPart(props: React.ComponentProps<typeof DialogDescription>) {
  return <DialogDescription {...props} />;
}
DialogDescriptionPart.displayName = "Dialog.Description";

function DialogBodyPart(props: React.ComponentProps<typeof DialogBody>) {
  return <DialogBody {...props} />;
}
DialogBodyPart.displayName = "Dialog.Body";

function DialogFooterPart(props: React.ComponentProps<typeof DialogFooter>) {
  return <DialogFooter {...props} />;
}
DialogFooterPart.displayName = "Dialog.Footer";

/* -------------------------------------------------------------------------- */
/*  Compound export                                                           */
/* -------------------------------------------------------------------------- */

export const Dialog = {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Content: DialogContent,
  Header: DialogHeaderPart,
  Title: DialogTitlePart,
  Description: DialogDescriptionPart,
  Body: DialogBodyPart,
  Footer: DialogFooterPart,
  Close: DialogClose,
};

// Tier-B object-literal namespace has no callable root to attach the bare name to
// (cf. `TabsRoot.displayName = "Tabs"`), so stamp it on the namespace object.
(Dialog as { displayName?: string }).displayName = "Dialog";

/* Family sub-component: role="alertdialog" confirmations (same styled surface). */
export * from "./AlertDialog";
