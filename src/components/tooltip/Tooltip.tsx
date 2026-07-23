import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import * as React from "react";

import { cn } from "../../lib/cn";
import { TOOLTIP_MOTION } from "../overlay/motion";

/* -------------------------------------------------------------------------- */
/*  Provider context (internal)                                               */
/*  Lets Tooltip.Trigger know it sits inside a Tooltip.Provider so the house   */
/*  300ms default delay yields to the Provider's grouped delay instead of      */
/*  overriding it (Base UI: an explicit trigger `delay` beats the provider).   */
/* -------------------------------------------------------------------------- */

const InsideProviderContext = React.createContext(false);

/* -------------------------------------------------------------------------- */
/*  Tooltip.Provider                                                          */
/*  Optional app/section scope: adjacent tooltips share a grouped open delay   */
/*  (skip re-delay when moving between triggers). Set the grouped `delay` /     */
/*  `closeDelay` here; `timeout` widens the window in which an adjacent         */
/*  tooltip opens instantly.                                                    */
/* -------------------------------------------------------------------------- */

export interface TooltipProviderProps {
  /** Grouped open delay (ms) shared by tooltips in this region. @default 300 */
  delay?: number;
  /** Grouped close delay (ms) shared by tooltips in this region. */
  closeDelay?: number;
  /** Window (ms) during which moving to an adjacent trigger opens it instantly. */
  timeout?: number;
  /** Region whose tooltips share the grouped open delay. */
  children?: React.ReactNode;
}

