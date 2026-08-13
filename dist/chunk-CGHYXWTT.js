import { XIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-RJTVCA62.js';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import 'react';
import { jsx } from 'react/jsx-runtime';

// src/components/button/labels.ts
var CLOSE_BUTTON_LABELS = {
  close: "Close"
};
var BASE = "flex cursor-pointer items-center justify-center rounded-lg p-2 outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0 [&_svg]:transition-colors [&_svg]:duration-100 [&_svg]:ease-linear";
var SIZE = {
  xs: "size-7 [&_svg]:size-4",
  sm: "size-9 [&_svg]:size-5",
  md: "size-10 [&_svg]:size-5",
  lg: "size-11 [&_svg]:size-6"
};
var THEME = {
  light: "text-fg-quaternary hover:bg-secondary hover:text-fg-quaternary_hover",
  dark: "text-white/70 hover:bg-white/20 hover:text-white"
};
function CloseButton(props) {
  const { render, size = "sm", theme = "light", label, labels, disabled = false, type = "button", className, ...rest } = props;
  const t = useLabels("closeButton", CLOSE_BUTTON_LABELS, labels);
  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps(
      {
        type,
        className: cn(BASE, SIZE[size], THEME[theme], className),
        children: /* @__PURE__ */ jsx(XIcon, {}),
        disabled,
        "aria-label": label ?? t.close
      },
      rest
    )
  });
}

export { CloseButton };
//# sourceMappingURL=chunk-CGHYXWTT.js.map
//# sourceMappingURL=chunk-CGHYXWTT.js.map