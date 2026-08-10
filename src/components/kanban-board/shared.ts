/* The board's geometry ＋ state classes. Internal, like `table/shared.ts` and `avatar/shared.ts` —
 * only the public `KanbanSize` alias is re-exported from `KanbanBoard.tsx`.
 *
 * **There is no reference to port here.** `.refs/untitledui-react/` ships no board and Base UI has no
 * board primitive, so every value below comes from the house style — the closest shipped sibling,
 * read and matched (AGENTS §8). Sources: `src/lib/surface.ts` for the card recipe,
 * `src/components/field/control-size.ts` for the bar ladder the header borrows its height from, and
 * `src/components/table/shared.ts` for the shape of a two-step density table.
 *
 * ## The surface stack, and why each token rather than its neighbour
 *
 * | layer | token | why not the neighbour |
 * | --- | --- | --- |
 * | board | transparent | it is a SCROLLER, not a surface — a fill here fights whatever page hosts it |
 * | column well | `SURFACE_VARIANT[surface]` — `outlined` by default, `subtle`, or nothing under `plain` | the library's ONE card recipe, same member `<Table>`'s shell and the `bordered` option row take. `outlined` is the DEFAULT rather than `subtle`/`bg-sunken` because a column is a named region holding objects, not a well that recedes — and in dark `bg-sunken` is pure black, so a strip of them reads as holes cut in the page. That is a taste call the caller can overrule (`surface="subtle"`), and the CARDS have a matching one of their own (`cardSurface`). |
 * | card | `SURFACE_VARIANT[cardSurface]` — `outlined` by default, `elevated`, or `subtle`; **no `plain`** | It defaults to the COLUMN's member, so the shipped board is flat throughout and a card is separated by its 1px edge alone. `elevated` is the step up when a card should read as an object ABOVE its column (`shadow-sm` in light, one stop up in dark, because a black shadow is invisible there). The caller can move it ({@link KanbanCardSurface}), but not to nothing — a card IS the drag object, so it always draws a box. |
 * | card hover | none | a card already states its affordance with `cursor-grab` (and the grip mark under `grip`); a wash would repaint the object the reader is about to pick up for no added information |
 * | card edge | `ring-1 ring-inset` | **never `border`** — a border grows the box 2px, the defect that deleted Badge's `modern` |
 *
 * The fills are IMPORTED rather than respelled (`SURFACE_VARIANT`), so a board tracks the card recipe
 * the way `table/shared.ts` does — there is no fourth spelling of the same box.
 */

import { cn } from "../../lib/cn";
import { DRAG_GHOST } from "../../lib/drag-ghost";
import { DROP_LINE, DROP_LINE_X, DROP_LINE_Y } from "../../lib/drop-line";
import { SURFACE_VARIANT, type SurfaceVariant } from "../../lib/surface";

/**
 * Two densities, and they set the column WIDTH as well as the padding.
 *
 * There is deliberately no `columnWidth` prop: a bare `number` would need an `OPEN_BY_DESIGN` entry
 * ＋ a dev-warn (`props:check`) to buy a knob the house rules call un-opinionated. A board is a
 * page-level region with one job — two widths cover it.
 */
export type KanbanSize = "sm" | "md";

/** How the board answers for its own height. ONE union, never a `fillHeight` boolean pair. */
export type KanbanHeight = "auto" | "fill";

/**
 * Where a card's pointer drag starts. Tree's `reorder.handle` vocabulary, member for member.
 *
 * `card` (the default) is the whole surface, with the cursor as the affordance and a bail-out list
 * keeping a caller's buttons, links and inputs clickable. `grip` moves the gesture onto a glyph the
 * card draws for it, which is what a card whose body is genuinely interactive wants: the bail list is
 * a GUESS about the caller's node, and a card of checkboxes, sliders or a drag-selectable label is
 * one it gets wrong. The keyboard path is the same under both — the card keeps its tab stop and its
 * space/enter grab, because a grip is a pointer affordance and nothing else.
 */
