// src/components/field/options.ts
function isOptionGroup(entry) {
  return typeof entry === "object" && entry !== null && "options" in entry && Array.isArray(entry.options);
}
function buildOptionMap(options) {
  const map = /* @__PURE__ */ new Map();
  if (options) {
    for (const entry of options) {
      if (isOptionGroup(entry)) {
        for (const opt of entry.options) map.set(opt.value, opt);
      } else {
        map.set(entry.value, entry);
      }
    }
  }
  return map;
}
function mapOptions(options, render) {
  return options.map(
    (entry) => isOptionGroup(entry) ? render.group(
      entry.label,
      entry.options.map((opt) => render.item(opt))
    ) : render.item(entry)
  );
}

export { buildOptionMap, isOptionGroup, mapOptions };
//# sourceMappingURL=chunk-7JBNLEJ7.js.map
//# sourceMappingURL=chunk-7JBNLEJ7.js.map