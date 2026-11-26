// src/lib/cookie.ts
function readCookie(source, name) {
  if (typeof source !== "string") return source.get(name)?.value;
  for (const part of source.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      return part.slice(eq + 1).trim();
    }
  }
  return void 0;
}

// src/components/sidebar-navigation/state.ts
function readSidebarState(source, options) {
  const { key, defaultCollapsed = false } = options;
  const stored = readCookie(source, key);
  const collapsed = stored === "true" ? true : stored === "false" ? false : defaultCollapsed;
  return { key, collapsed };
}

export { readSidebarState };
//# sourceMappingURL=sidebar-state.js.map
//# sourceMappingURL=sidebar-state.js.map