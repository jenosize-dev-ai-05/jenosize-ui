import { useControlScrollFade } from './chunk-7EUAMHMU.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { CONTROL_TEXT, CONTROL_RADIUS, useFieldValidity, FieldFrame } from './chunk-HB6UA6EF.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnNeedsName, warnPositiveInt, devWarn } from './chunk-SF3HCW4G.js';
import { Field } from '@base-ui/react/field';
import * as React from 'react';
import { jsx } from 'react/jsx-runtime';

var SIZE = {
  sm: `px-3 py-3 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `px-3.5 py-3 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `px-4 py-3 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`
};
var PAD_TEXT = {
  sm: `px-3 py-3 ${CONTROL_TEXT.sm}`,
  md: `px-3.5 py-3 ${CONTROL_TEXT.md}`,
  lg: `px-4 py-3 ${CONTROL_TEXT.lg}`
};
var ROWS = {
  sm: 3,
  md: 4,
  lg: 5
};
function minRows(rows, size, autoResize) {
  return rows ?? (autoResize ? 1 : ROWS[size]);
}
function Textarea(props) {
  const {
    size = "md",
    rows,
    fullWidth = true,
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    autoResize = false,
    resize = "vertical",
    scrollFade = false,
    disabled = false,
    required = false,
    hideRequiredIndicator = false,
    readOnly = false,
    name,
    id,
    className,
    onInput,
    // Pulled OUT of `rest` on purpose: it is applied to the control explicitly (merged under the
    // scroll-fade mask) so a caller declaration and an internal one can never silently replace
    // each other on the same node. See `docs/type-safety-policy.md`.
    style,
    ...rest
  } = props;
  const textareaRef = React.useRef(null);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const { style: fadeStyle } = useControlScrollFade(scrollFade, "vertical", textareaRef);
  warnNeedsName("Textarea", Boolean(label) || "aria-label" in rest || "aria-labelledby" in rest, "a `label`, `aria-label`, or `aria-labelledby`");
  warnPositiveInt("Textarea", "rows", rows);
  if (autoResize && style?.height != null) {
    devWarn("<Textarea autoResize> owns the height \u2014 a `style.height` is overwritten on the next input. Drop one of the two.");
  }
  const resizeToFit = React.useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);
  const controlledValue = rest.value;
  useIsomorphicLayoutEffect(() => {
    if (autoResize) resizeToFit();
  }, [autoResize, resizeToFit, controlledValue, rows, size]);
  useIsomorphicLayoutEffect(() => {
    if (autoResize) return;
    const el = textareaRef.current;
    if (el) el.style.height = "";
  }, [autoResize, rows, size, resize]);
  const handleInput = React.useCallback(
    (event) => {
      if (autoResize) resizeToFit();
      onInput?.(event);
    },
    [autoResize, resizeToFit, onInput]
  );
  const resizeClass = autoResize || resize === "none" ? "resize-none" : "resize-y";
  const control = cn(
    // Untitled UI: the resting edge IS an inset ring; focus widens it to 2px and recolors it to
    // brand — one clean line, no gray border underneath. Animated via transition-shadow.
    // `scroll-py-3` keeps text off the top/bottom edge when the content overflows.
    "w-full scroll-py-3 bg-primary text-primary shadow-xs ring-1 transition-shadow duration-100 ease-linear outline-none ring-inset",
    "placeholder:text-quaternary autofill:rounded-lg autofill:text-primary",
    "focus-visible:ring-2",
    // Custom resize grip drawn into the native ::-webkit-resizer corner (webkit only),
    // replacing the OS default handle — the SVG glyph token lives in theme.css and only
    // renders while the control is resizable (resize-y).
    "[&::-webkit-resizer]:bg-[image:var(--textarea-resize-handle)] [&::-webkit-resizer]:bg-contain",
    SIZE[size],
    resizeClass,
    // read-only keeps the default resting ring (Untitled UI does not style read-only) — the
    // `readOnly` attribute still locks editing.
    // UUI disabled is ONLY cursor-not-allowed + opacity-50 — the resize grip stays
    // visible, faded to 50% with the rest of the control (no resize-none).
    // Ring COLOUR and the disabled fade are independent clauses, exactly as FieldShell composes
    // them. As one ternary the disabled branch REPLACED the colour — and `ring-1` is still in the
    // base, so `--tw-ring-color` fell back to `currentcolor` (= `text-primary`): a disabled field drew
    // its edge in the TEXT colour. Light: gray-900 at 50%, darker than an enabled field. Dark:
    // `--color-text-primary` is gray-50, so a near-WHITE ring. It also made `invalid + disabled` unreachable,
    // since that branch could never be taken — the one control in the family that re-derived this
    // composition is the one that got it wrong.
    isInvalid ? "ring-error_subtle focus-visible:ring-focus-ring-error" : "ring-primary focus-visible:ring-focus-ring",
    disabled && "cursor-not-allowed opacity-50"
  );
  const chrome = cn(
    "bg-primary shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset focus-within:ring-2",
    CONTROL_RADIUS,
    isInvalid ? "ring-error_subtle focus-within:ring-focus-ring-error" : "ring-primary focus-within:ring-focus-ring",
    disabled && "cursor-not-allowed opacity-50"
  );
  const controlBare = cn(
    // `block` removes the inline-block descender gap under the textarea inside the wrapper.
    "block w-full scroll-py-3 overflow-y-auto bg-transparent text-primary outline-none",
    "placeholder:text-quaternary autofill:text-primary",
    "[&::-webkit-resizer]:bg-[image:var(--textarea-resize-handle)] [&::-webkit-resizer]:bg-contain",
    PAD_TEXT[size],
    resizeClass,
    disabled && "cursor-not-allowed"
  );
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
      className: cn("min-w-48", className),
      children: scrollFade ? /* @__PURE__ */ jsx("div", { className: chrome, children: /* @__PURE__ */ jsx(
        Field.Control,
        {
          id,
          required,
          readOnly,
          className: controlBare,
          style: { ...style, ...fadeStyle },
          render: /* @__PURE__ */ jsx("textarea", { ref: textareaRef, rows: minRows(rows, size, autoResize), onInput: handleInput, ...rest })
        }
      ) }) : /* @__PURE__ */ jsx(
        Field.Control,
        {
          id,
          required,
          readOnly,
          className: control,
          style,
          render: /* @__PURE__ */ jsx("textarea", { ref: textareaRef, rows: minRows(rows, size, autoResize), onInput: handleInput, ...rest })
        }
      )
    }
  );
}

export { Textarea };
//# sourceMappingURL=chunk-6Q4VVBFO.js.map
//# sourceMappingURL=chunk-6Q4VVBFO.js.map