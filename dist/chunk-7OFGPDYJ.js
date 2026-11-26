import { ruleBox, rulePaint } from './chunk-EVINS473.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { Separator as Separator$1 } from '@base-ui/react/separator';
import { jsx } from 'react/jsx-runtime';

var VERTICAL_LENGTH = {
  sm: "h-3",
  md: "h-5",
  full: "self-stretch"
};
var BASE = "shrink-0 border-none";
function Separator(props) {
  const {
    orientation = "horizontal",
    texture = "line",
    tone = "default",
    length = "md",
    weight = "hairline",
    decorative = false,
    className,
    render
  } = props;
  const axis = orientation === "horizontal" ? "y" : "x";
  return /* @__PURE__ */ jsx(
    Separator$1,
    {
      orientation,
      render,
      "aria-hidden": decorative || void 0,
      className: cn(
        BASE,
        orientation === "horizontal" ? "w-full" : VERTICAL_LENGTH[length],
        ruleBox(texture, axis, weight),
        rulePaint({ texture, axis, tone, weight }),
        className
      )
    }
  );
}
Separator.displayName = "Separator";

export { Separator };
//# sourceMappingURL=chunk-7OFGPDYJ.js.map
//# sourceMappingURL=chunk-7OFGPDYJ.js.map