import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { jsx } from 'react/jsx-runtime';

// src/lib/link.tsx
var LinkContext = React.createContext(void 0);
if (process.env.NODE_ENV !== "production") LinkContext.displayName = "JenosizeUILinkContext";
var plainAnchor = (href) => /* @__PURE__ */ jsx("a", { href });
var NOT_A_ROUTE = /^([a-z][a-z\d+.-]*:|\/\/|\\\\|#)/i;
function routerOwns(href, options) {
  if (options?.target != null && options.target !== "_self") return false;
  return !NOT_A_ROUTE.test(href.trim());
}
function useLinkResolver() {
  const Link = React.useContext(LinkContext);
  return React.useMemo(
    /* `!href`, not `href == null` — an EMPTY string is not a destination either. It was the one
     * question this layer exists to centralise that four call sites still answered for themselves,
     * and they disagreed: `href: ""` was a `<button>` in a Callout, a non-interactive lockup in a
     * header, and an `<a href="">` — a link that silently reloads the current page — in a sidebar
     * brand, every nav row and every crumb. Answering it here means a caller can pass `href`
     * straight through and get one behaviour. */
    () => (href, options) => href ? Link && routerOwns(href, options) ? React.createElement(Link, { href }) : plainAnchor(href) : void 0,
    [Link]
  );
}
function useLinkElement(href, options) {
  return useLinkResolver()(href, options);
}
function LinkOrButton({ render, className, ariaCurrent, ariaLabel, onClick, children }) {
  return useRender({
    defaultTagName: "button",
    render,
    props: {
      className,
      "aria-current": ariaCurrent ? "page" : void 0,
      "aria-label": ariaLabel,
      onClick,
      children,
      // `type` belongs only on the default <button> form — putting it in the shared object would
      // leak a bogus attribute onto an <a> or a router <Link>. (Breadcrumb's Crumb, verbatim.)
      ...render == null && { type: "button" }
    }
  });
}

export { LinkContext, LinkOrButton, useLinkElement, useLinkResolver };
//# sourceMappingURL=chunk-5AZKP4KZ.js.map
//# sourceMappingURL=chunk-5AZKP4KZ.js.map