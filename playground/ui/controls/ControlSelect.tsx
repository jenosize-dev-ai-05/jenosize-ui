import { Select } from "../../../src";

import { Field } from "./Field";

type Option<T extends string> = T | { value: T; label: string };

function normalize<T extends string>(o: Option<T>): { value: T; label: string } {
  return typeof o === "string" ? { value: o, label: o } : o;
}

export interface ControlSelectProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
}

/** Enum prop control, built on the library `Select`. */
export function ControlSelect<T extends string>({ label, value, options, onChange }: ControlSelectProps<T>) {
  return (
    <Field label={label}>
      <Select fullWidth value={value} onValueChange={(v) => onChange(v as T)} options={options.map(normalize)} />
    </Field>
  );
}
