import * as React from 'react';
import { FieldValues, FieldPathByValue, FieldPath, Control, FieldPathValue, FieldArrayPath, FieldArray, ControllerRenderProps, ControllerFieldState, UseFormReturn, ErrorOption, UseFormProps, FieldErrors } from 'react-hook-form';
export { FieldErrors, FieldValues, FieldArrayPath as FormArrayPath, FieldArray as FormArrayValue, Control as FormControl, ErrorOption as FormErrorOption, FieldPath as FormPath, FieldPathByValue as FormPathByValue, FieldPathValue as FormPathValue, SubmitErrorHandler, SubmitHandler, useWatch } from 'react-hook-form';
import { a as ButtonProps } from './Button-Bt7pzM4R.js';
import { CheckboxProps, CheckboxGroupProps, CheckboxGroupOption } from './checkbox.js';
import { ColorInputProps } from './color-input.js';
import { ComboboxProps, ComboboxOption } from './combobox.js';
import { DateInputProps } from './date-input.js';
import { a as DropzoneProps, h as FileRejection, o as UseUploadsResult } from './use-uploads-cHo2p7Gn.js';
import { InputProps } from './input.js';
import { NumberInputProps } from './number-input.js';
import { c as PaymentInputProps } from './PaymentInput-s7_s3UDi.js';
import { RadioGroupProps, RadioOption } from './radio.js';
import { f as SelectProps, e as SelectOption } from './Select-r233iMaU.js';
import { SwitchProps } from './switch.js';
import { a as TagInputProps } from './TagInput-w_l9Fp5i.js';
import { TextareaProps } from './textarea.js';
import { b as Option, d as OptionOrGroup } from './options-CPEIgjtd.js';
import '@base-ui/react/use-render';
import './color-CtSxc1Rh.js';
import './overflow-Df0h42Oi.js';
import './color-value-DYzChVOW.js';
import './picker-draft-BPV3MUPY.js';
import './control-size-CaxQhkKh.js';
import './shared-CGf2D8ZX.js';
import '@base-ui/react/popover';
import './GradientPicker-Bv3V3vL_.js';
import './labels-CuSlirP_.js';
import './multi-value-CJb_tnvi.js';
import '@base-ui/react/combobox';
import './date-utils-7hTFTXNK.js';
import '@base-ui/react/number-field';
import '@base-ui/react/select';
import '@base-ui/react/switch';

/** Every rule the `validate` bag can fail with — the key space shared by the
 *  provider, the per-field override, and the defaults. */
type RuleName = "required" | "check" | "minLength" | "maxLength" | "pattern" | "email" | "url" | "equals" | "min" | "max" | "integer" | "positive" | "negative" | "nonNegative" | "multipleOf" | "after" | "before" | "minItems" | "maxItems" | "unique" | "minFiles" | "maxFiles" | "maxSize" | "accept" | "oneOf";
/** What a message function receives. `min`/`max` carry the rule's own bound so a
 *  translation can interpolate it (`t("form.maxLength", { max })`). */
