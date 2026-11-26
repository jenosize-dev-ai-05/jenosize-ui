import * as React from 'react';
import { c as ColorPickerValue, a as ColorFormat, b as ColorKind } from './color-value-DYzChVOW.js';
export { C as COLOR_FORMATS, f as formatColor, p as parseColor, g as parseCss, t as toCss, i as toHex } from './color-value-DYzChVOW.js';
import { C as CommitMode } from './picker-draft-BPV3MUPY.js';
import { C as ControlSize } from './control-size-CaxQhkKh.js';
import { c as PopoverSide, P as PopoverAlign } from './shared-CGf2D8ZX.js';
import { a as ColorSwatch, d as GradientValue, c as GradientSwatch } from './GradientPicker-Bv3V3vL_.js';
import { e as ColorPickerLabels } from './labels-CuSlirP_.js';
import '@base-ui/react/popover';

interface ColorInputProps {
    /** The committed value. A solid today; a gradient once `modes` includes one. */
    value?: ColorPickerValue;
    defaultValue?: ColorPickerValue;
    /**
     * Fires when the value COMMITS — live under `commit="instant"`, on Apply under `"confirm"`.
     *
     * **No pick `meta` here, unlike `<ColorPicker>`'s.** Under `"confirm"` the emission belongs to Apply
     * rather than to the pick, so a "which swatch" report would arrive attached to a different gesture
     * than the one that produced it; under `"instant"` it would arrive once per drag frame. A caller who
     * needs the token a swatch came from uses `<ColorPicker>` directly, where the emission IS the pick.
     */
    onValueChange?: (value: ColorPickerValue) => void;
    /**
     * `"instant"` commits every drag frame. `"confirm"` stages a draft and commits only on Apply,
     * rendering the Cancel/Apply footer; Esc and outside-press then behave as Cancel.
     * @default "instant"
     */
    commit?: CommitMode;
    /** Text shown in the trigger when there is no value. @default "Select color" */
    placeholder?: string;
    /** Side of the trigger the popover opens on. @default "bottom" */
    side?: PopoverSide;
    /** Alignment along that side. @default "start" */
    align?: PopoverAlign;
    formats?: readonly ColorFormat[];
    alpha?: boolean;
    modes?: readonly ColorKind[];
    eyedropper?: boolean;
    /** A CSS colour, or a `{ color, label }` whose `color` may be a `var()` — `token("brand-600")` for a house one. See `ColorPicker`. */
    swatches?: readonly (string | ColorSwatch)[];
    onAddSwatch?: (color: string) => void;
    /** Saved GRADIENTS, on the Gradient tab — a whole value, or a `{ gradient, label }`. See `ColorPicker`. */
    gradientSwatches?: readonly (GradientValue | GradientSwatch)[];
    onAddGradientSwatch?: (gradient: GradientValue) => void;
    /** Visible label (`Field.Label`), associated with the trigger via `aria-labelledby`. */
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
    /** Error state: red edge + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (`Field.Error`). A non-empty `error` also implies `invalid`. */
    error?: string;
    /** Disables the trigger; the popover cannot open. @default false */
    disabled?: boolean;
    /** Whether the field column takes `w-full`. Bound the field with a width in `className` instead of
     *  reading this as a hug switch. @default true */
    fullWidth?: boolean;
    /** Start slot: a **node** renders as an icon; a **string** as a muted text affix. */
    leading?: React.ReactNode;
    /** End slot: a node renders as an icon; a string as a muted text affix. */
    trailing?: React.ReactNode;
    /** Bordered/interactive segment flush to the START edge. @see InputAddon */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge. */
    trailingAddon?: React.ReactNode;
    /** Control density: `sm` (h-9) · `md` (h-10, default) · `lg` (h-11). @default "md" */
    size?: ControlSize;
    /** Name of the hidden input, for uncontrolled form submission. */
    name?: string;
    /** Id of the field group. */
    id?: string;
    labels?: ColorPickerLabels;
    /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
}
/** The bar ladder every Field control shares. Spelled out rather than re-exported so the public type
 *  is this component's own, the way `InputSize` and `SelectSize` are. */
type ColorInputSize = ControlSize;
declare function ColorInput(props: ColorInputProps): React.JSX.Element;
declare namespace ColorInput {
    var displayName: string;
}

export { ColorFormat, ColorInput, type ColorInputProps, type ColorInputSize, ColorKind, ColorPickerLabels, ColorPickerValue };
