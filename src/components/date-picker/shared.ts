/**
 * Every Tailwind class the two grids draw, as one map keyed by react-day-picker's own element names —
 * the `avatar/shared.ts` / `calendar/shared.ts` pattern.
 *
 * **Semantic roles only** (AGENTS §7). A raw ramp stop here is blocked at three layers: the edit-time
 * hook, the eslint `no-restricted-syntax` rule, and `pnpm check:component`.
 *
 * The KEYS are plain strings, not rdp's `UI`/`DayFlag`/`SelectionState` enums, so this file does not
 * import react-day-picker (only `day-picker.tsx` may). `day-picker.tsx` assembles them into the
 * `classNames` object; a key that stops existing in a future rdp major shows up there, in one place.
 *
 * ## The size ladder
 *
 * | | `sm` | **`md`** | `lg` |
 * |---|---|---|---|
 * | Cell | 32px | **40px** | 44px |
 * | Day text | `text-xs` | **`text-sm`** | `text-sm` |
 *
 * The default is named `md`, as everywhere in this library (`default-size-names-md`).
 *
 * ## The neutral wash ladder (and why it is translucent)
 *
 * The grid's three neutral fills — a day's hover, today's pill, a range band — are ported from
 * Untitled UI, which spells them with exactly TWO values: `bg-primary_hover` **and** `bg-secondary`
 * are the same gray (gray-50 light / neutral-900 dark), and `bg-secondary_hover` is one step up
 * (gray-100 / neutral-800). So a hover, a today pill and a range band are one colour there, and
 * their hovers are the other.
 *
 * We cannot use our matching FIXED roles (`bg-secondary` / `bg-tertiary`), even though they resolve
 * to those exact stops: **in dark `bg-secondary` IS `bg-primary_alt`** (both gray-900), so the band and
 * the pill would disappear on every lifted `<Card>` (`<Card shadow="sm">` and up, whose fill steps to
 * `bg-primary_alt`) — the surface the in-flow calendars are placed on. UUI never hits this because its
 * calendar only ever floats on `bg-primary`.
 *
 * So the two values are the two TRANSLUCENT neutral roles, which composite against an unknown host
 * instead of replacing it (the argument `--color-bg-ghost-hover` was minted for):
 *
 * | | role | vs UUI |
 * |---|---|---|
 * | hover · today pill · range band | `bg-ghost-hover` (6%) | their gray-50 step |
 * | their hovers | `bg-selected` (10%) | their gray-100 step |
 *
 * ## Four things NOT to reach for
 *
 * - **No `opacity-*` on a disabled day.** A child's `opacity` composites ABOVE the parent `outline`,
 *   so it eats an inset focus ring. `text-fg-disabled` + `pointer-events-none` instead.
 * - **No box on the root.** The grid is content; the surface belongs to whoever places it (`Card` in
 *   flow, `Popover` in a picker). That is what lets one grid serve both.
 * - **No `border` on a range edge.** A `border` grows the box 2px where a `ring-1 ring-inset` does
 *   not — the defect that deleted Badge's `modern` — and a day cell is a fixed square.
 * - **`aria-disabled:`, not `disabled:`, on the nav buttons.** rdp marks a boundary month's arrow
 *   with `aria-disabled` + `tabIndex={-1}` and never sets the `disabled` ATTRIBUTE (deliberately —
 *   a disabled button leaves the keyboard user with nothing to announce). A `disabled:` variant here
 *   would simply never match, and the arrow would keep its live hover at the end of the range.
 */
import { cn } from "../../lib/cn";

import type { DateCalendarSize } from "./types";

/* ── the ladder ───────────────────────────────────────────────────────────────────────────────── */

/** Cell edge length. A square, so one value drives width and height. */
export const CELL_SIZE: Record<DateCalendarSize, string> = {
  sm: "size-8",
  md: "size-10",
  lg: "size-11",
};

export const DAY_TEXT: Record<DateCalendarSize, string> = { sm: "text-xs", md: "text-sm", lg: "text-sm" };

/** The caption's type step. `text-md` at `lg` only, matching `CONTROL_TEXT`'s own ladder. */
export const CAPTION_TEXT: Record<DateCalendarSize, string> = { sm: "text-sm", md: "text-sm", lg: "text-md" };

/** Gap between the two months of a range grid. */
export const MONTHS_GAP: Record<DateCalendarSize, string> = { sm: "gap-4", md: "gap-6", lg: "gap-6" };

/* ── the shared recipes ───────────────────────────────────────────────────────────────────────── */

/** The house focus recipe — an OFFSET outline, matching every control in the library. Sits on the
 *  day BUTTON, and the negative offset is what keeps it inside its own square rather than under the
 *  neighbouring cell's fill. */
