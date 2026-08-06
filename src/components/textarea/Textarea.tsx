import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnNeedsName, warnPositiveInt } from "../../lib/dev-warn";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

export type TextareaSize = "sm" | "md" | "lg";
export type TextareaResize = "none" | "vertical";

export interface TextareaProps extends Omit<React.ComponentPropsWithoutRef<"textarea">, "rows" | "size"> {
  /** Padding/text/radius and the fixed visible row count. @default "md" */
  size?: TextareaSize;
  /** Override the visible row count from the size map (sm=3 · md=4 · lg=5) —
   *  an escape hatch for a taller/shorter fixed-height box (UUI forwards `rows` freely). */
  rows?: number;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`max-w-prose`). @default true */
  fullWidth?: boolean;
  /** Visible label (`Field.Label`), auto-associated with the control. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Suppress the visual `*` while keeping `required` semantics — for forms where every
   *  field is required and the asterisks become noise (UUI parity). @default false */
  hideRequiredIndicator?: boolean;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Grow to fit content; removes the manual resize handle (forces `resize="none"`). @default false */
  autoResize?: boolean;
  /** Manual resize affordance. Ignored when `autoResize` is `true`. @default "vertical" */
  resize?: TextareaResize;
  /** Fade the top/bottom edge of overflowing text as a scroll hint (moves the border onto a
   *  wrapper so it stays crisp). No effect with `autoResize` (it grows instead of scrolling). @default false */
  scrollFade?: boolean;
}