export type KanbanHandle = "card" | "grip";

/**
 * The column's surface — **`<Card>`'s variant union, DERIVED**, plus a `plain` member Card has no
 * need for.
 *
 * `SurfaceVariant` is the same type `CardVariant` aliases, so this is not a list that happens to
 * match Card's: it is Card's, and a fourth Card variant lands here (and in {@link COLUMN_SURFACE},
 * which spreads the map) without a second edit. There is one name to learn for both.
 *
 * - **`elevated`** — a raised panel: `bg-primary_alt` ＋ `shadow-sm` in light, one stop UP in dark.
 *   Legal, but not the default: a column is a named REGION holding objects, not a panel that lifts
 *   off the page. Note what it does to the cards, which default to `outlined` and would then share
 *   its fill exactly — a board that lifts its columns should sink its cards ({@link
 *   KanbanCardSurface}) in the same breath.
 * - **`outlined`** (default) — flush with the page, hairline edge. The shipped board.
 * - **`subtle`** — a sunken well (`bg-sunken`): gray in light, pure black in dark. The column recedes
 *   and the cards read as objects dropped into it. What the board looked like before `outlined`.
 * - **`plain`** — no fill, no edge. For a board already inside a framed region, where a box per
 *   column is a box inside a box.
 *
 * Everything a member does NOT touch is fixed: the geometry, the header, and the cards. Toggling the
 * prop cannot reflow a board.
 */
export type KanbanSurface = SurfaceVariant | "plain";

/**
 * The CARD's surface — the same `<Card>` union as {@link KanbanSurface}, **minus `plain`**.
 *
 * A card is the object the reader picks up: it is the drag item, the drop target and the tab stop,
 * and a `plain` one would be a grab handle with no box at all — the cursor promising a gesture on a
 * shape nothing draws. A column may recede to nothing because it is a REGION (its header still names
 * it); a card may not, because it IS the thing. That is why the exclusion is in the type rather than
 * a dev-warn: the state must not be spellable (AGENTS §4).
 *
 * `outlined` (default) is flat · `elevated` reads as sitting above its column · `subtle` recedes,
 * which is the pairing for an `elevated` column.
 *
 * **The default MATCHES the column's**, which is the one pairing where the two fills are identical:
 * `#FFF` on `#FFF` in light, gray-950 on gray-950 in dark, so the card's 1px `ring-secondary` edge is
 * the entire separation. That is the intended house look — flat, two hairlines, no shadow anywhere —
 * and it is a deliberate departure from the surface table's own advice, which pairs an `elevated`
 * object with an `outlined` host. A board that wants the object reading to come back moves ONE of the
 * two: `cardSurface="elevated"` (cards lift) or `surface="subtle"` (the column sinks under them).
 */
export type KanbanCardSurface = SurfaceVariant;

/**
 * The card well, by {@link KanbanCardSurface} member.
 *
 * `SURFACE_VARIANT` itself, not a spread of it: a card's union IS Card's union with nothing added, so
 * a copy would be a second table to keep in step. {@link COLUMN_SURFACE} spreads only because it adds
 * a `plain` member of its own.
 */
export const CARD_SURFACE: Record<KanbanCardSurface, string> = SURFACE_VARIANT;

