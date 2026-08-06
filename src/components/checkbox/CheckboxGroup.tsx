import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { FieldGroupFrame, useFieldValidity } from "../field/field";

import { Checkbox, type CheckboxSize } from "./Checkbox";
import { CheckboxGroupStyleContext } from "./group-context";

import type { CheckboxGroupStyleContextValue } from "./group-context";
import type { Option } from "../field/options";

export type CheckboxGroupOrientation = "vertical" | "horizontal";

/** A data-first option for `CheckboxGroup` `options` — the flat-props shape each
 *  child `Checkbox` already takes. `label` is a **required string** (the item's
 *  accessible name), not the base's optional `ReactNode` (AGENTS §11: each
 *  data-first control extends the shared `Option` base with its own fields,
 *  mirroring `RadioOption`). */
export interface CheckboxGroupOption<V extends string = string> extends Option<V> {
  /** Primary text; also the item's accessible name. */
  label: string;
  /** Optional secondary text rendered under the label. */
  hint?: string;
}

export interface CheckboxGroupProps<V extends string = string> extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "color"> {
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

const ORIENTATION: Record<CheckboxGroupOrientation, string> = {
  // Mirrors RadioGroup — UUI's option-group rhythm; horizontal is our house addition.
  vertical: "flex flex-col gap-4",
  horizontal: "flex flex-row flex-wrap gap-x-6 gap-y-3",
};

/** Indent of the items under a `selectAllLabel` parent: box width + row gap
 *  (md 16+8 → pl-6, lg 20+12 → pl-8), so items align with the parent's label. */
const SELECT_ALL_INDENT: Record<CheckboxSize, string> = {
  md: "pl-6",
  lg: "pl-8",
};

/**
 * Shared state for a set of checkboxes (Base UI CheckboxGroup): one `value`
 * string array instead of N booleans, with an optional one-liner tri-state
 * “select all” parent (`selectAllLabel`). Data-first `options` is the canonical
 * API (AGENTS §11); `children` stay as the composition escape hatch.
 */
export function CheckboxGroup<V extends string = string>(props: CheckboxGroupProps<V>) {
  const {
    value,
    defaultValue,
    onValueChange,
    options,
    selectAllLabel,
    allValues,
    size = "md",
    orientation = "vertical",
    disabled = false,
    label,
    required = false,
    hideRequiredIndicator = false,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    bordered = false,
    fullWidth = true,
    className,
    children,
    "aria-labelledby": ariaLabelledby,
    ...rest
  } = props;

  const { isInvalid, showError } = useFieldValidity(invalid, error);

  const reactId = React.useId();
  const labelId = `${reactId}-label`;
  const hasLabel = label != null && label !== "";

  warnNeedsName("CheckboxGroup", hasLabel || ariaLabelledby != null || "aria-label" in rest);

  // The parent checkbox needs the full roster of controlled values. Derived from
  // `options` for the data-first path; explicit `allValues` wins (the children
  // escape hatch, or to exclude a disabled row from “select all”).
  const computedAllValues = React.useMemo(() => allValues ?? options?.map((o) => o.value), [allValues, options]);

  const contextValue = React.useMemo<CheckboxGroupStyleContextValue>(
    () => ({ inGroup: true, size, disabled, invalid: isInvalid, bordered }),
    [size, disabled, isInvalid, bordered]
  );

  const items = (
    <>
      {options?.map((o) => (
        <Checkbox key={o.value} value={o.value} label={o.label} hint={o.hint} disabled={o.disabled} />
      ))}
      {children}
    </>
  );

  return (
    <FieldGroupFrame
      label={label}
      labelId={labelId}
      required={required}
      // Base UI's CheckboxGroup takes no `required`, and `role="group"` cannot carry
      // `aria-required` — so the requirement rides the group's accessible name instead.
      announceRequired
      hideRequiredIndicator={hideRequiredIndicator}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      <BaseCheckboxGroup
        value={value}
        defaultValue={defaultValue}
        // Base UI takes/returns plain `string[]`; at runtime every member is one of the values we
        // rendered from `options`, which is what `V` denotes. Both directions are asserted ONCE here
        // so the public props can carry the narrow union instead of `string`.
        allValues={computedAllValues as string[] | undefined}
        disabled={disabled}
        onValueChange={onValueChange ? (next: string[], details: BaseCheckboxGroup.ChangeEventDetails) => onValueChange(next as V[], details.event) : undefined}
        className={ORIENTATION[orientation]}
        aria-labelledby={hasLabel ? labelId : ariaLabelledby}
        {...rest}
      >
        <CheckboxGroupStyleContext.Provider value={contextValue}>
          {selectAllLabel != null ? (
            <>
              <Checkbox parent label={selectAllLabel} />
              <div className={cn(ORIENTATION[orientation], SELECT_ALL_INDENT[size])}>{items}</div>
            </>
          ) : (
            items
          )}
        </CheckboxGroupStyleContext.Provider>
      </BaseCheckboxGroup>
    </FieldGroupFrame>
  );
}

CheckboxGroup.displayName = "CheckboxGroup";
