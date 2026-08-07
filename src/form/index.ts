// jenosize-ui/form — the form layer for the Field-based controls (docs/form-api-v2.md).
// Lives on its own subpath so the main "jenosize-ui" entry never imports react-hook-form:
// only `dist/form.js` does, so an app that skips this subpath ships zero bytes of it.
// (rhf is a real `dependency` as of 2026-08-05 — the tanstack shape — so there is nothing
// for a consumer to install; "optional" now means optional to IMPORT, not to install.)
// zod is not a dependency at all: `src/` never imports it.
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

// The ONE composable RHF helper: read a value outside the form, e.g. to render a
// conditional branch — `useWatch({ control: form.control, name: "kind" })`.
// Read-only, so it cannot build a second form.
//
// Deliberately NOT re-exported: `Controller` / `useController`. Binding a control
// by hand is `<Form.Field render={…}>`, which owns the field's `<BlurScope>` —
// RHF's `Controller` never calls `field.onBlur` itself, so a hand-bound control
// makes `mode: "onBlur"` / `"onTouched"` silently do nothing (FormField.tsx:36).
// Nor `useFormContext` / `useFormState`: the `form` instance already carries
// `formState`, and a second way to reach it is a second way to write a form.
export { useWatch } from "react-hook-form";
export type { FieldValues, FieldErrors, SubmitHandler, SubmitErrorHandler } from "react-hook-form";

// The path/value machinery, under OUR names — so a consumer never has to import
// react-hook-form to annotate a helper (`function Money<T>({ control, name }:
// { control: FormControl<T>; name: FormPath<T> })`). This is the standard the
// Table family already holds: no `@tanstack/react-table` type appears in any
// public `.d.ts`, and `TableColumn`/`UseTableResult` are ours.
//
// Only the types with no house equivalent are aliased. Already covered, so
// absent here on purpose: `UseFormProps` (→ `UseFormOptions`), `UseFormReturn`
// (→ `JzForm`), `ControllerRenderProps` / `ControllerFieldState`
// (→ `FormFieldRenderArgs`).
export type {
  /** Every valid `name` string for a form's values. */
  FieldPath as FormPath,
  /** The value type behind one `name`. */
  FieldPathValue as FormPathValue,
  /** The names whose value is assignable to a given type — how `options` gets checked. */
  FieldPathByValue as FormPathByValue,
  /** What `form.control` is. Pass it to `useWatch` or a bound control. */
  Control as FormControl,
  /** Every valid `name` string for a `<Form.Array>`. */
  FieldArrayPath as FormArrayPath,
  /** One row's value shape — NOT `FormArrayRow`, which is the render argument. */
  FieldArray as FormArrayValue,
  /** The structured form of `setError`'s 2nd argument (a plain string also works). */
  ErrorOption as FormErrorOption,
} from "react-hook-form";
