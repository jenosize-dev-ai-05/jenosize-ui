import { ScrollView } from './chunk-FKVPAEJ6.js';
import { SURFACE_PADDING } from './chunk-45Y2ZGNK.js';
import { ruleEdge } from './chunk-LCG34A5T.js';
import { Slot } from './chunk-52IFGFTL.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import 'react';
import { jsxs, Fragment, jsx } from 'react/jsx-runtime';

var GAP = { none: "", sm: "gap-3", md: "gap-4", lg: "gap-6" };
var GAP_MD = { none: "", sm: "md:gap-3", md: "md:gap-4", lg: "md:gap-6" };
var ROOT_PAD_MD = { none: "", sm: "md:p-3", md: "md:p-4", lg: "md:p-6" };
var BLEED = { none: "", sm: "-mx-3 px-3", md: "-mx-4 px-4", lg: "-mx-6 px-6" };
var BLEED_MD = {
  none: "",
  sm: "md:-mx-3 md:px-3",
  md: "md:-mx-4 md:px-4",
  lg: "md:-mx-6 md:px-6"
};
var HEADER_GUTTER = { none: "", sm: "pb-2", md: "pb-2.5", lg: "pb-4" };
var HEADER_GUTTER_MD = { none: "", sm: "md:pb-2", md: "md:pb-2.5", lg: "md:pb-4" };
var FOOTER_GUTTER = { none: "", sm: "pt-2", md: "pt-2.5", lg: "pt-4" };
var FOOTER_GUTTER_MD = { none: "", sm: "md:pt-2", md: "md:pt-2.5", lg: "md:pt-4" };
var CLOSE_INSET = { none: "", sm: "top-2 right-2", md: "top-3 right-3", lg: "top-4 right-4" };
var CLOSE_INSET_MD = {
  none: "",
  sm: "md:top-2 md:right-2",
  md: "md:top-3 md:right-3",
  lg: "md:top-4 md:right-4"
};
var CLOSE_GUTTER = "pr-10";
var CLOSE_GUTTER_BLEED = { none: "", sm: "pr-12", md: "pr-14", lg: "pr-16" };
var CLOSE_GUTTER_BLEED_MD = { none: "", sm: "md:pr-12", md: "md:pr-14", lg: "md:pr-16" };
var TITLE = {
  md: "text-md font-semibold text-primary",
  lg: "text-lg font-semibold text-primary"
};
var TITLE_COLUMN_GAP = { md: "gap-1", lg: "gap-1.5" };
var DESCRIPTION = "text-sm font-normal text-tertiary";
var BODY = "text-sm font-normal text-primary";
var defaultRenderer = (props) => /* @__PURE__ */ jsx("div", { ...props });
function PanelChrome(props) {
  const {
    render,
    className,
    padding = "md",
    paddingMd,
    titleScale = "md",
    footerAlign = "start",
    scrollBody = false,
    dividers = "none",
    title,
    description,
    leading,
    trailing,
    footer,
    children,
    renderTitle = defaultRenderer,
    renderDescription = defaultRenderer,
    closeSlot
  } = props;
  const hasHeader = title != null || description != null || leading != null || trailing != null;
  const hasText = title != null || description != null;
  const rootClassName = cn("flex flex-col", SURFACE_PADDING[padding], GAP[padding], paddingMd && cn(ROOT_PAD_MD[paddingMd], GAP_MD[paddingMd]), className);
  const closeClassName = cn("absolute shrink-0", CLOSE_INSET[padding], paddingMd && CLOSE_INSET_MD[paddingMd]);
  const hasDividers = dividers !== "none";
  const headerClassName = cn(
    "flex shrink-0 gap-3",
    // A lone title centers against its leading/trailing nodes; once a description makes the text
    // column two lines tall, centering would float the avatar into the gap between them.
    description != null ? "items-start" : "items-center",
    hasDividers && cn(ruleEdge(dividers, "bottom"), BLEED[padding], HEADER_GUTTER[padding], paddingMd && cn(BLEED_MD[paddingMd], HEADER_GUTTER_MD[paddingMd])),
    closeSlot && (hasDividers ? cn(CLOSE_GUTTER_BLEED[padding], paddingMd && CLOSE_GUTTER_BLEED_MD[paddingMd]) : CLOSE_GUTTER)
  );
  const footerClassName = cn(
    "flex shrink-0 flex-wrap items-center gap-3",
    footerAlign === "end" && "justify-end",
    hasDividers && cn(ruleEdge(dividers, "top"), BLEED[padding], FOOTER_GUTTER[padding], paddingMd && cn(BLEED_MD[paddingMd], FOOTER_GUTTER_MD[paddingMd]))
  );
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    closeSlot ? closeSlot(closeClassName) : null,
    hasHeader ? /* @__PURE__ */ jsxs("div", { className: headerClassName, children: [
      leading != null ? /* @__PURE__ */ jsx(Slot, { className: "[&>svg]:size-5", children: leading }) : null,
      hasText ? (
        // min-w-0 so a long title wraps inside its column instead of pushing `trailing` out.
        /* @__PURE__ */ jsxs("div", { className: cn("flex min-w-0 flex-1 flex-col", TITLE_COLUMN_GAP[titleScale]), children: [
          title != null ? renderTitle({ className: TITLE[titleScale], children: title }) : null,
          description != null ? renderDescription({ className: DESCRIPTION, children: description }) : null
        ] })
      ) : /* @__PURE__ */ jsx("div", { className: "min-w-0 flex-1" }),
      trailing != null ? /* @__PURE__ */ jsx(Slot, { className: "[&>svg]:size-5", children: trailing }) : null
    ] }) : null,
    children != null ? scrollBody ? (
      // `ScrollView` owns the overflow, the house overlay bar AND the edge-fade mask, so the
      // three overlays that render this scaffold (Dialog, Drawer, Popover) no longer each
      // hand-wire a ref + a `useScrollFade` + a `maskImage` style — the mask is still on the
      // element that scrolls, which is the whole reason it lives here and not on the Popup
      // (a masked box fades its own ring, and rides the open/close translate).
      /* @__PURE__ */ jsx(ScrollView, { className: cn("min-h-0 min-w-0 flex-1", BODY), viewportClassName: "min-w-0", children })
    ) : /* @__PURE__ */ jsx("div", { className: cn("min-w-0", BODY), children }) : null,
    footer != null ? /* @__PURE__ */ jsx("div", { className: footerClassName, children: footer }) : null
  ] });
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps({ className: rootClassName }, { children: content })
  });
}

export { PanelChrome };
//# sourceMappingURL=chunk-LO22VQL5.js.map
//# sourceMappingURL=chunk-LO22VQL5.js.map