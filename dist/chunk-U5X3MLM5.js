import { SURFACE_BASE } from './chunk-45Y2ZGNK.js';
import { useLinkResolver } from './chunk-5AZKP4KZ.js';
import { Button } from './chunk-R25NHHYT.js';
import { WASH, WASH_RING } from './chunk-6T3QAO5K.js';
import { InfoIcon, CircleXIcon, TriangleAlertIcon, CircleCheckIcon, MegaphoneIcon, BellIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var ROOT = cn("flex gap-3 p-4", SURFACE_BASE);
var GLYPH = "mt-0.5 shrink-0 [&>svg]:size-5";
var TEXT = "flex min-w-0 flex-1 flex-col gap-0.5 break-words";
var TITLE = "text-sm font-semibold text-primary";
var DESC = "text-sm font-normal text-tertiary";
var ACTIONS = "mt-2.5 flex flex-wrap items-center gap-3";
var TONE_ICON = {
  neutral: BellIcon,
  brand: MegaphoneIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  error: CircleXIcon,
  info: InfoIcon
};
var ROLE = {
  neutral: "polite",
  brand: "polite",
  success: "polite",
  warning: "polite",
  error: "assertive",
  info: "polite"
};
function InlineBanner({ title, description, icon, tone = "info", announce, bordered = false, actions, className }) {
  const resolveLink = useLinkResolver();
  const politeness = announce ?? ROLE[tone];
  const Glyph = TONE_ICON[tone];
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ...politeness === "off" ? null : { role: politeness === "assertive" ? "alert" : "status" },
      className: cn(ROOT, WASH[tone], bordered && WASH_RING[tone], className),
      children: [
        /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: GLYPH, children: icon ?? /* @__PURE__ */ jsx(Glyph, {}) }),
        /* @__PURE__ */ jsxs("div", { className: TEXT, children: [
          /* @__PURE__ */ jsx("p", { className: TITLE, children: title }),
          description ? /* @__PURE__ */ jsx("p", { className: DESC, children: description }) : null,
          actions && actions.length > 0 ? /* @__PURE__ */ jsx("div", { className: ACTIONS, children: actions.map((action) => /* @__PURE__ */ jsx(
            Button,
            {
              size: "sm",
              variant: action.variant ?? "secondary",
              leading: action.leading,
              onClick: action.onClick,
              ...action.href ? { render: resolveLink(action.href) } : null,
              children: action.label
            },
            action.label
          )) }) : null
        ] })
      ]
    }
  );
}
InlineBanner.displayName = "InlineBanner";

export { InlineBanner };
//# sourceMappingURL=chunk-U5X3MLM5.js.map
//# sourceMappingURL=chunk-U5X3MLM5.js.map