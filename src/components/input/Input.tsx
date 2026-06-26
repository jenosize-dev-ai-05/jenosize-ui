import * as React from "react";
import { Field } from "@base-ui/react/field";
import { cn } from "../../lib/cn";

export type InputSize = "sm" | "md" | "lg";

export interface InputProps
  extends Omit<
    React.ComponentPropsWithoutRef<"input">,
    "size" | "prefix" | "value" | "defaultValue"
  > {
  /** Control height/padding/text/icon size. @default "md" */
  size?: InputSize;
  /** Stretch to `w-full` of the container. @default false */
  fullWidth?: boolean;
  /** Native input type (fixed allow-list). `"password"` adds a reveal toggle. @default "text" */
  type?: "text" | "email" | "password" | "number";
  /** Visible label (`Field.Label`), auto-associated with the control. */
  label?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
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
  value?: string | number;
  defaultValue?: string | number;
}

const SIZE: Record<InputSize, string> = {
  sm: "h-9 px-3 gap-2 text-sm rounded-md [&_svg]:size-4",
  md: "h-10 px-3.5 gap-2 text-sm rounded-md [&_svg]:size-5",
  lg: "h-11 px-4 gap-2 text-md rounded-lg [&_svg]:size-5",
};

function EyeIcon({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off ? <line x1="3" y1="3" x2="21" y2="21" /> : null}
    </svg>
  );
}

function Affix({ children }: { children: React.ReactNode }) {
  return <span aria-hidden="true" className="inline-flex shrink-0 text-fg-subtle">{children}</span>;
}

export function Input(props: InputProps) {
  const {
    size = "md",
    fullWidth = false,
    type = "text",
    label,
    hint,
    invalid = false,
    error,
    leadingIcon,
    trailingIcon,
    prefix,
    suffix,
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
  const isInvalid = invalid || error != null;
  const showError = error != null && error !== "";

  const wrapper = cn(
    "flex items-center w-full font-sans bg-bg text-fg border shadow-xs transition-colors",
    "focus-within:ring-2 focus-within:ring-offset-0",
    SIZE[size],
    isInvalid
      ? "border-border-error focus-within:ring-ring-error"
      : "border-border-strong focus-within:ring-ring focus-within:border-border-brand",
    disabled && "bg-bg-muted text-fg-disabled cursor-not-allowed",
  );

  return (
    <Field.Root
      name={name}
      disabled={disabled}
      invalid={isInvalid}
      className={cn("flex flex-col gap-1.5", fullWidth ? "w-full" : "w-auto", className)}
    >
      {label ? (
        <Field.Label className="font-sans text-sm font-medium text-fg">{label}</Field.Label>
      ) : null}

      <div className={wrapper}>
        {leadingIcon ? <Affix>{leadingIcon}</Affix> : prefix ? <Affix>{prefix}</Affix> : null}

        <Field.Control
          id={id}
          type={controlType}
          required={required}
          className={cn(
            "min-w-0 flex-1 bg-transparent outline-none",
            "placeholder:text-fg-subtle disabled:cursor-not-allowed",
          )}
          {...rest}
        />

        {isPassword ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? "Hide password" : "Show password"}
            className="inline-flex shrink-0 text-fg-subtle hover:text-fg outline-none focus-visible:text-fg"
          >
            <EyeIcon off={revealed} />
          </button>
        ) : trailingIcon ? (
          <Affix>{trailingIcon}</Affix>
        ) : suffix ? (
          <Affix>{suffix}</Affix>
        ) : null}
      </div>

      {hint && !showError ? (
        <Field.Description className="font-sans text-sm text-fg-muted">{hint}</Field.Description>
      ) : null}

      {showError ? (
        <Field.Error match className="font-sans text-sm text-fg-error">
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  );
}
