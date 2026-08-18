import { Popover as BasePopover } from "@base-ui/react/popover";
import * as React from "react";

import { cn } from "../../lib/cn";
import { PanelChrome, type PanelDividers, type PanelPadding } from "../../lib/panel";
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
/*                            `Combobox.tsx`'s POPUP: `rounded-lg bg-primary        */
/*                            shadow-lg ring-1 ring-secondary_alt ring-inset`.    */
/*                            NOT `surfaceBox()` — that is the in-flow card */
/*                            recipe (`src/lib/surface.ts`), and a floating    */
/*                            surface is deliberately a different one.         */
/* -------------------------------------------------------------------------- */

export type PopoverSize = "sm" | "md" | "lg" | "panel";

/** Width bound. `sm`/`md`/`lg` are the popover scale, NOT dialog scale — Dialog's ladder is
 *  `max-w-sm/lg/2xl`, the wrong order of magnitude for a surface anchored beside its trigger.
 *
 *  `panel` is the ladder's OFF state with a real name (§4 — the `OverflowMode` / `Card` `padding="none"`
 *  precedent), and it is a member rather than a second prop because the ladder value is genuinely
 *  MEANINGLESS once the cap is lifted: all three in-repo panels used to pass `size="lg"` and then
 *  overwrite it one line later with `className="max-w-none"`, which is a silently dead prop (§11).
 *  The popup is already `w-max`, so removing the house cap sizes it to its intrinsic content width —
 *  bounded by the real collision boundary, the same `--available-width` recipe Select, Combobox and
 *  DropdownMenu already draw. That viewport bound is what those hand-written `max-w-none` strings
 *  were MISSING: a wide panel could run off the edge of a narrow viewport. */
const POPOVER_SIZE: Record<PopoverSize, string> = {
  sm: "max-w-64",
  md: "max-w-80",
  lg: "max-w-96",
  panel: "max-w-[var(--available-width)]",
};

/** A footer is a plain node, or a render-fn given a `close()` helper — the latter lets
 *  footer buttons dismiss the popover in BOTH controlled and uncontrolled (`trigger`)
 *  modes without a `Popover.Close` part. Same contract as `DialogFooter`. */
export type PopoverFooter = React.ReactNode | ((close: () => void) => React.ReactNode);

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";

/**
 * What a trigger-less popover positions against.
 *
 * Derived from the primitive rather than re-typed, so an element, a ref, a getter and a virtual
 * element (a `{ getBoundingClientRect }` object — how you anchor to a text range) all stay legal
 * without this file owning that list.
 */
export type PopoverAnchor = NonNullable<React.ComponentProps<typeof BasePopover.Positioner>["anchor"]>;

/* The house floating-surface edge. Deliberately identical to the Select/Combobox/menu
 * popups: an inset alpha ring (`border-alt`), not a layout border — a `border` grows the
 * box 2px where `ring-1 ring-inset` does not. */
const POPUP_SURFACE = cn("rounded-lg bg-primary shadow-lg ring-1 ring-secondary_alt ring-inset", "text-primary");

/** Height bound, keyed by `size` — the same shape `Combobox` (`POPUP_MAX_H[size]`) and `Select`
 *  already have; a single constant made Popover the outlier.
 *
 *  It sits on the POPUP (Dialog's shape, where the root bounds the height and `scrollBody` makes the
 *  body the scroller) while the scroll MASK stays on the body, so the ring and the open/close
 *  translate are never faded.
 *
 *  `sm`/`md`/`lg`: whichever is smaller of Base UI's real viewport space for the resolved side and
 *  24rem — the Combobox listbox's recipe, right for a LIST of rows.
 *
 *  `panel`: viewport space ONLY. A content panel is neither narrow nor short, and the 24rem cap is
 *  actively wrong for one in two measured ways — it clipped a calendar's last week row behind the
 *  scroll fade (a week you have to scroll to reach is not a calendar), and under a live drag a
 *  scrolling body moves the track's rect MID-GESTURE, so a colour thumb jumps. Base UI's own
 *  measurement stays the ceiling, so a genuinely short viewport still scrolls rather than
 *  overflowing. */
const POPUP_MAX_H: Record<PopoverSize, string> = {
  sm: "max-h-[min(var(--available-height),24rem)]",
  md: "max-h-[min(var(--available-height),24rem)]",
  lg: "max-h-[min(var(--available-height),24rem)]",
  panel: "max-h-[var(--available-height)]",
};

interface PopoverSurfaceProps {
  size: PopoverSize;
  padding: PanelPadding;
  /** Whether the popup takes focus on open and returns it on close — see `Popover`'s `autoFocus`. */
  autoFocus: boolean;
  side: PopoverSide;
  align: PopoverAlign;
  anchor?: PopoverAnchor;
  sideOffset: number;
  alignOffset: number;
  showClose: boolean;
  dividers: PanelDividers;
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
    anchor,
    sideOffset,
    alignOffset,
    padding,
    autoFocus,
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

  return (
    <BasePopover.Portal keepMounted={keepMounted}>
      {/* `anchor` is only ever set in the trigger-less shape. With no trigger AND no anchor the
          primitive has nothing to measure, so it parks the positioner at the viewport origin and
          paints it at `opacity: 0` — the popover opens and is simply invisible, which is how a
          controlled Popover reads as broken rather than mispositioned. */}
      <BasePopover.Positioner anchor={anchor} side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} className="z-50 outline-none">
        {/* The Popup owns the BOX (edge, elevation, motion); `PanelChrome` owns the
            [header][body][footer] stack inside it — the same scaffold Card, Dialog and
            Drawer render, so the rhythm, the divider bleed and the close-icon gutter
            cannot drift between them. See `src/lib/panel.tsx`. */}
        <PanelChrome
          render={
            <BasePopover.Popup
              aria-label={ariaLabel}
              // `false` is the primitive's own "do not move focus here" (its `initialFocus` accepts a
              // boolean, a ref or a resolver); `undefined` leaves its default resolver in place, which
              // is what every focus-taking popover wants. Never spell the default as `true` — the
              // default resolver has a touch-input branch, and a literal `true` would flatten it.
              initialFocus={autoFocus ? undefined : false}
              // Base UI returns focus to the trigger on EVERY close, which is right for Esc, the ✕ and
              // a footer's `close()` — and wrong for the two reasons in `NO_RETURN_FOCUS`, where the
              // user has already put focus elsewhere (an outside press onto another control, or a Tab
              // out). Re-focusing there yanks it back and re-lights the trigger's ring. `Select` hit
              // this first and fixed it the same way; the reason set is now shared so the two cannot
              // drift. It has to be read from a ref because `finalFocus` receives an interaction type,
              // not a close reason.
              // …and a surface that never TOOK focus has none to give back: returning it would drag the
              // caret out of whatever the user is still typing in, which is the same yank this
              // predicate exists to prevent for an outside press.
              finalFocus={() => autoFocus && !NO_RETURN_FOCUS.has(closeReasonRef.current ?? "none")}
            />
          }
          className={cn("relative w-max outline-none", POPUP_MAX_H[size], POPUP_SURFACE, POPUP_MOTION, POPOVER_SIZE[size], className)}
          // `md`, not Dialog's `lg`: a popover is an in-flow-scale surface, the same call
          // `Card` makes. `panel.tsx` documents `titleScale` as the one axis that
          // deliberately does not converge.
          padding={padding}
          titleScale="md"
          footerAlign="end"
          scrollBody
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
