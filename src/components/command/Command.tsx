import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import type { DialogRoot } from "@base-ui/react/dialog";
import {
  Command as CommandPrimitive,
  CommandInput,
  CommandList,
  CommandItem,
  CommandGroup,
  CommandEmpty,
  CommandLoading,
  CommandSeparator,
} from "cmdk";
import { cn } from "../../lib/cn";

export type CommandSize = "sm" | "md";

/* -------------------------------------------------------------------------- */
/*  Shared context (size + accessible label), populated by Root / Dialog.     */
/*  `size` drives item/heading density; `label` names the listbox.            */
/* -------------------------------------------------------------------------- */

interface CommandContextValue {
  size: CommandSize;
  label: string | undefined;
}

const CommandContext = React.createContext<CommandContextValue>({
  size: "md",
  label: undefined,
});

const useCommandContext = () => React.useContext(CommandContext);

/* -------------------------------------------------------------------------- */
/*  Fixed leading search icon (decorative — no prop, never swapped).          */
/* -------------------------------------------------------------------------- */

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      className="shrink-0 text-fg-muted"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command engine (the bare cmdk Command) shared by Root + Dialog.           */
/* -------------------------------------------------------------------------- */

interface CommandEngineProps {
  /** Item density; shared with descendants via context. @default "md" */
  size?: CommandSize;
  /** Controlled value of the highlighted item (cmdk). */
  value?: string;
  /** Fires when the highlight moves. cmdk emits no DOM event for this. */
  onValueChange?: (value: string) => void;
  /** Custom ranking fn; return `0` to hide, higher = better. Omit for built-in fuzzy. */
  filter?: (value: string, search: string, keywords?: string[]) => number;
  /** Set `false` to filter/rank yourself (async/server-side). @default true */
  shouldFilter?: boolean;
  /** Arrow-key navigation wraps from last item to first and back. @default false */
  loop?: boolean;
  /** `Command.Input` + `Command.List`. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

function CommandEngine(props: CommandEngineProps & { label: string | undefined }) {
  const {
    size = "md",
    value,
    onValueChange,
    filter,
    shouldFilter,
    loop,
    label,
    className,
    children,
  } = props;

  const ctx = React.useMemo<CommandContextValue>(() => ({ size, label }), [size, label]);

  return (
    <CommandContext.Provider value={ctx}>
      <CommandPrimitive
        label={label}
        value={value}
        onValueChange={onValueChange}
        filter={filter}
        shouldFilter={shouldFilter}
        loop={loop}
        className={cn("flex flex-col overflow-hidden font-sans text-fg", className)}
      >
        {children}
      </CommandPrimitive>
    </CommandContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.Root — inline palette, no modal shell.                            */
/* -------------------------------------------------------------------------- */

export interface CommandRootProps extends CommandEngineProps {
  /** Accessible name for the listbox (`aria-label`). */
  label?: string;
}

function CommandRoot(props: CommandRootProps) {
  const { label, ...engine } = props;
  return <CommandEngine label={label} {...engine} />;
}

/* -------------------------------------------------------------------------- */
/*  Command.Dialog — Base UI Dialog (Portal + Backdrop + Popup) wrapping cmdk.*/
/* -------------------------------------------------------------------------- */

const BACKDROP = cn(
  "fixed inset-0 z-50 bg-gray-950/50",
  "transition-opacity duration-150",
  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
);

const POPUP = cn(
  "fixed inset-x-0 top-[12vh] z-50 mx-auto w-[640px] max-w-[calc(100vw-2rem)]",
  "overflow-hidden rounded-xl border border-border bg-bg shadow-lg outline-none",
  "origin-top transition-[opacity,transform] duration-150",
  "data-[starting-style]:scale-95 data-[starting-style]:-translate-y-2 data-[starting-style]:opacity-0",
  "data-[ending-style]:scale-95 data-[ending-style]:-translate-y-2 data-[ending-style]:opacity-0",
);

export interface CommandDialogProps extends CommandEngineProps {
  /** Controlled open state (Base UI Dialog). */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires when the palette requests open/close (⌘K, Esc, backdrop, select). */
  onOpenChange?: (open: boolean, event: Event) => void;
  /** Allow closing via `Esc` and backdrop click. @default true */
  dismissible?: boolean;
  /**
   * Accessible name for the dialog **and** the listbox (`aria-label`). Required —
   * it is the only source of the dialog's accessible name.
   */
  label: string;
}

function CommandDialog(props: CommandDialogProps) {
  const {
    open,
    defaultOpen,
    onOpenChange,
    dismissible = true,
    label,
    size,
    value,
    onValueChange,
    filter,
    shouldFilter,
    loop,
    className,
    children,
  } = props;

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean, details: DialogRoot.ChangeEventDetails) => {
      // Block Esc / focus-out dismissal when not dismissible (pointer dismissal
      // is already disabled via `disablePointerDismissal`).
      if (!dismissible && nextOpen === false) {
        details.cancel();
        return;
      }
      onOpenChange?.(nextOpen, details.event);
    },
    [dismissible, onOpenChange],
  );

  return (
    <Dialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={handleOpenChange}
      disablePointerDismissal={!dismissible}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={BACKDROP} />
        <Dialog.Popup aria-label={label} className={POPUP}>
          <CommandEngine
            label={label}
            size={size}
            value={value}
            onValueChange={onValueChange}
            filter={filter}
            shouldFilter={shouldFilter}
            loop={loop}
            className={className}
          >
            {children}
          </CommandEngine>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.Input — search field + fixed leading search icon.                 */
/* -------------------------------------------------------------------------- */

const INPUT_ROW: Record<CommandSize, string> = {
  sm: "h-11 gap-1.5 px-3 text-sm [&_svg]:size-4",
  md: "h-12 gap-2 px-4 text-sm [&_svg]:size-5",
};

export interface CommandInputProps
  extends Omit<
    React.ComponentPropsWithoutRef<"input">,
    "value" | "onChange" | "type" | "size" | "prefix"
  > {
  /** Controlled search query. */
  value?: string;
  /** Fires on every query change. cmdk emits no DOM event for this. */
  onValueChange?: (value: string) => void;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

function CommandInputPart(props: CommandInputProps) {
  const { className, placeholder = "Search…", autoFocus = true, value, onValueChange, ...rest } = props;
  const { size } = useCommandContext();

  return (
    <div className={cn("flex items-center border-b border-border", INPUT_ROW[size])}>
      <SearchIcon />
      <CommandInput
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className={cn(
          "min-w-0 flex-1 bg-transparent text-fg outline-none",
          "placeholder:text-fg-subtle disabled:cursor-not-allowed",
          className,
        )}
        {...rest}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.List — scrollable results region.                                 */
/* -------------------------------------------------------------------------- */

export interface CommandListProps {
  /** `Command.Group`, `Command.Item`, `Command.Empty`, `Command.Loading`, `Command.Separator`. */
  children?: React.ReactNode;
  /** Layout/spacing only (e.g. `max-h-96`), merged via `cn()`. */
  className?: string;
}

function CommandListPart(props: CommandListProps) {
  const { children, className } = props;
  const { label } = useCommandContext();

  return (
    <CommandList
      label={label}
      className={cn("max-h-80 overflow-y-auto overflow-x-hidden overscroll-contain p-2", className)}
    >
      {children}
    </CommandList>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.Empty — shown when the filter matches nothing.                    */
/* -------------------------------------------------------------------------- */

export interface CommandEmptyProps {
  /** Message shown when the filter yields no items (auto-toggled). */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

function CommandEmptyPart(props: CommandEmptyProps) {
  const { children, className } = props;
  return (
    <CommandEmpty className={cn("px-4 py-6 text-center text-sm text-fg-muted", className)}>
      {children}
    </CommandEmpty>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.Loading — async pending region (role="progressbar").              */
/* -------------------------------------------------------------------------- */

export interface CommandLoadingProps {
  /** Content shown while results are pending (e.g. skeleton rows or a label). */
  children?: React.ReactNode;
  /** Accessible label for the progress region. @default "Loading…" */
  label?: string;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

function CommandLoadingPart(props: CommandLoadingProps) {
  const { children, label = "Loading…", className } = props;
  return (
    <CommandLoading
      label={label}
      className={cn("px-4 py-6 text-center text-sm text-fg-muted", className)}
    >
      {children}
    </CommandLoading>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.Group — cluster of items with a muted heading.                    */
/* -------------------------------------------------------------------------- */

export interface CommandGroupProps {
  /** Group heading text (rendered as a muted label, wires `aria-labelledby`). */
  heading?: string;
  /** `Command.Item`s. */
  children?: React.ReactNode;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

function CommandGroupPart(props: CommandGroupProps) {
  const { heading, children, className } = props;
  return (
    <CommandGroup
      heading={heading}
      className={cn(
        "overflow-hidden p-1 text-fg",
        "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5",
        "[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-fg-subtle",
        className,
      )}
    >
      {children}
    </CommandGroup>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.Item — icon? + label + shortcut? (one-shot onSelect).             */
/* -------------------------------------------------------------------------- */

const ITEM_SIZE: Record<CommandSize, string> = {
  sm: "gap-1.5 rounded-sm px-2 py-1.5 text-sm [&_svg]:size-4",
  md: "gap-2 rounded-sm px-2.5 py-2 text-sm [&_svg]:size-5",
};

export interface CommandItemProps {
  /** The visible item label. */
  children?: React.ReactNode;
  /** Optional leading icon (sized to the active `size`, tinted `--color-fg-muted`). */
  icon?: React.ReactNode;
  /** Trailing keyboard-shortcut hint (display only, e.g. `"⌘N"`, `"G P"`). */
  shortcut?: string;
  /** Value used for fuzzy matching and passed to `onSelect`. Defaults to the text label. */
  value?: string;
  /** Extra synonyms folded into fuzzy matching (e.g. `["create", "add"]`). */
  keywords?: string[];
  /** Fires on click or `Enter` while highlighted. */
  onSelect?: (value: string) => void;
  /** Unselectable + dimmed; skipped by keyboard nav. @default false */
  disabled?: boolean;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

function CommandItemPart(props: CommandItemProps) {
  const { children, icon, shortcut, value, keywords, onSelect, disabled, className } = props;
  const { size } = useCommandContext();

  // Pin the cmdk value to the label so the trailing shortcut text never leaks
  // into fuzzy matching (cmdk otherwise infers value from textContent).
  const resolvedValue = value ?? (typeof children === "string" ? children : undefined);

  return (
    <CommandItem
      value={resolvedValue}
      keywords={keywords}
      onSelect={onSelect}
      disabled={disabled}
      className={cn(
        "group relative flex w-full cursor-default select-none items-center font-medium text-fg outline-none",
        "data-[selected=true]:bg-bg-subtle data-[selected=true]:text-fg",
        "data-[disabled=true]:pointer-events-none data-[disabled=true]:text-fg-disabled",
        ITEM_SIZE[size],
        className,
      )}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 text-fg-muted group-data-[disabled=true]:text-fg-disabled"
        >
          {icon}
        </span>
      ) : null}

      <span className="min-w-0 flex-1 truncate">{children}</span>

      {shortcut ? (
        <span className="ml-2 inline-flex shrink-0 text-xs tracking-widest text-fg-muted group-data-[disabled=true]:text-fg-disabled">
          {shortcut}
        </span>
      ) : null}
    </CommandItem>
  );
}

/* -------------------------------------------------------------------------- */
/*  Command.Separator — hairline between clusters.                            */
/* -------------------------------------------------------------------------- */

export interface CommandSeparatorProps {
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

function CommandSeparatorPart(props: CommandSeparatorProps) {
  const { className } = props;
  return <CommandSeparator className={cn("my-1 h-px bg-border", className)} />;
}

/* -------------------------------------------------------------------------- */
/*  Compound export                                                           */
/* -------------------------------------------------------------------------- */

export const Command = {
  Root: CommandRoot,
  Dialog: CommandDialog,
  Input: CommandInputPart,
  List: CommandListPart,
  Empty: CommandEmptyPart,
  Loading: CommandLoadingPart,
  Group: CommandGroupPart,
  Item: CommandItemPart,
  Separator: CommandSeparatorPart,
};
