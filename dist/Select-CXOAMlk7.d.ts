import { Select as Select$1 } from '@base-ui/react/select';
import * as React from 'react';
import { M as MultiDisplay } from './multi-value-CJb_tnvi.js';
import { O as OptionList, L as ListboxOption, a as ListboxAction } from './options-CPEIgjtd.js';
import { S as SelectLabels } from './labels-C992bt7G.js';

type SelectSize = "sm" | "md" | "lg";
/** How the trigger renders the selected value(s) when `multiple` — the shared list-family
 *  contract (`field/multi-value.tsx`), identical on `Combobox`. */
type SelectDisplay = MultiDisplay;
/** Trailing/leading selection marker on each row. Defaults to `checkbox` for
 *  multi-select (Untitled UI `/multi-select`) and `checkmark` for single. */
type SelectIndicator = "checkmark" | "checkbox";
/** Which edge the checkbox marker sits on (checkbox mode only — the checkmark
 *  is always trailing, exactly like Untitled UI's `SelectItem`). */
type SelectIndicatorAlign = "left" | "right";
type SelectOption<V extends string = string> = ListboxOption<V>;
interface SelectRootProps<Value extends string = string, Multiple extends boolean | undefined = false> extends Omit<Select$1.Root.Props<Value, Multiple>, "onValueChange" | "items" | "value" | "defaultValue"> {
    /** The current selection. **Checked against `options`:** `Value` is inferred from the values you
     *  passed there, so a value that isn't one of them is a compile error rather than a silent
     *  no-selection at runtime. `NoInfer` is what makes that work — without it TypeScript would infer
     *  `Value` from this prop TOO and widen the union to include the typo. Widened `options` (e.g.
     *  `const OPTS: SelectOption[]`) leave `Value = string`, i.e. unchanged behaviour.
     *  See `docs/type-safety-policy.md`. */
    value?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
    /** Uncontrolled initial selection — checked against `options` exactly like {@link value}. */
    defaultValue?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
    /** Fires when the selection changes (`value` is an array when `multiple`). */
    onValueChange?: (value: (Multiple extends true ? Value[] : Value) | (Multiple extends true ? never : null), event: Event) => void;
    /** Layout/spacing only on the field column (margin, width, flex/grid placement), merged via
     *  `cn()` — the same contract as every other Field control, and the ONLY class hook (there is
     *  no `triggerClassName`). The trigger FILLS the column, so a width utility here sizes it: a
     *  `w-*` pins it, a `max-w-*` caps it, a `min-w-*` floors it. Never restyles internals. */
    className?: string;
    /** Whether the field column (label + trigger + hint) takes `w-full` — the same contract as every
     *  other Field control, so a Select behaves inside a flex row / grid cell exactly like an Input
     *  does. Only OBSERVABLE where the parent would otherwise let the column shrink-to-fit; in a
     *  plain block container it fills either way. Bound it with a width in `className` (`w-40`).
     *  @default true */
    fullWidth?: boolean;
    /** The rows to render — a flat list or nested `{ label, options }` groups; also the
     *  mirror source for the trigger and the multi-select chips. */
    options?: OptionList<SelectOption<Value>>;
    /** Density of trigger + items; shared with descendants via context. @default "md" */
    size?: SelectSize;
    /** Per-row selection marker. @default `multiple ? "checkbox" : "checkmark"` */
    selectionIndicator?: SelectIndicator;
    /** Which edge the `checkbox` marker sits on (checkbox mode only — the checkmark
     *  is always trailing, as in Untitled UI's `SelectItem`). @default "left" */
    selectionIndicatorAlign?: SelectIndicatorAlign;
    /** Visible label above the trigger (`Field.Label`, associated via `aria-labelledby`). */
    label?: string;
    /** Suppress the visual required `*` while keeping `required` semantics (UUI parity). */
    hideRequiredIndicator?: boolean;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the trigger (`Field.Description`). Hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Error state: red border + error ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (Base UI `Field.Error`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Drop the trigger's own box so it sits FLUSH inside an `<Input>` add-on slot. Bypasses the
     *  field chrome — no `label`/`hint`/`error`; use `aria-label`. See `docs/seamless-policy.md`.
     *  @default false */
    seamless?: boolean;
    /**
     * Accessible name for the TRIGGER, when there is no visible `label` to name it.
     *
     * Declared explicitly rather than inherited: `Select.Root` renders no DOM node, so an ARIA
     * attribute left to flow through `...rest` reaches it and is silently dropped — the same trap
     * `className` is pulled out of `rest` to avoid. This is the ONLY way to name a `seamless` select,
     * which by design renders no field chrome, and without it the trigger's computed name falls back to
     * its current VALUE — announcing its state instead of its purpose, with no axe violation to show for
     * it (a combobox whose content is its value does have *a* name).
     */
    "aria-label"?: string;
    /** Ids of elements naming the trigger. Wins over the generated `label` id — an explicit reference is
     *  the more specific statement. */
    "aria-labelledby"?: string;
}
/** A pinned footer action row (create / see-all / manage / bulk / load-more) — shared with
 *  Combobox via {@link ListboxAction}. The component owns the look + keyboard focus. */
type SelectAction = ListboxAction;
interface SelectProps<Value extends string = string, Multiple extends boolean | undefined = false> extends Omit<SelectRootProps<Value, Multiple>, "children"> {
    /** The rows to render — a flat list or nested `{ label, options }` groups. */
    options: OptionList<SelectOption<Value>>;
    /** Text shown (in `--color-text-quaternary`) when nothing is selected. @default "Select…" */
    placeholder?: string;
    /** Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`;
     *  a per-instance key wins. See `docs/i18n-policy.md`. */
    labels?: SelectLabels;
    /** Multi-select trigger layout — the same contract as `Combobox`: `"tags"` renders one
     *  (view-only) pill per selected value, `"count"` a compact `"N selected"` summary.
     *  @default "tags" */
    display?: SelectDisplay;
    /** Trailing muted text next to the count (count display only). */
    supportingText?: React.ReactNode;
    /** Row cap for `display="tags"` — the same contract as `TagInput` and `Combobox`: unset = pills
     *  wrap and the trigger grows · `1` = one row, scrolling sideways at a fixed bar height ·
     *  `n>1` = wrap into n rows, the excess scrolling vertically. Both scroll modes use an edge fade
     *  (no visible scrollbar — the row sits inside a `<button>`). */
    maxRows?: number;
    /** Bounded action row(s) pinned under the options — the opinionated replacement for a
     *  free-form footer. Each is a brand-styled, keyboard-reachable button (create, "see all",
     *  manage, bulk, …). Rendered in order after the options. */
    actions?: SelectAction[];
    /** A muted, non-interactive status line pinned in the footer above the actions
     *  (e.g. `"Showing 10 of 240"` — pairs with a "Load more" action). */
    meta?: React.ReactNode;
    /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. */
    leading?: React.ReactNode;
    /** End slot; sits OUTSIDE the chevron, which shifts inward (the ordering rule —
     *  `src/components/field/shell.tsx`). */
    trailing?: React.ReactNode;
    /** Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`, or
     *  an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge. @see InputAddon */
    trailingAddon?: React.ReactNode;
    /** Copy shown in the popup when `options` yields no rows (an empty array, or groups
     *  whose `options` are all empty). Accepts a node, so an empty-state CTA (e.g. an
     *  "Invite by email" button) is valid — it renders beside, not inside, the listbox. */
    emptyMessage?: React.ReactNode;
}
declare function SelectFlat<Value extends string = string, Multiple extends boolean | undefined = false>(props: SelectProps<Value, Multiple>): React.JSX.Element;
declare namespace SelectFlat {
    var displayName: string;
}
/** Data-first, flat-only Select: `<Select options=… label=… onValueChange=… />` is
 *  the entire public API — no compound parts (see docs/api-policy.md). */
declare const Select: typeof SelectFlat;

export { Select as S, type SelectAction as a, type SelectDisplay as b, type SelectIndicator as c, type SelectIndicatorAlign as d, type SelectOption as e, type SelectProps as f, type SelectRootProps as g, type SelectSize as h };
