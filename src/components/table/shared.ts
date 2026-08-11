/* Table geometry + state classes. Internal, like `avatar/shared.ts` and the field scaffold —
 * only the public `TableSize` alias is re-exported from `Table.tsx`.
 *
 * Values are ported from Untitled UI's table (a reference NAMED for this component, per AGENTS §8),
 * re-expressed on our semantic `@theme` roles. Two deliberate departures, both bugs in the source:
 *
 *  1. UUI pads `<th>` `px-6` at BOTH sizes while `<td>` is `px-5` at sm — so every small table is
 *     4px out of alignment between its header and its body. Ours pads both from one value.
 *  2. UUI paints a selected row `bg-secondary`, which is also its hover colour, so selection is
 *     invisible the moment the pointer is over the row. Ours uses the brand wash. */

import { cn } from "../../lib/cn";
import { SURFACE_BASE, SURFACE_EDGE_OVERLAY, surfaceBox } from "../../lib/surface";

export type TableSize = "sm" | "md";

/** Divider hairlines vs. alternating fills. ONE union, not a `zebra` boolean — they are two
 *  answers to a single question and only one can win (AGENTS §4). */
export type TableTreatment = "divided" | "striped";

/**
 * Whether a row washes under the pointer.
 *
 * A union rather than a `rowHover?: boolean`, for the reason its sibling `rowClick` is one: the
 * OFF state gets a name (`"none"`, the same word, so the two props read alike) instead of being an
 * unspellable `{false}`, and a third answer can join without a breaking change — "highlight only
 * when the row actually does something" is a real design a boolean cannot express.
 *
 * It is orthogonal to `treatment`, which is the row's RESTING fill: fusing them would make
 * "striped, no hover" unspellable.
 */
export type TableRowHover = "highlight" | "none";

export interface TableGeometry {
  /** Header row height. */
  head: string;
  /** Body row height — a floor, not a cap: a wrapping cell grows the row. */
  row: string;
  /** Horizontal padding, shared by `<th>` and `<td>` so columns line up. */
  px: string;
  /** The same value as a length, for the cells that have to compute a padding (tree indent). */
  pxValue: string;
  /** Body cell vertical padding. */
  cellPy: string;
  /** Header cell vertical padding. */
  headPy: string;
  /** Width of the injected selection column. */
  selectionWidth: string;
  /** Horizontal padding for the injected selection / chevron columns. */
  gutterPx: string;
  /** Padding for the injected row-actions cell — tighter than a data cell. */
  actionsPx: string;
  /** Card-header padding. */
  cardPy: string;
}

export const SIZE: Record<TableSize, TableGeometry> = {
  sm: {
    head: "h-9",
    row: "min-h-14",
    px: "px-5",
    pxValue: "1.25rem",
    cellPy: "py-3",
    headPy: "py-2",
    selectionWidth: "w-9",
    gutterPx: "pl-5 pr-0",
    actionsPx: "px-3",
    cardPy: "py-4",
  },
  md: {
    head: "h-11",
    row: "min-h-18",
    px: "px-6",
    pxValue: "1.5rem",
    cellPy: "py-4",
    headPy: "py-2",
    selectionWidth: "w-11",
    gutterPx: "pl-6 pr-0",
    actionsPx: "px-4",
    cardPy: "py-5",
  },
};

/** The card the table sits in — clipped so the header's fill and the last row respect the radius.
 *  The surface itself is the library's ONE card recipe (`src/lib/surface.ts`), shared with `<Card>`
 *  and the `bordered` option row; only the clipping is the table's own.
 *
 *  A table is FULL-BLEED, so it needs the edge drawn over the content too: the `<thead>` fill and
 *  the row-hover fill both reach the border box and would otherwise paint over the surface's inset
 *  ring. See `SURFACE_EDGE_OVERLAY`.
 *
 *  **Flat, not lifted — the shell's fill has to stay at the page level.** A table draws its own
 *  structure ON that fill: `<thead>`, striped rows and row-hover are all `bg-secondary`, which in
 *  dark is gray-900 — exactly what a LIFTED surface fills with (`bg-primary_alt`, the fill step that
 *  carries elevation where a black shadow cannot). A lifted shell would erase the header band and
 *  the hover feedback in dark in one move. That is why this reads `surfaceBox("outlined", "none")` and
 *  never grew a `shadow` of its own. (Not a visual change: the two were the same pixels until the
 *  fills were split apart.) */