const FOCUS_RING = "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2";

/** A day cell's radius. `rounded-lg` is `CONTROL_RADIUS` (8px) — the same corner every bar control in
 *  the library uses, so a grid inside a popover matches the trigger that opened it. */
const DAY_RADIUS = "rounded-lg";

/** The solid brand chip a chosen day wears — shared by `single` mode's `selected` and by a range's two
 *  ENDS, so the two can never drift apart on what "picked" looks like.
 *
 *  **The `today` dot travels on a custom property, not on `currentColor`.** The dot has to be brand
 *  under a gray numeral (today, resting) and white on this fill (today, picked) — two colours that
 *  `bg-current` cannot both give once today's numeral is gray rather than brand. Re-declaring
 *  `after:bg-*` here instead would be a second rule of EQUAL specificity racing `today`'s on class
 *  EMISSION order. So `today` publishes `--dot` on the `<td>` and this recipe republishes it on the
 *  `<button>`: an own declaration always beats an inherited one, which is a CASCADE rule and not a
 *  specificity contest, so there is nothing to race. A range MIDDLE sets nothing and keeps the
 *  inherited brand — which is exactly right, since a mid-band today wears no chip.
 *
 *  The `[&>button]` (direct-child) form is deliberate: these classes land on the `<td>` and reach the
 *  button inside it, which compiles to `.cls > button` — a MORE specific selector than the button's own
 *  `.hover\:bg-x:hover`, so the state fill wins over the resting hover wash by specificity rather than
 *  by emission order. */
const SELECTED_FILL = cn(
  "text-fg-white",
  "[&>button]:bg-brand-solid [&>button]:font-medium [&>button]:text-fg-white [&>button]:hover:bg-brand-solid_hover",
  "[&>button]:[--dot:var(--color-fg-white)]"
);

/** The nav arrow: the house's BARE ghost square, taken from `Pagination`'s neutral page button
 *  (`PAGE_BUTTON_IDLE.neutral`). Not the outlined `ARROW_BOX` recipe — that one marks "this is a
 *  control you press" in a strip of values you pick, and a caption row has no values in it.
 *
 *  The one value that is NOT Pagination's: the box is 32px, not 36px, because a caption row is 32px
 *  tall (`month_caption`) and the arrows are absolutely positioned into it — the two have to agree or
 *  the arrows sit off-centre. Same size Untitled UI's calendar header uses. */
const NAV_BUTTON = cn(
  "absolute top-0 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg",
  "text-fg-quaternary transition-colors duration-100 ease-linear hover:bg-ghost-hover hover:text-secondary",
  // See the header: rdp uses `aria-disabled`, never the attribute.
  "aria-disabled:pointer-events-none aria-disabled:text-fg-disabled",
  "[&>svg]:size-5 [&>svg]:shrink-0",
  FOCUS_RING
);

/* ── the map ──────────────────────────────────────────────────────────────────────────────────── */

/**
 * The class for every rdp element we style, keyed by its element name.
 *
 * Anything not listed here keeps rdp's own default class string, which is inert because we never
 * import `style.css` — so an unstyled key renders unstyled rather than wrongly styled. Every key that
 * paints anything visible is in this map.
 */
export interface DayGridClasses {
  root: string;
  months: string;
  month: string;
  month_caption: string;
  caption_label: string;
  button_previous: string;
  button_next: string;
  dropdowns: string;
  dropdown: string;
  dropdown_root: string;
  month_grid: string;
  weekdays: string;
  weekday: string;
  week: string;
  day: string;
  day_button: string;
  today: string;
  outside: string;
  disabled: string;
  hidden: string;
  selected: string;
  range_start: string;
  range_middle: string;
  range_end: string;
}

/**
 * Which state owns the brand fill, per the shape of the current selection.
 *
 * - `single` — one chosen day; there are no `range_*` classes at all.
 * - `range-open` — a range with a `start` and no `end` yet, i.e. between the two clicks.
 * - `range-complete` — both ends set.
 *
 * @see dayGridClasses's `selection` param for why this is three values and not `mode`.
 */
export type SelectionPaint = "single" | "range-open" | "range-complete";

