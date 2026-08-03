import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { cn } from "../../lib/cn";
import { SOLID, SOLID_HOVER, type SemanticColor } from "../../lib/color";
import { overflowClasses, type OverflowMode } from "../../lib/overflow";
import { SEAMLESS_CONTROL, SEAMLESS_FILL_COUPLED_FG, SEAMLESS_INHERIT_FG, useSeamlessSlot } from "../../lib/seamless";
import { Slot } from "../../lib/slot";

/** Emphasis / shape — orthogonal to `color` (the tone). `primary` = solid fill ·
 *  `secondary` = outlined white box · `tertiary` = ghost · `link` = inline text. */
export type ButtonVariant = "primary" | "secondary" | "tertiary" | "link";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface ButtonProps extends useRender.ComponentProps<"button"> {
  /** Emphasis / shape. @default "primary" */
  variant?: ButtonVariant;
  /**
   * Semantic tone — one of the library's six (`neutral`/`brand`/`success`/`warning`/
   * `error`/`info`). Orthogonal to `variant`: `<Button color="error">` is the old
   * "destructive", `<Button variant="secondary" color="error">` the old
   * "secondary-destructive", `<Button variant="link" color="neutral">` the old
   * "link-gray". Its **default is variant-aware** — `brand` for the brand-forward
   * `primary`/`link`, `neutral` for the quiet `secondary`/`tertiary` — so a bare
   * `<Button variant="…">` keeps its familiar look. Pass `color` to override.
   */
  color?: SemanticColor;
  /**
   * Control size. For box variants this drives height/padding/text/icon size.
   * For link variants (no box) only the text size, gap, and underline offset
   * scale — links have no height/padding. @default "md"
   */
  size?: ButtonSize;
  /** Icon before the label; also the icon source when `iconOnly`. */
  leading?: React.ReactNode;
  /** Icon after the label. Ignored when `iconOnly`. */
  trailing?: React.ReactNode;
  /** Square button showing only `leading`. Requires `aria-label`. @default false */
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
  /**
   * What the label does when it is wider than the button — see {@link OverflowMode}.
   *
   * Defaults to **`truncate`**, which only bites when the button is actually BOUNDED
   * (`fullWidth` inside a narrow parent, a `max-w-*`, or `className="min-w-0"` in a flex row).
   * Unbounded, a button still sizes to its label exactly as before — the default costs nothing
   * and removes the failure where a too-long label painted OUTSIDE the button's own background
   * (white-on-white, indistinguishable from a clipped box).
   *
   * `wrap` releases the fixed height to `min-h-*` + matching padding so the second line has
   * somewhere to go, and left-aligns the label (a centred ragged block reads worse than a
   * centred single line). Ignored when `iconOnly` — there is no visible label to lay out.
   * @default "truncate"
   */
  overflow?: OverflowMode;
  /**
   * Drop this button's own box (radius/shadow/ring/bg + the offset focus outline) so it sits
   * FLUSH inside an `<Input>` add-on slot. Inside a slot it auto-adds the size-matched divider +
   * bleed + `self-stretch` and defers focus to the host's ring; standalone it keeps an inset
   * focus ring. Intended for the box variants (primarily `secondary`). See `docs/seamless-policy.md`.
   * @default false
   */
  seamless?: boolean;
}

// Untitled UI 1:1: semibold label, uniform 8px control radius, and a faded
// disabled (opacity-50 keeps the variant color + its dimmed shadow) rather than a
// gray-muted swap. `relative` anchors the solid-fill GLOSS overlay below and the
// centered loading spinner. Focus is an OUTSET CSS outline (2px brand at a 2px
// transparent offset — never clipped, no painted gap), matching UUI's
// `outline-2 outline-offset-2`. Icons animate their tint like the root
// (UUI `transition-inherit-all` on `data-icon` children).
// `whitespace-nowrap` is NOT here — it comes from the `overflow` table (`lib/overflow.ts`), since
// a wrapping button has to drop it. Same split as Badge/Tag.
const BASE_CORE =
  "relative inline-flex items-center justify-center font-sans font-semibold cursor-pointer " +
  "transition duration-100 ease-linear " +
  "[&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";

// Default focus: UUI's OUTSET outline (2px brand at a 2px transparent offset — never clipped).
const FOCUS_OUTSET = "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2";
// Seamless-standalone focus: the same ring but INSET, so a boxless button is never
// focus-invisible and nothing pokes outside a host that clips its corners.
const FOCUS_INSET = "outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2";

