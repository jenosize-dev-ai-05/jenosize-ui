import * as React from 'react';
import { K as KanbanBoardLabels } from './labels-C992bt7G.js';
import { DropdownMenuItem } from './dropdown-menu.js';
import './panel-CUGm_Mxy.js';
import './rule-BqzaIwJy.js';

/**
 * Two densities, and they set the column WIDTH as well as the padding.
 *
 * There is deliberately no `columnWidth` prop: a bare `number` would need an `OPEN_BY_DESIGN` entry
 * ＋ a dev-warn (`props:check`) to buy a knob the house rules call un-opinionated. A board is a
 * page-level region with one job — two widths cover it.
 */
type KanbanSize = "sm" | "md";
/** How the board answers for its own height. ONE union, never a `fillHeight` boolean pair. */
type KanbanHeight = "auto" | "fill";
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
type KanbanHandle = "card" | "grip";

/**
 * The two affordances a column header offers, as ONE object rather than two loose props.
 *
 * `add` is a **named field**, not an entry in a generic action list, because the `+` is universal on
 * boards and is always the rightmost control — a list would let a caller spell it in the wrong place
 * or twice. `menu` reuses `DropdownMenu`'s recursive item union rather than minting a second action
 * vocabulary for the same job (AGENTS §11 — the menu's rows ARE actions, and that union already
 * names every one of them).
 */
interface KanbanColumnActions<Col extends string = string> {
    /**
     * The `+`. One icon button, pinned rightmost in the header.
     *
     * `label` is its accessible name (the glyph carries no text), and `onClick` receives the column it
     * belongs to, so one handler can serve every column.
     */
    add?: {
        label: string;
        /** Override the default `+` glyph. Component-owned chrome, so it is NOT a `leading` slot. */
        icon?: React.ReactNode;
        onClick: (columnId: Col) => void;
    };
    /** The `⋯`. Rendered through `<DropdownMenu>` — same union, same behaviours, no second grammar. */
    menu?: readonly DropdownMenuItem[];
}
/** One declared slot on the board. The column set is the enumerable thing a board is built from. */
interface KanbanColumn<Col extends string = string> {
    /** Stable identity, and the value `getColumnId(item)` is matched against. */
    id: Col;
    title: React.ReactNode;
    /**
     * The status glyph beside the title — a caller node, so it goes through `src/lib/slot.tsx` and is
     * **never** `aria-hidden`ed (docs/slot-policy.md). The header's own chrome (the `⋯`, the `+`, the
     * collapse chevron) is component-owned and does NOT go through `<Slot>`.
     */
    leading?: React.ReactNode;
    /**
     * The header's right side, after the title and before the `⋯`/`+`. Same slot contract as
     * {@link KanbanColumn.leading} — `<Slot>`, never `aria-hidden`ed, and the caller owns the node's
     * size AND its a11y semantics.
     *
     * **This is where a count goes, and the board no longer draws one.** The header used to ship a
     * built-in count chip fed by `board.count()`, plus a `wipLimit` that turned it into `2/3` in amber
     * — both are gone, because the board was choosing what a header SAYS while this file claimed the
     * caller owns exactly that.
     *
     * **The count comes from the caller's own `items`, not from `board`.** `columns` is an INPUT to
     * `useKanban`, so `board` is still in its temporal dead zone while this node is built — a
     * `trailing: <Badge>{board.count(…)}</Badge>` throws a `ReferenceError` on the first render. The
     * caller holds `items` anyway, so the tally is theirs:
     *
     * ```tsx
     * const counts = React.useMemo(() => {
     *   const n: Record<string, number> = {};
     *   for (const t of tickets) n[t.status] = (n[t.status] ?? 0) + 1;
     *   return n;
     * }, [tickets]);
     *
     * const columns = React.useMemo(
     *   () => STAGES.map((c) => ({ ...c, trailing: <Badge seamless shape="pill" size="sm">{counts[c.id] ?? 0}</Badge> })),
     *   [counts]
     * );
     * ```
     *
     * `board.count` / `board.columnCount` are for everything evaluated AFTER the hook returns — a
     * `canMove` capacity rule (deferred, so the TDZ has closed by the time it runs), a toolbar beside
     * the board, a `<KanbanBoard>` sibling. They are also the only place `paging.total` is resolved
     * ahead of the loaded length, so a paged board's chip should read the same `total` callback the
     * caller already wrote rather than counting rows it has not fetched.
     *
     * `seamless` is the right chip recipe here for the reason it always was (AGENTS §4): it drops the
     * badge's colour AND its vertical box, so the node tracks the header's text colour by plain CSS
     * inheritance and cannot push the header's height. A coloured `<Badge>` in this slot is legal —
     * it will just set the header's height, which is now the caller's problem to see and accept.
     */
    trailing?: React.ReactNode;
    actions?: KanbanColumnActions<Col>;
    /** What the column shows at zero cards. The `<ul>` still renders, so it stays a drop target. */
    emptyMessage?: React.ReactNode;
    /**
     * Can the reader collapse this column to a rail? @default false
     *
     * Collapse is OPT-IN: most boards want every column readable at once, and a rail the caller never
     * asked for is a control that only ever hides work. Leaving it off (or `false`) hides the control
     * AND makes the column immune to `defaultCollapsedColumns` — a declaration that state could
     * override would be a lie.
     */
    collapsible?: boolean;
    /** Refuses every drop, in and out, and dims its cards. */
    disabled?: boolean;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
}
/** One declared swimlane — a row that crosses every column. */
interface KanbanLane<Lane extends string = string> {
    id: Lane;
    title: React.ReactNode;
    /** A caller node, same contract as {@link KanbanColumn.leading}. */
    leading?: React.ReactNode;
    /** Can the reader collapse this lane? Opt-in, same as {@link KanbanColumn.collapsible}. @default false */
    collapsible?: boolean;
}
/**
 * One addressable list of cards — the intersection of a column and a lane.
 *
 * **`lane` is `null` on an un-laned board, never `undefined`.** That is load-bearing twice: the cell
 * key stringifies it, and `undefined` is indistinguishable from a legitimately-absent property in an
 * object literal a caller builds by hand — so a typo would silently address a different cell.
 */
