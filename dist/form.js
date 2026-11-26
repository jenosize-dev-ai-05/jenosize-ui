"use client";import { Dropzone, FileList, formatFileSize } from './chunk-TDXHBS2C.js';
import './chunk-DCKVNHV5.js';
import { FileTrigger } from './chunk-DJSXIAFH.js';
import { PaymentInput } from './chunk-GHRZC5LS.js';
import { DateInput } from './chunk-4FUOAARS.js';
import './chunk-UCMCJW6C.js';
import { ColorInput } from './chunk-KNKR5TUM.js';
import './chunk-KBQJIVUB.js';
import './chunk-WJB5GWAZ.js';
import { TagInput } from './chunk-YHQJGNXD.js';
import { Textarea } from './chunk-6Q4VVBFO.js';
import './chunk-7OFGPDYJ.js';
import './chunk-4P3JA653.js';
import { parseCss, toCss } from './chunk-UHSGD4CD.js';
import './chunk-XNXBO44X.js';
import './chunk-INYUL4DX.js';
import './chunk-HNNNJP3A.js';
import './chunk-MVUNB43J.js';
import './chunk-EVINS473.js';
import { Select } from './chunk-UU6KUS5O.js';
import './chunk-GWYDOZGQ.js';
import './chunk-YKRE5NIH.js';
import './chunk-S7NNXWIN.js';
import './chunk-YDD46AX2.js';
import { Combobox } from './chunk-URAURI6G.js';
import './chunk-F6NLE6XJ.js';
import './chunk-GYL4KOPT.js';
import './chunk-SKJC2KYD.js';
import './chunk-VDFWWWLL.js';
import './chunk-4P2NBLBW.js';
import { CheckboxGroup, Checkbox } from './chunk-LKUAVDWP.js';
import { RadioGroup } from './chunk-G7B2QUQP.js';
import './chunk-7JBNLEJ7.js';
import { Switch } from './chunk-S55JKMG7.js';
import './chunk-D7EE5GWU.js';
import './chunk-45Y2ZGNK.js';
import './chunk-7S2TBALK.js';
import './chunk-YIHKQ63K.js';
import { Button } from './chunk-3ZZZPT5G.js';
import './chunk-4KRCT3Q2.js';
import './chunk-MVF7FA4D.js';
import './chunk-6T3QAO5K.js';
import './chunk-DWKILXHE.js';
import { Input } from './chunk-7RD5RTHU.js';
import { NumberInput } from './chunk-5Z26DU23.js';
import './chunk-7EUAMHMU.js';
import './chunk-A36W77MQ.js';
import './chunk-O2LG3PNI.js';
import './chunk-EDSK6FEH.js';
import { FIELD_LABEL_CLASS } from './chunk-HB6UA6EF.js';
import './chunk-GPHGPY6T.js';
import './chunk-52IFGFTL.js';
import './chunk-KTWTYK5U.js';
import './chunk-7LSUUEAF.js';
import './chunk-O4GRKO3I.js';
import { CircleAlertIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { devWarn } from './chunk-SF3HCW4G.js';
import './chunk-3ZEEGXYF.js';
import './chunk-VHAA22YE.js';
import * as React8 from 'react';
import { useForm as useForm$1, useFormContext, Controller, useFormState, FormProvider, useWatch, useFieldArray } from 'react-hook-form';
export { useWatch } from 'react-hook-form';
import { jsx, jsxs } from 'react/jsx-runtime';

var RegistryContext = React8.createContext(null);
var RegistryProvider = RegistryContext.Provider;
var ArrayPrefixContext = React8.createContext("");
function ArrayPrefixProvider({ prefix, children }) {
  const parent = React8.useContext(ArrayPrefixContext);
  const value = React8.useMemo(() => `${parent}${prefix}`, [parent, prefix]);
  return /* @__PURE__ */ jsx(ArrayPrefixContext.Provider, { value, children });
}
function useFieldName(name) {
  const prefix = React8.useContext(ArrayPrefixContext);
  return prefix ? `${prefix}${name}` : name;
}
function useArrayPrefix() {
  return React8.useContext(ArrayPrefixContext);
}
function useRegisterField(args) {
  const registry = React8.useContext(RegistryContext);
  const { name, kind, validate, label, messages, optionValues, disabled, errorPath, guard } = args;
  const entryRef = React8.useRef({ name, kind });
  entryRef.current = {
    name,
    kind,
    ...validate && { validate },
    ...typeof label === "string" && { label },
    ...messages && { messages },
    ...optionValues && { optionValues },
    ...disabled !== void 0 && { disabled },
    ...errorPath && { errorPath },
    ...guard && { guard }
  };
  const context = useFormContext();
  React8.useEffect(() => {
    if (!registry) return;
    registry.set(name, entryRef);
    return () => {
      if (registry.get(name) !== entryRef) return;
      registry.delete(name);
      queueMicrotask(() => {
        if (registry.has(name)) return;
        context?.clearErrors(name);
      });
    };
  }, [registry, name]);
}
function optionValuesOf(options) {
  if (!Array.isArray(options)) return void 0;
  const values = [];
  for (const entry of options) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry;
    if (Array.isArray(record.options)) {
      for (const child of record.options) {
        const value = child?.value;
        if (typeof value === "string") values.push(value);
      }
    } else if (typeof record.value === "string") {
      values.push(record.value);
    }
  }
  return values.length > 0 ? values : void 0;
}
function ownsPopupWithFocus(root, active) {
  for (const owner of root.querySelectorAll("[aria-controls],[aria-owns]")) {
    for (const attribute of ["aria-controls", "aria-owns"]) {
      const id = owner.getAttribute(attribute);
      const popup = id ? root.ownerDocument.querySelector(`#${CSS.escape(id)}`) : null;
      if (popup && (popup.contains(active) || active.contains(popup))) return true;
    }
  }
  return false;
}
function stillFocused(root) {
  const active = root.ownerDocument.activeElement;
  if (!active || active === root.ownerDocument.body) return false;
  return root.contains(active) || ownsPopupWithFocus(root, active);
}
function BlurScope({ onBlur, children }) {
  const ref = React8.useRef(null);
  const onBlurRef = React8.useRef(onBlur);
  onBlurRef.current = onBlur;
  const pending = React8.useRef(null);
  React8.useEffect(
    () => () => {
      if (pending.current !== null) clearTimeout(pending.current);
    },
    []
  );
  const handleBlur = () => {
    if (pending.current !== null) clearTimeout(pending.current);
    pending.current = setTimeout(() => {
      pending.current = null;
      const root = ref.current;
      if (root && !stillFocused(root)) onBlurRef.current();
    }, 0);
  };
  return /* @__PURE__ */ jsx("span", { ref, onBlur: handleBlur, style: { display: "contents" }, children });
}
function FormField(props) {
  const { name, control, absolute = false, render } = props;
  const ctx = useFormContext();
  const prefixed = useFieldName(name);
  const resolvedName = absolute ? name : prefixed;
  const resolvedControl = control ?? ctx.control;
  return /* @__PURE__ */ jsx(
    Controller,
    {
      name: resolvedName,
      control: resolvedControl,
      render: ({ field, fieldState }) => /* @__PURE__ */ jsx(BlurScope, { onBlur: field.onBlur, children: render({ field, fieldState, invalid: fieldState.invalid, error: fieldState.error?.message }) })
    }
  );
}