// Untitled UI's white top-gloss on SOLID fills: a 1px white inner border that fades
// downward via a mask, inset 1px inside the 8px corner (so rounded-[7px]).
const GLOSS =
  "before:pointer-events-none before:absolute before:inset-px before:rounded-[7px] " +
  "before:border before:border-white/12 before:[mask-image:linear-gradient(to_bottom,black,transparent)]";

// Icon tints (UUI `*:data-icon:text-*`): icons rest one step LIGHTER than the label
// and darken on hover. Solid fills use a constant white/60→white/70 (fg-on-brand is
// #fff); the boxed non-solid tiers tint per tone (BOX_ICON).
const ICON_SOLID = "[&_svg]:text-fg-on-brand/60 hover:[&_svg]:text-fg-on-brand/70";
const BOX_ICON: Record<SemanticColor, string> = {
  neutral: "[&_svg]:text-fg-quaternary hover:[&_svg]:text-fg-quaternary-hover",
  brand: "[&_svg]:text-fg-brand-secondary hover:[&_svg]:text-fg-brand-secondary-hover",
  success: "[&_svg]:text-utility-success-accent hover:[&_svg]:text-utility-success-fg",
  warning: "[&_svg]:text-utility-warning-accent hover:[&_svg]:text-utility-warning-fg",
  error: "[&_svg]:text-fg-error-secondary hover:[&_svg]:text-fg-error",
  info: "[&_svg]:text-utility-info-accent hover:[&_svg]:text-utility-info-fg",
};

// The `secondary` box ring per tone. Only `error` recolors the focus outline
// (FOCUS_TONE); every other tone inherits the brand FOCUS_OUTSET.
const BOX_RING: Record<SemanticColor, string> = {
  neutral: "ring-border-strong",
  brand: "ring-border-brand",
  success: "ring-border-success",
  warning: "ring-border-warning",
  error: "ring-border-error",
  info: "ring-utility-info-border",
};
const FOCUS_TONE: Partial<Record<SemanticColor, string>> = { error: "outline-ring-error" };

// Label text (rest → hover) for the `secondary` boxed tier — `neutral` is UUI's gray
// secondary (fg-secondary), NOT the muted ghost text. `hover:text-utility-*-fg` maps
// UUI `text-*-primary_hover` (the on-wash -700 stop).
const SECONDARY_TEXT: Record<SemanticColor, string> = {
  neutral: "text-fg-secondary hover:text-fg-secondary-hover",
  brand: "text-fg-brand hover:text-fg-brand-hover",
  success: "text-fg-success hover:text-utility-success-fg",
  warning: "text-fg-warning hover:text-utility-warning-fg",
  error: "text-fg-error hover:text-utility-error-fg",
  info: "text-fg-info hover:text-utility-info-fg",
};
// Label text for the ghost `tertiary` + inline `link` tiers — `neutral` is muted→secondary.
const GHOST_TEXT: Record<SemanticColor, string> = {
  neutral: "text-fg-muted hover:text-fg-secondary",
  brand: "text-fg-brand hover:text-fg-brand-hover",
  success: "text-fg-success hover:text-utility-success-fg",
  warning: "text-fg-warning hover:text-utility-warning-fg",
  error: "text-fg-error hover:text-utility-error-fg",
  info: "text-fg-info hover:text-utility-info-fg",
};
// The soft hover / data-loading wash for the boxed `secondary` + ghost `tertiary` tiers.
const SOFT_WASH: Record<SemanticColor, string> = {
  neutral: "hover:bg-bg-subtle data-[loading]:bg-bg-subtle",
  brand: "hover:bg-bg-brand-soft data-[loading]:bg-bg-brand-soft",
  success: "hover:bg-bg-success-soft data-[loading]:bg-bg-success-soft",
  warning: "hover:bg-bg-warning-soft data-[loading]:bg-bg-warning-soft",
  error: "hover:bg-bg-error-soft data-[loading]:bg-bg-error-soft",
  info: "hover:bg-utility-info-soft data-[loading]:bg-utility-info-soft",
};

// Link tier takes no box: `group` anchors the label's group-hover underline fade-in
// (see LINK_LABEL); UUI `rounded` (4px) = our rounded-xs for the focus outline.
const LINK_BASE = "group justify-normal rounded-xs";