export interface KanbanGeometry {
  /** The column's fixed width — a board's columns do not flex, or dragging retargets mid-gesture. */
  column: string;
  /** The same width as a NUMBER, because the ghost has to be clamped against the viewport in JS. */
  columnPx: number;
  /** Gutter between columns. */
  strip: string;
  /**
   * The column header's box — a FIXED height, not just padding.
   *
   * Header chrome is per column (`actions.add` here, `actions.menu` there, a `trailing` chip on a
   * third), and a `ButtonUtility` is 28px against a bare title's 20px. Sized by content, a column that
   * declares a `+` sits 4px lower than its neighbours and **every card in it is out of line with the
   * rest of the board** — measured at `md` before this was fixed. The height is the board's, not the
   * column's.
   */
  header: string;
  /** Gap between cards inside a cell. */
  cardGap: string;
  /**
   * The drop line's negative margin — the half-gap that keeps it OUT of the flow.
   *
   * It lives here because it is not a look, it is arithmetic on {@link KanbanGeometry.cardGap}: the
   * indicator is a real flex `<li>`, so inserting it costs `gap + 2 - (margins)`. `-my-px` cancelled
   * only the line's own 2px box and left the whole extra `gap` standing — measured at `md`, every
   * card below the cursor jumped 8px down the instant the line appeared, and jumped back on the next
   * position. A drag is exactly the gesture that must not move its own target.
   *
   * So each margin is **−(gap + 2) / 2**: `sm` −(6+2)/2 = 4px, `md` −(8+2)/2 = 5px. The line then
   * paints centred in the gap that was already there and the list does not reflow at all. The two
   * ends fall out of the same number — a leading line rides into the cell's top gutter and a
   * trailing one into the bottom, both by less than half of it ({@link KanbanGeometry.cellPadTop} is
   * 8/10px), so neither reaches the scrollport's clip edge.
   *
   * **The column rule (`COLUMN_INDICATOR`) deliberately keeps `-mx-px` and still displaces.** The
   * same half-gap there is −7/−9px against a board root that has NO gutter of its own, so the
   * leading rule would land outside the scrollport and be clipped away entirely.
   */
  cardIndicator: string;
  /** The card shell's own gutter. */
  cardPad: string;
  /** The cell scroller's gutter — it also has to leave room for a card's outset focus outline. */
  cellPad: string;
  /**
   * The cell's TOP gutter. Folded into {@link KanbanGeometry.cellPad} in spirit — it is a separate
   * field only because the two were shipped a version apart.
   *
   * It was originally `pb`-only, on the theory that a column's header already provides the top space.
   * It does not: the header is a box that ENDS, and the scroller starts at its edge, so the first
   * card sat flush on it and the drop indicator at index 0 was drawn as a rule welded to the header's
   * underside. A swimlane cell, which has no header at all, was worse — the first card's top corners
   * were shaved off by the well's `overflow-hidden`.
   *
   * It goes on the SCROLLER, not on the well, for the same reason `cellPad` does: padding inside the
   * scrollport is what leaves room for a card's outset focus outline, and the same gutter on the well
   * would put the outline right back under the clip.
   */
  cellPadTop: string;
  /** Type scale for the column title. */
  title: string;
  /** The collapsed column's rail width. */
  rail: string;
  /** The swimlane gutter's width — the sticky left column that names each lane. */
  gutter: string;
}

/**
 * `sm` 256px · `md` 288px. Both are multiples of the 4px step and both hold a two-line card title
 * plus a trailing avatar without wrapping, which is the measurement that set them.
 *
 * **`cellPad` is `px-2 pb-2` and not zero on purpose.** A card's focus treatment is an OUTSET
 * outline (`focus-visible:outline-offset-2`), and the cell is an `overflow-y: auto` box — so with no
 * gutter the first and last card's focus ring is clipped by the scroller. The fix is padding, never
 * a smaller offset: shrinking the offset would make every card's focus ring differ from the rest of
 * the library's.
 */
export const KANBAN_GEOMETRY: Record<KanbanSize, KanbanGeometry> = {
  sm: {
    column: "w-64",
    columnPx: 256,
    strip: "gap-3",
    header: "h-11 px-2.5",
    cardGap: "gap-1.5",
    cardIndicator: "-my-1",
    cardPad: "p-2.5",
    cellPad: "px-2 pb-2",
    cellPadTop: "pt-2",
    title: "text-sm font-semibold",
    rail: "w-11",
    gutter: "w-36",
  },
  md: {
    column: "w-72",
    columnPx: 288,
    strip: "gap-4",
    header: "h-12 px-3",
    cardGap: "gap-2",
    cardIndicator: "-my-[5px]",
    cardPad: "p-3",
    cellPad: "px-2.5 pb-2.5",
    cellPadTop: "pt-2.5",
    title: "text-sm font-semibold",
    rail: "w-11",
    gutter: "w-40",
  },
};