function TooltipProvider(props: TooltipProviderProps) {
  const { delay = 300, closeDelay, timeout, children } = props;
  return (
    <InsideProviderContext.Provider value={true}>
      <BaseTooltip.Provider delay={delay} closeDelay={closeDelay} timeout={timeout}>
        {children}
      </BaseTooltip.Provider>
    </InsideProviderContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tooltip.Root                                                              */
/* -------------------------------------------------------------------------- */

export interface TooltipRootProps {
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Fires when the open state changes. */
  onOpenChange?: (open: boolean, event: Event) => void;
  /** When `true`, the tooltip never opens. @default false */
  disabled?: boolean;
  /** Must contain one `Tooltip.Trigger` and one `Tooltip.Content`. */
  children?: React.ReactNode;
}

function TooltipRoot(props: TooltipRootProps) {
  const { defaultOpen, open, onOpenChange, disabled = false, children } = props;

  return (
    <BaseTooltip.Root
      defaultOpen={defaultOpen}
      open={open}
      disabled={disabled}
      onOpenChange={onOpenChange ? (nextOpen, details) => onOpenChange(nextOpen, details.event) : undefined}
    >
      {children}
    </BaseTooltip.Root>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tooltip.Trigger                                                           */
/*  Behavioral pass-through: attach the tooltip onto your own focusable        */
/*  element via Base UI `render`. Not a styling hook. Per-trigger `delay` /     */
/*  `closeDelay` (ms) tune how long hover/focus waits before open/close.        */
/* -------------------------------------------------------------------------- */

export type TooltipTriggerProps = Omit<BaseTooltip.Trigger.Props, "payload" | "handle">;

/**
 * Thin wrapper over Base UI's Trigger so the standalone open delay defaults to
 * UUI's 300ms (Base UI ships 600ms). Inside a `Tooltip.Provider` the default
 * yields to the grouped delay; an explicit per-trigger `delay` always wins.
 * `render` composition and ref forwarding pass straight through.
 */
const TooltipTrigger = React.forwardRef<HTMLButtonElement, TooltipTriggerProps>(function TooltipTrigger(props, ref) {
  const { delay, ...rest } = props;
  const insideProvider = React.useContext(InsideProviderContext);
  return <BaseTooltip.Trigger ref={ref} delay={delay ?? (insideProvider ? undefined : 300)} {...rest} />;
});

/* -------------------------------------------------------------------------- */
/*  Arrow (fixed by design — single dark fill = --color-bg-inverse, no edge).   */
/*  UUI geometry: a 10×10 box (`size-2.5`, viewBox 0 0 100 100) whose visible   */
/*  shape is a ~10px-wide × ~5px-tall round-tipped triangle in the top half.    */
/* -------------------------------------------------------------------------- */

function ArrowSvg() {
  return (
    <svg viewBox="0 0 100 100" className="size-2.5" aria-hidden="true">
      <path d="M0,0 L35.858,35.858 Q50,50 64.142,35.858 L100,0 Z" fill="var(--color-bg-inverse)" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tooltip.Content                                                           */
/*  Styled wrapper that renders the Base UI Portal → Positioner → Popup →      */
/*  Arrow chain internally; consumers never touch those parts.                 */
/* -------------------------------------------------------------------------- */

export type TooltipSide = "top" | "right" | "bottom" | "left";
export type TooltipAlign = "start" | "center" | "end";

const POPUP = cn(
  // Surface (fixed): Untitled UI's DARK tooltip — inverse surface, no border. Column
  // layout so a title + optional supporting line stack left-aligned. Vertical padding
  // (py-2 / py-3) is applied per-instance below depending on `description`.
  "flex max-w-xs flex-col items-start gap-1 rounded-md bg-bg-inverse px-3 shadow-lg",
  "font-sans",
  // Enter/exit: fade + zoom-95 + ~2px slide-in from the `data-side` direction.
  TOOLTIP_MOTION
);

// Arrow edge placement + rotation so the tip always points at the trigger.
// The 10×10 box overlaps the popup edge by 1px (offset 9 on a 10px box): the base
// tucks 1px *inside* the same-colored popup so the two fills always share a pixel —
// no hairline seam where the GPU-promoted popup meets the arrow at a fractional edge.
// The visible triangle occupies the half nearest the popup, so the tip still
// protrudes ~3px into the 6px sideOffset gap toward the trigger.
const ARROW = cn(
  "data-[side=top]:bottom-[-9px]",
  "data-[side=bottom]:top-[-9px] data-[side=bottom]:rotate-180",
  "data-[side=left]:right-[-9px] data-[side=left]:-rotate-90",
  "data-[side=right]:left-[-9px] data-[side=right]:rotate-90"
);

export interface TooltipContentProps {
  /** Short **text-only** title (the primary line). No interactive or rich content. */
  children?: React.ReactNode;
  /** Optional supporting line under the title — UUI's two-line tooltip. Text-only. */
  description?: React.ReactNode;
  /** Preferred placement; auto-flips on collision (handled by Base UI). @default "top" */
  side?: TooltipSide;
  /**
   * Cross-axis alignment against the trigger — with `side` this yields UUI's full
   * 8-placement set. Corner alignments get UUI's 12px outward balance offset so the
   * trigger sits slightly inside the popup edge, not at its extreme corner.
   * @default "center"
   */
  align?: TooltipAlign;
  /** Render the pointer arrow toward the trigger. @default false */
  showArrow?: boolean;
  /**
   * Boundary the popup must stay inside when avoiding collisions. Defaults to the
   * viewport (`"clipping-ancestors"` — the portaled popup's only clipping ancestor).
   * Pass an element to contain the auto-flip within a specific region.
   */
  collisionBoundary?: BaseTooltip.Positioner.Props["collisionBoundary"];
  /** Extra space (px) kept between the popup and the collision boundary's edge. */
  collisionPadding?: BaseTooltip.Positioner.Props["collisionPadding"];
  /** Layout/spacing only (e.g. `max-w-*`), merged via `cn()`. Never restyles the surface or text. */
  className?: string;
}

function TooltipContent(props: TooltipContentProps) {
  const { children, description, side = "top", align = "center", showArrow = false, collisionBoundary, collisionPadding, className } = props;

  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        side={side}
        sideOffset={6}
        align={align}
        // UUI's ±12px corner balance (their crossOffset): shift the popup 12px
        // outward past the trigger corner. Base UI's alignOffset is logical, so a
        // single −12 covers both `start` and `end`.
        alignOffset={align === "center" ? 0 : -12}
        collisionBoundary={collisionBoundary}
        collisionPadding={collisionPadding}
        className="z-50 outline-none"
      >
        <BaseTooltip.Popup className={cn(POPUP, description ? "py-3" : "py-2", className)}>
          {showArrow ? (
            <BaseTooltip.Arrow className={ARROW}>
              <ArrowSvg />
            </BaseTooltip.Arrow>
          ) : null}
          <span className="text-xs font-semibold text-fg-on-inverse">{children}</span>
          {description ? <span className="text-xs font-medium text-fg-on-inverse-muted">{description}</span> : null}
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Compound export                                                           */
/* -------------------------------------------------------------------------- */

export const Tooltip = {
  Provider: TooltipProvider,
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Content: TooltipContent,
};
