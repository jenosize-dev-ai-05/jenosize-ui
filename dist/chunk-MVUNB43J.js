import { useScrollFade } from './chunk-O2LG3PNI.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { Slot } from './chunk-52IFGFTL.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnStickyNoScrollport, nearestScrollport, warnNeedsName } from './chunk-SF3HCW4G.js';
import { Tabs as Tabs$1 } from '@base-ui/react/tabs';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var LIST_OUTER = {
  underline: {
    // The divider is an INSET shadow, not a `border-b`/`border-l`. A real border sits below the
    // List's clip box, so the (clipped) indicator can never reach down to cover it — leaving a gray
    // sliver under the active tab. An inset shadow draws the 1px line just INSIDE the bottom/left
    // edge (within the indicator's reach) and behind the List content, so the active indicator paints
    // over it (no sliver) while it still shows as the baseline under inactive tabs.
    horizontal: "shadow-[inset_0_-1px_0_0_var(--color-border-secondary)]",
    // `flex` establishes a height context so a `max-h-*` on the root bounds the inner scroll
    // viewport — without it the block wrapper clips but the list can't scroll.
    // (The pill outers are already `inline-flex`, so only underline-vertical needs this.)
    vertical: "flex shadow-[inset_1px_0_0_0_var(--color-border-secondary)]"
  },
  pill: {
    horizontal: "inline-flex rounded-[10px] bg-tertiary p-1",
    vertical: "inline-flex rounded-[10px] bg-tertiary p-1"
  }
};
var LIST_INNER = {
  underline: {
    horizontal: "relative flex min-w-0 flex-row gap-1",
    vertical: "relative flex min-h-0 flex-col items-start gap-1"
  },
  pill: {
    horizontal: "relative flex min-w-0 flex-row gap-1",
    vertical: "relative flex min-h-0 flex-col gap-1"
  }
};
var STICKY_WRAP = {
  horizontal: "sticky top-[var(--tabs-sticky-top,0px)] z-4 flex flex-col bg-[var(--tabs-sticky-bg,var(--color-bg-primary))]",
  // No fill: a vertical rail sits BESIDE the panel, so nothing ever scrolls under it — and an
  // opaque patch the exact size of the rail would be the wrong surface on any host that is not
  // `bg` (a Card in dark, a well), which is a defect you only see once it ships.
  //
  // `self-start` is what makes the rail movable at all. As a stretched flex item of the row root it
  // is exactly as tall as the panel beside it, so there is no distance between its top and its
  // containing block's bottom — the sticky range is zero and it never appears to pin.
  //
  // The `max-h` is the other half of that: a rail TALLER than the box it docks to cannot pin either
  // (measured: a 12-tab rail at 524px inside a 256px scrollport just made the box taller and rode up
  // with the content). Bounded to the scrollport's visible height minus the dock offset, the rail
  // fits, docks, and hands its own overflow to the scroll-fade — which needs a bounded height to
  // engage at all. `--tabs-sticky-port` is measured onto the wrapper for an element scrollport; the
  // `100dvh` fallback is right for the document, and for SSR, where there is nothing to measure.
  vertical: "sticky top-[var(--tabs-sticky-top,0px)] z-4 flex max-h-[calc(var(--tabs-sticky-port,100dvh)-var(--tabs-sticky-top,0px))] self-start"
};
var INDICATOR_BASE = "pointer-events-none absolute z-0 transition-all duration-200 ease-out";
var INDICATOR = {
  underline: {
    // `bottom-0` / `left-0` (NOT `-bottom-px` / `-left-px`): the indicator must not overhang the
    // Tabs.List box. When a strip overflows its axis we set `overflow-*-auto` for the scroll-fade,
    // and CSS forces the CROSS axis from `visible` to `auto` too — turning the List into a scroll
    // container that clips BOTH axes. A 1px overhang then gets sheared off, so the 2px accent renders
    // as 1px on overflowing strips and a full 2px on fitting ones. Sitting flush on the box edge (on
    // top of the static divider) keeps it a consistent, un-clipped 2px everywhere.
    horizontal: "left-0 bottom-0 h-0.5 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] bg-brand-solid",
    vertical: "top-0 left-0 w-0.5 h-[var(--active-tab-height)] translate-y-[var(--active-tab-top)] bg-brand-solid"
  },
  pill: {
    horizontal: "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-lg bg-primary shadow-sm",
    vertical: "top-0 left-0 h-[var(--active-tab-height)] w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] translate-y-[var(--active-tab-top)] rounded-lg bg-primary shadow-sm"
  }
};
var TAB_BASE = "group relative z-10 inline-flex items-center justify-center font-semibold whitespace-nowrap select-none cursor-pointer outline-focus-ring transition-colors duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50";
var TAB_SIZE = {
  sm: "px-2.5 py-1.5 gap-1.5 text-sm",
  md: "px-3.5 py-2.5 gap-2 text-sm",
  lg: "px-4 py-3 gap-2 text-md"
};
var TAB_SLOT_ICON = {
  sm: "[&>svg]:size-4",
  md: "[&>svg]:size-5",
  lg: "[&>svg]:size-5"
};
var TAB_VARIANT = {
  underline: "rounded-md text-tertiary enabled:not-data-[active]:hover:text-secondary data-[active]:text-brand-secondary",
  pill: "rounded-lg text-tertiary enabled:not-data-[active]:hover:bg-secondary enabled:not-data-[active]:hover:text-secondary data-[active]:text-primary"
};
var PANEL_CLASS = cn("text-primary outline-focus-ring", "focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2");
function LazyPanel({ render }) {
  return /* @__PURE__ */ jsx(Fragment, { children: render() });
}
function Tabs(props) {
  const {
    items,
    value,
    defaultValue,
    onValueChange,
    variant = "underline",
    size = "md",
    orientation = "horizontal",
    keepMounted = false,
    fitted = false,
    sticky = false,
    className
  } = props;
  const ariaLabel = props["aria-label"];
  const ariaLabelledby = props["aria-labelledby"];
  const horizontal = orientation === "horizontal";
  const listRef = React.useRef(null);
  const { maskImage, scrollable } = useScrollFade(listRef, { axis: horizontal ? "horizontal" : "vertical" });
  const stickyRef = React.useRef(null);
  useIsomorphicLayoutEffect(() => {
    if (sticky) warnStickyNoScrollport("Tabs", "sticky", stickyRef.current);
  }, [sticky]);
  const [portHeight, setPortHeight] = React.useState(null);
  useIsomorphicLayoutEffect(() => {
    if (!sticky || horizontal) {
      setPortHeight(null);
      return;
    }
    const port = nearestScrollport(stickyRef.current)?.el;
    if (port == null) {
      setPortHeight(null);
      return;
    }
    const measure = () => setPortHeight(port.clientHeight > 0 ? port.clientHeight : null);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(port);
    return () => ro.disconnect();
  }, [sticky, horizontal]);
  warnNeedsName("Tabs", Boolean(ariaLabel || ariaLabelledby), "`aria-label` or `aria-labelledby` to name the tablist");
  const panels = items.filter((it) => it.content != null);
  const strip = /* @__PURE__ */ jsx("div", { className: LIST_OUTER[variant][orientation], children: /* @__PURE__ */ jsxs(
    Tabs$1.List,
    {
      activateOnFocus: true,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledby,
      ref: listRef,
      style: maskImage ? { maskImage, WebkitMaskImage: maskImage } : void 0,
      className: cn(
        LIST_INNER[variant][orientation],
        // `fitted` only has to stretch the INNER list: the outer wrapper is already a stretched
        // flex item of the root, so it spans the container on its own — but the list is the
        // outer's only (non-growing) flex item, so without this it stays at its content width
        // and the `flex-1` tabs have no free space to share.
        fitted && (horizontal ? "w-full" : "h-full"),
        // Clip (and thus scroll) ONLY when overflowing — otherwise overflow stays visible so the
        // pill shadow + a tab's outset focus outline aren't sheared by the scroll box. See above.
        scrollable && (horizontal ? "overflow-x-auto" : "overflow-y-auto"),
        // The shared `scrollbar-none` utility (`theme.css`), not a hand-rolled pair of arbitrary
        // variants: the edge fade is the sole overflow affordance here, which is the documented
        // reason that utility exists. A strip 36-44px tall cannot host a bar without eating its
        // own content, so this is one of the four places deliberately NOT converted to `ScrollView`.
        "scrollbar-none"
      ),
      children: [
        items.map((it) => /* @__PURE__ */ jsxs(
          Tabs$1.Tab,
          {
            value: it.value,
            disabled: it.disabled,
            "aria-label": it.ariaLabel,
            render: it.render,
            className: cn(TAB_BASE, TAB_SIZE[size], TAB_VARIANT[variant], fitted && (horizontal ? "min-w-0 flex-1" : "flex-1"), it.className),
            children: [
              it.leading != null ? /* @__PURE__ */ jsx(Slot, { className: TAB_SLOT_ICON[size], children: it.leading }) : null,
              fitted && horizontal && it.label != null ? /* @__PURE__ */ jsx("span", { className: "truncate", children: it.label }) : it.label,
              it.trailing != null ? /* @__PURE__ */ jsx(Slot, { className: TAB_SLOT_ICON[size], children: it.trailing }) : null
            ]
          },
          it.value
        )),
        /* @__PURE__ */ jsx(Tabs$1.Indicator, { renderBeforeHydration: true, className: cn(INDICATOR_BASE, INDICATOR[variant][orientation]) })
      ]
    }
  ) });
  return /* @__PURE__ */ jsxs(
    Tabs$1.Root,
    {
      value,
      defaultValue: defaultValue ?? items.find((it) => !it.disabled)?.value ?? items[0]?.value,
      orientation,
      onValueChange: onValueChange ? (next, details) => onValueChange(next, details.event) : void 0,
      className: cn("flex gap-4", "data-[orientation=horizontal]:flex-col data-[orientation=vertical]:flex-row", className),
      children: [
        sticky ? /* @__PURE__ */ jsx(
          "div",
          {
            ref: stickyRef,
            className: STICKY_WRAP[orientation],
            style: portHeight == null ? void 0 : { "--tabs-sticky-port": `${portHeight}px` },
            children: strip
          }
        ) : strip,
        panels.map((it) => /* @__PURE__ */ jsx(Tabs$1.Panel, { value: it.value, keepMounted: it.keepMounted ?? keepMounted, className: PANEL_CLASS, children: typeof it.content === "function" ? /* @__PURE__ */ jsx(LazyPanel, { render: it.content }) : it.content }, it.value))
      ]
    }
  );
}
Tabs.displayName = "Tabs";

export { Tabs };
//# sourceMappingURL=chunk-MVUNB43J.js.map
//# sourceMappingURL=chunk-MVUNB43J.js.map