interface MessageCtx {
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
type FormMessage = string | ((ctx: MessageCtx) => string);
type FormMessagesValue = Partial<Record<RuleName, FormMessage>>;
/** The built-in English fallbacks — the last link of the cascade. */
declare const DEFAULT_MESSAGES: Required<FormMessagesValue>;
interface FormMessagesProps {
    /** App-level defaults keyed by rule name. Wire `t()` here — it is the i18n seam. */
    value: FormMessagesValue;
    children?: React.ReactNode;
}
/** App-level default validation messages. Mount once, next to your i18n provider. */
declare function FormMessages({ value, children }: FormMessagesProps): React.JSX.Element;
/** The app-level message table, or `null` outside a provider. */
declare function useFormMessages(): FormMessagesValue | null;

/** Which payload a bound control emits — decides what "empty" means and which
 *  rules apply. Set by the control itself, never by the caller. */
type FieldKind = "string" | "enum" | "number" | "date" | "boolean" | "array" | "file";
/** `false`/`undefined` = passed. A string = failed WITH that message. */
type CheckResult = string | false | null | undefined | void;
type Of<T, R> = R | ((values: T) => R);
interface BaseValidate<T extends FieldValues, TValue> {
    /** Blocks an empty value. A function makes it conditional on other fields. */
    required?: Of<T, boolean>;
    /** Free-form escape (may be async): return a string to fail with that message. */
    check?: (value: TValue, values: T) => CheckResult | Promise<CheckResult>;
}
interface StringValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string> {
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
interface EnumValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string | null> {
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
interface NumberValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, number | null> {
    min?: Of<T, number | null | undefined>;
    max?: Of<T, number | null | undefined>;
    integer?: boolean;
    positive?: boolean;
    negative?: boolean;
    nonNegative?: boolean;
    multipleOf?: number;
}
/** A date bound: an ISO string, the literal `"today"`, or a function of the values. */
type DateBound<T extends FieldValues> = Of<T, string | null | undefined>;
interface DateValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string | null> {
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
interface BooleanValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, boolean> {
}
interface ArrayValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, string[]> {
    minItems?: number;
    maxItems?: number;
    unique?: boolean;
}
interface FileValidate<T extends FieldValues = FieldValues> extends BaseValidate<T, File[]> {
    minFiles?: number;
    maxFiles?: number;
    /** Max bytes per file. */
    maxSize?: number;
    /** Same grammar as the picker's `accept` — here it REJECTS, there it filters. */
    accept?: string;
}
type AnyValidate<T extends FieldValues = FieldValues> = StringValidate<T> & EnumValidate<T> & NumberValidate<T> & DateValidate<T> & BooleanValidate<T> & ArrayValidate<T> & FileValidate<T>;
/** One registered control. Held by ref so the resolver always sees the latest
 *  closures without the registry itself causing renders. */
interface RegisteredField<T extends FieldValues = FieldValues> {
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
declare class FieldRegistry<T extends FieldValues = FieldValues> extends Map<string, {
    current: RegisteredField<T>;
}> {
    private listeners;
    /** Bumped on every membership change — the snapshot `useSyncExternalStore` reads. */
    version: number;
    subscribe: (listener: () => void) => (() => void);
    /** The current membership version (identity-stable function, for React). */
    getVersion: () => number;
    private changed;
    set(name: string, entry: {
        current: RegisteredField<T>;
    }): this;
    delete(name: string): boolean;
}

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
type BoundProps<P, TFieldValues extends FieldValues, TName, TValidate> = Omit<P, "value" | "defaultValue" | "onChange" | "onValueChange" | "onCheckedChange" | "onBlur" | "checked" | "invalid" | "error" | "name" | "required"> & {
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
type OptionValueOf<TValue> = NonNullable<TValue> extends readonly (infer TItem)[] ? TItem extends string ? TItem : string : NonNullable<TValue> extends string ? NonNullable<TValue> : string;
/**
 * `options` whose every `value` is one the FIELD accepts — the reason
 * `<Form.Select name="venue" options={[{ value: "hall-z" }]}/>` is a compile
 * error and not a runtime shrug.
 *
 * Also the annotation for a shared options const, where the field type is spelled
 * directly: `const VENUES: FieldOptions<Venue> = [...]`.
 */
type FieldOptions<TValue, TOption extends Option = Option> = OptionOrGroup<Omit<TOption, "value"> & {
    value: OptionValueOf<TValue>;
}>[];
/** {@link FieldOptions} for the flat-only lists (CheckboxGroup takes no groups). */
type FieldFlatOptions<TValue, TOption extends Option = Option> = (Omit<TOption, "value"> & {
    value: OptionValueOf<TValue>;
})[];
/** The file field is a COMPOSITION, not a component: `FileTrigger` gives the dialog,
 *  a readOnly `Input` displays the picked name(s), and a seamless add-on `Button`
 *  repeats the action — both surfaces call the same `open()`. The library ships no
 *  `FileInput`; this is that recipe, bound once so forms don't re-type it. */
interface FormFileInputProps extends Omit<InputProps, "value" | "defaultValue" | "type" | "readOnly" | "onChange" | "onClick" | "leading" | "trailing" | "leadingAddon" | "trailingAddon"> {
    /** Accepted file types (native `accept` attribute). */
    accept?: string;
    /** Allow selecting more than one file. @default false */
    multiple?: boolean;
    /** Label of the trailing add-on button. @default "Upload" */
    buttonLabel?: string;
    /** Text shown when nothing is selected. @default "Choose a file" */
    placeholder?: string;
}
/**
 * The full drop surface, bound.
 *
 * Unlike `Form.FileInput` — a one-line picker BAR showing "3 files selected" — this binds
 * `<Dropzone>`: a drop target with its own hero, hover and drag states. Same value type (`File[]`),
 * same `kind: "file"`, same `FileValidate` rules. Pick by how much room the form has.
 *
 * `accept` / `maxSize` / `maxFiles` are NOT props here: they come from `validate`, so the numbers
 * the drop is bucketed against and the numbers the resolver validates against cannot disagree
 * (AGENTS §11 — a second channel is props that are silently dead and duplicates that can differ).
 * `fileCount` is supplied from the form value for the same reason.
 */
interface FormDropzoneProps extends Omit<DropzoneProps, "onFilesChange" | "onReject" | "invalid" | "error" | "fileCount" | "accept" | "maxSize" | "maxFiles"> {
    /** Where a rejection goes. By default it becomes the field's message, so a bad drop reports
     *  through the same `Field.Error` a validation failure does. Pass a function to take over
     *  entirely — then nothing is set. */
    onReject?: (rejections: readonly FileRejection[]) => void;
}
/**
 * The drop surface bound to ALREADY-UPLOADED files: the field holds `string[]` — the ids your
 * transport returned — not `File[]`.
 *
 * **This is the other upload timing, not a variant of `Form.Dropzone`.** `Form.Dropzone` uploads at
 * SUBMIT: the field carries `File[]`, and one multipart POST sends everything (no progress, no
 * cancel, one request a proxy can time out). `Form.Uploads` uploads at PICK: `useUploads` sends each
 * file as it lands, and by the time Save is pressed the bytes are stored, so the form submits small
 * JSON references. Two field types, so they are two components — a mode flag would make the value
 * type depend on a boolean, and half the props dead on each side.
 *
 * **`uploads` is the single state owner (AGENTS §11), and it is REQUIRED.** The rows, the progress,
 * the `AbortController`s and the retry all belong to the hook instance; this field renders its
 * `<FileList>` and PROJECTS `uploads.results` onto the form value. There is no `File[]` mode here and
 * no second data channel.
 *
 * Two guarantees the projection buys, both of which a hand-rolled version keeps missing:
 *   · **submit is blocked while anything is in flight** — otherwise Save posts a value that is still
 *     growing, and the last file is silently dropped;
 *   · **a failed row blocks it too** — the user must retry or remove it, because a form that submits
 *     "4 of 5 attachments" without saying so is worse than one that refuses.
 *
 * `accept` / `maxSize` stay PROPS here rather than moving into `validate` (which is where
 * `Form.Dropzone` puts them): they describe a `File` at drop time, and the field's value is ids — a
 * resolver reading `["att_9f3"]` has nothing left to check them against. `maxFiles` is NOT a prop,
 * because the count IS checkable from ids: it comes from `validate.maxItems`, one number, one source.
 */
interface FormUploadsProps extends Omit<DropzoneProps, "onFilesChange" | "onReject" | "invalid" | "error" | "fileCount" | "maxFiles"> {
    /** **Required.** The hook instance that owns the rows. @see useUploads */
    uploads: UseUploadsResult<string>;
    /** Where a rejection goes. Defaults to the field's message, like `Form.Dropzone`. */
    onReject?: (rejections: readonly FileRejection[]) => void;
    /** Drop the `<FileList>` this field renders under the surface, to place it yourself.
     *  @default false */
    hideList?: boolean;
}
interface FormSubmitProps<TFieldValues extends FieldValues = FieldValues> extends Omit<ButtonProps, "type" | "form"> {
    /** Only needed when the button renders OUTSIDE `<Form>` (a `Dialog` footer):
     *  pass the instance and the button owns the form through its `form` attribute. */
    form?: JzForm<TFieldValues>;
}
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
interface ScopedFields<TFieldValues extends FieldValues, TScope extends FieldValues> {
    Input: <TName extends PathOf<TScope, string>>(props: BoundProps<InputProps, TFieldValues, TName, StringValidate<TFieldValues>>) => React.ReactElement;
    Textarea: <TName extends PathOf<TScope, string>>(props: BoundProps<TextareaProps, TFieldValues, TName, StringValidate<TFieldValues>>) => React.ReactElement;
    Select: <TName extends PathOf<TScope, string | string[] | null>>(props: Omit<BoundProps<SelectProps, TFieldValues, TName, EnumValidate<TFieldValues> & ArrayValidate<TFieldValues>>, "options"> & {
        /** The rows — each `value` checked against this field's own union. */
        options: FieldOptions<FieldPathValue<TScope, TName>, SelectOption>;
    }) => React.ReactElement;
    Combobox: <TName extends PathOf<TScope, string | string[] | null>>(props: Omit<BoundProps<ComboboxProps, TFieldValues, TName, EnumValidate<TFieldValues> & ArrayValidate<TFieldValues>>, "options"> & {
        /** The rows — each `value` checked against this field's own union. */
        options: FieldOptions<FieldPathValue<TScope, TName>, ComboboxOption>;
    }) => React.ReactElement;
    Checkbox: <TName extends PathOf<TScope, boolean>>(props: BoundProps<CheckboxProps, TFieldValues, TName, BooleanValidate<TFieldValues>>) => React.ReactElement;
    CheckboxGroup: <TName extends PathOf<TScope, string[]>>(props: Omit<BoundProps<CheckboxGroupProps, TFieldValues, TName, ArrayValidate<TFieldValues>>, "options"> & {
        /** The rows — each `value` checked against this field's own item type. */
        options?: FieldFlatOptions<FieldPathValue<TScope, TName>, CheckboxGroupOption>;
    }) => React.ReactElement;
    RadioGroup: <TName extends PathOf<TScope, string | null>>(props: Omit<BoundProps<RadioGroupProps, TFieldValues, TName, EnumValidate<TFieldValues>>, "options"> & {
        /** The rows — each `value` checked against this field's own union. */
        options?: FieldOptions<FieldPathValue<TScope, TName>, RadioOption>;
    }) => React.ReactElement;
    Switch: <TName extends PathOf<TScope, boolean>>(props: Omit<BoundProps<SwitchProps, TFieldValues, TName, never>, "validate" | "messages">) => React.ReactElement;
    NumberInput: <TName extends PathOf<TScope, number | null>>(props: BoundProps<NumberInputProps, TFieldValues, TName, NumberValidate<TFieldValues>>) => React.ReactElement;
    DateInput: <TName extends PathOf<TScope, string | null>>(props: BoundProps<DateInputProps, TFieldValues, TName, DateValidate<TFieldValues>>) => React.ReactElement;
    /** The field holds the CSS string (`"#7f56d9"`, `"linear-gradient(…)"`), not the colour union —
     *  `toCss` / `parseCss` are the boundary, so `required` and the string rules apply unchanged. */
    ColorInput: <TName extends PathOf<TScope, string>>(props: BoundProps<ColorInputProps, TFieldValues, TName, StringValidate<TFieldValues>>) => React.ReactElement;
    TagInput: <TName extends PathOf<TScope, string[]>>(props: BoundProps<TagInputProps, TFieldValues, TName, ArrayValidate<TFieldValues>>) => React.ReactElement;
    PaymentInput: <TName extends PathOf<TScope, string>>(props: BoundProps<PaymentInputProps, TFieldValues, TName, StringValidate<TFieldValues>>) => React.ReactElement;
    FileInput: <TName extends PathOf<TScope, File[]>>(props: BoundProps<FormFileInputProps, TFieldValues, TName, FileValidate<TFieldValues>>) => React.ReactElement;
    Dropzone: <TName extends PathOf<TScope, File[]>>(props: BoundProps<FormDropzoneProps, TFieldValues, TName, FileValidate<TFieldValues>>) => React.ReactElement;
    /** Uploads at PICK, so the field holds the ids your transport returned. `Form.Dropzone` is the
     *  upload-at-SUBMIT sibling, whose field holds `File[]`. */
    Uploads: <TName extends PathOf<TScope, string[]>>(props: BoundProps<FormUploadsProps, TFieldValues, TName, ArrayValidate<TFieldValues>>) => React.ReactElement;
    /** Dynamic rows. At the top level it is `Form.Array`; inside a row it is the
     *  NESTED array (`orders.2.items` → `orders.2.items.5.qty`), already scoped by
     *  its parent — either way there is no `form` prop to remember. */
    Array: BoundArray<TFieldValues, TScope>;
}

/** The shape of one row, derived from the array field it belongs to. */
type RowOf<TFieldValues extends FieldValues, TName extends FieldArrayPath<TFieldValues>> = FieldArray<TFieldValues, TName> extends FieldValues ? FieldArray<TFieldValues, TName> : FieldValues;
/** `Form.Array` / `row.Array` as the instance-bound namespace exposes it: the
 *  scope already fixes which array fields exist, so there is no `form` prop. */
type BoundArray<TFieldValues extends FieldValues, TScope extends FieldValues> = <TName extends FieldArrayPath<TScope>>(props: Omit<FormArrayProps<TFieldValues, TScope, TName>, "form">) => React.ReactElement;
/**
 * What the children render-function receives for each row.
 *
 * The bound controls arrive re-typed for THIS row (`row.Input name="email"`),
 * which is how a row field stays short and still type-checked: `name` is
 * validated against the row's shape, not the whole form's. They are the same
 * component references as `Form.Input` & friends, so nothing remounts.
 */
type FormArrayRow<TFieldValues extends FieldValues = FieldValues, TRow extends FieldValues = FieldValues> = ScopedFields<TFieldValues, TRow> & {
    /** Row position, 0-based. */
    index: number;
    first: boolean;
    last: boolean;
    /** Current row count. */
    count: number;
    /** Remove this row (a no-op at `min`). */
    remove: () => void;
    /** Stable remove Button, already wired + disabled at `min`. */
    Remove: typeof FormArrayRemove;
};
/** The per-row remove Button. A module-level component (never re-created inside
 *  the render fn) so a row's button keeps its identity — and its focus. */
declare function FormArrayRemove({ children, ...rest }: Omit<ButtonProps, "onClick" | "type">): React.JSX.Element | null;
declare namespace FormArrayRemove {
    var displayName: string;
}
interface FormArrayProps<TFieldValues extends FieldValues, TScope extends FieldValues = TFieldValues, TName extends FieldArrayPath<TScope> = FieldArrayPath<TScope>> {
    /** The instance, injected by the namespace `useForm()` returns — never written by
     *  hand (`Form.Array` and `row.Array` both arrive already scoped, which is what
     *  types `name` against the real array fields and `row.*` against the row shape).
     *  Runtime wiring comes from context when it is absent. */
    form?: JzForm<TFieldValues>;
    /** The array field (`"invites"`). Row fields are then written relative to it. */
    name: TName;
    /** Group label above the rows. */
    label?: React.ReactNode;
    /** Muted helper under the label. */
    hint?: React.ReactNode;
    /** Fewest rows allowed — also the point where Remove goes disabled. */
    min?: number;
    /** Most rows allowed — also the point where Add goes disabled. */
    max?: number;
    /** Key inside a row that must not repeat (`unique="email"`). */
    unique?: keyof RowOf<TScope, TName> & string;
    /** The blank row appended by Add. */
    empty: RowOf<TScope, TName>;
    /** Label of the add button. Pass `null` to render no add button. @default "Add" */
    addLabel?: React.ReactNode;
    /** Message overrides for this array's rules. */
    messages?: FormMessagesValue;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
    children: (row: FormArrayRow<TFieldValues, RowOf<TScope, TName>>) => React.ReactNode;
}

interface FormFieldRenderArgs<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>> {
    field: ControllerRenderProps<TFieldValues, TName>;
    fieldState: ControllerFieldState;
    /** `fieldState.invalid`. */
    invalid: boolean;
    /** The resolved message, ready for `Field.Error`. */
    error: string | undefined;
}
interface FormFieldProps<TFieldValues extends FieldValues = FieldValues, TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>> {
    name: TName;
    /** Defaults to the surrounding <Form>'s control. */
    control?: Control<TFieldValues>;
    /** Set by the bound variants, which have already resolved the `<Form.Array>`
     *  prefix — keeps the name from being prefixed twice. @default false */
    absolute?: boolean;
    render: (args: FormFieldRenderArgs<TFieldValues, TName>) => React.ReactElement;
}

interface FormProps<TFieldValues extends FieldValues = FieldValues> {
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
/**
 * `<Form>` — the renderer, plus every bound control, `Form.Array`, `Form.Submit`
 * and the `Form.Field` escape hatch, ALL typed to one form's values.
 *
 * This is the second slot of `useForm()`'s tuple, and the only way to reach a
 * bound control: a field can't be written without a form to check it against, so
 * `name`, `options` values and array keys are hard-typed by construction — there
 * is no "forgot the generic" state to fall into (docs/form-api-v2.md §9).
 */
interface BoundForm<TFieldValues extends FieldValues> extends Omit<ScopedFields<TFieldValues, TFieldValues>, "Array"> {
    (props: Omit<FormProps<TFieldValues>, "form">): React.ReactElement;
    /** Dynamic rows (docs/form-api-v2.md §4.6). */
    Array: BoundArray<TFieldValues, TFieldValues> & {
        /** The per-row remove Button, wired + disabled at `min`. */
        Remove: typeof FormArrayRemove;
    };
    /** Escape hatch: bind any control by hand (`{ field, invalid, error }`). */
    Field: <TName extends FieldPath<TFieldValues>>(props: Omit<FormFieldProps<TFieldValues, TName>, "control">) => React.ReactElement;
    /** Submit button — works inside the `<form>` AND outside it (a Dialog footer),
     *  because the instance it came from owns the element through its id. */
    Submit: (props: Omit<FormSubmitProps<TFieldValues>, "form">) => React.ReactElement;
    displayName?: string;
}

interface UseFormOptions<TFieldValues extends FieldValues> extends Omit<UseFormProps<TFieldValues, unknown, TFieldValues>, "resolver" | "defaultValues" | "values" | "shouldFocusError"> {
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
interface JzForm<TFieldValues extends FieldValues = FieldValues> extends Omit<UseFormReturn<TFieldValues>, "handleSubmit" | "setError" | "reset" | "register" | "unregister"> {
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
    __jz: JzInternals<TFieldValues>;
}
interface JzInternals<TFieldValues extends FieldValues> {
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
    mounted: {
        count: number;
    };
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
type UseFormResult<TFieldValues extends FieldValues> = [form: JzForm<TFieldValues>, Form: BoundForm<TFieldValues>];
declare function useForm<TFieldValues extends FieldValues = FieldValues>(options: UseFormOptions<TFieldValues>): UseFormResult<TFieldValues>;

export { type AnyValidate, type ArrayValidate, type BooleanValidate, type BoundArray, type BoundForm, type BoundProps, type CheckResult, DEFAULT_MESSAGES, type DateBound, type DateValidate, type EnumValidate, type FieldFlatOptions, type FieldKind, type FieldOptions, type FileValidate, type FormArrayProps, type FormArrayRow, type FormFieldProps, type FormFieldRenderArgs, type FormMessage, FormMessages, type FormMessagesProps, type FormMessagesValue, type FormProps, type FormSubmitProps, type JzForm, type MessageCtx, type NumberValidate, type RuleName, type ScopedFields, type StringValidate, type UseFormOptions, type UseFormResult, useForm, useFormMessages };
