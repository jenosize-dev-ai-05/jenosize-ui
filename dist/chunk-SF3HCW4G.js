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
    devWarn(`<${component}> got ${on.map((n2) => `\`${n2}\``).join(" + ")} but has one ${slot} \u2014 \`${on[0]}\` wins and the rest are ignored.`);
  }
}
function warnNeedsName(component, has, props = "`label`, `aria-label`, or `aria-labelledby`") {
  if (has || !isDev()) return;
  devWarn(`<${component}> needs an accessible name \u2014 pass ${props}.`);
}
var ASPECT_TOLERANCE = 0.15;
function warnAspectOverflow(component, prop, declared, el) {
  if (!el || !isDev()) return;
  const { width, height } = el.getBoundingClientRect();
  if (width === 0 || height === 0) return;
  const actual = width / height;
  if (actual <= declared * (1 + ASPECT_TOLERANCE)) return;
  devWarn(
    `<${component}> \`${prop}\` is ${declared}, but the mark renders at ${actual.toFixed(2)} \u2014 wider than the box that ratio cleared. The mark is scaled down to fit rather than allowed to spill, so nothing breaks; what it costs is size, because the hole was punched the wrong shape and the height goes unused. Set \`${prop}={${Number(actual.toFixed(2))}}\`.`
  );
}
function warnHostPadded(component, el) {
  if (!el?.parentElement || !isDev()) return;
  const cs = getComputedStyle(el.parentElement);
  const padded = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].some((v) => Number(v.replace("px", "")) > 0);
  if (!padded) return;
  devWarn(
    `<${component}> draws its own row padding and expects an UNPADDED host, but its parent is padded (${cs.padding}) \u2014 so every row is inset twice and the full-bleed rule stops short of both edges. Pass \`padding="none"\` to the enclosing \`Popover\` or \`Card\`.`
  );
}
function warnStickyNoScrollport(component, prop, el) {
  if (!el || !isDev()) return;
  const port = nearestScrollport(el);
  if (scrollportScrolls(port) || port === null) return;
  devWarn(
    `<${component}> \`${prop}\` has no scrollable ancestor \u2014 the nearest one is \`overflow-y: ${port.overflowY}\`, which clips its content instead of scrolling it, so the reader can never scroll it into a pinned state. Make that box \`overflow-y: auto\` (or drop the clip).`
  );
}
var STEPS_PER_PIXEL_BUDGET = 10;
var n = (value) => value.toLocaleString("en-US");
function niceStep(raw) {
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  return (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
}
function warnStepFinerThanTrack(component, prop, el, scale, axis, span) {
  if (!el || !isDev()) return;
  const { min, max, step } = scale;
  if (!Number.isFinite(step) || step <= 0 || !Number.isFinite(max - min) || max <= min) return;
  const travel = el.getBoundingClientRect()[axis] * (span?.portion ?? 1);
  if (travel === 0) return;
  const steps = (max - min) / step;
  if (steps <= travel * STEPS_PER_PIXEL_BUDGET) return;
  const px = Math.round(travel);
  const perPixel = steps / travel;
  devWarn(
    `<${component}> \`${prop}\`${span ? ` in the ${span.band} band` : ""} is ${n(step)} across ${n(min)}\u2026${n(max)} \u2014 ${n(Math.round(steps))} steps along ${n(px)}px of travel, so one pixel is ${n(Math.round(perPixel))} steps and a drag can only ever land on about ${n(px)} of them. The grid is still honoured (arrow keys and a typed readout hit every value); what it is not is reachable by pointer, and the readout prints numbers a drag cannot reproduce. Use a coarser \`${prop}\` (\u2248${n(niceStep((max - min) / travel))} here) with \`format\`, or \`stops\` if the stops are a named set.`
  );
}

export { devWarn, nearestScrollableOn, nearestScrollport, scrollportScrolls, warnAspectOverflow, warnExclusive, warnHostPadded, warnNeedsName, warnNonNegativeInt, warnPositiveInt, warnPositiveNumber, warnRange, warnStepFinerThanTrack, warnStickyNoScrollport };
//# sourceMappingURL=chunk-SF3HCW4G.js.map
//# sourceMappingURL=chunk-SF3HCW4G.js.map