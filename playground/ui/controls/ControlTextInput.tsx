import * as React from "react";

import { Input } from "../../../src";

import { Field } from "./Field";

export interface ControlTextInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** What the prop does. One clause — the reasoning goes in the section description. */
  hint?: React.ReactNode;
}

/**
 * String prop control, built on the library `Input`.
 *
 * The label and hint come from the panel's `Field`, not from `Input`'s own frame — the panel renders
 * a hint as a label tooltip, and `Field.Description` would put a second one under the box instead.
 */
export function ControlTextInput({ label, value, onChange, placeholder, hint }: ControlTextInputProps) {
  const id = React.useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <Input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}
