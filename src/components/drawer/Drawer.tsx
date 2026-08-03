import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useScrollFade } from "../../lib/scroll-fade";
import { CloseButton } from "../button/CloseButton";
import { useControllableOpen, type DialogFooter } from "../dialog/shared";
import { EXPLICIT_CLOSE } from "../overlay/close-reasons";
import { BACKDROP_MOTION, DRAWER_POPUP_MOTION, DRAWER_SLIDE } from "../overlay/motion";


/* -------------------------------------------------------------------------- */
/*  Drawer — a flat, edge-anchored, focus-trapping overlay on Base UI Drawer.  */
/*                                                                             */
/*  Same shape as `Dialog` (trigger / title / description / footer + a         */
/*  `close()` render-fn, no compound parts) because the two are the same       */
/*  affordance at different anchors — a caller moving between them must not    */
/*  relearn the API. What Drawer adds is `side`: the panel is pinned to a      */
/*  viewport edge, fills that edge fully, and is dismissible by swiping toward */
/*  it (Base UI's `swipeDirection`, which `side` derives).                     */
/*                                                                             */
/*  Reference: UUI `components/application/slideout-menus/slideout-menu.tsx`.  */
/* -------------------------------------------------------------------------- */

export type DrawerSide = "left" | "right" | "top" | "bottom";
export type DrawerSize = "sm" | "md" | "lg" | "fit";

/** Where a contained drawer renders. A ref is the usual form — the element does
 *  not exist on the first render, so passing it directly means passing `null`. */
export type DrawerContainer = HTMLElement | React.RefObject<HTMLElement | null> | null;

/** A footer is a plain node, or a render-fn given a `close()` helper — the latter
 *  lets footer buttons dismiss the drawer in BOTH controlled and uncontrolled
 *  (`trigger`) modes without a close part. Shared verbatim with `Dialog`. */
export type DrawerFooter = DialogFooter;

// The panel fills the edge it is anchored to; the size owns the OTHER axis — so
// these maps are the cross-axis rule, and `SIDE_POSITION` below is only anchoring
// plus the main-axis fill. One number per size, swapped between axes, so `md`
// reads the same thickness whichever edge you pin it to: 320 / 400 / 512px.
// `md` (400px = UUI's `max-w-100`) is the slideout's own width.
//
// `fit` is the odd one out and deliberately so: instead of growing to a cap it
// SHRINKS TO ITS CHILD, which is the only correct answer when the child already
// declares a width (a `<Sidebar>` is `w-70`). Picking a fixed step there would
// copy that number into a second place and let the two drift; `fit` keeps the
// child the single source. It still clamps to the viewport/container edge, since
// a child wider than the screen must not push the panel off it.
const SIZE_INLINE: Record<DrawerSize, string> = {
  sm: "w-full max-w-80",
  md: "w-full max-w-100",
  lg: "w-full max-w-128",
  fit: "w-auto max-w-full",
};

const SIZE_BLOCK: Record<DrawerSize, string> = {
  sm: "h-full max-h-80",
  md: "h-full max-h-100",
  lg: "h-full max-h-128",
  fit: "h-auto max-h-full",
};

// Anchoring + the MAIN axis only (a left/right drawer spans the full height, a
// top/bottom one the full width). The cross axis belongs to the size maps above,
// because `fit` is the one size that must not fill it.
const SIDE_POSITION: Record<DrawerSide, string> = {
  left: "inset-y-0 left-0 h-full",
  right: "inset-y-0 right-0 h-full",
  top: "inset-x-0 top-0 w-full",
  bottom: "inset-x-0 bottom-0 w-full",
};

// The panel's only visible edge is the ONE side facing the page — the other three
// are flush to the viewport (or container) edge, where a hairline reads as a stray
// rule along the screen, not as the surface's boundary. So the edge is a per-side
// border rather than an all-round inset ring.
const SIDE_EDGE: Record<DrawerSide, string> = {
  left: "border-r",
  right: "border-l",
  top: "border-b",
  bottom: "border-t",
};

// You dismiss a drawer by pushing it back out the edge it came from.
const SIDE_SWIPE: Record<DrawerSide, "left" | "right" | "up" | "down"> = {
  left: "left",
  right: "right",
  top: "up",
  bottom: "down",
};

