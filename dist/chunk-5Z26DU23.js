import { useControlScrollFade } from './chunk-7EUAMHMU.js';
import { FieldShell } from './chunk-A36W77MQ.js';
import { useFieldValidity, FieldFrame } from './chunk-HB6UA6EF.js';
import { PlusIcon, ChevronUpIcon, ChevronDownIcon, MinusIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnPositiveNumber } from './chunk-SF3HCW4G.js';
import { NumberField } from '@base-ui/react/number-field';
import 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

// src/components/number-input/labels.ts
var NUMBER_INPUT_LABELS = {
  decrease: "Decrease",
  increase: "Increase"
};
var STEP_GAP = { sm: "gap-3", md: "gap-3", lg: "gap-3.5" };
var STEP_BTN = "inline-flex shrink-0 cursor-pointer items-center justify-center self-stretch text-tertiary outline-none transition-colors duration-100 ease-linear enabled:hover:bg-secondary enabled:hover:text-secondary disabled:cursor-not-allowed disabled:[&_svg]:opacity-50 [&_svg]:size-5";
var STEP_PX = { sm: "px-2", md: "px-2.5", lg: "px-3" };
var CHEVRON_BTN = "flex flex-1 cursor-pointer items-center justify-center text-fg-quaternary outline-none transition-colors duration-100 ease-linear enabled:hover:bg-secondary enabled:hover:text-fg-quaternary_hover disabled:cursor-not-allowed disabled:[&_svg]:opacity-50";
var CHEVRON_ICON = {
  sm: "[&_svg]:size-3 [&_svg]:[stroke-width:3px]",
  md: "[&_svg]:size-3 [&_svg]:[stroke-width:3px]",
  lg: "[&_svg]:size-3.5 [&_svg]:[stroke-width:2.57px]"
};
function NumberInput(props) {
  const {
    size = "md",
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    variant = "vertical",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    disabled = false,
    readOnly = false,
    required = false,
    hideRequiredIndicator = false,
    fullWidth = true,
    scrollFade = false,
    placeholder,
    name,
    id,
    value,
    defaultValue,
    min,
    max,
    step,
    smallStep,
    largeStep,
    format,
    onValueChange,
    className,
    "aria-label": ariaLabel,
    labels
  } = props;
  const t = useLabels("numberInput", NUMBER_INPUT_LABELS, labels);
  warnPositiveNumber("NumberInput", "step", step === "any" ? void 0 : step);
  warnPositiveNumber("NumberInput", "smallStep", smallStep);
  warnPositiveNumber("NumberInput", "largeStep", largeStep);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade(scrollFade);
  const input = "min-w-0 flex-1 bg-transparent outline-none placeholder:text-quaternary autofill:rounded-lg autofill:text-primary disabled:cursor-not-allowed";
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      tooltip,
      tooltipDescription,
      required,
      hideRequiredIndicator,
      hint,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsx(
        NumberField.Root,
        {
          id,
          name,
          value,
          defaultValue,
          min,
          max,
          step,
          smallStep,
          largeStep,
          format,
          required,
          disabled,
          readOnly,
          onValueChange,
          children: /* @__PURE__ */ jsx(
            FieldShell,
            {
              render: /* @__PURE__ */ jsx(NumberField.Group, {}),
              size,
              invalid: isInvalid,
              disabled,
              leading,
              trailing,
              leadingAddon,
              trailingAddon,
              segmentDivider: variant !== "horizontal",
              segmentLeading: variant === "horizontal" ? /* @__PURE__ */ jsx(NumberField.Decrement, { "aria-label": t.decrease, className: cn(STEP_BTN, STEP_PX[size]), children: /* @__PURE__ */ jsx(MinusIcon, {}) }) : null,
              segmentTrailing: variant === "horizontal" ? /* @__PURE__ */ jsx(NumberField.Increment, { "aria-label": t.increase, className: cn(STEP_BTN, STEP_PX[size]), children: /* @__PURE__ */ jsx(PlusIcon, {}) }) : /* @__PURE__ */ jsxs("div", { className: cn("flex flex-col self-stretch", size === "lg" ? "w-7.5" : "w-7"), children: [
                /* @__PURE__ */ jsx(NumberField.Increment, { "aria-label": t.increase, className: cn(CHEVRON_BTN, CHEVRON_ICON[size]), children: /* @__PURE__ */ jsx(ChevronUpIcon, {}) }),
                /* @__PURE__ */ jsx(NumberField.Decrement, { "aria-label": t.decrease, className: cn(CHEVRON_BTN, "border-t border-primary", CHEVRON_ICON[size]), children: /* @__PURE__ */ jsx(ChevronDownIcon, {}) })
              ] }),
              className: STEP_GAP[size],
              children: /* @__PURE__ */ jsx(
                NumberField.Input,
                {
                  ref: fadeRef,
                  style: fadeStyle,
                  placeholder,
                  "aria-label": ariaLabel,
                  "aria-invalid": isInvalid || void 0,
                  className: input
                }
              )
            }
          )
        }
      )
    }
  );
}

export { NumberInput };
//# sourceMappingURL=chunk-5Z26DU23.js.map
//# sourceMappingURL=chunk-5Z26DU23.js.map