export const SHELL = cn(SURFACE_BASE, surfaceBox("outlined", "none"), SURFACE_EDGE_OVERLAY, "overflow-hidden");

/** Header cell label. Small, heavy, low-contrast — it must read as chrome, not as data. */
export const HEAD_LABEL = "text-xs font-semibold whitespace-nowrap text-fg-quaternary";

/** Body cell type. */
export const CELL_TEXT = "text-sm text-tertiary";

/**
 * A 1px rule drawn as an `::after` pseudo-element rather than a `border-b`.
 *
 * A border participates in layout, so every row would be 1px taller than its size says and the
 * `h-14`/`h-18` steps would stop matching the reference. The pseudo-element takes no space. It is
 * also suppressed under a focus ring, so the ring reads as one unbroken box.
 *
 * That suppression takes TWO clauses, because a focused row is bracketed by two hairlines and
 * neither hides itself: its OWN rule (`focus-visible:`) and the rule belonging to the row ABOVE,
 * which draws just outside its top edge (`:has(+ tr:focus-visible)`). Both sit 1px outside the
 * ring's band once `ROW_CLICKABLE` insets it 3px, so leaving them visible renders a gray line, a
 * 1px gap, then the ring — a doubled edge on two sides and a clean one on the other two. Dropping
 * both is what makes the ring read as a single box.
 *
 * Both clauses are also load-bearing history: at the original `-outline-offset-2` the row's own rule
 * landed INSIDE the ring and painted over it (an `::after` is a positioned descendant, so it paints
 * above its host's `outline`, not under it — measured as 1px ring + 1px `border` gray along the
 * bottom), while the row above's rule touched the top edge and read as 3px. Don't reintroduce
 * either by tightening the offset back.
 *
 * Deliberately not extended to the header's own hairline above row 1 — a sticky `<thead>` detaches
 * from that row on scroll, so hiding it there would erase the header's edge over an unrelated row.
 */
export const ROW_DIVIDER =
  "[&>td]:after:pointer-events-none [&>td]:after:absolute [&>td]:after:inset-x-0 [&>td]:after:bottom-0 [&>td]:after:h-px [&>td]:after:bg-border-secondary last:[&>td]:after:hidden [&:has(+tr:focus-visible)>td]:after:hidden focus-visible:[&>td]:after:hidden";

export const HEAD_DIVIDER =
  "[&>th]:after:pointer-events-none [&>th]:after:absolute [&>th]:after:inset-x-0 [&>th]:after:bottom-0 [&>th]:after:h-px [&>th]:after:bg-border-secondary";

/**
 * The same rule drawn on ONE cell rather than on a row's children.
 *
 * A banded header is two rows, and the cells that have no band above them (the selection gutter,
 * every standalone column, the row-actions slot) live in the FIRST row with `rowSpan={2}` — so
 * {@link HEAD_DIVIDER}, which selects the leaf row's own `<th>`s, never reaches them and the
 * header's bottom rule came out with gaps in it.
 *
 * **Only for a cell that reaches the header's BOTTOM.** A band cell is 1 row tall, so giving it
 * this draws a rule at mid-header — and since adjacent bands sit edge to edge, two of them merge
 * into a single line belonging to neither, ending in a stair-step down to the real bottom edge at
 * the first unbanded column. One header, one hairline.
 */
export const HEAD_DIVIDER_CELL = "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border-secondary";

/** Row background by state. Selected is deliberately NOT the hover colour: a selected row has to
 *  stay legible while the pointer is over it, which is the whole point of showing selection. */
/** The base fill lives on the ROW, not on the cells, so a pinned cell can take `bg-inherit` and
 *  track hover / stripe / selection instead of painting its own opaque fill over them. */
export const ROW_BASE = "relative bg-primary transition-colors duration-100 ease-linear";
export const ROW_HOVER = "hover:bg-secondary";
export const ROW_SELECTED = "bg-brand-primary hover:bg-brand-primary";
/** The zebra fill, applied from the ROW INDEX rather than by `odd:` — see `Table.tsx`. A CSS
 *  `odd:` counts `<tbody>`'s ELEMENT children, and an expanded detail row is one of them, so
 *  inserting a panel inverted the cadence for every row after it. */
export const ROW_STRIPE = "bg-secondary";
/** Hover for a STRIPED table. `ROW_HOVER` is `bg-secondary`, which is the stripe itself — so on a
 *  striped table half the rows had no hover feedback at all. One step further out. */
