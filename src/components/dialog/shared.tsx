import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useScrollFade } from "../../lib/scroll-fade";
import { BACKDROP_MOTION, DIALOG_POPUP_MOTION } from "../overlay/motion";

/* -------------------------------------------------------------------------- */
/*  Internal scaffold shared by `Dialog` and `AlertDialog` (like avatar/shared).*/
/*                                                                             */
/*  Base UI's AlertDialog re-exports Dialog's Portal / Backdrop / Popup /      */
/*  Title / Description / Close parts verbatim — only Root + Trigger differ.   */
/*  So one styled Content + one set of layout slots serves both compounds.     */
/* -------------------------------------------------------------------------- */

export type DialogSize = "sm" | "md" | "lg";

export const DIALOG_SIZE: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

/* -------------------------------------------------------------------------- */
/*  Content context — lets `Dialog.Header` reserve room for the close icon.   */
/* -------------------------------------------------------------------------- */

export const DialogContentContext = React.createContext<{ showClose: boolean }>({
  showClose: false,
});

/* -------------------------------------------------------------------------- */
/*  Icon (fixed by design — no custom close glyph).                           */
/* -------------------------------------------------------------------------- */

export function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Content — Portal + Backdrop (scrim) + centered Popup surface.             */
/* -------------------------------------------------------------------------- */

export interface DialogContentProps {
  /** Max width of the popup surface. @default "md" */
  size?: DialogSize;
  /** Render the top-right close icon button. */
  showClose?: boolean;
  /**
   * Layout/spacing overrides for the popup only (merged via `cn()`).
   * Cannot recolor the surface or scrim.
   */
  className?: string;
  /** Header / Body / Footer slots. */
  children?: React.ReactNode;
}

// UUI CloseButton (MIT close-button.tsx, sm): 36px hit area, 20px icon, 8px
// radius; rests fg-quaternary, hovers bg-primary_hover + fg-quaternary_hover;
// no pressed/active restyle; `cursor-pointer transition duration-100
// ease-linear`; focus is the outset CSS outline (2px at 2px offset) — Button parity.
const CLOSE_ICON_CLASSES = cn(
  "absolute top-4 right-4 inline-flex size-9 cursor-pointer items-center justify-center rounded-md",
  "text-fg-quaternary transition duration-100 ease-linear",
  "hover:bg-bg-subtle hover:text-fg-subtle",
  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
  "[&_svg]:size-5"
);

/** One styled Content used by both `Dialog.Content` and `AlertDialog.Content`
 *  (the Base UI parts below are shared between the two primitives). */
export function DialogContentImpl(props: Required<Pick<DialogContentProps, "size" | "showClose">> & Pick<DialogContentProps, "className" | "children">) {
  const { size, showClose, className, children } = props;

  return (
    <BaseDialog.Portal>
      {/*
        Scrim: the semantic --color-bg-overlay role (gray-950 @ 50%, dark in both
        themes). Utility name is `bg-bg-overlay` per the @theme color convention.
      */}
      <BaseDialog.Backdrop className={cn("fixed inset-0 z-50 bg-bg-overlay", BACKDROP_MOTION)} />

      {/* Centering layer — flex centers the popup and gives side gutters so it
          never goes edge-to-edge on small viewports. */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <DialogContentContext.Provider value={{ showClose }}>
          <BaseDialog.Popup
            className={cn(
              "relative flex w-full flex-col gap-5 outline-none",
              "max-h-[calc(100dvh-2rem)]",
              // Floating-surface edge: inset alpha ring (border-alt), not a layout
              // border — the locked recipe shared with the Select/Combobox popups.
              "rounded-2xl bg-bg p-6 shadow-xl ring-1 ring-border-alt ring-inset",
              "font-sans text-fg",
              DIALOG_POPUP_MOTION,
              DIALOG_SIZE[size],
              className
            )}
          >
            {showClose ? (
              <BaseDialog.Close aria-label="Close" className={CLOSE_ICON_CLASSES}>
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
/*  Header — Title + Description container (pinned).                          */
/* -------------------------------------------------------------------------- */

export interface DialogHeaderProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Title + Description. */
  children?: React.ReactNode;
}

export function DialogHeader(props: DialogHeaderProps) {
  const { className, children } = props;
  const { showClose } = React.useContext(DialogContentContext);
  return <div className={cn("flex shrink-0 flex-col gap-1.5", showClose && "pr-10", className)}>{children}</div>;
}

/* -------------------------------------------------------------------------- */
/*  Title — wires aria-labelledby via Base UI Title.                          */
/* -------------------------------------------------------------------------- */

export interface DialogTitleProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** The dialog title text. */
  children?: React.ReactNode;
}

export function DialogTitle(props: DialogTitleProps) {
  const { className, children } = props;
  return <BaseDialog.Title className={cn("text-lg font-semibold text-fg", className)}>{children}</BaseDialog.Title>;
}

/* -------------------------------------------------------------------------- */
/*  Description — wires aria-describedby via Base UI Description.             */
/* -------------------------------------------------------------------------- */

export interface DialogDescriptionProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Supporting description text. */
  children?: React.ReactNode;
}

export function DialogDescription(props: DialogDescriptionProps) {
  const { className, children } = props;
  return <BaseDialog.Description className={cn("text-sm font-normal text-fg-muted", className)}>{children}</BaseDialog.Description>;
}

/* -------------------------------------------------------------------------- */
/*  Body — scrollable main content region.                                    */
/* -------------------------------------------------------------------------- */

export interface DialogBodyProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Main scrollable content. */
  children?: React.ReactNode;
}

export function DialogBody(props: DialogBodyProps) {
  const { className, children } = props;
  // The Body scrolls; the Popup owns the edge/shadow/padding, so masking the Body is edge-safe.
  const ref = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(ref, { axis: "vertical" });
  return (
    <div
      ref={ref}
      className={cn("min-h-0 flex-1 overflow-y-auto text-sm font-normal text-fg-muted", className)}
      style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Footer — right-aligned action row (pinned).                               */
/* -------------------------------------------------------------------------- */

export interface DialogFooterProps {
  /** Layout/spacing overrides only (merged via `cn()`). */
  className?: string;
  /** Action buttons (right-aligned). */
  children?: React.ReactNode;
}

export function DialogFooter(props: DialogFooterProps) {
  const { className, children } = props;
  return <div className={cn("flex shrink-0 flex-wrap items-center justify-end gap-3", className)}>{children}</div>;
}
