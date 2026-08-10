/* A one-time-code field: N square slots that behave as ONE control.
 *
 * The box is not a new design — each slot IS the shared Field box (`controlBoxClasses`, extracted
 * from `FieldShell`) at square geometry, so an OTP row and an `<Input>` stacked above it carry the
 * same fill, edge, focus widen, invalid swap and disabled fade from one source. The three sizes are
 * `BAR_SIZE`'s own 36/40/44 with `BAR_SIZE`'s own gaps, so the two line up in a stacked form.
 *
 * WHY Base UI's `OTPField` and not a hand-rolled engine. The obvious sibling to copy is `DateInput`,
 * which drives `role="spinbutton"` <div>s through a hand-written refs/focus/type/paste engine — but
 * its segments sit on a CLOSED grammar (months 1–12, days 1–31) while an OTP slot is a free
 * character. `OTPField` renders N REAL `<input>`s and already owns roving `tabIndex` (the grid is
 * one Tab stop), auto-advance, arrow/Backspace/Delete semantics with RTL and boundary modifiers,
 * paste-fills-every-slot from any index, `autocomplete="one-time-code"` on slot 0 for SMS autofill,
 * and a hidden `name`/`pattern`/`required` input so form submission works with no `Field.Control` of
 * ours. It also reads `useFieldRootContext()` itself, so inside our `FieldFrame` the label, hint,
 * error and invalid state wire themselves.
 */
import { OTPField } from "@base-ui/react/otp-field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnPositiveInt } from "../../lib/dev-warn";
import { CONTROL_TEXT, type ControlSize } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { controlBoxClasses } from "../field/shell";
import { AsteriskIcon, CircleIcon } from "../icons/core";

export type VerificationCodeInputSize = ControlSize;

/** What each slot accepts. Drives `inputMode`, the hidden input's validation `pattern`, and which
 *  characters a paste keeps. `"none"` accepts anything. */
export type VerificationCodeValidationType = "numeric" | "alpha" | "alphanumeric" | "none";

/** Which glyph a masked slot shows in place of its character. The switch and its setting are ONE
 *  prop (`mask?: false | VerificationCodeMask`), like `useTable({ paginate: false | {…} })` — a
 *  separate `maskGlyph` would be silently dead whenever masking is off (AGENTS §11). */
export type VerificationCodeMask = "star" | "dot";

export interface VerificationCodeInputProps extends Omit<React.ComponentPropsWithoutRef<"div">, "onChange" | "defaultValue" | "children"> {
  /**
   * Slot count. A NUMBER renders one flat row (`6` → ▢▢▢▢▢▢). An ARRAY renders groups separated by
   * a dash (`[3, 3]` → ▢▢▢ – ▢▢▢) and the total length is the SUM, so a `length`/`groups`
   * disagreement is unspellable and there is no dev-warn policing a state the type invented.
   *
   * REQUIRED, with no default: a code's length is dictated by whatever service issues it, never by
   * a house opinion.
   */
  length: number | readonly number[];
  /** Box size + inter-box gap + text size. @default "md" */
  size?: VerificationCodeInputSize;

  /** Controlled value — the whole code as one string, shorter than the total while incomplete. */
  value?: string;
  /** Uncontrolled initial value (same shape as {@link VerificationCodeInputProps.value}). */
  defaultValue?: string;
  /** Fires with the WHOLE code on every edit, never a single character. */
  onValueChange?: (value: string) => void;
  /**
   * Fires the moment the last slot fills — including on a paste that completes the code.
   *
   * Prefer this over the group's `onBlur` for validation: blur bubbles, so `onBlur` also fires on
   * every move between slots and would validate mid-entry.
   */
  onComplete?: (value: string) => void;

  /** What each slot accepts. @default "numeric" */
  validationType?: VerificationCodeValidationType;
  /**
   * Hide the entered characters, for PIN entry — `"star"` (✳) or `"dot"` (●), `false` to show them.
   *
   * Either mode renders the slots as `type="password"`, so the real characters stay unreadable and
   * uncopyable; the browser's own bullets are then hidden and WE draw the glyph, because a browser
   * offers no way to choose it (and draws a different one per platform).
   *
   * @default false
   */
  mask?: false | VerificationCodeMask;
  /** Submit the owning `<form>` the instant the code completes. @default false */
  autoSubmit?: boolean;
  /** Show the value but refuse edits. @default false */
  readOnly?: boolean;

  /* ── the shared Field frame contract (AGENTS §6 — `pnpm field:check`) ─────── */

  /** Visible label (`Field.Label`), which names the slot group. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Marks the field required for form submission. @default false */
  required?: boolean;
  /** Suppress the visual required `*` while keeping `required` semantics. @default false */
  hideRequiredIndicator?: boolean;
  /** Error state: red edge + error focus ring and `aria-invalid` on every slot. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A non-empty `error` also implies `invalid`. */
  error?: string;
  /** Disables every slot. @default false */
  disabled?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
  fullWidth?: boolean;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;

  /** Name of the hidden submission input `OTPField.Root` renders (form integration). */
  name?: string;
  /** Id of the first slot; the rest derive theirs from it (`{id}-2`, `{id}-3`, …). */
  id?: string;
}

