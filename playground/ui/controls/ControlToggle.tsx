import { Switch } from "../../../src";

export interface ControlToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Boolean prop control, built on the library `Switch`. */
export function ControlToggle({ label, checked, onChange }: ControlToggleProps) {
  return <Switch label={label} checked={checked} onCheckedChange={(c) => onChange(c)} />;
}
