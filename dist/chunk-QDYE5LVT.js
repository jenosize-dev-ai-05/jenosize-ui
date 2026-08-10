// src/lib/scrollport.ts
var SCROLLS = /* @__PURE__ */ new Set(["auto", "scroll", "overlay"]);
function nearestScrollport(el) {
  if (el == null || typeof getComputedStyle !== "function") return null;
  for (let node = el.parentElement; node; node = node.parentElement) {
    const overflowY = getComputedStyle(node).overflowY;
    if (overflowY !== "visible") return { el: node, overflowY };
  }
  return null;
}
function scrollportScrolls(port) {
  return port === null || SCROLLS.has(port.overflowY);
}
function nearestScrollableOn(el, axis) {
  if (el == null || typeof getComputedStyle !== "function") return null;
  for (let node = el.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (!SCROLLS.has(axis === "y" ? style.overflowY : style.overflowX)) continue;
    const overflow = axis === "y" ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth;
    if (overflow > 1) return node;
  }
  return null;
}

// src/lib/dev-warn.ts
var isDev = () => {
  const env = import.meta.env;
  if (typeof env?.DEV === "boolean") return env.DEV;
  return typeof process !== "undefined" && process.env.NODE_ENV !== "production";
};
function devWarn(message) {
  if (isDev()) console.warn(`[jenosize-ui] ${message}`);
}
function warnPositiveInt(component, prop, value) {
  if (value === void 0 || !isDev()) return;
  if (!Number.isSafeInteger(value) || value < 1) {
    devWarn(`<${component}> \`${prop}\` must be a positive integer \u2014 got ${value}.`);
  }
}
function warnPositiveNumber(component, prop, value) {
  if (value === void 0 || !isDev()) return;
  if (!Number.isFinite(value) || value <= 0) {
    devWarn(`<${component}> \`${prop}\` must be a positive number \u2014 got ${value}.`);
  }
}
function warnNonNegativeInt(component, prop, value) {
  if (value === void 0 || !isDev()) return;
  if (!Number.isSafeInteger(value) || value < 0) {
    devWarn(`<${component}> \`${prop}\` must be a non-negative integer \u2014 got ${value}.`);
  }
}
function warnRange(component, prop, value, min, max) {
  if (value === void 0 || !isDev()) return;
  if (!Number.isFinite(value) || value < min || max !== null && value > max) {
    devWarn(
      max === null ? `<${component}> \`${prop}\` must be at least ${min} \u2014 got ${value}.` : `<${component}> \`${prop}\` must be between ${min} and ${max} \u2014 got ${value}.`
    );
  }
}
function warnExclusive(component, slot, set) {
  if (!isDev()) return;
  const on = set.filter(([, present]) => present).map(([name]) => name);
  if (on.length > 1) {
    devWarn(`<${component}> got ${on.map((n) => `\`${n}\``).join(" + ")} but has one ${slot} \u2014 \`${on[0]}\` wins and the rest are ignored.`);
  }
}
function warnNeedsName(component, has, props = "`label`, `aria-label`, or `aria-labelledby`") {
  if (has || !isDev()) return;
  devWarn(`<${component}> needs an accessible name \u2014 pass ${props}.`);
}
function warnStickyNoScrollport(component, prop, el) {
  if (!el || !isDev()) return;
  const port = nearestScrollport(el);
  if (scrollportScrolls(port) || port === null) return;
  devWarn(
    `<${component}> \`${prop}\` has no scrollable ancestor \u2014 the nearest one is \`overflow-y: ${port.overflowY}\`, which clips its content instead of scrolling it, so the reader can never scroll it into a pinned state. Make that box \`overflow-y: auto\` (or drop the clip).`
  );
}

export { devWarn, nearestScrollableOn, nearestScrollport, scrollportScrolls, warnExclusive, warnNeedsName, warnNonNegativeInt, warnPositiveInt, warnPositiveNumber, warnRange, warnStickyNoScrollport };
//# sourceMappingURL=chunk-QDYE5LVT.js.map
//# sourceMappingURL=chunk-QDYE5LVT.js.map