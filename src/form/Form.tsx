import * as React from "react";
import { FormProvider, useFormState } from "react-hook-form";

import { CircleAlertIcon } from "../components/icons/core";
import { cn } from "../lib/cn";
import { devWarn } from "../lib/dev-warn";

import { RegistryProvider } from "./context";
import { BOUND_FIELDS, FormSubmit } from "./fields";
import { FormArray, FormArrayRemove } from "./FormArray";
import { FormField } from "./FormField";

import type { FormSubmitProps, ScopedFields } from "./fields";
import type { BoundArray, FormArrayProps } from "./FormArray";
import type { FormFieldProps } from "./FormField";
import type { JzForm } from "./useForm";
import type { FieldPath, FieldValues } from "react-hook-form";

export interface FormProps<TFieldValues extends FieldValues = FieldValues> {
  /** The instance from `useForm()` — the form's only owner (docs/form-api-v2.md §2).
   *  Injected by the bound `Form` the hook returns; never passed by hand. */
  form: JzForm<TFieldValues>;
  /** Render `errors.root` (from `setFormError` or a `name: "root"` rule) as a
   *  banner at the top of the form. @default true */
  errorSummary?: boolean;
  /** Layout/spacing only, merged via `cn()` (defaults to a vertical stack). */
  className?: string;
  children?: React.ReactNode;
}

/* 10px, one rung above the 8px control corner so the banner reads as the box AROUND the fields
 * rather than as another field. There is no 10px step on Tailwind's ladder and the reference writes
 * its own 10px surfaces as an arbitrary value too, so this is spelled the same way. */
const BANNER = "flex items-start gap-2 rounded-[10px] border border-utility-red-200 bg-utility-red-50 px-3.5 py-3 text-sm text-utility-red-700";

/** The form-level error. RHF stores `errors.root` but renders nothing — this is
 *  the banner every form used to hand-roll. Colored wash ⇒ the on-tint
 *  `utility-error-*` roles, not `fg-error` (which is error text on `bg`). */
