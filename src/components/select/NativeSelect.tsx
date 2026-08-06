import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { SEAMLESS_BOX, useSeamlessSlot, warnSeamlessFieldChrome } from "../../lib/seamless";
import { type ControlSize } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { ChevronDownIcon } from "../icons";

export type NativeSelectSize = ControlSize;

/** A native `<option>` row. The native element can only render plain text, so
 *  `label` is a `string` (no rich metadata — that's the styled `Select`). */
export interface NativeSelectOption {
  /** The submitted value. Required, unique. */
  value: string;
  /** Visible option text. Falls back to `value`. */
  label?: string;
  /** Marks the option unselectable. */
  disabled?: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Geometry — port of Untitled UI `select-native.tsx` `styles` map, kept 1:1   */
/*  with the styled `Select` trigger's chevron placement so the two controls    */
/*  are visually interchangeable. UUI: sm `py-2 pl-3 text-sm` · md `py-2 pl-3   */
/*  text-md` · lg `py-2.5 px-3.5 text-md` (heights land on h-9 / h-10 / h-11    */
/*  via the line-height), with a 16px 2.25-stroke chevron at sm/md and 20px at  */
/*  lg. Because the styled Select lays its chevron out as a flex item flush     */
/*  against the trigger's right padding, the chevron sits `BAR_PX` from the     */
/*  edge (sm trims to `pr-2.5` per LISTBOX_PX_SM): right = 10 / 12 / 14px. We    */
/*  mirror that with the absolute `right-*` below, and set `pr-*` so the native  */
/*  text clears the chevron by the same padding + chevron + `ml-2` gap the      */
/*  styled trigger reserves: 34 / 36 / 42px.                                    */
/* -------------------------------------------------------------------------- */

const NATIVE_SIZE: Record<NativeSelectSize, string> = {
  sm: "py-2 pl-3 pr-8.5 text-sm",
  md: "py-2 pl-3 pr-9 text-md",
  lg: "py-2.5 pl-3.5 pr-10.5 text-md",
};

const NATIVE_CHEVRON: Record<NativeSelectSize, string> = {
  sm: "right-2.5 size-4 [stroke-width:2.25px]",
  md: "right-3 size-4 [stroke-width:2.25px]",
  lg: "right-3.5 size-5",
};

// Field-wrapped: the shared `FieldShell` owns the box, the height and the horizontal padding, so
// the <select> only reserves room for the chevron that is overlaid on it. The chevron CANNOT become
// a `glyphTrailing` slot here — a native <select> is an opaque platform widget, so the glyph has to
// stay `pointer-events-none` ON it for a click to reach the control. A caller's `trailing` still
// lands outside the whole thing, which is what the ordering rule asks for.
// UUI reserve = glyph + its edge inset + an 8px gap; inside the shell the edge inset is the shell's.
const NATIVE_PR: Record<NativeSelectSize, string> = { sm: "pr-6", md: "pr-6", lg: "pr-7" };

export interface NativeSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size" | "children" | "className"> {
  /** The rows to render as native `<option>`s. */
  options: NativeSelectOption[];
  /** Control density: `sm` (h-9) · `md` (h-10, default) · `lg` (h-11). @default "md" */
  size?: NativeSelectSize;
  /** Visible label above the control (`Field.Label`). */
  label?: string;
  /** Suppress the visual required `*` while keeping `required` semantics (UUI parity). */
  hideRequiredIndicator?: boolean;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the control (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red ring + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-40`). @default true */
  fullWidth?: boolean;
  /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. */
  leading?: React.ReactNode;
  /** End slot; sits OUTSIDE the chevron, which shifts inward (the ordering rule —
   *  `src/components/field/shell.tsx`). Ignored while `seamless`, which has no shell. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge. @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Drop the control's own box so it sits FLUSH inside an `<Input>` add-on slot (a protocol/
   *  currency picker). Bypasses the field chrome — no `label`/`hint`/`error`; use `aria-label`.
   *  Inside a slot it auto-adds the size-matched divider + bleed. See `docs/seamless-policy.md`.
   *  @default false */
  seamless?: boolean;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()` onto the field root. */
  className?: string;
}

/** Styled **native** `<select>` — Untitled UI `select-native.tsx` ported onto our
 *  Field scaffold. Behavior/a11y come from the platform (`<select>`/`<option>`,
 *  best for mobile pickers and plain forms); visuals match the styled `Select`
 *  bar 1:1 (inset `ring-primary`, `shadow-xs`, brand focus ring, static
 *  fg-quaternary chevron). Rows are plain text only — for rich options,
 *  multi-select, or a styled popup, use `Select`. */
export function NativeSelect(props: NativeSelectProps) {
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
    // Seamless bypasses FieldFrame so the bare control is the direct flex child of the host add-on
    // slot. The slot (a static wrapper in <Input>) owns the divider + bleed + muted tone; this
    // container is `position: relative` only to anchor the chevron and fills the slot height.
    const effSize = slot?.size ?? size;
    return (
      <div className={cn("relative grid h-full items-center", className)}>
        <select
          required={required}
          disabled={disabled}
          name={name}
          aria-invalid={isInvalid || undefined}
          className={cn(
            // Inherit the host slot's muted affix tone (`fg-muted`) rather than hard-coding it, so
            // the add-on tone lives in ONE place (the slot), not per control.
            "h-full cursor-pointer appearance-none bg-transparent font-sans text-inherit outline-none",
            SEAMLESS_BOX,
            NATIVE_SIZE[effSize],
            // Structural focus: defer to the host's focus-within in a slot; keep an inset ring standalone.
            slot ? "outline-hidden" : "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50"
          )}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label ?? opt.value}
            </option>
          ))}
        </select>
        <ChevronDownIcon className={cn("pointer-events-none absolute shrink-0 text-fg-quaternary", NATIVE_CHEVRON[effSize])} />
      </div>
    );
  }

  return (
    <FieldFrame
      label={label}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      name={name}
      fullWidth={fullWidth}
      className={className}
    >
      <FieldShell
        size={size}
        invalid={isInvalid}
        leading={leading}
        trailing={trailing}
        leadingAddon={leadingAddon}
        trailingAddon={trailingAddon}
        // The <select> reads its own `:disabled`; the SHELL must carry the fade, because a child's
        // opacity composites ABOVE the parent's inset outline and would wash the focus edge.
        className="has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
      >
        {/* `self-stretch` + `h-full` below: the whole bar must open the picker, exactly like the styled
            `Select` trigger (which is `self-stretch`). Left at content height the native <select> was
            24px inside a 40px shell, so the top/bottom 8px of a control that LOOKS like a trigger did
            nothing. The chevron is an abspos child of this grid, so it stays centered as it grows. */}
        <div className="relative grid min-w-0 flex-1 items-center self-stretch">
          {/* The native <select> lives in `render` (Field.Control's own props are
              input-typed); Field wires id/htmlFor, aria-describedby and disabled. */}
          <Field.Control
            render={
              <select
                required={required}
                aria-invalid={isInvalid || undefined}
                className={cn(
                  // Boxless: the shell supplies bg / shadow / edge / radius / height / h-padding.
                  // UUI select-native.tsx keeps `appearance-none font-medium text-primary`.
                  "h-full w-full cursor-pointer appearance-none bg-transparent font-sans font-medium text-primary outline-none",
                  "disabled:cursor-not-allowed",
                  NATIVE_PR[size]
                )}
                {...rest}
              >
                {options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label ?? opt.value}
                  </option>
                ))}
              </select>
            }
          />

          {/* Static chevron overlaid on the control (UUI: absolute, pointer-events-none,
              fg-quaternary) — `right-0` is the shell's content edge, which is where the old
              `right-2.5/3/3.5` measured from the box edge landed. */}
          <ChevronDownIcon
            className={cn("pointer-events-none absolute right-0 shrink-0 text-fg-quaternary", NATIVE_CHEVRON[size].replace(/right-\S+\s/, ""))}
          />
        </div>
      </FieldShell>
    </FieldFrame>
  );
}
