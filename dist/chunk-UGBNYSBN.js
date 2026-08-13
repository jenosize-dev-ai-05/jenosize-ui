import { DropdownMenu } from './chunk-ZD3MOLIB.js';
import { SKELETON_WIDTHS, Skeleton } from './chunk-LLPWQDF7.js';
import { ScrollView } from './chunk-SKJC2KYD.js';
import { Separator } from './chunk-7VLYQR4D.js';
import { useLinkElement, LinkOrButton } from './chunk-5AZKP4KZ.js';
import { ButtonUtility } from './chunk-AZ7DKRBY.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { Slot } from './chunk-52IFGFTL.js';
import { TooltipExport } from './chunk-KZP6B6B3.js';
import { PanelLeftIcon, ChevronRightIcon, ChevronDownIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-RJTVCA62.js';
import { devWarn } from './chunk-QDYE5LVT.js';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var SidebarContext = React.createContext(null);
function useSidebar() {
  const value = React.useContext(SidebarContext);
  if (!value) throw new Error("[jenosize-ui] `useSidebar()` must be called inside a <SidebarProvider>.");
  return value;
}
function useSidebarContext() {
  return React.useContext(SidebarContext);
}
var BREAKPOINT_QUERY = {
  sm: "(max-width: 639px)",
  md: "(max-width: 767px)",
  lg: "(max-width: 1023px)",
  xl: "(max-width: 1279px)"
};
function readStored(storageKey, fallback) {
  if (!storageKey || typeof window === "undefined") return fallback;
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === "true") return true;
    if (stored === "false") return false;
  } catch {
  }
  return fallback;
}
function SidebarProvider(props) {
  const { collapsed: controlled, defaultCollapsed = false, onCollapsedChange, storageKey, shortcut = true, collapseBelow, children } = props;
  const [uncontrolled, setUncontrolled] = React.useState(defaultCollapsed);
  const collapsed = controlled ?? uncontrolled;
  const collapsedRef = React.useRef(collapsed);
  collapsedRef.current = collapsed;
  const onChangeRef = React.useRef(onCollapsedChange);
  onChangeRef.current = onCollapsedChange;
  const imposedRef = React.useRef(false);
  const commit = React.useCallback(
    (next, remember) => {
      if (remember) imposedRef.current = false;
      if (controlled === void 0) setUncontrolled(next);
      if (remember && storageKey) {
        try {
          localStorage.setItem(storageKey, String(next));
        } catch {
        }
      }
      onChangeRef.current?.(next);
    },
    [controlled, storageKey]
  );
  const setCollapsed = React.useCallback((next) => commit(next, true), [commit]);
  const toggle = React.useCallback(() => commit(!collapsedRef.current, true), [commit]);
  useIsomorphicLayoutEffect(() => {
    if (controlled !== void 0 || !storageKey) return;
    const stored = readStored(storageKey, defaultCollapsed);
    setUncontrolled((current) => current === stored ? current : stored);
    collapsedRef.current = stored;
  }, [controlled, storageKey]);
  React.useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event) => {
      if (event.key.toLowerCase() !== "b" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      commit(!collapsedRef.current, true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcut, commit]);
  const applyViewport = React.useCallback(
    (matches) => {
      if (matches) {
        if (collapsedRef.current) return;
        imposedRef.current = true;
        commit(true, false);
      } else if (imposedRef.current) {
        imposedRef.current = false;
        commit(false, false);
      }
    },
    [commit]
  );
  useIsomorphicLayoutEffect(() => {
    if (!collapseBelow || typeof window === "undefined" || !globalThis.matchMedia) return;
    const query = globalThis.matchMedia(BREAKPOINT_QUERY[collapseBelow]);
    applyViewport(query.matches);
    const onChange = (event) => applyViewport(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [collapseBelow, applyViewport]);
  const value = React.useMemo(() => ({ collapsed, setCollapsed, toggle }), [collapsed, setCollapsed, toggle]);
  return /* @__PURE__ */ jsx(SidebarContext.Provider, { value, children });
}
SidebarProvider.displayName = "SidebarProvider";
function SidebarTrigger({ className }) {
  const { collapsed, toggle } = useSidebar();
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  return /* @__PURE__ */ jsx(
    ButtonUtility,
    {
      variant: "tertiary",
      icon: /* @__PURE__ */ jsx(PanelLeftIcon, {}),
      tooltip: label,
      "aria-label": label,
      "aria-expanded": !collapsed,
      onClick: toggle,
      className: cn(className)
    }
  );
}
SidebarTrigger.displayName = "SidebarTrigger";

// src/lib/nav.ts
var isNavSeparator = (item) => "separator" in item;
var isNavGroup = (item) => "group" in item;
function normalize(href) {
  const hashRoute = /#(\/.*)$/.exec(href);
  const raw = hashRoute?.[1] ?? href;
  const path = raw.split(/[?#]/, 1)[0] ?? raw;
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}
function linkMatches(activeHref, link) {
  if (!link.href) return false;
  const active = normalize(activeHref);
  const href = normalize(link.href);
  if (link.match === "exact") return active === href;
  return active === href || active.startsWith(`${href}/`);
}
var EMPTY = { current: null, trail: /* @__PURE__ */ new Set() };
function resolveActive(items, activeHref) {
  if (!activeHref) return EMPTY;
  let best = null;
  let bestTrail = [];
  let bestLength = -1;
  const consider = (link, ancestors) => {
    if (!linkMatches(activeHref, link)) return;
    const length = normalize(link.href ?? "").length;
    if (length > bestLength) {
      bestLength = length;
      best = link;
      bestTrail = ancestors;
    }
  };
  const walk = (link, ancestors) => {
    const children = link.items ?? [];
    if (children.length > 0) {
      const nested = [...ancestors, link];
      for (const child of children) walk(child, nested);
    }
    consider(link, ancestors);
  };
  for (const item of items) {
    if (isNavSeparator(item)) continue;
    if (isNavGroup(item)) {
      for (const link of item.items) walk(link, []);
      continue;
    }
    walk(item, []);
  }
  return { current: best, trail: new Set(bestTrail) };
}

// src/components/sidebar-navigation/labels.ts
var SIDEBAR_NAVIGATION_LABELS = {
  expand: "Expand sidebar",
  collapse: "Collapse sidebar"
};
var ROW_WRAP = "group/row relative flex items-center";
var ROW_BASE = "relative flex min-w-0 flex-1 cursor-pointer items-center rounded-lg p-2 text-left outline-focus-ring transition-colors duration-100 ease-linear select-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2";
var ROW_IDLE = "group-hover/row:bg-secondary";
var ROW_DISABLED = "cursor-not-allowed opacity-50";
var ROW_ACTIVE = {
  brand: "bg-brand-primary group-hover/row:bg-utility-brand-100",
  neutral: "bg-secondary group-hover/row:bg-tertiary"
};
var ROW_LABEL = "min-w-0 truncate text-sm font-medium";
var ROW_MAIN = "flex min-w-0 flex-1 items-center gap-2";
var TEXT_TRANSITION = "transition-colors duration-100 ease-linear";
var TEXT_IDLE = "text-secondary group-hover/row:text-secondary_hover";
var TEXT_ACTIVE = {
  brand: "font-semibold text-brand-secondary",
  neutral: "font-semibold text-secondary_hover"
};
var ICON_IDLE = "text-fg-quaternary group-hover/row:text-fg-quaternary_hover";
var ICON_ACTIVE = {
  brand: "text-brand-secondary",
  neutral: "text-fg-quaternary_hover"
};
var CHEVRON = "ml-3 size-4 shrink-0 transition-colors duration-200 ease-out";
var NEST = {
  // `border-strong`, not `border`: the trunk, the dot and the row's glyphs are one tone (`ICON_IDLE`),
  // and `border` is the hairline every CARD and divider in the library draws — a nesting guide that
  // shares it reads as a container edge rather than as part of the row.
  line: "ml-[1.125rem] border-l border-primary pl-[calc(0.5rem+1px)]",
  dot: "ml-7",
  none: "ml-7"
};
var GUIDE_DOT = "absolute top-1/2 left-4 size-1 -translate-y-1/2 rounded-full bg-current";
var GUIDE_DOT_ROW = "-ml-7 pl-9";
var ACTION_BUTTON = "absolute top-1/2 right-1 z-10 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md outline-focus-ring transition-[opacity,color,background-color] duration-100 ease-linear hover:bg-ghost-hover hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-1";
var ACTION_REVEAL = {
  hover: "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100",
  always: ""
};
function RowIcon({ node, tone, reserve }) {
  if (node == null) return reserve ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "mr-2 size-5 shrink-0" }) : null;
  return /* @__PURE__ */ jsx(Slot, { className: cn("mr-2 size-5 [&>svg]:size-5", TEXT_TRANSITION, tone), children: node });
}
function RowContent({ link, text, icon, reserve, dot }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    dot ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(GUIDE_DOT, TEXT_TRANSITION, icon) }) : null,
    /* @__PURE__ */ jsx(RowIcon, { node: link.leading, tone: icon, reserve }),
    /* @__PURE__ */ jsxs("span", { className: ROW_MAIN, children: [
      /* @__PURE__ */ jsx("span", { className: cn(ROW_LABEL, TEXT_TRANSITION, text), children: link.label }),
      link.trailing != null ? /* @__PURE__ */ jsx(Slot, { className: cn(TEXT_TRANSITION, text), children: link.trailing }) : null
    ] })
  ] });
}
function RowAction({ action, icon }) {
  const trigger = /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      "aria-label": action.label,
      onClick: action.items ? void 0 : action.onClick,
      className: cn(ACTION_BUTTON, icon, ACTION_REVEAL[action.reveal ?? "hover"]),
      children: /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "grid size-4 place-items-center [&>svg]:size-4", children: action.icon })
    }
  );
  if (action.items) return /* @__PURE__ */ jsx(DropdownMenu, { trigger, items: action.items, side: "right", align: "start" });
  return /* @__PURE__ */ jsx(TooltipExport, { content: action.label, side: "right", children: trigger });
}
function NavRow({ link, ctx, reserve, dot }) {
  const isCurrent = link === ctx.current;
  const navLink = useLinkElement(link.href);
  const className = cn(
    ROW_BASE,
    dot && GUIDE_DOT_ROW,
    isCurrent ? ROW_ACTIVE[ctx.accent] : ROW_IDLE,
    link.disabled && ROW_DISABLED,
    link.action && "pr-8",
    link.className
  );
  const icon = isCurrent ? ICON_ACTIVE[ctx.accent] : ICON_IDLE;
  const content = /* @__PURE__ */ jsx(RowContent, { link, reserve, dot, text: isCurrent ? TEXT_ACTIVE[ctx.accent] : TEXT_IDLE, icon });
  const handleClick = (event) => {
    ctx.onNavigate?.(link, event);
    link.onClick?.(event);
  };
  const row = link.disabled ? /* @__PURE__ */ jsx("span", { "aria-disabled": "true", className, children: content }) : /* @__PURE__ */ jsx(LinkOrButton, { render: link.render ?? navLink, className, ariaCurrent: isCurrent, onClick: handleClick, children: content });
  return /* @__PURE__ */ jsxs("div", { className: ROW_WRAP, children: [
    row,
    link.action && !link.disabled ? /* @__PURE__ */ jsx(RowAction, { action: link.action, icon }) : null
  ] });
}
function NavDisclosure({ link, ctx, reserve, dot }) {
  const contentId = React.useId();
  const children = link.items ?? [];
  const isCurrent = link === ctx.current;
  const inTrail = ctx.trail.has(link);
  const shouldOpen = isCurrent || inTrail;
  const [open, setOpen] = React.useState(shouldOpen || link.defaultOpen === true);
  React.useEffect(() => {
    if (shouldOpen) setOpen(true);
  }, [shouldOpen]);
  const standIn = isCurrent || inTrail && !open;
  const accented = standIn || inTrail;
  const text = accented ? TEXT_ACTIVE[ctx.accent] : TEXT_IDLE;
  const icon = accented ? ICON_ACTIVE[ctx.accent] : ICON_IDLE;
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsxs("div", { className: ROW_WRAP, children: [
      /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          "aria-expanded": open,
          "aria-controls": contentId,
          onClick: () => setOpen((value) => !value),
          className: cn(ROW_BASE, dot && GUIDE_DOT_ROW, standIn ? ROW_ACTIVE[ctx.accent] : ROW_IDLE, link.action && "pr-8", link.className),
          children: [
            /* @__PURE__ */ jsx(RowContent, { link, reserve, dot, text, icon }),
            /* @__PURE__ */ jsx(ChevronDownIcon, { className: cn(CHEVRON, icon, open && "-scale-y-100"), strokeWidth: 2.5 })
          ]
        }
      ),
      link.action ? /* @__PURE__ */ jsx(RowAction, { action: link.action, icon }) : null
    ] }),
    /* @__PURE__ */ jsx(
      "div",
      {
        id: contentId,
        className: cn("grid transition-[grid-template-rows,visibility] duration-200 ease-out", open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"),
        children: /* @__PURE__ */ jsx("div", { className: "overflow-hidden", children: /* @__PURE__ */ jsx(NavRows, { links: children, ctx, nested: true, className: NEST[ctx.guide] }) })
      }
    )
  ] });
}
function NavRows({ links, ctx, nested = false, className }) {
  const reserve = links.some((link) => link.leading != null);
  const dot = nested && ctx.guide === "dot";
  return /* @__PURE__ */ jsx("ul", { className: cn("flex flex-col", className), children: links.map((link) => /* @__PURE__ */ jsx("li", { className: "py-px", children: (link.items?.length ?? 0) > 0 ? /* @__PURE__ */ jsx(NavDisclosure, { link, ctx, reserve, dot }) : /* @__PURE__ */ jsx(NavRow, { link, ctx, reserve, dot }) }, link.label)) });
}
var RAIL_ROW = cn(
  "group/row relative flex size-9 cursor-pointer items-center justify-center rounded-lg",
  "outline-focus-ring transition-colors duration-100 ease-linear select-none",
  "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2"
);
var railClass = (link, current, accent) => cn(RAIL_ROW, current ? ROW_ACTIVE[accent] : ROW_IDLE, link.disabled && ROW_DISABLED, link.className);
function RailIcon({ link, current, accent }) {
  return /* @__PURE__ */ jsx(Slot, { className: cn("size-5 [&>svg]:size-5", TEXT_TRANSITION, current ? ICON_ACTIVE[accent] : ICON_IDLE), children: link.leading ?? /* @__PURE__ */ jsx("span", { className: "size-2 rounded-full bg-current" }) });
}
function railTrigger(link, current, accent) {
  return /* @__PURE__ */ jsxs("button", { type: "button", "aria-label": link.label, className: railClass(link, current, accent), children: [
    /* @__PURE__ */ jsx(RailIcon, { link, current, accent }),
    /* @__PURE__ */ jsx(
      ChevronRightIcon,
      {
        "aria-hidden": "true",
        className: cn("absolute top-1/2 right-0 size-2.5 -translate-y-1/2", TEXT_TRANSITION, current ? ICON_ACTIVE[accent] : ICON_IDLE),
        strokeWidth: 3
      }
    )
  ] });
}
function RailRow({ link, ctx }) {
  const current = link === ctx.current;
  const railLink = useLinkElement(link.href);
  const className = railClass(link, current, ctx.accent);
  const icon = /* @__PURE__ */ jsx(RailIcon, { link, current, accent: ctx.accent });
  const handleClick = (event) => {
    ctx.onNavigate?.(link, event);
    link.onClick?.(event);
  };
  const element = link.disabled ? (
    /* Shaped to match `NavRow`'s expanded branch exactly — same element, same one attribute — because
     * these two ARE one row at two widths and the defect was them disagreeing. The label rides an
     * `sr-only` span rather than `aria-label`: this row is icon-only, and a name set on a span with
     * no role is dropped by every screen reader, so the rail would go from wrongly-usable to
     * correctly-inert but nameless. (`link.label` is caller data, not authored copy.) */
    /* @__PURE__ */ jsxs("span", { "aria-disabled": "true", className, children: [
      icon,
      /* @__PURE__ */ jsx("span", { className: "sr-only", children: link.label })
    ] })
  ) : /* @__PURE__ */ jsx(LinkOrButton, { render: link.render ?? railLink, className, ariaCurrent: current, ariaLabel: link.label, onClick: handleClick, children: icon });
  return /* @__PURE__ */ jsx(TooltipExport, { content: link.label, side: "right", children: element });
}
function toMenuItems(links, ctx) {
  return links.map((child) => {
    const nested = child.items ?? [];
    if (nested.length > 0) {
      return {
        label: child.label,
        leading: child.leading,
        active: child === ctx.current || ctx.trail.has(child),
        items: toMenuItems(nested, ctx)
      };
    }
    return {
      label: child.label,
      href: child.href,
      // The per-item element, forwarded — this row is the SAME `NavLink` the expanded column renders
      // through `link.render ?? navLink`, so collapsing the rail must not downgrade it to the
      // provider's link. `DropdownMenuActionItem.render` exists for exactly this hand-off.
      render: child.render,
      leading: child.leading,
      trailing: child.trailing,
      active: child === ctx.current,
      disabled: child.disabled,
      onClick: (event) => {
        ctx.onNavigate?.(child, event);
        child.onClick?.(event);
      }
    };
  });
}
function RailNode({ link, ctx }) {
  const children = link.items ?? [];
  const current = link === ctx.current || ctx.trail.has(link);
  if (children.length > 0) {
    return /* @__PURE__ */ jsx(DropdownMenu, { trigger: railTrigger(link, current, ctx.accent), items: toMenuItems(children, ctx), side: "right", align: "start" });
  }
  return /* @__PURE__ */ jsx(RailRow, { link, ctx });
}
function RailRows({ links, ctx }) {
  return /* @__PURE__ */ jsx("ul", { className: "flex flex-col items-center gap-0.5", children: links.map((link) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(RailNode, { link, ctx }) }, link.label)) });
}
function NavSkeleton({ collapsed }) {
  return /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: cn("flex flex-col py-2", collapsed ? "items-center gap-2" : "gap-2 px-2"), children: SKELETON_WIDTHS.map((width) => /* @__PURE__ */ jsx(Skeleton, { className: cn("h-6", collapsed ? "w-6" : width) }, width)) });
}
var BRAND_ROW = "flex items-center gap-2 rounded-lg outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
function Brand({ brand, collapsed }) {
  const { logo, name, href, onClick } = brand;
  const interactive = href != null || onClick != null;
  const brandLink = useLinkElement(href);
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Slot, { className: "[&>svg]:size-8", children: logo }),
    !collapsed && name != null ? /* @__PURE__ */ jsx("span", { className: "truncate text-md font-semibold text-primary", children: name }) : null
  ] });
  if (!interactive) {
    return /* @__PURE__ */ jsx("div", { className: cn(BRAND_ROW, collapsed && "justify-center"), children: content });
  }
  const shared = {
    "aria-label": collapsed ? name : void 0,
    className: cn(BRAND_ROW, "cursor-pointer", collapsed && "justify-center")
  };
  return /* @__PURE__ */ jsx(LinkOrButton, { render: brandLink, className: shared.className, ariaLabel: shared["aria-label"], onClick, children: content });
}
function SidebarNavigation(props) {
  const {
    items,
    activeHref,
    onNavigate,
    accent = "brand",
    guide = "line",
    brand,
    header,
    footerItems,
    footer,
    toggle = false,
    loading = false,
    labels,
    className
  } = props;
  const ariaLabel = props["aria-label"] ?? "Main";
  const t = useLabels("sidebarNavigation", SIDEBAR_NAVIGATION_LABELS, labels);
  const sidebar = useSidebarContext();
  const collapsed = props.collapsed ?? sidebar?.collapsed ?? false;
  const pad = collapsed ? "px-3" : "px-4";
  const slot = (value) => typeof value === "function" ? value({ collapsed }) : value;
  if (toggle && !sidebar) devWarn("<SidebarNavigation toggle> renders nothing outside a <SidebarProvider> \u2014 there is no state for it to flip.");
  const { current, trail } = React.useMemo(
    () => resolveActive(footerItems && footerItems.length > 0 ? [...items, ...footerItems] : items, activeHref),
    [items, footerItems, activeHref]
  );
  const ctx = React.useMemo(() => ({ current, trail, accent, guide, onNavigate }), [current, trail, accent, guide, onNavigate]);
  const renderGroup = (group, key) => /* @__PURE__ */ jsxs("li", { children: [
    collapsed ? (
      // `render={<hr />}` because a thematic break in a document flow IS an `<hr>` — and a `<div>`
      // would be the wrong element for it. `w-6` beats the component's `w-full` through
      // tailwind-merge, since `className` lands last.
      /* @__PURE__ */ jsx(Separator, { render: /* @__PURE__ */ jsx("hr", {}), className: "mx-auto my-2 w-6" })
    ) : /* @__PURE__ */ jsx("div", { className: "px-2 pb-1", children: /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold text-fg-quaternary uppercase", children: group.group }) }),
    collapsed ? /* @__PURE__ */ jsx(RailRows, { links: group.items, ctx }) : /* @__PURE__ */ jsx(NavRows, { links: group.items, ctx, className: "pb-5" })
  ] }, key);
  return /* @__PURE__ */ jsxs(
    "nav",
    {
      "aria-label": ariaLabel,
      "aria-busy": loading || void 0,
      className: cn(
        "relative flex h-full flex-col bg-primary",
        // `shrink-0` because the width below is a DECLARED width, not a suggestion.
        // A sidebar is a flex child of the app shell, and the page beside it is a
        // flex item with the default `min-width: auto` — so one unbreakable token in
        // the page (a long path, a URL, a wide table) makes that sibling demand its
        // min-content width and quietly steals it from the nav. That reads as "the
        // menu got narrower when I opened a different page": rows shrink, labels
        // truncate earlier, and the column no longer matches the 280px design. The
        // nav must not pay for the page's content.
        "shrink-0",
        // The one animated dimension. Everything inside swaps structure at the same
        // moment (a rail row is a tooltip'd icon, not a squeezed row), so the width
        // carries the motion and the content lands where it settles.
        "transition-[width] duration-200 ease-out",
        // The seam against the page. Its sibling `HeaderNavigation` has always drawn one
        // (`DIVIDER`, there); this column drew none, so on a white page the nav and the content
        // were one undivided sheet. A `border-<side>` rather than a ring because this is ONE
        // structural edge between regions, not a box perimeter (`Drawer`'s `SIDE_EDGE` is the same
        // call). To drop it — a nav nested in a `<Drawer>`, which draws its own — pass
        // `className="border-r-0"`: tailwind-merge resolves both in the `border-w-r` group.
        "border-r border-secondary",
        // The EXPANDED width is the caller's to set — it is a function of THEIR labels, and
        // `className="w-60"` is the documented way to say so (layout only, merged via `cn()`).
        !collapsed && "w-70",
        className,
        // The COLLAPSED width is NOT, and that is why it is emitted AFTER `className` — the one
        // deliberate ordering asymmetry in this component. A rail is 36px of row plus the column's
        // own `px-3`; it is derived geometry, not a design number, and no reading of "make my
        // sidebar 240px wide" means "make the icon rail 240px wide". Emitted BEFORE `className` it
        // was silently clobbered: tailwind-merge resolves `w-16` and a caller's `w-60` in one group,
        // so an app that only ever talked about the EXPANDED column got a 240px rail with its icons
        // stranded in the middle of it — and `items-center` (still ours, still applied) is what made
        // that read as a layout bug rather than as the caller's own width coming back.
        collapsed && "w-16 items-center"
      ),
      children: [
        brand != null ? /* @__PURE__ */ jsx("div", { className: cn("shrink-0 overflow-hidden pt-5", header != null ? "pb-4" : "pb-2", pad, collapsed && "flex w-full justify-center"), children: /* @__PURE__ */ jsx(Brand, { brand, collapsed }) }) : null,
        header != null ? /* @__PURE__ */ jsx("div", { className: cn("shrink-0 pb-2", brand == null && "pt-5", pad, collapsed && "flex w-full justify-center overflow-hidden"), children: slot(header) }) : null,
        loading ? /* @__PURE__ */ jsx("div", { className: cn("min-h-0 flex-1", pad), children: /* @__PURE__ */ jsx(NavSkeleton, { collapsed }) }) : (
          // The gutter is the VIEWPORT's, not this box's — that is what puts the bar on the panel's
          // edge instead of 16px inside it.
          /* @__PURE__ */ jsx(ScrollView, { className: "min-h-0 flex-1", viewportClassName: cn("py-2", pad), children: /* @__PURE__ */ jsx("ul", { className: cn("flex flex-col", collapsed && "w-full items-center gap-0.5"), children: items.map((item, index) => {
            if (isNavSeparator(item)) {
              return /* @__PURE__ */ jsx("li", { className: cn("w-full", collapsed ? "py-2" : "px-0.5 py-2"), children: /* @__PURE__ */ jsx(Separator, { render: /* @__PURE__ */ jsx("hr", {}), texture: item.texture ?? "line", className: collapsed ? "mx-auto w-6" : "w-full" }) }, `separator-${index}`);
            }
            if (isNavGroup(item)) return renderGroup(item, `group-${index}`);
            return /* @__PURE__ */ jsx("li", { className: collapsed ? void 0 : "py-px", children: collapsed ? /* @__PURE__ */ jsx(RailNode, { link: item, ctx }) : /* @__PURE__ */ jsx(NavRows, { links: [item], ctx }) }, item.label);
          }) }) })
        ),
        footerItems != null && footerItems.length > 0 && !loading ? (
          // `max-h-[40%]` + its own scroll, because the two lists resolve their heights
          // BACKWARDS otherwise. `footerItems` is a bounded cluster (Support, Settings) and
          // asks for its full content height; the menu above is `min-h-0 flex-1`, which means
          // it will surrender ALL of its space rather than overflow. So an oversized pinned
          // cluster wins every pixel: at 50 rows the menu collapsed to a 16px scroll sliver
          // and the rows themselves ran ~1450px past the bottom of a 478px nav — visible in
          // any shell that doesn't clip, since the nav's own overflow is `visible`.
          // The cap makes it degrade the honest way round: the cluster keeps at most a
          // minority share and scrolls inside it, and the menu — the reason the column
          // exists — always keeps the rest. `min-h-0` so the cap can actually bite.
          /* @__PURE__ */ jsx(ScrollView, { className: "max-h-[40%] min-h-0 shrink-0", viewportClassName: cn("pt-2", pad, collapsed && "flex w-full justify-center"), children: collapsed ? /* @__PURE__ */ jsx(RailRows, { links: footerItems, ctx }) : /* @__PURE__ */ jsx(NavRows, { links: footerItems, ctx }) })
        ) : null,
        footer != null ? /* @__PURE__ */ jsx("div", { className: cn("mt-auto shrink-0 py-4", pad, collapsed && "flex w-full justify-center overflow-hidden"), children: slot(footer) }) : null,
        toggle && sidebar ? /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "aria-label": collapsed ? t.expand : t.collapse,
            "aria-expanded": !collapsed,
            onClick: sidebar.toggle,
            className: "group/handle absolute inset-y-0 right-0 z-20 flex w-3 cursor-pointer items-center justify-center outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
            children: /* @__PURE__ */ jsx(
              "span",
              {
                "aria-hidden": "true",
                className: "h-8 w-0.5 rounded-full bg-border-secondary transition-colors duration-100 ease-linear group-hover/handle:bg-brand-solid"
              }
            )
          }
        ) : null
      ]
    }
  );
}
SidebarNavigation.displayName = "SidebarNavigation";

export { SidebarNavigation, SidebarProvider, SidebarTrigger, linkMatches, resolveActive, useSidebar };
//# sourceMappingURL=chunk-UGBNYSBN.js.map
//# sourceMappingURL=chunk-UGBNYSBN.js.map