interface KanbanCell<Col extends string = string, Lane extends string = string> {
    column: Col;
    lane: Lane | null;
}
interface KanbanPosition<Col extends string = string, Lane extends string = string> extends KanbanCell<Col, Lane> {
    /**
     * **Two indices wear this one `number`, and they differ exactly where off-by-one lands.**
     *
     * - On `KanbanMove.from` it is the **source index**: the card's position in the list it is
     *   leaving, *before* removal.
     * - On `KanbanMove.to` it is the **destination index**: its position in the target list *after*
     *   the card has been removed from its source — the `arrayMove` convention.
     *
     * They agree for every cross-list move and disagree for a same-list one. Dragging `[A, B, C]`
     * index 0 to the end is `from.index: 0, to.index: 2` — **not 3**. `dnd.ts`'s `toMove()` applies
     * that correction in exactly one place and every consumer reads its output; two call sites
     * computing it independently is the classic bug this note exists to prevent. A worked example is
     * in `docs/components/kanban-board.md` § Usage.
     */
    index: number;
}
/** A card move, reported for the caller to apply. The hook holds no shadow copy of `items`. */
interface KanbanMove<Col extends string = string, Lane extends string = string> {
    id: string;
    from: KanbanPosition<Col, Lane>;
    to: KanbanPosition<Col, Lane>;
}
/**
 * A column-order move. `index` is the destination in the `columns` array **after** the column has
 * been removed from its current position — the same `arrayMove` convention as
 * {@link KanbanPosition.index}, normalised once by `dnd.ts`'s `toColumnMove()`.
 */
interface KanbanColumnMove<Col extends string = string> {
    id: Col;
    index: number;
}