const isHorizontal = (side: DrawerSide) => side === "left" || side === "right";

export interface DrawerProps {
  /** Opens the drawer from your own element (e.g. a `<Button>`) and wires focus-return
   *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
  trigger?: React.ReactElement;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires whenever the drawer requests to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Viewport edge the panel is pinned to. Also sets the swipe-to-dismiss direction. @default "right" */
  side?: DrawerSide;
  /** Panel thickness along the axis it does NOT fill — width for `left`/`right`, height for
   *  `top`/`bottom`. `sm`/`md`/`lg` are 320/400/512px; **`fit` shrinks to the child instead**,
   *  for content that already declares its own size (e.g. a `<Sidebar>`, which is `w-70`).
   *  `fit` needs a child that HAS an intrinsic size — text-only content collapses to its
   *  longest line. @default "md" */
  size?: DrawerSize;
  /** Render the top-right close icon button. @default true */
  showClose?: boolean;
  /** Draw a full-bleed hairline between the header and body, and the body and footer. @default true */
  dividers?: boolean;
  /** Keep the portal mounted (hidden) while closed, preserving body state instead of unmounting. @default false */
  keepMounted?: boolean;
  /** Allow closing via backdrop click, swipe, `Esc`, and the Android back gesture. The close icon,
   *  the footer's `close()`, the trigger, and the app driving `open` itself still close when
   *  `false` — see {@link EXPLICIT_CLOSE}. @default true */
  dismissible?: boolean;
  /**
   * Render inside this element instead of the viewport — a drawer over one panel
   * of a dashboard rather than over the page. The container must establish a
   * positioning context (`relative`) and clip its own overflow; the panel, scrim,
   * and swipe layer all become `absolute` within it.
   *
   * A contained drawer traps focus but does NOT make the rest of the page inert or
   * lock body scroll: it is one region's overlay, so the surrounding app stays live.
   */
  container?: DrawerContainer;
  /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
  title?: React.ReactNode;
  /** Supporting description (wired to `aria-describedby`). */
  description?: React.ReactNode;
  /** Action row; a render-fn receives a `close()` helper. */
  footer?: DrawerFooter;
  /** Accessible name when no `title` is rendered. */
  "aria-label"?: string;
  /** Layout/spacing overrides for the panel only (merged via `cn()`). Cannot recolor the surface or scrim. */
  className?: string;
  /** Main content — rendered in the scrollable body (auto scroll-fade). */
  children?: React.ReactNode;
}

/**
 * Edge-anchored modal panel — the side-docked counterpart to `Dialog`, for
 * navigation, filters, and detail views that should keep the page in frame.
 */
