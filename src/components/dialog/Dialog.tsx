import { Dialog as BaseDialog } from "@base-ui/react/dialog";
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

export type {
  DialogSize,
  DialogContentProps,
  DialogHeaderProps,
  DialogTitleProps,
  DialogDescriptionProps,
  DialogBodyProps,
  DialogFooterProps,
} from "./shared";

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
/*  Compound export                                                           */
/* -------------------------------------------------------------------------- */

export const Dialog = {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Content: DialogContent,
  Header: DialogHeader,
  Title: DialogTitle,
  Description: DialogDescription,
  Body: DialogBody,
  Footer: DialogFooter,
  Close: DialogClose,
};

/* Family sub-component: role="alertdialog" confirmations (same styled surface). */
export * from "./AlertDialog";