/**
 * The shared pointer/touch **drag layer** — threshold arbitration, listener lifetime, the draft
 * lifecycle, `Escape`, and edge autoscroll. It knows **nothing** about calendars, times or trees.
 *
 * ## Why this is hand-rolled and not a library
 *
 * The honest count of drag libraries that fit both the calendar and the tree is **zero**, so a
 * unifying layer is ours either way. Two facts decided it:
 *
 * 1. **dnd-kit's `createSnapModifier` snaps the visual TRANSFORM only.** A modifier receives
 *    `{ transform }` and returns a transform; it cannot alter reported coordinates or collision
 *    results. So the ghost snaps to a pixel grid while `onDragEnd` hands back the raw `event.delta`
 *    — the domain value gets computed a **second** time, in different units, in a different file,
 *    and the two must agree. That is exactly the *"the event landed at 14:03"* bug class. This layer
 *    inverts it: **the caller snaps in domain units and derives pixels.** One source of truth.
 * 2. **There is no stable dnd-kit to adopt.** `@dnd-kit/core@6.3.1` last published ~2 years ago and
 *    its docs repo is archived read-only; the `@dnd-kit/react` rewrite is pre-1.0 (v0.5.0) with a
 *    breaking event-type redesign one minor ago. Pragmatic's element adapter *is* native HTML5 DnD,
 *    which is broken on touch — the reason the tree plan rejected HTML5 DnD in the first place.
 *
 * For continuous time geometry, dnd-kit also reduces to a sensor library: all four of its collision
 * algorithms work on *registered droppable rects*, and a week grid means either 336 droppables (7 ×
 * 48, measured and collision-tested per move) or zero, which switches off its core feature.
 *
 * ## Mouse and touch are SEPARATE paths — not unified PointerEvents
 *
 * The one non-obvious design decision here, and it is evidence-based. From dnd-kit's own
 * PointerSensor docs: *"For Pointer Events, there is no way to prevent the default behaviour of the
 * browser on touch devices when interacting with a draggable element from the pointer event
 * listeners"*, and *"using `touch-action: none;` is the only way to reliably prevent scrolling for
 * pointer events"* — which, once a `pointerdown` has fired, cannot be changed. Their own
 * recommendation is Mouse ＋ Touch sensors, because *"touch events do not suffer the same
 * limitations … it is possible to prevent the page from scrolling in `touchmove` events."*
 *
 * Why it bites here specifically: a week grid is a **vertically scrolling** container whose surface
 * is mostly covered by draggable event blocks. `touch-action: none` on every block would kill
 * scroll-by-touch over that surface. So mouse activates on a 4px **threshold** (a click is never a
 * drag) and touch activates on a 250ms **long-press** (a quick swipe still scrolls), with
 * `preventDefault()` in `touchmove` only **after** the drag is confirmed.
 *
 * Lives in `src/lib/` beside `scrollport.ts` for the same reason that one does: it is invisible to
 * the dependency-graph gate, so two components can share a foundation without importing each other.
 */

interface Point {
    x: number;
    y: number;
}

/**
 * Present ⇒ swimlanes are on.
 *
 * Both fields are genuinely required, so `{}` is rejected without reaching for `AtLeastOne` —
 * Tree's `reorder` lesson: a required field does that job on its own, and `AtLeastOne` would only
 * make both optional again.
 */
interface KanbanLanesOptions<Item, Lane extends string = string> {
    lanes: readonly KanbanLane<Lane>[];
    /** `NoInfer` so `Lane` is inferred from `lanes` ONLY — a stray key is an error, not a widening. */
    getLaneId: (item: Item) => NoInfer<Lane>;
}
/** Present ⇒ the column headers are draggable. Required `onColumnMove` rejects `{}` on its own. */
interface KanbanColumnReorder<Col extends string = string> {
    /** Reports the intent. **The caller reorders the `columns` array** — the hook holds no order. */
    onColumnMove: (move: KanbanColumnMove<Col>) => void;
    /** Narrows the structural veto; it can never re-allow what the structure already refused. */
    canMoveColumn?: (move: KanbanColumnMove<Col>) => boolean;
}
/**
 * Present ⇒ infinite scroll, per cell. Two required fields, so `{}` is rejected on its own.
 *
 * **The hook NEVER holds the fetched cards.** `loadMore` resolves once the caller has appended them
 * to `items`, exactly as `useTree`'s `loadChildren` → `onChildrenLoaded` does — with the merge step
 * deleted, because a board's merge is `items.concat(page)` and needs no helper.
 */
