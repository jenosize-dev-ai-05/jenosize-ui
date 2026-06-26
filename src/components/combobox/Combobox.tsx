import * as React from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import type { ComboboxRootProps as BaseComboboxRootProps } from "@base-ui/react/combobox";
import { Field } from "@base-ui/react/field";
import { cn } from "../../lib/cn";

export type ComboboxSize = "sm" | "md" | "lg";

/* -------------------------------------------------------------------------- */
/* Context — Root shares size/multiple/clearable with descendants.            */
/* -------------------------------------------------------------------------- */

interface ComboboxContextValue {
  size: ComboboxSize;
  multiple: boolean;
  clearable: boolean;
}

const ComboboxContext = React.createContext<ComboboxContextValue>({
  size: "md",
  multiple: false,
  clearable: false,
});

const useComboboxContext = () => React.useContext(ComboboxContext);

/* -------------------------------------------------------------------------- */
/* Icons (fixed by design — no custom icon props)                             */
/* -------------------------------------------------------------------------- */

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-90" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Root                                                              */
/* -------------------------------------------------------------------------- */

export interface ComboboxRootProps<Value = string, Multiple extends boolean | undefined = false>
  extends Omit<BaseComboboxRootProps<Value, Multiple>, "onInputValueChange"> {
  /** Density of the field + items. Shared via context. @default "md" */
  size?: ComboboxSize;
  /** Error state: red border + error focus ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (Base UI `Field`, `aria-describedby`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Enables the `Clear` button when there is a value. Shared via context. @default false */
  clearable?: boolean;
  /** Stretch the control to `w-full` of its container. @default false */
  fullWidth?: boolean;
  /** Fires as the user types. Maps to Base UI `onInputValueChange`; use it to drive an async fetch. */
  onInputChange?: BaseComboboxRootProps<Value, Multiple>["onInputValueChange"];
}

