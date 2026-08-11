import { Menu } from "@base-ui/react/menu";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLinkElement } from "../../lib/link";
import { type PanelDividers } from "../../lib/panel";
import { RULE_WEIGHT, rulePaint, ruleEdge } from "../../lib/rule";
import { Slot } from "../../lib/slot";
import { CheckIcon, ChevronRightIcon } from "../icons/core";
import { POPUP_MOTION, POPUP_MOTION_HOST } from "../overlay/motion";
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
export interface DropdownMenuGroupItem<V extends string = string> {
  /**
   * Stable identity for this row, used as its React key.
   *
   * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
   * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
   * POSITION, so React reuses the instance that was there before and the state stays with the
   * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
   * and the wrong row reads as checked.
   *
   * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
   * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
   */
  id?: string;
  /** Group heading. */
  group: React.ReactNode;
  /** Rows in the cluster (any item kind, recursively). */
  items: readonly DropdownMenuItem<V>[];
}

/** A submenu row — presence of `items` (with a `label`) makes it a submenu. Recursive. */
export interface DropdownMenuSubmenuItem<V extends string = string> {
  /**
   * Stable identity for this row, used as its React key.
   *
   * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
   * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
   * POSITION, so React reuses the instance that was there before and the state stays with the
   * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
   * and the wrong row reads as checked.
   *
   * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
   * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
   */
  id?: string;
  /** Row label. */
  label: React.ReactNode;
  /** Nested menu (same item union → multi-level). */
  items: readonly DropdownMenuItem<V>[];
  /** Leading icon, auto-sized to the menu `size`. */
  leading?: React.ReactNode;
  /**
   * The branch that holds the current destination — takes the same brand mark as an
   * active action row, but no `aria-current`: it is a path, not a destination, and
   * only one element on a page may claim `aria-current`.
   */
  active?: boolean;
  /** Disable the row (dimmed, not openable). */
  disabled?: boolean;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/** A checkbox (toggle) row. */
export interface DropdownMenuCheckboxItem {
  type: "checkbox";
  /**
   * Stable identity for this row, used as its React key.
   *
   * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
   * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
   * POSITION, so React reuses the instance that was there before and the state stays with the
   * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
   * and the wrong row reads as checked.
   *
   * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
   * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
   */
  id?: string;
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

/** A radio cluster — single-select among `options`.
 *
 *  `V` is the union of radio values in the WHOLE menu, not just this cluster: `items` is one
 *  heterogeneous recursive array, so TypeScript infers a single `V` across every cluster in it and
 *  cannot give each cluster its own union without changing the authoring shape to a factory call
 *  (which AGENTS §11 rules out — `items` is plain data). The check that matters still lands: a
 *  `value` matching NO radio option anywhere in the menu is a compile error instead of a cluster
 *  that renders nothing selected. See `docs/type-safety-policy.md`. */
export interface DropdownMenuRadioItem<V extends string = string> {
  type: "radio";
  /**
   * Stable identity for this row, used as its React key.
   *
   * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
   * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
   * POSITION, so React reuses the instance that was there before and the state stays with the
   * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
   * and the wrong row reads as checked.
   *
   * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
   * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
   */
  id?: string;
  /** Value → single-select cluster of `options`. */
  options: ReadonlyArray<{
    /** Value this row selects. */
    value: V;
    /** Row label. */
    label: React.ReactNode;
    /** Optional leading icon (moves the checkmark trailing). */
    leading?: React.ReactNode;
    /** Disable the row. */
    disabled?: boolean;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
  }>;
  /** Controlled selected value — checked against the menu's radio options. */
  value?: NoInfer<V>;
  /** Uncontrolled initial value — checked the same way. */
  defaultValue?: NoInfer<V>;
  /** Fires on selection change. */
  onValueChange?: (value: V) => void;
  /** Optional heading above the cluster. */
  label?: React.ReactNode;
}

/** A plain action row (the default kind). */
export interface DropdownMenuActionItem {
  /**
   * Stable identity for this row, used as its React key.
   *
   * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
   * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
   * POSITION, so React reuses the instance that was there before and the state stays with the
   * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
   * and the wrong row reads as checked.
   *
   * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
   * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
   */
  id?: string;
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
  /**
   * This row is where you already are — renders the brand current-destination mark and
   * `aria-current="page"`. It is NOT selection (`type: "checkbox"` / `"radio"`), which
   * answers "what did you pick": this answers "which one are you on", the state a menu
   * used as navigation needs — a collapsed `<SidebarNavigation>` branch flies out as one of these.
   */
  active?: boolean;
  /** Disable the row. */
  disabled?: boolean;
  /** Click handler (the menu closes on click unless `closeOnClick={false}`). */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** Render the row as a link to this href. */
  href?: string;
  /**
   * Render the row as your own element — the router escape hatch, same shape and same name as
   * `NavLink.render`, `BreadcrumbItem.render` and `TabItem.render`. **Wins over {@link href}**, and
   * over the app-wide `link` on `<JenosizeUIProvider>`, because it is the more specific statement.
   *
   * It exists because the menu is not always the caller's own: a collapsed `<SidebarNavigation>`
   * branch flies out as one of these, and `toMenuItems` had nothing to forward a row's `render` INTO
   * — so a nav row carrying a hand-picked `<Link>` silently degraded to the provider's link (or a
   * bare anchor) the moment the rail collapsed. The two-layer promise ("per item wins") was true of
   * every site except the one where the row was built by us.
   */
  render?: React.ReactElement;
  /** Keep the menu open after a click. @default false (closes) */
  closeOnClick?: boolean;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

export type DropdownMenuItem<V extends string = string> =
  | DropdownMenuSeparatorItem
  | DropdownMenuGroupItem<V>
  | DropdownMenuCheckboxItem
  | DropdownMenuRadioItem<V>
  | DropdownMenuSubmenuItem<V>
  | DropdownMenuActionItem;

/* -------------------------------------------------------------------------- */
/*  Icons (fixed by design — no custom check/chevron slots).                  */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/*  Shared size maps                                                          */
/* -------------------------------------------------------------------------- */

const ITEM_SIZE: Record<DropdownMenuSize, string> = {
  sm: "px-2 py-1.5 gap-1.5 text-sm rounded-md",
  md: "px-2.5 py-2 gap-2 text-sm rounded-md",
  lg: "px-3 py-2.5 gap-2.5 text-md rounded-[10px]",
};

// Untitled UI menu icons at its single density are 16px @ 2.25px stroke (the
// Button-xs recipe); our house lg extrapolates to 20px. Sizing lives on the
// slot wrappers (not the row) so trailing dots/badges are never resized.
// DIRECT-child `[&>svg]`, never the blanket `[&_svg]` — AGENTS §4 and control-size.ts spell out
// why. `leading`/`trailing` receive a node the CALLER composed: a bare <svg> should auto-size, but
// an <Avatar>/<Badge>/<Indicator> owns its own size AND contains svgs of its own (Avatar's fallback
// user glyph, Indicator's check). A descendant rule reaches those too — and because Tailwind emits
// `[&_svg]:size-4` and `:size-5` adjacently, two equal-specificity descendant rules are decided by
// class-emission ORDER, not DOM proximity, so this outer rule beat the nested owner's own smaller
// one. The direct-child form sizes the caller's top-level glyph and stops there.
const ICON_SIZE: Record<DropdownMenuSize, string> = {
  sm: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  md: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  lg: "[&>svg]:size-5",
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
  "group relative mx-1.5 my-px flex cursor-pointer select-none items-center " +
  "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2 " +
  "transition duration-100 ease-linear " +
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50";

const ITEM_VARIANT: Record<DropdownMenuItemVariant, string> = {
  default: "text-secondary data-[highlighted]:bg-secondary data-[highlighted]:text-secondary_hover",
  // Resting: error text on the neutral menu surface (fg-error / -600). Highlighted:
  // the row background flips to the error soft wash, so the text flips to the on-tint
  // token (utility-error-fg / -700) to stay ≥AA on that wash — same fg-follows-bg move
  // Button's destructive variants make on hover.
  destructive: "text-error-primary data-[highlighted]:bg-error-primary data-[highlighted]:text-utility-red-700",
};

// The current-destination mark, for a menu doing navigation (a collapsed `<SidebarNavigation>`
// branch flies out as one of these). Applied AFTER `ITEM_VARIANT` so it wins the fill.
//
// Always BRAND, with no accent axis of its own — deliberately, even though SidebarNavigation's
// column has one: the menu's own hover/keyboard highlight already owns the neutral
// `bg-secondary` fill, so a neutral current row would be indistinguishable from the row
// the pointer happens to be over. Weight can't carry it either — every menu row is
// already `font-semibold` (`LABEL_SLOT`), which is exactly the signal the column spends
// on its current row.
//
// The highlighted state must restate BOTH properties: leaving either out drops the
// current row back to the neutral highlight the moment you point at it.
const ITEM_ACTIVE = "bg-brand-primary text-brand-secondary data-[highlighted]:bg-utility-brand-100 data-[highlighted]:text-brand-secondary";

// Tone of a row's glyphs — the leading slot, and the submenu chevron. A named union
// rather than a `destructive`/`active` boolean pair, because they answer one question.
const ICON_TONE = {
  default: "text-fg-quaternary",
  destructive: "text-error-primary",
  // The caret and the leading icon follow the ROW, never keeping a resting gray on a
  // row whose label has gone brand — that reads as a disabled control on the current row.
  active: "text-brand-secondary",
} as const;

type IconTone = keyof typeof ICON_TONE;

const LABEL_SLOT = "min-w-0 flex-1 truncate text-left font-semibold";

// UUI addon: ml-1 + 4px extra right inset, text-xs @ 500, text-quaternary
// (gray-500) = our fg-subtle. tabular-nums is a visually inert house nicety.
const SHORTCUT_SLOT = "ml-1 shrink-0 pr-1 text-xs font-medium text-quaternary tabular-nums";

const GROUP_LABEL = "text-xs font-semibold text-quaternary select-none";

/** Leading-slot wrapper for the item's caller-supplied node; resting-icon tone (`fg-quaternary`),
 *  error tone when destructive, brand on the current row. Adds no `aria-hidden` — the node owns
 *  its own semantics (`docs/slot-policy.md`); the row's own glyphs (checkmark, checkbox box)
 *  stay decorative. */
function LeadingIcon({ children, size, tone = "default" }: { children: React.ReactNode; size: DropdownMenuSize; tone?: IconTone }) {
  return <Slot className={cn(ICON_SIZE[size], ICON_TONE[tone])}>{children}</Slot>;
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
      className={cn("inline-flex shrink-0 text-brand-secondary opacity-0 transition-opacity data-[checked]:opacity-100 [&_svg]:size-4", trailing && "ml-1")}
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
        "relative inline-flex size-4 shrink-0 items-center justify-center rounded-sm bg-primary ring-1 ring-primary transition-colors duration-100 ease-linear ring-inset",
        "group-data-[checked]:bg-brand-solid group-data-[checked]:ring-brand-solid",
        trailing && "ml-1"
      )}
    >
      <CheckIcon className="size-3 text-fg-white opacity-0 transition-opacity group-data-[checked]:opacity-100" />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Row renderers (one per item kind) — internal, data-driven.                */
/* -------------------------------------------------------------------------- */

function ActionRow({ item, size }: { item: DropdownMenuActionItem; size: DropdownMenuSize }) {
  const { label, leading, trailing, shortcut, variant = "default", active, disabled, onClick, href, render, closeOnClick, className } = item;
  const tone: IconTone = variant === "destructive" ? "destructive" : active ? "active" : "default";
  /* No destination for a DISABLED row — an `<a>` has no disabled state at all, so dropping the
   * `href` is the only thing that makes it inert. Base UI's `useButton` preventDefaults the click,
   * which hid this: primary activation was blocked while the `href` stayed in the DOM, so right-click
   * → "Open link in new tab" / "Copy link address" still worked on an action the app had forbidden.
   * `<Table>` used to work around it per-caller by nulling the href before handing rows over; a nav
   * flyout did not, so one disabled row was inert in a table and live in a sidebar. */
  const link = useLinkElement(disabled ? undefined : href);
  /* Per item wins over the provider — and a DISABLED row takes neither, for the same reason it takes
   * no `href`: there is no element form of "a link you must not follow". */
  const element = disabled ? undefined : (render ?? link);
  return (
    <Menu.Item
      className={cn(ITEM_BASE, ITEM_VARIANT[variant], active && ITEM_ACTIVE, ITEM_SIZE[size], className)}
      // The row is a destination, so it says so the same way a `<SidebarNavigation>` row does —
      // rather than leaving the mark as colour only, which a screen reader never sees.
      aria-current={active ? "page" : undefined}
      disabled={disabled}
      closeOnClick={closeOnClick}
      onClick={onClick}
      render={element}
    >
      {leading ? (
        <LeadingIcon size={size} tone={tone}>
          {leading}
        </LeadingIcon>
      ) : null}
      <span className={LABEL_SLOT}>{label}</span>
      {shortcut ? <span className={SHORTCUT_SLOT}>{shortcut}</span> : null}
      {trailing ? <Slot className={cn("items-center text-fg-quaternary", ICON_SIZE[size])}>{trailing}</Slot> : null}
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
      {options.map((opt) => (
        <Menu.RadioItem
          key={opt.value}
          value={opt.value}
          disabled={opt.disabled}
          className={cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], opt.className)}
        >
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
  const { label, leading, items, active, disabled, className } = item;
  const tone: IconTone = active ? "active" : "default";
  return (
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger
        disabled={disabled}
        className={cn(
          ITEM_BASE,
          ITEM_VARIANT.default,
          // An open submenu takes the neutral highlight — unless it is the branch you
          // are IN, which keeps its brand mark the whole time it is open: the trail is
          // the only thing saying where the current row lives once it is a level down.
          active ? ITEM_ACTIVE : "data-[popup-open]:bg-secondary",
          ITEM_SIZE[size],
          className
        )}
      >
        {leading ? (
          <LeadingIcon size={size} tone={tone}>
            {leading}
          </LeadingIcon>
        ) : null}
        <span className={LABEL_SLOT}>{label}</span>
        <span aria-hidden="true" className={cn("inline-flex shrink-0", ICON_TONE[tone], ICON_SIZE[size])}>
          <ChevronRightIcon strokeWidth={2.25} />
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

/** The popup's visual box. ONE spelling, because it is now rendered by two branches — on
 *  `Menu.Popup` for a plain menu, and on a wrapper when pinned chrome means the box and the menu
 *  have to be different elements. UUI DropdownPopover: 8px corner + a translucent inset hairline
 *  (border-secondary_alt), not a solid gray border.
 *
 *  WIDTH — content-driven, the same rule `Select`/`Combobox` already ship. It replaces UUI's fixed
 *  248px, which was wrong in both directions at once: a three-row table row-actions menu had ~100px
 *  of dead air, and a label the popup had room for was ellipsized anyway. A menu that looked right
 *  at 248px was one carrying `shortcut`/`trailing` content — that is the DEMO being wide, not the
 *  width being correct, so there is deliberately no branch on whether items have a trailing slot.
 *    · `w-fit`     — shrink to the widest row. It survives the inner `PopupScrollViewport`: a scroll
 *                    container still reports its content's max-content width, and `LABEL_SLOT`'s
 *                    `flex-1 truncate` contributes the FULL single-line label through the
 *                    max-content flex fraction (base 0 × grow 1). Every other slot is `shrink-0`
 *                    already, so no row class changes — `Select.tsx` is the shipped proof.
 *    · `min-w-36`  — a 144px floor, matching `AvatarGroup`'s reveal popup so the two are one family.
 *                    `--anchor-width` (Select's floor) is useless here: a ⋮ `ButtonUtility` anchor
 *                    is 28px and an avatar trigger 40px.
 *
 *                    It was 192px, and that was too wide — set for the account menu, which turns out
 *                    not to use it (it sits at 240px on its own header's intrinsic width). MEASURED
 *                    natural widths, light theme, floor lifted: a Table row ⋮ 123px · "Options" 147 ·
 *                    the three "Actions for …" menus and "File" 156 · the AvatarGroup reveals 141–160.
 *                    So the floor was padding 5 of 8 sampled menus by 36–69px while the two menus that
 *                    are genuinely wide (219px, 249px) never touched it. Nothing measured lands
 *                    between 160 and 191, so 144 is a real gap rather than a split difference: it lets
 *                    everything from 144 up render at its true width and still stops a one-row menu
 *                    (~90px) becoming a sliver beside a 28px trigger — which is the only thing this
 *                    floor was ever for.
 *
 *                    NOT pixel-gated, and cannot be: the 80 baselines screenshot pages at REST and no
 *                    popup is open in any of them, so `test:visual` passes identically at any floor.
 *                    Re-measure rather than eyeball if this is ever revisited.
 *    · `max-w-…`   — `--available-width` comes free from `Menu.Positioner`'s `size` middleware (same
 *                    source as the `--available-height` cap below); the `min(var(…), Nrem)` clamp is
 *                    `Combobox`'s height idiom applied to width, and it is what still makes a long
 *                    label ellipsize. `max-width` beats `width`, so a caller who wants WIDER than
 *                    22rem passes `className="w-96 max-w-none"`.
 *  In a FRAMED popup the box is the wrapper, so `header`/`footer` now participate in the intrinsic
 *  width too — a caller node with unbounded text (a long email in an `AvatarLabelGroup` title, which
 *  truncates its subtitle but not its title) should pin a width, as the account-menu demo does. */
const POPUP_BOX = "w-fit max-w-[min(var(--available-width),22rem)] min-w-36 rounded-lg bg-primary shadow-lg ring-1 ring-secondary_alt ring-inset";

function ItemList({ items, size }: { items: readonly DropdownMenuItem[]; size: DropdownMenuSize }) {
  return (
    <>
      {items.map((item, i) => {
        // An `id` keys the row to the ITEM; without one it falls back to POSITION, which is what
        // let uncontrolled state outlive its row (see `id`'s doc on the item types). The two are
        // prefixed apart so a caller's `id` of `"0"` can never collide with an un-id'd sibling.
        const id = "separator" in item ? undefined : item.id;
        const key = id === undefined ? `ix:${i}` : `id:${id}`;
        // Base UI's `Menu.Separator`, NOT our `<Separator>`: `role="menu"` may own only menu items,
        // groups and separators, and this part is what mints the menu-scoped one. It takes the shared
        // PAINT (`src/lib/rule.ts`) so the rule matches every other rule in the library, which is the
        // half that was actually duplicated.
        if ("separator" in item) return <Menu.Separator key={key} className={cn("my-1 w-full", RULE_WEIGHT.line.y, rulePaint())} />;
        if ("type" in item)
          return item.type === "checkbox" ? <CheckboxRow key={key} item={item} size={size} /> : <RadioCluster key={key} item={item} size={size} />;
        if ("group" in item) return <GroupCluster key={key} item={item} size={size} />;
        if ("items" in item) return <SubmenuRow key={key} item={item} size={size} />;
        return <ActionRow key={key} item={item} size={size} />;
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
  dividers = "line",
}: {
  items: readonly DropdownMenuItem[];
  size: DropdownMenuSize;
  side?: DropdownMenuSide;
  align?: DropdownMenuAlign;
  className?: string;
  inSub?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  dividers?: PanelDividers;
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
        {framed ? (
          /* FRAMED: the BOX is a wrapper and `Menu.Popup` is only the menu.
           *
           * `Menu.Popup` carries `role="menu"`, and `role="menu"` may own only menu items, groups
           * and separators. With header/footer inside it, a `footer` holding a real control put a
           * focusable `<button>` in there — axe `aria-required-children`, "Element has children
           * which are not allowed: button", on the shipped account-menu demo. A screen reader in
           * menu mode has no way to reach it, because it is not a row.
           *
           * The header was tolerated (non-focusable text), so the fix is not "move the footer" — it
           * is that the BOX and the MENU are two different things and this conflated them. A popup
           * with pinned chrome is a container that HOLDS a menu. Base UI keeps every bit of the
           * behaviour it owns; only our own box moves out. */
          <div className={cn(POPUP_BOX, "overflow-hidden", POPUP_MOTION_HOST, className)}>
            {/* Pinned header (e.g. a profile card) — stays put while the item list scrolls. */}
            {header != null ? <div className={cn("p-3", ruleEdge(dividers, "bottom"))}>{header}</div> : null}
            <Menu.Popup className={cn("text-primary outline-none", POPUP_MOTION)}>
              {/* Scroll + fade live on an inner viewport so the box's ring/shadow aren't masked.
                  flex-col so the rows' my-px margins never collapse. */}
              <PopupScrollViewport max="var(--available-height)" className="flex flex-col py-1">
                <ItemList items={items} size={size} />
              </PopupScrollViewport>
            </Menu.Popup>
            {/* Pinned footer (e.g. an action button) — stays put below the item list, and OUTSIDE
                the menu, so a control here is a normal focusable element rather than an
                unreachable non-row inside `role="menu"`. */}
            {footer != null ? <div className={cn("p-3", ruleEdge(dividers, "top"))}>{footer}</div> : null}
          </div>
        ) : (
          <Menu.Popup className={cn(POPUP_BOX, "text-primary outline-none", POPUP_MOTION, className)}>
            <PopupScrollViewport max="var(--available-height)" className="flex flex-col py-1">
              <ItemList items={items} size={size} />
            </PopupScrollViewport>
          </Menu.Popup>
        )}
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

export interface DropdownMenuProps<V extends string = string> {
  /** The whole menu, as data (action / separator / group / submenu / checkbox / radio; recursive). */
  items: readonly DropdownMenuItem<V>[];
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
  /** Pinned node above the item list (e.g. a profile card). Renders with a bottom rule. */
  header?: React.ReactNode;
  /** Pinned node below the item list (e.g. an action button). Renders with a top rule. */
  footer?: React.ReactNode;
  /**
   * How the rules under `header` and above `footer` are drawn — the library-wide texture vocabulary
   * (`src/lib/rule.ts`), with `"none"` naming the off state. Same prop, same type and same default
   * spelling as `Card` / `Dialog` / `Drawer` / `Popover`, because it is the same band seam.
   *
   * Only ever visible when `header` or `footer` is set: with neither, the popup has no bands to
   * separate. The rule BETWEEN two menu items is a `{ separator: true }` item, not this.
   * @default "line"
   */
  dividers?: PanelDividers;
  /** Layout/spacing overrides for the popup only (merged via `cn()`). */
  className?: string;
}

export function DropdownMenu<V extends string = string>(props: DropdownMenuProps<V>) {
  const { items, trigger, size = "md", side, align, open, defaultOpen, onOpenChange, modal = true, header, footer, dividers, className } = props;

  return (
    <Menu.Root open={open} defaultOpen={defaultOpen} modal={modal} onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined}>
      {trigger ? <Menu.Trigger render={trigger} /> : null}
      {/* The renderer is value-agnostic — it only reads each row's shape — so the narrow `V` the
          caller's `items` carry is widened ONCE here at the internal boundary. */}
      <MenuPopup
        items={items as readonly DropdownMenuItem[]}
        size={size}
        side={side}
        align={align}
        className={className}
        header={header}
        footer={footer}
        dividers={dividers}
      />
    </Menu.Root>
  );
}

DropdownMenu.displayName = "DropdownMenu";
