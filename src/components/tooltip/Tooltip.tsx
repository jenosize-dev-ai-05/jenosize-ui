import * as React from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { cn } from "../../lib/cn";

/* -------------------------------------------------------------------------- */
/*  Tooltip.Provider                                                          */
/*  Optional app/section scope: adjacent tooltips share the fixed grouped     */
/*  open delay (skip re-delay when moving between triggers). No delay props    */
/*  exposed — the delay is fixed by design.                                    */
/* -------------------------------------------------------------------------- */

export interface TooltipProviderProps {
  /** Region whose tooltips share the fixed grouped open delay. */
  children?: React.ReactNode;
}

function TooltipProvider(props: TooltipProviderProps) {
  return <BaseTooltip.Provider>{props.children}</BaseTooltip.Provider>;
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
      onOpenChange={
        onOpenChange
          ? (nextOpen, details) => onOpenChange(nextOpen, details.event)
          : undefined
      }
    >
      {children}
    </BaseTooltip.Root>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tooltip.Trigger                                                           */
/*  Behavioral pass-through: attach the tooltip onto your own focusable        */
/*  element via Base UI `render`. Not a styling hook. The fixed open/close     */
/*  delay is intentionally not exposed.                                        */
/* -------------------------------------------------------------------------- */

export type TooltipTriggerProps = Omit<
  BaseTooltip.Trigger.Props,
  "delay" | "closeDelay" | "payload" | "handle"
>;

// Pure behavioral primitive: re-exported as-is so `render` composition and ref
// forwarding keep full fidelity. The narrowed `TooltipTriggerProps` documents
// the supported public surface (fixed delay is not configurable).
const TooltipTrigger = BaseTooltip.Trigger;

/* -------------------------------------------------------------------------- */
/*  Arrow (fixed by design — fill = --color-bg, edge = --color-border).        */
/* -------------------------------------------------------------------------- */

function ArrowSvg() {
  return (
    <svg
      width="20"
      height="10"
      viewBox="0 0 20 10"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9.66437 2.60207L4.80758 6.97318C4.07308 7.63423 3.11989 8 2.13172 8H0V10H20V8H18.5349C17.5468 8 16.5936 7.63423 15.8591 6.97318L11.0023 2.60207C10.622 2.25979 10.0421 2.25979 9.66437 2.60207Z"
        fill="var(--color-bg)"
      />
      <path
        d="M10.3333 3.34539L5.47654 7.71648C4.55842 8.54279 3.36693 9 2.13172 9H0V8H2.13172C3.11989 8 4.07308 7.63423 4.80758 6.97318L9.66437 2.60207C10.0421 2.25979 10.622 2.25979 11.0023 2.60207L15.8591 6.97318C16.5936 7.63423 17.5468 8 18.5349 8H20V9H18.5349C17.2997 9 16.1082 8.54279 15.1901 7.71648L10.3333 3.34539Z"
        fill="var(--color-border)"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tooltip.Content                                                           */
/*  Styled wrapper that renders the Base UI Portal → Positioner → Popup →      */
/*  Arrow chain internally; consumers never touch those parts.                 */
/* -------------------------------------------------------------------------- */

export type TooltipSide = "top" | "right" | "bottom" | "left";

const POPUP = cn(
  // Surface (fixed): single small neutral popup.
  "max-w-xs select-none rounded-md border border-border bg-bg px-2.5 py-1.5 shadow-lg",
  "font-sans text-xs font-medium text-fg",
  // Enter/exit: fade + ~2px slide-in from the `data-side` direction.
  "transition-[opacity,transform] duration-150 ease-out",
  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
  "data-[side=top]:data-[starting-style]:translate-y-0.5 data-[side=top]:data-[ending-style]:translate-y-0.5",
  "data-[side=bottom]:data-[starting-style]:-translate-y-0.5 data-[side=bottom]:data-[ending-style]:-translate-y-0.5",
  "data-[side=left]:data-[starting-style]:translate-x-0.5 data-[side=left]:data-[ending-style]:translate-x-0.5",
  "data-[side=right]:data-[starting-style]:-translate-x-0.5 data-[side=right]:data-[ending-style]:-translate-x-0.5",
);

// Arrow edge placement + rotation so the tip always points at the trigger.
const ARROW = cn(
  "data-[side=bottom]:top-[-8px]",
  "data-[side=top]:bottom-[-8px] data-[side=top]:rotate-180",
  "data-[side=left]:right-[-13px] data-[side=left]:rotate-90",
  "data-[side=right]:left-[-13px] data-[side=right]:-rotate-90",
);

export interface TooltipContentProps {
  /** Short, **text-only** hint. No interactive or rich content. */
  children?: React.ReactNode;
  /** Preferred placement; auto-flips on collision (handled by Base UI). @default "top" */
  side?: TooltipSide;
  /** Render the pointer arrow toward the trigger. @default true */
  showArrow?: boolean;
  /** Layout/spacing only (e.g. `max-w-*`), merged via `cn()`. Never restyles the surface or text. */
  className?: string;
}

function TooltipContent(props: TooltipContentProps) {
  const { children, side = "top", showArrow = true, className } = props;

  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        side={side}
        sideOffset={8}
        className="z-50 outline-none"
      >
        <BaseTooltip.Popup className={cn(POPUP, className)}>
          {showArrow ? (
            <BaseTooltip.Arrow className={ARROW}>
              <ArrowSvg />
            </BaseTooltip.Arrow>
          ) : null}
          {children}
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
