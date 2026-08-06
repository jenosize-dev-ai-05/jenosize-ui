/* `useForm()` — the ONE owner of a form's state (docs/form-api-v2.md §4.1).
 *
 * v1 let `<Form>` create the instance too, so every form had to decide which of
 * two shapes to use. v2 has one shape: the hook owns config + state, `<Form>`
 * only renders. Everything that used to force a bare RHF `useForm` (server
 * errors, reset, dirty state outside the form, autosave) is just… here.
 *
 * It is a thin wrapper on React Hook Form: the returned object IS RHF's (via the
 * prototype chain, so `formState`'s subscription proxy keeps working), plus the
 * few actions we own.
 *
 * There is exactly ONE place a rule can be written: `validate={{…}}` on the
 * control (whose `check` already receives the whole values, so a cross-field
 * rule is just a rule that reads a sibling). The old form-level `rules` array and
 * the `schema` escape are gone — they were second and third ways to spell the
 * same requirement, and this library's rule is that one requirement has one
 * spelling. A message that belongs to no field is not validation but an outcome:
 * `form.setFormError()` from `onSubmit`, the same door a server error uses. */

import * as React from "react";
import { useForm as useRhfForm } from "react-hook-form";

import { devWarn } from "../lib/dev-warn";

import { createBoundForm } from "./Form";
import { resolveMessage, useFormMessages } from "./messages";
import { evaluateField, FieldRegistry, getPath, setPath, trimValues } from "./rules";

import type { BoundForm } from "./Form";
import type { FormMessagesValue, MessageCtx, RuleName } from "./messages";
import type { CheckResult, RegisteredField, RuleFailure } from "./rules";
import type { DefaultValues, ErrorOption, FieldErrors, FieldPath, FieldValues, Resolver, UseFormProps, UseFormReturn } from "react-hook-form";

export interface UseFormOptions<TFieldValues extends FieldValues>
  // mode / reValidateMode / delayError / shouldUnregister / … pass straight through.
  // `resolver` is ours (§6) and `shouldFocusError` is replaced by our own pass.
  extends Omit<UseFormProps<TFieldValues, unknown, TFieldValues>, "resolver" | "defaultValues" | "values" | "shouldFocusError"> {
  /** Initial values — and the single source of the form's TYPE (no `z.infer`).
   *  Must contain every key: `undefined` never belongs in form values (§5). */
  defaultValues: TFieldValues;
  /** Server-provided values that arrive after mount; RHF re-syncs when they change. */
  values?: TFieldValues;
  /** Called with validated (and trimmed) values. The 2nd argument is the form itself. */
  onSubmit?: (values: TFieldValues, form: JzForm<TFieldValues>) => void | Promise<void>;
  /** Called after a failed submit, once focus has moved to the first invalid control. */
  onInvalid?: (errors: FieldErrors<TFieldValues>, form: JzForm<TFieldValues>) => void;
}

/** RHF's form object plus the actions we own. `handleSubmit` is intentionally not
 *  in the type — `<Form>` calls it, and `submit()` is the programmatic door.
 *
 *  `register` / `unregister` are omitted for a different reason: they are not
 *  redundant, they are WRONG here. The resolver reads exactly one source — the
 *  `FieldRegistry` that every mounted control publishes its `validate` bag into
 *  (see the resolver below) — so a hand-`register`ed input never enters it and
 *  is validated by nothing at all, with no error and no warning. That is the
 *  silently-absorbed case the house rules forbid, and a type is the only place
 *  it can be caught. Bound controls (`<Form.Input>`) and `<Form.Field>` are the
 *  two supported ways to attach a control, and both register properly.
 *
 *  Everything else RHF returns stays: `watch`, `setFocus`, `resetField`,
 *  `subscribe`, `getFieldState` are merely redundant or slower than the house
 *  pattern (`useWatch` over `watch`), not incorrect — and docs/form-api-v2.md
 *  §4 promises them. Steer with docs; reserve the type for what breaks. */
export interface JzForm<TFieldValues extends FieldValues = FieldValues> extends Omit<
  UseFormReturn<TFieldValues>,
  "handleSubmit" | "setError" | "reset" | "register" | "unregister"
> {
  /** A message string is enough — no `{ type, message }` ceremony. */
  setError: (name: FieldPath<TFieldValues> | "root", error: string | ErrorOption) => void;
  /** Form-level error → the banner `<Form>` renders for you. */
  setFormError: (message: string) => void;
  /** Only the fields the user actually changed — for PATCH-shaped APIs. */
  dirtyValues: () => Partial<TFieldValues>;
  /** Submit from anywhere (a button outside the `<form>`, a shortcut, a test). */
  submit: () => void;
  /** Validate the whole form, or just some fields (per-step gating). */
  validate: (names?: FieldPath<TFieldValues> | FieldPath<TFieldValues>[]) => Promise<boolean>;
  reset: UseFormReturn<TFieldValues>["reset"];
  /** @internal wiring for `<Form>` / `Form.Submit` / `Form.Array`. */
  // eslint-disable-next-line @typescript-eslint/naming-convention
  __jz: JzInternals<TFieldValues>;
}