interface KanbanLoadMore<Col extends string = string, Lane extends string = string> {
    /** Is there another page? Consulted before firing and again after every resolve. */
    hasMore: (cell: KanbanCell<Col, Lane>) => boolean;
    /** Fetch it. **Reject to mark the cell failed** — the rejection never reaches render. */
    loadMore: (cell: KanbanCell<Col, Lane>) => Promise<void>;
    /**
     * The server-side total, for the count chip and the WIP check.
     *
     * `hasMore` owns *firing*; this owns *display*. Omit it and both fall back to the loaded count —
     * which is a paging artifact, so a column holding 400 rows would read "3".
     */
    total?: (cell: KanbanCell<Col, Lane>) => number;
    /** How far from the bottom the loader button auto-fires, in px. @default 240 */
    rootMargin?: number;
}
interface UseKanbanOptions<Item, Col extends string = string, Lane extends string = string> {
    /** The caller's own domain objects. Their ORDER within a cell *is* the card order. */
    items: readonly Item[];
    /** The enumerable slot declaration the whole data-first classification rests on. */
    columns: readonly KanbanColumn<Col>[];
    getItemId: (item: Item) => string;
    /** `NoInfer` so `Col` is inferred from `columns` only — a stray status is an error. */
    getColumnId: (item: Item) => NoInfer<Col>;
    /**
     * **The one string the library reads.** The card body is an opaque node, which leaves nothing for
     * the move announcement, the keyboard grab readout, or the drag ghost — so this accessor exists,
     * and the body stays 100 % opaque. (`Tree` hit the same wall and answered it with
     * `TreeNode.ariaLabel`.)
     */
    getItemLabel: (item: Item) => string;
    /**
     * **DATA → NODE, and required.** The library never parses what comes back.
     *
     * Required rather than optional because a board has no metadata vocabulary to fall back on — an
     * absent `card` would render empty boxes, where `Table`'s absent `cell` still has `column.value`.
     */
    card: (item: Item) => React.ReactNode;
    /**
     * Required, because card drag is always on. **A read-only board is `canMove: () => false`**, not a
     * second mode — one code path, and a required field rejects `{}` for a better reason than a
     * clever type would.
     */
    onMove: (move: KanbanMove<Col, Lane>) => void;
    /** The caller's veto. It only ever NARROWS the structural rules; it cannot re-allow. */
    canMove?: (move: KanbanMove<Col, Lane>) => boolean;
    /** Cards that refuse to move, in or out. */
    disabledItems?: (item: Item) => boolean;
    lanes?: KanbanLanesOptions<Item, Lane>;
    columnReorder?: false | KanbanColumnReorder<Col>;
    paging?: false | KanbanLoadMore<Col, Lane>;
    collapsedColumns?: ReadonlySet<NoInfer<Col>> | readonly NoInfer<Col>[];
    defaultCollapsedColumns?: readonly NoInfer<Col>[];
    onCollapsedColumnsChange?: (ids: ReadonlySet<Col>) => void;
    collapsedLanes?: ReadonlySet<NoInfer<Lane>> | readonly NoInfer<Lane>[];
    defaultCollapsedLanes?: readonly NoInfer<Lane>[];
    onCollapsedLanesChange?: (ids: ReadonlySet<Lane>) => void;
}
interface KanbanCellView<Item, Col extends string, Lane extends string> {
    column: Col;
    lane: Lane | null;
    /** The caller's order, filtered. Never sorted, never stabilised. */
    items: readonly Item[];
}
interface KanbanLaneView<Item, Col extends string, Lane extends string> {
    /** `null` on an un-laned board — where `layout` holds exactly one entry. */
    lane: KanbanLane<Lane> | null;
    /** **Dense** — one cell per declared column, in `columns` order, even when empty. */
    cells: readonly KanbanCellView<Item, Col, Lane>[];
}
/**
 * A move in progress, published so the ghost, the source placeholder, the drop indicator **and**
 * keyboard grab mode all render from one place. Calendar's model rather than Tree's, and the reason
 * is that a board has four consumers of the same "where is it going" answer instead of two.
 */
