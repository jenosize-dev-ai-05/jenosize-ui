import { Drawer } from './chunk-ZF362B2X.js';
import { resolveActive, SidebarNavigation, linkMatches } from './chunk-O24HHIQG.js';
import { Tabs } from './chunk-MVUNB43J.js';
import { ruleEdge } from './chunk-EVINS473.js';
import { useLinkElement, useLinkResolver, LinkOrButton } from './chunk-5AZKP4KZ.js';
import { ButtonUtility } from './chunk-MVF7FA4D.js';
import { Slot } from './chunk-52IFGFTL.js';
import { MenuIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZJIY642R.js';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

// src/components/header-navigation/labels.ts
var HEADER_NAVIGATION_LABELS = {
  /** The mobile drawer trigger's tooltip, which is also its accessible name. */
  openNavigation: "Open navigation",
  /** The brand lockup, which is a link with a logo inside and therefore no text of its own. */
  homepage: "Go to homepage"
};
var HEADER_BASE = "w-full bg-primary";
var TIER = "flex w-full items-center gap-4 px-4 md:px-6";
var TIER_1 = cn(TIER, "h-16");
var TIER_2 = cn(TIER, "h-16");
var TIER_2_TABS = "w-full px-4 md:px-6";
var STICKY = "sticky top-0 z-20";
var ROW_BASE = "flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm whitespace-nowrap outline-focus-ring transition-colors duration-100 ease-linear select-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2";
var ROW_IDLE = "font-medium text-secondary hover:bg-ghost-hover hover:text-secondary_hover";
var ROW_CURRENT = "bg-brand-primary font-semibold text-brand-secondary hover:bg-utility-brand-100";
var ROW_DISABLED = "cursor-not-allowed opacity-50";
var ROW_SLOT = "[&>svg]:size-5";
function NavRow({
  link,
  current,
  onNavigate
}) {
  const className = cn(ROW_BASE, current ? ROW_CURRENT : ROW_IDLE, link.disabled && ROW_DISABLED, link.className);
  const navLink = useLinkElement(link.href);
  const onClick = (event) => {
    if (link.disabled) {
      event.preventDefault();
      return;
    }
    onNavigate?.(link, event);
    link.onClick?.(event);
  };
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    link.leading != null ? /* @__PURE__ */ jsx(Slot, { className: ROW_SLOT, children: link.leading }) : null,
    /* @__PURE__ */ jsx("span", { className: "truncate", children: link.label }),
    link.trailing != null ? /* @__PURE__ */ jsx(Slot, { className: ROW_SLOT, children: link.trailing }) : null
  ] });
  if (link.disabled) {
    return /* @__PURE__ */ jsx("button", { type: "button", disabled: true, "aria-current": current ? "page" : void 0, onClick, className, children: content });
  }
  return /* @__PURE__ */ jsx(LinkOrButton, { render: link.render ?? navLink, className, ariaCurrent: current, onClick, children: content });
}
function NavRowList({
  links,
  activeHref,
  currentHref,
  onNavigate,
  ariaLabel,
  className
}) {
  return /* @__PURE__ */ jsx("nav", { "aria-label": ariaLabel, className, children: /* @__PURE__ */ jsx("ul", { className: "scrollbar-none flex items-center gap-0.5 overflow-x-auto", children: links.map((link) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
    NavRow,
    {
      link,
      current: link.href != null && (link.href === currentHref || activeHref != null && linkMatches(activeHref, link)),
      onNavigate
    }
  ) }, link.label)) }) });
}
function HeaderNavigation(props) {
  const {
    items,
    activeHref,
    onNavigate,
    logo,
    logoHref,
    actions,
    secondary = "buttons",
    subItems,
    secondaryActions,
    align = "start",
    dividers = "line",
    sticky = false,
    mobile = "sheet",
    labels,
    className
  } = props;
  const ariaLabel = props["aria-label"] ?? "Main";
  const t = useLabels("headerNavigation", HEADER_NAVIGATION_LABELS, labels);
  const brandLink = useLinkElement(logoHref);
  const { current, trail } = resolveActive(items, activeHref);
  const activeTop = current && items.includes(current) ? current : items.find((item) => trail.has(item)) ?? null;
  const tier2 = subItems ?? activeTop?.items ?? [];
  const showTier2 = secondary !== "none" && tier2.length > 0;
  const tier2Label = subItems ? "Secondary" : activeTop?.label ?? "Secondary";
  const currentHref = current?.href ?? null;
  const resolveTabLink = useLinkResolver();
  const tabItems = tier2.map((link) => {
    const element = link.disabled ? void 0 : link.render ?? resolveTabLink(link.href) ?? /* @__PURE__ */ jsx("button", { type: "button" });
    return {
      value: link.href ?? link.label,
      label: link.label,
      leading: link.leading,
      trailing: link.trailing,
      disabled: link.disabled,
      render: element == null ? void 0 : React.cloneElement(element, {
        /* `aria-selected` says which tab is SHOWING; only `aria-current` says "this is the page
         * you are on". A route-backed strip owes both, and colour alone says neither. */
        "aria-current": link.href != null && link.href === currentHref ? "page" : void 0,
        /* The REAL event, from the element the user actually pressed. `onValueChange` hands
         * back a native `Event`, which is why the old call site faked a
         * `{} as React.MouseEvent` — so a caller following the documented interception
         * pattern got `TypeError: event.preventDefault is not a function`. And nothing here
         * needs to re-check `defaultPrevented`: the navigation IS the anchor's default action,
         * so `preventDefault()` stops it by definition. */
        onClick: (event) => {
          onNavigate?.(link, event);
          link.onClick?.(event);
        }
      })
    };
  });
  const activeTabValue = tabItems.find((tab) => tab.value === currentHref)?.value;
  return /* @__PURE__ */ jsxs(
    "header",
    {
      className: cn(
        HEADER_BASE,
        ruleEdge(dividers, "bottom"),
        sticky && STICKY,
        // Tier 1's height, handed to a pinned `Tabs` strip so it docks BELOW the bar instead of at
        // the viewport's top edge. Set here because only the header knows its own height — which
        // is the whole reason that var exists rather than a prop.
        sticky && showTier2 && secondary === "tabs" && "[--tabs-sticky-top:4rem]",
        className
      ),
      children: [
        /* @__PURE__ */ jsxs("div", { className: TIER_1, children: [
          mobile === "sheet" ? (
            // Below `lg` the chip row cannot fit, so the same items go into a sheet. Drawer owns the
            // open state through its `trigger`; this component adds none of its own.
            /* @__PURE__ */ jsx("div", { className: "lg:hidden", children: /* @__PURE__ */ jsx(
              Drawer,
              {
                side: "left",
                size: "sm",
                "aria-label": ariaLabel,
                trigger: /* @__PURE__ */ jsx(ButtonUtility, { variant: "tertiary", size: "sm", icon: /* @__PURE__ */ jsx(MenuIcon, {}), tooltip: t.openNavigation, tooltipSide: "bottom" }),
                children: /* @__PURE__ */ jsx(SidebarNavigation, { items, activeHref, onNavigate, "aria-label": ariaLabel })
              }
            ) })
          ) : null,
          logo != null ? /* @__PURE__ */ jsx("div", { className: cn("flex shrink-0 items-center", align === "center" && "flex-1"), children: logoHref ? /* @__PURE__ */ jsx(
            LinkOrButton,
            {
              render: brandLink,
              ariaLabel: t.homepage,
              className: "flex items-center rounded-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
              children: logo
            }
          ) : logo }) : null,
          /* @__PURE__ */ jsx(
            NavRowList,
            {
              links: items,
              activeHref,
              currentHref,
              onNavigate,
              ariaLabel,
              className: cn("hidden min-w-0 lg:block", align === "center" && "lg:flex lg:justify-center")
            }
          ),
          actions != null ? /* @__PURE__ */ jsx("div", { className: cn("flex shrink-0 items-center gap-2", align === "center" ? "flex-1 justify-end" : "ml-auto"), children: actions }) : align === "center" ? (
            // Keeps a centered nav centred when there are no actions to balance the logo.
            /* @__PURE__ */ jsx("div", { className: "flex-1" })
          ) : null
        ] }),
        showTier2 ? secondary === "tabs" ? /* @__PURE__ */ jsx("div", { className: TIER_2_TABS, children: /* @__PURE__ */ jsx(Tabs, { "aria-label": tier2Label, size: "sm", sticky, items: tabItems, value: activeTabValue, className: "w-full" }) }) : /* @__PURE__ */ jsxs("div", { className: cn(TIER_2, ruleEdge(dividers, "top")), children: [
          /* @__PURE__ */ jsx(
            NavRowList,
            {
              links: tier2,
              activeHref,
              currentHref,
              onNavigate,
              ariaLabel: tier2Label,
              className: "hidden min-w-0 lg:block"
            }
          ),
          secondaryActions != null ? /* @__PURE__ */ jsx("div", { className: "ml-auto hidden shrink-0 items-center gap-2 lg:flex", children: secondaryActions }) : null
        ] }) : null
      ]
    }
  );
}
HeaderNavigation.displayName = "HeaderNavigation";

export { HeaderNavigation };
//# sourceMappingURL=chunk-5SGF47TZ.js.map
//# sourceMappingURL=chunk-5SGF47TZ.js.map