export interface JzInternals<TFieldValues extends FieldValues> {
  /** The raw RHF object. `<Form>` spreads THIS into `FormProvider`: our wrapper
   *  inherits RHF's members through the prototype chain, and a spread only copies
   *  own properties — so spreading the wrapper would hand the provider an empty
   *  shell (no `control`, no `register`). */
  rhf: UseFormReturn<TFieldValues>;
  /** Every mounted control's rules, keyed by field name. */
  registry: FieldRegistry<TFieldValues>;
  /** Stable id — lets a submit button outside the `<form>` own it via `form={id}`. */
  formId: string;
  /** The rendered `<form>` element, for the focus-first-invalid pass. */
  formRef: React.MutableRefObject<HTMLFormElement | null>;
  /** The submit handler `<Form>` puts on the element. */
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  /** How many `<Form>` elements currently render this instance. More than one
   *  means a duplicated DOM id (the id is what lets an outside button own the
   *  form) — `<Form>` warns in dev. */
  mounted: { count: number };
}

/* -------------------------------------------------------------------------- */

/** Focus the first invalid, enabled control after a failed submit.
 *  RHF's own `shouldFocusError` can't help: our controls render their focusable
 *  node deep inside a Base UI subtree and never register `field.ref`. Double rAF
 *  because `aria-invalid` is painted by the render that the failed submit
 *  schedules — one frame still queries stale DOM. */
function focusFirstInvalid(root: HTMLFormElement | null) {
  if (!root) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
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
}

/** Pick the dirty subset of `values`, following RHF's nested `dirtyFields` shape. */
function pickDirty(dirty: unknown, values: unknown): unknown {
  if (dirty === true) return values;
  if (Array.isArray(dirty)) return values;
  if (dirty && typeof dirty === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, flag] of Object.entries(dirty as Record<string, unknown>)) {
      const picked = pickDirty(flag, (values as Record<string, unknown>)?.[key]);
      if (picked !== undefined) out[key] = picked;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  return undefined;
}

/** Read RHF's LIVE `dirtyFields`, with a public fallback.
 *
 *  `control._formState` is the live state; the public `formState` is a render-time
 *  proxy that only refreshes for the fields a component subscribed to, so reading it
 *  from a callback (where nothing subscribed) reports nothing dirty. Hence the private
 *  field — which is exactly why the peer range is capped (`react-hook-form: >=7.71 <8`):
 *  a cast through `unknown` means TypeScript CANNOT see this break, so an uncapped major
 *  would surface as a `TypeError` on submit in production instead of at install.
 *
 *  The cap is the guarantee; this fallback is for anyone who overrides it. Degrading to
 *  the proxy under-reports (a PATCH sends too few fields) rather than throwing — and says
 *  so out loud, because a silently thin payload is the harder bug. */
function readDirtyFields<TFieldValues extends FieldValues>(rhf: UseFormReturn<TFieldValues>): unknown {
  const live = (rhf.control as unknown as { _formState?: { dirtyFields?: unknown } })._formState;
  if (live && typeof live === "object" && "dirtyFields" in live) return live.dirtyFields;
  devWarn(
    "react-hook-form changed its internals — `control._formState` is gone, so `form.dirtyValues()` " +
      "fell back to the render-time `formState` proxy and may under-report changed fields. " +
      "Install a version matching the `react-hook-form` peer range (>=7.71 <8)."
  );
  return rhf.formState.dirtyFields;
}

/** Stable-ish key for the async-`check` cache (File lists key by name+size).
 *
 *  It hashes the WHOLE values, not just the field's own value: `check` receives
 *  `(value, values)`, so anything less can hand back a stale verdict after a
 *  sibling field changes — a wrong error is worse than a second round-trip. An
 *  expensive `check` should debounce inside itself. */
function cacheKey(value: unknown): string {
  try {
    return JSON.stringify(value, (_key, item) => (item instanceof File ? `${item.name}:${item.size}` : item)) ?? "undefined";
  } catch {
    return String(value);
  }
}

/**
 * What `useForm()` hands back, in `useState` order: the state/API object, then
 * the `<Form>` that renders it.
 *
 * They are split because they are used in different places — `form.formState` /
 * `form.reset()` in your component, `<Form>` (and `Form.Input`, `Form.Array`, …)
 * in the tree — and because the SECOND slot is the type channel: reaching a
 * control through it is what checks `name`, option values and array keys against
 * this form's shape. A form that reads no state destructures `const [, Form] = …`.
 */
export type UseFormResult<TFieldValues extends FieldValues> = [form: JzForm<TFieldValues>, Form: BoundForm<TFieldValues>];

