import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { Tooltip, type TooltipSide } from "../tooltip/Tooltip";

export type ButtonUtilityVariant = "secondary" | "tertiary";
export type ButtonUtilitySize = "xs" | "sm";

export interface ButtonUtilityProps extends useRender.ComponentProps<"button"> {
  /** Visual intent (UUI ButtonUtility colors). @default "secondary" */
  variant?: ButtonUtilityVariant;
  /** Compact utility sizes only: `xs` (16px icon) · `sm` (20px icon). @default "sm" */
  size?: ButtonUtilitySize;
  /** The single icon shown inside the button. */
  icon?: React.ReactNode;
  /**
   * Tooltip title shown on hover/focus — doubles as the button's `aria-label`
   * (override with an explicit `aria-label`). Omit for no tooltip, but then an
   * `aria-label` is required.
   */
  tooltip?: string;
  /** Preferred tooltip placement. @default "top" */
  tooltipSide?: TooltipSide;
}

// Untitled UI ButtonUtility root: compact p-1.5 icon well on a 6px corner
// (UUI rounded-md 6px = our rounded-sm), outset focus outline, opacity-50 disabled.
const BASE =
  "group relative inline-flex h-max cursor-pointer items-center justify-center rounded-sm p-1.5 " +
  "outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";

// UUI: secondary = white fill + gray-300 ring + skeuomorphic (disabled falls back
// to flat shadow-xs); tertiary = ghost. Icon = the quaternary gray icon ladder
// (gray-400 resting → gray-500 hover) via currentColor.
//
// There is no row-hover "reveal" third variant: a `group-hover/row` box was built for Table's row
// actions and rejected on sight. The affordance belongs to the GLYPH the pointer is on, not to
// every control in the row it crossed — `tertiary`'s own hover already says exactly that.
const VARIANT: Record<ButtonUtilityVariant, string> = {
  secondary:
    "bg-primary text-fg-quaternary shadow-skeuomorphic ring-1 ring-inset ring-primary " +
    "hover:bg-secondary hover:text-fg-quaternary_hover disabled:shadow-xs",
  // A TRANSLUCENT wash, not a ramp stop — the one role in the token layer that has to be, because
  // a ghost rests with no fill and its hover must read as one step above whatever it sits ON.
  // Chasing that with fixed stops does not converge: `bg-subtle` (gray-50) matched the hover fill
  // of every row it sits in (Table's, SidebarNavigation's), so stepping to `bg-muted` (gray-100) fixed it —
  // and then matched a STRIPED table's row hover exactly, which is `bg-muted` too, so a row-action
  // icon on the row the pointer was actually on washed to the row's own colour and looked dead
  // again. `bg-ghost-hover` composites instead of replacing, so it steps relative to all of them,
  // and on a selected row it deepens the brand wash instead of painting gray over it. Over a
  // resting surface it lands on gray-100, i.e. exactly where this used to be.
  tertiary: "text-fg-quaternary hover:bg-ghost-hover hover:text-fg-quaternary_hover",
};

const SIZE: Record<ButtonUtilitySize, string> = {
  xs: "[&_svg]:size-4",
  sm: "[&_svg]:size-5",
};

/**
 * Compact icon-only utility button (UUI ButtonUtility) — the dense affordance used
 * inside cards, tags, and pagination. Ships with a built-in dark tooltip that also
 * provides the accessible name.
 */
export function ButtonUtility(props: ButtonUtilityProps) {
  const { render, variant = "secondary", size = "sm", icon, tooltip, tooltipSide = "top", disabled = false, type = "button", className, ...rest } = props;

  warnNeedsName("ButtonUtility", Boolean(tooltip) || "aria-label" in rest || "aria-labelledby" in rest, "a `tooltip`, `aria-label`, or `aria-labelledby`");

  const element = useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">(
      {
        type,
        className: cn(BASE, VARIANT[variant], SIZE[size], className),
        children: icon,
        disabled,
        "aria-label": tooltip,
      },
      rest
    ),
  });

  if (!tooltip) return element;

  return (
    <Tooltip content={tooltip} side={tooltipSide} disabled={disabled}>
      {element}
    </Tooltip>
  );
}