function RootError({ messages }: { messages: string[] }) {
  return (
    <div role="alert" className={BANNER}>
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
      {messages.length === 1 ? (
        <span>{messages[0]}</span>
      ) : (
        <ul className="flex list-disc flex-col gap-1 pl-4">
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Keys that belong to an RHF error node itself, not to a nested field. */
const ERROR_META_KEYS = new Set(["ref", "type", "types"]);

/** Every error message in the tree, as `[path, message]` leaves. */
function errorLeaves(node: unknown, prefix = "", out: Array<[string, string]> = []): Array<[string, string]> {
  if (!node || typeof node !== "object") return out;
  const record = node as Record<string, unknown>;
  if (typeof record.message === "string" && record.message !== "") {
    out.push([prefix, record.message]);
    return out;
  }
  for (const [key, child] of Object.entries(record)) {
    if (ERROR_META_KEYS.has(key)) continue;
    errorLeaves(child, prefix ? `${prefix}.${key}` : key, out);
  }
  return out;
}

function FormRoot<TFieldValues extends FieldValues = FieldValues>({ form, errorSummary = true, className, children }: FormProps<TFieldValues>) {
  const { rhf, registry, formId, formRef, onSubmit, mounted } = form.__jz;

  // One instance renders ONE <form>: the element carries the instance's id, which
  // is what an outside `Form.Submit form={form}` binds to. A second element would
  // duplicate that id and give the button two owners. To read form state
  // elsewhere use `useWatch({ control: form.control })`, not another <Form>.
  React.useEffect(() => {
    mounted.count += 1;
    if (mounted.count > 1) devWarn("Two <Form> elements share one useForm() instance — the form id is duplicated in the DOM.");
    return () => {
      mounted.count -= 1;
    };
  }, [mounted]);
  const { errors } = useFormState({ control: form.control });

  // What the banner shows:
  //  · `root` — `setFormError()`, the one message that belongs to no field (a
  //    rejected submit, a server outage). RHF clears it at the start of every
  //    submit, which is exactly what such a message wants;
  //  · ORPHANS — any error whose field is not mounted. Without this they are
  //    invisible: the form refuses to submit and says nothing anywhere (a
  //    `setError` for a field on another step, a conditionally hidden control).
  // Membership changes on mount/unmount WITHOUT touching `errors`, and the banner's
  // whole job is "the errors whose field is not here" — so it must re-render on a
  // registry change too, or a message stays after its field comes back (shown in
  // both places) and never appears after its field leaves.
  React.useSyncExternalStore(registry.subscribe, registry.getVersion, registry.getVersion);

  // Deliberately NOT memoised. Both inputs mutate IN PLACE: the registry is a Map,
  // and RHF `unset()`s errors without replacing the object — so `errors` can lose a
  // key while keeping its identity, and any memo keyed on it would keep rendering a
  // message that no longer exists. The walk is a handful of keys; correctness wins.
  const registered = new Set(registry.keys());
  const messages: string[] = [];
  for (const [path, message] of errorLeaves(errors)) {
    const isFormLevel = path === "root";
    // Rendered by the control itself, or — for a `<name>.root` — by its Form.Array.
    const isOwned = registered.has(path) || (path.endsWith(".root") && registered.has(path.slice(0, -".root".length)));
    if (isFormLevel || !isOwned) messages.push(message);
  }
  const bannerMessages = [...new Set(messages)];

  return (
    <FormProvider {...rhf}>
      <RegistryProvider value={registry as never}>
        <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className={cn("flex flex-col gap-6", className)}>
          {errorSummary && bannerMessages.length > 0 ? <RootError messages={bannerMessages} /> : null}
          {children}
        </form>
      </RegistryProvider>
    </FormProvider>
  );
}

/**
 * `<Form>` — the renderer, plus every bound control, `Form.Array`, `Form.Submit`
 * and the `Form.Field` escape hatch, ALL typed to one form's values.
 *
 * This is the second slot of `useForm()`'s tuple, and the only way to reach a
 * bound control: a field can't be written without a form to check it against, so
 * `name`, `options` values and array keys are hard-typed by construction — there
 * is no "forgot the generic" state to fall into (docs/form-api-v2.md §9).
 */
export interface BoundForm<TFieldValues extends FieldValues> extends Omit<ScopedFields<TFieldValues, TFieldValues>, "Array"> {
  (props: Omit<FormProps<TFieldValues>, "form">): React.ReactElement;
  /** Dynamic rows (docs/form-api-v2.md §4.6). */
  // eslint-disable-next-line @typescript-eslint/naming-convention
  Array: BoundArray<TFieldValues, TFieldValues> & {
    /** The per-row remove Button, wired + disabled at `min`. */
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Remove: typeof FormArrayRemove;
  };
  /** Escape hatch: bind any control by hand (`{ field, invalid, error }`). */
  Field: <TName extends FieldPath<TFieldValues>>(props: Omit<FormFieldProps<TFieldValues, TName>, "control">) => React.ReactElement;
  /** Submit button — works inside the `<form>` AND outside it (a Dialog footer),
   *  because the instance it came from owns the element through its id. */
  Submit: (props: Omit<FormSubmitProps<TFieldValues>, "form">) => React.ReactElement;
  displayName?: string;
}

/**
 * Build the namespace above for ONE instance.
 *
 * Called once per `useForm()` (memoised), so every member keeps a stable identity
 * across renders — the 13 controls are the SAME module-level references every
 * other form uses (the re-typing is type-only), and only the three wrappers that
 * inject the instance are per-form. Nothing here re-renders or remounts on a
 * state change; `getForm` reads the instance at render time so the closure can be
 * built before the instance object exists.
 */
export function createBoundForm<TFieldValues extends FieldValues>(getForm: () => JzForm<TFieldValues>): BoundForm<TFieldValues> {
  const root = (props: Omit<FormProps<TFieldValues>, "form">) => <FormRoot<TFieldValues> {...props} form={getForm()} />;
  root.displayName = "Form";

  const submit = (props: Omit<FormSubmitProps<TFieldValues>, "form">) => <FormSubmit<TFieldValues> {...props} form={getForm()} />;
  submit.displayName = "Form.Submit";

  const array = (props: Omit<FormArrayProps<TFieldValues>, "form">) => <FormArray<TFieldValues> {...props} form={getForm()} />;
  array.displayName = "Form.Array";

  return Object.assign(root, {
    ...BOUND_FIELDS,
    Field: FormField,
    Array: Object.assign(array, { Remove: FormArrayRemove }),
    Submit: submit,
  }) as unknown as BoundForm<TFieldValues>;
}
