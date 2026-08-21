import { usePickerDraft } from './chunk-KBQJIVUB.js';
import { useControllable } from './chunk-WJB5GWAZ.js';
import { COLOR_PICKER_LABELS, swatchPaint, SWATCH_INNER, ColorPicker } from './chunk-QTWRR7IS.js';
import { toCss, toHex, parseColor } from './chunk-UHSGD4CD.js';
import { Popover } from './chunk-YQAYAJ2T.js';
import { Button } from './chunk-R25NHHYT.js';
import { FieldShell } from './chunk-A4YPUS6C.js';
import { useFieldValidity, FieldFrame } from './chunk-VIKV25VP.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels, usePublishedLabels, LabelsContext } from './chunk-ZJIY642R.js';
import { Field } from '@base-ui/react/field';
import * as React from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var TRIGGER_CLASS = cn(
  "flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch bg-transparent text-left outline-none",
  "disabled:cursor-not-allowed"
);
var DEFAULT_VALUE = { kind: "solid", color: "#000000" };
function ColorApplyRow({ onCancel, onApply, labels }) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  return (
    // The footer node owns its own gutter, on the same 16px as the panel's rows — `padding="none"`
    // hands ALL spacing to the caller, and that is what gives the seam above it no overhang.
    /* @__PURE__ */ jsxs("div", { className: "flex w-full items-center justify-end gap-3 px-4 py-3", children: [
      /* @__PURE__ */ jsx(Button, { type: "button", variant: "secondary", color: "neutral", size: "sm", onClick: onCancel, children: t.cancel }),
      /* @__PURE__ */ jsx(Button, { type: "button", size: "sm", onClick: onApply, children: t.apply })
    ] })
  );
}
function ColorInput(props) {
  const {
    value,
    defaultValue = DEFAULT_VALUE,
    onValueChange,
    commit = "instant",
    placeholder: placeholderProp,
    side = "bottom",
    align = "start",
    formats,
    alpha,
    modes,
    eyedropper,
    swatches,
    onAddSwatch,
    gradientSwatches,
    onAddGradientSwatch,
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    size = "md",
    name,
    id,
    labels,
    className
  } = props;
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const publishedLabels = usePublishedLabels("colorPicker", labels);
  const placeholder = placeholderProp ?? t.placeholder;
  const [committed, setCommitted] = useControllable(value, defaultValue, onValueChange);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const reactId = React.useId();
  const base = id ?? reactId;
  const labelId = label == null ? void 0 : `${base}-label`;
  const valueId = `${base}-value`;
  const requiredId = `${base}-required`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : void 0;
  const picker = usePickerDraft(committed, commit, setCommitted);
  const css = toCss(committed);
  const printed = committed.kind === "solid" ? toHex(parseColor(committed.color, { quiet: true }) ?? { r: 0, g: 0, b: 0, a: 1 }) : css;
  const empty = committed.kind === "solid" && committed.color === "";
  const trigger = /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      disabled,
      "aria-labelledby": labelId == null ? void 0 : [labelId, valueId, required && !hideRequiredIndicator ? requiredId : null].filter(Boolean).join(" "),
      "aria-describedby": describedBy,
      "aria-invalid": isInvalid || void 0,
      className: TRIGGER_CLASS,
      children: [
        /* @__PURE__ */ jsx("span", { "aria-hidden": true, className: cn(SWATCH_INNER, "size-4 shrink-0"), style: { background: swatchPaint(css) } }),
        /* @__PURE__ */ jsx("span", { id: valueId, className: cn("truncate", empty ? "text-quaternary" : "font-medium"), children: empty ? placeholder : printed }),
        required && !hideRequiredIndicator ? /* @__PURE__ */ jsx("span", { id: requiredId, className: "sr-only", children: t.required }) : null
      ]
    }
  );
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      messageId: { hint: hintId, error: errorId },
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      required,
      hideRequiredIndicator,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        FieldShell,
        {
          size,
          invalid: isInvalid,
          disabled,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          className: cn(
            // The open state lives on the TRIGGER (Base UI puts `data-popup-open` there), so the shell
            // reads it with `has-*` rather than owning a variant it can never match.
            "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
            isInvalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring"
          ),
          onMouseDown: (event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            event.currentTarget.querySelector("button")?.click();
          },
          children: [
            /* @__PURE__ */ jsx(
              Popover,
              {
                open: picker.open,
                onOpenChange: picker.onOpenChange,
                trigger,
                side,
                align,
                padding: "none",
                size: "panel",
                dividers: commit === "confirm" ? "line" : "none",
                "aria-label": label ?? t.openPicker,
                footer: commit === "confirm" ? () => /* @__PURE__ */ jsx(ColorApplyRow, { onCancel: picker.close, onApply: picker.apply, labels }) : void 0,
                children: /* @__PURE__ */ jsx(
                  ColorPicker,
                  {
                    value: picker.draft,
                    onValueChange: picker.setDraft,
                    formats,
                    alpha,
                    modes,
                    eyedropper,
                    swatches,
                    onAddSwatch,
                    gradientSwatches,
                    onAddGradientSwatch,
                    labels
                  }
                )
              }
            ),
            /* @__PURE__ */ jsx(Field.Control, { type: "hidden", name, required, value: empty ? "" : css, readOnly: true })
          ]
        }
      )
    }
  ) });
}
ColorInput.displayName = "ColorInput";

export { ColorInput };
//# sourceMappingURL=chunk-XKTD3X6Z.js.map
//# sourceMappingURL=chunk-XKTD3X6Z.js.map