/** Square box + inter-box gap. The three steps are the same 36/40/44 as `BAR_SIZE`'s h-9/h-10/h-11
 *  and the gaps are `BAR_SIZE`'s own gaps, so a code row and an `<Input>` stacked above it line up
 *  exactly. These are also the reference's compact family (xxxs/xxs/xs) 1:1 — its display family
 *  (64/80/96) is deliberately not shipped: those need a different radius AND type scale, which is
 *  two designs under one prop rather than one ladder. */
const BOX_SIZE: Record<ControlSize, string> = { sm: "size-9", md: "size-10", lg: "size-11" };
const BOX_GAP: Record<ControlSize, string> = { sm: "gap-1.5", md: "gap-2", lg: "gap-2" };

/** The mask glyph's box, per mode × size. The two ladders are NOT the same numbers because the two
 *  drawings fill their viewBox differently: `CircleIcon` is r=10 on a 24 grid (~83% of the box, so
 *  `size-2` renders a ~7px dot, the weight of a native password bullet), while `AsteriskIcon` is
 *  three strokes spanning y 6→18 (~50%, so it needs roughly double the box to read at the same
 *  optical size). */
const MASK_GLYPH_SIZE: Record<VerificationCodeMask, Record<ControlSize, string>> = {
  dot: { sm: "size-1.5", md: "size-2", lg: "size-2.5" },
  star: { sm: "size-3.5", md: "size-4", lg: "size-4.5" },
};

export function VerificationCodeInput(props: VerificationCodeInputProps) {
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

  // A NUMBER is one group; an ARRAY is the groups themselves. The total is DERIVED, never stated,
  // which is why there is no `groups` prop to disagree with `length`.
  const groups = React.useMemo(() => (typeof length === "number" ? [length] : length), [length]);
  const total = React.useMemo(() => groups.reduce((n, g) => n + g, 0), [groups]);

  // `length` is the one genuinely open scalar here. A clamp would hide the mistake; a warning
  // reports it (docs/type-safety-policy.md).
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

  // Masked only: wrap each slot so the glyph can sit OVER it. `<input>` renders no pseudo-elements
  // and cannot hold children, so an absolutely-positioned sibling is the only place to paint one.
  // Unmasked slots keep the plain single-element tree they always had.
  const maskedSlot =
    mask === false
      ? undefined
      : (inputProps: React.ComponentPropsWithRef<"input">, state: { filled: boolean }) => (
          <span className={cn("relative inline-flex shrink-0", BOX_SIZE[size])}>
            <input {...inputProps} />
            {state.filled ? (
              // The component's OWN fixed glyph, not a caller slot: it stays `aria-hidden` (the
              // value is announced by the input itself) and never goes through `<Slot>`.
              // `opacity-50` is repeated here because `controlBoxClasses`'s disabled fade lands on
              // the <input>, and this span is its SIBLING.
              <span
                aria-hidden="true"
                className={cn("pointer-events-none absolute inset-0 flex items-center justify-center text-primary", disabled && "opacity-50")}
              >
                {mask === "dot" ? (
                  <CircleIcon className={cn(MASK_GLYPH_SIZE.dot[size], "fill-current")} />
                ) : (
                  <AsteriskIcon className={MASK_GLYPH_SIZE.star[size]} />
                )}
              </span>
            ) : null}
          </span>
        );

  let slot = 0;

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      {/* No `labelId` on the frame: `OTPField.Root` reads `labelId` off `useFieldRootContext()`,
          which `Field.Label` populates itself, and slot 0 picks it up as `aria-labelledby`.
          No `Field.Control` either — the Root renders its own hidden validation input. */}
      <OTPField.Root
        length={total}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(next)}
        onValueComplete={(next) => onComplete?.(next)}
        validationType={validationType}
        mask={mask !== false}
        autoSubmit={autoSubmit}
        readOnly={readOnly}
        required={required}
        disabled={disabled}
        // `name` goes HERE and NOT to FieldFrame: the Root renders its own hidden
        // <input name pattern minLength maxLength required> for submission, so a second `name` on
        // `Field.Root` would point Base UI's field layer at a control that does not exist.
        name={name}
        id={id}
        className={cn("flex items-center", BOX_GAP[size])}
        {...rest}
      >
        {groups.map((count, g) => (
          // The index IS the identity here — a group is defined by its position in `length`.
          <React.Fragment key={g}>
            {g > 0 ? (
              // Decorative: a dash between digit groups adds nothing for a screen reader, and the
              // value it separates is already announced per slot. Base UI re-exports a `Separator`
              // with `role="separator"`; this is the same shape DateInput's segment separator uses.
              <span aria-hidden="true" className={cn("px-0.5 text-fg-quaternary", CONTROL_TEXT[size])}>
                –
              </span>
            ) : null}
            {Array.from({ length: count }, () => (
              <OTPField.Input key={slot++} className={slotClass} render={maskedSlot} />
            ))}
          </React.Fragment>
        ))}
      </OTPField.Root>
    </FieldFrame>
  );
}