/**
 * The column's STRUCTURE — box model and corner only. The fill and edge are {@link COLUMN_SURFACE}'s.
 *
 * `rounded-xl` is `SURFACE_BASE`, the one corner for a panel, and it is here rather than in the
 * surface map because a `plain` column still clips its scrolling cards to the same corner.
 */
export const COLUMN_BASE = "flex shrink-0 flex-col overflow-hidden rounded-xl";

/**
 * The column well, by {@link KanbanSurface} member — `SURFACE_VARIANT` verbatim, so a column IS the
 * box `<Card>` draws for the same name and there is no fourth spelling to drift.
 *
 * A `<Card>` element itself cannot be the column: the column is a `<section aria-labelledby>` that
 * also carries a ref, drag handlers, `data-kanban-*`, and a `flex-col` header/scroller split, while
 * `<Card>` is a `<div>` with no polymorphism and a padding model of its own. So the column takes
 * Card's RECIPE — the same constant, not a copy of it — exactly as `<Table>`'s shell does.
 *
 * `plain` is the empty string, not a pile of `-0` overrides: there is nothing to cancel, because the
 * surface is composed rather than subtracted.
 */
export const COLUMN_SURFACE: Record<KanbanSurface, string> = {
  /* SPREAD, not three copied lines: every Card variant is a column surface by construction, and a
     fourth one added to `lib/surface.ts` needs no edit here. */
  ...SURFACE_VARIANT,
  plain: "",
};

/** A disabled column dims its whole body, so a card inside it does not have to say so twice. */
export const COLUMN_DISABLED = "opacity-60";

/**
 * The header — pinned by **layout**, not by `position: sticky`.
 *
 * The plan called for `sticky top-0`, and building it proved that would have been dead CSS: `sticky`
 * resolves against the nearest ancestor SCROLLPORT, and the header's nearest one is the column, which
 * is `overflow-hidden` — a box that CAPTURES a sticky element and then never scrolls, so it would
 * have sat exactly where it does anyway (`src/lib/dev-warn.ts`'s `warnStickyNoScrollport` documents
 * that trap). The thing that actually scrolls is the `<ul>` *beside* the header, not above it.
 *
 * A column is `flex flex-col` with a `shrink-0` header and a `flex-1 overflow-y-auto` body, so the
 * header cannot move when the cards scroll — which is the guarantee `sticky` was reaching for, held
 * by the box model instead of by a property that could not deliver it. A board-level sticky would be
 * worse still: the strip scrolls horizontally as one, so a header pinned to the BOARD would slide
 * over a neighbour's cards.
 *
 * **And it carries NO fill of its own.** It used to repeat the column's own fill, which was both
 * redundant (it sits inside that well) and a visible defect: {@link COLUMN_BASE}'s edge is
 * `ring-1 ring-inset`, an INSET box-shadow, which paints above the element's background but BELOW its
 * children — so a full-width opaque child ERASED the well's left and right edge for its own height.
 * Measured: 47 of the column's rows had no ring at x=0, exactly the header's `h-12`. The column
 * therefore read as a box whose sides start below the title. An opaque fill would only be owed here
 * if the header were `sticky` over scrolling content, and per the paragraphs above it is not.
 */
export const HEADER_BASE = "flex shrink-0 items-center gap-2";

/** The title. A slot name is a label, not prose — so it always truncates and there is no `overflow` prop. */
export const HEADER_TITLE = "min-w-0 flex-1 truncate text-primary";

/** The cell scroller. `min-h-0` is what lets it actually scroll inside a `fill`-height column. */
export const CELL_BASE = "flex min-h-0 flex-1 flex-col overflow-y-auto";

