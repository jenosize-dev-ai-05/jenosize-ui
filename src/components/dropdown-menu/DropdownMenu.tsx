import { Menu } from "@base-ui/react/menu";
import * as React from "react";

import { cn } from "../../lib/cn";

export type DropdownMenuSize = "sm" | "md" | "lg";
export type DropdownMenuSide = "top" | "right" | "bottom" | "left";
export type DropdownMenuAlign = "start" | "center" | "end";
export type DropdownMenuItemVariant = "default" | "destructive";

/* -------------------------------------------------------------------------- */
/*  Shared context (size), populated by `DropdownMenu.Root`.                   */
/*  Root owns density and shares it with every descendant item/label.         */
/* -------------------------------------------------------------------------- */

interface DropdownMenuContextValue {
  size: DropdownMenuSize;
}

const DropdownMenuContext = React.createContext<DropdownMenuContextValue>({
  size: "md",
});

const useDropdownMenuContext = () => React.useContext(DropdownMenuContext);

/* -------------------------------------------------------------------------- */
/*  Group presence flag.                                                       */
/*  Base UI's `Menu.GroupLabel` throws unless it sits inside a `Menu.Group` /  */
/*  `Menu.RadioGroup`. We mirror that with our own flag so `Label` can render  */
/*  a plain heading when used standalone instead of crashing the whole tree.   */
/* -------------------------------------------------------------------------- */

const DropdownMenuInGroupContext = React.createContext(false);

/* -------------------------------------------------------------------------- */
/*  Icons (fixed by design — no custom check/chevron slots).                  */
/* -------------------------------------------------------------------------- */

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Shared size maps                                                          */
/* -------------------------------------------------------------------------- */

const ITEM_SIZE: Record<DropdownMenuSize, string> = {
  sm: "px-2 py-1.5 gap-1.5 text-sm rounded-sm [&_svg]:size-4",
  md: "px-2.5 py-2 gap-2 text-sm rounded-sm [&_svg]:size-5",
  lg: "px-3 py-2.5 gap-2.5 text-md rounded-lg [&_svg]:size-6",
};

const LABEL_SIZE: Record<DropdownMenuSize, string> = {
  sm: "px-2 py-1",
  md: "px-2.5 py-1.5",
  lg: "px-3 py-1.5",
};

const ITEM_BASE =
  "group relative flex w-full cursor-default select-none items-center font-sans outline-none transition-colors " +
  "data-[disabled]:pointer-events-none data-[disabled]:text-fg-disabled";

const ITEM_VARIANT: Record<DropdownMenuItemVariant, string> = {
  default: "text-fg data-[highlighted]:bg-bg-subtle active:bg-bg-muted",
  destructive: "text-fg-error data-[highlighted]:bg-bg-error-soft",
};

const LABEL_SLOT = "min-w-0 flex-1 truncate text-left font-medium";

