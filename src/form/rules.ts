/* The rule engine for `jenosize-ui/form` (docs/form-api-v2.md §4.3 + §6).
 *
 * Every bound control declares its rules in ONE `validate={{ … }}` bag — kept
 * separate from the control's own props on purpose: `max={99}` on a NumberInput
 * clamps the STEPPER (what you can enter), `validate={{ max: 10 }}` decides what
 * PASSES. Conflating them was the v1 mistake.
 *
 * The bag is data, not a resolver: fields register their bag into the form's
 * registry and ONE resolver (built in `useForm`) walks it. That is what lets the
 * `schema` escape hatch coexist — a Zod resolver would otherwise make RHF skip
 * every field-level rule (verified against RHF 7). */

import { devWarn } from "../lib/dev-warn";

import type { FormMessagesValue, MessageCtx, RuleName } from "./messages";
import type { FieldValues } from "react-hook-form";

/* ------------------------------------------------------------------ payloads */

/** Which payload a bound control emits — decides what "empty" means and which
 *  rules apply. Set by the control itself, never by the caller. */
export type FieldKind = "string" | "enum" | "number" | "date" | "boolean" | "array" | "file";

/** `false`/`undefined` = passed. A string = failed WITH that message. */
export type CheckResult = string | false | null | undefined | void;

type Of<T, R> = R | ((values: T) => R);

interface BaseValidate<T extends FieldValues, TValue> {
  /** Blocks an empty value. A function makes it conditional on other fields. */
  required?: Of<T, boolean>;
  /** Free-form escape (may be async): return a string to fail with that message. */
  check?: (value: TValue, values: T) => CheckResult | Promise<CheckResult>;
}

export interface StringValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string> {
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  email?: boolean;
  url?: boolean;
  /** Cross-field equality — `equals: (v) => v.password`. */
  equals?: (values: T) => string | null | undefined;
}

/** Select / Combobox / RadioGroup: the valid set is DERIVED from `options`, so
 *  there is nothing to declare beyond requiredness. */
export interface EnumValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string | null> {
  /**
   * Opt out of the free `oneOf` check derived from `options`.
   *
   * That check assumes `options` is the COMPLETE valid set. Pass `false` when it is not — a paged
   * list, a server-side search, anything where the currently-rendered options are a window onto a
   * larger set. Without it a correctly selected value that has scrolled out of the current page
   * fails validation on submit with "Pick one of the available options", and there is nothing the
   * user can do about it.
   *
   * `filter={null}` (caller-owned search) and `creatable` are detected automatically — this is for
   * the partial-ness the library cannot see.
   */
  oneOf?: false;
}

export interface NumberValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, number | null> {
  min?: Of<T, number | null | undefined>;
  max?: Of<T, number | null | undefined>;
  integer?: boolean;
  positive?: boolean;
  negative?: boolean;
  nonNegative?: boolean;
  multipleOf?: number;
}

/** A date bound: an ISO string, the literal `"today"`, or a function of the values. */
export type DateBound<T extends FieldValues> = Of<T, string | null | undefined>;

export interface DateValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string | null> {
  /** Inclusive lower bound. */
  min?: DateBound<T>;
  /** Inclusive upper bound. */
  max?: DateBound<T>;
  /** Exclusive lower bound — `after: (v) => v.startAt`. */
  after?: DateBound<T>;
  /** Exclusive upper bound. */
  before?: DateBound<T>;
}

/** `required` on a boolean means "must be checked" — a checked box has satisfied
 *  its requirement, so it can never be invalid (AGENTS §6). */
export interface BooleanValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, boolean> {}

export interface ArrayValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string[]> {
  minItems?: number;
  maxItems?: number;
  unique?: boolean;
}

export interface FileValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, File[]> {
  minFiles?: number;
  maxFiles?: number;
  /** Max bytes per file. */
  maxSize?: number;
  /** Same grammar as the picker's `accept` — here it REJECTS, there it filters. */
  accept?: string;
}

