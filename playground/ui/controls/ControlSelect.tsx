import * as React from "react";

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
  /**
   * What the prop does, or why it is off-limits right now. Same slot `ControlToggle.hint` fills.
   * One clause — the reasoning goes in the section description, which has the full page width for it.
   */
  hint?: React.ReactNode;
  /**
   * For a prop that only applies to some other control's value — `Separator`'s `length` while
   * `orientation="horizontal"`, which is ignored entirely.
   *
   * A control that moves and changes nothing is worse than an absent one: the reader concludes the
   * COMPONENT is broken, not that the prop does not apply. Pair it with `hint` so the panel says why.
   * `ControlToggle` has carried this pair from the start; this is the enum half of it.
   */
  disabled?: boolean;
}

/** Enum prop control, built on the library `Select`. */
export function ControlSelect<T extends string>({ label, value, options, onChange, hint, disabled }: ControlSelectProps<T>) {
  // The trigger is a button, so it is named by reference — `htmlFor` cannot reach it.
  const labelId = `${React.useId()}-label`;
  return (
    <Field label={label} labelId={labelId} hint={hint}>
      <Select aria-labelledby={labelId} value={value} onValueChange={(v) => onChange(v as T)} options={options.map(normalize)} disabled={disabled} />
    </Field>
  );
}
