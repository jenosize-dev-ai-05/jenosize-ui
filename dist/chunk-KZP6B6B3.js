import { TOOLTIP_TONE } from './chunk-AFYXSZGW.js';
import { TOOLTIP_MOTION } from './chunk-O4GRKO3I.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { devWarn } from './chunk-QDYE5LVT.js';
import { Tooltip as Tooltip$1 } from '@base-ui/react/tooltip';
import * as React from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

var InsideProviderContext = React.createContext(false);
function TooltipProvider(props) {
  const { delay = 300, closeDelay, timeout, children } = props;
  return /* @__PURE__ */ jsx(InsideProviderContext.Provider, { value: true, children: /* @__PURE__ */ jsx(Tooltip$1.Provider, { delay, closeDelay, timeout, children }) });
}
TooltipProvider.displayName = "Tooltip.Provider";
function TooltipRoot(props) {
  const { defaultOpen, open, onOpenChange, disabled = false, children } = props;
  return /* @__PURE__ */ jsx(
    Tooltip$1.Root,
    {
      defaultOpen,
      open,
      disabled,
      onOpenChange: onOpenChange ? (nextOpen, details) => onOpenChange(nextOpen, details.event) : void 0,
      children
    }
  );
}
TooltipRoot.displayName = "Tooltip.Root";
var TooltipTrigger = React.forwardRef(function TooltipTrigger2(props, ref) {
  const { delay, ...rest } = props;
  const insideProvider = React.useContext(InsideProviderContext);
  return /* @__PURE__ */ jsx(Tooltip$1.Trigger, { ref, delay: delay ?? (insideProvider ? void 0 : 300), ...rest });
});
TooltipTrigger.displayName = "Tooltip.Trigger";
var ARROW_SIDES = "M0,0 L35.858,35.858 Q50,50 64.142,35.858 L100,0";
function ArrowSvg({ tone }) {
  const { arrowFill, arrowStroke } = TOOLTIP_TONE[tone];
  return /* @__PURE__ */ jsxs("svg", { viewBox: "0 0 100 100", className: "size-2.5", "aria-hidden": "true", children: [
    /* @__PURE__ */ jsx("path", { d: `${ARROW_SIDES} Z`, fill: arrowFill }),
    arrowStroke ? /* @__PURE__ */ jsx("path", { d: ARROW_SIDES, fill: "none", stroke: arrowStroke, strokeWidth: 10 }) : null
  ] });
}
var POPUP = cn(
  "flex max-w-xs flex-col items-start gap-1",
  // Enter/exit: fade + zoom-95 + ~2px slide-in from the `data-side` direction.
  TOOLTIP_MOTION
);
var SIZE = {
  md: { base: "px-2.5 py-1.5", withDescription: "px-2.5 py-2.5" },
  lg: { base: "px-3 py-2", withDescription: "px-3 py-3" }
};
var ARROW = cn(
  "data-[side=top]:bottom-[-9px]",
  "data-[side=bottom]:top-[-9px] data-[side=bottom]:rotate-180",
  "data-[side=left]:right-[-9px] data-[side=left]:-rotate-90",
  "data-[side=right]:left-[-9px] data-[side=right]:rotate-90"
);
function TooltipContent(props) {
  const {
    id,
    children,
    description,
    size = "md",
    tone = "surface",
    side = "top",
    align = "center",
    showArrow = false,
    collisionBoundary,
    collisionPadding,
    className
  } = props;
  const toneClasses = TOOLTIP_TONE[tone];
  return /* @__PURE__ */ jsx(Tooltip$1.Portal, { children: /* @__PURE__ */ jsx(
    Tooltip$1.Positioner,
    {
      side,
      sideOffset: 6,
      align,
      alignOffset: align === "center" ? 0 : -12,
      collisionBoundary,
      collisionPadding,
      className: "z-50 outline-none",
      children: /* @__PURE__ */ jsxs(
        Tooltip$1.Popup,
        {
          id,
          role: "tooltip",
          className: cn(POPUP, toneClasses.surface, description ? SIZE[size].withDescription : SIZE[size].base, className),
          children: [
            showArrow ? /* @__PURE__ */ jsx(Tooltip$1.Arrow, { className: ARROW, children: /* @__PURE__ */ jsx(ArrowSvg, { tone }) }) : null,
            /* @__PURE__ */ jsx("span", { className: toneClasses.title, children }),
            description ? /* @__PURE__ */ jsx("span", { className: toneClasses.supporting, children: description }) : null
          ]
        }
      )
    }
  ) });
}
TooltipContent.displayName = "Tooltip.Content";
function Tooltip(props) {
  const {
    content,
    description,
    children,
    // MUST be named here even though it is only forwarded: `...rest` below lands on the
    // TRIGGER, so an un-destructured `size` would ship as a stray DOM attribute.
    size = "md",
    tone = "surface",
    side = "top",
    align = "center",
    showArrow = false,
    collisionBoundary,
    collisionPadding,
    delay,
    closeDelay,
    defaultOpen,
    open,
    onOpenChange,
    disabled = false,
    className,
    // Everything else belongs to whoever wrapped this trigger. Without this rest, `<Tooltip>`
    // silently ATE every prop it did not name — so `<DropdownMenu trigger={<Tooltip …><button/>
    // </Tooltip>} />` lost `aria-haspopup`, `id`, `type`, `tabindex`, the ref and every handler,
    // and the menu simply never opened. The composition is documented in sidebar.md; the tooltip
    // was the reason it did not work.
    ...rest
  } = props;
  const describedById = React.useId();
  if (!React.isValidElement(children)) devWarn("<Tooltip> `children` must be a single focusable React element (the trigger).");
  return /* @__PURE__ */ jsxs(TooltipRoot, { defaultOpen, open, onOpenChange, disabled, children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { ...rest, delay, closeDelay, "aria-describedby": describedById, render: children }),
    /* @__PURE__ */ jsx(
      TooltipContent,
      {
        id: describedById,
        size,
        tone,
        side,
        align,
        showArrow,
        description,
        collisionBoundary,
        collisionPadding,
        className,
        children: content
      }
    )
  ] });
}
Tooltip.displayName = "Tooltip";
var TooltipExport = Object.assign(Tooltip, { Provider: TooltipProvider });

export { TooltipExport };
//# sourceMappingURL=chunk-KZP6B6B3.js.map
//# sourceMappingURL=chunk-KZP6B6B3.js.map