interface KanbanDraft<Col extends string = string, Lane extends string = string> {
    id: string;
    /** From `getItemLabel` — the ghost's text and the announcement's subject. */
    label: string;
    from: KanbanPosition<Col, Lane>;
    /** The cell currently under the pointer, or walked to by keyboard. `null` while unresolved. */
    target: KanbanCell<Col, Lane> | null;
    /**
     * The insertion index in `target`, already normalised to the `arrayMove` convention.
     *
     * **`null` means the hovered position is REFUSED** — no indicator is drawn and the cursor goes
     * `not-allowed`. A wall, not an error: same contract as Tree's `position: null`.
     */
    index: number | null;
    /** Viewport point for the ghost. `null` for a keyboard grab, which has no pointer. */
    point: Point | null;
    /** Which gesture is driving. The ghost anchors at the pointer, or at the card. */
    kind: "pointer" | "keyboard";
}
interface UseKanbanResult<Item, Col extends string = string, Lane extends string = string> {
    /**
     * The ONE derived layout the view AND the keyboard model read — Tree's `visible`.
     *
     * Derived once, here, so the two can never disagree about what "the next card" means. A collapsed
     * column keeps its cell: the *view* renders a rail instead of a list, but removing it from the
     * projection would make `←`/`→` skip a slot that is still on screen.
     */
    layout: readonly KanbanLaneView<Item, Col, Lane>[];
    /**
     * One cell's size — `paging.total(cell)` when known, else the loaded count. Never a paging
     * artifact.
     *
     * **The board does not display this anywhere; the caller does.** It is what a `column.trailing`
     * count chip reads, and it is public precisely so that deleting the built-in chip cost no
     * capability.
     */
    count: (cell: KanbanCell<Col, Lane>) => number;
    /**
     * The column's total across every lane. Equal to `count()` on an un-laned board — and the number a
     * board-level header wants on a swimlane board, where one header names every lane's slice at once.
     *
     * Also the honest left-hand side of a caller-written capacity rule in `canMove`: a cap on "work in
     * progress" is a property of the STAGE, not of one lane's slice of it.
     */
    columnCount: (column: Col) => number;
    hasMore: (cell: KanbanCell<Col, Lane>) => boolean;
    /** Fire and forget; the state lands in `pending` / `failed` below. */
    loadMore: (cell: KanbanCell<Col, Lane>) => void;
    /** Cell keys with a request in flight. */
    pending: ReadonlySet<string>;
    /** Cell keys whose last request rejected. `retryLoad` is the ONLY way out. */
    failed: ReadonlySet<string>;
    retryLoad: (cell: KanbanCell<Col, Lane>) => void;
    /** Is paging configured at all? The view renders no loader row without it. */
    paged: boolean;
    /** Echoed back so the view's observer needs no second copy of the config. */
    pagingRootMargin: number | undefined;
    collapsedColumns: ReadonlySet<Col>;
    toggleColumn: (id: Col) => void;
    collapsedLanes: ReadonlySet<Lane>;
    toggleLane: (id: Lane) => void;
    canMove: (move: KanbanMove<Col, Lane>) => boolean;
    move: (move: KanbanMove<Col, Lane>) => void;
    reorderColumns: boolean;
    canMoveColumn: (move: KanbanColumnMove<Col>) => boolean;
    moveColumn: (move: KanbanColumnMove<Col>) => void;
    draft: KanbanDraft<Col, Lane> | null;
    setDraft: (draft: KanbanDraft<Col, Lane> | null) => void;
    grabbed: string | null;
    setGrabbed: (id: string | null) => void;
    /** Stable key for a cell — the identity `pending` / `failed` and every internal map are keyed by. */
    cellKey: (cell: KanbanCell<Col, Lane>) => string;
    columns: readonly KanbanColumn<Col>[];
    lanes: readonly KanbanLane<Lane>[] | null;
    card: (item: Item) => React.ReactNode;
    getItemId: (item: Item) => string;
    getItemLabel: (item: Item) => string;
    isDisabled: (item: Item) => boolean;
    isColumnDisabled: (column: Col) => boolean;
    hasLanes: boolean;
}
/**
 * The stable identity of one `(column, lane)` list.
 *
 * **Length-prefixed, not separator-joined**, and that is not fussiness: `pending`, `failed`, the
 * bucket map and every paging decision are indexed by this string, so two cells colliding on one key
 * would silently share a fetch. A separator alone only works while it cannot appear in a
 * caller-declared id, which is an assumption about the CALLER's data — `("a|b", null)` and
 * `("a", "b")` join to the same thing. The length prefix pins where the column ends, and the
 * presence of the second delimiter distinguishes a `null` lane from one genuinely named `""`, so
 * the mapping is injective for every input.
 */
declare function cellKey<Col extends string, Lane extends string>(cell: KanbanCell<Col, Lane>): string;
declare function useKanban<Item, const Col extends string = string, const Lane extends string = string>(options: UseKanbanOptions<Item, Col, Lane>): UseKanbanResult<Item, Col, Lane>;

