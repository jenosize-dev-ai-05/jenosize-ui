import * as React from "react";

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}

/** Label + control + optional hint, used by every control in a playground panel. */
export function Field({ label, htmlFor, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-sans text-sm font-medium text-primary">
        {label}
      </label>
      {children}
      {hint ? <span className="font-sans text-xs text-tertiary">{hint}</span> : null}
    </div>
  );
}
