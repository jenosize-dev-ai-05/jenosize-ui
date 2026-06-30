import { Field } from "@base-ui/react/field";
import { Select as BaseSelect } from "@base-ui/react/select";
import * as React from "react";

import { cn } from "../../lib/cn";

export type SelectSize = "sm" | "md" | "lg";

/* -------------------------------------------------------------------------- */
/*  Shared context (size + validity), populated by `Select.Root`.             */
/*  The spec: Root owns size + invalid and shares them with descendants.      */
/* -------------------------------------------------------------------------- */

interface SelectContextValue {
  size: SelectSize;
  invalid: boolean;
}

const SelectContext = React.createContext<SelectContextValue>({
  size: "md",
  invalid: false,
});

const useSelectContext = () => React.useContext(SelectContext);

/* -------------------------------------------------------------------------- */
/*  Icons (fixed by design — no custom check/chevron).                        */
/* -------------------------------------------------------------------------- */

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ChevronUpIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select.Root                                                               */
/* -------------------------------------------------------------------------- */

export interface SelectRootProps {
  /** Controlled selected value. */
  value?: string | null;
  /** Uncontrolled initial value. @default null */
  defaultValue?: string | null;
  /** Fires when the selection changes. */
  onValueChange?: (value: string | null, event: Event) => void;
  /** Density of trigger + items; shared with descendants via context. @default "md" */
  size?: SelectSize;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field.Error`, `aria-describedby`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Disables the trigger and blocks opening. @default false */
  disabled?: boolean;
  /** Marks the hidden native input required for form submission. @default false */
  required?: boolean;
  /** Name of the hidden native input (form integration). */
  name?: string;
  /** `Select.Trigger` + `Select.Content`. */
  children?: React.ReactNode;
}

function SelectRoot(props: SelectRootProps) {
  const { value, defaultValue = null, onValueChange, size = "md", invalid = false, error, disabled = false, required = false, name, children } = props;

  const showError = error != null && error !== "";
  const isInvalid = invalid || showError;

  const ctx = React.useMemo<SelectContextValue>(() => ({ size, invalid: isInvalid }), [size, isInvalid]);

  return (
    <SelectContext.Provider value={ctx}>
      <Field.Root disabled={disabled} invalid={isInvalid} className="flex flex-col items-start gap-1.5 font-sans">
        <BaseSelect.Root<string>
          name={name}
          required={required}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          onValueChange={onValueChange ? (next, details) => onValueChange(next, details.event) : undefined}
        >
          {children}
        </BaseSelect.Root>

        {showError ? (
          <Field.Error match className="font-sans text-sm text-fg-error">
            {error}
          </Field.Error>
        ) : null}
      </Field.Root>
    </SelectContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select.Trigger (Base UI Trigger + Value + Icon, fixed-styled)             */
/* -------------------------------------------------------------------------- */

// Untitled UI: uniform 8px corner (rounded-md) at every size, matching Input/Textarea/buttons.
const TRIGGER_SIZE: Record<SelectSize, string> = {
  sm: "h-9 px-3 gap-1.5 text-sm rounded-md [&_svg]:size-4",
  md: "h-10 px-3.5 gap-2 text-sm rounded-md [&_svg]:size-5",
  lg: "h-11 px-4 gap-2 text-md rounded-md [&_svg]:size-5",
};

export interface SelectTriggerProps extends Omit<BaseSelect.Trigger.Props, "render" | "className" | "children"> {
  /** Text shown (in `--color-fg-subtle`) when no value is selected. @default "Select…" */
  placeholder?: string;
  /** Stretches the control to `w-full` of its container. @default false */
  fullWidth?: boolean;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectTrigger(props: SelectTriggerProps) {
  const { placeholder = "Select…", fullWidth = false, className, ...rest } = props;
  const { size, invalid } = useSelectContext();

  return (
    <BaseSelect.Trigger
      aria-invalid={invalid || undefined}
      className={cn(
        "group inline-flex items-center justify-between bg-bg font-sans text-fg select-none",
        // Untitled UI: the resting edge IS an inset ring; focus widens it to 2px and recolors it to
        // brand — one clean line, no gray border underneath. Animated via transition-shadow.
        "shadow-xs ring-1 transition-shadow duration-100 ease-linear outline-none ring-inset",
        "focus-visible:ring-2",
        "data-[placeholder]:text-fg-subtle",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:shadow-none",
        TRIGGER_SIZE[size],
        invalid ? "ring-border-error focus-visible:ring-ring-error" : "ring-border-strong focus-visible:ring-ring",
        fullWidth ? "w-full" : "w-auto",
        className
      )}
      {...rest}
    >
      <BaseSelect.Value className="min-w-0 flex-1 truncate text-left" placeholder={placeholder} />
      <BaseSelect.Icon className="ml-2 inline-flex shrink-0 text-fg-muted transition-transform duration-200 group-data-[disabled]:text-fg-disabled data-[popup-open]:rotate-180">
        <ChevronDownIcon />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select.Content (Base UI Portal + Positioner + Popup + scroll arrows)      */
/* -------------------------------------------------------------------------- */

const SCROLL_ARROW = "z-10 flex h-6 w-full cursor-default items-center justify-center bg-bg text-fg-muted [&_svg]:size-4";

export interface SelectContentProps {
  /** `Select.Item`, optionally wrapped in `Select.Group`. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectContent(props: SelectContentProps) {
  const { children, className } = props;

  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner side="bottom" align="start" sideOffset={6} alignItemWithTrigger={false} className="z-50 outline-none">
        <BaseSelect.Popup
          className={cn(
            "max-h-[var(--available-height)] w-[var(--anchor-width)] overflow-y-auto",
            "rounded-xl border border-border bg-bg p-1 shadow-lg",
            "font-sans text-sm text-fg",
            "origin-[var(--transform-origin)] transition-[opacity,transform] duration-150",
            "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
            "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            className
          )}
        >
          <BaseSelect.ScrollUpArrow className={cn("sticky top-0", SCROLL_ARROW)}>
            <ChevronUpIcon />
          </BaseSelect.ScrollUpArrow>

          {children}

          <BaseSelect.ScrollDownArrow className={cn("sticky bottom-0", SCROLL_ARROW)}>
            <ChevronDownIcon />
          </BaseSelect.ScrollDownArrow>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select.Item (Base UI Item + ItemText + ItemIndicator + leadingIcon)       */
/* -------------------------------------------------------------------------- */

const ITEM_SIZE: Record<SelectSize, string> = {
  sm: "min-h-9 px-2 py-1.5 gap-1.5 text-sm [&_svg]:size-4",
  md: "min-h-9 px-2.5 py-2 gap-2 text-sm [&_svg]:size-5",
  lg: "min-h-10 px-3 py-2 gap-2 text-md [&_svg]:size-5",
};

export interface SelectItemProps extends Omit<BaseSelect.Item.Props, "render" | "className" | "children" | "value"> {
  /** The value submitted when this item is chosen. Required, unique. */
  value: string;
  /** Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`). */
  leadingIcon?: React.ReactNode;
  /** The visible item label. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectItem(props: SelectItemProps) {
  const { value, leadingIcon, children, className, ...rest } = props;
  const { size } = useSelectContext();

  return (
    <BaseSelect.Item
      value={value}
      className={cn(
        "group relative flex w-full cursor-default items-center rounded-sm text-fg transition-colors outline-none select-none",
        "data-[highlighted]:bg-bg-subtle",
        "data-[selected]:bg-bg-brand-soft",
        "data-[disabled]:pointer-events-none data-[disabled]:text-fg-disabled",
        ITEM_SIZE[size],
        className
      )}
      {...rest}
    >
      {leadingIcon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 text-fg-muted group-data-[disabled]:text-fg-disabled">
          {leadingIcon}
        </span>
      ) : null}

      <BaseSelect.ItemText className="min-w-0 flex-1 truncate">{children}</BaseSelect.ItemText>

      <BaseSelect.ItemIndicator className="inline-flex shrink-0 text-fg-brand">
        <CheckIcon />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
}

/* -------------------------------------------------------------------------- */
/*  Select.Group / Select.GroupLabel                                          */
/* -------------------------------------------------------------------------- */

export interface SelectGroupProps extends Omit<BaseSelect.Group.Props, "render" | "className"> {
  /** A `Select.GroupLabel` plus the `Select.Item`s in this group. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectGroup(props: SelectGroupProps) {
  const { className, ...rest } = props;
  return <BaseSelect.Group className={cn("py-1", className)} {...rest} />;
}

export interface SelectGroupLabelProps extends Omit<BaseSelect.GroupLabel.Props, "render" | "className"> {
  /** The group's label text. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function SelectGroupLabel(props: SelectGroupLabelProps) {
  const { className, ...rest } = props;
  return <BaseSelect.GroupLabel className={cn("px-2 py-1.5 font-sans text-sm font-medium text-fg-muted", className)} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  Compound export                                                           */
/* -------------------------------------------------------------------------- */

export const Select = {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Content: SelectContent,
  Item: SelectItem,
  Group: SelectGroup,
  GroupLabel: SelectGroupLabel,
};
