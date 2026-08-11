/* `<Form.Array>` — dynamic rows without an instance (docs/form-api-v2.md §4.6).
 *
 * v1 made you reach for `useFieldArray({ control })` and hand-write template
 * paths (`invites.${index}.email`). Here the array owns the field-name prefix
 * through context, so a row's fields are written with short names, and the
 * array-level rules (`min` / `max` / `unique`) render their message where the
 * user is looking instead of hiding in `errors.invites.root`. */

import * as React from "react";
import { useFieldArray, useFormContext, useFormState } from "react-hook-form";

import { Button, type ButtonProps } from "../components/button/Button";
import { FIELD_LABEL_CLASS } from "../components/field/field";
import { cn } from "../lib/cn";
import { useLabels } from "../lib/labels";

import { ArrayPrefixProvider, useArrayPrefix, useRegisterField } from "./context";
import { BOUND_FIELDS, type ScopedFields } from "./fields";
import { FORM_LABELS } from "./labels";
import { resolveMessage, useFormMessages } from "./messages";
import { getPath } from "./rules";

import type { FormMessagesValue } from "./messages";
import type { JzForm } from "./useForm";
import type { FieldArray, FieldArrayPath, FieldValues } from "react-hook-form";

/** The shape of one row, derived from the array field it belongs to. */
type RowOf<TFieldValues extends FieldValues, TName extends FieldArrayPath<TFieldValues>> =
  FieldArray<TFieldValues, TName> extends FieldValues ? FieldArray<TFieldValues, TName> : FieldValues;

/** `Form.Array` / `row.Array` as the instance-bound namespace exposes it: the
 *  scope already fixes which array fields exist, so there is no `form` prop. */
export type BoundArray<TFieldValues extends FieldValues, TScope extends FieldValues> = <TName extends FieldArrayPath<TScope>>(
  props: Omit<FormArrayProps<TFieldValues, TScope, TName>, "form">
) => React.ReactElement;

/**
 * What the children render-function receives for each row.
 *
 * The bound controls arrive re-typed for THIS row (`row.Input name="email"`),
 * which is how a row field stays short and still type-checked: `name` is
 * validated against the row's shape, not the whole form's. They are the same
 * component references as `Form.Input` & friends, so nothing remounts.
 */
export type FormArrayRow<TFieldValues extends FieldValues = FieldValues, TRow extends FieldValues = FieldValues> = ScopedFields<TFieldValues, TRow> & {
  /** Row position, 0-based. */
  index: number;
  first: boolean;
  last: boolean;
  /** Current row count. */
  count: number;
  /** Remove this row (a no-op at `min`). */
  remove: () => void;
  /** Stable remove Button, already wired + disabled at `min`. */
  // eslint-disable-next-line @typescript-eslint/naming-convention
  Remove: typeof FormArrayRemove;
};

interface RowContextValue {
  index: number;
  remove: () => void;
  canRemove: boolean;
}

const RowContext = React.createContext<RowContextValue | null>(null);

/** The per-row remove Button. A module-level component (never re-created inside
 *  the render fn) so a row's button keeps its identity — and its focus. */
export function FormArrayRemove({ children, ...rest }: Omit<ButtonProps, "onClick" | "type">) {
  // Before the early return — a hook cannot sit after one.
  const t = useLabels("form", FORM_LABELS, undefined);
  const row = React.useContext(RowContext);
  if (!row) return null;
  return (
    <Button
      type="button"
      variant="tertiary"
      iconOnly={!children}
      aria-label={children ? undefined : t.removeRow}
      {...rest}
      disabled={!row.canRemove || rest.disabled}
      onClick={row.remove}
    >
      {children}
    </Button>
  );
}
FormArrayRemove.displayName = "Form.Array.Remove";

export interface FormArrayProps<
  TFieldValues extends FieldValues,
  TScope extends FieldValues = TFieldValues,
  TName extends FieldArrayPath<TScope> = FieldArrayPath<TScope>,
> {
  /** The instance, injected by the namespace `useForm()` returns — never written by
   *  hand (`Form.Array` and `row.Array` both arrive already scoped, which is what
   *  types `name` against the real array fields and `row.*` against the row shape).
   *  Runtime wiring comes from context when it is absent. */
  form?: JzForm<TFieldValues>;
  /** The array field (`"invites"`). Row fields are then written relative to it. */
  name: TName;
  /** Group label above the rows. */
  label?: React.ReactNode;
  /** Muted helper under the label. */
  hint?: React.ReactNode;
  /** Fewest rows allowed — also the point where Remove goes disabled. */
  min?: number;
  /** Most rows allowed — also the point where Add goes disabled. */
  max?: number;
  /** Key inside a row that must not repeat (`unique="email"`). */
  unique?: keyof RowOf<TScope, TName> & string;
  /** The blank row appended by Add. */
  empty: RowOf<TScope, TName>;
  /** Label of the add button. Pass `null` to render no add button. @default "Add" */
  addLabel?: React.ReactNode;
  /** Message overrides for this array's rules. */
  messages?: FormMessagesValue;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
  children: (row: FormArrayRow<TFieldValues, RowOf<TScope, TName>>) => React.ReactNode;
}

export function FormArray<
  TFieldValues extends FieldValues,
  TScope extends FieldValues = TFieldValues,
  TName extends FieldArrayPath<TScope> = FieldArrayPath<TScope>,
