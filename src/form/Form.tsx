import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { FormProvider, useForm } from "react-hook-form";

import { cn } from "../lib/cn";

import {
  FormCheckbox,
  FormCombobox,
  FormDateInput,
  FormFileInput,
  FormInput,
  FormNumberInput,
  FormPaymentInput,
  FormRadioGroup,
  FormSelect,
  FormSubmit,
  FormSwitch,
  FormTagInput,
  FormTextarea,
} from "./fields";
import { FormField } from "./FormField";

import type { DefaultValues, FieldValues, Resolver, SubmitErrorHandler, SubmitHandler, UseFormProps, UseFormReturn } from "react-hook-form";
import type { ZodType } from "zod";

export interface FormProps<TFieldValues extends FieldValues = FieldValues>
  // Everything `useForm` accepts (mode, reValidateMode, shouldFocusError, …)
  // passes straight through to the internally-created form. Ignored (like
  // `schema`/`defaultValues`) when you bring your own `form`.
  extends Omit<UseFormProps<TFieldValues, unknown, TFieldValues>, "resolver" | "defaultValues"> {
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
  const { schema, form: providedForm, defaultValues, onSubmit, onInvalid, className, children, ...useFormOptions } = props;

  // Our Field controls render their focusable node inside Base UI subtrees and do
  // NOT register an RHF `field.ref`, so RHF's built-in `shouldFocusError` has
  // nothing to focus. Do it at the form level instead: after a failed submit,
  // focus the first invalid, enabled, focusable control in DOM order (skipping the
  // disabled ones). Deferred a frame so the `aria-invalid` attributes — driven by
  // the just-set formState — are in the DOM before we query.
  const formRef = React.useRef<HTMLFormElement>(null);
  const focusFirstInvalid = React.useCallback(() => {
    // Double rAF: `handleInvalid` runs inside RHF's submit BEFORE React commits the
    // new `aria-invalid` attributes, so a single frame can query stale DOM. Waiting
    // one extra frame guarantees the invalid markers are painted before we look.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const root = formRef.current;
        if (!root) return;
        for (const node of root.querySelectorAll<HTMLElement>('[aria-invalid="true"]')) {
          const focusable = node.matches("input,textarea,select,button,[tabindex]")
            ? node
            : node.querySelector<HTMLElement>('input,textarea,select,button,[tabindex]:not([tabindex="-1"])');
          if (focusable && !(focusable as HTMLInputElement).disabled && focusable.tabIndex !== -1) {
            focusable.focus();
            return;
          }
        }
      })
    );
  }, []);

  const handleInvalid: SubmitErrorHandler<TFieldValues> = (errors, event) => {
    focusFirstInvalid();
    onInvalid?.(errors, event);
  };

  // zod's generic Output/Input params don't line up with RHF's resolver generics
  // through our own `TFieldValues`, so pin the resolver type at this boundary.
  const resolver = schema ? (zodResolver(schema as Parameters<typeof zodResolver>[0]) as Resolver<TFieldValues>) : undefined;

  // Always call useForm (stable hook order); ignored when a `form` is provided.
  const internalForm = useForm<TFieldValues>({
    ...(useFormOptions as UseFormProps<TFieldValues>),
    ...(resolver && { resolver }),
    ...(defaultValues && { defaultValues }),
  });
  // Collapse the optional transform-output generic to the canonical 2-arg form.
  const form = (providedForm ?? internalForm) as UseFormReturn<TFieldValues>;

  return (
    <FormProvider {...form}>
      <form
        ref={formRef}
        noValidate
        onSubmit={onSubmit ? form.handleSubmit(onSubmit, handleInvalid) : undefined}
        className={cn("flex flex-col gap-6", className)}
      >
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
  NumberInput: FormNumberInput,
  DateInput: FormDateInput,
  TagInput: FormTagInput,
  PaymentInput: FormPaymentInput,
  FileInput: FormFileInput,
  Submit: FormSubmit,
});
