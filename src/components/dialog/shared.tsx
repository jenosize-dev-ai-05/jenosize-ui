import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useScrollFade } from "../../lib/scroll-fade";
import { XIcon } from "../icons";
import { BACKDROP_MOTION, DIALOG_POPUP_MOTION } from "../overlay/motion";

/* -------------------------------------------------------------------------- */
/*  Internal flat scaffold shared by `Dialog` and `AlertDialog`.              */
/*                                                                             */
/*  Base UI's AlertDialog re-exports Dialog's Portal / Backdrop / Popup /      */
/*  Title / Description / Close parts verbatim (they read the same context),   */
/*  so ONE styled surface renders inside EITHER primitive's Root — only Root   */
/*  and Trigger differ. The two public components (`Dialog` / `AlertDialog`)   */
/*  each own their primitive's Root + dismiss contract, then hand the surface  */
/*  a `close()` so a flat `footer` render-fn can dismiss in any mode.          */
/* -------------------------------------------------------------------------- */

export type DialogSize = "sm" | "md" | "lg";

const DIALOG_SIZE: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

/** A footer is a plain node, or a render-fn given a `close()` helper — the latter
 *  lets footer buttons dismiss the dialog in BOTH controlled and uncontrolled
 *  (`trigger`) modes without a `Dialog.Close` part. */
export type DialogFooter = React.ReactNode | ((close: () => void) => React.ReactNode);

/** The flat surface props both public components share (their only differences
 *  are defaults + the primitive's dismiss behavior, handled in each Root). */
export interface DialogSurfaceProps {
  /** Opens the dialog from your own element and wires focus-return automatically.
   *  Use for simple, sync "click to open" cases; omit and control `open` for
   *  async flows / opening from anywhere. */
  trigger?: React.ReactElement;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires whenever the dialog requests to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Max width of the popup surface. @default "md" */
  size?: DialogSize;
  /** Render the top-right close icon button. */
  showClose?: boolean;
  /** Draw a full-bleed hairline between the header and body, and the body and footer.
   *  Reads as a sectioned dialog — useful when the body scrolls. @default true */
  dividers?: boolean;
  /** Keep the portal mounted (hidden) while closed, preserving body state (form
   *  values, scroll) instead of unmounting on close. @default false */
  keepMounted?: boolean;
  /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
  title?: React.ReactNode;
  /** Supporting description (wired to `aria-describedby`). */
  description?: React.ReactNode;
  /** Right-aligned action row. A render-fn receives a `close()` helper. */
  footer?: DialogFooter;
  /** Accessible name when no `title` is rendered. */
  "aria-label"?: string;
  /** Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim. */
  className?: string;
  /** Main content — rendered in the scrollable body (auto scroll-fade). */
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

/* -------------------------------------------------------------------------- */
/*  Controllable open state — one internal source of truth so `trigger`,      */
/*  Esc/backdrop, the close icon, and the footer `close()` all drive one path  */
/*  whether the consumer controls `open` or not.                              */
/* -------------------------------------------------------------------------- */

export function useControllableOpen(open: boolean | undefined, defaultOpen: boolean, onOpenChange?: (open: boolean) => void) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const isControlled = open !== undefined;
  const value = isControlled ? open : uncontrolled;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );
  return [value, setOpen] as const;
}

/* -------------------------------------------------------------------------- */
/*  DialogSurface — Portal + Backdrop (scrim) + centered Popup + slots.       */
/*  Uses Base UI Dialog parts, which resolve against whichever Root wraps it.  */
/* -------------------------------------------------------------------------- */

type SurfaceRenderProps = Pick<
  DialogSurfaceProps,
  "size" | "showClose" | "dividers" | "keepMounted" | "title" | "description" | "footer" | "className" | "children" | "aria-label"
> & {
  /** Dismisses the dialog (drives the shared controllable state). */
  close: () => void;
};

export function DialogSurface(props: SurfaceRenderProps) {
  const { size = "md", showClose, dividers, keepMounted, title, description, footer, className, children, close } = props;
  const ariaLabel = props["aria-label"];

  // The Body scrolls; the Popup owns the edge/shadow/padding, so masking the Body is edge-safe.
  const bodyRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(bodyRef, { axis: "vertical" });

  const hasHeader = title != null || description != null;

  return (
    <BaseDialog.Portal keepMounted={keepMounted}>
      {/*
        Scrim: the semantic --color-bg-overlay role (gray-950 @ 50%, dark in both
        themes). Utility name is `bg-bg-overlay` per the @theme color convention.
      */}
      {/* `data-[closed]:hidden` so a `keepMounted` scrim doesn't blanket (and click-block)
          the page while closed — Base UI stamps `data-closed` on the settled-closed state,
          after any exit transition, so the fade still plays. */}
      <BaseDialog.Backdrop className={cn("fixed inset-0 z-50 bg-bg-overlay data-[closed]:hidden", BACKDROP_MOTION)} />

      {/* Centering layer — flex centers the popup and gives side gutters so it
          never goes edge-to-edge on small viewports. `pointer-events-none` so this
          full-viewport wrapper never captures clicks: only the Popup does (and, when
          open, the sibling Backdrop for outside-press). Critical with `keepMounted`,
          where the wrapper stays mounted while closed and would otherwise blanket the
          page and swallow every click. */}
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
        <BaseDialog.Popup
          aria-label={ariaLabel}
          className={cn(
            // gap-6 is the BODY's gutter, and it is deliberately WIDER than the chrome's own
            // gutters to its hairline (header `pb-4` / footer `pt-4`, below). Proximity is the only
            // cue for what a rule belongs to: at equal gutters on both sides (this was 20/20) each
            // hairline reads as a fence between three co-equal rows, not as the header's bottom
            // edge and the footer's top edge — a dialog that scans as body/body/body. 24:16 = 1.5:1
            // makes the chrome own its rule. Don't "tidy" these to one value. (UUI's own divided
            // surface — the slideout — is the same shape: container gap-6, footer self-padded p-4.)
            "pointer-events-auto relative flex w-full flex-col gap-6 outline-none",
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

          {hasHeader ? (
            // Close-icon gutter: the icon is `absolute top-4 right-4 size-9`, so its box starts
            // 52px from the popup edge. Without dividers the header box starts at the padded
            // content edge (24px in), so pr-10 (40px) leaves 12px of slack. WITH dividers the box
            // is full-bleed (-mx-6 … px-6), i.e. it starts at the popup edge, so the same 12px of
            // slack needs pr-16 (64px) — pr-10 there would run a long title under the ✕.
            <div
              className={cn(
                "flex shrink-0 flex-col gap-1.5",
                dividers && "-mx-6 border-b border-border px-6 pb-4",
                showClose && (dividers ? "pr-16" : "pr-10")
              )}
            >
              {title != null ? <BaseDialog.Title className="text-lg font-semibold text-fg">{title}</BaseDialog.Title> : null}
              {description != null ? <BaseDialog.Description className="text-sm font-normal text-fg-muted">{description}</BaseDialog.Description> : null}
            </div>
          ) : null}

          {children != null ? (
            <div
              ref={bodyRef}
              className="min-h-0 flex-1 overflow-y-auto text-sm font-normal text-fg-muted"
              style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
            >
              {children}
            </div>
          ) : null}

          {footer != null ? (
            <div className={cn("flex shrink-0 flex-wrap items-center justify-end gap-3", dividers && "-mx-6 border-t border-border px-6 pt-4")}>
              {typeof footer === "function" ? footer(close) : footer}
            </div>
          ) : null}
        </BaseDialog.Popup>
      </div>
    </BaseDialog.Portal>
  );
}
