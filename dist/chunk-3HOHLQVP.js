import { PanelChrome } from './chunk-CGZXQ7PA.js';
import { SURFACE_BASE, surfaceBox, SURFACE_EDGE_OVERLAY, SURFACE_PADDING } from './chunk-45Y2ZGNK.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import 'react';
import { jsx } from 'react/jsx-runtime';

function Card({
  variant = "outlined",
  shadow = "none",
  padding = "md",
  dividers = "none",
  title,
  description,
  leading,
  trailing,
  footer,
  className,
  children,
  ...rest
}) {
  const hasHeader = title != null || description != null || leading != null || trailing != null;
  const hasChrome = hasHeader || footer != null;
  const surface = cn(SURFACE_BASE, surfaceBox(variant, shadow), padding === "none" && SURFACE_EDGE_OVERLAY, className);
  if (!hasChrome) {
    return /* @__PURE__ */ jsx("div", { ...rest, className: cn(surface, SURFACE_PADDING[padding]), children });
  }
  return /* @__PURE__ */ jsx(
    PanelChrome,
    {
      render: /* @__PURE__ */ jsx("div", { ...rest }),
      className: surface,
      padding,
      dividers,
      title,
      description,
      leading,
      trailing,
      footer,
      children
    }
  );
}
Card.displayName = "Card";

export { Card };
//# sourceMappingURL=chunk-3HOHLQVP.js.map
//# sourceMappingURL=chunk-3HOHLQVP.js.map