/**
 * Every Tailwind class map the calendar draws, keyed by size — the `avatar/shared.ts` pattern.
 *
 * **Semantic roles only** (AGENTS §7). A raw ramp stop here is blocked at three layers: the edit-time
 * hook, the eslint `no-restricted-syntax` rule, and `pnpm check:component`.
 *
 * ## The size ladder
 *
 * | | `sm` | **`md`** | `lg` |
 * |---|---|---|---|
 * | Slot height (week/day) | 32px | **40px** | 48px |
 * | Month row floor | 88px | **104px** | 120px |
 * | Block text | `text-xs` | **`text-sm`** | `text-sm` |
 * | Bar text | `text-xs` | **`text-xs`** | `text-sm` |
 * | Hour gutter | `w-12` | **`w-14`** | `w-16` |
 *
 * The default is named `md`, as everywhere in this library (`default-size-names-md`). Note the two
 * text rows: a **bar** runs one step below a **block** at every size — see {@link BAR_TEXT}.
 *
 * ## The z-index budget
 *
 * Deliberately low, so a `Table`'s `z-3` thead and `Tabs`' `z-4` sticky strip stay predictable when a
 * calendar sits near either:
 *
 * ```
 * grid + now-line z-0 · chips z-1 · sticky gutter/all-day z-3 · drag ghost z-4
 * ```
 *
 * `z-2` is deliberately vacant. A staggered block used to claim it on hover to lift itself clear of
 * the blocks covering it; that behaviour is gone (see {@link BLOCK_POSITION}), and nothing has
 * replaced it — resting DOM order is what stacks overlapping blocks now.
 *
 * The now-line sits at the BOTTOM of the budget, not above the chips: it marks a time, not a thing,
 * and a rule drawn across the event you are reading takes more than it gives. It still clears the
 * empty grid and the slot hover wash, because those are positioned with an auto z-index and come
 * earlier in the DOM.
 *
 * ## Two things NOT to reach for
 *
 * - **No `opacity-*` on a disabled chip.** A child's `opacity` composites ABOVE the parent `outline`,
 *   so it eats an inset focus ring (`opacity-child-eats-inset-outline`). `text-fg-disabled` +
 *   `pointer-events-none` instead.
 * - **`touch-action: manipulation`, never `none`.** Chips cover most of the grid's surface, and
 *   `none` would kill scroll-by-touch over all of it. The drag layer takes the gesture in
 *   `touchmove` only after its long-press confirms (`src/lib/drag.ts`).
 */
import { ACCENT, FG, SUBTLE, type SemanticColor } from "../../lib/color";

import { MONTH_ROWS } from "./geometry";

import type { CalendarSize } from "./types";

/* ── the ladder ───────────────────────────────────────────────────────────────────────────────── */

/** Height of one `slotDuration` row in week/day view, in px. Pixels because the grid derives every
 *  event offset from the same number — a `rem` would make the geometry depend on the root font size. */
export const SLOT_PX: Record<CalendarSize, number> = { sm: 32, md: 40, lg: 48 };

/**
 * The FLOOR of one month row, in px.
 *
 * A number rather than a class because month view spends it as a grid track —
 * `repeat(6, minmax(<this>, 1fr))`. That template is what makes the six rows EQUAL: in an
 * auto-height grid every `1fr` track resolves to the tallest track's content, so a busy week and an
 * empty one come out the same height. As a per-cell `min-h-*` (what this used to be) they did not —
 * a row with four chips measured 169px against 104px for its neighbours, and the grid read as ragged.
 */
export const MONTH_CELL_MIN_PX: Record<CalendarSize, number> = { sm: 88, md: 104, lg: 120 };

/** The same floor as a template string, for the row container's `grid-template-rows`. */
export function monthRowTemplate(size: CalendarSize): string {
  return `repeat(${MONTH_ROWS}, minmax(${MONTH_CELL_MIN_PX[size]}px, 1fr))`;
}

export const GUTTER_W: Record<CalendarSize, string> = { sm: "w-12", md: "w-14", lg: "w-16" };

