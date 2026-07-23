import { Menu } from "@base-ui/react/menu";
import * as React from "react";

import { cn } from "../../lib/cn";
import { CheckIcon } from "../icons";
import { POPUP_MOTION } from "../overlay/motion";
import { PopupScrollViewport } from "../overlay/PopupScrollViewport";

export type DropdownMenuSize = "sm" | "md" | "lg";
export type DropdownMenuSide = "top" | "right" | "bottom" | "left";
export type DropdownMenuAlign = "start" | "center" | "end";
export type DropdownMenuItemVariant = "default" | "destructive";
/** Selection marker on `CheckboxItem`: brand checkmark (default) or a real checkbox box. */
export type DropdownMenuSelectionIndicator = "checkmark" | "checkbox";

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
/*  Submenu presence flag.                                                     */
/*  A `Content` rendered inside `Sub` defaults to Untitled UI's submenu        */
/*  placement — right-aligned to the parent row, top-aligned, overlapping the  */
/*  parent popup by 6px (`offset={-6}`). Explicit `side`/`align` still win.    */
/* -------------------------------------------------------------------------- */

const DropdownMenuSubContext = React.createContext(false);

/* -------------------------------------------------------------------------- */
/*  Icons (fixed by design — no custom check/chevron slots).                  */
/* -------------------------------------------------------------------------- */

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

/** Brand check glyph for the row checkbox marker (matches Checkbox.tsx / Select.tsx). */
function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M11.6666 3.5 5.24992 9.91667 2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DotsVerticalIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-5"
    >
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="19" r="1" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Shared size maps                                                          */
/* -------------------------------------------------------------------------- */

const ITEM_SIZE: Record<DropdownMenuSize, string> = {
  sm: "px-2 py-1.5 gap-1.5 text-sm rounded-sm",
  md: "px-2.5 py-2 gap-2 text-sm rounded-sm",
  lg: "px-3 py-2.5 gap-2.5 text-md rounded-lg",
};

// Untitled UI menu icons at its single density are 16px @ 2.25px stroke (the
// Button-xs recipe); our house lg extrapolates to 20px. Sizing lives on the
// slot wrappers (not the row) so trailing dots/badges are never resized.
const ICON_SIZE: Record<DropdownMenuSize, string> = {
  sm: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  md: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  lg: "[&_svg]:size-5",
};

// Label inset = the row's mx-1.5 (6px) + its px, so headings align with item text.
const LABEL_SIZE: Record<DropdownMenuSize, string> = {
  sm: "px-3.5 py-1",
  md: "px-4 py-1.5",
  lg: "px-4.5 py-1.5",
};

// Rows sit inside the popup with UUI's wrapper geometry (px-1.5 py-px → our
// mx-1.5 my-px against a py-1 viewport). Disabled = uniform opacity-50 +
// cursor-not-allowed (LOCKED house rule — color retained). Keyboard nav gets a
// 2px inset brand outline on top of the highlight bg (Base UI moves real DOM
// focus to the highlighted item, so `focus-visible:` fires on keyboard only).
const ITEM_BASE =
  "group relative mx-1.5 my-px flex cursor-pointer select-none items-center font-sans " +
  "outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2 " +
  "transition duration-100 ease-linear " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50";

const ITEM_VARIANT: Record<DropdownMenuItemVariant, string> = {
  default: "text-fg-secondary data-[highlighted]:bg-bg-subtle data-[highlighted]:text-fg-secondary-hover",
  destructive: "text-fg-error data-[highlighted]:bg-bg-error-soft",
};

const LABEL_SLOT = "min-w-0 flex-1 truncate text-left font-semibold";

// UUI addon: ml-1 + 4px extra right inset, text-xs @ 500, text-quaternary
// (gray-500) = our fg-subtle. tabular-nums is a visually inert house nicety.
const SHORTCUT_SLOT = "ml-1 shrink-0 pr-1 text-xs font-medium text-fg-subtle tabular-nums";

