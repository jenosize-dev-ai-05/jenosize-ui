// jenosizeui/form — the form layer for the Field-based controls (docs/form-api-v2.md).
// Lives on its own subpath so react-hook-form/zod stay OPTIONAL (the main
// "jenosizeui" entry never imports them).
//
// ONE shape: `const [form, Form] = useForm({…})` — the hook owns the state +
// config, the `<Form>` it returns renders it. There is no `<Form defaultValues
// onSubmit>` mode, no bare RHF `useForm` re-export, and no loose `Form.Input`
// export: a bound control is only reachable through a form, which is what makes
// every `name` / option value / array key type-checked (docs/form-api-v2.md §9).
//
// ONE place for a rule too: `validate={{…}}` on the control. No `rules` array,
// no `schema` — a cross-field rule is a `check` that reads a sibling, and a
// message that belongs to no field is `setFormError()` from `onSubmit`.
export { useForm, type UseFormOptions, type UseFormResult, type JzForm } from "./useForm";
export { type BoundForm, type FormProps } from "./Form";
export { type BoundArray, type FormArrayProps, type FormArrayRow } from "./FormArray";
export { type FormFieldProps, type FormFieldRenderArgs } from "./FormField";
export {
  FormMessages,
  useFormMessages,
  DEFAULT_MESSAGES,
  type FormMessagesProps,
  type FormMessage,
  type FormMessagesValue,
  type MessageCtx,
  type RuleName,
} from "./messages";
export type {
  AnyValidate,
  ArrayValidate,
  BooleanValidate,
  CheckResult,
  DateBound,
  DateValidate,
  EnumValidate,
  FieldKind,
  FileValidate,
  NumberValidate,
  StringValidate,
} from "./rules";
export type { BoundProps, FieldFlatOptions, FieldOptions, FormSubmitProps, ScopedFields } from "./fields";

// Read-only RHF helpers that compose with our instance (subscribe to state,
// bind a control by hand). NOT `useForm` — that one is ours.
export { useFormContext, useWatch, useFormState, useController, Controller } from "react-hook-form";
export type { FieldValues, FieldErrors, SubmitHandler, SubmitErrorHandler } from "react-hook-form";
