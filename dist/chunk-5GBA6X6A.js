import { ruleEdge, RULE_WEIGHT, rulePaint } from './chunk-EVINS473.js';
import { PopupScrollViewport } from './chunk-GWYDOZGQ.js';
import { useLinkElement } from './chunk-5AZKP4KZ.js';
import { Slot } from './chunk-52IFGFTL.js';
import { POPUP_MOTION, POPUP_MOTION_HOST } from './chunk-O4GRKO3I.js';
import { ChevronRightIcon, CheckIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { Menu } from '@base-ui/react/menu';
import 'react';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';

var ITEM_SIZE = {
  sm: "px-2 py-1.5 gap-1.5 text-sm rounded-md",
  md: "px-2.5 py-2 gap-2 text-sm rounded-md",
  lg: "px-3 py-2.5 gap-2.5 text-md rounded-[10px]"
};
var ICON_SIZE = {
  sm: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  md: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  lg: "[&>svg]:size-5"
};
var LABEL_SIZE = {
  sm: "px-3.5 py-1",
  md: "px-4 py-1.5",
  lg: "px-4.5 py-1.5"
};
var ITEM_BASE = "group relative mx-1.5 my-px flex cursor-pointer select-none items-center outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2 transition duration-100 ease-linear data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50";
var ITEM_VARIANT = {
  default: "text-secondary data-[highlighted]:bg-secondary data-[highlighted]:text-secondary_hover",
  // Resting: error text on the neutral menu surface (fg-error / -600). Highlighted:
  // the row background flips to the error soft wash, so the text flips to the on-tint
  // token (utility-error-fg / -700) to stay ≥AA on that wash — same fg-follows-bg move
  // Button's destructive variants make on hover.
  destructive: "text-error-primary data-[highlighted]:bg-error-primary data-[highlighted]:text-utility-red-700"
};
var ITEM_ACTIVE = "bg-brand-primary text-brand-secondary data-[highlighted]:bg-utility-brand-100 data-[highlighted]:text-brand-secondary";
var ICON_TONE = {
  default: "text-fg-quaternary",
  destructive: "text-error-primary",
  // The caret and the leading icon follow the ROW, never keeping a resting gray on a
  // row whose label has gone brand — that reads as a disabled control on the current row.
  active: "text-brand-secondary"
};
var LABEL_SLOT = "min-w-0 flex-1 truncate text-left font-semibold";
var SHORTCUT_SLOT = "ml-1 shrink-0 pr-1 text-xs font-medium text-quaternary tabular-nums";
var GROUP_LABEL = "text-xs font-semibold text-quaternary select-none";
function LeadingIcon({ children, size, tone = "default" }) {
  return /* @__PURE__ */ jsx(Slot, { className: cn(ICON_SIZE[size], ICON_TONE[tone]), children });
}
function CheckmarkIndicator({ kind, trailing = false }) {
  const Indicator = kind === "checkbox" ? Menu.CheckboxItemIndicator : Menu.RadioItemIndicator;
  return /* @__PURE__ */ jsx(
    Indicator,
    {
      keepMounted: true,
      "aria-hidden": "true",
      className: cn("inline-flex shrink-0 text-brand-secondary opacity-0 transition-opacity data-[checked]:opacity-100 [&_svg]:size-4", trailing && "ml-1"),
      children: /* @__PURE__ */ jsx(CheckIcon, { strokeWidth: 2.25 })
    }
  );
}
function CheckboxBoxIndicator({ trailing = false }) {
  return /* @__PURE__ */ jsx(
    "span",
    {
      "aria-hidden": "true",
      className: cn(
        "relative inline-flex size-4 shrink-0 items-center justify-center rounded-sm bg-primary ring-1 ring-primary transition-colors duration-100 ease-linear ring-inset",
        "group-data-[checked]:bg-brand-solid group-data-[checked]:ring-brand-solid",
        trailing && "ml-1"
      ),
      children: /* @__PURE__ */ jsx(CheckIcon, { className: "size-3 text-fg-white opacity-0 transition-opacity group-data-[checked]:opacity-100" })
    }
  );
}
function ActionRow({ item, size }) {
  const { label, leading, trailing, shortcut, variant = "default", active, disabled, onClick, href, render, closeOnClick, className } = item;
  const tone = variant === "destructive" ? "destructive" : active ? "active" : "default";
  const link = useLinkElement(disabled ? void 0 : href);
  const element = disabled ? void 0 : render ?? link;
  return /* @__PURE__ */ jsxs(
    Menu.Item,
    {
      className: cn(ITEM_BASE, ITEM_VARIANT[variant], active && ITEM_ACTIVE, ITEM_SIZE[size], className),
      "aria-current": active ? "page" : void 0,
      disabled,
      closeOnClick,
      onClick,
      render: element,
      children: [
        leading ? /* @__PURE__ */ jsx(LeadingIcon, { size, tone, children: leading }) : null,
        /* @__PURE__ */ jsx("span", { className: LABEL_SLOT, children: label }),
        shortcut ? /* @__PURE__ */ jsx("span", { className: SHORTCUT_SLOT, children: shortcut }) : null,
        trailing ? /* @__PURE__ */ jsx(Slot, { className: cn("items-center text-fg-quaternary", ICON_SIZE[size]), children: trailing }) : null
      ]
    }
  );
}
function CheckboxRow({ item, size }) {
  const { label, leading, selectionIndicator = "checkmark", checked, defaultChecked, onCheckedChange, disabled, className } = item;
  const indicator = selectionIndicator === "checkbox" ? /* @__PURE__ */ jsx(CheckboxBoxIndicator, { trailing: leading != null }) : /* @__PURE__ */ jsx(CheckmarkIndicator, { kind: "checkbox", trailing: leading != null });
  return /* @__PURE__ */ jsxs(
    Menu.CheckboxItem,
    {
      className: cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], className),
      checked,
      defaultChecked,
      disabled,
      onCheckedChange: onCheckedChange ? (next) => onCheckedChange(next) : void 0,
      children: [
        leading ? /* @__PURE__ */ jsx(LeadingIcon, { size, children: leading }) : indicator,
        /* @__PURE__ */ jsx("span", { className: LABEL_SLOT, children: label }),
        leading ? indicator : null
      ]
    }
  );
}
function RadioCluster({ item, size }) {
  const { options, value, defaultValue, onValueChange, label } = item;
  return /* @__PURE__ */ jsxs(
    Menu.RadioGroup,
    {
      className: "flex flex-col",
      value,
      defaultValue,
      onValueChange: onValueChange ? (next) => onValueChange(next) : void 0,
      children: [
        label ? /* @__PURE__ */ jsx(Menu.GroupLabel, { className: cn(GROUP_LABEL, LABEL_SIZE[size]), children: label }) : null,
        options.map((opt) => /* @__PURE__ */ jsxs(
          Menu.RadioItem,
          {
            value: opt.value,
            disabled: opt.disabled,
            className: cn(ITEM_BASE, ITEM_VARIANT.default, ITEM_SIZE[size], opt.className),
            children: [
              opt.leading ? /* @__PURE__ */ jsx(LeadingIcon, { size, children: opt.leading }) : /* @__PURE__ */ jsx(CheckmarkIndicator, { kind: "radio" }),
              /* @__PURE__ */ jsx("span", { className: LABEL_SLOT, children: opt.label }),
              opt.leading ? /* @__PURE__ */ jsx(CheckmarkIndicator, { kind: "radio", trailing: true }) : null
            ]
          },
          opt.value
        ))
      ]
    }
  );
}
function GroupCluster({ item, size }) {
  return /* @__PURE__ */ jsxs(Menu.Group, { className: "flex flex-col", children: [
    /* @__PURE__ */ jsx(Menu.GroupLabel, { className: cn(GROUP_LABEL, LABEL_SIZE[size]), children: item.group }),
    /* @__PURE__ */ jsx(ItemList, { items: item.items, size })
  ] });
}
function SubmenuRow({ item, size }) {
  const { label, leading, items, active, disabled, className } = item;
  const tone = active ? "active" : "default";
  return /* @__PURE__ */ jsxs(Menu.SubmenuRoot, { children: [
    /* @__PURE__ */ jsxs(
      Menu.SubmenuTrigger,
      {
        disabled,
        className: cn(
          ITEM_BASE,
          ITEM_VARIANT.default,
          // An open submenu takes the neutral highlight — unless it is the branch you
          // are IN, which keeps its brand mark the whole time it is open: the trail is
          // the only thing saying where the current row lives once it is a level down.
          active ? ITEM_ACTIVE : "data-[popup-open]:bg-secondary",
          ITEM_SIZE[size],
          className
        ),
        children: [
          leading ? /* @__PURE__ */ jsx(LeadingIcon, { size, tone, children: leading }) : null,
          /* @__PURE__ */ jsx("span", { className: LABEL_SLOT, children: label }),
          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex shrink-0", ICON_TONE[tone], ICON_SIZE[size]), children: /* @__PURE__ */ jsx(ChevronRightIcon, { strokeWidth: 2.25 }) })
        ]
      }
    ),
    /* @__PURE__ */ jsx(MenuPopup, { items, size, side: "right", align: "start", inSub: true })
  ] });
}
var POPUP_BOX = "w-fit max-w-[min(var(--available-width),22rem)] min-w-36 rounded-lg bg-primary shadow-lg ring-1 ring-secondary_alt ring-inset";
function ItemList({ items, size }) {
  return /* @__PURE__ */ jsx(Fragment, { children: items.map((item, i) => {
    const id = "separator" in item ? void 0 : item.id;
    const key = id === void 0 ? `ix:${i}` : `id:${id}`;
    if ("separator" in item) return /* @__PURE__ */ jsx(Menu.Separator, { className: cn("my-1 w-full", RULE_WEIGHT.line.y, rulePaint()) }, key);
    if ("type" in item)
      return item.type === "checkbox" ? /* @__PURE__ */ jsx(CheckboxRow, { item, size }, key) : /* @__PURE__ */ jsx(RadioCluster, { item, size }, key);
    if ("group" in item) return /* @__PURE__ */ jsx(GroupCluster, { item, size }, key);
    if ("items" in item) return /* @__PURE__ */ jsx(SubmenuRow, { item, size }, key);
    return /* @__PURE__ */ jsx(ActionRow, { item, size }, key);
  }) });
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
  dividers = "line"
}) {
  const resolvedSide = side ?? (inSub ? "right" : "bottom");
  const sideOffset = inSub ? -6 : 8;
  const framed = header != null || footer != null;
  return /* @__PURE__ */ jsx(Menu.Portal, { children: /* @__PURE__ */ jsx(Menu.Positioner, { side: resolvedSide, align, sideOffset, className: "z-50 outline-none", children: framed ? (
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
    /* @__PURE__ */ jsxs("div", { className: cn(POPUP_BOX, "overflow-hidden", POPUP_MOTION_HOST, className), children: [
      header != null ? /* @__PURE__ */ jsx("div", { className: cn("p-3", ruleEdge(dividers, "bottom")), children: header }) : null,
      /* @__PURE__ */ jsx(Menu.Popup, { className: cn("text-primary outline-none", POPUP_MOTION), children: /* @__PURE__ */ jsx(PopupScrollViewport, { max: "var(--available-height)", className: "flex flex-col py-1", children: /* @__PURE__ */ jsx(ItemList, { items, size }) }) }),
      footer != null ? /* @__PURE__ */ jsx("div", { className: cn("p-3", ruleEdge(dividers, "top")), children: footer }) : null
    ] })
  ) : /* @__PURE__ */ jsx(Menu.Popup, { className: cn(POPUP_BOX, "text-primary outline-none", POPUP_MOTION, className), children: /* @__PURE__ */ jsx(PopupScrollViewport, { max: "var(--available-height)", className: "flex flex-col py-1", children: /* @__PURE__ */ jsx(ItemList, { items, size }) }) }) }) });
}
function DropdownMenu(props) {
  const { items, trigger, size = "md", side, align, open, defaultOpen, onOpenChange, modal = true, header, footer, dividers, className } = props;
  return /* @__PURE__ */ jsxs(Menu.Root, { open, defaultOpen, modal, onOpenChange: onOpenChange ? (next) => onOpenChange(next) : void 0, children: [
    trigger ? /* @__PURE__ */ jsx(Menu.Trigger, { render: trigger }) : null,
    /* @__PURE__ */ jsx(
      MenuPopup,
      {
        items,
        size,
        side,
        align,
        className,
        header,
        footer,
        dividers
      }
    )
  ] });
}
DropdownMenu.displayName = "DropdownMenu";

export { DropdownMenu };
//# sourceMappingURL=chunk-5GBA6X6A.js.map
//# sourceMappingURL=chunk-5GBA6X6A.js.map