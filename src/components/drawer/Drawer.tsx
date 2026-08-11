import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import * as React from "react";

import { cn } from "../../lib/cn";
import { PanelChrome, type PanelDividers } from "../../lib/panel";
import { CloseButton } from "../button/CloseButton";
import { useControllableOpen, type DialogFooter } from "../dialog/shared";
import { BACKDROP_TREATMENT, type OverlayBackdrop } from "../overlay/backdrop";
import { EXPLICIT_CLOSE } from "../overlay/close-reasons";
import { DRAWER_BACKDROP_MOTION, DRAWER_POPUP_MOTION, DRAWER_SLIDE } from "../overlay/motion";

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
// declares a width (a `<SidebarNavigation>` is `w-70`). Picking a fixed step there would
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
   *  for content that already declares its own size (e.g. a `<SidebarNavigation>`, which is `w-70`).
   *  `fit` needs a child that HAS an intrinsic size — text-only content collapses to its
   *  longest line. @default "md" */
  size?: DrawerSize;
  /**
   * The scrim behind the drawer. `scrim` (default) is the flat `bg-overlay` wash (gray-950 @ 50%) —
   * the page is dimmed and plainly out of play. `blur` is the ALTERNATIVE, not an addition: a LIGHTER
   * 20% wash ＋ a 6px backdrop blur, so the page is frosted rather than curtained — layout still
   * legible, content not. The 20% is not decoration: with no wash the panel's own fill stops
   * contrasting with its surroundings (light, measured: 3.74:1 → 1.00:1). Both numbers, and the seven
   * combinations they were chosen from, are in `src/components/overlay/backdrop.ts`.
   * @default "scrim"
   */
  backdrop?: OverlayBackdrop;
  /** Render the top-right close icon button. @default true */
  showClose?: boolean;
  /**
   * Full-bleed rule between the header and body, and the body and footer — in the library-wide
   * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
   * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
   * @default "line"
   */
  dividers?: PanelDividers;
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
  /** Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics. */
  leading?: React.ReactNode;
  /** Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show. */
  trailing?: React.ReactNode;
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
    backdrop = "scrim",
    showClose = true,
    dividers = "line",
    keepMounted = false,
    dismissible = true,
    container,
    title,
    description,
    leading,
    trailing,
    footer,
    className,
    children,
  } = props;
  const ariaLabel = props["aria-label"];

  const [value, setOpen] = useControllableOpen(open, defaultOpen, onOpenChange);
  const close = React.useCallback(() => setOpen(false), [setOpen]);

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
        {/* Scrim: the semantic --color-bg-overlay role. A `keepMounted` scrim must not blanket
            (or click-block) the page while closed; that used to be a `data-[closed]:hidden` here,
            on the belief that Base UI stamps `data-closed` only once settled, AFTER the exit
            transition. It does not — `data-closed` and `data-ending-style` arrive on the same
            frame, so `display: none` cancelled the fade and the scrim blinked off while the panel
            was still sliding. The resting state is now spelled as opacity + pointer-events inside
            `BACKDROP_MOTION`, which the drawer's clock/curve override extends. */}
        <BaseDrawer.Backdrop className={cn(anchor, "inset-0 z-50", BACKDROP_TREATMENT[backdrop], DRAWER_BACKDROP_MOTION)} />

        {/* Viewport is the positioning layer AND where Base UI hangs swipe handling +
            touch scroll locking — omitting it dev-warns and silently disables both.
            `pointer-events-none` so this full-viewport wrapper never captures clicks:
            only the panel does (and, when open, the sibling Backdrop for outside-press).
            Critical with `keepMounted`, where the wrapper stays mounted while closed and
            would otherwise swallow every click on the page. */}
        <BaseDrawer.Viewport className={cn("pointer-events-none z-50", anchor, "inset-0")}>
          {/* The Popup owns the BOX (anchoring, size, edge, motion); `PanelChrome` owns the
              [header][body][footer] stack inside it — the same scaffold `Card` and `Dialog` render,
              so the rhythm, the divider bleed and the close-icon gutter cannot drift between them.
              `padding`/`paddingMd` is the one place Drawer differs: it is a step tighter than a
              Dialog on mobile, where the panel is nearly the full screen. See `src/lib/panel.tsx`. */}
          <PanelChrome
            render={<BaseDrawer.Popup aria-label={ariaLabel} />}
            className={cn(
              "pointer-events-auto absolute outline-none",
              // Floating-surface edge: an alpha hairline (border-alt) on the ONE side
              // facing the page (`SIDE_EDGE`) — the other three are flush to the viewport,
              // so a ring there draws a stray rule along the screen edge. No radius, same reason.
              "border-secondary_alt bg-primary shadow-xl",
              "text-primary",
              SIDE_POSITION[side],
              SIDE_EDGE[side],
              horizontal ? SIZE_INLINE[size] : SIZE_BLOCK[size],
              DRAWER_POPUP_MOTION,
              DRAWER_SLIDE[side],
              className
            )}
            padding="md"
            paddingMd="lg"
            titleScale="lg"
            footerAlign="end"
            scrollBody
            dividers={dividers}
            title={title}
            description={description}
            leading={leading}
            trailing={trailing}
            footer={footer != null ? (typeof footer === "function" ? footer(close) : footer) : null}
            renderTitle={(p) => <BaseDrawer.Title {...p} />}
            renderDescription={(p) => <BaseDrawer.Description {...p} />}
            closeSlot={showClose ? (cls) => <BaseDrawer.Close render={<CloseButton size="sm" />} className={cls} /> : undefined}
          >
            {children}
          </PanelChrome>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}

Drawer.displayName = "Drawer";