export function Drawer(props: DrawerProps) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    side = "right",
    size = "md",
    showClose = true,
    dividers = true,
    keepMounted = false,
    dismissible = true,
    container,
    title,
    description,
    footer,
    className,
    children,
  } = props;
  const ariaLabel = props["aria-label"];

  const [value, setOpen] = useControllableOpen(open, defaultOpen, onOpenChange);
  const close = React.useCallback(() => setOpen(false), [setOpen]);

  // The body scrolls; the panel owns the edge/shadow/padding, so masking the body is edge-safe.
  const bodyRef = React.useRef<HTMLDivElement | null>(null);
  const { maskImage } = useScrollFade(bodyRef, { axis: "vertical" });

  const hasHeader = title != null || description != null;
  const horizontal = isHorizontal(side);
  const contained = container != null;
  // A viewport drawer owns the screen, so it is fully modal. A CONTAINED one owns
  // one panel: making the whole page inert and locking body scroll for a region
  // overlay is wrong, so it trades those two for focus trapping alone.
  const anchor = contained ? "absolute" : "fixed";

  return (
    <BaseDrawer.Root
      modal={contained ? "trap-focus" : true}
      open={value}
      swipeDirection={SIDE_SWIPE[side]}
      // Backdrop / outside-press dismissal. It does NOT gate swipe — Base UI's `useSwipeDismiss`
      // never consults it (this comment used to claim otherwise, and the doc recorded the gap as a
      // limitation). Kept because it stops an outside press at the primitive, before a reason is
      // ever emitted.
      disablePointerDismissal={!dismissible}
      onOpenChange={(nextOpen, details) => {
        // The primitive has no single "not dismissible" switch, so the veto is by REASON — and it
        // is an ALLOWLIST of explicit closes, not a denylist of gestures. The old code named
        // `escape-key` alone, which left `swipe` and `close-watcher` (Android's back gesture, a
        // separate reason from Esc) closing a panel the caller had declared non-dismissible. A
        // denylist has the same shape of hole: a Base UI upgrade that adds a gesture reason would
        // silently punch through `dismissible={false}` again. An allowlist fails closed instead.
        if (!dismissible && nextOpen === false && !EXPLICIT_CLOSE.has(details.reason)) {
          details.cancel();
          return;
        }
        setOpen(nextOpen);
      }}
    >
      {trigger ? <BaseDrawer.Trigger render={trigger} /> : null}

      <BaseDrawer.Portal keepMounted={keepMounted} container={container}>
        {/* Scrim: the semantic --color-bg-overlay role. `data-[closed]:hidden` so a
            `keepMounted` scrim doesn't blanket (and click-block) the page while closed —
            Base UI stamps `data-closed` only once settled, after any exit transition. */}
        <BaseDrawer.Backdrop className={cn(anchor, "inset-0 z-50 bg-bg-overlay data-[closed]:hidden", BACKDROP_MOTION)} />

        {/* Viewport is the positioning layer AND where Base UI hangs swipe handling +
            touch scroll locking — omitting it dev-warns and silently disables both.
            `pointer-events-none` so this full-viewport wrapper never captures clicks:
            only the panel does (and, when open, the sibling Backdrop for outside-press).
            Critical with `keepMounted`, where the wrapper stays mounted while closed and
            would otherwise swallow every click on the page. */}
        <BaseDrawer.Viewport className={cn("pointer-events-none z-50", anchor, "inset-0")}>
          <BaseDrawer.Popup
            aria-label={ariaLabel}
            className={cn(
              // gap-6 is the BODY's gutter and is deliberately WIDER than the chrome's
              // own gutters to its hairline (header `pb-4` / footer `pt-4`). Proximity is
              // the only cue for what a rule belongs to — at equal gutters each hairline
              // reads as a fence between three co-equal rows instead of the header's
              // bottom edge and the footer's top edge. Same 24:16 ratio as `Dialog`.
              "pointer-events-auto absolute flex flex-col gap-6 outline-none",
              // Floating-surface edge: an alpha hairline (border-alt) on the ONE side
              // facing the page (`SIDE_EDGE`) — the other three are flush to the viewport,
              // so a ring there draws a stray rule along the screen edge. No radius, same reason.
              "border-border-alt bg-bg p-4 shadow-xl md:p-6",
              "font-sans text-fg",
              SIDE_POSITION[side],
              SIDE_EDGE[side],
              horizontal ? SIZE_INLINE[size] : SIZE_BLOCK[size],
              DRAWER_POPUP_MOTION,
              DRAWER_SLIDE[side],
              className
            )}
          >
            {showClose ? <BaseDrawer.Close render={<CloseButton size="sm" />} className="absolute top-3 right-3 shrink-0" /> : null}

            {hasHeader ? (
              // Close-icon gutter: the icon is `absolute top-3 right-3 size-9`, so its box
              // starts 48px from the panel edge. Without dividers the header box starts at
              // the padded content edge, so pr-10 leaves slack; WITH dividers the box is
              // full-bleed (starts at the panel edge), so the same slack needs pr-14.
              <div
                className={cn(
                  "flex shrink-0 flex-col gap-1.5",
                  dividers && "-mx-4 border-b border-border px-4 pb-4 md:-mx-6 md:px-6",
                  showClose && (dividers ? "pr-14" : "pr-10")
                )}
              >
                {title != null ? <BaseDrawer.Title className="text-lg font-semibold text-fg">{title}</BaseDrawer.Title> : null}
                {description != null ? <BaseDrawer.Description className="text-sm font-normal text-fg-muted">{description}</BaseDrawer.Description> : null}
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
              <div
                className={cn("flex shrink-0 flex-wrap items-center justify-end gap-3", dividers && "-mx-4 border-t border-border px-4 pt-4 md:-mx-6 md:px-6")}
              >
                {typeof footer === "function" ? footer(close) : footer}
              </div>
            ) : null}
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}

Drawer.displayName = "Drawer";