/**
 * The card shell's STRUCTURE — box model, corner, cursor and focus. The fill and edge are
 * {@link CARD_SURFACE}'s, exactly as {@link COLUMN_BASE} splits from {@link COLUMN_SURFACE}.
 *
 * `rounded-lg` (8px) rather than the panel's `rounded-xl`: a card is an object in a list, and the
 * corner is a constant here, not a size step. It stays in the structure for the same reason the
 * column's does — every member clips to it.
 *
 * **If a member brings a shadow, it must be `shadow-sm`.** The card once carried a hand-written
 * `shadow-xs`, and `shadow-xs` is the one `lib/surface.ts` measured as unable to paint darker than
 * its own hairline (`#F2F2F2` against `#EAECF0`) — a shadow the edge out-contrasts is one box drawn
 * twice. That is why `elevated` is the raised member here and there is no lighter step between it
 * and the flat `outlined` default.
 *
 * **Focus is an outset outline, not a ring** — the library migrated off `ring` for focus, and every
 * surface member's inset ring is already spoken for by the card's edge.
 *
 * **There is no hover wash.** A card carries `cursor-grab` and, under `grip`, a visible grip mark —
 * the affordance is already stated, so a fill change on hover only repaints the object the reader is
 * about to pick up. The states that DO change the box are the ones that mean something: focus, the
 * keyboard grab, and disabled.
 */
export const CARD_BASE = cn(
  "relative flex cursor-grab flex-col rounded-lg",
  "outline-focus-ring",
  "focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing"
);

/**
 * `handle: "grip"`'s card shell — a two-column ROW, grip rail then the caller's node.
 *
 * `items-start` rather than `items-center`: a card's body is a stack of a title, a tag row and a
 * meta row, and a centred grip on a three-line card sits beside the middle one, pointing at nothing.
 * The rail is aligned to the FIRST line, which is where a reader looks for the object's name.
 *
 * The `cursor-*` pair is the other half of the member: {@link CARD_BASE} rests at `cursor-grab`,
 * which under `grip` would promise a gesture the card no longer answers. Same tailwind-merge group,
 * and this is composed later, so it wins.
 */
export const CARD_GRIP_ROW = "flex-row items-start cursor-default active:cursor-default";

/**
 * The grip glyph. A component-owned mark: `aria-hidden`, never through `<Slot>`, and NOT a `<button>`
 * — a nested button would be a second tab stop inside the one the board gives each card.
 *
 * It draws under **`grip` only**, and it is always visible there. Tree wrote the rule this repo
 * follows: under `handle: "card"` the whole card is the place you drag from, so a 16px mark inside it
 * points at the wrong target; and a hover-revealed grip in `grip` mode would hide the SOLE affordance
 * — permanently, on a touch device.
 *
 * `text-fg-quaternary`, not `text-quaternary`: a grip is non-text foreground (AGENTS §7). The two
 * families carry the same value in light and diverge in dark, so the wrong one is invisible in the
 * light baseline and wrong in the dark one.
 */
export const CARD_GRIP = "-ml-0.5 shrink-0 cursor-grab text-fg-quaternary active:cursor-grabbing [&>svg]:size-4";

/** A card that cannot move: no grab affordance, and the dim is on the CONTENT, never the box. */
export const CARD_DISABLED = "cursor-default active:cursor-default [&>*]:opacity-50";

/**
 * A card held in keyboard grab mode — the pointer drag's ghost has no equivalent here, because the
 * card never leaves the reader's hand.
 *
 * The brand ring is an OUTLINE rather than the inset ring the card already wears for its edge: two
 * inset rings on one box collapse into whichever `cn()` merged last, and the edge is not the thing
 * that should disappear. It also matches the focus treatment's geometry, which is correct — the card
 * is focused throughout the grab.
 */
export const CARD_GRABBED = "outline-2 outline-offset-2 outline-brand shadow-lg";

