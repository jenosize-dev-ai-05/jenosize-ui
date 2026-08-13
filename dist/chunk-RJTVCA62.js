import { devWarn } from './chunk-QDYE5LVT.js';
import * as React from 'react';

var LabelsContext = React.createContext(void 0);
if (process.env.NODE_ENV !== "production") LabelsContext.displayName = "JenosizeUILabelsContext";
function resolveOne(scope, key, fallback, override) {
  if (override === void 0) return fallback;
  if (typeof fallback === "function") return typeof override === "function" ? override : () => override;
  if (typeof override === "string") return override;
  devWarn(`labels.${scope}.${key} must be a string \u2014 a function was given for a key that takes no context. Ignored.`);
  return fallback;
}
function useLabels(scope, defaults, local) {
  const app = React.useContext(LabelsContext)?.[scope];
  return React.useMemo(() => {
    if (app === void 0 && local === void 0) return defaults;
    const merged = {};
    for (const [key, fallback] of Object.entries(defaults)) {
      const override = local?.[key] ?? app?.[key];
      merged[key] = resolveOne(scope, key, fallback, override);
    }
    return merged;
  }, [scope, defaults, app, local]);
}
function usePublishedLabels(scope, local) {
  const outer = React.useContext(LabelsContext);
  return React.useMemo(() => local === void 0 ? outer : mergeLabels(outer, { [scope]: local }), [outer, scope, local]);
}
function mergeLabels(outer, inner) {
  if (outer === void 0) return inner;
  if (inner === void 0) return outer;
  const merged = { ...outer };
  for (const [scope, table] of Object.entries(inner)) {
    const before = merged[scope];
    merged[scope] = before === void 0 ? table : { ...before, ...table };
  }
  return merged;
}

export { LabelsContext, mergeLabels, useLabels, usePublishedLabels };
//# sourceMappingURL=chunk-RJTVCA62.js.map
//# sourceMappingURL=chunk-RJTVCA62.js.map