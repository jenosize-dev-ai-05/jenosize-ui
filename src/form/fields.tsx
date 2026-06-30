import { useFormContext } from "react-hook-form";

import { Button, type ButtonProps } from "../components/button/Button";
import { Checkbox, type CheckboxProps } from "../components/checkbox/Checkbox";
import { Combobox, type ComboboxRootProps } from "../components/combobox/Combobox";
import { Input, type InputProps } from "../components/input/Input";
import { RadioGroup, type RadioGroupProps } from "../components/radio/Radio";
import { Select, type SelectRootProps } from "../components/select/Select";
import { Switch, type SwitchProps } from "../components/switch/Switch";
import { Textarea, type TextareaProps } from "../components/textarea/Textarea";

import { FormField } from "./FormField";

import type { Control, FieldPath, FieldValues } from "react-hook-form";

/** Component props minus everything the adapter drives, plus name/control. */
type Bound<P, TFieldValues extends FieldValues> = Omit<
  P,
  "value" | "defaultValue" | "onChange" | "onValueChange" | "onCheckedChange" | "onBlur" | "checked" | "invalid" | "error" | "name"
> & {
  name: FieldPath<TFieldValues>;
  control?: Control<TFieldValues>;
};

export function FormInput<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<InputProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <Input {...rest} name={field.name} value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} invalid={invalid} error={error} />
      )}
    />
  );
}

export function FormTextarea<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<TextareaProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <Textarea {...rest} name={field.name} value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} invalid={invalid} error={error} />
      )}
    />
  );
}

export function FormSelect<TFieldValues extends FieldValues = FieldValues>({ name, control, children, ...rest }: Bound<SelectRootProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <Select.Root {...rest} name={field.name} value={field.value ?? null} onValueChange={(value) => field.onChange(value)} invalid={invalid} error={error}>
          {children}
        </Select.Root>
      )}
    />
  );
}

export function FormCombobox<TFieldValues extends FieldValues = FieldValues>({ name, control, children, ...rest }: Bound<ComboboxRootProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <Combobox.Root {...rest} name={field.name} value={field.value ?? null} onValueChange={(value) => field.onChange(value)} invalid={invalid} error={error}>
          {children}
        </Combobox.Root>
      )}
    />
  );
}

export function FormCheckbox<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<CheckboxProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <Checkbox {...rest} name={field.name} checked={!!field.value} onCheckedChange={(checked) => field.onChange(checked)} invalid={invalid} error={error} />
      )}
    />
  );
}

export function FormRadioGroup<TFieldValues extends FieldValues = FieldValues>({ name, control, children, ...rest }: Bound<RadioGroupProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <RadioGroup {...rest} name={field.name} value={field.value ?? ""} onValueChange={(value) => field.onChange(value)} invalid={invalid} error={error}>
          {children}
        </RadioGroup>
      )}
    />
  );
}

/** Note: Switch is not Field-based, so it has no inline error slot. */
export function FormSwitch<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<SwitchProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field }) => <Switch {...rest} name={field.name} checked={!!field.value} onCheckedChange={(checked) => field.onChange(checked)} />}
    />
  );
}

/** A submit Button that reflects the form's `isSubmitting` as its loading state. */
export function FormSubmit({ children, ...rest }: Omit<ButtonProps, "type">) {
  const { formState } = useFormContext();
  return (
    <Button type="submit" loading={formState.isSubmitting} {...rest}>
      {children}
    </Button>
  );
}