/**
 * The card the pointer is carrying, left in place as a dashed well.
 *
 * **The dim is on the CONTENT, never on the box** (`[&>*]:opacity-40` rather than `opacity-40` on the
 * `<li>`): a child's `opacity` establishes a group that paints over its host's outline, which is the
 * recorded defect that made an inset outline disappear under a faded child. The box keeps its full
 * opacity so its dashed edge stays crisp.
 */
export const CARD_PLACEHOLDER = "border-2 border-secondary border-dashed bg-transparent shadow-none ring-0 [&>*]:opacity-40";

/**
 * The drag ghost — a clone at the pointer, tilted and lifted.
 *
 * `fixed`, not `absolute`: it is rendered at the board root, whose `overflow-x-auto` would clip an
 * absolutely-positioned child the moment the drag left the visible strip. A fixed element is
 * positioned against the viewport and is not clipped by an overflow ancestor at all.
 *
 * `rotate-2` is the tilt from the reference screenshot — the one gesture cue that says *"held"*
 * rather than *"selected"*.
 *
 * **It does NOT follow `cardSurface`.** `DRAG_GHOST` is the shared lifted paint (`bg-primary_alt` ＋
 * `shadow-lg`), and it must stay opaque and raised whatever the resting card looks like: the ghost
 * floats over the strip, so an `outlined` or `subtle` clone would let a neighbouring column read
 * through the thing the reader is carrying. A held object is elevated by definition.
 *
 * Its position is CLAMPED to the viewport by the view rather than simply offset from the pointer.
 * Measured: dragging to the right edge to trigger the horizontal autoscroll put a 288px ghost 276px
 * past the viewport, so the thing the reader is carrying was mostly invisible exactly during the
 * gesture that needs it most — and a `fixed` box beyond the ICB can hand the document a scrollbar
 * of its own.
 */
export const CARD_GHOST = cn(DRAG_GHOST, "rotate-2");

/**
 * The drop indicator — a 2px rule between two cards.
 *
 * A sibling `<li aria-hidden>`, **not** an `::after` on a card: an `::after` paints ABOVE its host's
 * outline, so it would sit over the focus ring of whichever card it attached to (the recorded
 * `-outline-offset-3` defect). A sibling has no host to fight.
 *
 * **Incomplete on its own — it owns the paint, never the flow.** A sibling in a `gap`-ed list costs
 * a whole extra gap, and what buys that back is per size, so it comes from
 * {@link KanbanGeometry.cardIndicator} at the call site: `cn(DROP_INDICATOR, geometry.cardIndicator)`.
 */
export const DROP_INDICATOR = cn(DROP_LINE, DROP_LINE_Y, "shrink-0 list-none");

/**
 * A draggable column header. The HANDLE is the header itself, not a separate grip.
 *
 * Tree's `handle: "row"` rule: a 16px grip mark inside a fully-draggable element points at the wrong
 * target, and the cursor is the affordance. The header also holds the `⋯` and the `+`, which is why
 * the same interactive-content bail the cards use applies here verbatim — that single check is what
 * keeps the `+` clickable and the `⋯` openable.
 */
export const HEADER_DRAGGABLE = "cursor-grab outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2 active:cursor-grabbing";

/**
 * The same header under `handle: "grip"` — the FOCUS treatment without the grab cursor.
 *
 * It keeps its tab stop and its `Alt`＋arrow move (the keyboard axis is not what `handle` splits), so
 * it still has to show focus; what it must not do is promise a pointer gesture that now lives on the
 * glyph beside it. Split out rather than composed at the call site, because a `cursor-grab` cancelled
 * later by a `cursor-default` is a rule the reader has to un-apply in their head.
 */
export const HEADER_GRIPPED = "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2";

/** The column being carried, left in place. Content only — see {@link CARD_PLACEHOLDER}. */
export const COLUMN_PLACEHOLDER = "border-2 border-secondary border-dashed bg-transparent [&>*]:opacity-40";

