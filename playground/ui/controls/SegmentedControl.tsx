import * as React from "react";

import { cn } from "../../../src";

import { Field } from "./Field";

/**
 * `disabled` is per MEMBER, not per control: a value the CURRENT config forbids — QrCode's `ecc="L"`
 * while a `logo` is selected, a pair that renders a code no scanner reads. Showing it greyed says the
 * member exists and why it is out of reach right now; removing it would read as "there are only two
 * levels". Pair it with the Field `hint`, same as `ControlSelect.disabled`.
 */
type Option<T extends string> = T | { value: T; label: string; disabled?: boolean };

function normalize<T extends string>(o: Option<T>): { value: T; label: string; disabled?: boolean } {
  return typeof o === "string" ? { value: o, label: o } : o;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
  /** Renders the panel's `Field` cell around the group — label above, hint as the label's tooltip. */
  label?: string;
  /** Only meaningful with a `label`. One clause — the reasoning goes in the section description. */
  hint?: React.ReactNode;
  "aria-label"?: string;
}

/**
 * Compact enum picker — a button group with an active highlight.
 *
 * With a `label` it wears the same `Field` cell as every other control, so a panel row stays one
 * shape; without one it is the bare group, for the pages that already hand-wrap it in a `<Field>`.
 */
export function SegmentedControl<T extends string>({ value, options, onChange, label, hint, "aria-label": ariaLabel }: SegmentedControlProps<T>) {
  const labelId = `${React.useId()}-label`;
  const group = (
    <div
      role="group"
      aria-label={label == null ? ariaLabel : undefined}
      aria-labelledby={label == null ? undefined : labelId}
      className="inline-flex flex-wrap gap-1 self-start rounded-lg bg-tertiary p-1"
    >
      {options.map((o) => {
        const opt = normalize(o);
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "cursor-pointer rounded-lg px-2.5 py-1 font-sans text-sm font-medium transition-colors outline-none",
              "focus-visible:ring-2 focus-visible:ring-focus-ring",
              active ? "bg-brand-solid text-fg-white shadow-sm" : "text-tertiary hover:text-primary",
              opt.disabled && "cursor-not-allowed text-fg-disabled hover:text-fg-disabled"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );

  if (label == null) return group;
  return (
    <Field label={label} labelId={labelId} hint={hint}>
      {group}
    </Field>
  );
}
