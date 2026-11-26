import * as React from 'react';
import { O as OptionList, b as Option } from './options-CPEIgjtd.js';

/** `md` = 16px control (the default; UUI's `sm`) · `lg` = 20px control (UUI's
 *  `md`). There is no `sm` — see the NAMING note in `field/option-row.tsx`. */
type RadioGroupSize = "md" | "lg";
type RadioGroupOrientation = "vertical" | "horizontal";
/** A data-first option for `RadioGroup` `options` — the flat-props shape each
 *  `RadioGroup.Item` already takes. `label` is a **required string** (the item's
 *  accessible name), not the base's optional `ReactNode`. */
interface RadioOption<V extends string = string> extends Option<V> {
    /** Primary text; also the item's accessible name. */
    label: string;
    /** Optional secondary text rendered under the label. */
    hint?: string;
    /** Layout/spacing only for this item's row (margin, width, flex/grid placement),
     *  merged via `cn()`. Never restyles internals. */
    className?: string;
}
interface RadioGroupProps<V extends string = string> extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir" | "color" | "children"> {
    /** Controlled selected value. **Checked against `options`** — `V` is inferred from the values you
     *  passed there, so a typo is a compile error instead of a group that silently renders nothing
     *  selected. `NoInfer` keeps this prop out of inference so the union can't widen to admit the typo.
     *  A widened `options` annotation leaves `V = string` (unchanged behaviour).
     *  See `docs/type-safety-policy.md`. */
    value?: NoInfer<V>;
    /** Initial selected value (uncontrolled) — checked against `options` exactly like {@link value}. */
    defaultValue?: NoInfer<V>;
    /** Fires when the selection changes, with the new value and the native event. */
    onValueChange?: (value: V, event: Event) => void;
    /** Control + text scale (`md` = 16px, `lg` = 20px); inherited by every item. @default "md" */
    size?: RadioGroupSize;
    /** Stack items in a column or a wrapping row. @default "vertical" */
    orientation?: RadioGroupOrientation;
    /** Form field name for the emitted hidden input. */
    name?: string;
    /** Disables every item in the group. @default false */
    disabled?: boolean;
    /** Marks the group as required for form submission. @default false */
    required?: boolean;
    /** Visible label naming the whole group (`aria-labelledby`-associated). Omit and
     *  pass `aria-label`/`aria-labelledby` for a group with no visible heading. */
    label?: React.ReactNode;
    /** Suppress the visual required `*` while keeping `required` semantics. @default false */
    hideRequiredIndicator?: boolean;
    /** Help-circle tooltip after the group label (title line). */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip}. */
    tooltipDescription?: string;
    /** Helper text under the group; hidden while an error shows. */
    hint?: React.ReactNode;
    /** Error state: red border + error focus ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (rendered below, linked via `aria-describedby`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Render each item as a bordered card whose border turns brand when selected. @default false */
    bordered?: boolean;
    /** Whether the group column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the group with a width in `className`. @default true */
    fullWidth?: boolean;
    /** Data-first options — the canonical (and only) API: renders one radio per
     *  entry. Accepts a flat list or nested `{ label, options }` groups (a titled
     *  cluster). `RadioGroup` is flat-only (no compound parts). */
    options?: OptionList<RadioOption<V>>;
    /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
}
declare function RadioGroupRoot<V extends string = string>(props: RadioGroupProps<V>): React.JSX.Element;
declare namespace RadioGroupRoot {
    var displayName: string;
}
/** Data-first, flat-only (AGENTS §11 / docs/api-policy.md): `<RadioGroup options=… />`
 *  renders the whole radio set from data. No public compound parts. */
declare const RadioGroup: typeof RadioGroupRoot;

export { RadioGroup, type RadioGroupOrientation, type RadioGroupProps, type RadioGroupSize, type RadioOption };
