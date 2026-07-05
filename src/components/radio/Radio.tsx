import { Field } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useFieldValidity } from "../field/field";
import { OptionRow } from "../field/option-row";

import type { Option } from "../field/options";

export type RadioGroupSize = "sm" | "md";
export type RadioGroupOrientation = "vertical" | "horizontal";

/** A data-first option for `RadioGroup` `options` — the flat-props shape each
 *  `RadioGroup.Item` already takes. `label` is a **required string** (the item's
 *  accessible name), not the base's optional `ReactNode`. */
export interface RadioOption extends Option {
  /** Primary text; also the item's accessible name. */
  label: string;
  /** Optional secondary text rendered under the label. */
  hint?: string;
}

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
  /** Render each item as a bordered card whose border turns brand when selected. @default false */
  bordered?: boolean;
  /** Data-first options — renders one `RadioGroup.Item` per entry. The canonical
   *  API; `children` (raw `RadioGroup.Item`s) still work and render after them. */
  options?: RadioOption[];
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
  /** One or more `RadioGroup.Item` (escape hatch — prefer `options`). */
  children?: React.ReactNode;
}

export interface RadioGroupItemProps extends Omit<React.ComponentPropsWithoutRef<"label">, "color" | "onChange"> {
  /** Unique value submitted when this item is selected. */
  value: string;
  /** Primary text; also the item's accessible name. */
  label: string;
  /** Optional secondary text rendered under the label. */
  hint?: string;
  /** Disables this single item. @default false */
  disabled?: boolean;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

interface RadioGroupContextValue {
  size: RadioGroupSize;
  invalid: boolean;
  disabled: boolean;
  bordered: boolean;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue>({
  size: "md",
  invalid: false,
  disabled: false,
  bordered: false,
});

const ORIENTATION: Record<RadioGroupOrientation, string> = {
  // UUI RadioGroup root is `flex flex-col gap-4`; horizontal is our house addition.
  vertical: "flex flex-col gap-4",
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

// The whole item — control-to-text gap, text-column gap, and both label + hint
// text sizes — scales with the group size (sm→text-sm, md→text-md). Shared with
// Switch / Checkbox via `field/option-row` (OPTION_ROW_GAP + ControlText).

// Untitled UI OUTSET focus: a true CSS outline (2px brand at a 2px transparent
// offset) — never clipped — matching button/checkbox/switch. The resting edge is an
// inset `ring-1` (not a layout `border`) so the declared control size stays exact and
// the focus outline replaces nothing; the checked rim reuses brand-600 (the fill
// color) for a seamless edge; disabled is a faded opacity-50. `mt-0.5` + the row's
// `items-start` top-aligns the control to the label cap height (UUI `RadioButtonBase`).
const CONTROL_BASE =
  "relative mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full ring-1 ring-inset bg-bg " +
  "transition-colors duration-100 ease-linear outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "data-[checked]:bg-bg-brand";

function controlClasses(size: RadioGroupSize, invalid: boolean, disabled: boolean): string {
  return cn(
    CONTROL_BASE,
    CONTROL_SIZE[size],
    "data-[checked]:ring-border-brand-solid",
    // UUI has NO hover and NO active state on the control — the fill/rim change
    // only on selection (matching Checkbox / Switch).
    disabled
      ? cn("cursor-not-allowed opacity-50 data-[unchecked]:bg-bg-muted", invalid ? "ring-border-error" : "ring-border-strong")
      : cn("cursor-pointer", invalid ? "ring-border-error outline-ring-error" : "ring-border-strong")
  );
}

export function RadioGroupItem(props: RadioGroupItemProps) {
  const { value, label, hint, disabled = false, className, ...rest } = props;

  const ctx = React.useContext(RadioGroupContext);
  const isDisabled = ctx.disabled || disabled;

  const labelId = React.useId();
  const hintId = React.useId();
  const hasHint = hint != null && hint !== "";

  // UUI fades only the control on disabled (opacity-50); the label/hint text keep
  // their resting colors — label `text-secondary`, hint `text-tertiary`.
  return (
    <OptionRow
      size={ctx.size}
      bordered={ctx.bordered}
      disabled={isDisabled}
      label={label}
      hint={hint}
      labelId={labelId}
      hintId={hintId}
      className={className}
      control={
        <Radio.Root
          value={value}
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={hasHint ? hintId : undefined}
          className={controlClasses(ctx.size, ctx.invalid, isDisabled)}
        >
          {/* UUI keeps the dot ALWAYS mounted and toggles opacity (100ms linear,
              the same transition family as the box's transition-colors). */}
          <Radio.Indicator
            keepMounted
            className={cn(
              "rounded-full bg-fg-on-brand opacity-0 transition-opacity duration-100 ease-linear data-[checked]:opacity-100",
              INDICATOR_SIZE[ctx.size]
            )}
          />
        </Radio.Root>
      }
      {...rest}
    />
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
    bordered = false,
    options,
    className,
    children,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !("aria-label" in rest) && !("aria-labelledby" in rest)) {
    console.warn("[jenosizeui] <RadioGroup> needs an accessible name — pass `aria-label` or `aria-labelledby`.");
  }

  const contextValue = React.useMemo<RadioGroupContextValue>(() => ({ size, invalid: isInvalid, disabled, bordered }), [size, isInvalid, disabled, bordered]);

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
        <RadioGroupContext.Provider value={contextValue}>
          {options?.map((o) => (
            <RadioGroupItem key={o.value} value={o.value} label={o.label} hint={o.hint} disabled={o.disabled} />
          ))}
          {children}
        </RadioGroupContext.Provider>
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