export const CHIP_TEXT: Record<CalendarSize, string> = { sm: "text-xs", md: "text-sm", lg: "text-sm" };

/**
 * A **bar**'s text — one step below a block's at every size.
 *
 * A month bar is a line in a 155px cell that also has to hold a time; a week block owns a box tens of
 * pixels tall. Running both at `text-sm` made the month chip 28px tall — taller than the 20px lane
 * the spanning bars beside it occupy, so a cell mixing the two read as two different components.
 */
export const BAR_TEXT: Record<CalendarSize, string> = { sm: "text-xs", md: "text-xs", lg: "text-sm" };

/** Chip padding tracks the text step, so a chip is never taller than its own line box + gutter. */
export const CHIP_PAD: Record<CalendarSize, string> = { sm: "px-1.5 py-0.5", md: "px-2 py-1", lg: "px-2 py-1" };

/** A bar's padding — sized so `BAR_TEXT`'s line box + this equals {@link BAR_PX} exactly, which is
 *  what lets a single-day chip and a spanning bar sit on one baseline in the same cell. */
export const BAR_PAD: Record<CalendarSize, string> = { sm: "px-1.5 py-0.5", md: "px-2 py-0.5", lg: "px-2 py-0.5" };

/** The bar height a month multi-day lane occupies, in px — lane N sits at `N * (BAR + GAP)`. */
export const BAR_PX: Record<CalendarSize, number> = { sm: 18, md: 20, lg: 22 };
export const BAR_GAP_PX = 2;

/* ── the shell ────────────────────────────────────────────────────────────────────────────────── */

/** The root: **no box.** The box is the caller's (`Card`) or the `Popover`'s. */
export const ROOT = "flex min-w-0 flex-col text-primary";

/**
 * The weekday label, in all four views.
 *
 * **Identical to the shipped `DateCalendar`'s** (`date-picker/shared.ts` → `weekday`): 12px,
 * `font-medium`, `text-quaternary`, **no `uppercase`, no `tracking-wide`**. This library ships two
 * calendars and they must not disagree about what a weekday looks like — the uppercase form here was
 * the only one of its kind in `src/components` apart from a `SidebarNavigation` group heading, and it
 * made the two grids read as coming from different libraries when placed on one page.
 */
export const WEEKDAY_HEADER = "text-quaternary text-xs font-medium";

/** Grid lines are hairlines in `border-secondary`; the OUTER edge is a `ring-1 ring-inset`, never a
 *  `border` — a border grows the box 2px where an inset ring does not. */
export const GRID_LINE = "border-secondary";

/**
 * The **sub-hour** rule in week/day view — one stop softer than {@link GRID_LINE}.
 *
 * The grid used to rule the hour and nothing else, on the argument that a 15-minute grid ruled at
 * every step "reads as ruled paper". True, and that is why {@link slotRuleEvery} floors the interval
 * at 30 minutes rather than following `slotDuration` down. But at the default 30-minute slot the
 * consequence was an hour box with no internal reference at all, so an event landing on the half hour
 * had nothing to land ON.
 */
export const GRID_LINE_SUBTLE = "border-tertiary";

/**
 * How many slots apart the {@link GRID_LINE_SUBTLE} rules fall: every slot, but **never finer than
 * the half hour**.
 *
 * `slotDuration` is a snap unit, not a drawing unit. At 30 minutes the two coincide; at 15 or 5 they
 * must not, or the grid gains three to eleven rules per hour and stops reading as a time axis.
 */
export function slotRuleEvery(slotDuration: number): number {
  return Math.max(1, Math.round(30 / slotDuration));
}

/**
 * A bare day numeral — the month cell's, and the week/day column header's.
 *
 * It is a fixed 24px BOX rather than a bare run of text, and every day wears the box whether or not
 * it is today. That is what lets {@link DAY_NUMBER_DISC} paint a disc behind today's numeral without
 * the numeral shifting: give the box only to today and every other cell's number jumps two pixels
 * the moment you navigate onto the current month.
 */
export const DAY_NUMBER = "inline-flex size-6 items-center justify-center rounded-full text-sm tabular-nums text-primary";