>({ form, name, label, hint, min, max, unique, empty, addLabel, messages, className, children }: FormArrayProps<TFieldValues, TScope, TName>) {
  const t = useLabels("form", FORM_LABELS, undefined);
  const prefix = useArrayPrefix();
  const path = `${prefix}${name}`;
  // `form` is a type channel; a nested `row.Array` omits it and rides the context.
  const context = useFormContext<TFieldValues>();
  const resolvedControl = form?.control ?? context.control;
  const appMessages = useFormMessages();

  const { fields, append, remove } = useFieldArray({ control: resolvedControl, name: path as never });
  const addRef = React.useRef<HTMLButtonElement>(null);
  const { errors, isSubmitted } = useFormState({ control: resolvedControl, name: path as never });

  /**
   * Adding or removing a row CHANGES THE VALUE the array-level rules judge — the
   * count for `min`/`max`, the sibling set for `unique` and for any row `check`
   * that reads the other rows. RHF only re-validates on input events, so without
   * this the row you just deleted leaves its verdict behind ("Overlaps another
   * slot" on the one row left, "Add at least 2" after you added the second).
   * Gated on `isSubmitted` to keep the house policy: no errors before the first
   * submit, live corrections after it.
   */
  const revalidate = React.useCallback(() => {
    if (isSubmitted) void context.trigger();
  }, [isSubmitted, context]);

  // Removing a row also unmounts the button that was just activated, which would
  // drop focus on `document.body` — a keyboard user loses their place in the form.
  // Hand it to Add (the only control guaranteed to survive).
  const removeRow = React.useCallback(
    (index: number) => {
      remove(index);
      revalidate();
      requestAnimationFrame(() => addRef.current?.focus());
    },
    [remove, revalidate]
  );

  const addRow = React.useCallback(() => {
    append(empty as never);
    revalidate();
  }, [append, empty, revalidate]);

  // Array-level rules ride the same registry as every field. The error is stored
  // at `<name>.root` (RHF's own convention) so it can't collide with the row
  // errors that live at `<name>.<i>.<field>`.
  const uniqueMessage = resolveMessage(
    "unique",
    { name: path, label: typeof label === "string" ? label : undefined, value: undefined, values: {} },
    messages,
    appMessages
  );
  useRegisterField<TFieldValues>({
    name: path,
    kind: "array",
    label: typeof label === "string" ? label : undefined,
    messages,
    errorPath: `${path}.root`,
    validate: {
      ...(min !== undefined && { minItems: min }),
      ...(max !== undefined && { maxItems: max }),
      ...(unique && {
        check: (rows: unknown) => {
          const keys = (rows as Record<string, unknown>[])
            .map((row) =>
              String(row?.[unique] ?? "")
                .trim()
                .toLowerCase()
            )
            .filter(Boolean);
          return new Set(keys).size !== keys.length ? uniqueMessage : false;
        },
      }),
    } as never,
  });

  const rootError = (getPath(errors, `${path}.root`) as { message?: string } | undefined)?.message;
  const baseId = React.useId();
  const labelId = `${baseId}-label`;
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;
  // The hint is swapped for the error, exactly like the Field frames do.
  const describedBy = rootError ? errorId : hint ? hintId : undefined;
  // Type-only re-scope: the same component references, now checked against the row.
  const rowFields = ROW_NAMESPACE as unknown as ScopedFields<TFieldValues, RowOf<TScope, TName>>;
  const count = fields.length;
  const canRemove = count > (min ?? 0);
  const canAdd = max === undefined || count < max;

  return (
    // A labelled `role="group"`, the same shape `FieldGroupFrame` uses for the
    // other many-control fields (AGENTS §6): a plain element named via
    // `aria-labelledby` — never a <label>, which would activate one control —
    // plus the hint/array-level error wired through `aria-describedby` so a
    // screen reader announces "Invite teammates, Add at least 1" instead of
    // stranding that message next to nothing.
    <div
      {...(label ? { role: "group", "aria-labelledby": labelId } : {})}
      {...(describedBy ? { "aria-describedby": describedBy } : {})}
      className={cn("flex flex-col gap-3", className)}
    >
      {label ? (
        <div className="flex flex-col gap-0.5">
          <span id={labelId} className={FIELD_LABEL_CLASS}>
            {label}
          </span>
          {hint && !rootError ? (
            <span id={hintId} className="text-sm text-tertiary">
              {hint}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        {fields.map((field, index) => (
          <ArrayRow key={field.id} prefix={`${name}.${index}.`} index={index} remove={() => removeRow(index)} canRemove={canRemove}>
            {children({
              ...rowFields,
              index,
              first: index === 0,
              last: index === count - 1,
              count,
              remove: () => removeRow(index),
              Remove: FormArrayRemove,
            })}
          </ArrayRow>
        ))}
      </div>

      {rootError ? (
        <span id={errorId} className="text-sm text-error-primary">
          {rootError}
        </span>
      ) : null}

      {addLabel === null ? null : (
        <div>
          <Button ref={addRef} type="button" variant="secondary" size="sm" disabled={!canAdd} onClick={addRow}>
            {addLabel ?? t.addRow}
          </Button>
        </div>
      )}
    </div>
  );
}
FormArray.displayName = "Form.Array";

function ArrayRow({
  prefix,
  index,
  remove,
  canRemove,
  children,
}: {
  prefix: string;
  index: number;
  remove: () => void;
  canRemove: boolean;
  children: React.ReactNode;
}) {
  const row = React.useMemo(() => ({ index, remove, canRemove }), [index, remove, canRemove]);
  return (
    <RowContext.Provider value={row}>
      <ArrayPrefixProvider prefix={prefix}>{children}</ArrayPrefixProvider>
    </RowContext.Provider>
  );
}

/** `BOUND_FIELDS` + the nested-array entry. Frozen at module scope so every row
 *  gets the SAME references — `row.Array` inside a row composes its prefix
 *  through context exactly like the top-level one. */
const ROW_NAMESPACE = { ...BOUND_FIELDS, Array: FormArray };
