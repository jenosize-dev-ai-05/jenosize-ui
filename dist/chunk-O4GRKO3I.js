import { cn } from './chunk-ZSNJ6UA3.js';

// src/components/overlay/motion.ts
var POPUP_SLIDE = cn(
  "data-[side=top]:data-[ending-style]:translate-y-0.5 data-[side=top]:data-[starting-style]:translate-y-0.5",
  "data-[side=bottom]:data-[ending-style]:-translate-y-0.5 data-[side=bottom]:data-[starting-style]:-translate-y-0.5",
  "data-[side=left]:data-[ending-style]:translate-x-0.5 data-[side=left]:data-[starting-style]:translate-x-0.5",
  "data-[side=right]:data-[ending-style]:-translate-x-0.5 data-[side=right]:data-[starting-style]:-translate-x-0.5"
);
var POPUP_MOTION_HOST = cn(
  "origin-[var(--transform-origin)] will-change-transform",
  "transition-[opacity,translate] duration-150 ease-out",
  "has-[[data-ending-style]]:duration-100 has-[[data-ending-style]]:ease-in",
  "has-[[data-ending-style]]:opacity-0 has-[[data-starting-style]]:opacity-0",
  "has-[[data-side=top][data-ending-style]]:translate-y-0.5 has-[[data-side=top][data-starting-style]]:translate-y-0.5",
  "has-[[data-side=bottom][data-ending-style]]:-translate-y-0.5 has-[[data-side=bottom][data-starting-style]]:-translate-y-0.5",
  "has-[[data-side=left][data-ending-style]]:translate-x-0.5 has-[[data-side=left][data-starting-style]]:translate-x-0.5",
  "has-[[data-side=right][data-ending-style]]:-translate-x-0.5 has-[[data-side=right][data-starting-style]]:-translate-x-0.5"
);
var POPUP_MOTION = cn(
  "origin-[var(--transform-origin)] will-change-transform",
  "transition-[opacity,translate] duration-150 ease-out",
  "data-[ending-style]:duration-100 data-[ending-style]:ease-in",
  "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
  POPUP_SLIDE
);
var TOOLTIP_MOTION = cn(
  "origin-[var(--transform-origin)] will-change-transform",
  "transition-[opacity,translate,scale] duration-150 ease-out",
  "data-[ending-style]:ease-in",
  "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
  "data-[ending-style]:scale-95 data-[starting-style]:scale-95",
  POPUP_SLIDE
);
var BACKDROP_MOTION = cn(
  "transition-opacity duration-200 ease-out",
  "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
  "data-[closed]:pointer-events-none data-[closed]:opacity-0"
);
var DIALOG_POPUP_MOTION = cn(
  "origin-center transition-[opacity,translate,scale] duration-200 ease-out",
  "translate-y-0 scale-100 opacity-100",
  "data-[starting-style]:translate-y-2 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
  "data-[ending-style]:translate-y-2 data-[ending-style]:scale-95 data-[ending-style]:opacity-0"
);
var DRAWER_EASE = "ease-drawer";
var DRAWER_DURATION_IN = "duration-[var(--drawer-duration-in)]";
var DRAWER_DURATION_OUT = "data-[ending-style]:duration-[var(--drawer-duration-out)]";
var DRAWER_POPUP_MOTION = cn(
  "translate-x-0 translate-y-0 will-change-transform",
  "transition-[translate]",
  DRAWER_DURATION_IN,
  DRAWER_EASE,
  DRAWER_DURATION_OUT
);
var DRAWER_BACKDROP_MOTION = cn(BACKDROP_MOTION, DRAWER_DURATION_IN, DRAWER_EASE, DRAWER_DURATION_OUT);
var DRAWER_SLIDE = {
  left: "data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
  right: "data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
  top: "data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full",
  bottom: "data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full"
};

export { BACKDROP_MOTION, DIALOG_POPUP_MOTION, DRAWER_BACKDROP_MOTION, DRAWER_POPUP_MOTION, DRAWER_SLIDE, POPUP_MOTION, POPUP_MOTION_HOST, TOOLTIP_MOTION };
//# sourceMappingURL=chunk-O4GRKO3I.js.map
//# sourceMappingURL=chunk-O4GRKO3I.js.map