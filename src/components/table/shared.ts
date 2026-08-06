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
import { SURFACE_BASE, SURFACE_EDGE_OVERLAY, SURFACE_VARIANT } from "../../lib/surface";

export type TableSize = "sm" | "md";

/** Divider hairlines vs. alternating fills. ONE union, not a `zebra` boolean — they are two
 *  answers to a single question and only one can win (AGENTS §4). */
export type TableTreatment = "divided" | "striped";

export interface TableGeometry {
  /** Header row height. */
  head: string;
  /** Body row height — a floor, not a cap: a wrapping cell grows the row. */
  row: string;
  /** Horizontal padding, shared by `<th>` and `<td>` so columns line up. */
  px: string;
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
 *  **`outlined`, not `elevated` — the shell's fill has to stay at the page level.** A table draws
 *  its own structure ON that fill: `<thead>`, striped rows and row-hover are all `bg-bg-subtle`,
 *  which in dark is gray-900 — exactly what `elevated` now fills WITH. An elevated shell would
 *  erase the header band and the hover feedback in dark in one move. (This is not a visual change:
 *  `elevated` and `outlined` were the same pixels until the fills above were split apart.) */
export const SHELL = cn(SURFACE_BASE, SURFACE_VARIANT.outlined, SURFACE_EDGE_OVERLAY, "overflow-hidden");

/** Header cell label. Small, heavy, low-contrast — it must read as chrome, not as data. */
export const HEAD_LABEL = "text-xs font-semibold whitespace-nowrap text-fg-quaternary";

/** Body cell type. */
export const CELL_TEXT = "text-sm text-fg-muted";

/**
 * A 1px rule drawn as an `::after` pseudo-element rather than a `border-b`.
 *
 * A border participates in layout, so every row would be 1px taller than its size says and the
 * `h-14`/`h-18` steps would stop matching the reference. The pseudo-element takes no space. It is
 * also suppressed under a focus ring, so the ring reads as one unbroken box.
 */
export const ROW_DIVIDER =
  "[&>td]:after:pointer-events-none [&>td]:after:absolute [&>td]:after:inset-x-0 [&>td]:after:bottom-0 [&>td]:after:h-px [&>td]:after:bg-border last:[&>td]:after:hidden";

export const HEAD_DIVIDER =
  "[&>th]:after:pointer-events-none [&>th]:after:absolute [&>th]:after:inset-x-0 [&>th]:after:bottom-0 [&>th]:after:h-px [&>th]:after:bg-border";

/** Row background by state. Selected is deliberately NOT the hover colour: a selected row has to
 *  stay legible while the pointer is over it, which is the whole point of showing selection. */
export const ROW_BASE = "relative transition-colors";
export const ROW_HOVER = "hover:bg-bg-subtle";
export const ROW_SELECTED = "bg-bg-brand-soft hover:bg-bg-brand-soft";
/** The zebra fill, applied from the ROW INDEX rather than by `odd:` — see `Table.tsx`. A CSS
 *  `odd:` counts `<tbody>`'s ELEMENT children, and an expanded detail row is one of them, so
 *  inserting a panel inverted the cadence for every row after it. */
export const ROW_STRIPE = "bg-bg-subtle";
/** Hover for a STRIPED table. `ROW_HOVER` is `bg-bg-subtle`, which is the stripe itself — so on a
 *  striped table half the rows had no hover feedback at all. One step further out. */
export const ROW_HOVER_STRIPED = "hover:bg-bg-muted";
export const ROW_CLICKABLE =
  // `cursor-pointer` advertises the row to mouse users; the focus ring is what makes the same
  // affordance visible to a keyboard user, who can now actually reach it (WCAG 2.1.1 — see the
  // `tabIndex`/`onKeyDown` pair in `Table.tsx`). Inset, because a `<tr>` cannot be outlined
  // outside the table box without being clipped by the scroll container.
  "cursor-pointer outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2";
/** A disabled row fades its CONTENT, never its own box — a child's `opacity` composites above the
 *  parent's outline, so fading the row would fade its focus ring with it. */
export const ROW_DISABLED = "[&>td]:opacity-50 [&>td]:pointer-events-none";

/** Focus rings. Inset so they never bleed past the clipped card edge. */
export const CELL_FOCUS = "outline-ring focus-visible:z-1 focus-visible:outline-2 focus-visible:-outline-offset-2";

/** The sort affordance is always visible, not hover-revealed — a sortable column has to be
 *  discoverable without a pointer. 12px at a heavier stroke so it reads at that size. */
export const SORT_ICON = "size-3 shrink-0 text-fg-quaternary";

/** Pinned cells freeze against an edge and need their own opaque fill, or the scrolling content
 *  shows through. The shadow is applied only while the scroller is actually clipping — see
 *  `data-overflowing` on the scroller in `Table.tsx`. */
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
