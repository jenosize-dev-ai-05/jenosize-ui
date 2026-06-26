import * as React from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cn } from "../../lib/cn";

export type DialogSize = "sm" | "md" | "lg";

/* -------------------------------------------------------------------------- */
/*  Content context — lets `Dialog.Header` reserve room for the close icon.   */
/* -------------------------------------------------------------------------- */

const DialogContentContext = React.createContext<{ showClose: boolean }>({
  showClose: false,
});

/* -------------------------------------------------------------------------- */
/*  Icon (fixed by design — no custom close glyph).                           */
/* -------------------------------------------------------------------------- */

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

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

export interface DialogTriggerProps
  extends Omit<BaseDialog.Trigger.Props, "className"> {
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

const SIZE: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export interface DialogContentProps {
  /** Max width of the popup surface. @default "md" */
  size?: DialogSize;
  /** Render the top-right close icon button. @default true */
  showClose?: boolean;
  /**
   * Layout/spacing overrides for the popup only (merged via `cn()`).
   * Cannot recolor the surface or scrim.
   */
  className?: string;
  /** Header / Body / Footer slots. */
  children?: React.ReactNode;
}

function DialogContent(props: DialogContentProps) {
  const { size = "md", showClose = true, className, children } = props;

  return (
    <BaseDialog.Portal>
      {/*
        Scrim: spec mandates `--color-gray-950` at reduced opacity. There is no
        semantic scrim token (a scrim must stay dark in both light and dark
        themes), so this is the one documented raw-ramp exception.
      */}
      <BaseDialog.Backdrop
        className={cn(
          "fixed inset-0 z-50 bg-gray-950/50",
          "transition-opacity duration-200 ease-out",
          "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
        )}
      />

      {/* Centering layer — flex centers the popup and gives side gutters so it
          never goes edge-to-edge on small viewports. */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <DialogContentContext.Provider value={{ showClose }}>
          <BaseDialog.Popup
            className={cn(
              "relative flex w-full flex-col gap-5 outline-none",
              "max-h-[calc(100dvh-2rem)]",
              "rounded-2xl border border-border bg-bg p-6 shadow-xl",
              "font-sans text-fg",
              // fade + scale + translate-up (separate CSS longhands in Tailwind v4)
              "origin-center transition-[opacity,translate,scale] duration-200 ease-out",
              "translate-y-0 scale-100 opacity-100",
              "data-[starting-style]:translate-y-2 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
              "data-[ending-style]:translate-y-2 data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
              SIZE[size],
              className,
            )}
          >
            {showClose ? (
              <BaseDialog.Close
                aria-label="Close"
                className={cn(
                  "absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-md",
                  "text-fg-subtle outline-none transition-colors",
                  "hover:bg-bg-muted hover:text-fg active:bg-bg-muted",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                  "[&_svg]:size-5",
                )}
              >
                <XIcon />
              </BaseDialog.Close>
            ) : null}

            {children}
          </BaseDialog.Popup>
        </DialogContentContext.Provider>
      </div>
    </BaseDialog.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Header — Title + Description container (pinned).                    */
/* -------------------------------------------------------------------------- */

export interface DialogHeaderProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Title + Description. */
  children?: React.ReactNode;
}

function DialogHeader(props: DialogHeaderProps) {
  const { className, children } = props;
  const { showClose } = React.useContext(DialogContentContext);
  return (
    <div className={cn("flex shrink-0 flex-col gap-1.5", showClose && "pr-9", className)}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Title — wires aria-labelledby via Base UI Title.                   */
/* -------------------------------------------------------------------------- */

export interface DialogTitleProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** The dialog title text. */
  children?: React.ReactNode;
}

function DialogTitle(props: DialogTitleProps) {
  const { className, children } = props;
  return (
    <BaseDialog.Title className={cn("text-lg font-semibold text-fg", className)}>
      {children}
    </BaseDialog.Title>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Description — wires aria-describedby via Base UI Description.       */
/* -------------------------------------------------------------------------- */

export interface DialogDescriptionProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Supporting description text. */
  children?: React.ReactNode;
}

function DialogDescription(props: DialogDescriptionProps) {
  const { className, children } = props;
  return (
    <BaseDialog.Description className={cn("text-sm font-normal text-fg-muted", className)}>
      {children}
    </BaseDialog.Description>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Body — scrollable main content region.                            */
/* -------------------------------------------------------------------------- */

export interface DialogBodyProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Main scrollable content. */
  children?: React.ReactNode;
}

function DialogBody(props: DialogBodyProps) {
  const { className, children } = props;
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto text-sm font-normal text-fg-muted", className)}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Footer — right-aligned action row (pinned).                        */
/* -------------------------------------------------------------------------- */

export interface DialogFooterProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Action buttons (right-aligned). */
  children?: React.ReactNode;
}

function DialogFooter(props: DialogFooterProps) {
  const { className, children } = props;
  return (
    <div className={cn("flex shrink-0 flex-wrap items-center justify-end gap-3", className)}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dialog.Close — behavior-only; wrap your own element via `render`.         */
/* -------------------------------------------------------------------------- */

export interface DialogCloseProps
  extends Omit<BaseDialog.Close.Props, "className"> {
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