/** Leading-icon wrapper; resting-icon tone (`fg-quaternary`), error tone when destructive. */
function LeadingIcon({ children, destructive = false }: { children: React.ReactNode; destructive?: boolean }) {
  const { size } = useDropdownMenuContext();
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0", ICON_SIZE[size], destructive ? "text-fg-error" : "text-fg-quaternary")}>
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Selection indicators (checkmark glyph / checkbox box)                     */
/* -------------------------------------------------------------------------- */

/** Brand checkmark, pinned at 16px @ 2.25px stroke regardless of menu size
 *  (UUI's single density). Space is reserved while unchecked (`keepMounted`). */
function CheckmarkIndicator({ kind, trailing = false }: { kind: "checkbox" | "radio"; trailing?: boolean }) {
  const Indicator = kind === "checkbox" ? Menu.CheckboxItemIndicator : Menu.RadioItemIndicator;
  return (
    <Indicator
      keepMounted
      aria-hidden="true"
      className={cn("inline-flex shrink-0 text-fg-brand opacity-0 transition-opacity data-[checked]:opacity-100 [&_svg]:size-4", trailing && "ml-1")}
    >
      <CheckIcon strokeWidth={2.25} />
    </Indicator>
  );
}

/** Real checkbox box marker (Select's `SelectItemCheckbox` recipe on Menu's
 *  `data-checked`). Presentational only — selection state lives on the item. */
function CheckboxBoxIndicator({ trailing = false }: { trailing?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex size-4 shrink-0 items-center justify-center rounded-xs bg-bg ring-1 ring-border-strong transition-colors duration-100 ease-linear ring-inset",
        "group-data-[checked]:bg-bg-brand group-data-[checked]:ring-border-brand-solid",
        trailing && "ml-1"
      )}
    >
      <CheckGlyph className="size-3 text-fg-on-brand opacity-0 transition-opacity group-data-[checked]:opacity-100" />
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
  // Bare (un-`render`ed) triggers keep a visible focus indicator — UUI's own
  // bare triggers show a 2px outset brand outline. Render-composed Buttons
  // merge their own outline classes over these via cn()/tailwind-merge.
  return (
    <Menu.Trigger
      className={cn("cursor-pointer rounded-md font-sans outline-ring focus-visible:outline-2 focus-visible:outline-offset-2", className)}
      {...rest}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.DotsTrigger (UUI Dropdown.DotsButton — bare ⋮ icon trigger)  */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuDotsTriggerProps extends Omit<Menu.Trigger.Props, "className" | "children"> {
  /** Accessible name for the bare icon button. @default "Open menu" */
  "aria-label"?: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

/** Icon-only ⋮ trigger (the table-row overflow menu). Borderless bare icon:
 *  resting `fg-quaternary`, hover/press/open darken one step, outset focus outline. */
function DropdownMenuDotsTrigger(props: DropdownMenuDotsTriggerProps) {
  const { "aria-label": ariaLabel = "Open menu", className, ...rest } = props;
  return (
    <Menu.Trigger
      aria-label={ariaLabel}
      className={cn(
        "inline-flex cursor-pointer rounded-md text-fg-quaternary transition duration-100 ease-linear",
        "hover:text-fg-quaternary-hover active:text-fg-quaternary-hover data-[popup-open]:text-fg-quaternary-hover",
        "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        className
      )}
      {...rest}
    >
      <DotsVerticalIcon />
    </Menu.Trigger>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.Content (Portal + Positioner + Popup — fixed surface)        */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuContentProps {
  /** Preferred placement against the trigger. @default "bottom" (root) / "right" (inside `Sub`) */
  side?: DropdownMenuSide;
  /** Alignment along the chosen side. @default "start" */
  align?: DropdownMenuAlign;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
  /** Items, groups, separators, submenus. */
  children?: React.ReactNode;
}

function DropdownMenuContent(props: DropdownMenuContentProps) {
  const { side, align = "start", className, children } = props;
  const inSub = React.useContext(DropdownMenuSubContext);

  // UUI offsets: root popovers sit 8px from the trigger; submenus OVERLAP the
  // parent popup by 6px, top-aligned (`placement="right top" offset={-6}`).
  const resolvedSide = side ?? (inSub ? "right" : "bottom");
  const sideOffset = inSub ? -6 : 8;

  return (
    <Menu.Portal>
      <Menu.Positioner side={resolvedSide} align={align} sideOffset={sideOffset} className="z-50 outline-none">
        <Menu.Popup
          className={cn(
            // UUI DropdownPopover: fixed 248px width, 8px corner + a translucent
            // inset hairline (border-secondary_alt) — not a solid gray border.
            "w-62 rounded-md bg-bg shadow-lg ring-1 ring-border-alt ring-inset",
            "font-sans text-fg outline-none",
            POPUP_MOTION,
            className
          )}
        >
          {/* Scroll + fade live on an inner viewport so the Popup's ring/shadow/motion
              aren't masked. flex-col so the rows' my-px margins never collapse. */}
          <PopupScrollViewport max="var(--available-height)" className="flex flex-col py-1">
            {children}
          </PopupScrollViewport>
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
  /** Trailing node (icon/badge/kbd) — the free-form counterpart of `leadingIcon`; renders after `shortcut`. */
  trailing?: React.ReactNode;
  /** Tone; `destructive` renders error fg + error-soft highlight. @default "default" */
  variant?: DropdownMenuItemVariant;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuItem(props: DropdownMenuItemProps) {
  const { children, leadingIcon, shortcut, trailing, variant = "default", className, ...rest } = props;
  const { size } = useDropdownMenuContext();
  const destructive = variant === "destructive";

  return (
    <Menu.Item className={cn(ITEM_BASE, ITEM_VARIANT[variant], ITEM_SIZE[size], className)} {...rest}>
      {leadingIcon ? <LeadingIcon destructive={destructive}>{leadingIcon}</LeadingIcon> : null}
      <span className={LABEL_SLOT}>{children}</span>
      {shortcut ? <span className={SHORTCUT_SLOT}>{shortcut}</span> : null}
      {trailing ? <span className={cn("inline-flex shrink-0 items-center text-fg-quaternary", ICON_SIZE[size])}>{trailing}</span> : null}
    </Menu.Item>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu.CheckboxItem (Base UI CheckboxItem + selection indicator)    */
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
  /** Optional leading icon (moves the selection indicator trailing). */
  leadingIcon?: React.ReactNode;
  /** Selection marker: brand checkmark or a real checkbox box. @default "checkmark" */
  selectionIndicator?: DropdownMenuSelectionIndicator;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuCheckboxItem(props: DropdownMenuCheckboxItemProps) {
  const { children, leadingIcon, selectionIndicator = "checkmark", onCheckedChange, className, ...rest } = props;
  const { size } = useDropdownMenuContext();

  // UUI places the selection marker LEADING (before the label) when the row has
  // no icon; an occupied leading slot moves the marker trailing.
  const indicator =
    selectionIndicator === "checkbox" ? (
      <CheckboxBoxIndicator trailing={leadingIcon != null} />
    ) : (
      <CheckmarkIndicator kind="checkbox" trailing={leadingIcon != null} />
    );

  return (
    <Menu.CheckboxItem
      className={cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], className)}
      onCheckedChange={onCheckedChange ? (checked, details) => onCheckedChange(checked, details.event) : undefined}
      {...rest}
    >
      {leadingIcon ? <LeadingIcon>{leadingIcon}</LeadingIcon> : indicator}
      <span className={LABEL_SLOT}>{children}</span>
      {leadingIcon ? indicator : null}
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
        className={cn("flex flex-col", className)}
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
  /** Optional leading icon (moves the checkmark trailing). */
  leadingIcon?: React.ReactNode;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

function DropdownMenuRadioItem(props: DropdownMenuRadioItemProps) {
  const { children, leadingIcon, className, ...rest } = props;
  const { size } = useDropdownMenuContext();

  const indicator = <CheckmarkIndicator kind="radio" trailing={leadingIcon != null} />;

  return (
    <Menu.RadioItem className={cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], className)} {...rest}>
      {leadingIcon ? <LeadingIcon>{leadingIcon}</LeadingIcon> : indicator}
      <span className={LABEL_SLOT}>{children}</span>
      {leadingIcon ? indicator : null}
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
  // Full-bleed (UUI: my-1 h-px w-full) — the viewport has no horizontal inset.
  return <Menu.Separator className={cn("my-1 h-px w-full bg-border", className)} />;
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
  // flex-col so the rows' my-px rhythm never collapses inside the group box.
  return (
    <DropdownMenuInGroupContext.Provider value={true}>
      <Menu.Group className={cn("flex flex-col", className)} {...rest} />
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
  return (
    <DropdownMenuSubContext.Provider value={true}>
      <Menu.SubmenuRoot defaultOpen={defaultOpen}>{children}</Menu.SubmenuRoot>
    </DropdownMenuSubContext.Provider>
  );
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
    <Menu.SubmenuTrigger className={cn(ITEM_BASE, ITEM_VARIANT.default, "data-[popup-open]:bg-bg-subtle", ITEM_SIZE[size], className)} {...rest}>
      {leadingIcon ? <LeadingIcon>{leadingIcon}</LeadingIcon> : null}
      <span className={LABEL_SLOT}>{children}</span>
      <span aria-hidden="true" className={cn("inline-flex shrink-0 text-fg-quaternary", ICON_SIZE[size])}>
        <ChevronRightIcon />
      </span>
    </Menu.SubmenuTrigger>
  );
}

/* -------------------------------------------------------------------------- */
/*  Compound export                                                           */
/* -------------------------------------------------------------------------- */

// Public dotted `displayName`s so serialized playground code / React devtools show
// the PUBLIC part name (`DropdownMenu.Item`), never the internal function name.
DropdownMenuRoot.displayName = "DropdownMenu.Root";
DropdownMenuTrigger.displayName = "DropdownMenu.Trigger";
DropdownMenuDotsTrigger.displayName = "DropdownMenu.DotsTrigger";
DropdownMenuContent.displayName = "DropdownMenu.Content";
DropdownMenuItem.displayName = "DropdownMenu.Item";
DropdownMenuCheckboxItem.displayName = "DropdownMenu.CheckboxItem";
DropdownMenuRadioGroup.displayName = "DropdownMenu.RadioGroup";
DropdownMenuRadioItem.displayName = "DropdownMenu.RadioItem";
DropdownMenuSeparator.displayName = "DropdownMenu.Separator";
DropdownMenuGroup.displayName = "DropdownMenu.Group";
DropdownMenuLabel.displayName = "DropdownMenu.Label";
DropdownMenuSub.displayName = "DropdownMenu.Sub";
DropdownMenuSubTrigger.displayName = "DropdownMenu.SubTrigger";

export const DropdownMenu = {
  Root: DropdownMenuRoot,
  Trigger: DropdownMenuTrigger,
  DotsTrigger: DropdownMenuDotsTrigger,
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

// The namespace root carries the bare `"DropdownMenu"` name (Tier-B object literal has
// no callable root to attach it to — cf. `TabsRoot.displayName = "Tabs"`).
(DropdownMenu as { displayName?: string }).displayName = "DropdownMenu";
