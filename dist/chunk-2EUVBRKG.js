import { LinkContext } from './chunk-5AZKP4KZ.js';
import { LocaleContext } from './chunk-YIHKQ63K.js';
import { LabelsContext, mergeLabels } from './chunk-ZIEGUI25.js';
import { devWarn } from './chunk-SF3HCW4G.js';
import * as React from 'react';
import { jsx } from 'react/jsx-runtime';

function JenosizeUIProvider(props) {
  const { link, labels, locale, timeZone, era, weekStartsOn, children } = props;
  const outer = React.useContext(LabelsContext);
  const mergedLabels = React.useMemo(() => mergeLabels(outer, labels), [outer, labels]);
  const outerLocale = React.useContext(LocaleContext);
  const localeConfig = React.useMemo(() => {
    const own = { locale, timeZone, era, weekStartsOn };
    const declared = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== void 0));
    if (Object.keys(declared).length === 0) return outerLocale;
    return { ...outerLocale, ...declared };
  }, [outerLocale, locale, timeZone, era, weekStartsOn]);
  const outerLink = React.useContext(LinkContext);
  const previousLink = React.useRef(link);
  if (link != null && previousLink.current != null && link !== previousLink.current) {
    devWarn(
      "`JenosizeUIProvider link` changed identity between renders, which REMOUNTS every link in the app (losing keyboard focus and router prefetch state). Hoist the wrapper to module scope \u2014 `const AppLink = ({ href, ...rest }) => <Link to={href} {...rest} />` \u2014 or wrap it in `useCallback`."
    );
  }
  previousLink.current = link;
  return /* @__PURE__ */ jsx(LinkContext.Provider, { value: link ?? outerLink, children: /* @__PURE__ */ jsx(LabelsContext.Provider, { value: mergedLabels, children: /* @__PURE__ */ jsx(LocaleContext.Provider, { value: localeConfig, children }) }) });
}
JenosizeUIProvider.displayName = "JenosizeUIProvider";

export { JenosizeUIProvider };
//# sourceMappingURL=chunk-2EUVBRKG.js.map
//# sourceMappingURL=chunk-2EUVBRKG.js.map