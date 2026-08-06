import { Switch } from "../../../src";

export interface ControlToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Why the toggle is off-limits, or what it does — the `Switch`'s own hint line. */
  hint?: React.ReactNode;
  /** For a prop that only applies to some other control's value. */
  disabled?: boolean;
}

/** Boolean prop control, built on the library `Switch`. */
export function ControlToggle({ label, checked, onChange, hint, disabled }: ControlToggleProps) {
  return <Switch label={label} hint={hint} disabled={disabled} checked={checked} onCheckedChange={(c) => onChange(c)} />;
}
