import { useControlScrollFade } from './chunk-7EUAMHMU.js';
import { FieldShell } from './chunk-X2VMIBK5.js';
import { useFieldValidity, FieldFrame } from './chunk-5KSD4WKN.js';
import { useSeamlessSlot } from './chunk-7ZM7SNCZ.js';
import { EyeOffIcon, EyeIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-RJTVCA62.js';
import { Field } from '@base-ui/react/field';
import * as React from 'react';
import { jsx, Fragment } from 'react/jsx-runtime';

// src/components/input/labels.ts
var INPUT_LABELS = {
  showPassword: "Show password",
  hidePassword: "Hide password"
};
function InputAddon({ size: sizeProp, children, className }) {
  const slot = useSeamlessSlot();
  const size = sizeProp ?? slot?.size ?? "md";
  return /* @__PURE__ */ jsx("span", { className: cn("flex items-center gap-1.5 px-3", size === "sm" ? "text-sm" : "text-md", className), children });
}
function Input(props) {
  const {
    size = "md",
    fullWidth = true,
    type = "text",
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    scrollFade = false,
    hideRequiredIndicator = false,
    disabled = false,
    required = false,
    name,
    id,
    className,
    labels,
    ...rest
  } = props;
  const t = useLabels("input", INPUT_LABELS, labels);
  const [revealed, setRevealed] = React.useState(false);
  const isPassword = type === "password";
  const controlType = isPassword ? revealed ? "text" : "password" : type;
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const { ref: inputRef, style: fadeStyle } = useControlScrollFade(scrollFade);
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
      name,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsx(
        FieldShell,
        {
          size,
          invalid: isInvalid,
          disabled,
          leading,
          trailing: isPassword ? void 0 : trailing,
          leadingAddon,
          trailingAddon,
          glyphTrailing: /* @__PURE__ */ jsx(Fragment, { children: isPassword ? /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              disabled,
              onClick: () => setRevealed((v) => !v),
              "aria-label": revealed ? t.hidePassword : t.showPassword,
              className: cn(
                "inline-flex shrink-0 cursor-pointer text-fg-quaternary transition duration-100 ease-linear outline-none disabled:cursor-not-allowed",
                "hover:text-fg-quaternary_hover focus-visible:text-fg-quaternary_hover",
                "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]"
              ),
              children: revealed ? /* @__PURE__ */ jsx(EyeOffIcon, {}) : /* @__PURE__ */ jsx(EyeIcon, {})
            }
          ) : null }),
          children: /* @__PURE__ */ jsx(
            Field.Control,
            {
              id,
              type: controlType,
              required,
              render: /* @__PURE__ */ jsx("input", { ref: inputRef }),
              className: cn(
                "min-w-0 flex-1 bg-transparent outline-none",
                "placeholder:text-quaternary autofill:rounded-lg autofill:text-primary disabled:cursor-not-allowed"
              ),
              ...rest,
              style: { ...rest.style, ...fadeStyle }
            }
          )
        }
      )
    }
  );
}

export { Input, InputAddon };
//# sourceMappingURL=chunk-7GUPNTAH.js.map
//# sourceMappingURL=chunk-7GUPNTAH.js.map