import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLabels } from "../../lib/labels";
import { XIcon } from "../icons/core";

import { CLOSE_BUTTON_LABELS, type CloseButtonLabels } from "./labels";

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
  /** Override the component's own copy — what `label` defaults to. This is what Dialog,
   *  AlertDialog, Drawer and Popover render, so one override names every overlay's close. Merges
   *  under `<JenosizeUIProvider labels={{ closeButton }}>`; see `docs/i18n-policy.md`. */
  labels?: CloseButtonLabels;
}

// Untitled UI CloseButton: a square ghost dismiss well on the 8px corner (`rounded-lg`),
// outset focus outline.
const BASE =
  "flex cursor-pointer items-center justify-center rounded-lg p-2 " +
  "outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 " +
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
  light: "text-fg-quaternary hover:bg-secondary hover:text-fg-quaternary_hover",
  dark: "text-white/70 hover:bg-white/20 hover:text-white",
};

/**
 * Square icon-only dismiss button (UUI CloseButton) — the standard close
 * affordance for dialogs, banners, and slideouts. The X glyph is built in.
 */
export function CloseButton(props: CloseButtonProps) {
  const { render, size = "sm", theme = "light", label, labels, disabled = false, type = "button", className, ...rest } = props;
  const t = useLabels("closeButton", CLOSE_BUTTON_LABELS, labels);

  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">(
      {
        type,
        className: cn(BASE, SIZE[size], THEME[theme], className),
        children: <XIcon />,
        disabled,
        "aria-label": label ?? t.close,
      },
      rest
    ),
  });
}
