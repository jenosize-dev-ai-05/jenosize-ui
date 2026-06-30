import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "destructive" | "link";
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

// Untitled UI 1:1: semibold label, uniform 8px control radius, and a faded
// disabled (opacity-50 keeps the variant color + its dimmed shadow) rather than a
// gray-muted swap. `relative` anchors the solid-fill GLOSS overlay below. Focus is
// an OUTSET CSS outline (2px brand at a 2px transparent offset — never clipped, no
// painted gap), matching UUI's `outline-2 outline-offset-2`.
const BASE =
  "relative inline-flex items-center justify-center font-sans font-semibold whitespace-nowrap select-none cursor-pointer " +
  "transition duration-100 ease-linear outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

// Untitled UI's white top-gloss on SOLID fills: a 1px white inner border that fades
// downward via a mask, inset 1px inside the 8px corner (so rounded-[7px]).
const GLOSS =
  "before:pointer-events-none before:absolute before:inset-px before:rounded-[7px] " +
  "before:border before:border-white/12 before:[mask-image:linear-gradient(to_bottom,black,transparent)]";

// Solid fills carry an inset 1px transparent ring as a border slot (UUI), so they
// box-size identically to the outlined secondary and the focus outline sits clean.
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-bg-brand text-fg-on-brand ring-1 ring-inset ring-transparent shadow-skeuomorphic hover:bg-bg-brand-hover " + GLOSS,
  secondary: "bg-bg text-fg-secondary ring-1 ring-inset ring-border-strong shadow-skeuomorphic hover:bg-bg-subtle hover:text-fg-secondary-hover",
  tertiary: "text-fg-muted hover:bg-bg-subtle hover:text-fg-secondary",
  destructive: "bg-bg-error text-fg-on-brand ring-1 ring-inset ring-transparent shadow-skeuomorphic outline-ring-error hover:bg-bg-error-hover " + GLOSS,
  link: "justify-normal rounded-xs text-fg-brand hover:text-fg-brand-hover [&_svg]:size-5",
};

// Gaps match Untitled UI: sm/md gap-1 (4px), lg gap-1.5 (6px).
const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1 rounded-md [&_svg]:size-5",
  md: "h-10 px-3.5 text-sm gap-1 rounded-md [&_svg]:size-5",
  lg: "h-11 px-4 text-md gap-1.5 rounded-md [&_svg]:size-5",
};

const ICON_ONLY_SIZE: Record<ButtonSize, string> = {
  sm: "h-9 w-9 p-0 gap-0 rounded-md [&_svg]:size-5",
  md: "h-10 w-10 p-0 gap-0 rounded-md [&_svg]:size-5",
  lg: "h-11 w-11 p-0 gap-0 rounded-md [&_svg]:size-5",
};

function Spinner() {
  return (
    <svg className="animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-90" />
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

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && iconOnly && !("aria-label" in rest) && !("aria-labelledby" in rest)) {
    console.warn("[jenosizeui] <Button iconOnly> requires an `aria-label` (or `aria-labelledby`).");
  }

  const isLink = variant === "link";
  const isDisabled = disabled || loading;

  const sizeClasses = isLink ? "" : iconOnly ? ICON_ONLY_SIZE[size] : SIZE[size];

  const className_ = cn(BASE, VARIANT[variant], sizeClasses, fullWidth && "w-full", className);

  const content = (
    <>
      {loading ? (
        <Slot>
          <Spinner />
        </Slot>
      ) : leadingIcon ? (
        <Slot>{leadingIcon}</Slot>
      ) : null}
      {iconOnly ? <span className="sr-only">{children}</span> : children}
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
      rest
    ),
  });

  return element;
}