export const ROW_HOVER_STRIPED = "hover:bg-tertiary";
export const ROW_CLICKABLE =
  // `cursor-pointer` advertises the row to mouse users; the focus ring is what makes the same
  // affordance visible to a keyboard user, who can now actually reach it (WCAG 2.1.1 — see the
  // `tabIndex`/`onKeyDown` pair in `Table.tsx`). Inset, because a `<tr>` cannot be outlined
  // outside the table box without being clipped by the scroll container.
  //
  // Offset **-3**, not -2, so the ring clears the shell's 1px edge overlay. A row is flush with the
  // shell's inner edge, and `SURFACE_EDGE_OVERLAY` paints that hairline at `z-4` — above the row —
  // so at -2 the ring occupied px 0–2 from the row's edge and the overlay covered px 0–1: the LEFT
  // and RIGHT sides measured 1px against 2px top and bottom. At -3 the ring occupies px 1–3, clear
  // of the overlay, and all four sides render the full 2px.
  //
  // Raising the row up the ladder instead (`focus-visible:z-5`) does not work: the ring has to be
  // above the edge overlay, the overlay has to be above the sticky header's fill (that is what it
  // is FOR — the fill was erasing the card's hairline), and the header has to be above the row. The
  // three constraints are cyclic, and a row at `z-5` was measured painting straight over a
  // `stickyHeader`, hiding it. Insetting one more pixel sidesteps the ladder entirely.
  "cursor-pointer outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-3";
/** A disabled row fades its CONTENT, never its own box — a child's `opacity` composites above the
 *  parent's outline, so fading the row would fade its focus ring with it. */
export const ROW_DISABLED = "[&>td]:opacity-50 [&>td]:pointer-events-none";

/** Focus rings. Inset so they never bleed past the clipped card edge. */
export const CELL_FOCUS = "outline-focus-ring focus-visible:z-1 focus-visible:outline-2 focus-visible:-outline-offset-2";

/** The sort affordance is always visible, not hover-revealed — a sortable column has to be
 *  discoverable without a pointer. 12px at a heavier stroke so it reads at that size. */
export const SORT_ICON = "size-3 shrink-0 text-fg-quaternary";

/** Pinned cells freeze against an edge and need an opaque fill, or the scrolling content shows
 *  through. A header cell already carries the header's own fill; a BODY cell takes `bg-inherit`,
 *  i.e. the ROW's fill (see {@link ROW_BASE}) — so a frozen column keeps following hover, the
 *  stripe and the selected wash instead of punching a flat hole through them.
 *  The shadow is applied only while the scroller is actually clipping — see `data-overflowing` on
 *  the scroller in `Table.tsx`. */
/** The `ScrollView` VIEWPORT's classes — deliberately not the Root's. Three things have to sit on
 *  the element that actually scrolls, and they all break quietly if they drift up to the Root:
 *  `group/scroller` (the two shadows below read `data-overflowing`, which `Table.tsx` writes onto
 *  the scrolling node), `relative` (a pinned cell's `::before` positions against it), and the
 *  `maxHeight` cap that makes `stickyHeader` mean anything. */
export const SCROLLER_VIEWPORT = "group/scroller relative";

export const PIN_BASE = "sticky z-2";
export const PIN_SHADOW_START =
  "before:pointer-events-none before:absolute before:inset-y-0 before:-right-2 before:w-2 before:opacity-0 before:transition-opacity before:shadow-[inset_8px_0_8px_-8px_rgb(0_0_0/0.15)] group-data-[overflowing]/scroller:before:opacity-100";
export const PIN_SHADOW_END =
  "before:pointer-events-none before:absolute before:inset-y-0 before:-left-2 before:w-2 before:opacity-0 before:transition-opacity before:shadow-[inset_-8px_0_8px_-8px_rgb(0_0_0/0.15)] group-data-[overflowing]/scroller:before:opacity-100";

/** Alignment. `end` also takes `tabular-nums`: right-alignment is for QUANTITIES — counts, hours,
 *  money, averages — and stacked figures have to line up digit-for-digit to be comparable at a
 *  glance. Centring is deliberately not offered; it is never the right call for tabular data. */
export const ALIGN = {
  start: "text-left",
  end: "text-right tabular-nums",
} as const;

/** Where the flex content inside a cell sits, mirroring {@link ALIGN}. */
export const ALIGN_FLEX = {
  start: "justify-start",
  end: "justify-end",
} as const;
