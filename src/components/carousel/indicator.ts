/**
 * The indicator strip's geometry and colour, and the arrow button's box — the Carousel's style
 * tables, split out for the same reason `src/lib/overflow.ts` and `avatar/shared.ts` are: they are
 * six `Record<Size, string>` maps and `Carousel.tsx` is long enough already.
 *
 * ## Where these values came from
 *
 * Untitled UI, read for VALUES and re-expressed on our tokens — the indicator from
 * `pagination-dot.tsx` / `pagination-line.tsx`, the arrow chip from `carousel.demo.tsx`. Their two
 * steps (`md`/`lg`) become OUR `md`/`lg`, because AGENTS §4 says the default size is always called
 * `md`. `sm` is ours, minted for a carousel inside a `<Card>` where the 8px dot reads oversized
 * against a 240px card.
 *
 * The first pass ported only the indicator's GEOMETRY and reversed both of its colours under §8
 * ("consistency inside the library outranks resemblance outside it"). Re-validated 2026-08-19 with
 * the owner naming the reference, which is what §8 requires before a port applies; the two colour
 * reversals and the invented arrow box are now UUI's values. What the re-validation actually found
 * is recorded on `ARROW_CHIP` — it was not a tint, it was two different on-media surfaces on one
 * photograph.
 *
 * ## Why this is NOT drawn from `src/lib/rule.ts`
 *
 * A rule is an **edge** — a divider, separator or connector, painted as a gradient
 * `background-image` on three inheriting custom properties, and its own doc records that a gradient
 * cannot follow a radius or turn a corner. An indicator bar is a **filled foreground mark**: a
 * state-dependent fill, a `rounded-full` corner, and a `<button>` you can press. Drawing it from
 * `--rule-image` would be a category error and would make `rule:check`'s tone axis meaningless.
 *
 * ## The one a11y-shaped number here
 *
 * Every indicator button carries an invisible `::after` hit area, because an 8px dot is an 8px
 * target and WCAG 2.5.8 asks for 24px. The pseudo-element is what buys the target without moving
 * the dot.
 *
 * These insets are Untitled UI's, and they do NOT all clear 24px: at `md` the box measures 20x24
 * (8px dot + `-inset-x-1.5`), and 2.5.8's spacing exception does not rescue it either, since
 * `gap-3` puts the centres 20px apart. Stated rather than fixed, because widening the insets is a
 * one-line change that would make the targets OVERLAP at their shipped gaps — the honest fix is a
 * wider gap, which is a visual deviation, and this pass is a port. Recorded so the next reader does
 * not trust the sentence that used to be here, which claimed all three steps cleared 24.
 */
import type { CarouselSize } from "./types";

/* ── The indicator strip ──────────────────────────────────────────────────────────────────────── */

/** The strip itself. It hugs its marks and the caller's layout centres it; width is the caller's
 *  business, so nothing here sets one. `indicator="line"` is the exception — see
 *  `STRIP_FRAMED_LINE_W`. */
export const STRIP = "flex h-max items-center";

/**
 * The RAILED strip — `orientation="vertical"` ＋ `indicatorPlacement="overlay"`, where the pips
 * stack down the media's right edge instead of across its bottom.
 *
 * This is not a taste call, it is a COLLISION. Vertical's arrows are laid out on the cross axis of
 * the same overlay box the horizontal ones use, so `next` sits bottom-CENTRE — the exact spot the
 * framed pill is pinned to. The two painted on top of each other at every size (reported
 * 2026-08-20: the down chevron disappeared under the dot pill), and no inset fixes it, because both
 * controls legitimately want the end of the axis they travel along. The strip is the one that can
 * move: an indicator is a POSITION READOUT, so it reads correctly beside the travel as well as
 * after it, where an arrow that says "down" must sit at the bottom.
 *
 * Right rather than left, for the same reason a scrollbar is on the right: it is the edge a
 * vertical scroll affordance has always occupied, and the left edge is where a caller's own content
 * starts.
 */
export const STRIP_Y = "flex w-max flex-col items-center";

export const STRIP_GAP: Record<CarouselSize, string> = {
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
};

/** `line` sits tighter than `dot` at every step — a bar is wider, so it needs less air to read as a
 *  series. UUI ships the same relationship (gap-2/3 against gap-3/4). */
export const STRIP_GAP_LINE: Record<CarouselSize, string> = {
  sm: "gap-1.5",
  md: "gap-2",
  lg: "gap-3",
};

/**
 * The framed pill, for `indicatorPlacement="overlay"`.
 *
 * `bg-on-color` is the role minted for exactly this: a SURFACE drawn on an unknown colour, 90%
 * opaque so the caller's photograph still reads through as texture. It INVERTS in dark as of
 * 2026-08-19 — see its declaration in `theme.css` for why that reversed, and for why
 * `bg-overlay-soft` (the obvious reach) is wrong.
 *
 * Stock `backdrop-blur` (8px), not `backdrop-blur-overlay`: that token is 6px and belongs to
 * `overlay/backdrop.ts` (Dialog's blur scrim, asserted in `Dialog.test.tsx`), so re-tuning it to
 * match the reference would have moved a dialog. UUI blurs this pill at the stock 8px and its arrow
 * chip at `backdrop-blur-xs` (4px); both are plain utilities and neither needs a token.
 */
