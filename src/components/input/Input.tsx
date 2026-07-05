import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { BAR_SIZE } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

export type InputSize = "sm" | "md" | "lg";

export interface InputProps extends Omit<React.ComponentPropsWithoutRef<"input">, "size" | "prefix" | "value" | "defaultValue"> {
  /** Control height/padding/text/icon size. @default "md" */
  size?: InputSize;
  /** Stretch to `w-full` of the container. @default false */
  fullWidth?: boolean;
  /** Native input type (fixed allow-list). `"password"` adds a reveal toggle. For numeric entry use `<NumberInput>`. @default "text" */
  type?: "text" | "email" | "password";
  /** Visible label (`Field.Label`), auto-associated with the control. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Accepts rich content (e.g. a checklist); hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Icon at the start of the control. */
  leadingIcon?: React.ReactNode;
  /** Icon at the end (ignored when `type="password"`). */
  trailingIcon?: React.ReactNode;
  /** Static text affix at the start (mutually exclusive with `leadingIcon`). */
  prefix?: string;
  /** Static text affix at the end (mutually exclusive with `trailingIcon`). */
  suffix?: string;
  /**
   * Bordered/interactive segment flush to the START edge — a unit, a `<select>`,
   * or an icon `<Button>`. Wrap static content in `<InputAddon side="leading">`;
   * pass a `<Button>`/`<select>` directly with a layout `className`. @see InputAddon
   */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge (Copy button, currency `<select>`, …). @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Fade the trailing (and leading, once scrolled) edge of overflowing text as a scroll hint,
   *  instead of the text hard-clipping at the border. @default false */
  scrollFade?: boolean;
  /** Trailing keyboard-shortcut chip (Untitled UI Input `⌘K`). Pass `true` for the
   *  default `⌘K` glyph, or a custom node. Decorative; hidden below `md`. @default false */
  shortcut?: boolean | React.ReactNode;
  /** Suppress the visual required `*` while keeping `required` semantics — for forms
   *  where every field is required and the asterisks become noise. @default false */
  hideRequiredIndicator?: boolean;
  value?: string | number;
  defaultValue?: string | number;
}

// The ⌘K keyboard-shortcut chip (Untitled UI Input) — mirrors Combobox's inline chip
// 1:1: our chip sits inline at the trailing edge (before any trailing affix/addon)
// rather than absolutely positioned with a gradient fade. Hidden below md, matching UUI.
const SHORTCUT_CHIP =
  "pointer-events-none hidden shrink-0 items-center rounded-sm px-1 py-px font-sans text-xs font-medium text-fg-subtle " +
  "ring-1 ring-inset ring-border select-none md:inline-flex";

/** Bleed margin that cancels the wrapper's side padding so an addon sits flush to
 *  the rounded edge (paired with the wrapper's `overflow-hidden`). Keyed by size
 *  because `lg` pads `px-3.5` where `sm`/`md` pad `px-3`. */
function addonBleed(side: "leading" | "trailing", size: InputSize): string {
  if (side === "leading") return size === "lg" ? "-ml-3.5" : "-ml-3";
  return size === "lg" ? "-mr-3.5" : "-mr-3";
}

export interface InputAddonProps {
  /** Which end of the field the addon sits on — sets the divider edge + bleed margin. */
  side: "leading" | "trailing";
  /** Must match the sibling `<Input size>` so the bleed cancels its padding exactly. @default "md" */
  size?: InputSize;
  /** Addon content: a unit/currency label, an icon, or short static text. */
  children: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/** A bordered, full-height segment that butts flush against an `<Input>` edge —
 *  the "input group" add-on. Corners are clipped by the Input wrapper's
 *  `overflow-hidden`; this only draws the 1px inner divider + bleed. For an
 *  interactive add-on, pass a `<Button>`/`<select>` to `leading/trailingAddon`
 *  directly instead of wrapping it here (avoids double padding). */
export function InputAddon({ side, size = "md", children, className }: InputAddonProps) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-1.5 self-stretch px-3",
        size === "sm" ? "text-sm" : "text-md",
        "text-fg-muted",
        side === "leading" ? "border-r border-border-strong" : "border-l border-border-strong",
        addonBleed(side, size),
        className
      )}
    >
      {children}
    </span>
  );
}

/** Untitled UI `eye` / `eye-off` glyphs (MIT icons, re-expressed inline per the
 *  FieldFrame HelpCircleIcon convention) — the wide/flat UUI eye with a
 *  rounded-corner slash on the off state, not the lucide silhouette. Stroke width
 *  lives on the `<svg>` so the toggle's fixed `stroke-width:2.25px` class wins. */