export type AnyValidate<T extends FieldValues = FieldValues> = StringValidate<T> &
  EnumValidate<T> &
  NumberValidate<T> &
  DateValidate<T> &
  BooleanValidate<T> &
  ArrayValidate<T> &
  FileValidate<T>;

/* --------------------------------------------------------------- registry */

/** One registered control. Held by ref so the resolver always sees the latest
 *  closures without the registry itself causing renders. */
export interface RegisteredField<T extends FieldValues = FieldValues> {
  name: string;
  kind: FieldKind;
  validate?: AnyValidate<T>;
  /** For "{label} is required". */
  label?: string;
  /** Field-level message overrides. */
  messages?: FormMessagesValue;
  /** Flattened `options` values — powers the free `oneOf` check. */
  optionValues?: string[];
  /** Whether the control is disabled (disabled controls are never validated). */
  disabled?: boolean;
  /**
   * A verdict that does NOT come from the value — evaluated BEFORE every rule, `required` included.
   *
   * Internal, set by `Form.Uploads` and nothing else. Three things it has to be, and `check` is none
   * of them:
   *   · **first.** While the only row is still uploading the value is `[]`, so `required` would fire
   *     and tell the user to attach a file they already attached. "Wait for the uploads to finish"
   *     outranks every rule, because no rule can be satisfied yet.
   *   · **run on an empty value.** The empty branch below skips everything on purpose — an untouched
   *     optional field is absent, not wrong — and in-flight is exactly the empty case.
   *   · **never memoized.** `useForm` caches a `check` verdict under `value|values`; removing a
   *     failed row leaves both at `[]`, so a cached answer would outlive the row it described and
   *     the form could never be submitted again.
   *
   * Kept out of `check` rather than bending it, because all three are RIGHT for a rule that
   * describes the value, and the published `check` examples assume a non-empty one
   * (`await slugTaken(value)` would query for the empty slug).
   */
  guard?: () => string | undefined;
  /** Where the error is stored, when that differs from the value's own path —
   *  `<Form.Array>` reads values at `invites` but writes its error to
   *  `invites.root` so it can't clobber the per-row errors. */
  errorPath?: string;
}

/**
 * Every mounted control's rules, keyed by field name — a Map you can SUBSCRIBE to.
 *
 * The subscription is not decoration: `<Form>`'s banner shows the errors whose
 * field is NOT mounted, so it has to re-render when a field arrives or leaves —
 * a plain Map mutates without telling React, and the banner would keep showing a
 * message the field it belongs to has already taken back (and vice versa).
 */
export class FieldRegistry<T extends FieldValues = FieldValues> extends Map<string, { current: RegisteredField<T> }> {
  private listeners = new Set<() => void>();

  /** Bumped on every membership change — the snapshot `useSyncExternalStore` reads. */
  version = 0;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** The current membership version (identity-stable function, for React). */
  getVersion = (): number => this.version;

  private changed(): void {
    this.version += 1;
    for (const listener of this.listeners) listener();
  }

  override set(name: string, entry: { current: RegisteredField<T> }): this {
    const isNew = !this.has(name);
    super.set(name, entry);
    // Re-registering the same name (a re-render) is not a membership change.
    if (isNew) this.changed();
    return this;
  }

  override delete(name: string): boolean {
    const existed = super.delete(name);
    if (existed) this.changed();
    return existed;
  }
}

/* ------------------------------------------------------------ path helpers */

const segments = (path: string) => path.split(/[.[\]]+/).filter(Boolean);

