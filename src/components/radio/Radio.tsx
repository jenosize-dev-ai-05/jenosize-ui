import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { FieldGroupFrame, useFieldValidity } from "../field/field";
import { OptionRow } from "../field/option-row";
import { mapOptions } from "../field/options";

import type { Option, OptionList } from "../field/options";

/** `md` = 16px control (the default; UUI's `sm`) · `lg` = 20px control (UUI's
 *  `md`). There is no `sm` — see the NAMING note in `field/option-row.tsx`. */
export type RadioGroupSize = "md" | "lg";
export type RadioGroupOrientation = "vertical" | "horizontal";

/** A data-first option for `RadioGroup` `options` — the flat-props shape each
 *  `RadioGroup.Item` already takes. `label` is a **required string** (the item's
 *  accessible name), not the base's optional `ReactNode`. */
export interface RadioOption<V extends string = string> extends Option<V> {
  /** Primary text; also the item's accessible name. */
  label: string;
  /** Optional secondary text rendered under the label. */
  hint?: string;
  /** Layout/spacing only for this item's row (margin, width, flex/grid placement),
   *  merged via `cn()`. Never restyles internals. */
  className?: string;
}

export interface RadioGroupProps<V extends string = string> extends Omit<
  React.ComponentPropsWithoutRef<"div">,
  "defaultValue" | "onChange" | "dir" | "color" | "children"
> {
  /** Controlled selected value. **Checked against `options`** — `V` is inferred from the values you
   *  passed there, so a typo is a compile error instead of a group that silently renders nothing
   *  selected. `NoInfer` keeps this prop out of inference so the union can't widen to admit the typo.
   *  A widened `options` annotation leaves `V = string` (unchanged behaviour).
   *  See `docs/type-safety-policy.md`. */
  value?: NoInfer<V>;
  /** Initial selected value (uncontrolled) — checked against `options` exactly like {@link value}. */
  defaultValue?: NoInfer<V>;
  /** Fires when the selection changes, with the new value and the native event. */
  onValueChange?: (value: V, event: Event) => void;
  /** Control + text scale (`md` = 16px, `lg` = 20px); inherited by every item. @default "md" */
  size?: RadioGroupSize;
  /** Stack items in a column or a wrapping row. @default "vertical" */
  orientation?: RadioGroupOrientation;
  /** Form field name for the emitted hidden input. */
  name?: string;
  /** Disables every item in the group. @default false */
  disabled?: boolean;
  /** Marks the group as required for form submission. @default false */
  required?: boolean;
  /** Visible label naming the whole group (`aria-labelledby`-associated). Omit and
   *  pass `aria-label`/`aria-labelledby` for a group with no visible heading. */
  label?: React.ReactNode;
  /** Suppress the visual required `*` while keeping `required` semantics. @default false */
  hideRequiredIndicator?: boolean;
  /** Help-circle tooltip after the group label (title line). */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip}. */
  tooltipDescription?: string;
  /** Helper text under the group; hidden while an error shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (rendered below, linked via `aria-describedby`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Render each item as a bordered card whose border turns brand when selected. @default false */
  bordered?: boolean;
  /** Whether the group column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the group with a width in `className`. @default true */
  fullWidth?: boolean;
  /** Data-first options — the canonical (and only) API: renders one radio per
   *  entry. Accepts a flat list or nested `{ label, options }` groups (a titled
   *  cluster). `RadioGroup` is flat-only (no compound parts). */
  options?: OptionList<RadioOption<V>>;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

