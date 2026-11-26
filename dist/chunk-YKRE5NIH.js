import { FieldShell } from './chunk-A36W77MQ.js';
import { useFieldValidity, FieldFrame } from './chunk-HB6UA6EF.js';
import { useSeamlessSlot, warnSeamlessFieldChrome, SEAMLESS_BOX } from './chunk-GPHGPY6T.js';
import { ChevronDownIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { Field } from '@base-ui/react/field';
import 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var NATIVE_SIZE = {
  sm: "py-2 pl-3 pr-8.5 text-sm",
  md: "py-2 pl-3 pr-9 text-md",
  lg: "py-2.5 pl-3.5 pr-10.5 text-md"
};
var NATIVE_CHEVRON = {
  sm: "right-2.5 size-4 [stroke-width:2.25px]",
  md: "right-3 size-4 [stroke-width:2.25px]",
  lg: "right-3.5 size-5"
};
var NATIVE_PR = { sm: "pr-6", md: "pr-6", lg: "pr-7" };
function NativeSelect(props) {
  const {
    options,
    size = "md",
    label,
    hideRequiredIndicator,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    disabled = false,
    required = false,
    name,
    fullWidth = true,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    seamless = false,
    className,
    ...rest
  } = props;
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const slot = useSeamlessSlot();
  if (seamless) {
    warnSeamlessFieldChrome("NativeSelect", { label, hint, error });
    const effSize = slot?.size ?? size;
    return /* @__PURE__ */ jsxs("div", { className: cn("relative grid h-full items-center", className), children: [
      /* @__PURE__ */ jsx(
        "select",
        {
          required,
          disabled,
          name,
          "aria-invalid": isInvalid || void 0,
          className: cn(
            // Inherit the host slot's muted affix tone (`fg-muted`) rather than hard-coding it, so
            // the add-on tone lives in ONE place (the slot), not per control.
            "h-full cursor-pointer appearance-none bg-transparent text-inherit outline-none",
            SEAMLESS_BOX,
            NATIVE_SIZE[effSize],
            // Structural focus: defer to the host's focus-within in a slot; keep an inset ring standalone.
            slot ? "outline-hidden" : "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50"
          ),
          ...rest,
          children: options.map((opt) => /* @__PURE__ */ jsx("option", { value: opt.value, disabled: opt.disabled, children: opt.label ?? opt.value }, opt.value))
        }
      ),
      /* @__PURE__ */ jsx(ChevronDownIcon, { className: cn("pointer-events-none absolute shrink-0 text-fg-quaternary", NATIVE_CHEVRON[effSize]) })
    ] });
  }
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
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
        FieldShell,
        {
          size,
          invalid: isInvalid,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          className: "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
          children: /* @__PURE__ */ jsxs("div", { className: "relative grid min-w-0 flex-1 items-center self-stretch", children: [
            /* @__PURE__ */ jsx(
              Field.Control,
              {
                render: /* @__PURE__ */ jsx(
                  "select",
                  {
                    required,
                    "aria-invalid": isInvalid || void 0,
                    className: cn(
                      // Boxless: the shell supplies bg / shadow / edge / radius / height / h-padding.
                      // UUI select-native.tsx keeps `appearance-none font-medium text-primary`.
                      "h-full w-full cursor-pointer appearance-none bg-transparent font-medium text-primary outline-none",
                      "disabled:cursor-not-allowed",
                      NATIVE_PR[size]
                    ),
                    ...rest,
                    children: options.map((opt) => /* @__PURE__ */ jsx("option", { value: opt.value, disabled: opt.disabled, children: opt.label ?? opt.value }, opt.value))
                  }
                )
              }
            ),
            /* @__PURE__ */ jsx(
              ChevronDownIcon,
              {
                className: cn("pointer-events-none absolute right-0 shrink-0 text-fg-quaternary", NATIVE_CHEVRON[size].replace(/right-\S+\s/, ""))
              }
            )
          ] })
        }
      )
    }
  );
}

export { NativeSelect };
//# sourceMappingURL=chunk-YKRE5NIH.js.map
//# sourceMappingURL=chunk-YKRE5NIH.js.map