/**
 * The column ghost: the HEADER alone, tilted less than a card because it is a wider, heavier object.
 *
 * It carries the column's own fill (`SURFACE_VARIANT.outlined`) so the thing being carried looks
 * like the thing it came from — and it must be OPAQUE regardless, since it floats over the strip.
 */
export const COLUMN_GHOST = cn(DRAG_GHOST, "flex rotate-1 items-center gap-2 rounded-xl", SURFACE_VARIANT.outlined);

/**
 * The column drop indicator — the card rule turned 90°, and a sibling for the same reason.
 *
 * It keeps the flat `-mx-px` and therefore still costs a strip gap, unlike
 * {@link KanbanGeometry.cardIndicator}: the board root is a scroller with no gutter, so the −7/−9px
 * half-gap that would buy the displacement back puts the LEADING rule outside the scrollport, where
 * it is clipped away entirely. Paying a gap of column shift beats drawing nothing at position 0.
 */
export const COLUMN_INDICATOR = cn(DROP_LINE, DROP_LINE_X, "-mx-px shrink-0 self-stretch");

/** Hovering a position the veto refuses. A wall, not an error — no indicator is drawn either. */
export const CARD_REFUSED = "cursor-not-allowed";

/** The house empty state. Centred, quiet, and inside the `<ul>` so the cell stays a drop target. */
export const CELL_EMPTY = "flex flex-1 items-center justify-center rounded-lg px-3 py-6 text-center text-sm text-tertiary";

/**
 * The "Load more" row — a real `<button>`, and the `IntersectionObserver`'s sentinel too.
 *
 * ONE element, two triggers: scrolling it into view fires the observer attached to it, and
 * `Tab`/`↓` reaches the identical affordance. An empty `<div>` sentinel would be unreachable without
 * a pointer, which would make the last page of every column keyboard-inaccessible — and it would
 * need a second visible control anyway.
 */
export const LOADER_ROW =
  "flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-brand-secondary " +
  "outline-focus-ring transition-colors duration-100 ease-linear " +
  "hover:bg-ghost-hover focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:text-tertiary";

/** The same row after a rejection. A recoverable, inline failure — a state, never a `role="alert"`. */
export const LOADER_FAILED = "text-error-primary hover:bg-error-primary";

/**
 * The collapsed rail — the SAME `<section>` with a different body, never a different element, so
 * `aria-labelledby` and the column's identity survive a collapse.
 *
 * **A rail keeps the `outlined` well even under `surface="plain"`**, and it is the one exception in
 * that prop. `plain` removes a CONTAINER, and a rail is not one: it holds no cards, so with no fill
 * and no edge it is a rotated string and a chevron floating in the strip — the only affordance saying
 * "a column is folded here" would be gone, on the very board where the reader has nothing else to
 * read it from. The box IS the affordance, the same way {@link COLUMN_PLACEHOLDER} keeps its dashed
 * edge on a board that draws none.
 */
export const RAIL_BASE = "flex min-h-0 flex-1 cursor-pointer flex-col items-center gap-2 py-2";

/**
 * The title turned on its side, reading bottom-to-top.
 *
 * `rotate-180` on top of `vertical-rl` is what makes it read UP rather than down — the convention
 * every collapsed sidebar in this library already uses, and the direction a reader's neck expects.
 */
export const RAIL_TITLE = "min-h-0 flex-1 truncate text-sm font-semibold text-primary [writing-mode:vertical-rl] rotate-180";

/**
 * The `column.trailing` slot — the header's right side, and the collapsed rail's foot.
 *
 * **It sets geometry and NOTHING else.** No colour: a `<Badge seamless>` count reads the header's
 * own inherited text colour by plain CSS inheritance, which is what lets a caller tint the chip
 * (amber for a column at capacity, say) by wrapping their own node — a colour here would win over
 * every one of those. The `[&>svg]:size-4` cap is the house direct-child form, so a bare `<svg>`
 * auto-sizes without a blanket `[&_svg]` reaching into a composed node.
 *
 * `<Slot>` already contributes `inline-flex shrink-0`; this adds only the cap.
 */
