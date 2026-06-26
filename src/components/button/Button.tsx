import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "../../lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "destructive"
  | "link";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends useRender.ComponentProps<"button"> {
  /** Visual intent. @default "primary" */
  variant?: ButtonVariant;
  /** Control height/padding/text/icon size. Ignored for `variant="link"`. @default "md" */
  size?: ButtonSize;
  /** Icon before the label; also the icon source when `iconOnly`. */
  leadingIcon?: React.ReactNode;
  /** Icon after the label. Ignored when `iconOnly`. */
  trailingIcon?: React.ReactNode;
  /** Square button showing only `leadingIcon`. Requires `aria-label`. @default false */
  iconOnly?: boolean;
  /** Shows a spinner, sets `aria-busy`, and disables interaction. @default false */
  loading?: boolean;
  /** Stretches to `w-full` of the container. @default false */
  fullWidth?: boolean;
}

const BASE =
  "inline-flex items-center justify-center font-sans font-medium whitespace-nowrap select-none " +
  "transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2 " +
  "focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:shadow-none";

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "bg-bg-brand text-fg-on-brand shadow-xs hover:bg-bg-brand-hover focus-visible:ring-ring " +
    "disabled:bg-bg-muted disabled:text-fg-disabled",
  secondary:
    "bg-bg text-fg border border-border-strong shadow-xs hover:bg-bg-subtle focus-visible:ring-ring " +
    "disabled:text-fg-disabled disabled:border-border",
  tertiary:
    "text-fg-muted hover:bg-bg-muted hover:text-fg focus-visible:ring-ring " +
    "disabled:text-fg-disabled disabled:hover:bg-transparent",
  destructive:
    "bg-bg-error text-fg-on-brand shadow-xs hover:bg-bg-error-hover focus-visible:ring-ring-error " +
    "disabled:bg-bg-muted disabled:text-fg-disabled",
  link:
    "text-fg-brand underline-offset-2 hover:underline focus-visible:ring-ring " +
    "disabled:text-fg-disabled disabled:no-underline [&_svg]:size-4",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1.5 rounded-md [&_svg]:size-4",
  md: "h-10 px-3.5 text-sm gap-2 rounded-md [&_svg]:size-5",
  lg: "h-11 px-4 text-md gap-2 rounded-lg [&_svg]:size-5",
};

const ICON_ONLY_SIZE: Record<ButtonSize, string> = {
  sm: "h-9 w-9 p-0 gap-0 rounded-md [&_svg]:size-4",
  md: "h-10 w-10 p-0 gap-0 rounded-md [&_svg]:size-5",
  lg: "h-11 w-11 p-0 gap-0 rounded-lg [&_svg]:size-5",
};

function Spinner() {
  return (
    <svg className="animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        className="opacity-90"
      />
    </svg>
  );
}

function Slot({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className="inline-flex shrink-0">
      {children}
    </span>
  );
}

export function Button(props: ButtonProps) {
  const {
    render,
    variant = "primary",
    size = "md",
    leadingIcon,
    trailingIcon,
    iconOnly = false,
    loading = false,
    fullWidth = false,
    disabled = false,
    type = "button",
    className,
    children,
    ...rest
  } = props;

  if (
    typeof process !== "undefined" &&
    process.env.NODE_ENV !== "production" &&
    iconOnly &&
    !("aria-label" in rest) &&
    !("aria-labelledby" in rest)
  ) {
    console.warn("[jenosizeui] <Button iconOnly> requires an `aria-label` (or `aria-labelledby`).");
  }

  const isLink = variant === "link";
  const isDisabled = disabled || loading;

  const sizeClasses = isLink ? "" : iconOnly ? ICON_ONLY_SIZE[size] : SIZE[size];

  const className_ = cn(
    BASE,
    VARIANT[variant],
    sizeClasses,
    fullWidth && "w-full",
    className,
  );

  const content = (
    <>
      {loading ? <Slot><Spinner /></Slot> : leadingIcon ? <Slot>{leadingIcon}</Slot> : null}
      {iconOnly ? (
        <span className="sr-only">{children}</span>
      ) : (
        children
      )}
      {!iconOnly && !loading && trailingIcon ? <Slot>{trailingIcon}</Slot> : null}
    </>
  );

  const element = useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">(
      {
        type,
        className: className_,
        children: content,
        disabled: isDisabled,
        "aria-busy": loading || undefined,
      },
      rest,
    ),
  });

  return element;
}