export function getPath(target: unknown, path: string): unknown {
  let node: unknown = target;
  for (const key of segments(path)) {
    if (node == null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  return node;
}

export function setPath(target: Record<string, unknown>, path: string, value: unknown): void {
  const keys = segments(path);
  let node: Record<string, unknown> = target;
  for (const [index, key] of keys.entries()) {
    if (index === keys.length - 1) {
      node[key] = value;
      break;
    }
    const next = node[key];
    if (next == null || typeof next !== "object") {
      const nextKey = keys[index + 1];
      // A numeric next segment means this level is an array (`invites.0.email`).
      node[key] = nextKey !== undefined && /^\d+$/.test(nextKey) ? [] : {};
    }
    node = node[key] as Record<string, unknown>;
  }
}

export function hasPath(target: unknown, path: string): boolean {
  return getPath(target, path) !== undefined;
}

/** Deep-copy the values with every string trimmed — the house default (§5), so
 *  `"   "` never satisfies `required` and nobody writes `.trim().min(1)` again.
 *  Only plain objects/arrays are walked; File/Date/etc. pass through by reference. */
export function trimValues<V>(values: V): V {
  if (typeof values === "string") return values.trim() as unknown as V;
  if (Array.isArray(values)) return values.map((item) => trimValues(item)) as unknown as V;
  if (values && typeof values === "object" && Object.getPrototypeOf(values) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(values)) out[key] = trimValues(value);
    return out as unknown as V;
  }
  return values;
}

/* -------------------------------------------------------------- evaluation */

const call = <T, R>(source: Of<T, R> | undefined, values: T): R | undefined => (typeof source === "function" ? (source as (v: T) => R)(values) : source);

const isEmpty = (kind: FieldKind, value: unknown): boolean => {
  switch (kind) {
    case "string": {
      return typeof value !== "string" || value.trim() === "";
    }
    case "enum":
    case "date": {
      return value == null || value === "";
    }
    case "number": {
      return value == null || Number.isNaN(value);
    }
    case "boolean": {
      // A boolean's requirement is "checked", so `false` reads as empty.
      return value !== true;
    }
    case "array":
    case "file": {
      return !Array.isArray(value) || value.length === 0;
    }
  }
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

/** ISO day/instant → comparable number. Returns `null` for unparseable input. */
/** The day a bare clock time is anchored to, so `"09:30" < "17:00"` compares as
 *  numbers. Both sides of any comparison get the same anchor, so the date part
 *  cancels out — it only has to be a real, DST-free day. */
const TIME_ONLY_DAY = "1970-01-01T";

const toTime = (value: unknown): number | null => {
  if (typeof value !== "string" || value === "") return null;
  // A time-only field (`format="HH:mm"`) emits a bare clock time, which `Date`
  // cannot parse on its own — without this every date rule would silently skip
  // and a start/end pair of times would validate as if it had no rules at all.
  const iso = /^\d{2}:\d{2}(:\d{2})?$/.test(value) ? TIME_ONLY_DAY + value : value;
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? null : time;
};

/**
 * Today, in the USER'S timezone.
 *
 * `toISOString()` converts to UTC first, so west of Greenwich it returns TOMORROW for most of the
 * evening: at 20:30 in New York it yields the next day, and `min: "today"` then rejected today —
 * on the date-range demo this repo ships. East of UTC+12 the mirror failure hits `max: "today"`.
 * The date the user means is the one on their own calendar, so read the local parts directly.
 */
const todayIso = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

const resolveDateBound = <T extends FieldValues>(bound: DateBound<T> | undefined, values: T): number | null => {
  const raw = call(bound, values);
  return toTime(raw === "today" ? todayIso() : raw);
};

/** An `accept` entry is an extension (`.pdf`), a MIME glob (`image/*`), or a full MIME type
 *  (`application/pdf`). A bare word like `"pdf"` matches NOTHING — it is not an extension (no dot)
 *  and not a MIME type (no slash) — so the rule silently rejects every file. `accept` has to stay a
 *  `string` (the grammar is open: any MIME type is legal), which is exactly the case
 *  `docs/type-safety-policy.md` says owes a dev-mode tripwire instead of a narrower type. */
const isAcceptEntry = (entry: string): boolean => entry.startsWith(".") || entry.includes("/");

const matchesAccept = (file: File, accept: string): boolean => {
  const entries = accept
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  const bogus = entries.filter((entry) => !isAcceptEntry(entry));
  if (bogus.length > 0) {
    devWarn(
      `\`accept\` entr${bogus.length === 1 ? "y" : "ies"} ${bogus.map((e) => `"${e}"`).join(", ")} match nothing — ` +
        `use an extension (".pdf"), a MIME glob ("image/*"), or a full MIME type ("application/pdf").`
    );
  }

  return entries.some((entry) => {
    if (entry.startsWith(".")) return file.name.toLowerCase().endsWith(entry);
    if (entry.endsWith("/*")) return file.type.toLowerCase().startsWith(entry.slice(0, -1));
    return file.type.toLowerCase() === entry;
  });
};

/** A failed rule, ready to become an RHF `FieldError`. */
export interface RuleFailure {
  rule: RuleName;
  message: string;
}

type Emit = (rule: RuleName, extra?: Pick<MessageCtx, "min" | "max">) => RuleFailure;

/**
 * Run one field's bag. Fixed order — `required` → format → bounds → cross-field
 * → `check` — so the order of keys in the object literal can never change the
 * message a user sees. Stops at the FIRST failure (one field, one message).
 *
 * The async `check` only runs when every synchronous rule passed, so a network
 * round-trip never fires for a value that is already invalid.
 */
export async function evaluateField<T extends FieldValues>(
  entry: RegisteredField<T>,
  value: unknown,
  values: T,
  makeMessage: (rule: RuleName, extra?: Pick<MessageCtx, "min" | "max">) => string
): Promise<RuleFailure | undefined> {
  if (entry.disabled) return undefined;
  const v = entry.validate;
  const emit: Emit = (rule, extra) => ({ rule, message: makeMessage(rule, extra) });

  // Before EVERY rule, `required` included — see `RegisteredField.guard`.
  const blocked = entry.guard?.();
  if (blocked) return { rule: "check", message: blocked };

  const empty = isEmpty(entry.kind, value);
  const required = call(v?.required, values) === true;

  if (required && empty) return emit("required");
  if (empty && entry.kind !== "boolean") {
    // An untouched optional field skips every other rule — `min` on an empty
    // number is not a violation, it is just absent.
    //
    // A COLLECTION is the exception: its lower bound is a statement about the
    // collection itself, so `minItems: 1` (or `<Form.Array min={1}>`) must fail on
    // an empty array. Otherwise "at least one" would silently need `required` too.
    if (entry.kind === "array" && v?.minItems !== undefined && v.minItems > 0) return emit("minItems", { min: v.minItems });
    if (entry.kind === "file" && v?.minFiles !== undefined && v.minFiles > 0) return emit("minFiles", { min: v.minFiles });
    // `equals` is the other exception, for the same reason: it is a statement about two fields
    // AGREEING, not a bound on this one. Skipping it left the canonical confirm-password — written
    // exactly as docs/form-api-v2.md §4.4 shows it, `equals` without `required` — submitting with a
    // blank confirmation. Empty-vs-empty still passes: there is nothing to disagree about yet, and
    // `required` is the rule for "must be filled".
    if (v?.equals && (v.equals(values) ?? "") !== "") return emit("equals");
    return undefined;
  }

  // --- enum: the valid set comes free from `options` -----------------------
  // …but only when `options` IS the whole set. `optionValues` is omitted upstream for a
  // caller-filtered or creatable list, and `oneOf: false` covers the partial-ness the library
  // cannot detect (a paged list). Otherwise a value that is correct but no longer in the rendered
  // window fails on submit, with no action available to the user.
  if (entry.optionValues && v?.oneOf !== false) {
    const allowed = new Set(entry.optionValues);
    const picked = Array.isArray(value) ? (value as string[]) : [value as string];
    if (picked.some((item) => typeof item === "string" && item !== "" && !allowed.has(item))) return emit("oneOf");
  }

  switch (entry.kind) {
    case "string": {
      const text = String(value).trim();
      if (v?.email && !EMAIL.test(text)) return emit("email");
      if (v?.url && !isUrl(text)) return emit("url");
      // `.test()` on a /g or /y regex advances `lastIndex` and resumes from there on the next call,
      // so the SAME value alternates pass/fail — under `mode: "onChange"` a correct entry flickers
      // an error every other keystroke. Reset before testing rather than reject the flag: the
      // caller's regex is still theirs, it just must not carry state between validations.
      if (v?.pattern) {
        v.pattern.lastIndex = 0;
        if (!v.pattern.test(text)) return emit("pattern");
      }
      if (v?.minLength !== undefined && text.length < v.minLength) return emit("minLength", { min: v.minLength });
      if (v?.maxLength !== undefined && text.length > v.maxLength) return emit("maxLength", { max: v.maxLength });
      if (v?.equals) {
        const other = v.equals(values);
        if ((other ?? "") !== text) return emit("equals");
      }
      break;
    }
    case "number": {
      const num = value as number;
      if (v?.integer && !Number.isSafeInteger(num)) return emit("integer");
      if (v?.positive && num <= 0) return emit("positive");
      if (v?.negative && num >= 0) return emit("negative");
      if (v?.nonNegative && num < 0) return emit("nonNegative");
      // Divide, don't modulo. `0.3 % 0.1` is 0.09999999999999998 — larger than EPSILON — so the
      // old check reported "must be a multiple of 0.1" for a value that is exactly that, and every
      // decimal step (0.1 currency, 0.25 hours) was unusable. Comparing the RATIO to its nearest
      // integer keeps the float error proportional instead of absolute. A zero or non-finite
      // divisor is a caller bug, not a violation of it — `5 % 0` is NaN, which silently passed.
      if (v?.multipleOf !== undefined) {
        const ratio = num / v.multipleOf;
        if (!Number.isFinite(ratio) || Math.abs(ratio - Math.round(ratio)) > 1e-9) return emit("multipleOf", { min: v.multipleOf });
      }
      // `v` is the intersection of every bag, so the shared `min`/`max` keys widen
      // to include the date bounds — in this branch they are numbers.
      const min = call(v?.min, values) as number | null | undefined;
      if (min != null && num < min) return emit("min", { min });
      const max = call(v?.max, values) as number | null | undefined;
      if (max != null && num > max) return emit("max", { max });
      break;
    }
    case "date": {
      const time = toTime(value);
      if (time === null) break;
      const min = resolveDateBound(v?.min, values);
      const max = resolveDateBound(v?.max, values);
      const after = resolveDateBound(v?.after, values);
      const before = resolveDateBound(v?.before, values);
      if (min !== null && time < min) return emit("min", { min: String(call(v?.min, values) ?? "") });
      if (max !== null && time > max) return emit("max", { max: String(call(v?.max, values) ?? "") });
      // `after`/`before` carry their RESOLVED bound too (as the lower/upper one) —
      // a computed bound (`before: (v) => minusHours(v.startAt, 8)`) exists only in
      // here, so without this a message could never name the date it demands, and
      // two date fields in one form could not explain themselves differently.
      if (after !== null && time <= after) return emit("after", { min: String(call(v?.after, values) ?? "") });
      if (before !== null && time >= before) return emit("before", { max: String(call(v?.before, values) ?? "") });
      break;
    }
    case "array": {
      const items = value as unknown[];
      if (v?.minItems !== undefined && items.length < v.minItems) return emit("minItems", { min: v.minItems });
      if (v?.maxItems !== undefined && items.length > v.maxItems) return emit("maxItems", { max: v.maxItems });
      if (v?.unique && new Set(items.map((item) => String(item).toLowerCase())).size !== items.length) return emit("unique");
      break;
    }
    case "file": {
      const files = value as File[];
      const { minFiles, maxFiles, maxSize, accept } = v ?? {};
      if (minFiles !== undefined && files.length < minFiles) return emit("minFiles", { min: minFiles });
      if (maxFiles !== undefined && files.length > maxFiles) return emit("maxFiles", { max: maxFiles });
      if (maxSize !== undefined && files.some((file) => file.size > maxSize)) return emit("maxSize", { max: maxSize });
      if (accept && files.some((file) => !matchesAccept(file, accept))) return emit("accept");
      break;
    }
    case "enum":
    case "boolean": {
      break;
    }
  }

  if (v?.check) {
    const outcome = await v.check(value as never, values);
    if (typeof outcome === "string" && outcome !== "") return { rule: "check", message: outcome };
  }
  return undefined;
}
