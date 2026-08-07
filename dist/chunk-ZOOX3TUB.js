import { OptionRow } from './chunk-GTHJWR3Q.js';
import { useFieldValidity, FieldGroupFrame } from './chunk-J2BCKBHC.js';
import { MinusIcon, CheckIcon } from './chunk-24TO7E32.js';
import { devWarn, warnNeedsName } from './chunk-GCVA3OIV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { CheckboxGroup as CheckboxGroup$1 } from '@base-ui/react/checkbox-group';
import * as React3 from 'react';
import { Checkbox as Checkbox$1 } from '@base-ui/react/checkbox';
import { Field } from '@base-ui/react/field';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';

var CheckboxGroupStyleContext = React3.createContext({
  inGroup: false,
  disabled: false,
  invalid: false,
  bordered: false
});
var BOX_SIZE = {
  md: "size-4 rounded-sm",
  lg: "size-5 rounded-md"
};
var CHECK_SIZE = {
  md: "size-3",
  lg: "size-3.5"
};
var DASH_SIZE = {
  md: "h-3 w-2.5",
  lg: "size-3.5"
};
var BOX_BASE = "group/box relative inline-flex shrink-0 items-center justify-center ring-1 ring-inset text-fg-white transition-colors duration-100 ease-linear select-none outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var GLYPH_BASE = "pointer-events-none absolute opacity-0 transition-opacity duration-100 ease-linear";
function Checkbox(props) {
  const {
    size: sizeProp,
    label,
    hint,
    checked,
    defaultChecked,
    indeterminate = false,
    onCheckedChange,
    disabled: disabledProp = false,
    required = false,
    invalid = false,
    error,
    bordered: borderedProp,
    name,
    value: valueProp,
    parent = false,
    id,
    inputRef,
    className,
    ...rest
  } = props;
  const groupCtx = React3.useContext(CheckboxGroupStyleContext);
  const size = sizeProp ?? groupCtx.size ?? "md";
  const disabled = disabledProp || groupCtx.disabled;
  const bordered = borderedProp ?? groupCtx.bordered;
  const value = valueProp ?? (groupCtx.inGroup ? void 0 : "on");
  if (groupCtx.inGroup && !parent && value == null && name == null) {
    devWarn("A <Checkbox> inside a <CheckboxGroup> needs a `value` (its identity in the group's value array).");
  }
  const generatedId = React3.useId();
  const labelId = `${generatedId}-label`;
  const hintId = `${generatedId}-hint`;
  const { isInvalid, showError } = useFieldValidity(invalid || groupCtx.invalid, error);
  const hasText = label != null || hint != null;
  const boxState = cn(
    "bg-primary",
    "data-[checked]:bg-brand-solid data-[indeterminate]:bg-brand-solid",
    "data-[checked]:ring-brand-solid data-[indeterminate]:ring-brand-solid",
    disabled ? "cursor-not-allowed opacity-50 ring-primary data-[unchecked]:bg-tertiary" : isInvalid ? "cursor-pointer ring-error_subtle outline-focus-ring-error" : "cursor-pointer ring-primary"
  );
  const control = /* @__PURE__ */ jsxs(
    Checkbox$1.Root,
    {
      id,
      value,
      checked,
      defaultChecked,
      indeterminate,
      required,
      parent,
      inputRef,
      onCheckedChange: onCheckedChange ? (next, details) => onCheckedChange(next, details.event) : void 0,
      "aria-labelledby": label != null ? labelId : void 0,
      "aria-describedby": hint != null ? hintId : void 0,
      ...rest,
      className: cn(BOX_BASE, BOX_SIZE[size], boxState, hasText && "mt-0.5"),
      children: [
        /* @__PURE__ */ jsx(MinusIcon, { className: cn(GLYPH_BASE, "group-data-[indeterminate]/box:opacity-100", DASH_SIZE[size]) }),
        /* @__PURE__ */ jsx(CheckIcon, { className: cn(GLYPH_BASE, "group-data-[checked]/box:opacity-100", CHECK_SIZE[size]) })
      ]
    }
  );
  const body = hasText || bordered ? /* @__PURE__ */ jsx(OptionRow, { size, bordered, disabled, label, hint, labelId, hintId, control }) : control;
  return /* @__PURE__ */ jsxs(Field.Root, { name, disabled, invalid: isInvalid, className: cn("flex flex-col gap-1.5", className), children: [
    body,
    showError ? /* @__PURE__ */ jsx(Field.Error, { match: true, className: "text-sm text-error-primary", children: error }) : null
  ] });
}
var ORIENTATION = {
  // Mirrors RadioGroup — UUI's option-group rhythm; horizontal is our house addition.
  vertical: "flex flex-col gap-4",
  horizontal: "flex flex-row flex-wrap gap-x-6 gap-y-3"
};
var SELECT_ALL_INDENT = {
  md: "pl-6",
  lg: "pl-8"
};
function CheckboxGroup(props) {
  const {
    value,
    defaultValue,
    onValueChange,
    options,
    selectAllLabel,
    allValues,
    size = "md",
    orientation = "vertical",
    disabled = false,
    label,
    required = false,
    hideRequiredIndicator = false,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    bordered = false,
    fullWidth = true,
    className,
    children,
    "aria-labelledby": ariaLabelledby,
    ...rest
  } = props;
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const reactId = React3.useId();
  const labelId = `${reactId}-label`;
  const hasLabel = label != null && label !== "";
  warnNeedsName("CheckboxGroup", hasLabel || ariaLabelledby != null || "aria-label" in rest);
  const computedAllValues = React3.useMemo(() => allValues ?? options?.map((o) => o.value), [allValues, options]);
  const contextValue = React3.useMemo(
    () => ({ inGroup: true, size, disabled, invalid: isInvalid, bordered }),
    [size, disabled, isInvalid, bordered]
  );
  const items = /* @__PURE__ */ jsxs(Fragment, { children: [
    options?.map((o) => /* @__PURE__ */ jsx(Checkbox, { value: o.value, label: o.label, hint: o.hint, disabled: o.disabled }, o.value)),
    children
  ] });
  return /* @__PURE__ */ jsx(
    FieldGroupFrame,
    {
      label,
      labelId,
      required,
      announceRequired: true,
      hideRequiredIndicator,
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsx(
        CheckboxGroup$1,
        {
          value,
          defaultValue,
          allValues: computedAllValues,
          disabled,
          onValueChange: onValueChange ? (next, details) => onValueChange(next, details.event) : void 0,
          className: ORIENTATION[orientation],
          "aria-labelledby": hasLabel ? labelId : ariaLabelledby,
          ...rest,
          children: /* @__PURE__ */ jsx(CheckboxGroupStyleContext.Provider, { value: contextValue, children: selectAllLabel != null ? /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(Checkbox, { parent: true, label: selectAllLabel }),
            /* @__PURE__ */ jsx("div", { className: cn(ORIENTATION[orientation], SELECT_ALL_INDENT[size]), children: items })
          ] }) : items })
        }
      )
    }
  );
}
CheckboxGroup.displayName = "CheckboxGroup";

export { Checkbox, CheckboxGroup };
//# sourceMappingURL=chunk-ZOOX3TUB.js.map
//# sourceMappingURL=chunk-ZOOX3TUB.js.map