// src/form/labels.ts
var FORM_LABELS = {
  /** `FormArray`'s per-row remove button, when it renders icon-only and has no visible text. */
  removeRow: "Remove row",
  /** Default behind `FormArray`'s `addLabel` prop — the caller's own prop still wins. */
  addRow: "Add",
  /** Defaults behind `Form.FileInput`'s `buttonLabel` / `placeholder` props — each prop still wins. */
  uploadButton: "Upload",
  filePlaceholder: "Choose a file"
};
function useBound(args) {
  const path = useFieldName(args.name);
  useRegisterField({
    name: path,
    kind: args.kind,
    validate: args.validate,
    label: args.label,
    messages: args.messages,
    optionValues: args.partialOptions ? void 0 : optionValuesOf(args.options),
    disabled: args.disabled,
    guard: args.guard
  });
  const conditional = typeof args.validate?.required === "function";
  const context = useFormContext();
  const control = args.control ?? context?.control;
  const values = useWatch({ control, disabled: !conditional });
  const declared = args.validate?.required;
  const required = conditional ? Boolean(declared(values ?? {})) : declared === true;
  return { path, required };
}
function trimOnBlur(field) {
  return () => {
    if (typeof field.value === "string" && field.value !== field.value.trim()) field.onChange(field.value.trim());
  };
}
function FormInput({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "string", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        Input,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? "",
          onChange: field.onChange,
          onBlur: trimOnBlur(field),
          invalid,
          error
        }
      )
    }
  );
}
function FormTextarea({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "string", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        Textarea,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? "",
          onChange: field.onChange,
          onBlur: trimOnBlur(field),
          invalid,
          error
        }
      )
    }
  );
}
function FormSelect({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const multiple = rest.multiple === true;
  const { path, required } = useBound({
    name,
    kind: multiple ? "array" : "enum",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    disabled: rest.disabled,
    control
  });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        Select,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? (multiple ? [] : null),
          onValueChange: (value) => field.onChange(value),
          invalid,
          error
        }
      )
    }
  );
}
function FormCombobox({ name, control, validate, messages, ...rest }) {
  const multiple = rest.multiple === true;
  const partialOptions = rest.filter === null || rest.creatable === true;
  const { path, required } = useBound({
    name,
    kind: multiple ? "array" : "enum",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    partialOptions,
    disabled: rest.disabled,
    control
  });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        Combobox,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? (multiple ? [] : null),
          onValueChange: (value) => field.onChange(value),
          invalid,
          error
        }
      )
    }
  );
}
function FormCheckbox({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "boolean", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        Checkbox,
        {
          ...rest,
          required,
          name: field.name,
          checked: !!field.value,
          onCheckedChange: (checked) => field.onChange(checked),
          invalid,
          error
        }
      )
    }
  );
}
function FormCheckboxGroup({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({
    name,
    kind: "array",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    disabled: rest.disabled,
    control
  });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        CheckboxGroup,
        {
          ...rest,
          required,
          value: field.value ?? [],
          onValueChange: (value) => field.onChange(value),
          invalid,
          error
        }
      )
    }
  );
}
function FormRadioGroup({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({
    name,
    kind: "enum",
    validate,
    label: rest.label,
    messages,
    options: rest.options,
    disabled: rest.disabled,
    control
  });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        RadioGroup,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? "",
          onValueChange: (value) => field.onChange(value),
          invalid,
          error
        }
      )
    }
  );
}
function FormSwitch({
  name,
  control,
  ...rest
}) {
  const path = useFieldName(name);
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field }) => /* @__PURE__ */ jsx(Switch, { ...rest, name: field.name, checked: !!field.value, onCheckedChange: (checked) => field.onChange(checked) })
    }
  );
}
function FormNumberInput({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "number", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        NumberInput,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? null,
          onValueChange: (value) => field.onChange(value),
          invalid,
          error
        }
      )
    }
  );
}
function FormDateInput({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "date", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        DateInput,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? null,
          onValueChange: (iso) => field.onChange(iso),
          invalid,
          error
        }
      )
    }
  );
}
var EMPTY_COLOR = { kind: "solid", color: "" };
function FormColorInput({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "string", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(BoundColorInput, { ...rest, required, name: field.name, css: field.value, onChange: field.onChange, invalid, error })
    }
  );
}
function BoundColorInput({
  css,
  onChange,
  ...rest
}) {
  const text = typeof css === "string" ? css : "";
  const value = React8.useMemo(() => text === "" ? EMPTY_COLOR : parseCss(text) ?? EMPTY_COLOR, [text]);
  return /* @__PURE__ */ jsx(ColorInput, { ...rest, value, onValueChange: (next) => onChange(toCss(next)) });
}
function FormTagInput({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "array", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        TagInput,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? [],
          onValueChange: (tags) => field.onChange(tags),
          invalid,
          error
        }
      )
    }
  );
}
function FormPaymentInput({
  name,
  control,
  validate,
  messages,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "string", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        PaymentInput,
        {
          ...rest,
          required,
          name: field.name,
          value: field.value ?? "",
          onValueChange: (value) => field.onChange(value),
          invalid,
          error
        }
      )
    }
  );
}
function fileDisplayValue(files) {
  if (!files || files.length === 0) return "";
  return files.length === 1 ? files[0]?.name ?? "" : `${files.length} files selected`;
}
function FormFileInput({
  name,
  control,
  validate,
  messages,
  accept,
  multiple = false,
  buttonLabel,
  placeholder,
  ...rest
}) {
  const t = useLabels("form", FORM_LABELS, void 0);
  const { path, required } = useBound({ name, kind: "file", validate, label: rest.label, messages, disabled: rest.disabled, control });
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(FileTrigger, { accept, multiple, onFilesChange: (files) => field.onChange(files), children: ({ open }) => /* @__PURE__ */ jsx(
        Input,
        {
          ...rest,
          readOnly: true,
          required,
          name: field.name,
          value: fileDisplayValue(field.value),
          placeholder: placeholder ?? t.filePlaceholder,
          onClick: rest.disabled ? void 0 : open,
          invalid,
          error,
          trailingAddon: /* @__PURE__ */ jsx(Button, { variant: "secondary", seamless: true, disabled: rest.disabled, onClick: open, children: buttonLabel ?? t.uploadButton })
        }
      ) })
    }
  );
}
var REJECT_MESSAGE = {
  type: ({ name }) => `${name} isn't an accepted file type.`,
  size: ({ name, maxSize }) => maxSize === void 0 ? `${name} is too large.` : `${name} is larger than ${formatFileSize(maxSize)}.`,
  count: ({ maxFiles }) => maxFiles === void 0 ? "That's more files than this field accepts." : `You can upload at most ${maxFiles} files.`,
  directory: () => "Folders can't be uploaded \u2014 drop files instead."
};
function rejectionMessage(rejections, bounds) {
  const first = rejections[0];
  if (!first) return "";
  const head = REJECT_MESSAGE[first.reason]({ name: first.file.name, ...bounds });
  return rejections.length > 1 ? `${head} (and ${rejections.length - 1} more)` : head;
}
function FormDropzone({
  name,
  control,
  validate,
  messages,
  onReject,
  ...rest
}) {
  const { path, required } = useBound({ name, kind: "file", validate, label: rest.label, messages, disabled: rest.disabled, control });
  const [rejected, setRejected] = React8.useState();
  const bounds = { maxSize: validate?.maxSize, maxFiles: validate?.maxFiles };
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        Dropzone,
        {
          ...rest,
          required,
          accept: validate?.accept,
          maxSize: validate?.maxSize,
          maxFiles: validate?.maxFiles,
          fileCount: field.value?.length ?? 0,
          onFilesChange: (files) => {
            setRejected(void 0);
            field.onChange([...field.value ?? [], ...files]);
          },
          onReject: onReject ?? ((rejections) => setRejected(rejectionMessage(rejections, bounds))),
          invalid,
          error: error ?? rejected
        }
      )
    }
  );
}
function FormUploads({
  name,
  control,
  validate,
  messages,
  uploads,
  onReject,
  hideList = false,
  ...rest
}) {
  const live = React8.useRef(uploads);
  live.current = uploads;
  const guard = React8.useCallback(() => {
    if (live.current.activeCount > 0) return "Wait for the uploads to finish.";
    if (live.current.files.some((file) => file.status === "failed")) return "Retry or remove the failed upload.";
    return;
  }, []);
  const { path, required } = useBound({
    name,
    kind: "array",
    validate,
    label: rest.label,
    messages,
    disabled: rest.disabled,
    guard,
    control
  });
  const [rejected, setRejected] = React8.useState();
  const bounds = { maxFiles: validate?.maxItems };
  const ids = React8.useMemo(
    () => uploads.files.map((file) => uploads.results.get(file.id)).filter((id) => id !== void 0),
    [uploads.files, uploads.results]
  );
  return /* @__PURE__ */ jsx(
    FormField,
    {
      name: path,
      control,
      absolute: true,
      render: ({ field, invalid, error }) => /* @__PURE__ */ jsx(
        UploadsBinding,
        {
          field,
          ids,
          render: () => /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-4", children: [
            /* @__PURE__ */ jsx(
              Dropzone,
              {
                ...rest,
                required,
                maxFiles: validate?.maxItems,
                fileCount: uploads.files.length,
                onFilesChange: (files) => {
                  setRejected(void 0);
                  uploads.add(files);
                },
                onReject: onReject ?? ((rejections) => setRejected(rejectionMessage(rejections, bounds))),
                invalid,
                error: error ?? rejected
              }
            ),
            !hideList && uploads.files.length > 0 && /* @__PURE__ */ jsx(FileList, { ...uploads.listProps })
          ] })
        }
      )
    }
  );
}
function UploadsBinding({
  field,
  ids,
  render
}) {
  const onChange = React8.useRef(field.onChange);
  onChange.current = field.onChange;
  const current = field.value;
  const same = current?.length === ids.length && ids.every((id, i) => current?.[i] === id);
  React8.useEffect(() => {
    if (!same) onChange.current(ids);
  }, [same, ids]);
  return render();
}
function FormSubmit({ children, form, ...rest }) {
  const { isSubmitting } = useFormState(form ? { control: form.control } : void 0);
  return /* @__PURE__ */ jsx(Button, { type: "submit", loading: isSubmitting, ...form && { form: form.__jz.formId }, ...rest, children });
}
var BOUND_FIELDS = {
  Input: FormInput,
  Textarea: FormTextarea,
  Select: FormSelect,
  Combobox: FormCombobox,
  Checkbox: FormCheckbox,
  CheckboxGroup: FormCheckboxGroup,
  RadioGroup: FormRadioGroup,
  Switch: FormSwitch,
  NumberInput: FormNumberInput,
  DateInput: FormDateInput,
  ColorInput: FormColorInput,
  TagInput: FormTagInput,
  PaymentInput: FormPaymentInput,
  FileInput: FormFileInput,
  Dropzone: FormDropzone,
  Uploads: FormUploads
};
var labelled = (ctx, suffix) => ctx.label ? `${ctx.label} ${suffix}` : `This field ${suffix}`;
var DEFAULT_MESSAGES = {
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
  after: (ctx) => ctx.min ? `Must be after ${ctx.min}` : "Must be a later date",
  before: (ctx) => ctx.max ? `Must be before ${ctx.max}` : "Must be an earlier date",
  minItems: (ctx) => `Add at least ${ctx.min}`,
  maxItems: (ctx) => `Add at most ${ctx.max}`,
  unique: "Duplicates are not allowed",
  minFiles: (ctx) => `Attach at least ${ctx.min} file(s)`,
  maxFiles: (ctx) => `Attach at most ${ctx.max} file(s)`,
  maxSize: (ctx) => `Each file must be ${ctx.max} or smaller`,
  accept: "Unsupported file type",
  oneOf: "Pick one of the available options"
};
var MessagesContext = React8.createContext(null);
function FormMessages({ value, children }) {
  const parent = React8.useContext(MessagesContext);
  const merged = React8.useMemo(() => parent ? { ...parent, ...value } : value, [parent, value]);
  return /* @__PURE__ */ jsx(MessagesContext.Provider, { value: merged, children });
}
function useFormMessages() {
  return React8.useContext(MessagesContext);
}
function resolveMessage(rule, ctx, field, app) {
  const entry = field?.[rule] ?? app?.[rule] ?? DEFAULT_MESSAGES[rule];
  return typeof entry === "function" ? entry(ctx) : entry;
}