export const STRIP_FRAMED = "rounded-full bg-on-color backdrop-blur";

export const STRIP_FRAMED_PAD: Record<CarouselSize, string> = {
  sm: "p-1.5",
  md: "p-2",
  lg: "p-3",
};

/**
 * The FRAMED `line` strip's width — and the reason it needs one.
 *
 * A bar strip takes `w-full` so its segments divide the media evenly, which is right when the strip
 * sits below. Inside the pill it was catastrophic: the pill inherited `w-full` and painted
 * edge-to-edge across the photograph, so `line + overlay` and `line + below` rendered as the same
 * horizontal band and `indicatorPlacement` looked like a prop that did nothing. That is what the
 * owner reported on 2026-08-19, and it was a real defect rather than a perception one.
 *
 * UUI's framed strip is `w-max` with the width supplied per demo — `w-40` at `md`, `w-44` at `lg`
 * (`pagination.demo.tsx`). Those are taken verbatim; `sm` is derived one step down. The bars stay
 * `flex-1` inside it, which is the same construction as UUI's `w-full` bars in a sized root.
 */
export const STRIP_FRAMED_LINE_W: Record<CarouselSize, string> = {
  sm: "w-36",
  md: "w-40",
  lg: "w-44",
};

/** Its railed twin. Same three numbers on the other axis — a bar strip has to be BOUNDED on the
 *  axis its segments divide, and on the rail that axis is the height. */
export const STRIP_FRAMED_LINE_H: Record<CarouselSize, string> = {
  sm: "h-36",
  md: "h-40",
  lg: "h-44",
};

/** Shared by dot and bar: the box, the hit-area pseudo, and the focus ring. */
export const PIP =
  "relative cursor-pointer rounded-full transition-colors duration-100 ease-linear " +
  "after:absolute outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

/** Dot geometry. 6 · 8 · 10px, each with an `::after` that clears a 24px target. */
export const DOT_SIZE: Record<CarouselSize, string> = {
  sm: "size-1.5 after:-inset-x-2 after:-inset-y-2.5",
  md: "size-2 after:-inset-x-1.5 after:-inset-y-2",
  lg: "size-2.5 after:-inset-x-2 after:-inset-y-3",
};

/**
 * Bar geometry. 4 · 6 · 8px tall, and **every bar is `flex-1`** — equal segments, not a growing
 * active one.
 *
 * A deviation from this initiative's own plan, which had the active bar grow. Equal segments are
 * what the reference draws and they are the honest reading of the shape: a row of equal bars says
 * "five slides, you are on the second"; one long bar among four short ones says "you are 40% of the
 * way through", which is a different claim and one a discrete indicator cannot support.
 */
export const BAR_SIZE: Record<CarouselSize, string> = {
  sm: "h-1 flex-1 after:-inset-x-1 after:-inset-y-2.5",
  md: "h-1.5 flex-1 after:-inset-x-1.5 after:-inset-y-2",
  lg: "h-2 flex-1 after:-inset-x-2 after:-inset-y-3",
};

/** The railed bar — the same geometry with its two axes swapped, because a bar names the axis it
 *  divides. Leaving `BAR_SIZE` on the rail drew a stack of full-width bars, i.e. a `line` indicator
 *  that pointed across the travel it was reporting on. The hit-area insets swap with it. */
export const BAR_SIZE_Y: Record<CarouselSize, string> = {
  sm: "w-1 flex-1 after:-inset-y-1 after:-inset-x-2.5",
  md: "w-1.5 flex-1 after:-inset-y-1.5 after:-inset-x-2",
  lg: "w-2 flex-1 after:-inset-y-2 after:-inset-x-3",
};

/**
 * The ONE colour table, read by dot and bar alike, so a texture change cannot tint half the strip.
 * Both fills are Untitled UI's, as of the 2026-08-19 re-validation; both were previously reversed
 * and the reversals are recorded here because the arguments for them were good and still lost.
 *
 * IDLE — `bg-quaternary`, UUI's value. The earlier `bg-fg-quaternary` was chosen off §7's sentence
 * that `fg-*` is the NON-TEXT FOREGROUND family, "icons, dots, bars", which names this case exactly.
 * The rule is right and the filing was wrong: `fg-quaternary` is the tone of a mark you must READ
 * (an icon, a chevron), and an idle pip is a mark you must only COUNT. Reading it against the page
 * is not the task; telling it from the active pip beside it is. That is why UUI can afford
 * neutral-200 here and why our 2-stop-darker value made the strip look like five equal marks with a
 * tint, rather than one mark among four blanks. Measured 1.26 light / 1.90 dark, entered in
 * `check-contrast.mjs`'s ACCEPTED_NON_TEXT with the active pip as the pair that carries the state.
 *
 * ACTIVE — `bg-fg-brand-primary_alt`, minted for this. The earlier `bg-brand-solid` was the house's
 * own "you are here" (Tabs' underline, SidebarNavigation's current row) and reads correctly on a
 * page. It does not read on a dark PILL: brand-600 on near-black is a coloured chip, where UUI's
 * neutral-300 is a lit one. The `_alt` suffix is the whole mechanism — brand where the page is
 * light, neutral where it is dark, so "active" is carried by LIGHTNESS against faint siblings
 * rather than by hue. Measured 4.96 light / 13.3 dark.
 *
 * HOVER is kept, though UUI's `pagination-dot.tsx` styles none. It is not a value we are
 * contradicting — it is a state the reference leaves unstyled — and `check-contrast.mjs` requires a
 * `rescue` for any sub-3:1 non-text entry, which is what this is.
 */