/**
 * @param selection  which state paints the brand fill. **This is not cosmetic, and it is why the param
 *   is not simply `mode`.** rdp puts `selected` on a range's cells *as well as*
 *   `range_start`/`range_middle`/`range_end`, and it joins its class strings with a plain space — no
 *   `tailwind-merge`. So a `selected` that painted a fill and a `range_middle` that cancelled it would
 *   be two `[&>button]:bg-*` rules of EQUAL specificity on one element, decided by Tailwind's
 *   class-EMISSION order rather than by anything in this file (the same trap that silently grew a 24px
 *   chip to 28px inside Combobox). So `selected` yields the fill to the three range states — but ONLY
 *   once they exist.
 *
 *   And they do not exist while the range is half-open: rdp gates `range_start`/`range_end` on
 *   `from && to` (`DayPicker.js`) and `range_middle` on `rangeIncludesDate(…, excludeEnds)`, which is
 *   false everywhere without a `to`. A `mode === "range"` that always blanked `selected` therefore left
 *   the day the user had just clicked wearing **nothing** — the first click of every range read as a
 *   no-op until the second one landed. At `range-open` the start day is the only `selected` cell and no
 *   range class is emitted, so it takes the fill with nothing to race.
 */
export function dayGridClasses(size: DateCalendarSize, months: 1 | 2, selection: SelectionPaint): DayGridClasses {
  return {
    /* The root draws NO box — see the header. It sets the type family + base colour only, so a grid
       dropped onto an unstyled surface still inherits the library's font.

       The colour is `fg-secondary` (gray-700), not `fg` (gray-900), and it is set HERE rather than on
       the day button so that the four per-day states can keep overriding it from the `<td>` by plain
       inheritance — a `text-*` on `day_button` would out-specify every one of them. A calendar reads
       as a field of values to choose between, not as body copy; gray-900 numerals made the whole grid
       shout, and it is the one colour Untitled UI's grid and ours had genuinely different. */
    root: "text-secondary",

    /* Two months sit side by side and **wrap** when their parent is too narrow — plain `flex-wrap`,
       deliberately NOT a container query.

       Two reasons, both load-bearing. (1) A `@container` needs `container-type: inline-size`, which is
       inline-size CONTAINMENT: the element's own width stops depending on its contents. The grid's host
       inside a picker is a `w-max` (shrink-to-fit) popup, so a contained grid root would collapse the
       popup it is meant to size. (2) A query threshold is a second truth about how wide two months are
       — and `@md` (448px) was already wrong, because two `md` months are 584px, so the row engaged and
       then overflowed. Wrapping needs no threshold at all: it reflows at exactly the width where the
       months stop fitting, at every `size`. */
    months: cn("flex flex-wrap", months === 2 && MONTHS_GAP[size]),

    /* `relative`, because the two nav arrows are absolutely positioned into this month's caption row.
       With `navLayout: "around"` rdp puts the PREVIOUS button in the first month and the NEXT button
       in the last one, so at `months={2}` one pair of arrows spans both grids — which is the layout a
       range picker wants — and at `months={1}` they flank that month's own caption.

       `shrink-0` is what keeps the grid honest: a month is exactly 7 cells wide, and a shrinkable flex
       item would be squeezed below that and spill its rows over the neighbouring month (which is
       precisely what `min-w-0` here did). */
    month: "relative flex shrink-0 flex-col gap-3",

    /* `px-8` reserves both arrows' width, so a long month name in a locale like Thai can never slide
       under a chevron — keep it equal to `NAV_BUTTON`'s box. */
    month_caption: cn("flex h-8 items-center justify-center px-8", CAPTION_TEXT[size]),
    /* Shared by the plain caption AND the dropdown's visible label (which appends its own chevron),
       so it has to be a flex line rather than plain text. */
    caption_label: "inline-flex items-center gap-1 font-semibold text-secondary",

    button_previous: cn(NAV_BUTTON, "left-0"),
    button_next: cn(NAV_BUTTON, "right-0"),

    /* The dropdown caption — mounted only when the min/max span makes a year list useful (see
       `day-picker.tsx`). rdp overlays a transparent native `<select>` on the label: the label carries
       the visible chrome, the select carries the hit area and the keyboard. */
    dropdowns: cn("flex items-center gap-1", CAPTION_TEXT[size]),
    dropdown_root:
      "relative inline-flex cursor-pointer items-center rounded-lg px-1.5 hover:bg-ghost-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-focus-ring",
    dropdown: "absolute inset-0 cursor-pointer appearance-none bg-transparent opacity-0",

    /* `w-max`, not `w-full`: the rows are fixed-width flex lines (7 cells), so the table must size to
       them rather than to a parent that may be narrower. */
    month_grid: "w-max",
    /* `weekdays` is a `<tr>` and `week` is a `<tr>`; `flex` on both is what makes the columns line up
       with the fixed-size cells instead of with table auto-layout.

       The `mb-1` on both is the grid's ROW RHYTHM: 4px of air under the weekday initials and between
       every pair of week rows, so a range band reads as a run of separate weeks rather than one solid
       block. It is a MARGIN, not a `gap`, precisely so the band stays gapless HORIZONTALLY. */
    weekdays: "mb-1 flex",
    weekday: cn(
      "flex items-center justify-center font-medium text-secondary",
      CELL_SIZE[size],
      // Tracks the day type scale: the initials head their columns, so a smaller step made the header
      // read as a caption floating above the grid rather than as part of it.
      DAY_TEXT[size]
    ),
    week: "flex last:mb-0 mb-1",

    /* The CELL is the range band's paint surface — a continuous band needs a gapless, un-rounded box —
       so the wash lives here and the button on top stays transparent. `p-0` because a `<td>` would
       otherwise take table padding and break the band.

       `first:`/`last:` round the band where a WEEK ends, not only where the selection does: a band
       that runs into Saturday and resumes on Sunday is two runs on screen, and a square cut on each
       would read as a band clipped by the grid rather than as one that wraps. Invisible on any day
       that carries no fill. */
    day: cn("relative p-0 first:rounded-l-lg last:rounded-r-lg", CELL_SIZE[size]),
    day_button: cn(
      "relative flex size-full cursor-pointer items-center justify-center font-normal tabular-nums transition-colors duration-100 ease-linear",
      DAY_RADIUS,
      DAY_TEXT[size],
      // A ghost's hover wash: the one deliberately TRANSLUCENT surface role, because a day rests with
      // no fill and must step off an unknown host (a card, a popover, a range band). See the header's
      // ladder — this is the same 6% step today's pill and the band wear.
      "hover:bg-ghost-hover hover:font-medium",
      FOCUS_RING
    ),

    /* Today: a brand dot under the numeral, plus the weight — and **no fill of its own**. Untitled UI
       gives it a neutral pill as well; we deliberately do not, because the grid already spends its two
       neutral washes on the hover and the range band, and a third static one made today read as a
       permanently-hovered cell (identical value to the hover, by construction) and as a second kind of
       "chosen" beside the brand chip. A dot is the whole marker: it is the only mark in the grid that
       means "now" rather than "picked", so it should not borrow the vocabulary of either.

       The dot is centred explicitly (`left-1/2` + `-translate-x-1/2`) rather than left to its static
       position — the button is a flex line, so an absolute child with no inline offset lands after the
       numeral, not under it.

       **It travels on `--dot`,** published here on the `<td>` and republished on the `<button>` by
       `SELECTED_FILL` — see its note for why an inherited-vs-own cascade beats a specificity contest.
       `bg-current` used to do this job and can no longer: it followed the numeral, and the numeral is
       now the grid's plain gray rather than brand. */
    today: cn(
      "[--dot:var(--color-text-brand-secondary)] [&>button]:font-medium",
      "[&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:left-1/2 [&>button]:after:size-1",
      "[&>button]:after:-translate-x-1/2 [&>button]:after:rounded-full [&>button]:after:bg-(color:--dot)"
    ),

    /* A day belonging to the flanking month — **the one value NOT taken from Untitled UI.** Theirs is
       `opacity-50` over secondary text, which measures #99A0AA: **2.58:1** on white. An outside day is
       not disabled — it is clickable, and selecting one jumps the grid a month — so it owes AA like any
       other control's text. `fg-subtle` (gray-500) is the faintest stop in the ramp that clears it, at
       4.98:1, and there is nothing between it and the failing one. (An `opacity-*` was never available
       either — see the header: it would fade the focus ring with it.) */
    outside: "text-quaternary",
    /* No `opacity-*` — see the header. */
    disabled: "pointer-events-none text-fg-disabled",
    hidden: "invisible",

    /* The brand fill. Yielded to the three range states ONLY once a range is complete enough for them
       to be emitted — see the `selection` param's note. */
    selected: selection === "range-complete" ? "" : SELECTED_FILL,

    /* The range band. The wash is on the CELL, so it is gapless and continuous across the row; the two
       ends put the solid brand fill on their BUTTON, which sits on top at the full cell size and covers
       the wash under it. So a single-day range (`start === end`, which takes BOTH end classes) is a
       plain rounded brand square, with no half-rounded seam to reconcile.

       **The band is NEUTRAL, and the brand belongs to the two ends alone.** It was `bg-brand-soft`, and
       a purple band next to purple endpoints left the ends — the only two days the user actually
       chose — with nothing to stand out against. A gray run under two brand chips says "these two, and
       everything between" in one read. The wash and its hover are the header's 6% / 10% ladder. */
    range_start: cn("rounded-l-lg bg-ghost-hover", SELECTED_FILL),
    range_end: cn("rounded-r-lg bg-ghost-hover", SELECTED_FILL),
    range_middle: "bg-ghost-hover [&>button]:font-medium [&>button]:hover:bg-selected",
  };
}