// Variant-aware default tone: the brand-forward emphases (primary CTA, inline link)
// default to `brand`; the quiet emphases (secondary/tertiary) default to `neutral`.
// So a bare `<Button variant="…">` renders exactly as it did pre-color-axis.
const DEFAULT_COLOR: Record<ButtonVariant, SemanticColor> = {
  primary: "brand",
  secondary: "neutral",
  tertiary: "neutral",
  link: "brand",
};

// The variant × color recipe. The four emphases compose the per-tone maps above with
// the SHARED solid fills from src/lib/color.ts (SOLID / SOLID_HOVER) — the single
// source of truth for the color axis. Solid fills carry an inset 1px transparent ring
// so they box-size identically to the outlined secondary.
function variantClasses(variant: ButtonVariant, color: SemanticColor): string {
  switch (variant) {
    case "primary": {
      return cn(SOLID[color], SOLID_HOVER[color], "shadow-skeuomorphic ring-1 ring-transparent ring-inset", FOCUS_TONE[color], ICON_SOLID, GLOSS);
    }
    case "secondary": {
      return cn("bg-bg shadow-skeuomorphic ring-1 ring-inset", BOX_RING[color], SECONDARY_TEXT[color], SOFT_WASH[color], FOCUS_TONE[color], BOX_ICON[color]);
    }
    case "tertiary": {
      return cn(GHOST_TEXT[color], SOFT_WASH[color], FOCUS_TONE[color], BOX_ICON[color]);
    }
    case "link": {
      return cn(LINK_BASE, GHOST_TEXT[color], FOCUS_TONE[color], BOX_ICON[color]);
    }
  }
}

// Untitled UI's fade-in underline on link buttons: the text carries a resting
// underline whose decoration-color is transparent, colored in on hover (so the
// line appears to fade in). Scoped to the label span so icons stay un-underlined.
// Decoration hover colors are per-tone (UUI): the brand link fades to brand-500
// (LIGHTER than the hover text), the gray link to gray-400; the feedback tones fade
// to currentColor at a fixed 2px offset.
const LINK_LABEL_BASE = "underline decoration-transparent transition-colors duration-100 ease-linear";
const LINK_LABEL: Record<SemanticColor, string> = {
  neutral: cn(LINK_LABEL_BASE, "group-hover:decoration-fg-quaternary"),
  brand: cn(LINK_LABEL_BASE, "group-hover:decoration-fg-brand-secondary"),
  success: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
  warning: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
  error: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
  info: cn(LINK_LABEL_BASE, "underline-offset-2 group-hover:decoration-current"),
};

// Gaps match Untitled UI: xs/sm/md gap-1 (4px), lg/xl gap-1.5 (6px). Icons are a
// fixed size-5 (20px) at every size EXCEPT xs, which UUI shrinks to size-4 (16px)
// and thickens to stroke 2.25 so it stays crisp. Heights: xs h-8 … xl h-12.
const XS_ICON = "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]";

/**
 * The icon cap for a CALLER's node, applied to the `<Slot>` wrapper — direct-child, never the
 * blanket `[&_svg]` this shell used to carry.
 *
 * A slot receives something the caller composed. A bare `<svg>` should auto-size, but a `<Badge>`,
 * `<Avatar>` or `<Indicator>` owns its own size AND contains svgs of its own. Tailwind emits
 * `[&_svg]:size-4` and `:size-5` adjacently, so two equal-specificity DESCENDANT rules are decided
 * by class-emission order rather than DOM proximity — which is how a `<Badge seamless>` chip in a
 * Button slot had its 12px glyph repainted at 20px, and why Input's password eye and Select's
 * chevron once needed `size-4!` to fight their own shell. Keep the cap on the owner.
 */
const SLOT_ICON: Record<ButtonSize, string> = {
  xs: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  sm: "[&>svg]:size-5",
  md: "[&>svg]:size-5",
  lg: "[&>svg]:size-5",
  xl: "[&>svg]:size-5",
};

