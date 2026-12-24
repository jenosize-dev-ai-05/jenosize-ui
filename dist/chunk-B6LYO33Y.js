import { useLinkElement } from './chunk-5AZKP4KZ.js';
import { Slot } from './chunk-52IFGFTL.js';
import { ChevronRightIcon, SlashIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnPositiveInt, devWarn } from './chunk-SF3HCW4G.js';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

// src/components/breadcrumb/labels.ts
var BREADCRUMB_LABELS = {
  /** The "…" trigger. The English default owns its own `count === 1` branch — a language with a
   *  different plural rule owns the whole function, which is why this is not a string. */
  showHidden: (ctx) => `Show ${ctx.count} hidden breadcrumb${ctx.count === 1 ? "" : "s"}`
};
var NAV = "min-w-0";
var OL_BASE = "flex items-center";
var OL_GAP = {
  text: "gap-1.5 md:gap-2",
  button: "gap-0.5 md:gap-1"
};
var OL_BORDERED = "border-y border-secondary py-2 px-2";
var LI_BASE = "flex items-center";
var CRUMB_BASE = "group inline-flex min-w-0 items-center justify-center gap-1 rounded-md text-sm font-semibold whitespace-nowrap outline-focus-ring transition-colors duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2";
var CRUMB_VARIANT = {
  text: "",
  button: "p-1"
};
var CRUMB_LINK = {
  text: "cursor-pointer text-tertiary hover:text-secondary",
  button: "cursor-pointer text-tertiary hover:bg-secondary hover:text-secondary"
};
var CRUMB_CURRENT = {
  text: "text-brand-secondary",
  button: "bg-secondary text-primary"
};
var LABEL_TRUNCATE = "truncate";
var ELLIPSIS = "text-md font-normal";
var SLOT_ICON = "[&>svg]:size-5 [&>svg]:text-quaternary group-hover:[&>svg]:text-tertiary";
var DIVIDER = "inline-flex shrink-0 text-fg-quaternary";
var DIVIDER_ICON = "size-4";
function Divider({ divider }) {
  return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: DIVIDER, children: divider === "chevron" ? /* @__PURE__ */ jsx(ChevronRightIcon, { className: DIVIDER_ICON, strokeWidth: 2.25 }) : /* @__PURE__ */ jsx(SlashIcon, { className: DIVIDER_ICON }) });
}
function CrumbContent({ item, truncate }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    item.leading != null ? /* @__PURE__ */ jsx(Slot, { className: SLOT_ICON, children: item.leading }) : null,
    item.label != null ? /* @__PURE__ */ jsx("span", { className: truncate ? LABEL_TRUNCATE : void 0, children: item.label }) : null,
    item.trailing != null ? /* @__PURE__ */ jsx(Slot, { className: SLOT_ICON, children: item.trailing }) : null
  ] });
}
function Crumb({ item, variant }) {
  const { href, render, onClick, ariaLabel, className } = item;
  const link = useLinkElement(href);
  return useRender({
    defaultTagName: "button",
    // The item's own `render` still wins — it is the more specific statement than the provider's
    // app-wide `link`, which is what `useLinkElement` reads.
    render: render ?? link,
    // A crumb takes no `...rest` (its whole API is the item fields), so there is nothing to
    // merge — unlike Button, which merges its computed props over the caller's spread.
    props: {
      className: cn(CRUMB_BASE, CRUMB_VARIANT[variant], CRUMB_LINK[variant], className),
      children: /* @__PURE__ */ jsx(CrumbContent, { item }),
      onClick,
      "aria-label": ariaLabel,
      // `type` belongs only on the default <button> form — putting it in the shared object
      // would leak a bogus attribute onto a caller's <a> or router <Link>.
      ...href == null && render == null && { type: "button" }
    }
  });
}
var MIN_MAX_ITEMS = 3;
function collapse(items, maxItems) {
  const current = items.at(-1);
  const rest = items.slice(0, -1);
  if (maxItems == null || items.length <= maxItems) return { lead: rest, hidden: [], current };
  const keep = Math.max(1, maxItems - 2);
  return { lead: rest.slice(0, keep), hidden: rest.slice(keep), current };
}
function Breadcrumb(props) {
  const { items, variant = "text", divider = "chevron", bordered = false, maxItems, labels, className } = props;
  const t = useLabels("breadcrumb", BREADCRUMB_LABELS, labels);
  const ariaLabel = props["aria-label"] ?? "Breadcrumb";
  const [expanded, setExpanded] = React.useState(false);
  warnPositiveInt("Breadcrumb", "maxItems", maxItems);
  if (maxItems != null && Number.isSafeInteger(maxItems) && maxItems > 0 && maxItems < MIN_MAX_ITEMS) {
    devWarn(`<Breadcrumb> \`maxItems\` must be at least ${MIN_MAX_ITEMS} (a leading crumb, the "\u2026", and the current page) \u2014 got ${maxItems}.`);
  }
  if (items.length === 0) return null;
  const { lead, hidden, current } = collapse(items, expanded ? void 0 : maxItems);
  if (current.href != null || current.render != null) {
    devWarn("<Breadcrumb> the last item is the current page and never renders as a link \u2014 its `href`/`render` are ignored.");
  }
  const overflowLabel = t.showHidden({ count: hidden.length });
  return /* @__PURE__ */ jsx("nav", { "aria-label": ariaLabel, className: cn(NAV, className), children: /* @__PURE__ */ jsxs("ol", { className: cn(OL_BASE, OL_GAP[variant], bordered && OL_BORDERED), children: [
    lead.map((item, i) => /* @__PURE__ */ jsxs("li", { className: cn(LI_BASE, OL_GAP[variant]), children: [
      /* @__PURE__ */ jsx(Crumb, { item, variant }),
      /* @__PURE__ */ jsx(Divider, { divider })
    ] }, `crumb-${i}`)),
    hidden.length > 0 ? /* @__PURE__ */ jsxs("li", { className: cn(LI_BASE, OL_GAP[variant]), children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          "aria-label": overflowLabel,
          "aria-expanded": false,
          onClick: () => setExpanded(true),
          className: cn(CRUMB_BASE, CRUMB_VARIANT[variant], CRUMB_LINK[variant], ELLIPSIS),
          children: /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: "..." })
        }
      ),
      /* @__PURE__ */ jsx(Divider, { divider })
    ] }) : null,
    /* @__PURE__ */ jsx("li", { className: cn(LI_BASE, "min-w-0"), children: /* @__PURE__ */ jsx("span", { "aria-current": "page", className: cn(CRUMB_BASE, CRUMB_VARIANT[variant], CRUMB_CURRENT[variant], current.className), children: current.ariaLabel ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("span", { className: "sr-only", children: current.ariaLabel }),
      /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "contents", children: /* @__PURE__ */ jsx(CrumbContent, { item: current, truncate: true }) })
    ] }) : /* @__PURE__ */ jsx(CrumbContent, { item: current, truncate: true }) }) })
  ] }) });
}
Breadcrumb.displayName = "Breadcrumb";

export { Breadcrumb };
//# sourceMappingURL=chunk-B6LYO33Y.js.map
//# sourceMappingURL=chunk-B6LYO33Y.js.map