import { useFormContext } from "react-hook-form";

import { Button, type ButtonProps } from "../components/button/Button";
import { Checkbox, type CheckboxProps } from "../components/checkbox/Checkbox";
import { Combobox, type ComboboxProps, type ComboboxRootProps } from "../components/combobox/Combobox";
import { DateInput, type DateInputProps } from "../components/date-input/DateInput";
import { FileInput, type FileInputProps } from "../components/file-input/FileInput";
import { Input, type InputProps } from "../components/input/Input";
import { NumberInput, type NumberInputProps } from "../components/number-input/NumberInput";
import { PaymentInput, type PaymentInputProps } from "../components/payment-input/PaymentInput";
import { RadioGroup, type RadioGroupProps } from "../components/radio/Radio";
import { Select, type SelectProps } from "../components/select/Select";
import { Switch, type SwitchProps } from "../components/switch/Switch";
import { TagInput, type TagInputProps } from "../components/tag-input/TagInput";
import { Textarea, type TextareaProps } from "../components/textarea/Textarea";

import { FormField } from "./FormField";

import type * as React from "react";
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

/** Data-first (AGENTS §11): pass `options` and the callable `<Select>` renders the
 *  whole Trigger+Content tree. Omit `options` to compose `Select.Trigger` /
 *  `Select.Content` children yourself (the compound escape hatch). */
export function FormSelect<TFieldValues extends FieldValues = FieldValues>({ name, control, children, ...rest }: Bound<SelectProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <Select {...rest} name={field.name} value={field.value ?? null} onValueChange={(value) => field.onChange(value)} invalid={invalid} error={error}>
          {children}
        </Select>
      )}
    />
  );
}

export type FormComboboxProps<TFieldValues extends FieldValues = FieldValues> = Bound<Omit<ComboboxProps, "options">, TFieldValues> & {
  /** Data-first (AGENTS §11): rows rendered + filtered from data by the callable
   *  `<Combobox>`. Omit to compose `Combobox.Input`/`Content` children yourself. */
  options?: ComboboxProps["options"];
  children?: React.ReactNode;
};

export function FormCombobox<TFieldValues extends FieldValues = FieldValues>({ name, control, options, children, ...rest }: FormComboboxProps<TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) =>
        options === undefined ? (
          <Combobox.Root
            {...(rest as ComboboxRootProps)}
            name={field.name}
            value={field.value ?? null}
            onValueChange={(value) => field.onChange(value)}
            invalid={invalid}
            error={error}
          >
            {children}
          </Combobox.Root>
        ) : (
          <Combobox
            {...rest}
            options={options}
            name={field.name}
            value={field.value ?? null}
            onValueChange={(value) => field.onChange(value)}
            invalid={invalid}
            error={error}
          />
        )
      }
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

export function FormNumberInput<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<NumberInputProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <NumberInput {...rest} name={field.name} value={field.value ?? null} onValueChange={(value) => field.onChange(value)} invalid={invalid} error={error} />
      )}
    />
  );
}

export function FormDateInput<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<DateInputProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <DateInput {...rest} name={field.name} value={field.value ?? null} onValueChange={(iso) => field.onChange(iso)} invalid={invalid} error={error} />
      )}
    />
  );
}

export function FormTagInput<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<TagInputProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <TagInput {...rest} name={field.name} value={field.value ?? []} onValueChange={(tags) => field.onChange(tags)} invalid={invalid} error={error} />
      )}
    />
  );
}

export function FormPaymentInput<TFieldValues extends FieldValues = FieldValues>({ name, control, ...rest }: Bound<PaymentInputProps, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <PaymentInput {...rest} name={field.name} value={field.value ?? ""} onValueChange={(value) => field.onChange(value)} invalid={invalid} error={error} />
      )}
    />
  );
}

/** FileInput is write-only (no `value` prop) — selections flow INTO the field via
 *  `onFilesChange`; programmatic resets don't clear the native picker's text. */
export function FormFileInput<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  ...rest
}: Bound<Omit<FileInputProps, "onFilesChange">, TFieldValues>) {
  return (
    <FormField<TFieldValues>
      name={name}
      control={control}
      render={({ field, invalid, error }) => (
        <FileInput {...rest} name={field.name} onFilesChange={(files) => field.onChange(files)} invalid={invalid} error={error} />
      )}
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
