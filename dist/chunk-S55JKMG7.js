import { OptionRow } from './chunk-D7EE5GWU.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { warnNeedsName } from './chunk-SF3HCW4G.js';
import { Switch as Switch$1 } from '@base-ui/react/switch';
import * as React from 'react';
import { jsx } from 'react/jsx-runtime';

var SIZE = {
  md: {
    track: "h-5 w-9",
    thumb: "size-4 data-[checked]:translate-x-4"
  },
  lg: {
    track: "h-6 w-11",
    thumb: "size-5 data-[checked]:translate-x-5"
  }
};
var TRACK_BASE = "relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 ease-linear bg-tertiary ring-[0.5px] ring-inset ring-secondary data-[checked]:bg-brand-solid outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var THUMB_BASE = "pointer-events-none block translate-x-0 rounded-full bg-fg-white shadow-sm transition-transform duration-150 ease-in-out";
function Switch(props) {
  const { size = "md", label, hint, bordered = false, onCheckedChange, disabled = false, id, className, ...rest } = props;
  const reactId = React.useId();
  const resolvedId = id ?? reactId;
  const labelId = `${reactId}-label`;
  const hintId = `${reactId}-hint`;
  const hasLabel = label != null && label !== "";
  const hasHint = hint != null && hint !== "";
  warnNeedsName("Switch", Boolean(label) || "aria-label" in rest || "aria-labelledby" in rest, "a `label`, `aria-label`, or `aria-labelledby`");
  const track = cn(
    TRACK_BASE,
    SIZE[size].track,
    // Untitled UI's only interactive fill change is checked + hover; no unchecked-hover
    // and no press/active state.
    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer data-[checked]:hover:bg-brand-solid_hover"
  );
  const thumb = cn(THUMB_BASE, SIZE[size].thumb);
  return /* @__PURE__ */ jsx(
    OptionRow,
    {
      size,
      bordered,
      disabled,
      label,
      hint,
      labelId,
      hintId,
      className,
      control: /* @__PURE__ */ jsx(
        Switch$1.Root,
        {
          ...rest,
          id: resolvedId,
          disabled,
          "aria-labelledby": hasLabel ? labelId : rest["aria-labelledby"],
          "aria-describedby": hasHint ? hintId : rest["aria-describedby"],
          onCheckedChange: onCheckedChange ? (checked, details) => onCheckedChange(checked, details.event) : void 0,
          className: track,
          children: /* @__PURE__ */ jsx(Switch$1.Thumb, { className: thumb })
        }
      )
    }
  );
}

export { Switch };
//# sourceMappingURL=chunk-S55JKMG7.js.map
//# sourceMappingURL=chunk-S55JKMG7.js.map