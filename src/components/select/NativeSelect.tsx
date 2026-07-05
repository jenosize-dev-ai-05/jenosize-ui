import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { CONTROL_RADIUS, type ControlSize } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";

export type NativeSelectSize = ControlSize;

/** A native `<option>` row. The native element can only render plain text, so
 *  `label` is a `string` (no rich metadata — that's the styled `Select`). */
export interface NativeSelectOption {
  /** The submitted value. Required, unique. */
  value: string;
  /** Visible option text. Falls back to `value`. */
  label?: string;
  /** Marks the option unselectable. */
  disabled?: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Geometry — port of Untitled UI `select-native.tsx` `styles` map.           */
/*  UUI: sm `py-2 pl-3 text-sm` · md `py-2 pl-3 text-md` · lg `py-2.5 px-3.5   */
/*  text-md` (heights land on h-9 / h-10 / h-11 via the line-height), with a   */
/*  16px 2.25-stroke chevron at sm/md and 20px at lg. We add the right padding */
/*  UUI leaves to the UA so the text clears the absolute chevron.              */
/* -------------------------------------------------------------------------- */

const NATIVE_SIZE: Record<NativeSelectSize, string> = {
  sm: "py-2 pl-3 pr-8 text-sm",
  md: "py-2 pl-3 pr-9 text-md",
  lg: "py-2.5 pl-3.5 pr-9 text-md",
};

const NATIVE_CHEVRON: Record<NativeSelectSize, string> = {
  sm: "right-2.5 size-4 [stroke-width:2.25px]",
  md: "right-3 size-4 [stroke-width:2.25px]",
  lg: "right-3 size-5",
};

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export interface NativeSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size" | "children" | "className"> {
  /** The rows to render as native `<option>`s. */
  options: NativeSelectOption[];
  /** Control density: `sm` (h-9) · `md` (h-10, default) · `lg` (h-11). @default "md" */
  size?: NativeSelectSize;
  /** Visible label above the control (`Field.Label`). */
  label?: string;
  /** Suppress the visual required `*` while keeping `required` semantics (UUI parity). */
  hideRequiredIndicator?: boolean;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the control (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red ring + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Stretch the field column to `w-full`. @default false */
  fullWidth?: boolean;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()` onto the field root. */
  className?: string;
}

/** Styled **native** `<select>` — Untitled UI `select-native.tsx` ported onto our
 *  Field scaffold. Behavior/a11y come from the platform (`<select>`/`<option>`,
 *  best for mobile pickers and plain forms); visuals match the styled `Select`
 *  bar 1:1 (inset `ring-border-strong`, `shadow-xs`, brand focus ring, static
 *  fg-quaternary chevron). Rows are plain text only — for rich options,
 *  multi-select, or a styled popup, use `Select`. */
export function NativeSelect(props: NativeSelectProps) {
  const {
    options,
    size = "md",
    label,
    hideRequiredIndicator,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    disabled = false,
    required = false,
    name,
    fullWidth = false,
    className,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  return (
    <FieldFrame
      label={label}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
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
      <div className="relative grid w-full items-center">
        {/* The native <select> lives in `render` (Field.Control's own props are
            input-typed); Field wires id/htmlFor, aria-describedby and disabled. */}
        <Field.Control
          render={
            <select
              required={required}
              aria-invalid={isInvalid || undefined}
              className={cn(
                // UUI select-native.tsx: `appearance-none rounded-lg bg-primary font-medium
                // text-primary shadow-xs ring-1 ring-primary … focus-visible:ring-2
                // focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50`.
                "w-full cursor-pointer appearance-none bg-bg font-sans font-medium text-fg",
                "shadow-xs ring-1 transition-shadow duration-100 ease-linear outline-none ring-inset",
                "focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
                CONTROL_RADIUS,
                NATIVE_SIZE[size],
                isInvalid ? "ring-border-error focus-visible:ring-ring-error" : "ring-border-strong focus-visible:ring-ring"
              )}
              {...rest}
            >
              {options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label ?? opt.value}
                </option>
              ))}
            </select>
          }
        />

        {/* Static chevron (UUI: absolute, pointer-events-none, fg-quaternary). */}
        <ChevronDownIcon className={cn("pointer-events-none absolute shrink-0 text-fg-quaternary", NATIVE_CHEVRON[size])} />
      </div>
    </FieldFrame>
  );
}