/** The component's OWN spinner glyph — same steps, sized explicitly now that the shell does not. */
const SPINNER_SIZE: Record<ButtonSize, string> = { xs: "size-4", sm: "size-5", md: "size-5", lg: "size-5", xl: "size-5" };
const SIZE: Record<ButtonSize, string> = {
  xs: "h-8 px-2.5 text-sm gap-1 rounded-md " + XS_ICON,
  sm: "h-9 px-3 text-sm gap-1 rounded-md",
  md: "h-10 px-3.5 text-sm gap-1 rounded-md",
  lg: "h-11 px-4 text-md gap-1.5 rounded-md",
  xl: "h-12 px-4.5 text-md gap-1.5 rounded-md",
};

const ICON_ONLY_SIZE: Record<ButtonSize, string> = {
  xs: "h-8 w-8 p-0 gap-0 rounded-md " + XS_ICON,
  sm: "h-9 w-9 p-0 gap-0 rounded-md",
  md: "h-10 w-10 p-0 gap-0 rounded-md",
  lg: "h-11 w-11 p-0 gap-0 rounded-md",
  xl: "h-12 w-12 p-0 gap-0 rounded-md",
};

// `overflow="wrap"` height release. Every box size pins a FIXED height (h-10, …), so a second
// line would simply overflow it — unlike `Tag`/`Badge`, which are padding-sized and wrap for free.
// Swapping `h-N` for `h-auto min-h-N` + the padding that reproduces N keeps a ONE-line wrapping
// button pixel-identical to a non-wrapping one, and lets a two-line one grow. The padding is
// `(N − line-height) / 2`: text-sm is 20px (xs–md), text-md is 24px (lg/xl).
// `tailwind-merge` collapses the `h-N` from SIZE against the `h-auto` here.
const WRAP_SIZE: Record<ButtonSize, string> = {
  xs: "h-auto min-h-8 py-1.5",
  sm: "h-auto min-h-9 py-2",
  md: "h-auto min-h-10 py-2.5",
  lg: "h-auto min-h-11 py-2.5",
  xl: "h-auto min-h-12 py-3",
};

