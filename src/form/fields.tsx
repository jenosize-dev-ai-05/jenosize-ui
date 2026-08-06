import * as React from "react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";

import { Button, type ButtonProps } from "../components/button/Button";
import { Checkbox, type CheckboxProps } from "../components/checkbox/Checkbox";
import { CheckboxGroup, type CheckboxGroupOption, type CheckboxGroupProps } from "../components/checkbox/CheckboxGroup";
import { Combobox, type ComboboxOption, type ComboboxProps } from "../components/combobox/Combobox";
import { DateInput, type DateInputProps } from "../components/date-input/DateInput";
import { FileTrigger } from "../components/file-trigger/FileTrigger";
import { Input, type InputProps } from "../components/input/Input";
import { NumberInput, type NumberInputProps } from "../components/number-input/NumberInput";
import { PaymentInput, type PaymentInputProps } from "../components/payment-input/PaymentInput";
import { RadioGroup, type RadioOption, type RadioGroupProps } from "../components/radio/Radio";
import { Select, type SelectOption, type SelectProps } from "../components/select/Select";
import { Switch, type SwitchProps } from "../components/switch/Switch";
import { TagInput, type TagInputProps } from "../components/tag-input/TagInput";
import { Textarea, type TextareaProps } from "../components/textarea/Textarea";

import { optionValuesOf, useFieldName, useRegisterField } from "./context";
import { FormField } from "./FormField";

import type { BoundArray } from "./FormArray";
import type { FormMessagesValue } from "./messages";
import type { ArrayValidate, BooleanValidate, DateValidate, EnumValidate, FieldKind, FileValidate, NumberValidate, StringValidate } from "./rules";
import type { JzForm } from "./useForm";
import type { Option, OptionOrGroup } from "../components/field/options";
import type { Control, FieldPath, FieldPathByValue, FieldPathValue, FieldValues } from "react-hook-form";

/**
 * Component props minus everything the adapter drives, plus the form wiring.
 *
 * `required` is omitted along with `value`/`onChange`/…: inside a form,
 * requiredness is declared ONCE, in `validate={{ required }}`, which drives both
 * the visible `*` and the rule (docs/form-api-v2.md §4.3).
 *
 * `TName` is the field's path, INFERRED from the `name` you pass — which is what
 * lets `options` be checked against that one field's union (below). The set it is
 * constrained to comes from the namespace the control was reached through: the
 * whole form for `Form.Input`, the ROW for a `row.Input` inside `<Form.Array>`.
 * `validate` always sees the WHOLE form's values, because that is what the
 * resolver actually passes.
 */
export type BoundProps<P, TFieldValues extends FieldValues, TName, TValidate> = Omit<
  P,
  "value" | "defaultValue" | "onChange" | "onValueChange" | "onCheckedChange" | "onBlur" | "checked" | "invalid" | "error" | "name" | "required"
> & {
  /** The field this control binds to — checked against the form's (or the row's) shape. */
  name: TName;
  /** Defaults to the surrounding `<Form>`'s control. */
  control?: Control<TFieldValues>;
  /** This field's rules — see docs/form-api-v2.md §4.3. */
  validate?: TValidate;
  /** Message overrides for this field only (same keys as `<FormMessages>`). */
  messages?: FormMessagesValue;
};

/**
 * The `value`s a field will accept in its `options`: its own union with `null`
 * dropped, and for a multi-value field (`tools: Tool[]`) the union of its ITEMS.
 * An untyped (`FieldValues`) form falls back to `string`, so the loose form still
 * compiles.
 */
type OptionValueOf<TValue> =
  NonNullable<TValue> extends readonly (infer TItem)[]
    ? TItem extends string
      ? TItem
      : string
    : NonNullable<TValue> extends string
      ? NonNullable<TValue>
      : string;

/**
 * `options` whose every `value` is one the FIELD accepts — the reason
 * `<Form.Select name="venue" options={[{ value: "hall-z" }]}/>` is a compile
 * error and not a runtime shrug.
 *
 * Also the annotation for a shared options const, where the field type is spelled
 * directly: `const VENUES: FieldOptions<Venue> = [...]`.
 */
export type FieldOptions<TValue, TOption extends Option = Option> = OptionOrGroup<Omit<TOption, "value"> & { value: OptionValueOf<TValue> }>[];

/** {@link FieldOptions} for the flat-only lists (CheckboxGroup takes no groups). */
export type FieldFlatOptions<TValue, TOption extends Option = Option> = (Omit<TOption, "value"> & { value: OptionValueOf<TValue> })[];