export const HEADER_TRAILING = "[&>svg]:size-4";

/* ── swimlanes ────────────────────────────────────────────────────────────── */

/**
 * The lane gutter — `sticky left-0`, so a lane keeps its name through a horizontal scroll.
 *
 * **It must be opaque**, and that is the one place the board makes an assumption about its host: a
 * transparent gutter lets the cells scroll visibly underneath it. `bg-primary` is the library's page
 * surface, which is what a board sits on; a host that paints something else behind the board can
 * correct it through the board's own `className`.
 *
 * **It paints no right edge.** The gutter once carried a `border-r` guide (on the gutter rather than
 * the lane row, since a full-bleed row inside a scroller cannot keep a `border-l`), but the lanes are
 * already separated by the cells' own gaps and the header spacer paints nothing — so the guide read as
 * a stray stub, segmented per lane row, floating between the titles and the first column.
 *
 * **The two side gutters are deliberately UNEQUAL** (`pl-1` / `pr-3`), and the left one is split with
 * {@link LANE_TOGGLE}'s own `px-1`. The chevron's box therefore lands 8px in — and since its 16px box
 * carries ~3px of sidebearing, the INK sits at ~11px, level with the 12px on the right where the
 * title's ink ends flush. It was `pl-0`: the chevron sat hard against the board's own edge.
 *
 * The 8px is split 4＋4 rather than spent here, so the hover wash keeps a left inset of its own — all
 * of it on the gutter would butt the wash's edge against the chevron.
 */
export const LANE_GUTTER = "sticky left-0 z-2 flex shrink-0 flex-col gap-1 bg-primary py-2 pr-3 pl-1";

/** The lane row. `items-stretch` so a quiet cell matches its busiest sibling and stays aimable. */
export const LANE_ROW = "flex items-stretch";

/**
 * A lane cell's minimum height.
 *
 * A lane row is as tall as its tallest cell, which is right — but an EMPTY cell in a tall lane still
 * has to be a visible drop target, and a zero-height one is not. Content-driven with a floor.
 */
export const LANE_CELL_MIN = "min-h-24";

/**
 * A **collapsed** lane's cell height.
 *
 * A collapsed lane is a summary LINE, not a cell that has to receive a card — so its floor is the
 * gutter's own line box (`text-sm` + {@link LANE_GUTTER}'s `py-2` = 36px), which is what makes the
 * row read as *closed* rather than *empty*. Reusing {@link LANE_CELL_MIN} here left a collapsed lane
 * 96px tall — the same height as an expanded lane holding one card, so collapsing looked like it had
 * only deleted the cards. The box is still a drop target; it just no longer pretends to be a column.
 */
export const LANE_CELL_COLLAPSED = "min-h-9";

/**
 * The lane header's disclosure control — the chevron **and** the lane name, one button.
 *
 * A chevron-only hit box is a 20px target for an affordance whose whole row already reads as
 * clickable, so the name is inside the control and the wash covers the gutter's width.
 *
 * `-my-1` against `py-1` is what buys the taller wash for free: the button PAINTS 28px and OCCUPIES
 * the 20px line box, so it eats into {@link LANE_GUTTER}'s own `py-2` instead of growing the row —
 * which is what keeps a collapsed lane at {@link LANE_CELL_COLLAPSED}'s 36px. The bleed is vertical
 * only; a horizontal one would push the wash outside the sticky gutter and into the scroller.
 *
 * The horizontal padding is `px-1`, not `pr-1`: it is the wash's own inset and the wash has two
 * sides. With a bare `pr-1` the chevron sat ON the wash's left edge — the lane's 8px left gutter is
 * split 4 here ＋ 4 on {@link LANE_GUTTER} precisely so it doesn't.
 */
export const LANE_TOGGLE =
  "-my-1 flex w-full cursor-pointer items-center gap-1.5 rounded-md px-1 py-1 text-left outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2";
