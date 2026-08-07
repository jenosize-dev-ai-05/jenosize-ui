/* The message layer for `jenosize-ui/form` (docs/form-api-v2.md §4.5).
 *
 * ONE key space (the rule names), TWO scopes that cascade like CSS:
 *   1. <FormMessages value={…}>  — app-level defaults, where i18n plugs in
 *   2. messages={{ … }} on a field — a local override
 * Fallback chain: field → provider → the built-in English defaults below.
 *
 * There is deliberately NO per-form scope: app-wide IS i18n, field-level IS the
 * one-off. A third scope would just be another place to look. */

import * as React from "react";

/** Every rule the `validate` bag can fail with — the key space shared by the
 *  provider, the per-field override, and the defaults. */
export type RuleName =
  // universal
  | "required"
  | "check"
  // string
  | "minLength"
  | "maxLength"
  | "pattern"
  | "email"
  | "url"
  | "equals"
  // number
  | "min"
  | "max"
  | "integer"
  | "positive"
  | "negative"
  | "nonNegative"
  | "multipleOf"
  // date
  | "after"
  | "before"
  // array
  | "minItems"
  | "maxItems"
  | "unique"
  // file
  | "minFiles"
  | "maxFiles"
  | "maxSize"
  | "accept"
  // enum (derived from `options`)
  | "oneOf";

/** What a message function receives. `min`/`max` carry the rule's own bound so a
 *  translation can interpolate it (`t("form.maxLength", { max })`). */
export interface MessageCtx {
  /** Fully-qualified field name (`invites.0.email`). */
  name: string;
  /** The control's `label`, when it has one — for "{label} is required". */
  label?: string;
  /** The value that failed. */
  value: unknown;
  /** The whole form's values at validation time. */
  values: Record<string, unknown>;
  /** The rule's lower bound, if it has one — `min`/`minLength`/`minItems`/…, and
   *  the RESOLVED date an `after` demanded (bounds may be computed from `values`,
   *  so this is the only place a message can learn one). */
  min?: number | string;
  /** The rule's upper bound, if it has one — `max`/`maxLength`/… and the resolved
   *  date a `before` demanded. */
  max?: number | string;
}

export type FormMessage = string | ((ctx: MessageCtx) => string);

export type FormMessagesValue = Partial<Record<RuleName, FormMessage>>;

const labelled = (ctx: MessageCtx, suffix: string) => (ctx.label ? `${ctx.label} ${suffix}` : `This field ${suffix}`);

/** The built-in English fallbacks — the last link of the cascade. */
export const DEFAULT_MESSAGES: Required<FormMessagesValue> = {
  required: (ctx) => labelled(ctx, "is required"),
  check: "Invalid value",
  minLength: (ctx) => `Must be at least ${ctx.min} characters`,
  maxLength: (ctx) => `Must be at most ${ctx.max} characters`,
  pattern: "Invalid format",
  email: "Enter a valid email address",
  url: "Enter a valid URL",
  equals: "Values do not match",
  min: (ctx) => `Must be at least ${ctx.min}`,
  max: (ctx) => `Must be at most ${ctx.max}`,
  integer: "Must be a whole number",
  positive: "Must be greater than 0",
  negative: "Must be less than 0",
  nonNegative: "Must be 0 or greater",
  multipleOf: (ctx) => `Must be a multiple of ${ctx.min}`,
  after: (ctx) => (ctx.min ? `Must be after ${ctx.min}` : "Must be a later date"),
  before: (ctx) => (ctx.max ? `Must be before ${ctx.max}` : "Must be an earlier date"),
  minItems: (ctx) => `Add at least ${ctx.min}`,
  maxItems: (ctx) => `Add at most ${ctx.max}`,
  unique: "Duplicates are not allowed",
  minFiles: (ctx) => `Attach at least ${ctx.min} file(s)`,
  maxFiles: (ctx) => `Attach at most ${ctx.max} file(s)`,
  maxSize: (ctx) => `Each file must be ${ctx.max} or smaller`,
  accept: "Unsupported file type",
  oneOf: "Pick one of the available options",
};

const MessagesContext = React.createContext<FormMessagesValue | null>(null);

export interface FormMessagesProps {
  /** App-level defaults keyed by rule name. Wire `t()` here — it is the i18n seam. */
  value: FormMessagesValue;
  children?: React.ReactNode;
}

/** App-level default validation messages. Mount once, next to your i18n provider. */
export function FormMessages({ value, children }: FormMessagesProps) {
  const parent = React.useContext(MessagesContext);
  // Nested providers merge (an inner one overrides only the keys it declares).
  const merged = React.useMemo(() => (parent ? { ...parent, ...value } : value), [parent, value]);
  return <MessagesContext.Provider value={merged}>{children}</MessagesContext.Provider>;
}

/** The app-level message table, or `null` outside a provider. */
export function useFormMessages(): FormMessagesValue | null {
  return React.useContext(MessagesContext);
}

/** Resolve one rule's message through the cascade: field → provider → default. */
export function resolveMessage(rule: RuleName, ctx: MessageCtx, field?: FormMessagesValue, app?: FormMessagesValue | null): string {
  const entry = field?.[rule] ?? app?.[rule] ?? DEFAULT_MESSAGES[rule];
  return typeof entry === "function" ? entry(ctx) : entry;
}