function EyeIcon({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {off ? (
        <path d="M10.743 5.092C11.149 5.032 11.569 5 12 5c5.105 0 8.455 4.505 9.58 6.287.137.216.205.323.243.49a1.2 1.2 0 0 1 0 .447c-.038.166-.107.275-.244.492-.3.474-.757 1.14-1.363 1.864M6.724 6.715c-2.162 1.467-3.63 3.504-4.303 4.57-.137.217-.205.325-.243.491a1.2 1.2 0 0 0 0 .447c.038.166.106.274.243.49C3.546 14.495 6.895 19 12 19c2.059 0 3.832-.732 5.289-1.723M3 3l18 18M9.879 9.879A3 3 0 0 0 12 15c.828 0 1.578-.336 2.121-.879" />
      ) : (
        <>
          <path d="M2.42 12.713c-.136-.215-.204-.323-.242-.49a1.2 1.2 0 0 1 0-.446c.038-.167.106-.275.242-.49C3.546 9.504 6.895 5 12 5s8.455 4.505 9.58 6.287c.137.216.205.323.243.49a1.2 1.2 0 0 1 0 .447c-.038.166-.106.274-.242.49C20.455 14.495 17.105 19 12 19s-8.455-4.505-9.58-6.287Z" />
          <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
        </>
      )}
    </svg>
  );
}

/** Leading/trailing affix. Icons resolve to `fg-quaternary` (UUI resting icon);
 *  static text prefix/suffix resolve to `fg-muted` (UUI tertiary). */
function Affix({ tone = "icon", children }: { tone?: "icon" | "text"; children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0", tone === "text" ? "text-fg-muted" : "text-fg-quaternary")}>
      {children}
    </span>
  );
}

export function Input(props: InputProps) {
  const {
    size = "md",
    fullWidth = false,
    type = "text",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    leadingIcon,
    trailingIcon,
    prefix,
    suffix,
    leadingAddon,
    trailingAddon,
    scrollFade = false,
    shortcut = false,
    hideRequiredIndicator = false,
    disabled = false,
    required = false,
    name,
    id,
    className,
    ...rest
  } = props;

  const [revealed, setRevealed] = React.useState(false);
  const isPassword = type === "password";
  const controlType = isPassword ? (revealed ? "text" : "password") : type;
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const hasAddon = leadingAddon != null || trailingAddon != null;
  // `|| null` drops falsy leaf nodes too (shortcut={0} / shortcut="" must not render a chip).
  const shortcutNode = shortcut === true ? "⌘K" : shortcut || null;

  // The <input> scrolls its text horizontally; the border is on the wrapper, so masking the
  // input directly fades overflowing text without touching the border.
  const { ref: inputRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade);

  const wrapper = cn(
    "flex w-full items-center bg-bg font-sans text-fg shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset",
    // Untitled UI: the resting edge IS an inset ring; focus widens it to 2px and recolors it to
    // brand — one clean line, no gray border left underneath. Animated via transition-shadow.
    "focus-within:ring-2",
    // Clip full-height add-on fills/dividers to the rounded corners. The inset ring
    // is drawn inside the box, so it is not clipped.
    hasAddon && "overflow-hidden",
    BAR_SIZE[size],
    isInvalid ? "ring-border-error focus-within:ring-ring-error" : "ring-border-strong focus-within:ring-ring",
    disabled && "cursor-not-allowed opacity-50"
  );

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      name={name}
      fullWidth={fullWidth}
      className={className}
    >
      <div className={wrapper}>
        {leadingAddon}
        {leadingIcon ? <Affix>{leadingIcon}</Affix> : prefix ? <Affix tone="text">{prefix}</Affix> : null}

        <Field.Control
          id={id}
          type={controlType}
          required={required}
          render={<input ref={inputRef} />}
          style={fadeStyle}
          // UUI: `autofill:rounded-lg autofill:text-primary` — Chrome's autofill overlay
          // must keep the 8px radius and the fg text color instead of the UA defaults.
          className={cn(
            "min-w-0 flex-1 bg-transparent outline-none",
            "placeholder:text-fg-subtle autofill:rounded-md autofill:text-fg disabled:cursor-not-allowed"
          )}
          {...rest}
        />

        {shortcutNode != null ? <span className={SHORTCUT_CHIP}>{shortcutNode}</span> : null}

        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? "Hide password" : "Show password"}
            // UUI keeps the toggle focusable (AriaButton) with no outline — the focus
            // affordance is the quaternary→quaternary-hover text recolor. The eye is
            // pinned to 16px / 2.25 stroke at EVERY size (system trailing icons don't
            // scale); `!` beats the wrapper's `[&_svg]:size-5` at md/lg.
            className={cn(
              "inline-flex shrink-0 cursor-pointer text-fg-quaternary transition duration-100 ease-linear outline-none",
              "hover:text-fg-quaternary-hover focus-visible:text-fg-quaternary-hover",
              "[&_svg]:size-4! [&_svg]:[stroke-width:2.25px]"
            )}
          >
            <EyeIcon off={revealed} />
          </button>
        ) : trailingIcon ? (
          <Affix>{trailingIcon}</Affix>
        ) : suffix ? (
          <Affix tone="text">{suffix}</Affix>
        ) : null}

        {trailingAddon}
      </div>
    </FieldFrame>
  );
}
