import * as React from "react";
import { Controller, useFormContext } from "react-hook-form";

import { useFieldName } from "./context";

import type { Control, ControllerFieldState, ControllerRenderProps, FieldPath, FieldValues } from "react-hook-form";

export interface FormFieldRenderArgs<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>> {
  field: ControllerRenderProps<TFieldValues, TName>;
  fieldState: ControllerFieldState;
  /** `fieldState.invalid`. */
  invalid: boolean;
  /** The resolved message, ready for `Field.Error`. */
  error: string | undefined;
}

export interface FormFieldProps<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>> {
  name: TName;
  /** Defaults to the surrounding <Form>'s control. */
  control?: Control<TFieldValues>;
  /** Set by the bound variants, which have already resolved the `<Form.Array>`
   *  prefix — keeps the name from being prefixed twice. @default false */
  absolute?: boolean;
  render: (args: FormFieldRenderArgs<TFieldValues, TName>) => React.ReactElement;
}

/**
 * The generic Controller binder + escape hatch. Surfaces `{ field, fieldState,
 * invalid, error }` so any jenosizeui control can be wired to the form.
 *
 * Note it registers NO rules — the registry only knows about `validate` bags, so
 * a hand-wired control is validated by whatever bound field it sits next to, or
 * not at all. Reach for a bound control unless the control itself is bespoke.
 */
export function FormField<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>>(
  props: FormFieldProps<TFieldValues, TName>
) {
  const { name, control, absolute = false, render } = props;
  const ctx = useFormContext<TFieldValues>();
  const prefixed = useFieldName(name) as TName;
  const resolvedName = absolute ? name : prefixed;
  const resolvedControl = control ?? ctx.control;
  return (
    <Controller<TFieldValues, TName>
      name={resolvedName}
      control={resolvedControl}
      render={({ field, fieldState }) => render({ field, fieldState, invalid: fieldState.invalid, error: fieldState.error?.message })}
    />
  );
}
