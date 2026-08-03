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
  "data-[side=top]:data-[ending-style]:translate-y-0.5 data-[side=top]:data-[starting-style]:translate-y-0.5",
  "data-[side=bottom]:data-[ending-style]:-translate-y-0.5 data-[side=bottom]:data-[starting-style]:-translate-y-0.5",
  "data-[side=left]:data-[ending-style]:translate-x-0.5 data-[side=left]:data-[starting-style]:translate-x-0.5",
  "data-[side=right]:data-[ending-style]:-translate-x-0.5 data-[side=right]:data-[starting-style]:-translate-x-0.5"
);

/**
 * The same popup recipe, for a HOST element that wraps the animating popup instead of being it.
 *
 * Needed where our visual box is not the primitive's popup: a `DropdownMenu` with pinned
 * header/footer puts the box on a wrapper, because `role="menu"` may own only rows and a `footer`
 * holding a control would otherwise place a focusable `<button>` inside it. The wrapper has no
 * `data-starting-style` / `data-side` of its own — those live on the Base UI popup nested inside it
 * — so every condition is read through `:has()` on that descendant.
 *
 * Deliberately paired WITH {@link POPUP_MOTION} on the popup itself rather than replacing it: Base
 * UI awaits the popup element's own animations before unmounting, and a popup with nothing to
 * animate resolves instantly, which would cut the wrapper's exit off. Both animate the same
 * properties over the same 150/100ms, so they move as one box.
 */
export const POPUP_MOTION_HOST = cn(
  "origin-[var(--transform-origin)] will-change-transform",
  "transition-[opacity,translate] duration-150 ease-out",
  "has-[[data-ending-style]]:duration-100 has-[[data-ending-style]]:ease-in",
  "has-[[data-ending-style]]:opacity-0 has-[[data-starting-style]]:opacity-0",
  "has-[[data-side=top][data-ending-style]]:translate-y-0.5 has-[[data-side=top][data-starting-style]]:translate-y-0.5",
  "has-[[data-side=bottom][data-ending-style]]:-translate-y-0.5 has-[[data-side=bottom][data-starting-style]]:-translate-y-0.5",
  "has-[[data-side=left][data-ending-style]]:translate-x-0.5 has-[[data-side=left][data-starting-style]]:translate-x-0.5",
  "has-[[data-side=right][data-ending-style]]:-translate-x-0.5 has-[[data-side=right][data-starting-style]]:-translate-x-0.5"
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
  "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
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
  "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
  "data-[ending-style]:scale-95 data-[starting-style]:scale-95",
  POPUP_SLIDE
);

/**
 * Modal scrim (Dialog) — plain opacity fade, 200ms ease-out both ways.
 */
export const BACKDROP_MOTION = cn("transition-opacity duration-200 ease-out", "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0");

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

/**
 * Drawer panel — a full-bleed slide off the anchored edge. No fade and no zoom:
 * the panel is opaque and travels its own width/height, so cross-fading it would
 * read as a second, competing effect (UUI's slideout is a pure `slide-in-from-*`).
 *
 * Timing is a **deliberate half-deviation from UUI**, recorded here so an audit
 * doesn't "correct" it: UUI's `slideout-menu.tsx` is 300ms in / **500ms out**. We
 * keep the 300ms enter but land the exit at 200ms, because a half-second dismissal
 * fights the house rule stated at the top of this file (the close is snappier than
 * the open) and would be worst exactly where this component lives — a mobile nav
 * drawer you close constantly. 200ms also matches `DIALOG_POPUP_MOTION`.
 *
 * `translate` MUST be in the transition list (see the TW4 gotcha above). Note that
 * Base UI applies swipe-drag as an inline `transform`, a DIFFERENT CSS property
 * from the `translate` longhand these classes compile to — so the drag and this
 * enter/exit slide compose instead of clobbering one another.
 */
export const DRAWER_POPUP_MOTION = cn(
  "translate-x-0 translate-y-0 transition-[translate] duration-300 ease-out",
  "data-[ending-style]:duration-200 data-[ending-style]:ease-in"
);

/**
 * Per-side closed offset for `DRAWER_POPUP_MOTION`. The key union is spelled out
 * rather than imported from `drawer/` on purpose: `overlay` is in the graph's
 * FOUNDATION layer (`scripts/build-graph.mjs`), which may not import a control —
 * and even `import type` would register as an edge and fail `pnpm graph:check`.
 */
export const DRAWER_SLIDE: Record<"left" | "right" | "top" | "bottom", string> = {
  left: "data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
  right: "data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
  top: "data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full",
  bottom: "data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full",
};
