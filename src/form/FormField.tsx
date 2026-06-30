import * as React from "react";
import { Controller, useFormContext } from "react-hook-form";

import type { Control, ControllerFieldState, ControllerRenderProps, FieldPath, FieldValues } from "react-hook-form";

export interface FormFieldRenderArgs<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>> {
  field: ControllerRenderProps<TFieldValues, TName>;
  fieldState: ControllerFieldState;
  /** `fieldState.invalid`. */
  invalid: boolean;
  /** `fieldState.error?.message` — the Zod message, ready for `Field.Error`. */
  error: string | undefined;
}

export interface FormFieldProps<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>> {
  name: TName;
  /** Defaults to the surrounding <Form>'s control. */
  control?: Control<TFieldValues>;
  render: (args: FormFieldRenderArgs<TFieldValues, TName>) => React.ReactElement;
}

/**
 * The generic Controller binder + escape hatch. Surfaces `{ field, fieldState,
 * invalid, error }` so any jenosizeui control can be wired to React Hook Form.
 */
export function FormField<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>>(
  props: FormFieldProps<TFieldValues, TName>
) {
  const { name, control, render } = props;
  const ctx = useFormContext<TFieldValues>();
  const resolvedControl = control ?? ctx.control;
  return (
    <Controller<TFieldValues, TName>
      name={name}
      control={resolvedControl}
      render={({ field, fieldState }) => render({ field, fieldState, invalid: fieldState.invalid, error: fieldState.error?.message })}
    />
  );
}
