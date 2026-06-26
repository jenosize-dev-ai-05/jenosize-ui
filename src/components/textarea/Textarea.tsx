import * as React from "react";
import { Field } from "@base-ui/react/field";
import { cn } from "../../lib/cn";

export type TextareaSize = "sm" | "md" | "lg";
export type TextareaResize = "none" | "vertical";

export interface TextareaProps
  extends Omit<
    React.ComponentPropsWithoutRef<"textarea">,
    "rows" | "size" | "style"
  > {
  /** Padding/text/radius and the fixed visible row count. @default "md" */
  size?: TextareaSize;
  /** Stretch to `w-full` of the container. @default false */
  fullWidth?: boolean;
  /** Visible label (`Field.Label`), auto-associated with the control. */
  label?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Grow to fit content; removes the manual resize handle (forces `resize="none"`). @default false */
  autoResize?: boolean;
  /** Manual resize affordance. Ignored when `autoResize` is `true`. @default "vertical" */
  resize?: TextareaResize;
}

const SIZE: Record<TextareaSize, string> = {
  sm: "px-3 py-2 text-sm rounded-md",
  md: "px-3.5 py-2.5 text-sm rounded-md",
  lg: "px-4 py-3 text-md rounded-lg",
};

const ROWS: Record<TextareaSize, number> = {
  sm: 3,
  md: 4,
  lg: 5,
};

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

type TextareaInputHandler = NonNullable<
  React.ComponentPropsWithoutRef<"textarea">["onInput"]
>;
type TextareaInputEvent = Parameters<TextareaInputHandler>[0];

export function Textarea(props: TextareaProps) {
  const {
    size = "md",
    fullWidth = false,
    label,
    hint,
    invalid = false,
    error,
    autoResize = false,
    resize = "vertical",
    disabled = false,
    required = false,
    readOnly = false,
    name,
    id,
    className,
    onInput,
    ...rest
  } = props;

  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  const isInvalid = invalid || (error != null && error !== "");
  const showError = error != null && error !== "";

  if (
    typeof process !== "undefined" &&
    process.env.NODE_ENV !== "production" &&
    !label &&
    !("aria-label" in rest) &&
    !("aria-labelledby" in rest)
  ) {
    console.warn(
      "[jenosizeui] <Textarea> without a `label` requires an `aria-label` (or `aria-labelledby`).",
    );
  }

  const resizeToFit = React.useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  // Recompute on mount and whenever a controlled value changes.
  const controlledValue = (rest as { value?: unknown }).value;
  useIsomorphicLayoutEffect(() => {
    if (autoResize) resizeToFit();
  }, [autoResize, resizeToFit, controlledValue]);

  const handleInput = React.useCallback(
    (event: TextareaInputEvent) => {
      if (autoResize) resizeToFit();
      onInput?.(event);
    },
    [autoResize, resizeToFit, onInput],
  );

  const resizeClass =
    autoResize || resize === "none" ? "resize-none" : "resize-y";

  const control = cn(
    "w-full font-sans bg-bg text-fg border shadow-xs outline-none transition-colors",
    "placeholder:text-fg-subtle",
    "focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-bg",
    SIZE[size],
    resizeClass,
    disabled
      ? "bg-bg-muted text-fg-disabled border-border cursor-not-allowed resize-none placeholder:text-fg-disabled"
      : isInvalid
        ? "border-border-error focus-visible:ring-ring-error"
        : readOnly
          ? "border-border focus-visible:ring-ring"
          : "border-border hover:border-border-strong focus-visible:ring-ring focus-visible:border-border-brand",
  );

  return (
    <Field.Root
      name={name}
      disabled={disabled}
      invalid={isInvalid}
      className={cn(
        "flex flex-col gap-1.5",
        fullWidth ? "w-full" : "w-auto",
        className,
      )}
    >
      {label ? (
        <Field.Label className="font-sans text-sm font-medium text-fg">
          {label}
        </Field.Label>
      ) : null}

      <Field.Control
        id={id}
        required={required}
        readOnly={readOnly}
        className={control}
        render={
          <textarea
            ref={textareaRef}
            rows={ROWS[size]}
            onInput={handleInput}
            {...rest}
          />
        }
      />

      {hint && !showError ? (
        <Field.Description className="font-sans text-xs text-fg-muted">
          {hint}
        </Field.Description>
      ) : null}

      {showError ? (
        <Field.Error match className="font-sans text-xs text-fg-error">
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  );
}
