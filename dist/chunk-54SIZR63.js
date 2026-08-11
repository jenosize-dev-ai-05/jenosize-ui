import { ACCENT, DISMISS, SOLID, OUTLINE, SUBTLE } from './chunk-MCQG4H6T.js';
import { overflowClasses, overflowBounded } from './chunk-DWKILXHE.js';
import { SEAMLESS_COLOR, SEAMLESS_CHIP_PX, SEAMLESS_CHIP_NUM, SEAMLESS_CHIP } from './chunk-7ZM7SNCZ.js';
import { Slot } from './chunk-52IFGFTL.js';
import { ArrowRightIcon, XIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-RJTVCA62.js';
import { devWarn } from './chunk-QDYE5LVT.js';
import 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

// src/components/badge/shared.ts
var ELEVATION = "shadow-xs";
var ROOT_BASE = cn("rounded-full ring-1 ring-inset", ELEVATION);
var ADDON_BASE = cn("rounded-full ring-1 ring-inset", ELEVATION);
var LIGHT_ROOT = {
  neutral: "bg-utility-neutral-50 text-utility-neutral-700 ring-utility-neutral-200 hover:bg-utility-neutral-100",
  brand: "bg-utility-brand-50 text-utility-brand-700 ring-utility-brand-200 hover:bg-utility-brand-100",
  success: "bg-utility-green-50 text-utility-green-700 ring-utility-green-200 hover:bg-utility-green-100",
  warning: "bg-utility-amber-50 text-utility-amber-700 ring-utility-amber-200 hover:bg-utility-amber-100",
  error: "bg-utility-red-50 text-utility-red-700 ring-utility-red-200 hover:bg-utility-red-100",
  info: "bg-utility-blue-50 text-utility-blue-700 ring-utility-blue-200 hover:bg-utility-blue-100"
};
var LIGHT_ADDON = {
  neutral: "bg-primary text-current ring-utility-neutral-200",
  brand: "bg-primary text-current ring-utility-brand-200",
  success: "bg-primary text-current ring-utility-green-200",
  warning: "bg-primary text-current ring-utility-amber-200",
  error: "bg-primary text-current ring-utility-red-200",
  info: "bg-primary text-current ring-utility-blue-200"
};
var GEO = {
  leading: {
    md: {
      root: "py-1 pr-2 pl-1 text-xs font-medium",
      addon: "px-2 py-0.5",
      icon: "ml-1 [&_svg]:size-4"
    },
    lg: {
      root: "py-1 pr-2 pl-1 text-sm font-medium",
      addon: "px-2.5 py-0.5",
      icon: "ml-1 [&_svg]:size-4"
    }
  },
  trailing: {
    md: {
      root: "py-1 pr-1 pl-3 text-xs font-medium",
      addon: "py-0.5 pr-1.5 pl-2",
      icon: "ml-0.5 [&_svg]:size-3 [&_svg]:[stroke-width:3px]"
    },
    lg: {
      root: "py-1 pr-1 pl-3 text-sm font-medium",
      addon: "py-0.5 pr-2 pl-2.5",
      icon: "ml-1 [&_svg]:size-3 [&_svg]:[stroke-width:3px]"
    }
  }
};
function BadgeGroup(props) {
  const { addonText, color = "brand", size = "md", align = "leading", leading, trailing, className, children, ...rest } = props;
  const geo = GEO[align][size];
  const hasText = children !== void 0 && children !== null && children !== false && children !== "";
  const iconCls = cn(geo.icon, ACCENT[color]);
  const iconNode = trailing === void 0 ? (
    // The group's OWN glyph — decorative by construction, so it is `aria-hidden` here and does
    // NOT go through `Slot` (which never adds semantics to a caller's node).
    /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex shrink-0", iconCls), children: /* @__PURE__ */ jsx(ArrowRightIcon, {}) })
  ) : trailing ? /* @__PURE__ */ jsx(Slot, { className: iconCls, children: trailing }) : null;
  const leadingIconNode = leading ? /* @__PURE__ */ jsx(Slot, { className: cn("mr-1 [&_svg]:size-3 [&_svg]:[stroke-width:3px]", ACCENT[color]), children: leading }) : null;
  const rootClasses2 = cn(
    "inline-flex w-max cursor-pointer items-center whitespace-nowrap transition duration-100 ease-linear",
    ROOT_BASE,
    geo.root,
    // UUI: an addon-only leading pill (no message, no arrow) tightens the right edge.
    align === "leading" && !hasText && !iconNode && "pr-1",
    LIGHT_ROOT[color],
    className
  );
  const addonClasses = cn(
    "inline-flex items-center",
    ADDON_BASE,
    geo.addon,
    // UUI: the addon↔message spacing is a margin on the addon, not a root gap.
    hasText && (align === "leading" ? "mr-2" : "ml-2"),
    LIGHT_ADDON[color]
  );
  if (align === "trailing") {
    return /* @__PURE__ */ jsxs("div", { className: rootClasses2, ...rest, children: [
      children,
      /* @__PURE__ */ jsxs("span", { className: addonClasses, children: [
        leadingIconNode,
        addonText,
        iconNode
      ] })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: rootClasses2, ...rest, children: [
    /* @__PURE__ */ jsxs("span", { className: addonClasses, children: [
      leadingIconNode,
      addonText
    ] }),
    children,
    iconNode
  ] });
}

// src/components/badge/labels.ts
var BADGE_LABELS = {
  dismiss: "Dismiss"
};
var BASE = "inline-flex items-center justify-center align-middle select-none font-medium";
function shapeClasses(shape, size) {
  if (shape === "pill") return "rounded-full";
  return size === "lg" ? "rounded-lg" : "rounded-md";
}
function rootClasses(color, variant) {
  if (variant === "solid") return SOLID[color];
  if (variant === "outline") return OUTLINE[color];
  return SUBTLE[color];
}
var PY = { sm: "py-0.5", md: "py-0.5", lg: "py-1" };
var MIN_W = { sm: "min-w-5.5", md: "min-w-6", lg: "min-w-7" };
var GEO_BASE = {
  pill: { sm: { pl: "pl-2", pr: "pr-2" }, md: { pl: "pl-2.5", pr: "pr-2.5" }, lg: { pl: "pl-3", pr: "pr-3" } },
  badge: { sm: { pl: "pl-1.5", pr: "pr-1.5" }, md: { pl: "pl-2", pr: "pr-2" }, lg: { pl: "pl-2.5", pr: "pr-2.5" } }
};
var GEO_LEADING = {
  pill: {
    sm: { pl: "pl-1.5", pr: "pr-2", gap: "gap-0.5" },
    md: { pl: "pl-2", pr: "pr-2.5", gap: "gap-1" },
    lg: { pl: "pl-2.5", pr: "pr-3", gap: "gap-1" }
  },
  badge: {
    sm: { pl: "pl-1.5", pr: "pr-2", gap: "gap-0.5" },
    md: { pl: "pl-1.5", pr: "pr-2", gap: "gap-1" },
    lg: { pl: "pl-2", pr: "pr-2.5", gap: "gap-1" }
  }
};
var GEO_TRAILING = {
  pill: {
    sm: { pl: "pl-2", pr: "pr-1.5", gap: "gap-0.5" },
    md: { pl: "pl-2.5", pr: "pr-2", gap: "gap-1" },
    lg: { pl: "pl-3", pr: "pr-2.5", gap: "gap-1" }
  },
  badge: {
    sm: { pl: "pl-2", pr: "pr-1.5", gap: "gap-0.5" },
    md: { pl: "pl-2", pr: "pr-1.5", gap: "gap-1" },
    lg: { pl: "pl-2.5", pr: "pr-2", gap: "gap-1" }
  }
};
var GEO_DISMISS_PR = {
  pill: { sm: "pr-0.75", md: "pr-1", lg: "pr-1.5" },
  badge: { sm: "pr-0.75", md: "pr-1", lg: "pr-1.5" }
};
var SLOT_ONLY_PAD = { sm: "p-1.25", md: "p-1.5", lg: "p-2" };
var SLOT_ONLY_PX = { sm: "px-1.25", md: "px-1.5", lg: "px-2" };
function slotOnlyGeometry(size, seamless) {
  return seamless ? SLOT_ONLY_PX[size] : SLOT_ONLY_PAD[size];
}
function badgeGeometry(shape, size, leading, dismiss, trailing, seamless) {
  const base = seamless && shape === "badge" ? { pl: SEAMLESS_CHIP_PX[size], pr: SEAMLESS_CHIP_PX[size] } : GEO_BASE[shape][size];
  const lead = leading ? GEO_LEADING[shape][size] : null;
  const trail = trailing ? GEO_TRAILING[shape][size] : null;
  const pl = (lead ?? trail ?? base).pl;
  const pr = dismiss ? GEO_DISMISS_PR[shape][size] : (trail ?? lead ?? base).pr;
  const gap = lead ? lead.gap : trail ? trail.gap : dismiss ? "gap-0.5" : "";
  const vertical = seamless ? SEAMLESS_CHIP_NUM : PY[size];
  return cn(vertical, pl, pr, gap);
}
function badgeFloor(size, seamless, slotOnly, bounded) {
  if (bounded) return false;
  if (seamless) return SEAMLESS_CHIP[size];
  return slotOnly ? false : MIN_W[size];
}
var TEXT_SIZE = { sm: "text-xs", md: "text-sm", lg: "text-sm" };
var GLYPH = "[&_svg]:size-3 [&_svg]:[stroke-width:3px]";
function Badge(props) {
  const {
    color = "neutral",
    variant = "subtle",
    shape = "badge",
    size = "md",
    leading,
    trailing,
    overflow = "visible",
    seamless = false,
    onDismiss,
    dismissLabel,
    labels,
    className,
    children,
    ...rest
  } = props;
  const t = useLabels("badge", BADGE_LABELS, labels);
  if (seamless && (props.color !== void 0 || props.variant !== void 0)) {
    devWarn("<Badge seamless> takes its color from the host \u2014 `color`/`variant` are ignored.");
  }
  const hasLeading = leading != null && leading !== false;
  const hasLabel = children !== void 0 && children !== null && children !== false && children !== "";
  const slotOnly = hasLeading && !hasLabel && !trailing && !onDismiss;
  const isNamed = rest["aria-label"] !== void 0 || rest["aria-labelledby"] !== void 0;
  const role = rest.role ?? (!hasLabel && isNamed ? "img" : void 0);
  const isSoft = !seamless && variant !== "solid";
  const accent = isSoft ? ACCENT[color] : void 0;
  const ovf = overflowClasses(overflow);
  const bounded = overflowBounded(overflow);
  const leadingSlot = hasLeading ? /* @__PURE__ */ jsx(Slot, { className: cn(accent, GLYPH), children: leading }) : null;
  return /* @__PURE__ */ jsxs(
    "span",
    {
      className: cn(
        BASE,
        ovf.root,
        shapeClasses(shape, size),
        seamless ? SEAMLESS_COLOR : cn(rootClasses(color, variant), ELEVATION),
        slotOnly ? slotOnlyGeometry(size, seamless) : badgeGeometry(shape, size, hasLeading, !!onDismiss, !!trailing, seamless),
        badgeFloor(size, seamless, slotOnly, bounded),
        TEXT_SIZE[size],
        className
      ),
      ...rest,
      role,
      children: [
        leadingSlot,
        hasLabel && bounded ? /* @__PURE__ */ jsx("span", { className: ovf.label, children }) : children,
        trailing ? /* @__PURE__ */ jsx(Slot, { className: cn(accent, GLYPH), children: trailing }) : null,
        onDismiss ? /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "aria-label": dismissLabel ?? t.dismiss,
            onClick: onDismiss,
            className: cn(
              "inline-flex shrink-0 cursor-pointer items-center justify-center p-0.5",
              shape === "pill" ? "rounded-full" : "rounded-[3px]",
              // UUI BadgeWithButton: 100ms linear motion + a plain CSS focus outline
              // (2px, no offset) — no pressed/active restyle.
              "outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2",
              isSoft ? DISMISS[color] : "text-current hover:bg-current/10",
              GLYPH
            ),
            children: /* @__PURE__ */ jsx(XIcon, { strokeWidth: 3 })
          }
        ) : null
      ]
    }
  );
}

export { Badge, BadgeGroup };
//# sourceMappingURL=chunk-54SIZR63.js.map
//# sourceMappingURL=chunk-54SIZR63.js.map