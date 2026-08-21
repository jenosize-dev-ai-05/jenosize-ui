import { TooltipExport } from './chunk-KTWTYK5U.js';
import { CircleHelpIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZJIY642R.js';
import { Field } from '@base-ui/react/field';
import 'react';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';

// src/components/field/control-size.ts
var CONTROL_TEXT = {
  sm: "text-sm",
  md: "text-md",
  lg: "text-md"
};
var CONTROL_ICON = {
  sm: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  md: "[&_svg]:size-5",
  lg: "[&_svg]:size-5"
};
var SLOT_ICON = {
  sm: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  md: "[&>svg]:size-5",
  lg: "[&>svg]:size-5"
};
var CONTROL_RADIUS = "rounded-lg";
var HINT_TEXT = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-sm"
};
var BAR_PX = {
  sm: "px-3",
  md: "px-3",
  lg: "px-3.5"
};
var BAR_SIZE = {
  sm: `h-9 ${BAR_PX.sm} gap-1.5 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `h-10 ${BAR_PX.md} gap-2 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `h-11 ${BAR_PX.lg} gap-2 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`
};
var SHELL_SIZE = {
  sm: `min-h-9 ${BAR_PX.sm} gap-1.5 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `min-h-10 ${BAR_PX.md} gap-2 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `min-h-11 ${BAR_PX.lg} gap-2 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`
};
var LISTBOX_PX_SM = "pl-3 pr-2.5";

// src/components/field/labels.ts
var FIELD_LABELS = {
  /** Appended to a required control's accessible name, visually hidden. Leading comma included:
   *  it is a name FRAGMENT ("Email, required"), not a sentence. */
  required: ", required"
};
function useFieldValidity(invalid = false, error) {
  const showError = error != null && error !== "";
  return { isInvalid: invalid || showError, showError };
}
var FIELD_LABEL_CLASS = "flex items-center gap-0.5 text-sm font-medium text-secondary";
function LabelInner({ label, required, hideRequiredIndicator, isInvalid, tooltip, tooltipDescription }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    label,
    required && !hideRequiredIndicator ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: isInvalid ? "text-error-primary" : "text-brand-tertiary", children: "*" }) : null,
    tooltip ? /* @__PURE__ */ jsx(TooltipExport, { content: tooltip, description: tooltipDescription, side: "top", children: /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        disabled: false,
        "aria-label": tooltip,
        className: "flex cursor-pointer text-fg-quaternary transition-colors duration-200 outline-none hover:text-fg-quaternary_hover focus-visible:text-fg-quaternary_hover",
        children: /* @__PURE__ */ jsx(CircleHelpIcon, { className: "size-4" })
      }
    ) }) : null
  ] });
}
function FieldMessages({ hint, error, showError, size, hintId, errorId }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    hint && !showError ? /* @__PURE__ */ jsx(Field.Description, { id: hintId, render: /* @__PURE__ */ jsx("div", {}), className: cn("text-tertiary", HINT_TEXT[size]), children: hint }) : null,
    showError ? /* @__PURE__ */ jsx(Field.Error, { id: errorId, match: true, className: cn("text-error-primary", HINT_TEXT[size]), children: error }) : null
  ] });
}
function FieldFrame(props) {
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
    children
  } = props;
  return /* @__PURE__ */ jsxs(Field.Root, { name, disabled, invalid: isInvalid, className: cn("flex flex-col gap-1.5", fullWidth ? "w-full" : "w-auto", className), children: [
    label ? /* @__PURE__ */ jsx(Field.Label, { id: labelId, className: FIELD_LABEL_CLASS, children: /* @__PURE__ */ jsx(
      LabelInner,
      {
        label,
        required,
        hideRequiredIndicator,
        isInvalid,
        tooltip,
        tooltipDescription
      }
    ) }) : null,
    children,
    /* @__PURE__ */ jsx(FieldMessages, { hint, error, showError, size, hintId: messageId?.hint, errorId: messageId?.error })
  ] });
}
function FieldGroupFrame(props) {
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
    children
  } = props;
  const t = useLabels("field", FIELD_LABELS, void 0);
  return /* @__PURE__ */ jsxs(Field.Root, { name, disabled, invalid: isInvalid, className: cn("flex flex-col gap-1.5", fullWidth ? "w-full" : "w-auto", className), children: [
    label ? /* @__PURE__ */ jsxs("span", { id: labelId, className: FIELD_LABEL_CLASS, children: [
      /* @__PURE__ */ jsx(
        LabelInner,
        {
          label,
          required,
          hideRequiredIndicator,
          isInvalid,
          tooltip,
          tooltipDescription
        }
      ),
      required && announceRequired ? /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.required }) : null
    ] }) : null,
    children,
    /* @__PURE__ */ jsx(FieldMessages, { hint, error, showError, size })
  ] });
}

export { BAR_SIZE, CONTROL_ICON, CONTROL_RADIUS, CONTROL_TEXT, FIELD_LABEL_CLASS, FieldFrame, FieldGroupFrame, LISTBOX_PX_SM, SHELL_SIZE, SLOT_ICON, useFieldValidity };
//# sourceMappingURL=chunk-VIKV25VP.js.map
//# sourceMappingURL=chunk-VIKV25VP.js.map