/** Leading-icon wrapper; tone follows the item variant, dims when disabled. */
function LeadingIcon({ children, destructive = false }: { children: React.ReactNode; destructive?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0 group-data-[disabled]:text-fg-disabled", destructive ? "text-fg-error" : "text-fg-muted")}>
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Root                                                         */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuRootProps {
  /** Density of all items/labels; provided to descendants via context. @default "md" */
  size?: DropdownMenuSize;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires when the open state changes. */
  onOpenChange?: (open: boolean, event: Event) => void;
  /** Trap focus + lock background scroll while open. @default true */
  modal?: boolean;
  /** `Trigger` + `Content`. */
  children?: React.ReactNode;
}

function DropdownMenuRoot(props: DropdownMenuRootProps) {
  const { size = "md", open, defaultOpen, onOpenChange, modal = true, children } = props;

  const ctx = React.useMemo<DropdownMenuContextValue>(() => ({ size }), [size]);

  return (
    <DropdownMenuContext.Provider value={ctx}>
      <Menu.Root
        open={open}
        defaultOpen={defaultOpen}
        modal={modal}
        onOpenChange={onOpenChange ? (nextOpen, details) => onOpenChange(nextOpen, details.event) : undefined}
      >
        {children}
      </Menu.Root>
    </DropdownMenuContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Trigger (Base UI Trigger — render-composes with Button)      */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuTriggerProps extends Omit<Menu.Trigger.Props, "className" | "children"> {
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
  /** Trigger label when not using `render`. */
  children?: React.ReactNode;
}

function DropdownMenuTrigger(props: DropdownMenuTriggerProps) {
  const { className, ...rest } = props;
  return <Menu.Trigger className={cn("font-sans outline-none", className)} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Content (Portal + Positioner + Popup — fixed surface)        */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuContentProps {
  /** Preferred placement against the trigger (use `"right"` for submenus). @default "bottom" */
  side?: DropdownMenuSide;
  /** Alignment along the chosen side. @default "start" */
  align?: DropdownMenuAlign;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
  /** Items, groups, separators, submenus. */
  children?: React.ReactNode;
}

function DropdownMenuContent(props: DropdownMenuContentProps) {
  const { side = "bottom", align = "start", className, children } = props;

  return (
    <Menu.Portal>
      <Menu.Positioner side={side} align={align} sideOffset={6} className="z-50 outline-none">
        <Menu.Popup
          className={cn(
            "max-h-[var(--available-height)] min-w-[8rem] overflow-y-auto",
            "rounded-xl border border-border bg-bg p-1 shadow-lg",
            "font-sans text-fg outline-none",
            "origin-[var(--transform-origin)] transition-[opacity,transform] duration-150",
            "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
            "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            className
          )}
        >
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Item (Base UI Item + leadingIcon + shortcut)                 */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuItemProps extends Omit<Menu.Item.Props, "className" | "children"> {
  /** Item label. */
  children?: React.ReactNode;
  /** Leading icon, auto-sized to the menu `size`. */
  leadingIcon?: React.ReactNode;
  /** Trailing keyboard-shortcut hint (muted). */
  shortcut?: string;
  /** Tone; `destructive` renders error fg + error-soft highlight. @default "default" */
  variant?: DropdownMenuItemVariant;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuItem(props: DropdownMenuItemProps) {
  const { children, leadingIcon, shortcut, variant = "default", className, ...rest } = props;
  const { size } = useDropdownMenuContext();
  const destructive = variant === "destructive";

  return (
    <Menu.Item className={cn(ITEM_BASE, ITEM_VARIANT[variant], ITEM_SIZE[size], className)} {...rest}>
      {leadingIcon ? <LeadingIcon destructive={destructive}>{leadingIcon}</LeadingIcon> : null}
      <span className={LABEL_SLOT}>{children}</span>
      {shortcut ? <span className="shrink-0 text-xs text-fg-muted tabular-nums group-data-[disabled]:text-fg-disabled">{shortcut}</span> : null}
    </Menu.Item>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.CheckboxItem (Base UI CheckboxItem + trailing check)         */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuCheckboxItemProps extends Omit<Menu.CheckboxItem.Props, "className" | "children" | "onCheckedChange"> {
  /** Item label. */
  children?: React.ReactNode;
  /** Controlled checked state. */
  checked?: boolean;
  /** Uncontrolled initial state. @default false */
  defaultChecked?: boolean;
  /** Fires on toggle. */
  onCheckedChange?: (checked: boolean, event: Event) => void;
  /** Optional leading icon (check renders trailing). */
  leadingIcon?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuCheckboxItem(props: DropdownMenuCheckboxItemProps) {
  const { children, leadingIcon, onCheckedChange, className, ...rest } = props;
  const { size } = useDropdownMenuContext();

  return (
    <Menu.CheckboxItem
      className={cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], className)}
      onCheckedChange={onCheckedChange ? (checked, details) => onCheckedChange(checked, details.event) : undefined}
      {...rest}
    >
      {leadingIcon ? <LeadingIcon>{leadingIcon}</LeadingIcon> : null}
      <span className={LABEL_SLOT}>{children}</span>
      <Menu.CheckboxItemIndicator
        keepMounted
        aria-hidden="true"
        className="inline-flex shrink-0 text-fg-brand opacity-0 transition-opacity data-[checked]:opacity-100"
      >
        <CheckIcon />
      </Menu.CheckboxItemIndicator>
    </Menu.CheckboxItem>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.RadioGroup / DropdownMenu.RadioItem                          */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuRadioGroupProps extends Omit<Menu.RadioGroup.Props, "className" | "value" | "defaultValue" | "onValueChange"> {
  /** `RadioItem`s (+ optional `Label`). */
  children?: React.ReactNode;
  /** Controlled selected value. */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  /** Fires on selection change. */
  onValueChange?: (value: string, event: Event) => void;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuRadioGroup(props: DropdownMenuRadioGroupProps) {
  const { onValueChange, className, ...rest } = props;
  return (
    <DropdownMenuInGroupContext.Provider value={true}>
      <Menu.RadioGroup
        className={cn(className)}
        onValueChange={onValueChange ? (value: string, details) => onValueChange(value, details.event) : undefined}
        {...rest}
      />
    </DropdownMenuInGroupContext.Provider>
  );
}

export interface DropdownMenuRadioItemProps extends Omit<Menu.RadioItem.Props, "className" | "children" | "value"> {
  /** Item label. */
  children?: React.ReactNode;
  /** Value this item selects (required). */
  value: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuRadioItem(props: DropdownMenuRadioItemProps) {
  const { children, className, ...rest } = props;
  const { size } = useDropdownMenuContext();

  return (
    <Menu.RadioItem className={cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], className)} {...rest}>
      <span className={LABEL_SLOT}>{children}</span>
      <Menu.RadioItemIndicator
        keepMounted
        aria-hidden="true"
        className="inline-flex shrink-0 text-fg-brand opacity-0 transition-opacity data-[checked]:opacity-100"
      >
        <CheckIcon />
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Separator                                                    */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuSeparatorProps {
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuSeparator(props: DropdownMenuSeparatorProps) {
  const { className } = props;
  return <Menu.Separator className={cn("-mx-1 my-1 h-px bg-border", className)} />;
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Group                                                        */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuGroupProps extends Omit<Menu.Group.Props, "className"> {
  /** A `Label` + related items. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuGroup(props: DropdownMenuGroupProps) {
  const { className, ...rest } = props;
  return (
    <DropdownMenuInGroupContext.Provider value={true}>
      <Menu.Group className={cn(className)} {...rest} />
    </DropdownMenuInGroupContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Label (Base UI GroupLabel)                                   */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuLabelProps extends Omit<Menu.GroupLabel.Props, "className"> {
  /** Group heading text. */
  children?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuLabel(props: DropdownMenuLabelProps) {
  const { className, ...rest } = props;
  const { size } = useDropdownMenuContext();
  const inGroup = React.useContext(DropdownMenuInGroupContext);

  const labelClassName = cn("font-sans text-xs font-semibold text-fg-subtle select-none", LABEL_SIZE[size], className);

  // Inside a Group/RadioGroup, use Base UI's GroupLabel so the group is
  // properly `aria-labelledby`-wired. Standalone, GroupLabel would throw, so
  // fall back to a plain heading element instead of crashing the menu.
  if (!inGroup) {
    return (
      <div role="presentation" className={labelClassName}>
        {rest.children}
      </div>
    );
  }

  return <Menu.GroupLabel className={labelClassName} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Sub (Base UI SubmenuRoot) / SubTrigger (SubmenuTrigger)      */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuSubProps {
  /** A `SubTrigger` + a nested `Content`. */
  children?: React.ReactNode;
  /** Uncontrolled initial open state of the submenu. @default false */
  defaultOpen?: boolean;
}

function DropdownMenuSub(props: DropdownMenuSubProps) {
  const { children, defaultOpen } = props;
  return <Menu.SubmenuRoot defaultOpen={defaultOpen}>{children}</Menu.SubmenuRoot>;
}

export interface DropdownMenuSubTriggerProps extends Omit<Menu.SubmenuTrigger.Props, "className" | "children"> {
  /** Item label. */
  children?: React.ReactNode;
  /** Leading icon. */
  leadingIcon?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuSubTrigger(props: DropdownMenuSubTriggerProps) {
  const { children, leadingIcon, className, ...rest } = props;
  const { size } = useDropdownMenuContext();

  return (
    <Menu.SubmenuTrigger
      className={cn(ITEM_BASE, "text-fg data-[highlighted]:bg-bg-subtle data-[popup-open]:bg-bg-subtle", ITEM_SIZE[size], className)}
      {...rest}
    >
      {leadingIcon ? <LeadingIcon>{leadingIcon}</LeadingIcon> : null}
      <span className={LABEL_SLOT}>{children}</span>
      <span aria-hidden="true" className="inline-flex shrink-0 text-fg-muted group-data-[disabled]:text-fg-disabled">
        <ChevronRightIcon />
      </span>
    </Menu.SubmenuTrigger>
  );
}

/* -------------------------------------------------------------------------- */
/*  Compound export                                                           */
/* -------------------------------------------------------------------------- */

export const DropdownMenu = {
  Root: DropdownMenuRoot,
  Trigger: DropdownMenuTrigger,
  Content: DropdownMenuContent,
  Item: DropdownMenuItem,
  CheckboxItem: DropdownMenuCheckboxItem,
  RadioGroup: DropdownMenuRadioGroup,
  RadioItem: DropdownMenuRadioItem,
  Separator: DropdownMenuSeparator,
  Group: DropdownMenuGroup,
  Label: DropdownMenuLabel,
  Sub: DropdownMenuSub,
  SubTrigger: DropdownMenuSubTrigger,
};
