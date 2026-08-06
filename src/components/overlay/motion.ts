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
 *
 * **`data-[closed]:opacity-0` is load-bearing, and it is what replaced a `data-[closed]:hidden`
 * on the two call sites.** The reason that class existed is real — a `keepMounted` scrim carries
 * no opacity-0 once it has SETTLED closed (the two rules below key off the transition frames,
 * not the resting state), so without something it would sit at full opacity and blanket the
 * page. But `display: none` also **cancels a running transition**, and Base UI stamps
 * `data-closed` and `data-ending-style` on the SAME frame — so the scrim was `display: none`
 * from frame 1 of every dismissal and the exit fade never played once, in Dialog or Drawer. It
 * blinked off while the panel was still moving. Resting transparency is the actual requirement,
 * so state it as opacity; `pointer-events-none` covers the click-blocking half.
 */
export const BACKDROP_MOTION = cn(
  "transition-opacity duration-200 ease-out",
  "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
  "data-[closed]:pointer-events-none data-[closed]:opacity-0"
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

/**
 * The drawer's curve, in BOTH directions — the panel travels its whole width, and at that
 * distance the easing is what the eye reads, not the duration.
 *
 * It replaced an `ease-out` enter ＋ `ease-in` exit, both of which traced badly on a 400px panel:
 *
 * - **enter** — `ease-out` is `cubic-bezier(0, 0, 0.2, 1)`, and `p1x = 0` means **infinite initial
 *   velocity**. Measured: 88px moved in the first painted frame, then the last 5% crawled for
 *   ~90ms (`4.0 → 3.0 → 2.2 → 1.5 → 0.9 → 0.5 → 0.2%`). A hard launch with a long tail that
 *   never appears to settle.
 * - **exit** — `ease-in` starts near-motionless: 27px of travel in the first 40ms after the key,
 *   then it whipped away. That reads as the panel HESITATING after your input; the perceived lag
 *   was the curve, not the 200ms.
 *
 * This one keeps a fast-but-finite start and lands flat. It serves the exit too, unreversed: its
 * slow tail plays out past the viewport edge, where there is nothing left to look at — so the
 * dismissal still feels immediate without `ease-in`'s dead first frames.
 *
 * It lives in `theme.css` as `--ease-drawer` (a Tailwind v4 theme namespace, hence the utility
 * name below) alongside the two durations, so an app can retune the drawer's motion without a
 * per-call prop. See that block for why the durations sit above UUI's 300ms.
 */
const DRAWER_EASE = "ease-drawer";

/** Enter / exit durations, from `theme.css` — see {@link DRAWER_EASE}. */
const DRAWER_DURATION_IN = "duration-[var(--drawer-duration-in)]";
const DRAWER_DURATION_OUT = "data-[ending-style]:duration-[var(--drawer-duration-out)]";

/**
 * Drawer panel — a full-bleed slide off the anchored edge. No fade and no zoom:
 * the panel is opaque and travels its own width/height, so cross-fading it would
 * read as a second, competing effect (UUI's slideout is a pure `slide-in-from-*`).
 *
 * Timing is a **deliberate half-deviation from UUI**, recorded here so an audit
 * doesn't "correct" it: UUI's `slideout-menu.tsx` is 300ms in / **500ms out**. We
 * land at 400 / 300 (`--drawer-duration-in` / `-out` in `theme.css`) — slower than
 * UUI on the enter, faster on the exit. Both halves are on purpose. The enter goes
 * PAST their 300ms because {@link DRAWER_EASE} front-loads the travel, so an equal
 * number arrived perceptibly sooner than their near-symmetric `ease` — matching the
 * number undershot the feel. The exit stays well under their 500ms because a
 * half-second dismissal fights the house rule stated at the top of this file (the
 * close is snappier than the open) and would be worst exactly where this component
 * lives — a mobile nav drawer you close constantly.
 *
 * `will-change-transform` matches the three popup recipes above. The panel is large
 * and carries `shadow-xl`, so the promoted layer is worth more here than anywhere
 * else in this file — without it the blurred shadow region is a candidate for
 * per-frame repaint on weaker hardware.
 *
 * `translate` MUST be in the transition list (see the TW4 gotcha above). Note that
 * Base UI applies swipe-drag as an inline `transform`, a DIFFERENT CSS property
 * from the `translate` longhand these classes compile to — so the drag and this
 * enter/exit slide compose instead of clobbering one another.
 */
export const DRAWER_POPUP_MOTION = cn(
  "translate-x-0 translate-y-0 will-change-transform",
  "transition-[translate]",
  DRAWER_DURATION_IN,
  DRAWER_EASE,
  DRAWER_DURATION_OUT
);

/**
 * Drawer scrim — {@link BACKDROP_MOTION} put on the PANEL's clock and curve.
 *
 * The shared 200ms fade is right for a Dialog, whose popup is also 200ms, but against a
 * 300ms drawer it finished ~100ms early: the page had gone fully dark while the panel was
 * still visibly travelling, so the two halves of one gesture ran on visibly different clocks.
 * UUI's slideout drives scrim and panel off a single pair of durations for exactly this reason.
 */
export const DRAWER_BACKDROP_MOTION = cn(BACKDROP_MOTION, DRAWER_DURATION_IN, DRAWER_EASE, DRAWER_DURATION_OUT);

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