export function ComboboxRoot<Value = string, Multiple extends boolean | undefined = false>(
  props: ComboboxRootProps<Value, Multiple>,
) {
  const {
    size = "md",
    invalid = false,
    error,
    clearable = false,
    fullWidth = false,
    onInputChange,
    disabled = false,
    multiple,
    ...rest
  } = props;

  const showError = error != null && error !== "";
  const isInvalid = invalid || showError;

  const ctx = React.useMemo<ComboboxContextValue>(
    () => ({ size, multiple: multiple === true, clearable }),
    [size, multiple, clearable],
  );

  return (
    <Field.Root
      disabled={disabled}
      invalid={isInvalid}
      className={cn("flex flex-col gap-1.5", fullWidth ? "w-full" : "w-auto")}
    >
      <ComboboxContext.Provider value={ctx}>
        <BaseCombobox.Root
          disabled={disabled}
          multiple={multiple}
          onInputValueChange={onInputChange}
          {...rest}
        />
      </ComboboxContext.Provider>

      {showError ? (
        <Field.Error match className="font-sans text-sm text-fg-error">
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Input — field shell (Base UI InputGroup + Input + chips)          */
/* -------------------------------------------------------------------------- */

const SHELL_BASE =
  "group flex w-full items-center font-sans bg-bg text-fg border shadow-xs transition-colors " +
  "outline-none focus-within:ring-2 focus-within:ring-offset-0 " +
  "border-border hover:border-border-strong focus-within:ring-ring " +
  "data-[invalid]:border-border-error data-[invalid]:hover:border-border-error data-[invalid]:focus-within:ring-ring-error " +
  "data-[disabled]:bg-bg-muted data-[disabled]:text-fg-disabled data-[disabled]:cursor-not-allowed";

const SHELL_SIZE: Record<ComboboxSize, string> = {
  sm: "min-h-9 gap-1.5 px-3 text-sm rounded-md [&_svg]:size-4",
  md: "min-h-10 gap-2 px-3.5 text-sm rounded-md [&_svg]:size-5",
  lg: "min-h-11 gap-2 px-4 text-md rounded-lg [&_svg]:size-5",
};

const INNER_INPUT =
  "min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-subtle " +
  "disabled:cursor-not-allowed read-only:cursor-default";

const CHIP =
  "inline-flex items-center gap-1 rounded-sm bg-bg-subtle px-1.5 py-0.5 text-sm font-medium text-fg " +
  "data-[disabled]:text-fg-disabled";

const CHIP_REMOVE =
  "inline-flex shrink-0 items-center justify-center rounded-sm text-fg-muted outline-none " +
  "transition-colors hover:text-fg focus-visible:text-fg [&_svg]:size-3.5";

export interface ComboboxInputProps {
  /** Placeholder shown (`--color-fg-subtle`) when the field is empty. @default "Search…" */
  placeholder?: string;
  /** Trailing controls — `Combobox.Clear` and/or `Combobox.Trigger`. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxInput({ placeholder = "Search…", children, className }: ComboboxInputProps) {
  const { size, multiple } = useComboboxContext();

  return (
    <BaseCombobox.InputGroup
      className={cn(SHELL_BASE, SHELL_SIZE[size], multiple && "flex-wrap py-1", className)}
    >
      {multiple ? (
        <BaseCombobox.Chips className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          <BaseCombobox.Value>
            {(selected: unknown) => {
              const values = Array.isArray(selected) ? (selected as unknown[]) : [];
              return values.map((value, index) => (
                <BaseCombobox.Chip key={`${String(value)}-${index}`} className={CHIP}>
                  <span className="truncate">{String(value)}</span>
                  <BaseCombobox.ChipRemove aria-label="Remove" className={CHIP_REMOVE}>
                    <XIcon />
                  </BaseCombobox.ChipRemove>
                </BaseCombobox.Chip>
              ));
            }}
          </BaseCombobox.Value>
          <BaseCombobox.Input placeholder={placeholder} className={cn(INNER_INPUT, "min-w-[4rem]")} />
        </BaseCombobox.Chips>
      ) : (
        <BaseCombobox.Input placeholder={placeholder} className={INNER_INPUT} />
      )}

      {children}
    </BaseCombobox.InputGroup>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Trigger — fixed chevron toggle                                    */
/* -------------------------------------------------------------------------- */

const TRAILING_BTN =
  "inline-flex shrink-0 items-center justify-center rounded-sm text-fg-muted outline-none " +
  "transition-colors hover:text-fg focus-visible:text-fg " +
  "data-[disabled]:text-fg-disabled data-[disabled]:cursor-not-allowed";

export interface ComboboxTriggerProps {
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxTrigger({ className }: ComboboxTriggerProps) {
  return (
    <BaseCombobox.Trigger aria-label="Show options" className={cn(TRAILING_BTN, className)}>
      <BaseCombobox.Icon className="inline-flex transition-transform duration-150 group-data-[popup-open]:rotate-180">
        <ChevronDownIcon />
      </BaseCombobox.Icon>
    </BaseCombobox.Trigger>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Clear — fixed clear button (only when clearable + has value)      */
/* -------------------------------------------------------------------------- */

export interface ComboboxClearProps {
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxClear({ className }: ComboboxClearProps) {
  const { clearable } = useComboboxContext();
  if (!clearable) {
    return null;
  }
  return (
    <BaseCombobox.Clear aria-label="Clear" className={cn(TRAILING_BTN, className)}>
      <XIcon />
    </BaseCombobox.Clear>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Content — Portal → Positioner → Popup → List                      */
/* -------------------------------------------------------------------------- */

const POPUP =
  "max-h-[min(var(--available-height),20rem)] w-full overflow-y-auto overscroll-contain " +
  "rounded-xl border border-border bg-bg p-1 font-sans text-fg shadow-lg outline-none " +
  "origin-[var(--transform-origin)]";

export interface ComboboxContentProps {
  /** `Item`s (optionally in `Group`s), plus `Empty` / `Loading`. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxContent({ children, className }: ComboboxContentProps) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner
        side="bottom"
        align="start"
        sideOffset={4}
        className="z-50 w-[var(--anchor-width)] outline-none"
      >
        <BaseCombobox.Popup className={cn(POPUP, className)}>
          <BaseCombobox.List className="outline-none">{children}</BaseCombobox.List>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Item — Base UI Item + label + ItemIndicator (+ leading icon)      */
/* -------------------------------------------------------------------------- */

const ITEM_BASE =
  "relative flex w-full cursor-default select-none items-center font-sans font-medium text-fg outline-none " +
  "transition-colors scroll-my-1 " +
  "data-[selected]:bg-bg-brand-soft data-[highlighted]:bg-bg-subtle " +
  "data-[disabled]:text-fg-disabled data-[disabled]:pointer-events-none";

const ITEM_SIZE: Record<ComboboxSize, string> = {
  sm: "gap-1.5 px-2 py-1.5 text-sm rounded-sm [&_svg]:size-4",
  md: "gap-2 px-2.5 py-2 text-sm rounded-md [&_svg]:size-5",
  lg: "gap-2 px-3 py-2.5 text-md rounded-md [&_svg]:size-5",
};

export interface ComboboxItemProps {
  /** The value submitted when this item is chosen. Required. */
  value: string;
  /** Optional leading icon (tinted `--color-fg-muted`, sized to the active `size`). */
  leadingIcon?: React.ReactNode;
  /** Makes the item unselectable and dimmed. @default false */
  disabled?: boolean;
  /** The visible item label. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxItem({ value, leadingIcon, disabled = false, children, className }: ComboboxItemProps) {
  const { size } = useComboboxContext();
  return (
    <BaseCombobox.Item
      value={value}
      disabled={disabled}
      className={cn(ITEM_BASE, ITEM_SIZE[size], className)}
    >
      {leadingIcon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 text-fg-muted">
          {leadingIcon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <BaseCombobox.ItemIndicator className="inline-flex shrink-0 text-fg-brand">
        <CheckIcon />
      </BaseCombobox.ItemIndicator>
    </BaseCombobox.Item>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Group / Combobox.GroupLabel                                       */
/* -------------------------------------------------------------------------- */

export interface ComboboxGroupProps {
  /** Items belonging to this group. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxGroup({ children, className }: ComboboxGroupProps) {
  return <BaseCombobox.Group className={cn("py-1", className)}>{children}</BaseCombobox.Group>;
}

export interface ComboboxGroupLabelProps {
  /** Group label text. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxGroupLabel({ children, className }: ComboboxGroupLabelProps) {
  return (
    <BaseCombobox.GroupLabel
      className={cn("px-2 py-1.5 font-sans text-xs font-semibold text-fg-muted", className)}
    >
      {children}
    </BaseCombobox.GroupLabel>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Empty — no-results row (auto-shown when filtered list is empty)   */
/* -------------------------------------------------------------------------- */

export interface ComboboxEmptyProps {
  /** No-results copy. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxEmpty({ children, className }: ComboboxEmptyProps) {
  return (
    <BaseCombobox.Empty className={cn("px-3 py-6 text-center font-sans text-sm text-fg-muted", className)}>
      {children}
    </BaseCombobox.Empty>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox.Loading — async-pending row (announced via the live region)       */
/* -------------------------------------------------------------------------- */

export interface ComboboxLoadingProps {
  /** Async-pending copy. @default "Loading…" */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`; never restyles internals. */
  className?: string;
}

export function ComboboxLoading({ children = "Loading…", className }: ComboboxLoadingProps) {
  return (
    <BaseCombobox.Status
      className={cn("flex items-center justify-center gap-2 px-3 py-6 font-sans text-sm text-fg-muted [&_svg]:size-4", className)}
    >
      <Spinner />
      <span>{children}</span>
    </BaseCombobox.Status>
  );
}

/* -------------------------------------------------------------------------- */
/* Compound export                                                            */
/* -------------------------------------------------------------------------- */

export const Combobox = {
  Root: ComboboxRoot,
  Input: ComboboxInput,
  Trigger: ComboboxTrigger,
  Clear: ComboboxClear,
  Content: ComboboxContent,
  Item: ComboboxItem,
  Group: ComboboxGroup,
  GroupLabel: ComboboxGroupLabel,
  Empty: ComboboxEmpty,
  Loading: ComboboxLoading,
};