// Link buttons take no box — size only scales the label text, the gap, and the
// inherited underline offset (Untitled UI's root text-size + linkRoot).
const LINK_SIZE: Record<ButtonSize, string> = {
  xs: "text-sm gap-1 underline-offset-[3px] " + XS_ICON,
  sm: "text-sm gap-1 underline-offset-[3px]",
  md: "text-sm gap-1 underline-offset-4",
  lg: "text-md gap-1.5 underline-offset-4",
  xl: "text-md gap-1.5 underline-offset-4",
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

/** The button's OWN spinner wrapper — a fixed glyph the component authored, so it is decorative by
 *  construction and keeps `aria-hidden`. The caller's `leading`/`trailing` nodes go through the
 *  shared `Slot` instead, which adds no semantics of its own (`docs/slot-policy.md`). */
function Glyph({ className, children }: { className?: string; children: React.ReactNode }) {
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
    color,
    size = "md",
    leading,
    trailing,
    iconOnly = false,
    loading = false,
    showTextWhileLoading = false,
    noTextPadding = false,
    fullWidth = false,
    overflow = "truncate",
    seamless = false,
    disabled = false,
    type = "button",
    className,
    children,
    ...rest
  } = props;

  // A `seamless` control reads its host add-on slot (side + size) from context, so it needs
  // no caller-supplied placement — the source of the fragility this convention removes.
  const seamlessSlot = useSeamlessSlot();

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && iconOnly && !("aria-label" in rest) && !("aria-labelledby" in rest)) {
    console.warn("[jenosizeui] <Button iconOnly> requires an `aria-label` (or `aria-labelledby`).");
  }

  const isLinkType = variant === "link";
  // Variant-aware default (see DEFAULT_COLOR): a bare button keeps its pre-color look.
  const effColor = color ?? DEFAULT_COLOR[variant];
  const isDisabled = disabled || loading;
  // Default loading mode (UUI): content stays in the DOM but turns `invisible`
  // (width is preserved) while an absolutely-centered spinner shows.
  const hideContent = loading && !showTextWhileLoading;
  // Inline loading mode: the spinner takes the leading slot, icons drop out.
  const inlineSpinner = loading && showTextWhileLoading;

  // Inside a host add-on slot a `seamless` Button adopts the FIELD's size (from context) so its
  // width/text/padding match the input at every size — the same rule `NativeSelect` follows via
  // `effSize`. Standalone (or non-seamless) it keeps its own `size`. The slot size union (sm/md/lg)
  // is a subset of Button's (xs–xl), so this is always a valid key.
  const effSize = seamlessSlot ? seamlessSlot.size : size;
  const sizeClasses = isLinkType ? LINK_SIZE[effSize] : iconOnly ? ICON_ONLY_SIZE[effSize] : SIZE[effSize];

  // `iconOnly` has no visible label (it renders `sr-only`), so no overflow mode can apply — pin it
  // to `visible` so the default `truncate` can't put a stray `min-w-0`/`truncate` on a square box.
  // `shrinkRoot: false`: unlike the opt-in pills, Button's clipping mode is the DEFAULT, and making
  // every button shrink below its content in a flex row would ellipsize labels in any merely-tight
  // row. A bounded caller opts in with `className="min-w-0"` (layout only — a legal className).
  const effOverflow: OverflowMode = iconOnly ? "visible" : overflow;
  const ovf = overflowClasses(effOverflow, { shrinkRoot: false });
  // Only a BOX variant pins a height, so only it needs the release; `link` has none to release.
  const wrapSize = effOverflow === "wrap" && !isLinkType ? WRAP_SIZE[effSize] : undefined;

  // Focus is STRUCTURAL, not an override: seamless never emits the outset outline (the source
  // of the lingering-3px-outline bug). In a host slot it defers to the host's focus-within;
  // standalone it keeps a visible inset ring.
  const focusCls = !seamless ? FOCUS_OUTSET : seamlessSlot ? "outline-hidden" : FOCUS_INSET;
  // `tailwind-merge` collapses the box classes (rounded-md → rounded-none, ring-1 → ring-0,
  // shadow-skeuomorphic → shadow-none, bg-bg → bg-transparent, h-10 → h-auto) so they are
  // physically absent. The divider + bleed are the HOST slot's job (Button is `position:relative`,
  // so a divider on it would paint over the field's outline) — so seamless is the same in-slot or not.
  // Two clauses, because `seamless` has to undo two different things. The BOX classes conflict with
  // the variant's and win through `cn()`. The variant's FOREGROUND conflicts with nothing in the box
  // recipe, so `primary`'s `text-fg-on-brand` survived the fill it depends on being dropped — a
  // near-white label on the field's white background, on the DEFAULT variant.
  const seamlessCls = seamless ? cn(SEAMLESS_CONTROL, SEAMLESS_FILL_COUPLED_FG.has(variant) && SEAMLESS_INHERIT_FG) : undefined;

  const className_ = cn(
    BASE_CORE,
    ovf.root,
    focusCls,
    variantClasses(variant, effColor),
    sizeClasses,
    wrapSize,
    seamlessCls,
    // UUI loading: FULL opacity + pointer lock (the `disabled` attribute stays for
    // behavior/a11y, but its opacity-50 fade must not apply). Resolved here in JS
    // instead of a data-[loading]:opacity-100 override so CSS order can't flip it.
    loading ? "pointer-events-none cursor-default" : "disabled:cursor-not-allowed disabled:opacity-50",
    fullWidth && "w-full",
    className
  );

  // Every box-variant label gets UUI's `px-0.5` text span (+2px each side) unless
  // `noTextPadding`; link variants force it off (UUI forces noTextPadding on link colors).
  // The overflow mode rides the SAME span (it always exists), so `truncate`/`wrap` need no extra
  // wrapper. `wrap`'s left-alignment comes from the shared table, not from here — it is one rule
  // for Button/Badge/Tag alike (see `lib/overflow.ts`).
  const label = iconOnly ? (
    <span className="sr-only">{children}</span>
  ) : isLinkType ? (
    <span className={cn(LINK_LABEL[effColor], ovf.label, hideContent && "invisible")}>{children}</span>
  ) : (
    <span className={cn(!noTextPadding && "px-0.5", ovf.label, hideContent && "invisible")}>{children}</span>
  );

  const content = (
    <>
      {inlineSpinner ? (
        <Glyph>
          <Spinner className={SPINNER_SIZE[effSize]} />
        </Glyph>
      ) : leading ? (
        <Slot className={cn(SLOT_ICON[effSize], hideContent && "invisible")}>{leading}</Slot>
      ) : null}
      {hideContent ? <Spinner className={cn(SPINNER_SIZE[effSize], "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2")} /> : null}
      {label}
      {!iconOnly && !inlineSpinner && trailing ? <Slot className={cn(SLOT_ICON[effSize], hideContent && "invisible")}>{trailing}</Slot> : null}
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