// Untitled UI textarea padding: sm `p-3`, md `px-3.5 py-3` — a taller vertical pad than
// the bar inputs (multi-line box). `lg` is our house step. Uniform 8px corner (rounded-md);
// body text 16px at md/lg (text-md), 14px at sm.
const SIZE: Record<TextareaSize, string> = {
  sm: `px-3 py-3 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `px-3.5 py-3 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `px-4 py-3 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

// Padding + text only (no radius) — used for the scrollFade path where the radius/ring live on
// the wrapper and the <textarea> is bare so the fade mask never touches the border.
const PAD_TEXT: Record<TextareaSize, string> = {
  sm: `px-3 py-3 ${CONTROL_TEXT.sm}`,
  md: `px-3.5 py-3 ${CONTROL_TEXT.md}`,
  lg: `px-4 py-3 ${CONTROL_TEXT.lg}`,
};

const ROWS: Record<TextareaSize, number> = {
  sm: 3,
  md: 4,
  lg: 5,
};

/** Min visible rows for the `rows` attribute (the browser's floor height). Under
 *  `autoResize` the box grows to fit content, so it should START at one row and
 *  expand — not sit pinned at the size's multi-row default. An explicit `rows`
 *  prop always wins. */
function minRows(rows: number | undefined, size: TextareaSize, autoResize: boolean): number {
  return rows ?? (autoResize ? 1 : ROWS[size]);
}

type TextareaInputHandler = NonNullable<React.ComponentPropsWithoutRef<"textarea">["onInput"]>;
type TextareaInputEvent = Parameters<TextareaInputHandler>[0];

export function Textarea(props: TextareaProps) {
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

  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const { style: fadeStyle } = useControlScrollFade<HTMLTextAreaElement>(scrollFade, "vertical", textareaRef);

  warnNeedsName("Textarea", Boolean(label) || "aria-label" in rest || "aria-labelledby" in rest, "a `label`, `aria-label`, or `aria-labelledby`");

  // `rows` is a row COUNT — `0`/`-1`/`2.5` type-check and then render a broken box.
  warnPositiveInt("Textarea", "rows", rows);

  // `autoResize` owns the height: it writes `el.style.height` imperatively on every input, so a
  // caller `style.height` is overwritten on the next keystroke rather than respected. A type can't
  // express "these two props conflict", so this is the tripwire instead (docs/type-safety-policy.md).
  if (autoResize && style?.height != null) {
    devWarn("<Textarea autoResize> owns the height — a `style.height` is overwritten on the next input. Drop one of the two.");
  }

  const resizeToFit = React.useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  // Recompute on mount, whenever a controlled value changes, AND whenever the declared geometry
  // changes. `rows`/`size` are real inputs to the measurement: `resizeToFit` measures against
  // `height: auto`, which a textarea resolves from the `rows` attribute (and the size map's
  // padding/line-height), so a new `rows` or `size` is a new floor. Without them in the deps the
  // stale inline height — which outranks `rows` — froze the box at its first measured height
  // (the twin effect below can't help: it bails out while `autoResize` is on).
  const controlledValue = (rest as { value?: unknown }).value;
  useIsomorphicLayoutEffect(() => {
    if (autoResize) resizeToFit();
  }, [autoResize, resizeToFit, controlledValue, rows, size]);

  // Both auto-resize and a manual drag express the height as an INLINE `style.height`, which
  // outranks the `rows` attribute — so without this, turning `autoResize` off (or changing the
  // declared geometry after a drag) would leave the box frozen at its last measured/dragged
  // height and `rows`/`size` would silently do nothing. Whenever the declared height changes and
  // the component is not the one driving it, drop the inline height so `rows` governs again.
  // Deliberately NOT keyed on the value: typing must never undo the user's drag.
  useIsomorphicLayoutEffect(() => {
    if (autoResize) return;
    const el = textareaRef.current;
    if (el) el.style.height = "";
  }, [autoResize, rows, size, resize]);

  const handleInput = React.useCallback(
    (event: TextareaInputEvent) => {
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
    "w-full scroll-py-3 bg-primary font-sans text-primary shadow-xs ring-1 transition-shadow duration-100 ease-linear outline-none ring-inset",
    "placeholder:text-quaternary autofill:rounded-md autofill:text-primary",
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

  // scrollFade path: move the chrome (ring/shadow/bg/radius) onto a wrapper so masking the bare
  // <textarea> fades overflowing text without eating the border.
  const chrome = cn(
    "bg-primary shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset focus-within:ring-2",
    CONTROL_RADIUS,
    isInvalid ? "ring-error_subtle focus-within:ring-focus-ring-error" : "ring-primary focus-within:ring-focus-ring",
    disabled && "cursor-not-allowed opacity-50"
  );
  const controlBare = cn(
    // `block` removes the inline-block descender gap under the textarea inside the wrapper.
    "block w-full scroll-py-3 overflow-y-auto bg-transparent font-sans text-primary outline-none",
    "placeholder:text-quaternary autofill:text-primary",
    "[&::-webkit-resizer]:bg-[image:var(--textarea-resize-handle)] [&::-webkit-resizer]:bg-contain",
    PAD_TEXT[size],
    resizeClass,
    disabled && "cursor-not-allowed"
  );

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      name={name}
      fullWidth={fullWidth}
      // The ONE legitimate per-component width floor (see `BAR_MIN_W`). Every bar control has an
      // honest intrinsic width — its placeholder, its value, its chevron — so the family floor is
      // only ever a safety net against something SQUEEZING it. A `<textarea>` has no such width:
      // its content is wrapped prose, so it collapsed to 77px with nothing overriding it, narrower
      // than its own placeholder. That is a degenerate natural width, so it earns a higher floor.
      // Sits in the `className` slot, which means it beats `BAR_MIN_W` and still loses to a
      // caller's own `min-w-*` — `min-w-0` remains the opt-out.
      className={cn("min-w-48", className)}
    >
      {scrollFade ? (
        <div className={chrome}>
          <Field.Control
            id={id}
            required={required}
            readOnly={readOnly}
            className={controlBare}
            // MERGED, ours winning per key. `style` is stripped from the render element below so the
            // caller's declaration and the fade mask can't fight over the same DOM node.
            style={{ ...style, ...fadeStyle }}
            render={<textarea ref={textareaRef} rows={minRows(rows, size, autoResize)} onInput={handleInput} {...rest} />}
          />
        </div>
      ) : (
        <Field.Control
          id={id}
          required={required}
          readOnly={readOnly}
          className={control}
          style={style}
          render={<textarea ref={textareaRef} rows={minRows(rows, size, autoResize)} onInput={handleInput} {...rest} />}
        />
      )}
    </FieldFrame>
  );
}
