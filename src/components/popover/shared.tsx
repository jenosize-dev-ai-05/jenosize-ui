import { Popover as BasePopover } from "@base-ui/react/popover";
import * as React from "react";

import { cn } from "../../lib/cn";
import { PanelChrome } from "../../lib/panel";
import { useScrollFade } from "../../lib/scroll-fade";
import { CloseButton } from "../button/CloseButton";
import { NO_RETURN_FOCUS } from "../overlay/close-reasons";
import { POPUP_MOTION } from "../overlay/motion";

/* -------------------------------------------------------------------------- */
/*  Internal flat scaffold for `Popover` — the fourth consumer of             */
/*  `src/lib/panel.tsx`, after Card, Dialog and Drawer.                        */
/*                                                                             */
/*  This is `DialogSurface` (`dialog/shared.tsx`) with three substitutions:    */
/*                                                                             */
/*    Portal → Backdrop → centering <div> → Popup   becomes                    */
/*    Portal → Positioner → Popup            (anchored, not centered)          */
/*                                                                             */
/*    DIALOG_POPUP_MOTION  →  POPUP_MOTION  (the anchored fade+slide recipe)   */
/*                                                                             */
/*    the dialog edge      →  the house FLOATING-surface edge, verbatim from   */
/*                            `Combobox.tsx`'s POPUP: `rounded-md bg-primary        */
/*                            shadow-lg ring-1 ring-secondary_alt ring-inset`.    */
/*                            NOT `SURFACE_VARIANT` — that is the in-flow card */
/*                            recipe (`src/lib/surface.ts`), and a floating    */
/*                            surface is deliberately a different one.         */
/* -------------------------------------------------------------------------- */

export type PopoverSize = "sm" | "md" | "lg";

/** Popover scale, NOT dialog scale. Dialog's ladder is `max-w-sm/lg/2xl`, which is the
 *  wrong order of magnitude for a surface anchored beside its trigger. */
const POPOVER_SIZE: Record<PopoverSize, string> = {
  sm: "max-w-64",
  md: "max-w-80",
  lg: "max-w-96",
};

/** A footer is a plain node, or a render-fn given a `close()` helper — the latter lets
 *  footer buttons dismiss the popover in BOTH controlled and uncontrolled (`trigger`)
 *  modes without a `Popover.Close` part. Same contract as `DialogFooter`. */
export type PopoverFooter = React.ReactNode | ((close: () => void) => React.ReactNode);

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";

/* The house floating-surface edge. Deliberately identical to the Select/Combobox/menu
 * popups: an inset alpha ring (`border-alt`), not a layout border — a `border` grows the
 * box 2px where `ring-1 ring-inset` does not. */
const POPUP_SURFACE = cn("rounded-md bg-primary shadow-lg ring-1 ring-secondary_alt ring-inset", "font-sans text-primary");

/** Height bound: whichever is smaller of Base UI's real viewport space for the resolved side
 *  and 24rem — the Combobox listbox's recipe. It sits on the POPUP (Dialog's shape, where the
 *  root bounds the height and `scrollBody` makes the body the scroller) while the scroll MASK
 *  stays on the body, so the ring and the open/close translate are never faded. */
const POPUP_MAX_H = "max-h-[min(var(--available-height),24rem)]";

interface PopoverSurfaceProps {
  size: PopoverSize;
  side: PopoverSide;
  align: PopoverAlign;
  sideOffset: number;
  alignOffset: number;
  showClose: boolean;
  dividers: boolean;
  keepMounted: boolean;
  title?: React.ReactNode;
  description?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  footer?: PopoverFooter;
  "aria-label"?: string;
  className?: string;
  children?: React.ReactNode;
  /** Dismisses the popover (drives the shared controllable state). */
  close: () => void;
  /** Why the popover last closed, latched by `Popover`'s `onOpenChange` on the open→closed EDGE — read
   *  by `finalFocus` (see {@link NO_RETURN_FOCUS}). Base UI's `finalFocus` is handed an INTERACTION
   *  type, not a reason, so the reason has to arrive out of band. */
  closeReasonRef: React.MutableRefObject<string | undefined>;
}

export function PopoverSurface(props: PopoverSurfaceProps) {
  const {
    size,
    side,
    align,
    sideOffset,
    alignOffset,
    showClose,
    dividers,
    keepMounted,
    title,
    description,
    leading,
    trailing,
    footer,
    className,
    children,
    close,
    closeReasonRef,
  } = props;
  const ariaLabel = props["aria-label"];

  // The Body scrolls; the Popup owns the edge/shadow/padding, so masking the Body is edge-safe.
  const bodyRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(bodyRef, { axis: "vertical" });

  return (
    <BasePopover.Portal keepMounted={keepMounted}>
      <BasePopover.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} className="z-50 outline-none">
        {/* The Popup owns the BOX (edge, elevation, motion); `PanelChrome` owns the
            [header][body][footer] stack inside it — the same scaffold Card, Dialog and
            Drawer render, so the rhythm, the divider bleed and the close-icon gutter
            cannot drift between them. See `src/lib/panel.tsx`. */}
        <PanelChrome
          render={
            <BasePopover.Popup
              aria-label={ariaLabel}
              // Base UI returns focus to the trigger on EVERY close, which is right for Esc, the ✕ and
              // a footer's `close()` — and wrong for the two reasons in `NO_RETURN_FOCUS`, where the
              // user has already put focus elsewhere (an outside press onto another control, or a Tab
              // out). Re-focusing there yanks it back and re-lights the trigger's ring. `Select` hit
              // this first and fixed it the same way; the reason set is now shared so the two cannot
              // drift. It has to be read from a ref because `finalFocus` receives an interaction type,
              // not a close reason.
              finalFocus={() => !NO_RETURN_FOCUS.has(closeReasonRef.current ?? "none")}
            />
          }
          className={cn("relative w-max outline-none", POPUP_MAX_H, POPUP_SURFACE, POPUP_MOTION, POPOVER_SIZE[size], className)}
          // `md`, not Dialog's `lg`: a popover is an in-flow-scale surface, the same call
          // `Card` makes. `panel.tsx` documents `titleScale` as the one axis that
          // deliberately does not converge.
          padding="md"
          titleScale="md"
          footerAlign="end"
          scrollBody
          bodyRef={bodyRef}
          bodyMask={maskImage}
          dividers={dividers}
          title={title}
          description={description}
          leading={leading}
          trailing={trailing}
          footer={footer != null ? (typeof footer === "function" ? footer(close) : footer) : null}
          renderTitle={(p) => <BasePopover.Title {...p} />}
          renderDescription={(p) => <BasePopover.Description {...p} />}
          closeSlot={showClose ? (cls) => <BasePopover.Close render={<CloseButton size="sm" />} className={cls} /> : undefined}
        >
          {children}
        </PanelChrome>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
