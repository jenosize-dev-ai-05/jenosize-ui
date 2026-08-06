import { cn } from "../../../src";

type Option<T extends string> = T | { value: T; label: string };

function normalize<T extends string>(o: Option<T>): { value: T; label: string } {
  return typeof o === "string" ? { value: o, label: o } : o;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
  "aria-label"?: string;
}

/** Compact enum picker — a button group with an active highlight. */
export function SegmentedControl<T extends string>({ value, options, onChange, "aria-label": ariaLabel }: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={ariaLabel} className="inline-flex flex-wrap gap-1 rounded-lg bg-tertiary p-1">
      {options.map((o) => {
        const opt = normalize(o);
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "cursor-pointer rounded-lg px-2.5 py-1 font-sans text-sm font-medium transition-colors outline-none",
              "focus-visible:ring-2 focus-visible:ring-focus-ring",
              active ? "bg-brand-solid text-fg-white shadow-sm" : "text-tertiary hover:text-primary"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
