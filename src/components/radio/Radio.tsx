import { Field } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import * as React from "react";

import { cn } from "../../lib/cn";

export type RadioGroupSize = "sm" | "md";
export type RadioGroupOrientation = "vertical" | "horizontal";

export interface RadioGroupProps extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir" | "color"> {
  /** Controlled selected value. */
  value?: string;
  /** Initial selected value (uncontrolled). */
  defaultValue?: string;
  /** Fires when the selection changes, with the new value and the native event. */
  onValueChange?: (value: string, event: Event) => void;
  /** Control + text scale; inherited by every item. @default "md" */
  size?: RadioGroupSize;
  /** Stack items in a column or a wrapping row. @default "vertical" */
  orientation?: RadioGroupOrientation;
  /** Form field name for the emitted hidden input. */
  name?: string;
  /** Disables every item in the group. @default false */
  disabled?: boolean;
  /** Marks the group as required for form submission. @default false */
  required?: boolean;
  /** Error state: red border + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (rendered below, linked via `aria-describedby`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
  /** One or more `RadioGroup.Item`. */
  children?: React.ReactNode;
}

export interface RadioGroupItemProps extends Omit<React.ComponentPropsWithoutRef<"label">, "color" | "onChange"> {
  /** Unique value submitted when this item is selected. */
  value: string;
  /** Primary text; also the item's accessible name. */
  label: string;
  /** Optional secondary text rendered under the label. */
  description?: string;
  /** Disables this single item. @default false */
  disabled?: boolean;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

interface RadioGroupContextValue {
  size: RadioGroupSize;
  invalid: boolean;
  disabled: boolean;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue>({
  size: "md",
  invalid: false,
  disabled: false,
});

const ORIENTATION: Record<RadioGroupOrientation, string> = {
  vertical: "flex flex-col gap-3",
  horizontal: "flex flex-row flex-wrap gap-x-6 gap-y-3",
};

const CONTROL_SIZE: Record<RadioGroupSize, string> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
};

const INDICATOR_SIZE: Record<RadioGroupSize, string> = {
  sm: "h-1.5 w-1.5",
  md: "h-2 w-2",
};

const DESC_SIZE: Record<RadioGroupSize, string> = {
  sm: "text-xs",
  md: "text-sm",
};

// Untitled UI OUTSET focus: a true CSS outline (2px brand at a 2px transparent
// offset) — never clipped — matching button/checkbox/switch. The checked rim uses
// brand-600 (the fill color) for a seamless edge; disabled is a faded opacity-50.
const CONTROL_BASE =
  "relative inline-flex shrink-0 items-center justify-center rounded-full border bg-bg " +
  "transition-colors outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "data-[checked]:bg-bg-brand";

function controlClasses(size: RadioGroupSize, invalid: boolean, disabled: boolean): string {
  return cn(
    CONTROL_BASE,
    CONTROL_SIZE[size],
    "data-[checked]:border-border-brand-solid",
    disabled
      ? cn(
          "cursor-not-allowed opacity-50 data-[unchecked]:bg-bg-muted",
          invalid ? "border-border-error" : "border-border-strong data-[unchecked]:border-border"
        )
      : cn(
          "cursor-pointer",
          // hover
          "data-[checked]:hover:bg-bg-brand-hover data-[unchecked]:hover:bg-bg-brand-soft",
          // active (pressing)
          "data-[checked]:active:bg-bg-brand-hover data-[unchecked]:active:bg-bg-brand-soft",
          invalid ? "border-border-error outline-ring-error" : cn("border-border-strong", "data-[unchecked]:hover:border-border-brand")
        )
  );
}

export function RadioGroupItem(props: RadioGroupItemProps) {
  const { value, label, description, disabled = false, className, ...rest } = props;

  const ctx = React.useContext(RadioGroupContext);
  const isDisabled = ctx.disabled || disabled;

  const labelId = React.useId();
  const descId = React.useId();
  const hasDescription = description != null && description !== "";

  return (
    <label
      className={cn("inline-flex gap-2", hasDescription ? "items-start" : "items-center", isDisabled ? "cursor-not-allowed" : "cursor-pointer", className)}
      {...rest}
    >
      <Radio.Root
        value={value}
        disabled={disabled}
        aria-labelledby={labelId}
        aria-describedby={hasDescription ? descId : undefined}
        className={controlClasses(ctx.size, ctx.invalid, isDisabled)}
      >
        <Radio.Indicator className={cn("rounded-full bg-fg-on-brand", INDICATOR_SIZE[ctx.size])} />
      </Radio.Root>

      <span className="flex flex-col">
        <span id={labelId} className={cn("font-sans text-sm font-medium", isDisabled ? "text-fg-disabled" : "text-fg")}>
          {label}
        </span>
        {hasDescription ? (
          <span id={descId} className={cn("font-sans font-normal", DESC_SIZE[ctx.size], isDisabled ? "text-fg-disabled" : "text-fg-muted")}>
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

RadioGroupItem.displayName = "RadioGroup.Item";

function RadioGroupRoot(props: RadioGroupProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    size = "md",
    orientation = "vertical",
    name,
    disabled = false,
    required = false,
    invalid = false,
    error,
    className,
    children,
    ...rest
  } = props;

  const showError = error != null && error !== "";
  const isInvalid = invalid || showError;

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !("aria-label" in rest) && !("aria-labelledby" in rest)) {
    console.warn("[jenosizeui] <RadioGroup> needs an accessible name — pass `aria-label` or `aria-labelledby`.");
  }

  const contextValue = React.useMemo<RadioGroupContextValue>(() => ({ size, invalid: isInvalid, disabled }), [size, isInvalid, disabled]);

  return (
    <Field.Root name={name} disabled={disabled} invalid={isInvalid} className={cn("flex flex-col gap-1.5", className)}>
      <BaseRadioGroup
        value={value}
        defaultValue={defaultValue}
        required={required}
        onValueChange={onValueChange ? (next: string, details: BaseRadioGroup.ChangeEventDetails) => onValueChange(next, details.event) : undefined}
        className={ORIENTATION[orientation]}
        {...rest}
      >
        <RadioGroupContext.Provider value={contextValue}>{children}</RadioGroupContext.Provider>
      </BaseRadioGroup>

      {showError ? (
        <Field.Error match className="font-sans text-sm text-fg-error">
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  );
}

RadioGroupRoot.displayName = "RadioGroup";

export const RadioGroup = Object.assign(RadioGroupRoot, {
  Item: RadioGroupItem,
});
