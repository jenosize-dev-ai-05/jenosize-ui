import * as React from "react";

import { Switch } from "../../../src";

import { Field } from "./Field";

export interface ControlToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Why the toggle is off-limits, or what it does. One clause — the reasoning goes in the section description. */
  hint?: React.ReactNode;
  /** For a prop that only applies to some other control's value. */
  disabled?: boolean;
}

/**
 * Boolean prop control, built on the library `Switch`.
 *
 * The label and hint come from the panel's `Field`, NOT from `Switch`'s own `label`/`hint`: an
 * `OptionRow` puts the label beside the track and the hint inside the row, which is a different
 * height and a different baseline from every other cell in the panel (the panel's hint is a label
 * tooltip, so no cell grows one). `Switch` documents this exact standalone path — omit `label`, name
 * it by reference instead.
 */
export function ControlToggle({ label, checked, onChange, hint, disabled }: ControlToggleProps) {
  const labelId = `${React.useId()}-label`;
  return (
    <Field label={label} labelId={labelId} hint={hint}>
      {/* `self-start` so the row's clickable `<label>` hugs the track instead of stretching the cell's width. */}
      <Switch className="self-start" aria-labelledby={labelId} disabled={disabled} checked={checked} onCheckedChange={(c) => onChange(c)} />
    </Field>
  );
}