// src/form/rules.ts
var FieldRegistry = class extends Map {
  constructor() {
    super(...arguments);
    this.listeners = /* @__PURE__ */ new Set();
    /** Bumped on every membership change — the snapshot `useSyncExternalStore` reads. */
    this.version = 0;
    this.subscribe = (listener) => {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    };
    /** The current membership version (identity-stable function, for React). */
    this.getVersion = () => this.version;
  }
  changed() {
    this.version += 1;
    for (const listener of this.listeners) listener();
  }
  set(name, entry) {
    const isNew = !this.has(name);
    super.set(name, entry);
    if (isNew) this.changed();
    return this;
  }
  delete(name) {
    const existed = super.delete(name);
    if (existed) this.changed();
    return existed;
  }
};
var segments = (path) => path.split(/[.[\]]+/).filter(Boolean);
function getPath(target, path) {
  let node = target;
  for (const key of segments(path)) {
    if (node == null || typeof node !== "object") return void 0;
    node = node[key];
  }
  return node;
}
function setPath(target, path, value) {
  const keys = segments(path);
  let node = target;
  for (const [index, key] of keys.entries()) {
    if (index === keys.length - 1) {
      node[key] = value;
      break;
    }
    const next = node[key];
    if (next == null || typeof next !== "object") {
      const nextKey = keys[index + 1];
      node[key] = nextKey !== void 0 && /^\d+$/.test(nextKey) ? [] : {};
    }
    node = node[key];
  }
}
function trimValues(values) {
  if (typeof values === "string") return values.trim();
  if (Array.isArray(values)) return values.map((item) => trimValues(item));
  if (values && typeof values === "object" && Object.getPrototypeOf(values) === Object.prototype) {
    const out = {};
    for (const [key, value] of Object.entries(values)) out[key] = trimValues(value);
    return out;
  }
  return values;
}
var call = (source, values) => typeof source === "function" ? source(values) : source;
var isEmpty = (kind, value) => {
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
      return value !== true;
    }
    case "array":
    case "file": {
      return !Array.isArray(value) || value.length === 0;
    }
  }
};
var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var isUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};
var TIME_ONLY_DAY = "1970-01-01T";
var toTime = (value) => {
  if (typeof value !== "string" || value === "") return null;
  const iso = /^\d{2}:\d{2}(:\d{2})?$/.test(value) ? TIME_ONLY_DAY + value : value;
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? null : time;
};
var todayIso = () => {
  const now = /* @__PURE__ */ new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};