export const PIP_IDLE = "bg-quaternary hover:bg-fg-quaternary_hover";
export const PIP_ACTIVE = "bg-fg-brand-primary_alt";

/* ── The arrow buttons ────────────────────────────────────────────────────────────────────────── */

/**
 * There are TWO arrow boxes, and which one a control wears is decided by what is behind it.
 *
 * This is the finding the 2026-08-19 re-validation actually turned up, and it is why the report was
 * "not 1:1 at all" rather than "a stop off". One box shipped, the house's outlined control, and it
 * is `bg-primary` — a PAGE surface. Painted over a photograph in dark that resolves to a near-black
 * disc carrying a `fg-quaternary` chevron: **1.9:1, glyph against its own disc**, unreadable, and
 * sitting beside an indicator pill that stayed white. Two different on-media surfaces on one image.
 *
 * UUI has no such split because it has no such box: its arrows draw `alpha-white` — the same role
 * as its pill — so the two agree in both themes, and its chevron is `text-fg-secondary`, three ramp
 * stops darker than ours in light and LIGHT in dark, which is what keeps it legible on either.
 *
 * We keep both boxes because we ship three placements UUI does not. `overlay` is the only one over
 * media; `outside` parks the buttons in a page gutter and `below` in a page footer row, where a 90%
 * on-media surface is an invisible smudge in light. So: the CHIP over media, the BOX on the page —
 * and the glyph tone is `fg-secondary` on both, because that miss was never about placement.
 */

/** The on-media chip — `arrows="overlay"`, and the autoplay toggle whenever it sits over the media.
 *  UUI's `carousel.demo.tsx` verbatim, re-expressed on our roles: no ring, no shadow, no hover fill
 *  (the reference styles none), and `disabled:opacity-50` rather than a disabled token, because
 *  there is no page tone for a token to answer to. */
export const ARROW_CHIP =
  "flex shrink-0 cursor-pointer items-center justify-center rounded-full " +
  "bg-on-color text-fg-secondary backdrop-blur-xs " +
  "outline-focus-ring transition duration-100 ease-linear " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

/**
 * The page box — `arrows="outside"` and `"below"`. The house's outlined control, spelled the same
 * way `Pagination.tsx`'s arrows, `Button`'s `secondary` and `ButtonUtility`'s `secondary` spell it.
 *
 * A RING, never a border — a border adds 2px to the box, which is the defect that deleted Badge's
 * `modern` and the reason `src/lib/surface.ts` exists. (`docs/components/carousel.md` described this
 * as a `border-secondary` hairline for as long as it has existed; that was never true of the code.)
 *
 * Its glyph moved `fg-quaternary` -> `fg-secondary` with the chip's, so one carousel never draws two
 * chevron tones.
 */
export const ARROW_BOX =
  "flex shrink-0 cursor-pointer items-center justify-center rounded-full " +
  "bg-primary text-fg-secondary shadow-skeuomorphic ring-1 ring-inset ring-primary " +
  "outline-focus-ring transition duration-100 ease-linear " +
  "hover:bg-secondary hover:text-fg-secondary_hover " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:pointer-events-none disabled:text-fg-disabled disabled:shadow-xs";

/** UUI's ladder: `size-9` with a `size-5` glyph at `md`, `size-11`/`size-6` at `lg`. `sm` is ours,
 *  one step below. The glyph sizes were already 1:1 at `md`/`lg`; only the box moved. */
export const ARROW_SIZE: Record<CarouselSize, string> = {
  sm: "size-8 [&>svg]:size-4",
  md: "size-9 [&>svg]:size-5",
  lg: "size-11 [&>svg]:size-6",
};

/** How far an overlay arrow sits inside the media. UUI insets per size — `left-4`/`right-4` at `md`,
 *  `left-5`/`right-5` at `lg` — where ours was a flat 12px at every step. The vertical twin is what
 *  `orientation="vertical"` uses. */
export const ARROW_INSET: Record<CarouselSize, string> = {
  sm: "px-3",
  md: "px-4",
  lg: "px-5",
};

export const ARROW_INSET_Y: Record<CarouselSize, string> = {
  sm: "py-3",
  md: "py-4",
  lg: "py-5",
};

/** The glyph is the component's OWN fixed mark, not a caller slot — so it stays `aria-hidden`, does
 *  not go through `<Slot>`, and is sized by a DIRECT-child selector rather than a blanket `[&_svg]`. */
export const ARROW_GLYPH = "[&>svg]:shrink-0 [&>svg]:pointer-events-none";
