import { devWarn } from './chunk-QDYE5LVT.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import * as React from 'react';

var SEAMLESS_COLOR = "bg-current/10 text-inherit ring-1 ring-inset ring-current/20";
var SEAMLESS_CHIP = {
  sm: "min-h-4.5 min-w-4.5",
  // 18px — the text-xs line box
  md: "min-h-5 min-w-5",
  //     20px — the text-sm line box
  lg: "min-h-5 min-w-5"
  //     20px — text-sm too; only the horizontal pad steps at lg
};
var SEAMLESS_DOT = { box: "size-1.5", fill: "bg-current" };
var SEAMLESS_CHIP_PX = {
  sm: "px-1",
  //    4px — UUI tag count, sm
  md: "px-1.25",
  // 5px — UUI tag count, md
  lg: "px-1.5"
  //  6px — UUI tag count, lg
};
var SEAMLESS_CHIP_NUM = "tabular-nums";
var SeamlessContext = React.createContext(null);
var SeamlessProvider = SeamlessContext.Provider;
function useSeamlessSlot() {
  return React.useContext(SeamlessContext);
}
function seamlessBleed(side, size) {
  if (side === "leading") return size === "lg" ? "-ml-3.5" : "-ml-3";
  return size === "lg" ? "-mr-3.5" : "-mr-3";
}
function seamlessDivider(side) {
  return side === "leading" ? "border-r border-primary" : "border-l border-primary";
}
var SEAMLESS_BOX = "rounded-none shadow-none ring-0 bg-transparent";
var SEAMLESS_CONTROL = `h-auto self-stretch hover:bg-transparent data-[loading]:bg-transparent before:hidden ${SEAMLESS_BOX}`;
var SEAMLESS_FILL_COUPLED_FG = /* @__PURE__ */ new Set(["primary"]);
var SEAMLESS_INHERIT_FG = "text-inherit [&_svg]:text-inherit hover:text-inherit hover:[&_svg]:text-inherit";
function addonSlotClasses(side, size) {
  return cn("flex shrink-0 items-stretch self-stretch text-tertiary", seamlessDivider(side), seamlessBleed(side, size));
}
function warnSeamlessFieldChrome(component, chrome) {
  const dropped = ["label", "hint", "error"].filter((key) => chrome[key] != null && chrome[key] !== "");
  if (dropped.length === 0) return;
  const names = dropped.map((key) => `\`${key}\``).join(", ");
  devWarn(`<${component} seamless> drops the field chrome \u2014 ${names} ${dropped.length > 1 ? "are" : "is"} ignored; use \`aria-label\`.`);
}

export { SEAMLESS_BOX, SEAMLESS_CHIP, SEAMLESS_CHIP_NUM, SEAMLESS_CHIP_PX, SEAMLESS_COLOR, SEAMLESS_CONTROL, SEAMLESS_DOT, SEAMLESS_FILL_COUPLED_FG, SEAMLESS_INHERIT_FG, SeamlessProvider, addonSlotClasses, useSeamlessSlot, warnSeamlessFieldChrome };
//# sourceMappingURL=chunk-TBN644IN.js.map
//# sourceMappingURL=chunk-TBN644IN.js.map