/**
 * Shared wiring for every bound control: resolve the row-relative name, publish
 * the rules into the form's registry, and derive the visible `*`.
 *
 * `validate={{ required }}` is the SINGLE declaration of requiredness — it drives
 * both the rule and the asterisk, which is why `required` is omitted from the
 * bound props. A conditional `required` subscribes to the values (via `useWatch`);
 * a plain boolean does not, so the common field never re-renders on a keystroke
 * somewhere else in the form.
 */
function useBound<TFieldValues extends FieldValues>(args: {
  name: string;
  kind: FieldKind;
  validate?: { required?: unknown } | undefined;
  label?: React.ReactNode;
  messages?: FormMessagesValue;
  options?: unknown;
  /** `options` is a WINDOW onto a larger set (caller-owned search, creatable), so no `oneOf` rule
   *  can be derived from it — see `optionValuesOf`. */
  partialOptions?: boolean;
  disabled?: boolean;
  control?: Control<TFieldValues>;
}): { path: string; required: boolean } {
  const path = useFieldName(args.name);
  useRegisterField<TFieldValues>({
    name: path,
    kind: args.kind,
    validate: args.validate as never,
    label: args.label,
    messages: args.messages,
    optionValues: args.partialOptions ? undefined : optionValuesOf(args.options),
    disabled: args.disabled,
  });

  const conditional = typeof args.validate?.required === "function";
  const context = useFormContext<TFieldValues>();
  const control = args.control ?? context?.control;
  const values = useWatch({ control, disabled: !conditional }) as TFieldValues;
  const declared = args.validate?.required;
  const required = conditional ? Boolean((declared as (v: TFieldValues) => boolean)(values ?? ({} as TFieldValues))) : declared === true;

  return { path, required };
}

/**
 * Normalise a string field on blur.
 *
 * The resolver trims before validating and hands `onSubmit` the trimmed values
 * (docs/form-api-v2.md §5) — so without this the state the user is looking at
 * ("  ada  ") and the payload that left the form ("ada") would disagree, and
 * `dirtyValues()` / `reset(values)` would disagree with both. Trimming here makes
 * the normalisation VISIBLE and single-sourced.
 *
 * It does NOT call `field.onBlur()`: telling RHF the field was blurred belongs to the
 * `<BlurScope>` in `FormField`, which is the one place that knows the difference between
 * leaving the control and moving around inside it. Doing it here as well would validate
 * this one control twice, and only this one — the other twelve have no `onBlur` prop.
 */
function trimOnBlur(field: { value: unknown; onChange: (value: unknown) => void }) {
  return () => {
    if (typeof field.value === "string" && field.value !== field.value.trim()) field.onChange(field.value.trim());
  };
}

