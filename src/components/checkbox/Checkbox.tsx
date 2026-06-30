import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";

export type CheckboxSize = "sm" | "md";

export interface CheckboxProps extends React.AriaAttributes {
  /** Control + text size. `sm` = 16px box, `md` = 20px box. @default "md" */
  size?: CheckboxSize;
  /** Visible label text. Renders the text column; clicking it toggles the box. */
  label?: React.ReactNode;
  /** Optional supporting text under the label. Linked via `aria-describedby`. */
  description?: React.ReactNode;
  /** Controlled checked state. Pair with `onCheckedChange`. */
  checked?: boolean;
  /** Initial checked state when uncontrolled. @default false */
  defaultChecked?: boolean;
  /** Tri-state "mixed" visual (dash); sets `aria-checked="mixed"`. @default false */
  indeterminate?: boolean;
  /** Fires on toggle with the next checked value and the originating native event. */
  onCheckedChange?: (checked: boolean, event: Event) => void;
  /** Non-interactive + muted styling. @default false */
  disabled?: boolean;
  /** Marks the field required for form submission (`aria-required`). @default false */
  required?: boolean;
  /** Error state: red border + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Form field name for the hidden native input. */
  name?: string;
  /** Submitted value when checked. @default "on" */
  value?: string;
  /** Input id; auto-generated for label association if omitted. */
  id?: string;
  /** Ref forwarded to the hidden native input (Base UI passthrough). */
  inputRef?: React.Ref<HTMLInputElement>;
  /** **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

/** 16/20px square + corner radius per size. */
const BOX_SIZE: Record<CheckboxSize, string> = {
  sm: "size-4 rounded-xs",
  md: "size-5 rounded-sm",
};

/** Glyph (check / dash) size per size: 12px / 14px. */
const ICON_SIZE: Record<CheckboxSize, string> = {
  sm: "size-3",
  md: "size-3.5",
};

/** Gap between the box and the text column per size. */
const ROW_GAP: Record<CheckboxSize, string> = {
  sm: "gap-2",
  md: "gap-3",
};

// Untitled UI OUTSET focus: a true CSS outline (2px brand at a 2px transparent
// offset) — never clipped, no painted gap — matching button/radio/switch.
const BOX_BASE =
  "inline-flex shrink-0 items-center justify-center border text-fg-on-brand " +
  "transition-colors select-none outline-ring " +
  "focus-visible:outline-2 focus-visible:outline-offset-2";

function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DashGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M6 12h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Checkbox(props: CheckboxProps) {
  const {
    size = "md",
    label,
    description,
    checked,
    defaultChecked,
    indeterminate = false,
    onCheckedChange,
    disabled = false,
    required = false,
    invalid = false,
    error,
    name,
    value = "on",
    id,
    inputRef,
    className,
    ...rest
  } = props;

  const generatedId = React.useId();
  const labelId = `${generatedId}-label`;

  const showError = error != null && error !== "";
  const isInvalid = invalid || showError;

  // Untitled UI: disabled is a faded `opacity-50` (the brand FILL is preserved and
  // simply dimmed — disabled+checked stays brand, not a gray swap), matching every
  // other control. The checked rim uses brand-600 (the fill color) for a seamless edge.
  const boxState = cn(
    "bg-bg",
    "data-[checked]:bg-bg-brand data-[indeterminate]:bg-bg-brand",
    "data-[checked]:border-border-brand-solid data-[indeterminate]:border-border-brand-solid",
    disabled
      ? "cursor-not-allowed opacity-50 data-[unchecked]:border-border data-[unchecked]:bg-bg-muted"
      : cn(
          "cursor-pointer",
          "data-[checked]:hover:bg-bg-brand-hover data-[indeterminate]:hover:bg-bg-brand-hover",
          isInvalid
            ? "border-border-error outline-ring-error"
            : cn(
                "border-border-strong",
                "data-[unchecked]:hover:border-border-brand data-[unchecked]:hover:bg-bg-brand-soft",
                "data-[unchecked]:active:bg-bg-brand-soft"
              )
        )
  );

  const labelTextCls = cn("font-sans text-sm font-medium", disabled ? "text-fg-disabled" : "text-fg");
  const descCls = cn("block font-sans text-sm font-normal", disabled ? "text-fg-disabled" : "text-fg-muted");

  const control = (
    <BaseCheckbox.Root
      id={id}
      value={value}
      checked={checked}
      defaultChecked={defaultChecked}
      indeterminate={indeterminate}
      required={required}
      inputRef={inputRef}
      onCheckedChange={onCheckedChange ? (next, details) => onCheckedChange(next, details.event) : undefined}
      aria-labelledby={label != null ? labelId : undefined}
      {...rest}
      className={cn(BOX_BASE, BOX_SIZE[size], boxState)}
    >
      <BaseCheckbox.Indicator className="inline-flex items-center justify-center">
        {indeterminate ? <DashGlyph className={ICON_SIZE[size]} /> : <CheckGlyph className={ICON_SIZE[size]} />}
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );

  let body: React.ReactNode;
  if (label != null) {
    // Single <label> wraps control + text so the whole row is clickable and the
    // hidden input is natively associated. `aria-labelledby` keeps the accessible
    // name to the label text only (the description is wired via aria-describedby).
    body = (
      <label className={cn("inline-flex items-start select-none", ROW_GAP[size], disabled ? "cursor-not-allowed" : "cursor-pointer")}>
        {control}
        <span className="flex flex-col gap-0.5">
          <span id={labelId} className={labelTextCls}>
            {label}
          </span>
          {description != null ? (
            <Field.Description render={<span />} className={descCls}>
              {description}
            </Field.Description>
          ) : null}
        </span>
      </label>
    );
  } else if (description != null) {
    body = (
      <div className={cn("inline-flex items-center", ROW_GAP[size])}>
        {control}
        <Field.Description render={<span />} className={descCls}>
          {description}
        </Field.Description>
      </div>
    );
  } else {
    body = control;
  }

  return (
    <Field.Root name={name} disabled={disabled} invalid={isInvalid} className={cn("flex flex-col gap-1.5", className)}>
      {body}
      {showError ? (
        <Field.Error match className="font-sans text-sm text-fg-error">
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  );
}