/**
 * An **outside-month** numeral. Applied to the numeral itself, never inherited.
 *
 * `OUTSIDE_CELL` used to carry `text-quaternary` and that never landed: `DAY_NUMBER` re-declares its
 * own colour on the numeral, so the cell's inherited value lost every time and an outside numeral
 * measured `gray-600` — pixel-identical to an in-month one. The wash was the only thing telling the
 * two apart. `text-fg-quaternary` is what `DateCalendar` dims its outside days to.
 */
export const DAY_NUMBER_OUTSIDE = "text-fg-quaternary";

/**
 * **Today**, wherever the day is written as a bare numeral: a filled brand disc.
 *
 * Not the agenda's, which prints `"5 Aug"` — a disc around a two-token string reads as a pill, so
 * that view keeps {@link DAY_NUMBER_TODAY}'s brand text.
 */
export const DAY_NUMBER_DISC = "bg-brand-solid font-semibold text-fg-white";

/** Today as TEXT, for the agenda's `"5 Aug"` heading where a disc cannot fit. */
export const DAY_NUMBER_TODAY = "text-brand-secondary font-semibold";

/** An outside-month cell is a WELL, so `bg-sunken` — **not** `bg-secondary`. That role is the
 *  hover/highlight wash at ~21 call sites, and a hover must go lighter in dark while a well must go
 *  darker; one token cannot do both. */
export const OUTSIDE_CELL = "bg-sunken";

/**
 * A slot or day the caller's `canPlace` refuses.
 *
 * Until now this was `cursor-not-allowed` and nothing else — a blackout hour rendered pixel-identical
 * to a free one, so the only reader who learned about it was the one already holding a mouse over it
 * (or a screen-reader user, from the `(unavailable)` in the label). `bg-tertiary` sits one stop
 * STRONGER than the outside-month well, so "blocked" and "another month" stay distinguishable in
 * month view, where a cell can be either.
 */
export const SLOT_UNAVAILABLE = "cursor-not-allowed bg-tertiary";

/** An empty slot's hover: the one deliberately TRANSLUCENT surface role, because a slot rests with
 *  no fill and must step off an unknown host (a card, a striped row, a selected row). */
export const SLOT_HOVER = "hover:bg-ghost-hover";

