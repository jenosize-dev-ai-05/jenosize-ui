import * as React from "react";
import { cn } from "../../lib/cn";

export type BadgeColor = "gray" | "brand" | "success" | "warning" | "error";
export type BadgeVariant = "subtle" | "solid" | "outline";
export type BadgeSize = "sm" | "md";

export interface BadgeProps
  extends Omit<React.ComponentPropsWithoutRef<"span">, "color"> {
  /** Semantic palette. Drives fill, text, border, and dot color. @default "gray" */
  color?: BadgeColor;
  /** Fill style: `subtle` soft surface · `solid` filled · `outline` 1px border. @default "subtle" */
  variant?: BadgeVariant;
  /** Two fixed sizes (`sm` = text-xs, `md` = text-sm). @default "md" */
  size?: BadgeSize;
  /** Leading filled dot in the current text color. Ignored if `leadingIcon` is set. @default false */
  dot?: boolean;
  /** Leading icon (a `ReactNode`); auto-sized, tinted to text color, forced `aria-hidden`. */
  leadingIcon?: React.ReactNode;
  /** When set, renders a trailing dismiss `<button>` that calls this on activate. */
  onDismiss?: () => void;
  /** Accessible label for the dismiss button. Only used when `onDismiss` is set. @default "Dismiss" */
  dismissLabel?: string;
  /** The label. Keep it short (1–3 words). */
  children?: React.ReactNode;
  /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
  className?: string;
}

const BASE =
  "inline-flex items-center align-middle whitespace-nowrap select-none " +
  "font-sans font-medium rounded-sm";

// color × variant → (bg | border) / fg tokens (see badge spec "Variants").
// Documented raw-ramp exception: solid gray/success/warning have no semantic
// "solid fill" role, so they use the -600 ramp stops; solid error uses the
// semantic --color-bg-error role.
const COLOR_VARIANT: Record<BadgeColor, Record<BadgeVariant, string>> = {
  gray: {
    subtle: "bg-bg-muted text-fg",
    solid: "bg-gray-600 text-fg-on-brand",
    outline: "border border-border-strong text-fg",
  },
  brand: {
    subtle: "bg-bg-brand-soft text-fg-brand",
    solid: "bg-bg-brand text-fg-on-brand",
    outline: "border border-border-brand text-fg-brand",
  },
  success: {
    subtle: "bg-bg-success-soft text-fg-success",
    solid: "bg-success-600 text-fg-on-brand",
    outline: "border border-fg-success text-fg-success",
  },
  warning: {
    subtle: "bg-bg-warning-soft text-fg-warning",
    solid: "bg-warning-600 text-fg-on-brand",
    outline: "border border-fg-warning text-fg-warning",
  },
  error: {
    subtle: "bg-bg-error-soft text-fg-error",
    solid: "bg-bg-error text-fg-on-brand",
    outline: "border border-fg-error text-fg-error",
  },
};

const SIZE: Record<BadgeSize, string> = {
  sm: "gap-1 px-2 py-0.5 text-xs",
  md: "gap-1.5 px-2.5 py-0.5 text-sm",
};

// Leading dot diameter: 6px (sm) / 8px (md).
const DOT_SIZE: Record<BadgeSize, string> = {
  sm: "size-1.5",
  md: "size-2",
};

// Leading icon / dismiss glyph: 12px (sm) / 14px (md).
const ICON_SIZE: Record<BadgeSize, string> = {
  sm: "[&_svg]:size-3",
  md: "[&_svg]:size-3.5",
};

function XIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function Badge(props: BadgeProps) {
  const {
    color = "gray",
    variant = "subtle",
    size = "md",
    dot = false,
    leadingIcon,
    onDismiss,
    dismissLabel = "Dismiss",
    className,
    children,
    ...rest
  } = props;

  if (
    typeof process !== "undefined" &&
    process.env.NODE_ENV !== "production" &&
    dot &&
    leadingIcon
  ) {
    console.warn(
      "[jenosizeui] <Badge> received both `dot` and `leadingIcon`; `leadingIcon` wins and `dot` is ignored.",
    );
  }

  // Dot and icon are mutually exclusive — leadingIcon wins.
  const leading = leadingIcon ? (
    <span aria-hidden="true" className={cn("inline-flex shrink-0", ICON_SIZE[size])}>
      {leadingIcon}
    </span>
  ) : dot ? (
    <span
      aria-hidden="true"
      className={cn("inline-block shrink-0 rounded-full bg-current", DOT_SIZE[size])}
    />
  ) : null;

  return (
    <span
      className={cn(BASE, COLOR_VARIANT[color][variant], SIZE[size], className)}
      {...rest}
    >
      {leading}
      {children}
      {onDismiss ? (
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={onDismiss}
          className={cn(
            "-mr-0.5 inline-flex shrink-0 items-center justify-center rounded-sm p-0.5",
            "cursor-pointer text-current outline-none transition-colors",
            "hover:bg-current/10 active:bg-current/15",
            "focus-visible:ring-2 focus-visible:ring-ring",
            ICON_SIZE[size],
          )}
        >
          <XIcon />
        </button>
      ) : null}
    </span>
  );
}
