import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "destructive"
  | "secondary-destructive"
  | "tertiary-destructive"
  | "link"
  | "link-gray"
  | "link-destructive";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface ButtonProps extends useRender.ComponentProps<"button"> {
  /** Visual intent. @default "primary" */
  variant?: ButtonVariant;
  /**
   * Control size. For box variants this drives height/padding/text/icon size.
   * For link variants (no box) only the text size, gap, and underline offset
   * scale — links have no height/padding. @default "md"
   */
  size?: ButtonSize;
  /** Icon before the label; also the icon source when `iconOnly`. */
  leadingIcon?: React.ReactNode;
  /** Icon after the label. Ignored when `iconOnly`. */
  trailingIcon?: React.ReactNode;
  /** Square button showing only `leadingIcon`. Requires `aria-label`. @default false */
  iconOnly?: boolean;
  /**
   * Loading state: sets `aria-busy`, disables interaction, keeps full opacity with
   * the hover fill, hides the content (`invisible` — width stays stable), and
   * centers a spinner. See {@link showTextWhileLoading} for the inline mode.
   * @default false
   */
  loading?: boolean;
  /**
   * Opt-in inline loading mode: keeps the label visible and shows the spinner
   * in-flow in the leading slot (icons are hidden) instead of hiding everything
   * behind a centered spinner. @default false
   */
  showTextWhileLoading?: boolean;
  /**
   * Drops the label span's 2px horizontal padding (`px-0.5`) for tight
   * compositions (e.g. inside input groups). Link variants always omit it.
   * @default false
   */
  noTextPadding?: boolean;
  /** Stretches to `w-full` of the container. @default false */
  fullWidth?: boolean;
}

