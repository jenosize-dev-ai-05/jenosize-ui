import { CONTROL_ICON } from './chunk-5KSD4WKN.js';
import { Slot } from './chunk-52IFGFTL.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { jsxs, Fragment, jsx } from 'react/jsx-runtime';
import 'react';

var ACTION_ROW = cn(
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-brand-secondary transition-colors outline-none",
  "hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset"
);
function ListboxFooter({ meta, actions, size }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    meta != null ? /* @__PURE__ */ jsx("div", { className: "px-2.5 py-1.5 text-xs text-tertiary", children: meta }) : null,
    actions?.map((a, i) => /* @__PURE__ */ jsxs("button", { type: "button", onClick: a.onClick, className: ACTION_ROW, children: [
      a.icon ? /* @__PURE__ */ jsx(Slot, { className: CONTROL_ICON[size], children: a.icon }) : null,
      a.label
    ] }, i))
  ] });
}
function MultiValueCount({ count, supportingText }) {
  return /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-1.5", children: [
    /* @__PURE__ */ jsxs("span", { className: "truncate font-medium text-primary", children: [
      count,
      " selected"
    ] }),
    supportingText ? /* @__PURE__ */ jsx("span", { className: "shrink-0 truncate text-tertiary", children: supportingText }) : null
  ] });
}

export { ListboxFooter, MultiValueCount };
//# sourceMappingURL=chunk-4RBIWI2Q.js.map
//# sourceMappingURL=chunk-4RBIWI2Q.js.map