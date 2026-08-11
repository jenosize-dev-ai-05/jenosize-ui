import { GLYPH } from './chunk-MCQG4H6T.js';
import { TooltipExport } from './chunk-KZP6B6B3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnNeedsName } from './chunk-QDYE5LVT.js';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import 'react';
import { jsx } from 'react/jsx-runtime';

var BASE = "group relative inline-flex h-max cursor-pointer items-center justify-center rounded-md p-1.5 outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";
var VARIANT = {
  secondary: "bg-primary shadow-skeuomorphic ring-1 ring-inset ring-primary hover:bg-secondary disabled:shadow-xs",
  // A TRANSLUCENT wash, not a ramp stop — the one role in the token layer that has to be, because
  // a ghost rests with no fill and its hover must read as one step above whatever it sits ON.
  // Chasing that with fixed stops does not converge: `bg-subtle` (gray-50) matched the hover fill
  // of every row it sits in (Table's, SidebarNavigation's), so stepping to `bg-muted` (gray-100) fixed it —
  // and then matched a STRIPED table's row hover exactly, which is `bg-muted` too, so a row-action
  // icon on the row the pointer was actually on washed to the row's own colour and looked dead
  // again. `bg-ghost-hover` composites instead of replacing, so it steps relative to all of them,
  // and on a selected row it deepens the brand wash instead of painting gray over it. Over a
  // resting surface it lands on gray-100, i.e. exactly where this used to be.
  tertiary: "hover:bg-ghost-hover"
};
var SIZE = {
  xs: "[&_svg]:size-4",
  sm: "[&_svg]:size-5"
};
function ButtonUtility(props) {
  const {
    render,
    variant = "secondary",
    color = "neutral",
    size = "sm",
    icon,
    tooltip,
    tooltipSide = "top",
    disabled = false,
    type = "button",
    className,
    ...rest
  } = props;
  warnNeedsName("ButtonUtility", Boolean(tooltip) || "aria-label" in rest || "aria-labelledby" in rest, "a `tooltip`, `aria-label`, or `aria-labelledby`");
  const element = useRender({
    defaultTagName: "button",
    render,
    props: mergeProps(
      {
        type,
        className: cn(BASE, VARIANT[variant], GLYPH[color], SIZE[size], className),
        children: icon,
        disabled,
        "aria-label": tooltip
      },
      rest
    )
  });
  if (!tooltip) return element;
  return /* @__PURE__ */ jsx(TooltipExport, { content: tooltip, side: tooltipSide, disabled, children: element });
}

export { ButtonUtility };
//# sourceMappingURL=chunk-AZ7DKRBY.js.map
//# sourceMappingURL=chunk-AZ7DKRBY.js.map