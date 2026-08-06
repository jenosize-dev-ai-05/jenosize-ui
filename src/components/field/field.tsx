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

/* ── Shared chrome ─────────────────────────────────────────────────────────
 * The label row + hint/error block are IDENTICAL whether they wrap a single
 * control (`FieldFrame`) or a group of controls (`FieldGroupFrame`). Extracted
 * here so the two frames stay byte-for-byte consistent — the only real
 * difference between them is the label ELEMENT (a real `<label>` for a single
 * control vs a plain element for a group; see `FieldGroupFrame`). */

/** Label row styling — shared by both frames (and by `Form.Array`, whose row
 *  group is a field group like any other). */
export const FIELD_LABEL_CLASS = "flex items-center gap-0.5 font-sans text-sm font-medium text-fg-secondary";

interface LabelInnerProps {
  label: React.ReactNode;
  required: boolean;
  hideRequiredIndicator: boolean;
  isInvalid: boolean;
  tooltip?: string;
  tooltipDescription?: string;
}

/** The label's inner content: text + optional required `*` + optional help
 *  tooltip. Rendered inside whichever label element each frame chooses. */
function LabelInner({ label, required, hideRequiredIndicator, isInvalid, tooltip, tooltipDescription }: LabelInnerProps) {
  return (
    <>
      {label}
      {required && !hideRequiredIndicator ? (
        <span aria-hidden="true" className={isInvalid ? "text-fg-error" : "text-fg-brand-tertiary"}>
          *
        </span>
      ) : null}
      {tooltip ? (
        <Tooltip content={tooltip} description={tooltipDescription} side="top">
          <button
            type="button"
            // Untitled UI keeps the help trigger enabled even when the field is
            // disabled — the hint should stay reachable. `disabled={false}` opts
            // this button out of Field's disabled propagation.
            disabled={false}
            aria-label={tooltip}
            className="flex cursor-pointer text-fg-quaternary transition-colors duration-200 outline-none hover:text-fg-quaternary-hover focus-visible:text-fg-quaternary-hover"
          >
            <HelpCircleIcon />
          </button>
        </Tooltip>
      ) : null}
    </>
  );
}

interface FieldMessagesProps {
  hint?: React.ReactNode;
  error?: string;
  showError: boolean;
  size: ControlSize;
  /** Explicit ids for the two messages. See {@link FieldFrameProps.messageId}. */
  hintId?: string;
  errorId?: string;
}

/** The hint (`Field.Description`) + error (`Field.Error`) block. Both frames
 *  render it inside their own `Field.Root`, so Base UI auto-links it to the
 *  registered control via `aria-describedby`. The hint hides while an error
 *  shows (AGENTS §6).
 *
 *  `hintId` / `errorId` exist because "the registered control" is not always the element the user
 *  FOCUSES. A composite control registers one hidden input for form value + validity, and its real
 *  focus targets are its own elements — so Base UI's automatic link lands somewhere no screen
 *  reader ever visits and the error goes unannounced. Passing explicit ids lets the host point its
 *  focusable elements at these messages itself. */
function FieldMessages({ hint, error, showError, size, hintId, errorId }: FieldMessagesProps) {
  return (
    <>
      {hint && !showError ? (
        <Field.Description id={hintId} render={<div />} className={cn("font-sans text-fg-muted", HINT_TEXT[size])}>
          {hint}
        </Field.Description>
      ) : null}
      {showError ? (
        <Field.Error id={errorId} match className={cn("font-sans text-fg-error", HINT_TEXT[size])}>
          {error}
        </Field.Error>
      ) : null}
    </>
  );
}

export interface FieldFrameProps {
  /** Visible label (`Field.Label`, auto-associated with the control). */
  label?: React.ReactNode;
  /** Explicit `id` for the label element — for controls that wire
   *  `aria-labelledby` themselves (Select trigger, Combobox input, DateInput
   *  segments) instead of relying on Field's `htmlFor`→`Field.Control` link. */
  labelId?: string;
  /**
   * Explicit ids for the hint and error messages — INTERNAL wiring, like {@link labelId}, not part
   * of the §6 frame-prop contract every control must expose.
   *
   * Set them when the element the user FOCUSES is not the control Base UI registered. A composite
   * (DateInput's spinbutton segments) registers a hidden input for form value + validity, so the
   * automatic `aria-describedby` lands on an element no screen reader ever reaches; the host then
   * points its own focusable elements at these ids.
   */
  messageId?: { hint?: string; error?: string };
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
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row, a grid cell, an inline context) — in a plain block
   *  container a `w-auto` column already fills, so `false` is not a "hug" switch. To BOUND the
   *  field, pass a width through `className` (`w-64`, `max-w-56`); it wins over this via `cn()`.
   *  @default true */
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
    messageId,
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
    fullWidth = true,
    className,
    children,
  } = props;

  return (
    <Field.Root name={name} disabled={disabled} invalid={isInvalid} className={cn("flex flex-col gap-1.5", fullWidth ? "w-full" : "w-auto", className)}>
      {label ? (
        <Field.Label id={labelId} className={FIELD_LABEL_CLASS}>
          <LabelInner
            label={label}
            required={required}
            hideRequiredIndicator={hideRequiredIndicator}
            isInvalid={isInvalid}
            tooltip={tooltip}
            tooltipDescription={tooltipDescription}
          />
        </Field.Label>
      ) : null}

      {children}

      <FieldMessages hint={hint} error={error} showError={showError} size={size} hintId={messageId?.hint} errorId={messageId?.error} />
    </Field.Root>
  );
}