/** The house focus recipe — an OFFSET outline, matching every control in the library. */
export const FOCUS_RING = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * The now-line: a 1px **brand** rule spanning every column, capped by a dot at the grid's left edge.
 *
 * Brand rather than the error red it used to be. Red is the Google/Outlook convention and it did buy
 * one thing — no default chip tone can be mistaken for it — but "now" is not an error, and the house
 * accent is what every other "you are here" mark in this library uses (today's disc, the focus ring).
 *
 * ## `z-0`: the line goes BEHIND events
 *
 * It marks a time, not a thing, so it must never cut across the event you are actually reading. `z-0`
 * puts it under the chips (`z-1`) while still clearing the slot buttons, which are positioned with an
 * auto z-index and come EARLIER in the DOM — so the line paints over the empty grid and its hover
 * wash, and under anything with content in it.
 *
 * ## The dot marks the AXIS, not the day
 *
 * It sits at the grid's left edge, against the hour gutter. It briefly tracked today's column
 * instead, which was a fix for a real bug — pinned at `-left-1` it had marked Sunday in a week whose
 * Wednesday was today — but the day is already named twice over by the header's brand disc, so a
 * second marker for it was redundant. `left-0` rather than the old `-left-1`: a negative offset hangs
 * the dot over the gutter's own hairline and reads as a smudge on the rule.
 */
export const NOW_LINE = "pointer-events-none absolute inset-x-0 z-0 h-px bg-brand-solid";

/** The dot capping the rule. `-top-1` centres it on the 1px line; `left-0` keeps it off the gutter. */
export const NOW_DOT = "absolute -top-1 left-0 size-2 rounded-full bg-brand-solid";

/** The all-day row and the hour gutter both stick. Sticky resolves against the nearest ancestor
 *  SCROLLPORT, which is why both call sites route through `warnStickyNoScrollport`. */
export const ALL_DAY_ROW = "sticky top-0 z-3 border-b border-secondary bg-primary";
export const HOUR_GUTTER = "sticky left-0 z-3 shrink-0 bg-primary text-quaternary text-xs tabular-nums";

/** The scrollport is a CHILD of the host, never the `Card` itself — a full-bleed Card that IS the
 *  scroller slides its `::after` hairline across the content.
 *
 *  Split in two because the scroll region is now a `ScrollView` (two boxes): the Root takes the
 *  layout and the corner, the VIEWPORT takes `relative` — the time grid measures `gridEl.offsetTop`
 *  against the element that scrolls, so the positioning context has to travel with the scroll. */
export const SCROLLER_ROOT = "min-h-0 flex-1 rounded-[inherit]";
export const SCROLLER_VIEWPORT = "relative rounded-[inherit]";

/* ── the chip ─────────────────────────────────────────────────────────────────────────────────── */

export type ChipVariant = "bar" | "block" | "row";

/** Shared by all three chip shapes. `manipulation`, not `none` — see the header note. */
export const CHIP_BASE =
  "group/chip relative flex min-w-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md text-left font-medium transition-colors duration-100 ease-linear";

/**
 * The wrapper a week/day view puts around a timed block: its inset and its layer. **Nothing moves.**
 *
 * `left` still travels as `--cal-inset` rather than as an inline `left` so the two stay symmetrical
 * with the rest of the class map, but there is no state that overrides it.
 *
 * ## There is deliberately no hover/focus "lift"
 *
 * A staggered block briefly expanded to full width on `hover` / `focus-within`, to un-cover whatever
 * was layered over it. It was removed: a grid where blocks resize under the pointer is worse than
 * one where a tail is covered — the layout moves while you are aiming at it, the thing you were
 * about to click slides out from under the cursor, and a mouse crossing the grid makes three
 * unrelated events flinch on the way.
 *
 * It also solved less than it looked like it did. A block's title sits at its TOP, and a covering
 * block by definition starts LATER — so the title, the time and everything above the overlap are
 * already visible at full width, and only the tail is obscured. The one case it genuinely helped is
 * two events sharing a start instant, where the later one covers the earlier one's title outright;
 * there the reader still has the inset strip, the chip's own tooltip-free accessible name, and the
 * agenda view.
 */
export const BLOCK_POSITION = "absolute right-0 left-(--cal-inset) z-1 px-px";

export const CHIP_VARIANT: Record<ChipVariant, string> = {
  // A month bar spans days, so it must not grow its row: one line, clipped.
  bar: "h-full w-full overflow-hidden whitespace-nowrap",
  // A week/day block is absolutely positioned by the view and fills the box it was given.
  block: "h-full w-full flex-col items-start overflow-hidden",
  // An agenda row is in normal flow and may wrap onto a second line.
  row: "w-full",
};

/** Resting fill: the tone's soft wash + its on-tint label + a pale hairline — `SUBTLE` from the
 *  shared six-tone axis, exactly what a `Badge` uses, so a chip and a badge of one colour match. */
export function chipTone(color: SemanticColor | undefined): string {
  return SUBTLE[color ?? "brand"];
}

/** The leading dot / glyph tint on that wash. */
export function chipAccent(color: SemanticColor | undefined): string {
  return ACCENT[color ?? "brand"];
}

/** A time range printed inside a block, one step down from the title. */
export const CHIP_TIME = "text-xs font-normal opacity-90 tabular-nums";

/** Disabled: no `opacity-*` (it would eat the focus outline) — mute the text and stop the pointer. */
export const CHIP_DISABLED = "cursor-default text-fg-disabled pointer-events-none";

/** While this chip is the source of a live drag. The same treatment the tree's reorder uses, so the
 *  library has ONE drag idiom. */
export const CHIP_DRAGGING = "opacity-50";

/**
 * Where a timed block starts, as a **percentage inset from its column's left edge**.
 *
 * ## Stagger, not equal columns
 *
 * `packOverlaps` hands back `column` / `columns` — the classic "N concurrent events, N equal
 * columns" answer. Rendered literally that meant two overlapping events each got `1/2` of a 94px
 * week column: **46px**, in which "Design review" and "1:1 with Olivia" both truncated to two words.
 * The width was spent on empty space to the right of each title.
 *
 * So the column INDEX survives and the column WIDTH does not: every block runs to its column's right
 * edge and is inset by its index, layering over the one before it. What a later event covers is the
 * earlier one's TAIL — a covering block starts later by definition, and a block's title and time sit
 * at its top, so both stay readable at full width without any reveal-on-hover.
 *
 * ## Why the step shrinks
 *
 * A fixed step would run out of column: five concurrent events at 16% would leave the last one 36%.
 * `50 / (columns - 1)` is the step at which the LAST block still gets half the column, and the 16%
 * cap keeps the common two-event case from wasting an eighth of the width on an inset it does not
 * need. Percentages, not pixels — this file may not measure the DOM (see `geometry.ts`), and a pixel
 * step would need the column width to know whether it still fits.
 */
export function blockInsetPercent(column: number, columns: number): number {
  if (columns <= 1 || column === 0) return 0;
  return column * Math.min(16, 50 / (columns - 1));
}

/**
 * A block's resize edge — a **6px** hit zone, not a 1px border.
 *
 * An edge you cannot reliably hit is not an affordance; 6px is the smallest band that survives a
 * trackpad. `touch-manipulation` rather than `none` for the same reason the chip uses it: these zones
 * sit on top of a vertically scrolling grid.
 */
export const RESIZE_ZONE = "absolute inset-x-0 z-1 h-1.5 cursor-ns-resize touch-manipulation";

/** The drag ghost: same box as the source, brand ring, `z-4`, and `transition-none` — a transition on
 *  a snapping element reads as lag. */
export const GHOST = "pointer-events-none absolute z-4 rounded-md ring-2 ring-brand shadow-lg transition-none";
export const GHOST_INVALID = "ring-error_subtle cursor-not-allowed";

/** The muted "+N more" trigger a month cell shows past its lane budget. */
export const MORE_TRIGGER = "w-full rounded-md px-1 text-left text-xs font-medium text-tertiary hover:bg-ghost-hover hover:text-primary";

/** The tone-coloured text used by an agenda row's time column. */
export function agendaTime(color: SemanticColor | undefined): string {
  return FG[color ?? "neutral"];
}

/* ── responsive ───────────────────────────────────────────────────────────────────────────────── */

/**
 * The `@container` wrapper class.
 *
 * **An element can never match a container query against its OWN container** — `@container` resolves
 * to the nearest ANCESTOR. Pagination's `density` did nothing at the desktop tier for a week because
 * of exactly this, and every gate passed. So the query goes on this wrapper and the grid is a
 * descendant.
 */
export const CONTAINER = "@container/cal min-w-0";

/**
 * Week view's narrow degrade: one column, the six non-focused days hidden, hour axis intact.
 *
 * Pure CSS, so there is **no** `ResizeObserver`, **no** first-paint flash, **no** hydration mismatch,
 * and **no** `effectiveView` — `cal.view` is never mutated, so a caller's view switcher never
 * visibly jumps to "Day".
 *
 * **The spelling is `@max-<size>/<name>:`, not `max-@<size>/<name>:`.** Tailwind v4 puts the `max-`
 * INSIDE the `@` variant; the outer form is not a variant at all, so it generates **no CSS** and the
 * class is silently inert — which is exactly how all four of these shipped dead. There is no build
 * error and no gate for an unknown utility, so the only tell is that the degrade never fires.
 */
export const WEEK_NARROW_HIDE = "@max-2xl/cal:hidden";
export const WEEK_NARROW_COLS = "grid-cols-[repeat(7,minmax(0,1fr))] @max-2xl/cal:grid-cols-1";

/** Month view keeps its 7 columns and turns chips into dots. */
export const MONTH_CHIP_NARROW = "@max-lg/cal:hidden";
export const MONTH_DOT_NARROW = "hidden @max-lg/cal:flex";
