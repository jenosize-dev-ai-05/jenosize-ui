export { S as Select, a as SelectAction, b as SelectDisplay, c as SelectIndicator, d as SelectIndicatorAlign, e as SelectOption, f as SelectProps, g as SelectRootProps, h as SelectSize } from './Select-Dt5ARIH8.js';
import * as React from 'react';
import { C as ControlSize } from './control-size-CaxQhkKh.js';
import '@base-ui/react/select';
import './multi-value-CJb_tnvi.js';
import './options-CPEIgjtd.js';
import './labels-DPrh0se9.js';

type NativeSelectSize = ControlSize;
/** A native `<option>` row. The native element can only render plain text, so
 *  `label` is a `string` (no rich metadata — that's the styled `Select`). */
interface NativeSelectOption {
    /** The submitted value. Required, unique. */
    value: string;
    /** Visible option text. Falls back to `value`. */
    label?: string;
    /** Marks the option unselectable. */
    disabled?: boolean;
}
interface NativeSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size" | "children" | "className"> {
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
declare function NativeSelect(props: NativeSelectProps): React.JSX.Element;

export { NativeSelect, type NativeSelectOption, type NativeSelectProps, type NativeSelectSize };