export function FormInput<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<InputProps, TFieldValues, FieldPathByValue<TFieldValues, string>, StringValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "string", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <Input
          {...rest}
          required={required}
          name={field.name}
          value={field.value ?? ""}
          onChange={field.onChange}
          onBlur={trimOnBlur(field)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

export function FormTextarea<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<TextareaProps, TFieldValues, FieldPathByValue<TFieldValues, string>, StringValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "string", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <Textarea
          {...rest}
          required={required}
          name={field.name}
          value={field.value ?? ""}
          onChange={field.onChange}
          onBlur={trimOnBlur(field)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

/** Data-first, flat-only (AGENTS §11): pass `options` and the callable `<Select>`
 *  renders the whole control from data. The valid value set is derived from those
 *  same options — there is no `oneOf` rule to write. */
export function FormSelect<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<SelectProps, TFieldValues, FieldPathByValue<TFieldValues, string | string[] | null>, EnumValidate<TFieldValues> & ArrayValidate<TFieldValues>>) {
  const multiple = (rest as { multiple?: boolean }).multiple === true;
  const { path, required } = useBound<TFieldValues>({
    name,
    kind: multiple ? "array" : "enum",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    disabled: rest.disabled,
    control,
  });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <Select
          {...rest}
          required={required}
          name={field.name}
          value={(field.value ?? (multiple ? [] : null)) as never}
          onValueChange={(value) => field.onChange(value)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

/** Data-first, flat-only (AGENTS §11): rows are rendered + filtered from `options`
 *  by the callable `<Combobox>`. */
export type FormComboboxProps<TFieldValues extends FieldValues = FieldValues> = BoundProps<
  ComboboxProps,
  TFieldValues,
  FieldPathByValue<TFieldValues, string | string[] | null>,
  EnumValidate<TFieldValues> & ArrayValidate<TFieldValues>
>;

export function FormCombobox<TFieldValues extends FieldValues = FieldValues>({ name, control, validate, messages, ...rest }: FormComboboxProps<TFieldValues>) {
  const multiple = (rest as { multiple?: boolean }).multiple === true;
  // `filter={null}` hands filtering to the caller, so `options` is whatever the last search
  // returned; `creatable` lets a value exist that was never an option. In both cases `options` is a
  // WINDOW, not the valid set, and the free `oneOf` derived from it rejects correct values — the
  // async pattern the docs prescribe would fail on submit with "Pick one of the available options"
  // for a selection the user made from a page that has since changed.
  const partialOptions = (rest as { filter?: unknown; creatable?: boolean }).filter === null || (rest as { creatable?: boolean }).creatable === true;
  const { path, required } = useBound<TFieldValues>({
    name,
    kind: multiple ? "array" : "enum",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    partialOptions,
    disabled: rest.disabled,
    control,
  });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <Combobox
          {...rest}
          required={required}
          name={field.name}
          value={(field.value ?? (multiple ? [] : null)) as never}
          onValueChange={(value) => field.onChange(value)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

/** A boolean is invalid only while `required && !checked` (AGENTS §6). */
export function FormCheckbox<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<CheckboxProps, TFieldValues, FieldPathByValue<TFieldValues, boolean>, BooleanValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "boolean", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <Checkbox
          {...rest}
          required={required}
          name={field.name}
          checked={!!field.value}
          onCheckedChange={(checked) => field.onChange(checked)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

export function FormCheckboxGroup<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<CheckboxGroupProps, TFieldValues, FieldPathByValue<TFieldValues, string[]>, ArrayValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({
    name,
    kind: "array",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    disabled: rest.disabled,
    control,
  });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <CheckboxGroup
          {...rest}
          required={required}
          value={field.value ?? []}
          onValueChange={(value) => field.onChange(value)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

export function FormRadioGroup<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<RadioGroupProps, TFieldValues, FieldPathByValue<TFieldValues, string | null>, EnumValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({
    name,
    kind: "enum",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    disabled: rest.disabled,
    control,
  });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <RadioGroup
          {...rest}
          required={required}
          name={field.name}
          value={field.value ?? ""}
          onValueChange={(value) => field.onChange(value)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

/** Switch is the one form control with NO validity (AGENTS §6) — a setting toggle
 *  is never "invalid", so it takes no `validate` bag. */
export function FormSwitch<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  ...rest
}: Omit<BoundProps<SwitchProps, TFieldValues, FieldPathByValue<TFieldValues, boolean>, never>, "validate" | "messages">) {
  const path = useFieldName(name);
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field }) => <Switch {...rest} name={field.name} checked={!!field.value} onCheckedChange={(checked) => field.onChange(checked)} />}
    />
  );
}

export function FormNumberInput<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<NumberInputProps, TFieldValues, FieldPathByValue<TFieldValues, number | null>, NumberValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "number", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <NumberInput
          {...rest}
          required={required}
          name={field.name}
          value={field.value ?? null}
          onValueChange={(value) => field.onChange(value)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

export function FormDateInput<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<DateInputProps, TFieldValues, FieldPathByValue<TFieldValues, string | null>, DateValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "date", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <DateInput
          {...rest}
          required={required}
          name={field.name}
          value={field.value ?? null}
          onValueChange={(iso) => field.onChange(iso)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

export function FormTagInput<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<TagInputProps, TFieldValues, FieldPathByValue<TFieldValues, string[]>, ArrayValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "array", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <TagInput
          {...rest}
          required={required}
          name={field.name}
          value={field.value ?? []}
          onValueChange={(tags) => field.onChange(tags)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

export function FormPaymentInput<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  ...rest
}: BoundProps<PaymentInputProps, TFieldValues, FieldPathByValue<TFieldValues, string>, StringValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "string", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <PaymentInput
          {...rest}
          required={required}
          name={field.name}
          value={field.value ?? ""}
          onValueChange={(value) => field.onChange(value)}
          invalid={invalid}
          error={error}
        />
      )}
    />
  );
}

/** The file field is a COMPOSITION, not a component: `FileTrigger` gives the dialog,
 *  a readOnly `Input` displays the picked name(s), and a seamless add-on `Button`
 *  repeats the action — both surfaces call the same `open()`. The library ships no
 *  `FileInput`; this is that recipe, bound once so forms don't re-type it. */
