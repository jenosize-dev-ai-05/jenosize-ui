/* The shared label + validity + hint + error scaffold for every Field-based
 * form control. Intentionally NOT re-exported by the package barrel — it is an
 * internal building block (like `avatar/shared.ts`), consumed by Input,
 * Textarea, Select, Combobox, the specialized inputs, etc.
 *
 * It ends two long-standing forms of copy-paste drift:
 *   1. `useFieldValidity` is the ONE definition of the AGENTS §6 contract —
 *      a *non-empty* `error` implies `invalid`; an empty/undefined one does not.
 *      (Six controls had drifted to `invalid || error != null`, which treats
 *      `error=""` as invalid — contradicting their own "truthy error" JSDoc.)
 *   2. `FieldFrame` owns `Field.Root` and renders label (+ required `*`), the
 *      control slot, hint, and error — byte-for-byte matching the old Input
 *      markup — so the look is defined once instead of in 13 files. */

import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { Tooltip } from "../tooltip/Tooltip";

import { HINT_TEXT, type ControlSize } from "./control-size";

/** Untitled UI's `help-circle` glyph — the label tooltip trigger. Inline SVG
 *  (matching Select's icon convention) so it inherits `currentColor`. */
function HelpCircleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export interface FieldValidity {
  /** Drives the control's error styling + `aria-invalid`. */
  isInvalid: boolean;
  /** Whether a non-empty error message should render (and the hint hide). */
  showError: boolean;
}

/** Single source of truth for the Field validity contract (AGENTS §6):
 *  a non-empty `error` implies `invalid`; an empty/undefined `error` does not.
 *  Replaces the two hand-written lines previously copy-pasted into every
 *  Field-based control. */
export function useFieldValidity(invalid = false, error?: string): FieldValidity {
  const showError = error != null && error !== "";
  return { isInvalid: invalid || showError, showError };
}

export interface FieldFrameProps {
  /** Visible label (`Field.Label`, auto-associated with the control). */
  label?: React.ReactNode;
  /** Explicit `id` for the label element — for controls that wire
   *  `aria-labelledby` themselves (Select trigger, Combobox input, DateInput
   *  segments) instead of relying on Field's `htmlFor`→`Field.Control` link. */
  labelId?: string;
  /** Append a required `*` after the label (brand-tertiary, or error when invalid). */
  required?: boolean;
  /** Suppress the visual `*` while keeping `required` semantics — for forms where
   *  every field is required and the asterisks become noise (UUI parity). */
  hideRequiredIndicator?: boolean;
  /** Show a help-circle tooltip trigger after the label. This is the tooltip's
   *  title (bold line); pass {@link tooltipDescription} for a secondary line.
   *  The trigger stays interactive even when the field is `disabled`. */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`); hidden while an error shows. */
  hint?: React.ReactNode;
  /** Error message (`Field.Error`); rendered only when `showError`. */
  error?: string;
  /** Derived by the caller via {@link useFieldValidity} and passed in, so a
   *  control (e.g. Select) can reuse the same value for its own context/aria. */
  isInvalid: boolean;
  /** @see useFieldValidity — gates the hint/error swap. */
  showError: boolean;
  /** Sizes the hint/error text (`sm → text-xs`, `md`/`lg → text-sm`). @default "md" */
  size?: ControlSize;
  /** Disabled styling/state, forwarded to `Field.Root`. @default false */
  disabled?: boolean;
  /** Field name, forwarded to `Field.Root`. */
  name?: string;
  /** Stretch the field column to `w-full`. @default false */
  fullWidth?: boolean;
  /** Layout/spacing only, merged via `cn()` onto `Field.Root`. */
  className?: string;
  /** The control tree (wrapper div, Base UI primitive subtree, row, …). */
  children: React.ReactNode;
}

/** Renders the outer `Field.Root` + label/hint/error chrome around a control.
 *  The control itself (its `Field.Control`) lives in `children`. */
export function FieldFrame(props: FieldFrameProps) {
  const {
    label,
    labelId,
    required = false,
    hideRequiredIndicator = false,
    tooltip,
    tooltipDescription,
    hint,
    error,
    isInvalid,
    showError,
    size = "md",
    disabled = false,
    name,
    fullWidth = false,
    className,
    children,
  } = props;

  return (
    <Field.Root name={name} disabled={disabled} invalid={isInvalid} className={cn("flex flex-col gap-1.5", fullWidth ? "w-full" : "w-auto", className)}>
      {label ? (
        <Field.Label id={labelId} className="flex items-center gap-0.5 font-sans text-sm font-medium text-fg-secondary">
          {label}
          {required && !hideRequiredIndicator ? (
            <span aria-hidden="true" className={isInvalid ? "text-fg-error" : "text-fg-brand-tertiary"}>
              *
            </span>
          ) : null}
          {tooltip ? (
            <Tooltip.Root>
              <Tooltip.Trigger
                render={
                  <button
                    type="button"
                    // Untitled UI keeps the help trigger enabled even when the field is
                    // disabled — the hint should stay reachable. `disabled={false}` opts
                    // this button out of Field's disabled propagation.
                    disabled={false}
                    aria-label={tooltip}
                    className="flex cursor-pointer text-fg-quaternary transition-colors duration-200 outline-none hover:text-fg-quaternary-hover focus-visible:text-fg-quaternary-hover"
                  />
                }
              >
                <HelpCircleIcon />
              </Tooltip.Trigger>
              <Tooltip.Content side="top" description={tooltipDescription}>
                {tooltip}
              </Tooltip.Content>
            </Tooltip.Root>
          ) : null}
        </Field.Label>
      ) : null}

      {children}

      {hint && !showError ? (
        <Field.Description render={<div />} className={cn("font-sans text-fg-muted", HINT_TEXT[size])}>
          {hint}
        </Field.Description>
      ) : null}

      {showError ? (
        <Field.Error match className={cn("font-sans text-fg-error", HINT_TEXT[size])}>
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  );
}