export function useForm<TFieldValues extends FieldValues = FieldValues>(options: UseFormOptions<TFieldValues>): UseFormResult<TFieldValues> {
  // Ours are read through `optionsRef` (so the resolver always sees the latest);
  // stripped here only to keep them out of what RHF receives.
  const { defaultValues, values, onSubmit: _onSubmit, onInvalid: _onInvalid, ...rhfOptions } = options;

  const optionsRef = React.useRef(options);
  optionsRef.current = options;

  const appMessages = useFormMessages();
  const messagesRef = React.useRef<FormMessagesValue | null>(appMessages);
  messagesRef.current = appMessages;

  const registry = React.useRef<FieldRegistry<TFieldValues>>(new FieldRegistry<TFieldValues>()).current;
  const formRef = React.useRef<HTMLFormElement | null>(null);
  const formId = React.useId();
  // name → { key, failure } so a re-validation with an unchanged value never
  // re-fires an async `check` (reValidateMode: "onChange" otherwise hits the
  // network on every keystroke).
  const checkCache = React.useRef(new Map<string, { key: string; failure: RuleFailure | undefined }>()).current;

  /* ------------------------------------------------------------- resolver */
  // ONE resolver, always installed, and it reads ONE source: the registry every
  // mounted field publishes its `validate` bag into. There is no second channel
  // (no form-level `rules` array, no `schema`) — every rule lives beside the
  // control it belongs to, so one requirement is always written one way.
  const resolver = React.useCallback<Resolver<TFieldValues>>(
    async (rawValues) => {
      const values = trimValues(rawValues);
      const errors: FieldErrors<TFieldValues> = {};
      const errorBag = errors as unknown as Record<string, unknown>;

      for (const [name, entryRef] of registry) {
        const entry = entryRef.current;
        const value = getPath(values, name);
        const makeMessage = (rule: RuleName, extra?: Pick<MessageCtx, "min" | "max">) =>
          resolveMessage(rule, { name, label: entry.label, value, values: values as Record<string, unknown>, ...extra }, entry.messages, messagesRef.current);

        let target: RegisteredField<TFieldValues> = entry;
        const check = entry.validate?.check;
        if (check) {
          const key = `${cacheKey(value)}|${cacheKey(values)}`;
          const memo = async (checkValue: never, checkValues: TFieldValues): Promise<CheckResult> => {
            const cached = checkCache.get(name);
            if (cached && cached.key === key) return cached.failure?.message ?? false;
            const outcome = await check(checkValue, checkValues);
            const failure = typeof outcome === "string" && outcome !== "" ? { rule: "check" as const, message: outcome } : undefined;
            checkCache.set(name, { key, failure });
            return outcome;
          };
          target = { ...entry, validate: { ...entry.validate, check: memo as never } };
        }

        const failure = await evaluateField(target, value, values, makeMessage);
        // A field can unmount WHILE its async `check` is in flight (switch the
        // branch, leave the step). Its rules are gone, so its verdict must not
        // land — an error for a field that is not there shows up as a banner
        // orphan, i.e. a message about a control the user cannot even see.
        if (!registry.has(name)) continue;
        const errorAt = entry.errorPath ?? name;
        if (failure && getPath(errors, errorAt) === undefined) {
          setPath(errorBag, errorAt, { type: failure.rule, message: failure.message });
        }
      }

      return Object.keys(errors).length > 0 ? { values: {}, errors } : { values, errors: {} };
    },
    [registry, checkCache]
  );

  const rhf = useRhfForm<TFieldValues>({
    ...(rhfOptions as UseFormProps<TFieldValues>),
    defaultValues: defaultValues as DefaultValues<TFieldValues>,
    ...(values !== undefined && { values }),
    resolver,
    // Our own pass (below) handles focus — RHF's needs a registered `field.ref`.
    shouldFocusError: false,
  });

  const formRefObject = React.useRef<JzForm<TFieldValues> | null>(null);

  // `Object.create` (not a spread) so `formState`'s render-tracking proxy — and
  // every other live property RHF re-assigns each render — still reaches through.
  const form = React.useMemo(() => {
    const api = Object.create(rhf) as JzForm<TFieldValues>;

    api.setError = (name, error) => {
      rhf.setError(name as FieldPath<TFieldValues>, typeof error === "string" ? { type: "server", message: error } : error);
    };
    api.setFormError = (message) => rhf.setError("root", { type: "server", message });
    api.dirtyValues = () => (pickDirty(readDirtyFields(rhf), rhf.getValues()) as Partial<TFieldValues>) ?? {};
    api.validate = (names) => rhf.trigger(names as never);
    api.submit = () => void handleSubmit();

    const handleSubmit = rhf.handleSubmit(
      async (submitted) => {
        checkCache.clear();
        await optionsRef.current.onSubmit?.(submitted as TFieldValues, formRefObject.current as JzForm<TFieldValues>);
      },
      (errors) => {
        focusFirstInvalid(formRef.current);
        optionsRef.current.onInvalid?.(errors, formRefObject.current as JzForm<TFieldValues>);
      }
    );

    api.__jz = { rhf, registry, formId, formRef, onSubmit: handleSubmit, mounted: { count: 0 } };
    return api;
  }, [rhf, registry, formId, checkCache]);

  formRefObject.current = form;

  // Built ONCE: `<Form>` and every control it carries keep one identity for the
  // life of the instance, so re-rendering never remounts a field (or drops its
  // focus). It reads the instance through the ref, so it survives the memo too.
  const boundForm = React.useMemo(() => createBoundForm<TFieldValues>(() => formRefObject.current as JzForm<TFieldValues>), []);

  return [form, boundForm];
}
