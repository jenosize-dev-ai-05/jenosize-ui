import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { FormProvider, useForm } from "react-hook-form";

import { cn } from "../lib/cn";

import { FormCheckbox, FormCombobox, FormInput, FormRadioGroup, FormSelect, FormSubmit, FormSwitch, FormTextarea } from "./fields";
import { FormField } from "./FormField";

import type { DefaultValues, FieldValues, Resolver, SubmitErrorHandler, SubmitHandler, UseFormReturn } from "react-hook-form";
import type { ZodType } from "zod";

export interface FormProps<TFieldValues extends FieldValues = FieldValues> {
  /** A Zod schema; when present it is wired as the resolver. */
  schema?: ZodType<TFieldValues>;
  /** Bring your own `useForm()` instance. Otherwise one is created internally. */
  form?: UseFormReturn<TFieldValues>;
  /** Initial values for the internally-created form. */
  defaultValues?: DefaultValues<TFieldValues>;
  /** Called with validated values on a successful submit. */
  onSubmit?: SubmitHandler<TFieldValues>;
  /** Called with field errors on a failed submit. */
  onInvalid?: SubmitErrorHandler<TFieldValues>;
  /** Layout/spacing only, merged via `cn()` (defaults to a vertical stack). */
  className?: string;
  children?: React.ReactNode | ((form: UseFormReturn<TFieldValues>) => React.ReactNode);
}

function FormRoot<TFieldValues extends FieldValues = FieldValues>(props: FormProps<TFieldValues>) {
  const { schema, form: providedForm, defaultValues, onSubmit, onInvalid, className, children } = props;

  // zod's generic Output/Input params don't line up with RHF's resolver generics
  // through our own `TFieldValues`, so pin the resolver type at this boundary.
  const resolver = schema ? (zodResolver(schema as Parameters<typeof zodResolver>[0]) as Resolver<TFieldValues>) : undefined;

  // Always call useForm (stable hook order); ignored when a `form` is provided.
  const internalForm = useForm<TFieldValues>({
    ...(resolver && { resolver }),
    ...(defaultValues && { defaultValues }),
  });
  // Collapse the optional transform-output generic to the canonical 2-arg form.
  const form = (providedForm ?? internalForm) as UseFormReturn<TFieldValues>;

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit ? form.handleSubmit(onSubmit, onInvalid) : undefined} className={cn("flex flex-col gap-6", className)}>
        {typeof children === "function" ? children(form) : children}
      </form>
    </FormProvider>
  );
}

/** `<Form>` + bound field variants (Form.Input, Form.Select, …) and Form.Submit. */
export const Form = Object.assign(FormRoot, {
  Field: FormField,
  Input: FormInput,
  Textarea: FormTextarea,
  Select: FormSelect,
  Combobox: FormCombobox,
  Checkbox: FormCheckbox,
  RadioGroup: FormRadioGroup,
  Switch: FormSwitch,
  Submit: FormSubmit,
});