export interface FieldGroupFrameProps {
  /**
   * Append a visually-hidden ", required" to the group's accessible name.
   *
   * INTERNAL wiring, not a caller-facing frame prop. `aria-required` is valid on `radiogroup` but
   * not on a plain `role="group"`, so a checkbox group has no attribute to carry the requirement —
   * the name is the only channel left. RadioGroup leaves this off and passes `required` to Base UI.
   */
  announceRequired?: boolean;
  /** Group label. Rendered as a **plain element** (NOT a `<label>`) and associated
   *  to the group via `aria-labelledby={labelId}`, which the caller wires onto its
   *  `role="radiogroup"` / checkbox-group element. A `<label>` is intentionally
   *  avoided: a group has many controls, and clicking a `<label>` would activate
   *  one of them. */
  label?: React.ReactNode;
  /** Id for the label element. Generate it in the caller and set the SAME id as
   *  `aria-labelledby` on the group control so the visible label names the group. */
  labelId: string;
  /** Append a required `*` after the label (brand-tertiary, or error when invalid). */
  required?: boolean;
  /** Suppress the visual `*` while keeping `required` semantics (UUI parity). */
  hideRequiredIndicator?: boolean;
  /** Show a help-circle tooltip trigger after the label (title line). */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the group (`Field.Description`); hidden while an error shows. */
  hint?: React.ReactNode;
  /** Error message (`Field.Error`); rendered only when `showError`. */
  error?: string;
  /** Derived by the caller via {@link useFieldValidity}. */
  isInvalid: boolean;
  /** @see useFieldValidity — gates the hint/error swap. */
  showError: boolean;
  /** Sizes the hint/error text. @default "md" */
  size?: ControlSize;
  /** Disabled styling/state, forwarded to `Field.Root`. @default false */
  disabled?: boolean;
  /** Field name, forwarded to `Field.Root`. */
  name?: string;
  /** Whether the group column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row, a grid cell) — in a plain block container a `w-auto`
   *  column already fills. Bound the group with a width in `className`. @default true */
  fullWidth?: boolean;
  /** Layout/spacing only, merged via `cn()` onto `Field.Root`. */
  className?: string;
  /** The group control subtree (Base UI `RadioGroup` / `CheckboxGroup` + items). */
  children: React.ReactNode;
}

/** Renders the outer `Field.Root` + label/hint/error chrome around a GROUP of
 *  controls (RadioGroup, CheckboxGroup). Identical chrome to {@link FieldFrame},
 *  but the label is a plain element named via `aria-labelledby` (see
 *  {@link FieldGroupFrameProps.label}) rather than a control-linked `<label>`.
 *  Hint/error still associate to the group control through Base UI's `Field`
 *  context (the group primitive is Field-aware). */
export function FieldGroupFrame(props: FieldGroupFrameProps) {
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
    fullWidth = true,
    className,
    announceRequired = false,
    children,
  } = props;

  return (
    <Field.Root name={name} disabled={disabled} invalid={isInvalid} className={cn("flex flex-col gap-1.5", fullWidth ? "w-full" : "w-auto", className)}>
      {label ? (
        <span id={labelId} className={FIELD_LABEL_CLASS}>
          <LabelInner
            label={label}
            required={required}
            hideRequiredIndicator={hideRequiredIndicator}
            isInvalid={isInvalid}
            tooltip={tooltip}
            tooltipDescription={tooltipDescription}
          />
          {/* The `*` is `aria-hidden`, which is right for a SINGLE control because the control
              itself carries `required`/`aria-required`. A group cannot: `aria-required` is only
              valid on widget roles like `radiogroup`, never on a plain `role="group"` — so a
              required CheckboxGroup announced nothing at all while painting the asterisk. Putting
              it in the group's accessible NAME is the technique that survives that gap. Opt-in,
              because RadioGroup gets a real `aria-required` from its role and would double-announce.
              Note it deliberately ignores `hideRequiredIndicator`: that prop hides the VISUAL `*`
              "while keeping required semantics", so suppressing this too would defeat its purpose. */}
          {required && announceRequired ? <span className="sr-only">, required</span> : null}
        </span>
      ) : null}

      {children}

      <FieldMessages hint={hint} error={error} showError={showError} size={size} />
    </Field.Root>
  );
}
