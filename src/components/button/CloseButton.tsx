import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";

export type CloseButtonSize = "xs" | "sm" | "md" | "lg";
export type CloseButtonTheme = "light" | "dark";

export interface CloseButtonProps extends useRender.ComponentProps<"button"> {
  /** Square dismiss sizes: xs 28px · sm 36px · md 40px · lg 44px. @default "sm" */
  size?: CloseButtonSize;
  /**
   * Surface treatment: `light` for normal surfaces (gray icon ladder), `dark`
   * for constant-dark surfaces like banners/scrims (white icon + white/20 wash).
   * @default "light"
   */
  theme?: CloseButtonTheme;
  /** Accessible name. @default "Close" */
  label?: string;
}

// Untitled UI CloseButton: a square ghost dismiss well on an 8px corner
// (UUI rounded-lg 8px = our rounded-md), outset focus outline.
const BASE =
  "flex cursor-pointer items-center justify-center rounded-md p-2 " +
  "outline-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "[&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";

const SIZE: Record<CloseButtonSize, string> = {
  xs: "size-7 [&_svg]:size-4",
  sm: "size-9 [&_svg]:size-5",
  md: "size-10 [&_svg]:size-5",
  lg: "size-11 [&_svg]:size-6",
};

// `dark` is a constant-white treatment for always-dark surfaces (UUI text-fg-white/70
// → white + white/20 wash), independent of the page theme — like the solid buttons'
// white gloss, plain `white` is correct here, not a themed token.
const THEME: Record<CloseButtonTheme, string> = {
  light: "text-fg-quaternary hover:bg-bg-subtle hover:text-fg-quaternary-hover",
  dark: "text-white/70 hover:bg-white/20 hover:text-white",
};

// Built-in 2px round-capped X glyph (UUI bundles its icon; we inline it so the
// component has zero icon-library coupling). Sized by the SIZE map.
function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

/**
 * Square icon-only dismiss button (UUI CloseButton) — the standard close
 * affordance for dialogs, banners, and slideouts. The X glyph is built in.
 */
export function CloseButton(props: CloseButtonProps) {
  const { render, size = "sm", theme = "light", label = "Close", disabled = false, type = "button", className, ...rest } = props;

  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">(
      {
        type,
        className: cn(BASE, SIZE[size], THEME[theme], className),
        children: <XIcon />,
        disabled,
        "aria-label": label,
      },
      rest
    ),
  });
}