/** Internal — `RadioGroup` is flat-only; radios are authored via the `options` prop. */
interface RadioGroupItemProps extends Omit<React.ComponentPropsWithoutRef<"label">, "color" | "onChange"> {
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
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

const INDICATOR_SIZE: Record<RadioGroupSize, string> = {
  md: "h-1.5 w-1.5",
  lg: "h-2 w-2",
};

// The whole item — control-to-text gap, text-column gap, and both label + hint
// text sizes — scales with the group size (md→text-sm, lg→text-md). Shared with
// Switch / Checkbox via `field/option-row` (OPTION_ROW_GAP + ControlText).

// Untitled UI OUTSET focus: a true CSS outline (2px brand at a 2px transparent
// offset) — never clipped — matching button/checkbox/switch. The resting edge is an
// inset `ring-1` (not a layout `border`) so the declared control size stays exact and
// the focus outline replaces nothing; the checked rim reuses brand-600 (the fill
// color) for a seamless edge; disabled is a faded opacity-50. `mt-0.5` + the row's
// `items-start` top-aligns the control to the label cap height (UUI `RadioButtonBase`).
const CONTROL_BASE =
  "relative mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full ring-1 ring-inset bg-primary " +
  "transition-colors duration-100 ease-linear outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "data-[checked]:bg-brand-solid";

function controlClasses(size: RadioGroupSize, invalid: boolean, disabled: boolean): string {
  return cn(
    CONTROL_BASE,
    CONTROL_SIZE[size],
    "data-[checked]:ring-brand-solid",
    // UUI has NO hover and NO active state on the control — the fill/rim change
    // only on selection (matching Checkbox / Switch).
    disabled
      ? cn("cursor-not-allowed opacity-50 data-[unchecked]:bg-tertiary", invalid ? "ring-error_subtle" : "ring-primary")
      : cn("cursor-pointer", invalid ? "ring-error_subtle outline-focus-ring-error" : "ring-primary")
  );
}

function RadioGroupItem(props: RadioGroupItemProps) {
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
      // A radio item is ALWAYS one of N controls inside the group's one `Field.Root`, so it
      // always needs its own labelable scope or the options share a DOM id.
      scoped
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
              "rounded-full bg-fg-white opacity-0 transition-opacity duration-100 ease-linear data-[checked]:opacity-100",
              INDICATOR_SIZE[ctx.size]
            )}
          />
        </Radio.Root>
      }
      {...rest}
    />
  );
}

RadioGroupItem.displayName = "RadioGroupItem";

/** Titled cluster heading for grouped `options` — a non-interactive section label
 *  (bounded: plain string, no arbitrary node). */
function RadioGroupSectionLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium text-primary">{children}</span>;
}

function RadioGroupRoot<V extends string = string>(props: RadioGroupProps<V>) {
  const {
    value,
    defaultValue,
    onValueChange,
    size = "md",
    orientation = "vertical",
    name,
    disabled = false,
    required = false,
    label,
    hideRequiredIndicator = false,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    bordered = false,
    fullWidth = true,
    options,
    className,
    "aria-labelledby": ariaLabelledby,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const reactId = React.useId();
  const labelId = `${reactId}-label`;
  const hasLabel = label != null && label !== "";

  warnNeedsName("RadioGroup", hasLabel || ariaLabelledby != null || "aria-label" in rest);

  const contextValue = React.useMemo<RadioGroupContextValue>(() => ({ size, invalid: isInvalid, disabled, bordered }), [size, isInvalid, disabled, bordered]);

  return (
    <FieldGroupFrame
      label={label}
      labelId={labelId}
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
      <BaseRadioGroup
        value={value}
        defaultValue={defaultValue}
        required={required}
        // Base UI hands back a plain `string`; at runtime it is always one of the values we rendered
        // from `options`, which is precisely what `V` denotes. Asserted ONCE here so the public
        // callback can hand the caller the narrow union instead of `string`.
        onValueChange={onValueChange ? (next: string, details: BaseRadioGroup.ChangeEventDetails) => onValueChange(next as V, details.event) : undefined}
        className={ORIENTATION[orientation]}
        aria-labelledby={hasLabel ? labelId : ariaLabelledby}
        {...rest}
      >
        <RadioGroupContext.Provider value={contextValue}>
          {options
            ? mapOptions(options, {
                item: (o) => <RadioGroupItem key={o.value} value={o.value} label={o.label} hint={o.hint} disabled={o.disabled} className={o.className} />,
                group: (groupLabel, groupChildren) => (
                  <div key={groupLabel} role="group" aria-label={groupLabel} className={ORIENTATION[orientation]}>
                    <RadioGroupSectionLabel>{groupLabel}</RadioGroupSectionLabel>
                    {groupChildren}
                  </div>
                ),
              })
            : null}
        </RadioGroupContext.Provider>
      </BaseRadioGroup>
    </FieldGroupFrame>
  );
}

RadioGroupRoot.displayName = "RadioGroup";

/** Data-first, flat-only (AGENTS §11 / docs/api-policy.md): `<RadioGroup options=… />`
 *  renders the whole radio set from data. No public compound parts. */
export const RadioGroup = RadioGroupRoot;
