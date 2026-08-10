/* The two contexts the bound fields read (docs/form-api-v2.md §6):
 *  1. the form's rule REGISTRY — a control registers its `validate` bag on mount
 *     and drops it on unmount, which is what makes conditional fields free: a
 *     field that is not rendered has no rules;
 *  2. the `<Form.Array>` name PREFIX — so a row's fields can be written with
 *     short names (`name="email"` → `invites.2.email`). */

import * as React from "react";
import { useFormContext } from "react-hook-form";

import type { FormMessagesValue } from "./messages";
import type { AnyValidate, FieldKind, FieldRegistry, RegisteredField } from "./rules";
import type { FieldValues } from "react-hook-form";

const RegistryContext = React.createContext<FieldRegistry<FieldValues> | null>(null);

export const RegistryProvider = RegistryContext.Provider;

/** `""` at the top level; `"invites.2."` inside an array row (nesting composes). */
const ArrayPrefixContext = React.createContext("");

export function ArrayPrefixProvider({ prefix, children }: { prefix: string; children: React.ReactNode }) {
  const parent = React.useContext(ArrayPrefixContext);
  const value = React.useMemo(() => `${parent}${prefix}`, [parent, prefix]);
  return <ArrayPrefixContext.Provider value={value}>{children}</ArrayPrefixContext.Provider>;
}

/** Resolve a written name to its full path (adds the surrounding array prefix). */
export function useFieldName(name: string): string {
  const prefix = React.useContext(ArrayPrefixContext);
  return prefix ? `${prefix}${name}` : name;
}

export function useArrayPrefix(): string {
  return React.useContext(ArrayPrefixContext);
}

export interface RegisterArgs<TFieldValues extends FieldValues> {
  name: string;
  kind: FieldKind;
  validate?: AnyValidate<TFieldValues>;
  label?: React.ReactNode;
  messages?: FormMessagesValue;
  optionValues?: string[];
  disabled?: boolean;
  errorPath?: string;
  /** Internal — `Form.Uploads` only. @see RegisteredField.guard */
  guard?: () => string | undefined;
}

/**
 * Register one control's rules with the surrounding form.
 *
 * The entry is held by REF (updated during render, published in an effect) for
 * two reasons: the resolver must always see the latest closures without the
 * registry causing renders, and StrictMode's mount→unmount→mount cycle must not
 * leave a field unregistered. The identity check in the cleanup keeps a
 * same-named replacement from deleting the live entry.
 */
export function useRegisterField<TFieldValues extends FieldValues>(args: RegisterArgs<TFieldValues>): void {
  const registry = React.useContext(RegistryContext) as FieldRegistry<TFieldValues> | null;
  const { name, kind, validate, label, messages, optionValues, disabled, errorPath, guard } = args;

  const entryRef = React.useRef<RegisteredField<TFieldValues>>({ name, kind });
  entryRef.current = {
    name,
    kind,
    ...(validate && { validate }),
    ...(typeof label === "string" && { label }),
    ...(messages && { messages }),
    ...(optionValues && { optionValues }),
    ...(disabled !== undefined && { disabled }),
    ...(errorPath && { errorPath }),
    ...(guard && { guard }),
  };

  const context = useFormContext();

  React.useEffect(() => {
    if (!registry) return;
    registry.set(name, entryRef);
    return () => {
      if (registry.get(name) !== entryRef) return;
      registry.delete(name);
      // An error is the OUTPUT of a rule, so it leaves with the rule. Without this
      // a branch you switched away from keeps its last errors in form state: they
      // block nothing (the resolver no longer produces them) but they DO surface —
      // `<Form>` lists errors whose field is not mounted, so a stale one would pop
      // into the banner as a ghost. A `setError` for a field that is not mounted
      // (the multi-step server error) is unaffected: nothing unmounts after it.
      //
      // Deferred, because React destroys every effect BEFORE it creates the new
      // ones: a `<Form.Array>` row that shifts down (`rows.1.a` → `rows.0.a`) looks
      // exactly like a departure at cleanup time. By the microtask the survivor has
      // re-registered the name — and the error sitting at that path is now ITS
      // error (RHF shifts them with the values), so clearing it would delete a live
      // message the user still has to fix.
      queueMicrotask(() => {
        if (registry.has(name)) return;
        context?.clearErrors(name as never);
      });
    };
    // `context` is stable for the life of the form; re-running on it would churn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, name]);
}

/**
 * Flatten an `options` prop (groups included) to its values — the free `oneOf`.
 *
 * ASSUMES `options` is the complete valid set. A caller-filtered (`filter={null}`), creatable, or
 * paged list is a WINDOW onto a larger set, and deriving a validation rule from a window rejects
 * values that are correct — so callers of this must not pass a partial list (see `useBound`'s
 * `partialOptions`, and `EnumValidate.oneOf` for the case the library cannot detect).
 */
export function optionValuesOf(options: unknown): string[] | undefined {
  if (!Array.isArray(options)) return undefined;
  const values: string[] = [];
  for (const entry of options) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as { value?: unknown; options?: unknown };
    if (Array.isArray(record.options)) {
      for (const child of record.options) {
        const value = (child as { value?: unknown })?.value;
        if (typeof value === "string") values.push(value);
      }
    } else if (typeof record.value === "string") {
      values.push(record.value);
    }
  }
  return values.length > 0 ? values : undefined;
}
