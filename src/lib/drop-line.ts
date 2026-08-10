/**
 * The **drop line** — the rule that says *"the thing you are carrying lands HERE"*.
 *
 * Three components drew this independently (Tree's `before`/`after` rule, a board's between-cards
 * rule and its between-columns one) and the 2px thickness matched by coincidence rather than by
 * construction: nothing connected them, so nothing would have caught a drift.
 *
 * ## The axis consts are the whole point
 *
 * A drop line is 2px on its THIN axis and stretches on the other, so the two spellings are
 * {@link DROP_LINE_Y} (a horizontal rule between stacked rows) and {@link DROP_LINE_X} (a vertical
 * rule between side-by-side columns). Naming them by the axis they SEPARATE rather than by the
 * dimension they set is deliberate — `h-0.5` reads as a height and tells the reader nothing about
 * which way the list runs.
 *
 * ## What this does NOT own: how many times the line is rendered
 *
 * Placement stays the host's, and so does the arithmetic that decides which gap is active. That is
 * not an oversight — an in-flow line (a sibling `<li>`) and an absolutely-positioned one (a rule
 * inside a row) cannot share a placement rule the way a ghost can. The trap to know, because it has
 * already been paid for once: **an in-flow line must be owned by exactly ONE neighbour.** Asking
 * both the card above the gap and the card below it renders the same position twice, which reads as
 * a doubled line at every interior position and a single one at the two ends. Draw the LEADING line
 * only, and make the tail the one special case.
 *
 * The second trap, same class and also paid for once: **an in-flow line in a `gap`-ed list costs a
 * whole GAP, not 2px.** A new flex/grid child is gapped on both sides, so cancelling the line's own
 * box (`-my-px`) leaves the gap standing and everything below the cursor jumps by it — measured at
 * 8px in a `md` board, on the one gesture that must not move its own target. The margin that buys it
 * back is **−(gap + 2) / 2** per side, which also centres the line in the gap that was already
 * there. It cannot live here: the gap is the HOST's, so the value belongs beside the host's other
 * geometry (`KANBAN_GEOMETRY.cardIndicator`). Two conditions before reaching for it — the list needs
 * a gutter at both ends for the leading/trailing line to ride into (a half-gap outside a scrollport
 * is clipped away, which is why a board's COLUMN rule keeps `-mx-px` and still displaces), and an
 * ABSOLUTE line has none of this: Tree's sits in the row gap and costs nothing by construction.
 */

/**
 * The paint, with no geometry: a brand-coloured, non-interactive rule.
 *
 * `pointer-events-none` because the line sits exactly where the pointer is heading — a hit-testable
 * one would `elementFromPoint` to itself and break the drop resolution it exists to advertise.
 */
export const DROP_LINE = "pointer-events-none rounded-full bg-brand-solid";

/** Between stacked rows: a HORIZONTAL rule, 2px tall. Pair with {@link DROP_LINE}. */
export const DROP_LINE_Y = "h-0.5";

/** Between side-by-side columns: a VERTICAL rule, 2px wide. Pair with {@link DROP_LINE}. */
export const DROP_LINE_X = "w-0.5";
