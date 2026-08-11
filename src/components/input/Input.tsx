import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLabels } from "../../lib/labels";
import { useSeamlessSlot } from "../../lib/seamless";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { useControlScrollFade } from "../field/use-control-scroll-fade";
import { EyeIcon, EyeOffIcon } from "../icons/core";

import { INPUT_LABELS, type InputLabels } from "./labels";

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
  /** Override the component's own copy — the password toggle's two names. Merges under
   *  `<JenosizeUIProvider labels={{ input }}>`; see `docs/i18n-policy.md`. */
  labels?: InputLabels;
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
    labels,
    ...rest
  } = props;

  const t = useLabels("input", INPUT_LABELS, labels);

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
                aria-label={revealed ? t.hidePassword : t.showPassword}
                // UUI keeps the toggle focusable (AriaButton) with no outline — the focus
                // affordance is the quaternary→quaternary-hover text recolor. The eye is
                // pinned to 16px / 2.25 stroke at EVERY size (system trailing icons don't
                // scale). No `!` needed: the shell ships no blanket `[&_svg]` rule for this
                // to fight (see SLOT_ICON).
                className={cn(
                  "inline-flex shrink-0 cursor-pointer text-fg-quaternary transition duration-100 ease-linear outline-none disabled:cursor-not-allowed",
                  "hover:text-fg-quaternary_hover focus-visible:text-fg-quaternary_hover",
                  "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]"
                )}
              >
                {revealed ? <EyeOffIcon /> : <EyeIcon />}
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
          // `autofill:rounded-lg autofill:text-primary` — Chrome's autofill overlay
          // must keep the 8px radius and the fg text color instead of the UA defaults.
          className={cn(
            "min-w-0 flex-1 bg-transparent outline-none",
            "placeholder:text-quaternary autofill:rounded-lg autofill:text-primary disabled:cursor-not-allowed"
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
