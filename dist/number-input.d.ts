import { NumberFieldRootProps } from '@base-ui/react/number-field';
import * as React from 'react';
import { N as NumberInputLabels } from './labels-DPrh0se9.js';

type NumberInputSize = "sm" | "md" | "lg";
type NumberInputVariant = "horizontal" | "vertical";
/** Same signature as Base UI's `NumberField.Root#onValueChange`. */
type NumberInputOnValueChange = NonNullable<NumberFieldRootProps["onValueChange"]>;
interface NumberInputProps {
    /** Control height/padding/text size. @default "md" */
    size?: NumberInputSize;
    /** `horizontal` = Minus/Plus flanking the field; `vertical` = a stacked chevron column at the end. @default "vertical" */
    variant?: NumberInputVariant;
    /** Visible label (`Field.Label`), auto-associated with the control. */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Accepts rich content; hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Error state: red border + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Disables the field and both steppers. @default false */
    disabled?: boolean;
    /** Value stays readable but locked. @default false */
    readOnly?: boolean;
    /** Marks the hidden input required for form submission. @default false */
    required?: boolean;
    /** Suppress the label's visual `*` while keeping `required` semantics. @default false */
    hideRequiredIndicator?: boolean;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`w-32`). @default true */
    fullWidth?: boolean;
    /** Fade the overflowing edge of the value as a scroll hint instead of a hard clip. @default false */
    scrollFade?: boolean;
    /** Placeholder shown when empty. */
    placeholder?: string;
    /** Name of the hidden input (form integration). */
    name?: string;
    /** Id of the underlying input. */
    id?: string;
    /** Controlled numeric value (`null` = empty). */
    value?: number | null;
    /** Uncontrolled initial value. */
    defaultValue?: number;
    /** Minimum value (clamps stepping). */
    min?: number;
    /** Maximum value (clamps stepping). */
    max?: number;
    /** Amount per step. `"any"` disables step validation. @default 1 */
    step?: number | "any";
    /** Step while the Alt key is held. @default 0.1 */
    smallStep?: number;
    /** Step while the Shift key is held. @default 10 */
    largeStep?: number;
    /** `Intl.NumberFormat` options (e.g. currency, percent). */
    format?: Intl.NumberFormatOptions;
    /** Fires when the numeric value changes. */
    onValueChange?: NumberInputOnValueChange;
    /** Accessible name when no visible `label` is provided. */
    "aria-label"?: string;
    /** Override the component's own copy — the two stepper names. Merges under
     *  `<JenosizeUIProvider labels={{ numberInput }}>`; see `docs/i18n-policy.md`. */
    labels?: NumberInputLabels;
    /** Start slot: a **node** renders as an icon, a **string** as a muted text affix (`"$"`). Sits
     *  INSIDE the stepper segment, which stays flush at the edge (the ordering rule). */
    leading?: React.ReactNode;
    /** End slot: a **node** renders as an icon; a **string** as a muted text affix (`"kg"`, `"%"`). */
    trailing?: React.ReactNode;
    /** Bordered/interactive segment flush to the START edge. Nests inside the stepper, so its outer
     *  corner stays square. @see InputAddon */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge. @see InputAddon */
    trailingAddon?: React.ReactNode;
    /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
}
declare function NumberInput(props: NumberInputProps): React.JSX.Element;

export { NumberInput, type NumberInputOnValueChange, type NumberInputProps, type NumberInputSize, type NumberInputVariant };