var resolveDateBound = (bound, values) => {
  const raw = call(bound, values);
  return toTime(raw === "today" ? todayIso() : raw);
};
var isAcceptEntry = (entry) => entry.startsWith(".") || entry.includes("/");
var matchesAccept = (file, accept) => {
  const entries = accept.split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean);
  const bogus = entries.filter((entry) => !isAcceptEntry(entry));
  if (bogus.length > 0) {
    devWarn(
      `\`accept\` entr${bogus.length === 1 ? "y" : "ies"} ${bogus.map((e) => `"${e}"`).join(", ")} match nothing \u2014 use an extension (".pdf"), a MIME glob ("image/*"), or a full MIME type ("application/pdf").`
    );
  }
  return entries.some((entry) => {
    if (entry.startsWith(".")) return file.name.toLowerCase().endsWith(entry);
    if (entry.endsWith("/*")) return file.type.toLowerCase().startsWith(entry.slice(0, -1));
    return file.type.toLowerCase() === entry;
  });
};
async function evaluateField(entry, value, values, makeMessage) {
  if (entry.disabled) return void 0;
  const v = entry.validate;
  const emit = (rule, extra) => ({ rule, message: makeMessage(rule, extra) });
  const blocked = entry.guard?.();
  if (blocked) return { rule: "check", message: blocked };
  const empty = isEmpty(entry.kind, value);
  const required = call(v?.required, values) === true;
  if (required && empty) return emit("required");
  if (empty && entry.kind !== "boolean") {
    if (entry.kind === "array" && v?.minItems !== void 0 && v.minItems > 0) return emit("minItems", { min: v.minItems });
    if (entry.kind === "file" && v?.minFiles !== void 0 && v.minFiles > 0) return emit("minFiles", { min: v.minFiles });
    if (v?.equals && (v.equals(values) ?? "") !== "") return emit("equals");
    return void 0;
  }
  if (entry.optionValues && v?.oneOf !== false) {
    const allowed = new Set(entry.optionValues);
    const picked = Array.isArray(value) ? value : [value];
    if (picked.some((item) => typeof item === "string" && item !== "" && !allowed.has(item))) return emit("oneOf");
  }
  switch (entry.kind) {
    case "string": {
      const text = String(value).trim();
      if (v?.email && !EMAIL.test(text)) return emit("email");
      if (v?.url && !isUrl(text)) return emit("url");
      if (v?.pattern) {
        v.pattern.lastIndex = 0;
        if (!v.pattern.test(text)) return emit("pattern");
      }
      if (v?.minLength !== void 0 && text.length < v.minLength) return emit("minLength", { min: v.minLength });
      if (v?.maxLength !== void 0 && text.length > v.maxLength) return emit("maxLength", { max: v.maxLength });
      if (v?.equals) {
        const other = v.equals(values);
        if ((other ?? "") !== text) return emit("equals");
      }
      break;
    }
    case "number": {
      const num = value;
      if (v?.integer && !Number.isSafeInteger(num)) return emit("integer");
      if (v?.positive && num <= 0) return emit("positive");
      if (v?.negative && num >= 0) return emit("negative");
      if (v?.nonNegative && num < 0) return emit("nonNegative");
      if (v?.multipleOf !== void 0) {
        const ratio = num / v.multipleOf;
        if (!Number.isFinite(ratio) || Math.abs(ratio - Math.round(ratio)) > 1e-9) return emit("multipleOf", { min: v.multipleOf });
      }
      const min = call(v?.min, values);
      if (min != null && num < min) return emit("min", { min });
      const max = call(v?.max, values);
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
      if (after !== null && time <= after) return emit("after", { min: String(call(v?.after, values) ?? "") });
      if (before !== null && time >= before) return emit("before", { max: String(call(v?.before, values) ?? "") });
      break;
    }
    case "array": {
      const items = value;
      if (v?.minItems !== void 0 && items.length < v.minItems) return emit("minItems", { min: v.minItems });
      if (v?.maxItems !== void 0 && items.length > v.maxItems) return emit("maxItems", { max: v.maxItems });
      if (v?.unique && new Set(items.map((item) => String(item).toLowerCase())).size !== items.length) return emit("unique");
      break;
    }
    case "file": {
      const files = value;
      const { minFiles, maxFiles, maxSize, accept } = v ?? {};
      if (minFiles !== void 0 && files.length < minFiles) return emit("minFiles", { min: minFiles });
      if (maxFiles !== void 0 && files.length > maxFiles) return emit("maxFiles", { max: maxFiles });
      if (maxSize !== void 0 && files.some((file) => file.size > maxSize)) return emit("maxSize", { max: maxSize });
      if (accept && files.some((file) => !matchesAccept(file, accept))) return emit("accept");
      break;
    }
  }
  if (v?.check) {
    const outcome = await v.check(value, values);
    if (typeof outcome === "string" && outcome !== "") return { rule: "check", message: outcome };
  }
  return void 0;
}
var RowContext = React8.createContext(null);
function FormArrayRemove({ children, ...rest }) {
  const t = useLabels("form", FORM_LABELS, void 0);
  const row = React8.useContext(RowContext);
  if (!row) return null;
  return /* @__PURE__ */ jsx(
    Button,
    {
      type: "button",
      variant: "tertiary",
      iconOnly: !children,
      "aria-label": children ? void 0 : t.removeRow,
      ...rest,
      disabled: !row.canRemove || rest.disabled,
      onClick: row.remove,
      children
    }
  );
}
FormArrayRemove.displayName = "Form.Array.Remove";
function FormArray({ form, name, label, hint, min, max, unique, empty, addLabel, messages, className, children }) {
  const t = useLabels("form", FORM_LABELS, void 0);
  const prefix = useArrayPrefix();
  const path = `${prefix}${name}`;
  const context = useFormContext();
  const resolvedControl = form?.control ?? context.control;
  const appMessages = useFormMessages();
  const { fields, append, remove } = useFieldArray({ control: resolvedControl, name: path });
  const addRef = React8.useRef(null);
  const { errors, isSubmitted } = useFormState({ control: resolvedControl, name: path });
  const revalidate = React8.useCallback(() => {
    if (isSubmitted) void context.trigger();
  }, [isSubmitted, context]);
  const removeRow = React8.useCallback(
    (index) => {
      remove(index);
      revalidate();
      requestAnimationFrame(() => addRef.current?.focus());
    },
    [remove, revalidate]
  );
  const addRow = React8.useCallback(() => {
    append(empty);
    revalidate();
  }, [append, empty, revalidate]);
  const uniqueMessage = resolveMessage(
    "unique",
    { name: path, label: typeof label === "string" ? label : void 0, value: void 0, values: {} },
    messages,
    appMessages
  );
  useRegisterField({
    name: path,
    kind: "array",
    label: typeof label === "string" ? label : void 0,
    messages,
    errorPath: `${path}.root`,
    validate: {
      ...min !== void 0 && { minItems: min },
      ...max !== void 0 && { maxItems: max },
      ...unique && {
        check: (rows) => {
          const keys = rows.map(
            (row) => String(row?.[unique] ?? "").trim().toLowerCase()
          ).filter(Boolean);
          return new Set(keys).size !== keys.length ? uniqueMessage : false;
        }
      }
    }
  });
  const rootError = getPath(errors, `${path}.root`)?.message;
  const baseId = React8.useId();
  const labelId = `${baseId}-label`;
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;
  const describedBy = rootError ? errorId : hint ? hintId : void 0;
  const rowFields = ROW_NAMESPACE;
  const count = fields.length;
  const canRemove = count > (min ?? 0);
  const canAdd = max === void 0 || count < max;
  return (
    // A labelled `role="group"`, the same shape `FieldGroupFrame` uses for the
    // other many-control fields (AGENTS §6): a plain element named via
    // `aria-labelledby` — never a <label>, which would activate one control —
    // plus the hint/array-level error wired through `aria-describedby` so a
    // screen reader announces "Invite teammates, Add at least 1" instead of
    // stranding that message next to nothing.
    /* @__PURE__ */ jsxs(
      "div",
      {
        ...label ? { role: "group", "aria-labelledby": labelId } : {},
        ...describedBy ? { "aria-describedby": describedBy } : {},
        className: cn("flex flex-col gap-3", className),
        children: [
          label ? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-0.5", children: [
            /* @__PURE__ */ jsx("span", { id: labelId, className: FIELD_LABEL_CLASS, children: label }),
            hint && !rootError ? /* @__PURE__ */ jsx("span", { id: hintId, className: "text-sm text-tertiary", children: hint }) : null
          ] }) : null,
          /* @__PURE__ */ jsx("div", { className: "flex flex-col gap-3", children: fields.map((field, index) => /* @__PURE__ */ jsx(ArrayRow, { prefix: `${name}.${index}.`, index, remove: () => removeRow(index), canRemove, children: children({
            ...rowFields,
            index,
            first: index === 0,
            last: index === count - 1,
            count,
            remove: () => removeRow(index),
            Remove: FormArrayRemove
          }) }, field.id)) }),
          rootError ? /* @__PURE__ */ jsx("span", { id: errorId, className: "text-sm text-error-primary", children: rootError }) : null,
          addLabel === null ? null : /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx(Button, { ref: addRef, type: "button", variant: "secondary", size: "sm", disabled: !canAdd, onClick: addRow, children: addLabel ?? t.addRow }) })
        ]
      }
    )
  );
}
FormArray.displayName = "Form.Array";
function ArrayRow({
  prefix,
  index,
  remove,
  canRemove,
  children
}) {
  const row = React8.useMemo(() => ({ index, remove, canRemove }), [index, remove, canRemove]);
  return /* @__PURE__ */ jsx(RowContext.Provider, { value: row, children: /* @__PURE__ */ jsx(ArrayPrefixProvider, { prefix, children }) });
}
var ROW_NAMESPACE = { ...BOUND_FIELDS, Array: FormArray };
var BANNER = "flex items-start gap-2 rounded-[10px] border border-utility-red-200 bg-utility-red-50 px-3.5 py-3 text-sm text-utility-red-700";
function RootError({ messages }) {
  return /* @__PURE__ */ jsxs("div", { role: "alert", className: BANNER, children: [
    /* @__PURE__ */ jsx(CircleAlertIcon, { className: "mt-0.5 size-4 shrink-0" }),
    messages.length === 1 ? /* @__PURE__ */ jsx("span", { children: messages[0] }) : /* @__PURE__ */ jsx("ul", { className: "flex list-disc flex-col gap-1 pl-4", children: messages.map((message) => /* @__PURE__ */ jsx("li", { children: message }, message)) })
  ] });
}
var ERROR_META_KEYS = /* @__PURE__ */ new Set(["ref", "type", "types"]);
function errorLeaves(node, prefix = "", out = []) {
  if (!node || typeof node !== "object") return out;
  const record = node;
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
function FormRoot({ form, errorSummary = true, className, children }) {
  const { rhf, registry, formId, formRef, onSubmit, mounted } = form.__jz;
  React8.useEffect(() => {
    mounted.count += 1;
    if (mounted.count > 1) devWarn("Two <Form> elements share one useForm() instance \u2014 the form id is duplicated in the DOM.");
    return () => {
      mounted.count -= 1;
    };
  }, [mounted]);
  const { errors } = useFormState({ control: form.control });
  React8.useSyncExternalStore(registry.subscribe, registry.getVersion, registry.getVersion);
  const registered = new Set(registry.keys());
  const messages = [];
  for (const [path, message] of errorLeaves(errors)) {
    const isFormLevel = path === "root";
    const isOwned = registered.has(path) || path.endsWith(".root") && registered.has(path.slice(0, -".root".length));
    if (isFormLevel || !isOwned) messages.push(message);
  }
  const bannerMessages = [...new Set(messages)];
  return /* @__PURE__ */ jsx(FormProvider, { ...rhf, children: /* @__PURE__ */ jsx(RegistryProvider, { value: registry, children: /* @__PURE__ */ jsxs("form", { id: formId, ref: formRef, noValidate: true, onSubmit, className: cn("flex flex-col gap-6", className), children: [
    errorSummary && bannerMessages.length > 0 ? /* @__PURE__ */ jsx(RootError, { messages: bannerMessages }) : null,
    children
  ] }) }) });
}
function createBoundForm(getForm) {
  const root = (props) => /* @__PURE__ */ jsx(FormRoot, { ...props, form: getForm() });
  root.displayName = "Form";
  const submit = (props) => /* @__PURE__ */ jsx(FormSubmit, { ...props, form: getForm() });
  submit.displayName = "Form.Submit";
  const array = (props) => /* @__PURE__ */ jsx(FormArray, { ...props, form: getForm() });
  array.displayName = "Form.Array";
  return Object.assign(root, {
    ...BOUND_FIELDS,
    Field: FormField,
    Array: Object.assign(array, { Remove: FormArrayRemove }),
    Submit: submit
  });
}

// src/form/useForm.ts
function focusFirstInvalid(root) {
  if (!root) return;
  requestAnimationFrame(
    () => requestAnimationFrame(() => {
      for (const node of root.querySelectorAll('[aria-invalid="true"]')) {
        const focusable = node.matches("input,textarea,select,button,[tabindex]") ? node : node.querySelector('input,textarea,select,button,[tabindex]:not([tabindex="-1"])');
        if (focusable && !focusable.disabled && focusable.tabIndex !== -1) {
          focusable.focus();
          return;
        }
      }
    })
  );
}
function pickDirty(dirty, values) {
  if (dirty === true) return values;
  if (Array.isArray(dirty)) return values;
  if (dirty && typeof dirty === "object") {
    const out = {};
    for (const [key, flag] of Object.entries(dirty)) {
      const picked = pickDirty(flag, values?.[key]);
      if (picked !== void 0) out[key] = picked;
    }
    return Object.keys(out).length > 0 ? out : void 0;
  }
  return void 0;
}
function readDirtyFields(rhf) {
  const live = rhf.control._formState;
  if (live && typeof live === "object" && "dirtyFields" in live) return live.dirtyFields;
  devWarn(
    "react-hook-form changed its internals \u2014 `control._formState` is gone, so `form.dirtyValues()` fell back to the render-time `formState` proxy and may under-report changed fields. Install a version matching the `react-hook-form` peer range (>=7.71 <8)."
  );
  return rhf.formState.dirtyFields;
}
function cacheKey(value) {
  try {
    return JSON.stringify(value, (_key, item) => item instanceof File ? `${item.name}:${item.size}` : item) ?? "undefined";
  } catch {
    return String(value);
  }
}
function useForm(options) {
  const { defaultValues, values, onSubmit: _onSubmit, onInvalid: _onInvalid, ...rhfOptions } = options;
  const optionsRef = React8.useRef(options);
  optionsRef.current = options;
  const appMessages = useFormMessages();
  const messagesRef = React8.useRef(appMessages);
  messagesRef.current = appMessages;
  const registry = React8.useRef(new FieldRegistry()).current;
  const formRef = React8.useRef(null);
  const formId = React8.useId();
  const checkCache = React8.useRef(/* @__PURE__ */ new Map()).current;
  const resolver = React8.useCallback(
    async (rawValues) => {
      const values2 = trimValues(rawValues);
      const errors = {};
      const errorBag = errors;
      for (const [name, entryRef] of registry) {
        const entry = entryRef.current;
        const value = getPath(values2, name);
        const makeMessage = (rule, extra) => resolveMessage(rule, { name, label: entry.label, value, values: values2, ...extra }, entry.messages, messagesRef.current);
        let target = entry;
        const check = entry.validate?.check;
        if (check) {
          const key = `${cacheKey(value)}|${cacheKey(values2)}`;
          const memo = async (checkValue, checkValues) => {
            const cached = checkCache.get(name);
            if (cached && cached.key === key) return cached.failure?.message ?? false;
            const outcome = await check(checkValue, checkValues);
            const failure2 = typeof outcome === "string" && outcome !== "" ? { rule: "check", message: outcome } : void 0;
            checkCache.set(name, { key, failure: failure2 });
            return outcome;
          };
          target = { ...entry, validate: { ...entry.validate, check: memo } };
        }
        const failure = await evaluateField(target, value, values2, makeMessage);
        if (!registry.has(name)) continue;
        const errorAt = entry.errorPath ?? name;
        if (failure && getPath(errors, errorAt) === void 0) {
          setPath(errorBag, errorAt, { type: failure.rule, message: failure.message });
        }
      }
      return Object.keys(errors).length > 0 ? { values: {}, errors } : { values: values2, errors: {} };
    },
    [registry, checkCache]
  );
  const rhf = useForm$1({
    ...rhfOptions,
    defaultValues,
    ...values !== void 0 && { values },
    resolver,
    // Our own pass (below) handles focus — RHF's needs a registered `field.ref`.
    shouldFocusError: false
  });
  const formRefObject = React8.useRef(null);
  const form = React8.useMemo(() => {
    const api = Object.create(rhf);
    api.setError = (name, error) => {
      rhf.setError(name, typeof error === "string" ? { type: "server", message: error } : error);
    };
    api.setFormError = (message) => rhf.setError("root", { type: "server", message });
    api.dirtyValues = () => pickDirty(readDirtyFields(rhf), rhf.getValues()) ?? {};
    api.validate = (names) => rhf.trigger(names);
    api.submit = () => void handleSubmit();
    const handleSubmit = rhf.handleSubmit(
      async (submitted) => {
        checkCache.clear();
        await optionsRef.current.onSubmit?.(submitted, formRefObject.current);
      },
      (errors) => {
        focusFirstInvalid(formRef.current);
        optionsRef.current.onInvalid?.(errors, formRefObject.current);
      }
    );
    api.__jz = { rhf, registry, formId, formRef, onSubmit: handleSubmit, mounted: { count: 0 } };
    return api;
  }, [rhf, registry, formId, checkCache]);
  formRefObject.current = form;
  const boundForm = React8.useMemo(() => createBoundForm(() => formRefObject.current), []);
  return [form, boundForm];
}

export { DEFAULT_MESSAGES, FormMessages, useForm, useFormMessages };
//# sourceMappingURL=form.js.map
//# sourceMappingURL=form.js.map