export interface FormFileInputProps extends Omit<
  InputProps,
  "value" | "defaultValue" | "type" | "readOnly" | "onChange" | "onClick" | "leading" | "trailing" | "leadingAddon" | "trailingAddon"
> {
  /** Accepted file types (native `accept` attribute). */
  accept?: string;
  /** Allow selecting more than one file. @default false */
  multiple?: boolean;
  /** Label of the trailing add-on button. @default "Upload" */
  buttonLabel?: string;
  /** Text shown when nothing is selected. @default "Choose a file" */
  placeholder?: string;
}

/** One file ⇒ its name; several ⇒ a count summary (a field is a picker, not a list —
 *  render your own rows from the form value when the names matter). */
function fileDisplayValue(files: File[] | undefined): string {
  if (!files || files.length === 0) return "";
  return files.length === 1 ? (files[0]?.name ?? "") : `${files.length} files selected`;
}

export function FormFileInput<TFieldValues extends FieldValues = FieldValues>({
  name,
  control,
  validate,
  messages,
  accept,
  multiple = false,
  buttonLabel = "Upload",
  placeholder = "Choose a file",
  ...rest
}: BoundProps<FormFileInputProps, TFieldValues, FieldPathByValue<TFieldValues, File[]>, FileValidate<TFieldValues>>) {
  const { path, required } = useBound<TFieldValues>({ name, kind: "file", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return (
    <FormField<TFieldValues>
      name={path as never}
      control={control}
      absolute
      render={({ field, invalid, error }) => (
        <FileTrigger accept={accept} multiple={multiple} onFilesChange={(files) => field.onChange(files)}>
          {({ open }) => (
            <Input
              {...rest}
              readOnly
              required={required}
              name={field.name}
              // Bound to the FORM value, so `reset()` clears the display too — which the
              // old write-only FileInput could not do.
              value={fileDisplayValue(field.value)}
              placeholder={placeholder}
              onClick={rest.disabled ? undefined : open}
              invalid={invalid}
              error={error}
              trailingAddon={
                <Button variant="secondary" seamless disabled={rest.disabled} onClick={open}>
                  {buttonLabel}
                </Button>
              }
            />
          )}
        </FileTrigger>
      )}
    />
  );
}

export interface FormSubmitProps<TFieldValues extends FieldValues = FieldValues> extends Omit<ButtonProps, "type" | "form"> {
  /** Only needed when the button renders OUTSIDE `<Form>` (a `Dialog` footer):
   *  pass the instance and the button owns the form through its `form` attribute. */
  form?: JzForm<TFieldValues>;
}

/** A submit Button that reflects the form's `isSubmitting` as its loading state.
 *  Inside `<Form>` it needs nothing; outside it needs `form={form}`. */
export function FormSubmit<TFieldValues extends FieldValues = FieldValues>({ children, form, ...rest }: FormSubmitProps<TFieldValues>) {
  const { isSubmitting } = useFormState(form ? { control: form.control } : undefined);
  return (
    <Button type="submit" loading={isSubmitting} {...(form && { form: form.__jz.formId })} {...rest}>
      {children}
    </Button>
  );
}

/* --------------------------------------------------------------- scoped fields */

/** A field path whose payload matches the control (`Input` ⇒ the string fields).
 *  Intersected with `FieldPath` so `FieldPathValue<TScope, TName>` — how `options`
 *  learns the field's union — still type-checks under a generic scope. */
type PathOf<TScope extends FieldValues, TValue> = FieldPathByValue<TScope, TValue> & FieldPath<TScope>;

/**
 * The bound controls, re-typed for ONE scope — the whole form for the namespace
 * `useForm()` returns, or a single ROW inside `<Form.Array>` (so a row field is
 * written short, `name="email"`, and is still checked).
 *
 * This is where the form's hard typing lives: `name` must be a real field of the
 * scope AND carry the payload the control emits, `options` values must be values
 * that field accepts, and `validate` callbacks receive the WHOLE form's values —
 * which is what the resolver passes at runtime.
 *
 * Every member is the SAME component reference as the next scope's (the row
 * prefix comes from context, not from a different component), so re-scoping is
 * type-only and nothing remounts.
 */
export interface ScopedFields<TFieldValues extends FieldValues, TScope extends FieldValues> {
  Input: <TName extends PathOf<TScope, string>>(props: BoundProps<InputProps, TFieldValues, TName, StringValidate<TFieldValues>>) => React.ReactElement;
  Textarea: <TName extends PathOf<TScope, string>>(props: BoundProps<TextareaProps, TFieldValues, TName, StringValidate<TFieldValues>>) => React.ReactElement;
  Select: <TName extends PathOf<TScope, string | string[] | null>>(
    props: Omit<BoundProps<SelectProps, TFieldValues, TName, EnumValidate<TFieldValues> & ArrayValidate<TFieldValues>>, "options"> & {
      /** The rows — each `value` checked against this field's own union. */
      options: FieldOptions<FieldPathValue<TScope, TName>, SelectOption>;
    }
  ) => React.ReactElement;
  Combobox: <TName extends PathOf<TScope, string | string[] | null>>(
    props: Omit<BoundProps<ComboboxProps, TFieldValues, TName, EnumValidate<TFieldValues> & ArrayValidate<TFieldValues>>, "options"> & {
      /** The rows — each `value` checked against this field's own union. */
      options: FieldOptions<FieldPathValue<TScope, TName>, ComboboxOption>;
    }
  ) => React.ReactElement;
  Checkbox: <TName extends PathOf<TScope, boolean>>(props: BoundProps<CheckboxProps, TFieldValues, TName, BooleanValidate<TFieldValues>>) => React.ReactElement;
  CheckboxGroup: <TName extends PathOf<TScope, string[]>>(
    props: Omit<BoundProps<CheckboxGroupProps, TFieldValues, TName, ArrayValidate<TFieldValues>>, "options"> & {
      /** The rows — each `value` checked against this field's own item type. */
      options?: FieldFlatOptions<FieldPathValue<TScope, TName>, CheckboxGroupOption>;
    }
  ) => React.ReactElement;
  RadioGroup: <TName extends PathOf<TScope, string | null>>(
    props: Omit<BoundProps<RadioGroupProps, TFieldValues, TName, EnumValidate<TFieldValues>>, "options"> & {
      /** The rows — each `value` checked against this field's own union. */
      options?: FieldOptions<FieldPathValue<TScope, TName>, RadioOption>;
    }
  ) => React.ReactElement;
  Switch: <TName extends PathOf<TScope, boolean>>(
    props: Omit<BoundProps<SwitchProps, TFieldValues, TName, never>, "validate" | "messages">
  ) => React.ReactElement;
  NumberInput: <TName extends PathOf<TScope, number | null>>(
    props: BoundProps<NumberInputProps, TFieldValues, TName, NumberValidate<TFieldValues>>
  ) => React.ReactElement;
  DateInput: <TName extends PathOf<TScope, string | null>>(
    props: BoundProps<DateInputProps, TFieldValues, TName, DateValidate<TFieldValues>>
  ) => React.ReactElement;
  TagInput: <TName extends PathOf<TScope, string[]>>(props: BoundProps<TagInputProps, TFieldValues, TName, ArrayValidate<TFieldValues>>) => React.ReactElement;
  PaymentInput: <TName extends PathOf<TScope, string>>(
    props: BoundProps<PaymentInputProps, TFieldValues, TName, StringValidate<TFieldValues>>
  ) => React.ReactElement;
  FileInput: <TName extends PathOf<TScope, File[]>>(
    props: BoundProps<FormFileInputProps, TFieldValues, TName, FileValidate<TFieldValues>>
  ) => React.ReactElement;
  /** Dynamic rows. At the top level it is `Form.Array`; inside a row it is the
   *  NESTED array (`orders.2.items` → `orders.2.items.5.qty`), already scoped by
   *  its parent — either way there is no `form` prop to remember. */
  // eslint-disable-next-line @typescript-eslint/naming-convention
  Array: BoundArray<TFieldValues, TScope>;
}

/** One frozen namespace, re-typed per row by `<Form.Array>` — same references,
 *  so a row's controls keep their identity (and their focus) across renders. */
export const BOUND_FIELDS = {
  Input: FormInput,
  Textarea: FormTextarea,
  Select: FormSelect,
  Combobox: FormCombobox,
  Checkbox: FormCheckbox,
  CheckboxGroup: FormCheckboxGroup,
  RadioGroup: FormRadioGroup,
  Switch: FormSwitch,
  NumberInput: FormNumberInput,
  DateInput: FormDateInput,
  TagInput: FormTagInput,
  PaymentInput: FormPaymentInput,
  FileInput: FormFileInput,
} as const;
