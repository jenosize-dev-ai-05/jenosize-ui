import { mapOptions } from './chunk-7JBNLEJ7.js';
import { OptionRow } from './chunk-D7EE5GWU.js';
import { useFieldValidity, FieldGroupFrame } from './chunk-VIKV25VP.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnNeedsName } from './chunk-SF3HCW4G.js';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup as RadioGroup$1 } from '@base-ui/react/radio-group';
import * as React from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

var RadioGroupContext = React.createContext({
  size: "md",
  invalid: false,
  disabled: false,
  bordered: false
});
var ORIENTATION = {
  // UUI RadioGroup root is `flex flex-col gap-4`; horizontal is our house addition.
  vertical: "flex flex-col gap-4",
  horizontal: "flex flex-row flex-wrap gap-x-6 gap-y-3"
};
var CONTROL_SIZE = {
  md: "h-4 w-4",
  lg: "h-5 w-5"
};
var INDICATOR_SIZE = {
  md: "h-1.5 w-1.5",
  lg: "h-2 w-2"
};
var CONTROL_BASE = "relative mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full ring-1 ring-inset bg-primary transition-colors duration-100 ease-linear outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 data-[checked]:bg-brand-solid";
function controlClasses(size, invalid, disabled) {
  return cn(
    CONTROL_BASE,
    CONTROL_SIZE[size],
    "data-[checked]:ring-brand-solid",
    // UUI has NO hover and NO active state on the control — the fill/rim change
    // only on selection (matching Checkbox / Switch).
    disabled ? cn("cursor-not-allowed opacity-50 data-[unchecked]:bg-tertiary", invalid ? "ring-error_subtle" : "ring-primary") : cn("cursor-pointer", invalid ? "ring-error_subtle outline-focus-ring-error" : "ring-primary")
  );
}
function RadioGroupItem(props) {
  const { value, label, hint, disabled = false, className, ...rest } = props;
  const ctx = React.useContext(RadioGroupContext);
  const isDisabled = ctx.disabled || disabled;
  const labelId = React.useId();
  const hintId = React.useId();
  const hasHint = hint != null && hint !== "";
  return /* @__PURE__ */ jsx(
    OptionRow,
    {
      scoped: true,
      size: ctx.size,
      bordered: ctx.bordered,
      disabled: isDisabled,
      label,
      hint,
      labelId,
      hintId,
      className,
      control: /* @__PURE__ */ jsx(
        Radio.Root,
        {
          value,
          disabled,
          "aria-labelledby": labelId,
          "aria-describedby": hasHint ? hintId : void 0,
          className: controlClasses(ctx.size, ctx.invalid, isDisabled),
          children: /* @__PURE__ */ jsx(
            Radio.Indicator,
            {
              keepMounted: true,
              className: cn(
                "rounded-full bg-fg-white opacity-0 transition-opacity duration-100 ease-linear data-[checked]:opacity-100",
                INDICATOR_SIZE[ctx.size]
              )
            }
          )
        }
      ),
      ...rest
    }
  );
}
RadioGroupItem.displayName = "RadioGroupItem";
function RadioGroupSectionLabel({ children }) {
  return /* @__PURE__ */ jsx("span", { className: "text-sm font-medium text-primary", children });
}
function RadioGroupRoot(props) {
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
  const contextValue = React.useMemo(() => ({ size, invalid: isInvalid, disabled, bordered }), [size, isInvalid, disabled, bordered]);
  return /* @__PURE__ */ jsx(
    FieldGroupFrame,
    {
      label,
      labelId,
      required,
      hideRequiredIndicator,
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      name,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsx(
        RadioGroup$1,
        {
          value,
          defaultValue,
          required,
          onValueChange: onValueChange ? (next, details) => onValueChange(next, details.event) : void 0,
          className: ORIENTATION[orientation],
          "aria-labelledby": hasLabel ? labelId : ariaLabelledby,
          ...rest,
          children: /* @__PURE__ */ jsx(RadioGroupContext.Provider, { value: contextValue, children: options ? mapOptions(options, {
            item: (o) => /* @__PURE__ */ jsx(RadioGroupItem, { value: o.value, label: o.label, hint: o.hint, disabled: o.disabled, className: o.className }, o.value),
            group: (groupLabel, groupChildren) => /* @__PURE__ */ jsxs("div", { role: "group", "aria-label": groupLabel, className: ORIENTATION[orientation], children: [
              /* @__PURE__ */ jsx(RadioGroupSectionLabel, { children: groupLabel }),
              groupChildren
            ] }, groupLabel)
          }) : null })
        }
      )
    }
  );
}
RadioGroupRoot.displayName = "RadioGroup";
var RadioGroup = RadioGroupRoot;

export { RadioGroup };
//# sourceMappingURL=chunk-IESEBPYA.js.map
//# sourceMappingURL=chunk-IESEBPYA.js.map