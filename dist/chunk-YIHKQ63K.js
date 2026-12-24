import * as React from 'react';

// src/lib/locale.ts
var LocaleContext = React.createContext(void 0);
if (process.env.NODE_ENV !== "production") LocaleContext.displayName = "JenosizeUILocaleContext";
function useLocaleConfig() {
  return React.useContext(LocaleContext) ?? EMPTY;
}
var EMPTY = Object.freeze({});

export { LocaleContext, useLocaleConfig };
//# sourceMappingURL=chunk-YIHKQ63K.js.map
//# sourceMappingURL=chunk-YIHKQ63K.js.map