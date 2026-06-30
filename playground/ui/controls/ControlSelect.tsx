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
      <Select.Root value={value} onValueChange={(v) => onChange(v as T)}>
        <Select.Trigger fullWidth />
        <Select.Content>
          {options.map((o) => {
            const opt = normalize(o);
            return (
              <Select.Item key={opt.value} value={opt.value}>
                {opt.label}
              </Select.Item>
            );
          })}
        </Select.Content>
      </Select.Root>
    </Field>
  );
}
