import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useSeamlessSlot } from "../../lib/seamless";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

export type InputSize = "sm" | "md" | "lg";

export interface InputProps extends Omit<React.ComponentPropsWithoutRef<"input">, "size" | "prefix" | "value" | "defaultValue"> {
  /** Control height/padding/text/icon size. @default "md" */
  size?: InputSize;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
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
  /** Start slot: a **node** renders as an icon (`fg-quaternary`); a **string** renders as a
   *  muted text affix (e.g. `"https://"`, `"$"`). */
  leading?: React.ReactNode;
  /** End slot: a **node** renders as an icon; a **string** as a muted text affix (`"USD"`,
   *  `".00"`). Ignored when `type="password"`. */
  trailing?: React.ReactNode;
  /**
   * Bordered/interactive segment flush to the START edge — a unit, a `<select>`,
   * or an icon `<Button>`. Wrap static content in `<InputAddon>` (it reads the edge
   * + size from the slot); pass a `<Button>`/`<select>` directly. @see InputAddon
   */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge (Copy button, currency `<select>`, …). @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Fade the trailing (and leading, once scrolled) edge of overflowing text as a scroll hint,
   *  instead of the text hard-clipping at the border. @default false */
  scrollFade?: boolean;
  /** Suppress the visual required `*` while keeping `required` semantics — for forms
   *  where every field is required and the asterisks become noise. @default false */
  hideRequiredIndicator?: boolean;
  value?: string | number;
  defaultValue?: string | number;
}

export interface InputAddonProps {
  /** Must match the sibling `<Input size>` so the bleed cancels its padding exactly.
   *  Defaults from the host slot. @default "md" */
  size?: InputSize;
  /** Addon content: a unit/currency label, an icon, or short static text. */
  children: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/** The STATIC content of a bordered, full-height segment that butts flush against an
 *  `<Input>` edge — the "input group" add-on. This only lays out the content (padding +
 *  text size); the divider, bleed, muted tone, and clipped corners belong to the host
 *  add-on slot. For an INTERACTIVE add-on, pass a `<Button seamless>` / `<NativeSelect
 *  seamless>` to `leading/trailingAddon` directly instead of wrapping it here (avoids
 *  double padding) — see `docs/seamless-policy.md`. */
export function InputAddon({ size: sizeProp, children, className }: InputAddonProps) {
  // Static content only. The divider, bleed, and muted tone are owned by the host add-on slot
  // (see `addonSlotClasses` in Input's wrapper) — a bare `<InputAddon>USD</InputAddon>` inherits
  // all of it. `size` (from context) only picks the text size.
  const slot = useSeamlessSlot();
  const size = sizeProp ?? slot?.size ?? "md";
  return <span className={cn("flex items-center gap-1.5 px-3", size === "sm" ? "text-sm" : "text-md", className)}>{children}</span>;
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

export function Input(props: InputProps) {
  const {
    size = "md",
    fullWidth = true,
    type = "text",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    scrollFade = false,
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

  // The <input> scrolls its text horizontally; the border is on the wrapper, so masking the
  // input directly fades overflowing text without touching the border.
  const { ref: inputRef, style: fadeStyle } = useControlScrollFade<HTMLInputElement>(scrollFade);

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
      <FieldShell
        size={size}
        invalid={isInvalid}
        disabled={disabled}
        leading={leading}
        // The password reveal OWNS the trailing edge (documented: `trailing` is ignored for
        // `type="password"`), so the two can never both render.
        trailing={isPassword ? undefined : trailing}
        leadingAddon={leadingAddon}
        trailingAddon={trailingAddon}
        // Input's own fixed chrome — the ⌘K chip and the password eye. Glyph-class, so the
        // ordering rule keeps them INSIDE a caller's affix/add-on. Neither goes through `Slot`.
        glyphTrailing={
          <>
            {isPassword ? (
              <button
                type="button"
                // The eye must be disabled WITH the field. `FieldShell` already fades the whole
                // box and sets `cursor-not-allowed`, so a disabled password field LOOKED inert
                // while the toggle still worked — click it and the value is revealed, and it was
                // a live tab stop inside a control the user cannot edit. The most consequential
                // shape is a locked/readonly credential form, which is where the pattern is used.
                // (`cursor-pointer` below is the button's own, so it also beat the shell's
                // `cursor-not-allowed` — hence the `disabled:` override in the class list.)
                disabled={disabled}
                onClick={() => setRevealed((v) => !v)}
                aria-label={revealed ? "Hide password" : "Show password"}
                // UUI keeps the toggle focusable (AriaButton) with no outline — the focus
                // affordance is the quaternary→quaternary-hover text recolor. The eye is
                // pinned to 16px / 2.25 stroke at EVERY size (system trailing icons don't
                // scale). No `!` needed: the shell ships no blanket `[&_svg]` rule for this
                // to fight (see SLOT_ICON).
                className={cn(
                  "inline-flex shrink-0 cursor-pointer text-fg-quaternary transition duration-100 ease-linear outline-none disabled:cursor-not-allowed",
                  "hover:text-fg-quaternary-hover focus-visible:text-fg-quaternary-hover",
                  "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]"
                )}
              >
                <EyeIcon off={revealed} />
              </button>
            ) : null}
          </>
        }
      >
        <Field.Control
          id={id}
          type={controlType}
          required={required}
          render={<input ref={inputRef} />}
          // UUI: `autofill:rounded-lg autofill:text-primary` — Chrome's autofill overlay
          // must keep the 8px radius and the fg text color instead of the UA defaults.
          className={cn(
            "min-w-0 flex-1 bg-transparent outline-none",
            "placeholder:text-fg-subtle autofill:rounded-md autofill:text-fg disabled:cursor-not-allowed"
          )}
          {...rest}
          // MERGED, and deliberately AFTER `{...rest}`. The scroll-fade mask is ours; a caller
          // `style` used to arrive inside `rest` and silently wipe the whole declaration out, so an
          // overflowing value lost its edge fade with nothing reported anywhere. Spreading the
          // caller's keys first keeps their unrelated properties while ours win per key.
          style={{ ...rest.style, ...fadeStyle }}
        />
      </FieldShell>
    </FieldFrame>
  );
}
