import { controlBoxClasses } from './chunk-A4YPUS6C.js';
import { useFieldValidity, FieldFrame, CONTROL_TEXT } from './chunk-VIKV25VP.js';
import { CircleIcon, AsteriskIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnPositiveInt } from './chunk-SF3HCW4G.js';
import { OTPField } from '@base-ui/react/otp-field';
import * as React from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

var BOX_SIZE = { sm: "size-9", md: "size-10", lg: "size-11" };
var BOX_GAP = { sm: "gap-1.5", md: "gap-2", lg: "gap-2" };
var MASK_GLYPH_SIZE = {
  dot: { sm: "size-1.5", md: "size-2", lg: "size-2.5" },
  star: { sm: "size-3.5", md: "size-4", lg: "size-4.5" }
};
function VerificationCodeInput(props) {
  const {
    length,
    size = "md",
    value,
    defaultValue,
    onValueChange,
    onComplete,
    validationType = "numeric",
    mask = false,
    autoSubmit = false,
    readOnly = false,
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
    name,
    id,
    className,
    ...rest
  } = props;
  const groups = React.useMemo(() => typeof length === "number" ? [length] : length, [length]);
  const total = React.useMemo(() => groups.reduce((n, g) => n + g, 0), [groups]);
  for (const g of groups) warnPositiveInt("VerificationCodeInput", "length", g);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const slotClass = cn(
    controlBoxClasses({ size, invalid: isInvalid, disabled, focus: "self" }),
    BOX_SIZE[size],
    // `shrink-0` is what keeps a slot SQUARE — without it the row's flex children compress and the
    // boxes turn into rectangles in any narrow parent. It also raises the row's min-content to
    // (total × box + gaps): measured 280px for a 6-slot md row.
    //
    // What that buys, MEASURED in a 200px flex row rather than assumed, because the two halves of
    // `fullWidth` behave differently and only one of them is the "floor" story:
    //   · `fullWidth={false}` (`w-auto`) — the column floors at 280px. `min-width: auto` resolves to
    //     the content-based minimum, which is exactly what `shrink-0` raised.
    //   · `fullWidth` (default, `w-full`) — the column is 200px and the ROW overflows it. A definite
    //     `width` caps the flex item's automatic minimum at the specified-size suggestion, so the
    //     column cannot floor. The boxes still measure 40px, which is the guarantee that matters.
    // NEVER a flat `min-w-*` on the column either way: an explicit min-width REPLACES `min-width:
    // auto` and LOWERS the floor (measured on Input: 205 → 112). See control-size.ts's BAR_MIN_W note.
    "shrink-0 appearance-none",
    // A deliberate deviation from <Input>'s left-aligned normal-weight value, documented in the
    // spec: a lone digit centred in a 40px square reads thin at normal weight, and `tabular-nums`
    // is load-bearing — without it `1` and `0` have different advance widths and the digits
    // visibly jitter box to box.
    "text-center font-medium tabular-nums",
    // Masked: the slot is still `type="password"` (so the character is unreadable and uncopyable),
    // but its bullets are painted out and OUR glyph is drawn over the box — a browser gives no way
    // to choose that glyph, and picks a different one per platform. `caret-*` is load-bearing:
    // the caret defaults to `currentColor`, which `text-transparent` would otherwise erase.
    mask !== false && "text-transparent caret-text-primary"
  );
  const maskedSlot = mask === false ? void 0 : (inputProps, state) => /* @__PURE__ */ jsxs("span", { className: cn("relative inline-flex shrink-0", BOX_SIZE[size]), children: [
    /* @__PURE__ */ jsx("input", { ...inputProps }),
    state.filled ? (
      // The component's OWN fixed glyph, not a caller slot: it stays `aria-hidden` (the
      // value is announced by the input itself) and never goes through `<Slot>`.
      // `opacity-50` is repeated here because `controlBoxClasses`'s disabled fade lands on
      // the <input>, and this span is its SIBLING.
      /* @__PURE__ */ jsx(
        "span",
        {
          "aria-hidden": "true",
          className: cn("pointer-events-none absolute inset-0 flex items-center justify-center text-primary", disabled && "opacity-50"),
          children: mask === "dot" ? /* @__PURE__ */ jsx(CircleIcon, { className: cn(MASK_GLYPH_SIZE.dot[size], "fill-current") }) : /* @__PURE__ */ jsx(AsteriskIcon, { className: MASK_GLYPH_SIZE.star[size] })
        }
      )
    ) : null
  ] });
  let slot = 0;
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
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
      children: /* @__PURE__ */ jsx(
        OTPField.Root,
        {
          length: total,
          value,
          defaultValue,
          onValueChange: (next) => onValueChange?.(next),
          onValueComplete: (next) => onComplete?.(next),
          validationType,
          mask: mask !== false,
          autoSubmit,
          readOnly,
          required,
          disabled,
          name,
          id,
          className: cn("flex items-center", BOX_GAP[size]),
          ...rest,
          children: groups.map((count, g) => (
            // The index IS the identity here — a group is defined by its position in `length`.
            /* @__PURE__ */ jsxs(React.Fragment, { children: [
              g > 0 ? (
                // Decorative: a dash between digit groups adds nothing for a screen reader, and the
                // value it separates is already announced per slot. Base UI re-exports a `Separator`
                // with `role="separator"`; this is the same shape DateInput's segment separator uses.
                /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("px-0.5 text-fg-quaternary", CONTROL_TEXT[size]), children: "\u2013" })
              ) : null,
              Array.from({ length: count }, () => /* @__PURE__ */ jsx(OTPField.Input, { className: slotClass, render: maskedSlot }, slot++))
            ] }, g)
          ))
        }
      )
    }
  );
}

export { VerificationCodeInput };
//# sourceMappingURL=chunk-B4OVIE2X.js.map
//# sourceMappingURL=chunk-B4OVIE2X.js.map