// Untitled UI 1:1: semibold label, uniform 8px control radius, and a faded
// disabled (opacity-50 keeps the variant color + its dimmed shadow) rather than a
// gray-muted swap. `relative` anchors the solid-fill GLOSS overlay below and the
// centered loading spinner. Focus is an OUTSET CSS outline (2px brand at a 2px
// transparent offset — never clipped, no painted gap), matching UUI's
// `outline-2 outline-offset-2`. Icons animate their tint like the root
// (UUI `transition-inherit-all` on `data-icon` children).
const BASE =
  "relative inline-flex items-center justify-center font-sans font-semibold whitespace-nowrap cursor-pointer " +
  "transition duration-100 ease-linear outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "[&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";

// Untitled UI's white top-gloss on SOLID fills: a 1px white inner border that fades
// downward via a mask, inset 1px inside the 8px corner (so rounded-[7px]).
const GLOSS =
  "before:pointer-events-none before:absolute before:inset-px before:rounded-[7px] " +
  "before:border before:border-white/12 before:[mask-image:linear-gradient(to_bottom,black,transparent)]";

// Per-variant icon tints (UUI `*:data-icon:text-*` layers): icons rest LIGHTER than
// the label and darken one step on hover.
//  · solid fills: white/60 → white/70 (fg-on-brand is constant #fff)
//  · gray tiers:  fg-quaternary (gray-400) → fg-quaternary-hover (gray-500)
//  · error tiers: fg-error-secondary (error-500) → fg-error (error-600)
//  · brand link:  fg-brand-secondary (brand-500) → fg-brand-secondary-hover (brand-600)
const ICON_SOLID = "[&_svg]:text-fg-on-brand/60 hover:[&_svg]:text-fg-on-brand/70";
const ICON_GRAY = "[&_svg]:text-fg-quaternary hover:[&_svg]:text-fg-quaternary-hover";
const ICON_ERROR = "[&_svg]:text-fg-error-secondary hover:[&_svg]:text-fg-error";
const ICON_BRAND = "[&_svg]:text-fg-brand-secondary hover:[&_svg]:text-fg-brand-secondary-hover";

// Link variants take no box: `group` anchors the label's group-hover underline
// fade-in (see LINK_LABEL); UUI `rounded` (4px) = our rounded-xs for the focus outline.
const LINK_BASE = "group justify-normal rounded-xs";

// Solid fills carry an inset 1px transparent ring as a border slot (UUI), so they
// box-size identically to the outlined secondary and the focus outline sits clean.
// `data-[loading]:bg-*` = UUI's data-loading fill: a loading button takes its
// HOVER surface (link variants have none).
// `hover:text-utility-error-fg` maps UUI `text-error-primary_hover` exactly
// (error-700 light / error-300 dark) — no dedicated fg-error-hover role yet.
const VARIANT: Record<ButtonVariant, string> = {
  primary: cn(
    "bg-bg-brand text-fg-on-brand ring-1 ring-inset ring-transparent shadow-skeuomorphic",
    "hover:bg-bg-brand-hover data-[loading]:bg-bg-brand-hover",
    ICON_SOLID,
    GLOSS
  ),
  secondary: cn(
    "bg-bg text-fg-secondary ring-1 ring-inset ring-border-strong shadow-skeuomorphic",
    "hover:bg-bg-subtle hover:text-fg-secondary-hover data-[loading]:bg-bg-subtle",
    ICON_GRAY
  ),
  tertiary: cn("text-fg-muted hover:bg-bg-subtle hover:text-fg-secondary data-[loading]:bg-bg-subtle", ICON_GRAY),
  destructive: cn(
    "bg-bg-error text-fg-on-brand ring-1 ring-inset ring-transparent shadow-skeuomorphic outline-ring-error",
    "hover:bg-bg-error-hover data-[loading]:bg-bg-error-hover",
    ICON_SOLID,
    GLOSS
  ),
  "secondary-destructive": cn(
    "bg-bg text-fg-error ring-1 ring-inset ring-border-error shadow-skeuomorphic outline-ring-error",
    "hover:bg-bg-error-soft hover:text-utility-error-fg data-[loading]:bg-bg-error-soft",
    ICON_ERROR
  ),
  "tertiary-destructive": cn(
    "text-fg-error outline-ring-error hover:bg-bg-error-soft hover:text-utility-error-fg data-[loading]:bg-bg-error-soft",
    ICON_ERROR
  ),
  link: cn(LINK_BASE, "text-fg-brand hover:text-fg-brand-hover", ICON_BRAND),
  "link-gray": cn(LINK_BASE, "text-fg-muted hover:text-fg-secondary", ICON_GRAY),
  "link-destructive": cn(LINK_BASE, "text-fg-error outline-ring-error hover:text-utility-error-fg", ICON_ERROR),
};

// Untitled UI's fade-in underline on link buttons: the text carries a resting
// underline whose decoration-color is transparent, colored in on hover (so the
// line appears to fade in). Scoped to the label span so icons stay un-underlined.
// Decoration hover colors are deliberately per-variant (UUI): brand link fades to
// brand-500 (LIGHTER than the brand-800 hover text), gray link to gray-400, and
// the destructive link to currentColor at a fixed 2px offset.
const LINK_LABEL_BASE = "underline decoration-transparent transition-colors duration-100 ease-linear";
const LINK_LABEL: Partial<Record<ButtonVariant, string>> = {
  link: cn(LINK_LABEL_BASE, "group-hover:decoration-fg-brand-secondary"),
  "link-gray": cn(LINK_LABEL_BASE, "group-hover:decoration-fg-quaternary"),
  "link-destructive": cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
};

// Gaps match Untitled UI: xs/sm/md gap-1 (4px), lg/xl gap-1.5 (6px). Icons are a
// fixed size-5 (20px) at every size EXCEPT xs, which UUI shrinks to size-4 (16px)
// and thickens to stroke 2.25 so it stays crisp. Heights: xs h-8 … xl h-12.
const XS_ICON = "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]";
const SIZE: Record<ButtonSize, string> = {
  xs: "h-8 px-2.5 text-sm gap-1 rounded-md " + XS_ICON,
  sm: "h-9 px-3 text-sm gap-1 rounded-md [&_svg]:size-5",
  md: "h-10 px-3.5 text-sm gap-1 rounded-md [&_svg]:size-5",
  lg: "h-11 px-4 text-md gap-1.5 rounded-md [&_svg]:size-5",
  xl: "h-12 px-4.5 text-md gap-1.5 rounded-md [&_svg]:size-5",
};

const ICON_ONLY_SIZE: Record<ButtonSize, string> = {
  xs: "h-8 w-8 p-0 gap-0 rounded-md " + XS_ICON,
  sm: "h-9 w-9 p-0 gap-0 rounded-md [&_svg]:size-5",
  md: "h-10 w-10 p-0 gap-0 rounded-md [&_svg]:size-5",
  lg: "h-11 w-11 p-0 gap-0 rounded-md [&_svg]:size-5",
  xl: "h-12 w-12 p-0 gap-0 rounded-md [&_svg]:size-5",
};

// Link buttons take no box — size only scales the label text, the gap, and the
// inherited underline offset (Untitled UI's root text-size + linkRoot).
const LINK_SIZE: Record<ButtonSize, string> = {
  xs: "text-sm gap-1 underline-offset-[3px] " + XS_ICON,
  sm: "text-sm gap-1 underline-offset-[3px] [&_svg]:size-5",
  md: "text-sm gap-1 underline-offset-4 [&_svg]:size-5",
  lg: "text-md gap-1.5 underline-offset-4 [&_svg]:size-5",
  xl: "text-md gap-1.5 underline-offset-4 [&_svg]:size-5",
};

// Untitled UI spinner: a full track circle at opacity-30 plus a spinning arc
// (dasharray 12.5/50, round caps) — viewBox 20, r=8, stroke 2. Sized by the
// size map's [&_svg] rules like any other icon.
function Spinner({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle className="stroke-current opacity-30" cx="10" cy="10" r="8" fill="none" strokeWidth="2" />
      <circle
        className="origin-center animate-spin stroke-current"
        cx="10"
        cy="10"
        r="8"
        fill="none"
        strokeWidth="2"
        strokeDasharray="12.5 50"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Slot({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0", className)}>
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
    showTextWhileLoading = false,
    noTextPadding = false,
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

  const isLinkType = ["link", "link-gray", "link-destructive"].includes(variant);
  const isDisabled = disabled || loading;
  // Default loading mode (UUI): content stays in the DOM but turns `invisible`
  // (width is preserved) while an absolutely-centered spinner shows.
  const hideContent = loading && !showTextWhileLoading;
  // Inline loading mode: the spinner takes the leading slot, icons drop out.
  const inlineSpinner = loading && showTextWhileLoading;

  const sizeClasses = isLinkType ? LINK_SIZE[size] : iconOnly ? ICON_ONLY_SIZE[size] : SIZE[size];

  const className_ = cn(
    BASE,
    VARIANT[variant],
    sizeClasses,
    // UUI loading: FULL opacity + pointer lock (the `disabled` attribute stays for
    // behavior/a11y, but its opacity-50 fade must not apply). Resolved here in JS
    // instead of a data-[loading]:opacity-100 override so CSS order can't flip it.
    loading ? "cursor-default pointer-events-none" : "disabled:cursor-not-allowed disabled:opacity-50",
    fullWidth && "w-full",
    className
  );

  // Every box-variant label gets UUI's `px-0.5` text span (+2px each side) unless
  // `noTextPadding`; link variants force it off (UUI forces noTextPadding on link colors).
  const label = iconOnly ? (
    <span className="sr-only">{children}</span>
  ) : isLinkType ? (
    <span className={cn(LINK_LABEL[variant], hideContent && "invisible")}>{children}</span>
  ) : (
    <span className={cn(!noTextPadding && "px-0.5", hideContent && "invisible")}>{children}</span>
  );

  const content = (
    <>
      {inlineSpinner ? (
        <Slot>
          <Spinner />
        </Slot>
      ) : leadingIcon ? (
        <Slot className={hideContent ? "invisible" : undefined}>{leadingIcon}</Slot>
      ) : null}
      {hideContent ? <Spinner className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" /> : null}
      {label}
      {!iconOnly && !inlineSpinner && trailingIcon ? <Slot className={hideContent ? "invisible" : undefined}>{trailingIcon}</Slot> : null}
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
        // Hook for the per-variant data-[loading] hover-fill styles (UUI parity).
        ...(loading && { "data-loading": "" }),
      },
      rest
    ),
  });

  return element;
}

export * from "./ButtonUtility";
export * from "./CloseButton";
