import * as React from 'react';
import { b as Option } from './options-CPEIgjtd.js';

type CheckboxGroupOrientation = "vertical" | "horizontal";
/** A data-first option for `CheckboxGroup` `options` — the flat-props shape each
 *  child `Checkbox` already takes. `label` is a **required string** (the item's
 *  accessible name), not the base's optional `ReactNode` (AGENTS §11: each
 *  data-first control extends the shared `Option` base with its own fields,
 *  mirroring `RadioOption`). */
interface CheckboxGroupOption<V extends string = string> extends Option<V> {
    /** Primary text; also the item's accessible name. */
    label: string;
    /** Optional secondary text rendered under the label. */
    hint?: string;
}
interface CheckboxGroupProps<V extends string = string> extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "color"> {
    /** Controlled ticked values (each child `Checkbox`'s `value`). Pair with `onValueChange`.
     *  **Checked against `options`** — `V` is inferred from the values you passed there, so one bad
     *  member is a compile error instead of a box that never appears ticked. `NoInfer` keeps this prop
     *  out of inference so the union can't widen to admit it. A widened `options` annotation leaves
     *  `V = string` (unchanged behaviour). See `docs/type-safety-policy.md`. */
    value?: NoInfer<V>[];
    /** Initially ticked values (uncontrolled) — checked against `options` like {@link value}. */
    defaultValue?: NoInfer<V>[];
    /** Fires when any checkbox in the group toggles, with the next value array and the native event. */
    onValueChange?: (value: V[], event: Event) => void;
    /** Data-first options — renders one `Checkbox` per entry. The canonical API;
     *  `children` (raw `Checkbox value="…"`s) still work and render after them. */
    options?: readonly CheckboxGroupOption<V>[];
    /** Renders a tri-state “select all” parent checkbox above the items: dash while
     *  the selection is partial, check when every value is ticked, empty when none.
     *  Toggling it ticks/unticks the whole group (Base UI parent-checkbox logic —
     *  disabled children keep their state). */
    selectAllLabel?: React.ReactNode;
    /** Every value the parent checkbox controls. Defaults to `options` values; pass
     *  explicitly when composing `children` with your own `<Checkbox parent />`. */
    allValues?: readonly NoInfer<V>[];
    /** Control + text scale; inherited by every child (a child's own `size` wins). @default "md" */
    size?: CheckboxSize;
    /** Stack items in a column or a wrapping row. @default "vertical" */
    orientation?: CheckboxGroupOrientation;
    /** Disables every checkbox in the group. @default false */
    disabled?: boolean;
    /** Visible label naming the whole group (`aria-labelledby`-associated). Omit and
     *  pass `aria-label`/`aria-labelledby` for a group with no visible heading. */
    label?: React.ReactNode;
    /** Append a required `*` after the group label. @default false */
    required?: boolean;
    /** Suppress the visual required `*` while keeping `required` semantics. @default false */
    hideRequiredIndicator?: boolean;
    /** Help-circle tooltip after the group label (title line). */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip}. */
    tooltipDescription?: string;
    /** Helper text under the group; hidden while an error shows. */
    hint?: React.ReactNode;
    /** Error state for the whole group: red rings + error focus rings and `aria-invalid` on every child. @default false */
    invalid?: boolean;
    /** Optional error message rendered below the group. A truthy `error` also implies `invalid`. */
    error?: string;
    /** Render every item as a bordered card whose border turns brand when checked. @default false */
    bordered?: boolean;
    /** Whether the group column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the group with a width in `className`. @default true */
    fullWidth?: boolean;
    /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
    /** Escape hatch: raw `<Checkbox value="…" />` children (and/or your own markup —
     *  e.g. a table whose rows contain grouped checkboxes). Prefer `options`. */
    children?: React.ReactNode;
}
/**
 * Shared state for a set of checkboxes (Base UI CheckboxGroup): one `value`
 * string array instead of N booleans, with an optional one-liner tri-state
 * “select all” parent (`selectAllLabel`). Data-first `options` is the canonical
 * API (AGENTS §11); `children` stay as the composition escape hatch.
 */
declare function CheckboxGroup<V extends string = string>(props: CheckboxGroupProps<V>): React.JSX.Element;
declare namespace CheckboxGroup {
    var displayName: string;
}

/** `md` = 16px box (the default; UUI's `sm`) · `lg` = 20px box (UUI's `md`).
 *  There is no `sm` — see the NAMING note in `field/option-row.tsx`. */
type CheckboxSize = "md" | "lg";
interface CheckboxProps extends React.AriaAttributes {
    /** Control + text size. `md` = 16px box (default), `lg` = 20px box. Inherited
     *  from an enclosing `CheckboxGroup` when omitted. @default "md" */
    size?: CheckboxSize;
    /** Visible label text. Renders the text column; clicking it toggles the box. */
    label?: React.ReactNode;
    /** Optional supporting/hint text under the label. Linked via `aria-describedby`. */
    hint?: React.ReactNode;
    /** Controlled checked state. Pair with `onCheckedChange`. */
    checked?: boolean;
    /** Initial checked state when uncontrolled. @default false */
    defaultChecked?: boolean;
    /** Tri-state "mixed" visual (dash); sets `aria-checked="mixed"`. @default false */
    indeterminate?: boolean;
    /** Fires on toggle with the next checked value and the originating native event. */
    onCheckedChange?: (checked: boolean, event: Event) => void;
    /** Non-interactive + muted styling. @default false */
    disabled?: boolean;
    /** Marks the field required for form submission (`aria-required`). @default false */
    required?: boolean;
    /** Error state: red border + error focus ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (Base UI `Field.Error`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Wrap the box + text in a full-width card whose border turns brand when checked. @default false */
    bordered?: boolean;
    /** Form field name for the hidden native input. */
    name?: string;
    /** Submitted value when checked (standalone `@default "on"`). Inside a
     *  `CheckboxGroup` there is **no default** — the value is the checkbox's
     *  identity in the group's `value` array, so each child must pass its own. */
    value?: string;
    /** Marks this checkbox as the tri-state “select all” parent of the enclosing
     *  `CheckboxGroup` (requires the group's `allValues`). Base UI then drives its
     *  checked/indeterminate state from the group. No effect outside a group.
     *  Prefer the group's `selectAllLabel` one-liner. @default false */
    parent?: boolean;
    /** Input id; auto-generated for label association if omitted. */
    id?: string;
    /** Ref forwarded to the hidden native input (Base UI passthrough). */
    inputRef?: React.Ref<HTMLInputElement>;
    /** **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`. */
    className?: string;
}
declare function Checkbox(props: CheckboxProps): React.JSX.Element;

export { Checkbox, CheckboxGroup, type CheckboxGroupOption, type CheckboxGroupOrientation, type CheckboxGroupProps, type CheckboxProps, type CheckboxSize };