interface KanbanBoardProps<Item, Col extends string = string, Lane extends string = string> {
    /**
     * The engine. **Required, and the board's only data channel** — no `items`/`columns`/`getItemId`
     * of its own, because a second channel means props that are silently dead and duplicates that can
     * disagree (`docs/api-policy.md` § one state owner).
     */
    board: UseKanbanResult<Item, Col, Lane>;
    /** Density — and the column WIDTH with it. There is no `columnWidth`. @default "md" */
    size?: KanbanSize;
    /**
     * Whether a column draws a box. `false` gives it **no edge and no fill** — for a board already
     * inside a framed region, where a box per column is a box inside a box.
     *
     * It governs the COLUMNS only. A card always draws its own box: the card is the drag item, the drop
     * target and the tab stop, and one with no box would be a `cursor-grab` on a shape nothing paints.
     *
     * One exception, and it is the rail: a **COLLAPSED** column keeps its well even at `false`, because
     * a rail holds no cards and its box is the only thing saying a column is folded there.
     *
     * A boolean rather than a union because it is an independent SWITCH, not a choice between answers
     * (AGENTS §4): there is no second way to not-draw a box. _It replaces a `surface` prop over
     * `elevated | outlined | subtle | plain`. Three of those members were an elevation control on a
     * whole strip of columns — a statement about the PAGE the board sits on, not about the board — so a
     * board that wants lifted columns lifts what owns the page instead (`<Card shadow="sm">` around it).
     * `plain` was the only member answering a structural question, and this is that question._
     * @default true
     */
    bordered?: boolean;
    /**
     * Where a card's POINTER drag starts — the whole card, or a grip the card draws.
     *
     * Reach for `grip` when the card body is genuinely interactive. `card` bails out of a gesture that
     * began on a `button`/`a`/`input`/`select`/`textarea`/`[contenteditable]`/`[data-kanban-nodrag]`,
     * which covers the common cases, but that list is a guess about a node the board never wrote — a
     * checkbox row, a slider, a label a reader wants to select all start a drag instead. `grip` answers
     * it structurally: the card stops dragging, and the glyph is the only place a drag begins.
     *
     * It governs BOTH drag axes: with `columnReorder` on, `grip` also moves the column gesture onto a
     * grip at the head of the column header and stops the header itself dragging. A board that dragged
     * its cards from a glyph but its columns from anywhere would answer the same press two ways.
     *
     * Nothing about the KEYBOARD changes on either axis. The card keeps its tab stop and its
     * space/enter grab, the header keeps its tab stop and its `Alt`＋arrow move, because a grip is a
     * pointer affordance — the reader's hand never left the card.
     * @default "card"
     */
    handle?: KanbanHandle;
    /**
     * `auto` takes the board's height from its tallest column; `fill` takes it from the parent and
     * moves the scrolling inside each column. ONE union, never a `fillHeight` boolean pair — `fill`
     * needs a bounded parent (a flex/grid child with `min-h-0`) to have anything to fill.
     * @default "auto"
     */
    height?: KanbanHeight;
    /** The BOARD-level initial state: skeleton cards in every column. Per-cell paging has its own. */
    loading?: boolean;
    /** The board region's accessible name. A `<section>` with no name is not a landmark. */
    "aria-label"?: string;
    /** The board region's accessible name, by reference. */
    "aria-labelledby"?: string;
    /** Layout/spacing only, merged via `cn()`. */
    /** Override the component's own copy — the column expand/collapse controls, the actions menu
     *  tooltip, the paging row, an empty column's fallback line, and every sentence the keyboard
     *  drag announces. Merges under `<JenosizeUIProvider labels={{ kanbanBoard }}>`; see
     *  `docs/i18n-policy.md`. */
    labels?: KanbanBoardLabels;
    className?: string;
}
declare function KanbanBoard<Item, Col extends string = string, Lane extends string = string>(props: KanbanBoardProps<Item, Col, Lane>): React.JSX.Element;

export { KanbanBoard, type KanbanBoardProps, type KanbanCell, type KanbanCellView, type KanbanColumn, type KanbanColumnActions, type KanbanColumnMove, type KanbanColumnReorder, type KanbanDraft, type KanbanHandle, type KanbanHeight, type KanbanLane, type KanbanLaneView, type KanbanLanesOptions, type KanbanLoadMore, type KanbanMove, type KanbanPosition, type KanbanSize, type UseKanbanOptions, type UseKanbanResult, cellKey, useKanban };
