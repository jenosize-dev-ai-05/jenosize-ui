import { Input } from "../../../src";

export interface ControlTextInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

/** String prop control, built on the library `Input`. */
export function ControlTextInput({ label, value, onChange, placeholder }: ControlTextInputProps) {
  return <Input label={label} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} fullWidth />;
}
