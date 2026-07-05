import { cn } from "../../lib/cn";

/* -------------------------------------------------------------------------- */
/*  Overlay motion — internal scaffold (not exported from src/index.ts).       */
/*                                                                             */
/*  Single source of truth for anchored-popup and scrim enter/exit motion.     */
/*  Base UI drives it via the `data-[starting-style]` / `data-[ending-style]`  */
/*  transition attributes; we express Untitled UI's visual recipe on top.      */
/*                                                                             */
/*  Tailwind v4 gotcha (the whole reason this file exists): `scale-*` and      */
/*  `translate-*` compile to the standalone CSS `scale:` / `translate:`        */
/*  longhands, NOT the `transform` shorthand. So a popup that animates those   */
/*  MUST list them in `transition-[…]` — `transition-[opacity,transform]`      */
/*  transitions nothing but opacity and the move/scale snaps instantly.        */
/* -------------------------------------------------------------------------- */

/**
 * 2px directional slide keyed off Base UI's `data-side`. Both the entering and
 * exiting frames carry the same offset, so the popup slides toward the trigger
 * on open and back away on close (matches UUI's `slide-in-from-*-0.5`).
 */
export const POPUP_SLIDE = cn(
  "data-[side=top]:data-[starting-style]:translate-y-0.5 data-[side=top]:data-[ending-style]:translate-y-0.5",
  "data-[side=bottom]:data-[starting-style]:-translate-y-0.5 data-[side=bottom]:data-[ending-style]:-translate-y-0.5",
  "data-[side=left]:data-[starting-style]:translate-x-0.5 data-[side=left]:data-[ending-style]:translate-x-0.5",
  "data-[side=right]:data-[starting-style]:-translate-x-0.5 data-[side=right]:data-[ending-style]:-translate-x-0.5"
);

/**
 * Menu / Select / Combobox popups — UUI recipe: fade + 2px directional slide,
 * **no zoom**. Asymmetric timing (enter 150ms ease-out, exit 100ms ease-in) so
 * the close feels snappier than the open. Growth origin at the trigger anchor.
 */
export const POPUP_MOTION = cn(
  "origin-[var(--transform-origin)] will-change-transform",
  "transition-[opacity,translate] duration-150 ease-out",
  "data-[ending-style]:duration-100 data-[ending-style]:ease-in",
  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
  POPUP_SLIDE
);

/**
 * Tooltip popup — UUI recipe: fade + `zoom-95` + 2px directional slide. Duration
 * stays 150ms both ways (UUI leaves it at the plugin default); only the easing
 * flips out→in. Needs `scale` in the transition list for the zoom to animate.
 */
export const TOOLTIP_MOTION = cn(
  "origin-[var(--transform-origin)] will-change-transform",
  "transition-[opacity,translate,scale] duration-150 ease-out",
  "data-[ending-style]:ease-in",
  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
  "data-[starting-style]:scale-95 data-[ending-style]:scale-95",
  POPUP_SLIDE
);

/**
 * Modal scrim (Dialog) — plain opacity fade, 200ms ease-out both ways.
 */
export const BACKDROP_MOTION = cn(
  "transition-opacity duration-200 ease-out",
  "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
);

/**
 * Modal popup (Dialog) — fade + 8px rise + `zoom-95`, 200ms ease-out both ways,
 * growing from center. `translate`/`scale` MUST be in the transition list (see
 * the TW4 gotcha above).
 */
export const DIALOG_POPUP_MOTION = cn(
  "origin-center transition-[opacity,translate,scale] duration-200 ease-out",
  "translate-y-0 scale-100 opacity-100",
  "data-[starting-style]:translate-y-2 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
  "data-[ending-style]:translate-y-2 data-[ending-style]:scale-95 data-[ending-style]:opacity-0"
);
