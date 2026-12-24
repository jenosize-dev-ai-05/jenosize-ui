import { Illustration } from './chunk-OHUFNYGN.js';
import { useLinkResolver } from './chunk-5AZKP4KZ.js';
import { Button } from './chunk-3ZZZPT5G.js';
import { FG } from './chunk-6T3QAO5K.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var ROOT_SIZE = {
  sm: "gap-3 px-6 py-10",
  md: "gap-4 px-8 py-16",
  lg: "gap-5 px-8 py-20"
};
var ICON_BOX = {
  sm: "size-10 [&>svg]:size-5",
  md: "size-12 [&>svg]:size-6",
  lg: "size-14 [&>svg]:size-7"
};
var RAISED_BOX = "bg-primary_alt shadow-skeuomorphic ring-1 ring-inset ring-primary";
var RADIUS = {
  sm: "rounded-lg",
  md: "rounded-[10px]",
  lg: "rounded-xl"
};
var GLYPH = { ...FG, neutral: "text-secondary" };
var ACTION_SIZE = { sm: "sm", md: "md", lg: "lg" };
var TITLE_SIZE = {
  sm: "text-sm",
  md: "text-md",
  lg: "text-lg"
};
var DESC_SIZE = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-md"
};
function Callout({ title, description, icon, illustration, color = "neutral", size = "md", actions, className }) {
  const resolveLink = useLinkResolver();
  return /* @__PURE__ */ jsxs("div", { className: cn("mx-auto flex w-full max-w-md flex-col items-center justify-center text-center", ROOT_SIZE[size], className), children: [
    illustration ? /* @__PURE__ */ jsx(Illustration, { type: illustration, size }) : null,
    icon ? (
      // The glyph is the component's own chrome, not a caller slot, so it is aria-hidden and
      // does NOT go through <Slot>: the title already carries the accessible message.
      /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("flex shrink-0 items-center justify-center", ICON_BOX[size], RAISED_BOX, RADIUS[size], GLYPH[color]), children: icon })
    ) : null,
    /* @__PURE__ */ jsxs("div", { className: "flex max-w-88 flex-col gap-1", children: [
      /* @__PURE__ */ jsx("p", { className: cn("font-semibold text-primary", TITLE_SIZE[size]), children: title }),
      description ? /* @__PURE__ */ jsx("p", { className: cn("text-tertiary", DESC_SIZE[size]), children: description }) : null
    ] }),
    actions && actions.length > 0 ? /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center justify-center gap-3", children: actions.map((action) => /* @__PURE__ */ jsx(
      Button,
      {
        size: ACTION_SIZE[size],
        variant: action.variant === "primary" ? "primary" : "secondary",
        leading: action.leading,
        onClick: action.onClick,
        ...action.href ? { render: resolveLink(action.href) } : null,
        children: action.label
      },
      action.label
    )) }) : null
  ] });
}
Callout.displayName = "Callout";

export { Callout };
//# sourceMappingURL=chunk-47EOHGXM.js.map
//# sourceMappingURL=chunk-47EOHGXM.js.map