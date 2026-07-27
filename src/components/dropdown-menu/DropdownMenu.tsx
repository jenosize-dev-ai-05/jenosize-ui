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
/** Selection marker on a checkbox item: brand checkmark (default) or a real checkbox box. */
export type DropdownMenuSelectionIndicator = "checkmark" | "checkbox";

/* -------------------------------------------------------------------------- */
/*  The `items` union — one flat, recursive data model for the whole menu.     */
/*                                                                             */
/*  A menu is arbitrary but ENUMERABLE (unlike a Dialog body), so it flattens  */
/*  to data like antd's `menu={{items}}`: each entry is one of six kinds,      */
/*  discriminated structurally. Submenus reuse the SAME `items` key at any     */
/*  depth (multi-level), so the tree is fully recursive.                       */
/* -------------------------------------------------------------------------- */

/** A horizontal rule between rows. */
export interface DropdownMenuSeparatorItem {
  separator: true;
}

/** A titled cluster (aria-labelledby-wired). Its `items` nest further. */
export interface DropdownMenuGroupItem {
  /** Group heading. */
  group: React.ReactNode;
  /** Rows in the cluster (any item kind, recursively). */
  items: DropdownMenuItem[];
}

/** A submenu row — presence of `items` (with a `label`) makes it a submenu. Recursive. */
export interface DropdownMenuSubmenuItem {
  /** Row label. */
  label: React.ReactNode;
  /** Nested menu (same item union → multi-level). */
  items: DropdownMenuItem[];
  /** Leading icon, auto-sized to the menu `size`. */
  leading?: React.ReactNode;
  /** Disable the row (dimmed, not openable). */
  disabled?: boolean;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/** A checkbox (toggle) row. */
export interface DropdownMenuCheckboxItem {
  type: "checkbox";
  /** Row label. */
  label: React.ReactNode;
  /** Controlled checked state. */
  checked?: boolean;
  /** Uncontrolled initial state. @default false */
  defaultChecked?: boolean;
  /** Fires on toggle. */
  onCheckedChange?: (checked: boolean) => void;
  /** Optional leading icon (moves the selection marker trailing). */
  leading?: React.ReactNode;
  /** Selection marker: brand checkmark or a real checkbox box. @default "checkmark" */
  selectionIndicator?: DropdownMenuSelectionIndicator;
  /** Disable the row. */
  disabled?: boolean;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/** A radio cluster — single-select among `options`. */
export interface DropdownMenuRadioItem {
  type: "radio";
  /** Value → single-select cluster of `options`. */
  options: Array<{
    /** Value this row selects. */
    value: string;
    /** Row label. */
    label: React.ReactNode;
    /** Optional leading icon (moves the checkmark trailing). */
    leading?: React.ReactNode;
    /** Disable the row. */
    disabled?: boolean;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
  }>;
  /** Controlled selected value. */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  /** Fires on selection change. */
  onValueChange?: (value: string) => void;
  /** Optional heading above the cluster. */
  label?: React.ReactNode;
}

/** A plain action row (the default kind). */
export interface DropdownMenuActionItem {
  /** Row label. */
  label: React.ReactNode;
  /** Leading icon, auto-sized to the menu `size`. */
  leading?: React.ReactNode;
  /** Trailing node (icon/badge/kbd) — renders after `shortcut`. */
  trailing?: React.ReactNode;
  /** Trailing keyboard-shortcut hint (muted). */
  shortcut?: string;
  /** Tone; `destructive` renders error fg + error-soft highlight. @default "default" */
  variant?: DropdownMenuItemVariant;
  /** Disable the row. */
  disabled?: boolean;
  /** Click handler (the menu closes on click unless `closeOnClick={false}`). */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** Render the row as a link to this href. */
  href?: string;
  /** Keep the menu open after a click. @default false (closes) */
  closeOnClick?: boolean;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

export type DropdownMenuItem =
  DropdownMenuSeparatorItem | DropdownMenuGroupItem | DropdownMenuCheckboxItem | DropdownMenuRadioItem | DropdownMenuSubmenuItem | DropdownMenuActionItem;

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
  // Resting: error text on the neutral menu surface (fg-error / -600). Highlighted:
  // the row background flips to the error soft wash, so the text flips to the on-tint
  // token (utility-error-fg / -700) to stay ≥AA on that wash — same fg-follows-bg move
  // Button's destructive variants make on hover.
  destructive: "text-fg-error data-[highlighted]:bg-bg-error-soft data-[highlighted]:text-utility-error-fg",
};

const LABEL_SLOT = "min-w-0 flex-1 truncate text-left font-semibold";

// UUI addon: ml-1 + 4px extra right inset, text-xs @ 500, text-quaternary
// (gray-500) = our fg-subtle. tabular-nums is a visually inert house nicety.
const SHORTCUT_SLOT = "ml-1 shrink-0 pr-1 text-xs font-medium text-fg-subtle tabular-nums";

const GROUP_LABEL = "font-sans text-xs font-semibold text-fg-subtle select-none";

/** Leading-icon wrapper; resting-icon tone (`fg-quaternary`), error tone when destructive. */
function LeadingIcon({ children, size, destructive = false }: { children: React.ReactNode; size: DropdownMenuSize; destructive?: boolean }) {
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
/*  Row renderers (one per item kind) — internal, data-driven.                */
/* -------------------------------------------------------------------------- */

function ActionRow({ item, size }: { item: DropdownMenuActionItem; size: DropdownMenuSize }) {
  const { label, leading, trailing, shortcut, variant = "default", disabled, onClick, href, closeOnClick, className } = item;
  const destructive = variant === "destructive";
  return (
    <Menu.Item
      className={cn(ITEM_BASE, ITEM_VARIANT[variant], ITEM_SIZE[size], className)}
      disabled={disabled}
      closeOnClick={closeOnClick}
      onClick={onClick}
      render={href ? <a href={href} /> : undefined}
    >
      {leading ? (
        <LeadingIcon size={size} destructive={destructive}>
          {leading}
        </LeadingIcon>
      ) : null}
      <span className={LABEL_SLOT}>{label}</span>
      {shortcut ? <span className={SHORTCUT_SLOT}>{shortcut}</span> : null}
      {trailing ? <span className={cn("inline-flex shrink-0 items-center text-fg-quaternary", ICON_SIZE[size])}>{trailing}</span> : null}
    </Menu.Item>
  );
}

function CheckboxRow({ item, size }: { item: DropdownMenuCheckboxItem; size: DropdownMenuSize }) {
  const { label, leading, selectionIndicator = "checkmark", checked, defaultChecked, onCheckedChange, disabled, className } = item;
  // UUI places the selection marker LEADING when the row has no icon; an
  // occupied leading slot moves the marker trailing.
  const indicator =
    selectionIndicator === "checkbox" ? <CheckboxBoxIndicator trailing={leading != null} /> : <CheckmarkIndicator kind="checkbox" trailing={leading != null} />;
  return (
    <Menu.CheckboxItem
      className={cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], className)}
      checked={checked}
      defaultChecked={defaultChecked}
      disabled={disabled}
      onCheckedChange={onCheckedChange ? (next) => onCheckedChange(next) : undefined}
    >
      {leading ? <LeadingIcon size={size}>{leading}</LeadingIcon> : indicator}
      <span className={LABEL_SLOT}>{label}</span>
      {leading ? indicator : null}
    </Menu.CheckboxItem>
  );
}

function RadioCluster({ item, size }: { item: DropdownMenuRadioItem; size: DropdownMenuSize }) {
  const { options, value, defaultValue, onValueChange, label } = item;
  return (
    <Menu.RadioGroup
      className="flex flex-col"
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange ? (next: string) => onValueChange(next) : undefined}
    >
      {label ? <Menu.GroupLabel className={cn(GROUP_LABEL, LABEL_SIZE[size])}>{label}</Menu.GroupLabel> : null}
      {options.map((opt, i) => (
        <Menu.RadioItem key={i} value={opt.value} disabled={opt.disabled} className={cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], opt.className)}>
          {opt.leading ? <LeadingIcon size={size}>{opt.leading}</LeadingIcon> : <CheckmarkIndicator kind="radio" />}
          <span className={LABEL_SLOT}>{opt.label}</span>
          {opt.leading ? <CheckmarkIndicator kind="radio" trailing /> : null}
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  );
}

function GroupCluster({ item, size }: { item: DropdownMenuGroupItem; size: DropdownMenuSize }) {
  // flex-col so the rows' my-px rhythm never collapses inside the group box.
  return (
    <Menu.Group className="flex flex-col">
      <Menu.GroupLabel className={cn(GROUP_LABEL, LABEL_SIZE[size])}>{item.group}</Menu.GroupLabel>
      <ItemList items={item.items} size={size} />
    </Menu.Group>
  );
}

function SubmenuRow({ item, size }: { item: DropdownMenuSubmenuItem; size: DropdownMenuSize }) {
  const { label, leading, items, disabled, className } = item;
  return (
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger disabled={disabled} className={cn(ITEM_BASE, ITEM_VARIANT.default, "data-[popup-open]:bg-bg-subtle", ITEM_SIZE[size], className)}>
        {leading ? <LeadingIcon size={size}>{leading}</LeadingIcon> : null}
        <span className={LABEL_SLOT}>{label}</span>
        <span aria-hidden="true" className={cn("inline-flex shrink-0 text-fg-quaternary", ICON_SIZE[size])}>
          <ChevronRightIcon />
        </span>
      </Menu.SubmenuTrigger>
      {/* Submenus OVERLAP the parent popup by 6px, right/top-aligned (UUI). */}
      <MenuPopup items={items} size={size} side="right" align="start" inSub />
    </Menu.SubmenuRoot>
  );
}

/* -------------------------------------------------------------------------- */
/*  Recursive item list + popup shell                                          */
/* -------------------------------------------------------------------------- */

function ItemList({ items, size }: { items: DropdownMenuItem[]; size: DropdownMenuSize }) {
  return (
    <>
      {items.map((item, i) => {
        if ("separator" in item) return <Menu.Separator key={i} className="my-1 h-px w-full bg-border" />;
        if ("type" in item)
          return item.type === "checkbox" ? <CheckboxRow key={i} item={item} size={size} /> : <RadioCluster key={i} item={item} size={size} />;
        if ("group" in item) return <GroupCluster key={i} item={item} size={size} />;
        if ("items" in item) return <SubmenuRow key={i} item={item} size={size} />;
        return <ActionRow key={i} item={item} size={size} />;
      })}
    </>
  );
}

function MenuPopup({
  items,
  size,
  side,
  align = "start",
  className,
  inSub = false,
  header,
  footer,
}: {
  items: DropdownMenuItem[];
  size: DropdownMenuSize;
  side?: DropdownMenuSide;
  align?: DropdownMenuAlign;
  className?: string;
  inSub?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  // UUI offsets: root popovers sit 8px from the trigger; submenus OVERLAP the
  // parent popup by 6px, top-aligned.
  const resolvedSide = side ?? (inSub ? "right" : "bottom");
  const sideOffset = inSub ? -6 : 8;
  // A framed popup (header/footer) clips its pinned regions to the rounded corners.
  const framed = header != null || footer != null;

  return (
    <Menu.Portal>
      <Menu.Positioner side={resolvedSide} align={align} sideOffset={sideOffset} className="z-50 outline-none">
        <Menu.Popup
          className={cn(
            // UUI DropdownPopover: fixed 248px width, 8px corner + a translucent
            // inset hairline (border-secondary_alt) — not a solid gray border.
            "w-62 rounded-md bg-bg shadow-lg ring-1 ring-border-alt ring-inset",
            "font-sans text-fg outline-none",
            framed && "overflow-hidden",
            POPUP_MOTION,
            className
          )}
        >
          {/* Pinned header (e.g. a profile card) — stays put while the item list scrolls. */}
          {header != null ? <div className="border-b border-border p-3">{header}</div> : null}
          {/* Scroll + fade live on an inner viewport so the Popup's ring/shadow/motion
              aren't masked. flex-col so the rows' my-px margins never collapse. */}
          <PopupScrollViewport max="var(--available-height)" className="flex flex-col py-1">
            <ItemList items={items} size={size} />
          </PopupScrollViewport>
          {/* Pinned footer (e.g. an action button) — stays put below the item list. */}
          {footer != null ? <div className="border-t border-border p-3">{footer}</div> : null}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/*  DropdownMenu — flat, data-driven, no compound parts.                       */
/*                                                                             */
/*  Open it from a `trigger` (any element — compose a Button / ButtonUtility)  */
/*  OR control `open`. The whole menu is the `items` array; there is no        */
/*  `DropdownMenu.Item` etc. For a ⋮ overflow trigger, pass a composed         */
/*  `trigger={<ButtonUtility icon={<EllipsisVertical/>} title="…" />}`.        */
/* -------------------------------------------------------------------------- */

export interface DropdownMenuProps {
  /** The whole menu, as data (action / separator / group / submenu / checkbox / radio; recursive). */
  items: DropdownMenuItem[];
  /** Element that opens the menu (e.g. a `<Button>` / `<ButtonUtility>`), wired via Base UI's render. */
  trigger?: React.ReactElement;
  /** Density of every row. @default "md" */
  size?: DropdownMenuSize;
  /** Preferred placement against the trigger. @default "bottom" */
  side?: DropdownMenuSide;
  /** Alignment along the chosen side. @default "start" */
  align?: DropdownMenuAlign;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires when the open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Trap focus + lock background scroll while open. @default true */
  modal?: boolean;
  /** Pinned node above the item list (e.g. a profile card). Renders with a bottom hairline. */
  header?: React.ReactNode;
  /** Pinned node below the item list (e.g. an action button). Renders with a top hairline. */
  footer?: React.ReactNode;
  /** Layout/spacing overrides for the popup only (merged via `cn()`). */
  className?: string;
}

export function DropdownMenu(props: DropdownMenuProps) {
  const { items, trigger, size = "md", side, align, open, defaultOpen, onOpenChange, modal = true, header, footer, className } = props;

  return (
    <Menu.Root open={open} defaultOpen={defaultOpen} modal={modal} onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined}>
      {trigger ? <Menu.Trigger render={trigger} /> : null}
      <MenuPopup items={items} size={size} side={side} align={align} className={className} header={header} footer={footer} />
    </Menu.Root>
  );
}

DropdownMenu.displayName = "DropdownMenu";
