import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnNeedsName } from "../../lib/dev-warn";
import { useAutoScroll, useDrag } from "../../lib/drag";
import { dragGhostProps, ghostPosition } from "../../lib/drag-ghost";
import { Slot } from "../../lib/slot";
import { ButtonUtility } from "../button/ButtonUtility";
import { DropdownMenu } from "../dropdown-menu/DropdownMenu";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  EllipsisIcon,
  GripVerticalIcon,
  LoaderCircleIcon,
  PlusIcon,
  RotateCwIcon,
} from "../icons/core";
import { Skeleton } from "../skeleton/Skeleton";

import { columnInsertionIndex, insertionIndex, toColumnMove, toMove } from "./dnd";
import { keyIntent } from "./keyboard";
import {
  CARD_BASE,
  CARD_DISABLED,
  CARD_GHOST,
  CARD_GRABBED,
  CARD_PLACEHOLDER,
  CARD_REFUSED,
  CARD_SURFACE,
  CELL_BASE,
  CELL_EMPTY,
  HEADER_TRAILING,
  COLUMN_GHOST,
  COLUMN_INDICATOR,
  COLUMN_PLACEHOLDER,
  LANE_CELL_COLLAPSED,
  LANE_CELL_MIN,
  LANE_GUTTER,
  LANE_ROW,
  LANE_TOGGLE,
  COLUMN_BASE,
  COLUMN_DISABLED,
  COLUMN_SURFACE,
  DROP_INDICATOR,
  CARD_GRIP,
  CARD_GRIP_ROW,
  HEADER_BASE,
  HEADER_DRAGGABLE,
  HEADER_GRIPPED,
  LOADER_FAILED,
  LOADER_ROW,
  RAIL_BASE,
  RAIL_TITLE,
  HEADER_TITLE,
  KANBAN_GEOMETRY,
} from "./shared";

import type { KanbanCell, KanbanColumn, KanbanMove, KanbanPosition } from "./columns";
import type { CardRect, ColumnRect } from "./dnd";
import type { KanbanCursor, KanbanKeyState } from "./keyboard";
import type { KanbanCardSurface, KanbanHandle, KanbanHeight, KanbanSize, KanbanSurface } from "./shared";
import type { KanbanDraft, UseKanbanResult } from "./use-kanban";
import type { DragHandlers, Point } from "../../lib/drag";

/* ────────────────────────────────────────────────────────────────────────────
 * `KanbanBoard` — the view.
 *
 * ## The rule the whole file is built on
 *
 * **The library owns the SHELL; the caller owns the CONTENTS.** Everything drawn here is a box, an
 * edge, a spacing step or a state wash. The moment a decision is about *what a card says*, it is out
 * of scope and belongs to `board.card(item)` — a node this file renders and never parses.
 *
 * That is `Table`'s `columns` carve-out with `card` substituted for `cell`, and it is why there is
 * exactly ONE per-item DATA → NODE function in the whole API, plus the column's own `leading` /
 * `title` / `emptyMessage` node fields. No `renderColumnHeader`, no `renderCard`, no `children`.
 *
 * ## The other rule: don't claim a role you don't implement — so implement it
 *
 * `Table` deliberately refuses `role="treegrid"` because it has no keyboard model. This component
 * takes the other branch: the whole board is one tab stop, every card is reachable by arrow, and a
 * card can be picked up, walked and dropped without a pointer. So it may claim the roles it claims.
 * ──────────────────────────────────────────────────────────────────────────── */

export type { KanbanCardSurface, KanbanHandle, KanbanHeight, KanbanSize, KanbanSurface } from "./shared";

export interface KanbanBoardProps<Item, Col extends string = string, Lane extends string = string> {
  /**
   * The engine. **Required, and the board's only data channel** — no `items`/`columns`/`getItemId`
   * of its own, because a second channel means props that are silently dead and duplicates that can
   * disagree (`docs/api-policy.md` § one state owner).
   */
  board: UseKanbanResult<Item, Col, Lane>;
  /** Density — and the column WIDTH with it. There is no `columnWidth`. @default "md" */
  size?: KanbanSize;
  /**
   * The column's surface — **`<Card>`'s variant union, derived from it**, plus a `plain` member.
   *
   * `elevated` is a raised panel · `outlined` sits flush with the page · `subtle` is a sunken well the
   * cards sit inside · `plain` draws nothing, for a board already inside a framed region where a box
   * per column is a box inside a box. `outlined` is the default rather than Card's own `elevated`
   * because a column is a named region holding objects, not a panel that lifts off the page. The
   * CARDS default to the same member, so an untouched board is flat throughout — see `cardSurface`.
   *
   * It changes the surface and **nothing else** — same widths, same padding, same cards. The prop
   * NAMES what it sets, so it may not also move the geometry (AGENTS §4), and a board keeps its grid
   * when you toggle it.
   *
   * One exception, and it is the rail: a COLLAPSED column keeps the `outlined` well under every
   * member, because a rail holds no cards and its box is the only thing saying a column is folded
   * there.
   * @default "outlined"
   */
  surface?: KanbanSurface;
  /**
   * The CARD's surface — the same `<Card>` union as {@link KanbanBoardProps.surface}, **minus
   * `plain`**. A card is the drag object, the drop target and the tab stop, so it always draws a box;
   * a `plain` one would be a `cursor-grab` on a shape nothing paints.
   *
   * `outlined` (default) is flat — the same fill as the column, separated by its hairline alone ·
   * `elevated` lifts off its host (`shadow-sm` in light, one stop up in dark) · `subtle` recedes,
   * which is the pairing for an `elevated` column.
   *
   * **The default deliberately MATCHES `surface`'s**, so an untouched board is flat throughout: two
   * hairlines, no shadow anywhere. That is a taste call, and it is the one pairing where a card
   * carries no fill step of its own — in light both boxes are `#FFF`, and in dark both are gray-950,
   * so the card's 1px edge is the whole separation. For a card that reads as an OBJECT above its
   * column, set `cardSurface="elevated"` (or sink the column to `subtle` and leave the cards flat).
   *
   * Like `surface`, it changes the surface and **nothing else** — same widths, same padding, same
   * geometry. Two things deliberately do not follow it: the drag GHOST (a held object is elevated by
   * definition, and it floats over other columns, so it stays opaque) and the dashed placeholder the
   * carried card leaves behind (it has no fill to vary).
   * @default "outlined"
   */
  cardSurface?: KanbanCardSurface;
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
  className?: string;
}

/** How many skeleton cards a loading column draws. Enough to read as a list, few enough to stay quiet. */
const LOADING_CARDS = 3;

/** How long a held arrow key may go unannounced. Calendar's rule — a flooded buffer is unreadable. */
const ANNOUNCE_MS = 300;

const GRAB_HINT = "Press space or enter to pick this card up, then use the arrow keys to move it.";

/** The keys the board OWNS. Held down at a bound they must still not scroll the page. */
const OWNED_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

/** How far from the bottom the loader auto-fires. Roughly two card heights of warning. */
const DEFAULT_ROOT_MARGIN = 240;

/**
 * A column being carried. Deliberately NOT on `UseKanbanResult`: the hook publishes ONE `draft`,
 * which is the card gesture the ghost, the placeholder, the indicator and keyboard grab mode all read
 * — a second published draft would be a second thing for those four to disagree about. A column drag
 * has exactly one consumer (this view) and no keyboard-grab equivalent, so it stays local.
 */
/**
 * The header's key handler reuses `keyIntent` purely for its MODIFIER discipline — the `Alt`-alone
 * check that stops `Alt+⌘+←` falling through. Nothing about a header is a cursor in the card grid,
 * so the rest of the state is a constant that makes every other key a no-op.
 */
const COLUMN_KEY_STATE = {
  counts: [] as readonly (readonly number[])[],
  collapsed: [] as readonly boolean[],
  cursor: { lane: 0, column: 0, index: 0 },
  mode: "navigate" as const,
  origin: null,
  grabbable: false,
};

interface ColumnDraft<Col extends string> {
  id: Col;
  fromIndex: number;
  /** The destination slot, already normalised. `null` means the position is REFUSED. */
  index: number | null;
  point: Point;
}

/**
 * `paging.rootMargin`, guarded.
 *
 * The whole FINITE range is meaningful — `0` fires only once the loader is actually visible, and a
 * NEGATIVE margin shrinks the observer's root, which is the legitimate way to fire later — so there
 * is nothing to clamp and no union to write. The one bad value is non-finite: it reaches the
 * `IntersectionObserver` constructor as `"NaNpx"`, which throws, and a paging board that throws on
 * mount is not a subtle failure. So the fallback keeps the render alive and the warning reports what
 * the fallback would otherwise hide — the two are not alternatives.
 */
function resolveRootMargin(value: number | undefined): number {
  if (value === undefined) return DEFAULT_ROOT_MARGIN;
  if (Number.isFinite(value)) return value;
  devWarn(`<KanbanBoard> \`paging.rootMargin\` must be a finite number of pixels — got ${value}. Falling back to ${DEFAULT_ROOT_MARGIN}.`);
  return DEFAULT_ROOT_MARGIN;
}

/**
 * A column's title as a STRING, for the announcement.
 *
 * `title` is a `ReactNode` — the header renders it and never needs to read it — so a non-string
 * title has no text for a live region to carry. The id is the honest fallback: it is what the caller
 * declared, and it is never empty. (Every title in practice is a string; this is the escape hatch,
 * not the path.)
 */
const columnLabel = <Col extends string>(column: KanbanColumn<Col> | undefined): string =>
  column === undefined ? "" : typeof column.title === "string" ? column.title : column.id;

export function KanbanBoard<Item, Col extends string = string, Lane extends string = string>(props: KanbanBoardProps<Item, Col, Lane>) {
  const { board, size = "md", height = "auto", handle = "card", surface = "outlined", cardSurface = "outlined", loading = false, className } = props;
  const ariaLabel = props["aria-label"];
  const ariaLabelledBy = props["aria-labelledby"];

  const geometry = KANBAN_GEOMETRY[size];
  const rootMargin = resolveRootMargin(board.pagingRootMargin);
  const scope = React.useId();
  const rootRef = React.useRef<HTMLElement>(null);

  warnNeedsName("KanbanBoard", ariaLabel != null || ariaLabelledBy != null, "`aria-label` or `aria-labelledby`");

  /* ── the flat address book ──────────────────────────────────────────────
   * `layout` is already the ONE projection the view and the keyboard model share; this indexes it by
   * card id so a keypress can find where it is without walking the grid. */

  const addresses = React.useMemo(() => {
    const byId = new Map<string, { cursor: KanbanCursor; item: Item }>();
    let first: string | null = null;
    for (const [lane, laneView] of board.layout.entries()) {
      for (const [column, cell] of laneView.cells.entries()) {
        for (const [index, item] of cell.items.entries()) {
          const id = board.getItemId(item);
          byId.set(id, { cursor: { lane, column, index }, item });
          first ??= id;
        }
      }
    }
    return { byId, first };
  }, [board]);

  const counts = React.useMemo(() => board.layout.map((laneView) => laneView.cells.map((cell) => cell.items.length)), [board.layout]);

  /* The keyboard model and the DOM must agree about what a landing IS, so these are turned on
   * together: a collapsed column renders a rail instead of its cards, and `keyboard.ts` counts that
   * rail as exactly one landing. A collapsed column KEEPS its cell in `layout` — removing it would
   * make `←`/`→` skip a slot that is visibly on screen. */
  const collapsed = React.useMemo(() => board.columns.map((column) => board.collapsedColumns.has(column.id)), [board.collapsedColumns, board.columns]);

  /* ── the roving tab stop ────────────────────────────────────────────────
   * Exactly one card in the whole board carries `tabIndex={0}`. It is stored as an ID rather than a
   * node, and recomputed against `layout` every render, because a card that paged away, moved, or
   * was filtered out must not strand the board's only tab stop. */

  const [focusedId, setFocusedId] = React.useState<string | null>(null);
  const tabStopId = board.grabbed ?? (focusedId !== null && addresses.byId.has(focusedId) ? focusedId : addresses.first);

  /* Focus is moved imperatively, but ONLY on the render that a keypress asked for — an unconditional
   * effect would steal focus from whatever the reader is actually using every time `items` changes. */
  const pendingFocus = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    const id = pendingFocus.current;
    if (id === null) return;
    pendingFocus.current = null;
    const card = cardElement(rootRef.current, id);
    card?.focus();
    // `nearest` on BOTH axes: the column scrolls vertically and the strip horizontally, and the
    // board must follow focus rather than letting the arrow key scroll the page.
    card?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  /* ── announcements ──────────────────────────────────────────────────────
   * One live region per board, mounted from the FIRST render — a screen reader announces mutations
   * to a region it is already observing, never the arrival of a region that comes with its text
   * already inside (`table/toolbar.tsx` learned this the expensive way). */

  const [status, setStatus] = React.useState("");
  const announceTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const announce = React.useCallback((message: string) => {
    if (announceTimer.current !== null) clearTimeout(announceTimer.current);
    announceTimer.current = setTimeout(() => setStatus(message), ANNOUNCE_MS);
  }, []);
  const announceRef = React.useRef(announce);
  announceRef.current = announce;
  React.useEffect(
    () => () => {
      if (announceTimer.current !== null) clearTimeout(announceTimer.current);
    },
    []
  );

  /* ── the binding ────────────────────────────────────────────────────────
   * ONE delegated handler on the board root. Cards carry no key handler of their own, so a caller's
   * `<input>` inside a card keeps its own arrows — the guard is that the event must have originated
   * ON the card, not merely inside it. */

  const cellOf = React.useCallback(
    (cursor: KanbanCursor): KanbanCell<Col, Lane> | null => {
      const laneView = board.layout[cursor.lane];
      const cell = laneView?.cells[cursor.column];
      return cell === undefined ? null : { column: cell.column, lane: cell.lane };
    },
    [board.layout]
  );

  const positionText = React.useCallback(
    (cursor: KanbanCursor) => {
      const cell = board.layout[cursor.lane]?.cells[cursor.column];
      const total = cell === undefined ? 0 : cell.items.length;
      const laneTitle = board.layout[cursor.lane]?.lane;
      const lanePart = laneTitle == null ? "" : `${columnLabel({ id: laneTitle.id, title: laneTitle.title })}, `;
      return `${lanePart}${columnLabel(board.columns[cursor.column])}, position ${cursor.index + 1} of ${Math.max(total, cursor.index + 1)}`;
    },
    [board.columns, board.layout]
  );

  /* ── the pointer drag ───────────────────────────────────────────────────
   * Three layers, and the split is the point: `dnd.ts` is pure maths over rects passed in,
   * `board.canMove` is a pure veto, and THIS is the only place that touches the DOM. Nothing else in
   * the component learns what a pointer is. */

  const dragNodeRef = React.useRef<HTMLElement | null>(null);
  const autoScroll = useAutoScroll(dragNodeRef, {
    // A board's columns scroll vertically and its strip horizontally, and a drag toward the
    // bottom-right corner needs both at once — the reason `useAutoScroll` grew an axis at all.
    axis: "both",
  });

  /* Read through a ref so the drag config can be an inline closure without reinstalling listeners
   * mid-gesture, and so the resolver below always sees the CURRENT board rather than the one from
   * the frame the drag began on. */
  const boardRef = React.useRef(board);
  boardRef.current = board;

  const resolveDrop = React.useCallback((point: Point, from: KanbanPosition<Col, Lane>, id: string) => {
    /* `elementFromPoint` + `closest`, NOT rect maths on the cell axis. Cells are content-sized, so a
     * busy lane is taller than a quiet one and a y → cell mapping would be wrong exactly when a lane
     * is busy — Calendar's month grid learned this. The position WITHIN a cell stays rect maths,
     * because that list IS uniform. */
    // jsdom does not implement `elementFromPoint` at all, so the guard is not defensive padding —
    // without it a consumer's own jsdom test of a board throws on the first `mousemove`. Calendar's
    // `drag.ts` carries the identical guard for the identical reason.
    if (typeof document.elementFromPoint !== "function") return { target: null, index: null };
    const under = document.elementFromPoint(point.x, point.y);
    const cellEl = under === null ? null : (under as HTMLElement).closest<HTMLElement>("[data-kanban-cell]");
    if (cellEl === null) return { target: null, index: null };

    const column = cellEl.dataset.kanbanCell as Col | undefined;
    if (column === undefined) return { target: null, index: null };
    const laneAttr = cellEl.dataset.kanbanLane;
    const target: KanbanCell<Col, Lane> = { column, lane: laneAttr === undefined || laneAttr === "" ? null : (laneAttr as Lane) };

    const rects: CardRect[] = [];
    for (const el of cellEl.querySelectorAll<HTMLElement>("[data-kanban-card]")) {
      const rect = el.getBoundingClientRect();
      rects.push({ id: el.dataset.kanbanCard ?? "", top: rect.top, bottom: rect.bottom });
    }

    const live = boardRef.current;
    const candidate = toMove(id, from, target, insertionIndex(point.y, rects));
    // `index: null` means REFUSED — no indicator, `cursor-not-allowed`. A wall, not an error, and the
    // same contract as Tree's `position: null`.
    return { target, index: live.canMove(candidate) ? candidate.to.index : null };
  }, []);

  /* ── the armed gesture ──────────────────────────────────────────────────
   * `useDrag` hands `onStart` the event that ACTIVATED the drag — for a mouse that is the `mousemove`
   * which crossed the 4px threshold, whose target is `document`, not the card. So the element that
   * was actually pressed has to be recorded at `mousedown` and read back here.
   *
   * This is Calendar's `arm()` factory rather than a second mechanism, and its `stopPropagation` is
   * load-bearing for the same reason: a board grows a SECOND drag axis on the column headers, which
   * sit above the cards in the DOM. Without the stop, a card's `mousedown` would also reach the
   * header's handler and every card drag would silently become a column drag — the exact shape of
   * the resize-inside-chip bug Calendar already paid for. */
  const pending = React.useRef<{ card: HTMLElement; origin: HTMLElement } | null>(null);

  const armCard = React.useCallback((event: React.MouseEvent | React.TouchEvent) => {
    event.stopPropagation();
    const origin = event.target as HTMLElement | null;
    const card = origin?.closest<HTMLElement>("[data-kanban-card]") ?? null;
    pending.current = card === null || origin === null ? null : { card, origin };
  }, []);

  const dragHandlers = React.useMemo<DragHandlers>(
    () => ({
      onMouseDown: (event) => {
        armCard(event);
        dragRef.current?.onMouseDown(event);
      },
      onTouchStart: (event) => {
        armCard(event);
        dragRef.current?.onTouchStart(event);
      },
    }),
    [armCard]
  );

  const drag = useDrag<KanbanDraft<Col, Lane>>({
    onStart: (point) => {
      const armed = pending.current;
      pending.current = null;
      if (armed === null) return null;
      const { card, origin } = armed;
      /* The card body is the CALLER's, so it may hold buttons, links and inputs. A gesture that began
       * on one of those is theirs — without this bail, pressing a button inside a card starts a drag
       * instead of activating it. `data-kanban-nodrag` is the documented opt-out for anything this
       * selector misses, and it lives in the spec's Usage rather than only in this comment. */
      if (origin.closest("button, a, input, select, textarea, [contenteditable], [data-kanban-nodrag]") !== null) return null;

      const id = card.dataset.kanbanCard;
      if (id === undefined) return null;
      const live = boardRef.current;
      const entry = addresses.byId.get(id);
      if (entry === undefined) return null;

      const laneView = live.layout[entry.cursor.lane];
      const cell = laneView?.cells[entry.cursor.column];
      if (cell === undefined) return null;
      if (live.isDisabled(entry.item) || live.isColumnDisabled(cell.column)) return null;

      dragNodeRef.current = card;
      autoScroll.arm();
      return {
        id,
        label: live.getItemLabel(entry.item),
        from: { column: cell.column, lane: cell.lane, index: entry.cursor.index },
        target: { column: cell.column, lane: cell.lane },
        index: null,
        point,
        kind: "pointer",
      };
    },
    onMove: (draft, point) => {
      const resolved = resolveDrop(point, draft.from, draft.id);
      const next: KanbanDraft<Col, Lane> = { ...draft, point, target: resolved.target ?? draft.target, index: resolved.index };
      boardRef.current.setDraft(next);
      return next;
    },
    onEnd: (draft) => {
      autoScroll.disarm();
      dragNodeRef.current = null;
      boardRef.current.setDraft(null);
      // Re-resolved from the draft's own point rather than trusting a stored index: the list under
      // the pointer can have changed since the last `onMove` (a paged-in row, a re-render).
      if (draft.point === null) return;
      const resolved = resolveDrop(draft.point, draft.from, draft.id);
      if (resolved.target === null || resolved.index === null) return;
      boardRef.current.move({ id: draft.id, from: draft.from, to: { ...resolved.target, index: resolved.index } });
    },
    onCancel: () => {
      autoScroll.disarm();
      dragNodeRef.current = null;
      boardRef.current.setDraft(null);
    },
  });

  const dragRef = React.useRef<DragHandlers | null>(null);
  dragRef.current = drag.handlers;

  /* ── the SECOND drag axis: the column headers ───────────────────────────
   * A separate `useDrag` rather than one instance with a union draft, and the reason it is
   * unambiguous is structural: a column's header and its cards are SIBLINGS, not ancestor and
   * descendant, so a card's `mousedown` never bubbles to the header's handler. Each `arm()` still
   * calls `stopPropagation` — Calendar's idiom, kept because the cost is nothing and the failure it
   * prevents (every card drag silently becoming a column drag) is invisible until someone nests the
   * two. */

  const [columnDraft, setColumnDraft] = React.useState<ColumnDraft<Col> | null>(null);
  const columnDraftRef = React.useRef<ColumnDraft<Col> | null>(null);
  columnDraftRef.current = columnDraft;
  const pendingColumn = React.useRef<{ id: Col; origin: HTMLElement } | null>(null);

  const resolveColumnDrop = React.useCallback((point: Point, id: Col, fromIndex: number) => {
    const root = rootRef.current;
    if (root === null) return null;
    const rects: ColumnRect[] = [];
    for (const el of root.querySelectorAll<HTMLElement>("[data-kanban-column]")) {
      const rect = el.getBoundingClientRect();
      rects.push({ id: el.dataset.kanbanColumn ?? "", left: rect.left, right: rect.right });
    }
    const candidate = toColumnMove(id, fromIndex, columnInsertionIndex(point.x, rects));
    return boardRef.current.canMoveColumn(candidate) ? candidate.index : null;
  }, []);

  const columnDrag = useDrag<ColumnDraft<Col>>({
    onStart: (point) => {
      const armed = pendingColumn.current;
      pendingColumn.current = null;
      if (armed === null) return null;
      // The header holds the `⋯` and the `+`. Same bail as a card's, and it is the single reason
      // those two still work while the whole header is a drag handle.
      if (armed.origin.closest("button, a, [data-kanban-nodrag]") !== null) return null;

      const live = boardRef.current;
      const fromIndex = live.columns.findIndex((c) => c.id === armed.id);
      if (fromIndex === -1) return null;
      const next: ColumnDraft<Col> = { id: armed.id, fromIndex, index: null, point };
      setColumnDraft(next);
      /* The SAME autoscroll the cards arm, for a stronger reason: a card can be dropped into any
         column, but a column can only be dropped into a POSITION, and the position you want is the
         off-screen one you are dragging toward. Without this the gesture dead-ends at the viewport
         edge and the strip never follows — reachable only by releasing, scrolling and re-grabbing.

         The node MUST be set first: `arm()` resolves both scrollports by walking up from
         `dragNodeRef.current`, so arming against a `null` ref finds no box and returns silently —
         an autoscroll that reads as wired and does nothing. */
      dragNodeRef.current = armed.origin;
      autoScroll.arm();
      return next;
    },
    onMove: (draftValue, point) => {
      const next = { ...draftValue, point, index: resolveColumnDrop(point, draftValue.id, draftValue.fromIndex) };
      setColumnDraft(next);
      return next;
    },
    onEnd: (draftValue) => {
      autoScroll.disarm();
      dragNodeRef.current = null;
      setColumnDraft(null);
      const index = resolveColumnDrop(draftValue.point, draftValue.id, draftValue.fromIndex);
      if (index === null) return;
      boardRef.current.moveColumn({ id: draftValue.id, index });
    },
    onCancel: () => {
      autoScroll.disarm();
      dragNodeRef.current = null;
      setColumnDraft(null);
    },
  });

  const columnDragRef = React.useRef<DragHandlers | null>(null);
  columnDragRef.current = columnDrag.handlers;

  const columnHandlersFor = React.useCallback(
    (id: Col): DragHandlers => ({
      onMouseDown: (event) => {
        event.stopPropagation();
        pendingColumn.current = { id, origin: event.target as HTMLElement };
        columnDragRef.current?.onMouseDown(event);
      },
      onTouchStart: (event) => {
        event.stopPropagation();
        pendingColumn.current = { id, origin: event.target as HTMLElement };
        columnDragRef.current?.onTouchStart(event);
      },
    }),
    []
  );

  /** `Alt`＋`←`/`→` on a focused header. Announced through the board's one status region. */
  const moveColumnBy = React.useCallback((id: Col, delta: -1 | 1) => {
    const live = boardRef.current;
    const at = live.columns.findIndex((c) => c.id === id);
    if (at === -1) return;
    const candidate = { id, index: at + delta };
    if (!live.canMoveColumn(candidate)) return;
    live.moveColumn(candidate);
    announceRef.current(`${columnLabel(live.columns[at])} moved to position ${candidate.index + 1} of ${live.columns.length}.`);
  }, []);

  /* The hook's draft is the single source the ghost, the placeholder, the indicator AND keyboard grab
   * mode all render from — Calendar's model rather than Tree's, because a board has four consumers of
   * the same "where is it going" answer instead of two. */
  const draft = board.draft;

  /* The roving stop follows REAL focus, not only keyboard walks: a reader who clicks a card, or tabs
   * out to a caller's button inside one and back, must find the arrow keys picking up from there. */
  const onFocus = (event: React.FocusEvent<HTMLElement>) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>("[data-kanban-card]");
    const id = card?.dataset.kanbanCard;
    if (id !== undefined && id !== focusedId) setFocusedId(id);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const card = target.closest<HTMLElement>("[data-kanban-card]");
    // Originated INSIDE the card (a caller's button, a caller's input) — those keys are theirs.
    if (card === null || target !== card) return;

    const id = card.dataset.kanbanCard;
    if (id === undefined) return;

    const grabbing = board.grabbed !== null && draft !== null;
    const entry = addresses.byId.get(grabbing ? draft.id : id);
    if (entry === undefined) return;

    const origin = grabbing ? { lane: laneIndexOf(board, draft.from.lane), column: columnIndexOf(board, draft.from.column), index: draft.from.index } : null;
    const cursor: KanbanCursor =
      grabbing && draft.target !== null
        ? { lane: laneIndexOf(board, draft.target.lane), column: columnIndexOf(board, draft.target.column), index: draft.index ?? draft.from.index }
        : entry.cursor;

    const ownColumn = board.columns[entry.cursor.column];
    const state: KanbanKeyState = {
      counts,
      collapsed,
      cursor,
      mode: grabbing ? "grab" : "navigate",
      origin,
      // A disabled card is a valid navigation LANDING but not a valid grab SOURCE, and so is a card
      // in a disabled column — both arrive at `keyboard.ts` as this one boolean.
      grabbable: !board.isDisabled(entry.item) && ownColumn !== undefined && !board.isColumnDisabled(ownColumn.id),
    };

    const intent = keyIntent(event, state);

    if (intent === null) {
      // A wall still swallows the key, or `↓` at the last card scrolls the PAGE instead.
      if (OWNED_KEYS.has(event.key) && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) event.preventDefault();
      return;
    }

    switch (intent.type) {
      case "focus": {
        const cell = board.layout[intent.cursor.lane]?.cells[intent.cursor.column];
        const next = cell?.items[intent.cursor.index];
        if (next === undefined) return;
        event.preventDefault();
        const nextId = board.getItemId(next);
        pendingFocus.current = nextId;
        setFocusedId(nextId);
        return;
      }
      case "grab": {
        event.preventDefault();
        const cell = cellOf(entry.cursor);
        if (cell === null) return;
        const label = board.getItemLabel(entry.item);
        board.setGrabbed(id);
        board.setDraft({
          id,
          label,
          from: { ...cell, index: entry.cursor.index },
          target: cell,
          index: entry.cursor.index,
          point: null,
          kind: "keyboard",
        });
        announce(`${label} grabbed. Use arrow keys to move, space to drop, escape to cancel.`);
        return;
      }
      case "draft": {
        event.preventDefault();
        if (!grabbing) return;
        const cell = cellOf(intent.cursor);
        if (cell === null) return;
        const candidate: KanbanMove<Col, Lane> = { id: draft.id, from: draft.from, to: { ...cell, index: intent.cursor.index } };
        /* A refused landing is a WALL: the draft does not advance and nothing is announced. The
         * ORIGIN is exempt, because walking back to where the card started is not a move the veto
         * has any business refusing — `canMove` reports it as a no-op, which is true and is exactly
         * why it must not be treated as a refusal here. */
        const backHome = cell.column === draft.from.column && cell.lane === draft.from.lane && intent.cursor.index === draft.from.index;
        if (!backHome && !board.canMove(candidate)) return;
        board.setDraft({ ...draft, target: cell, index: intent.cursor.index });
        announce(`${draft.label}, ${positionText(intent.cursor)}.`);
        return;
      }
      case "drop": {
        event.preventDefault();
        if (!grabbing || draft.target === null || draft.index === null) return;
        const candidate: KanbanMove<Col, Lane> = { id: draft.id, from: draft.from, to: { ...draft.target, index: draft.index } };
        const committed = board.canMove(candidate);
        if (committed) board.move(candidate);
        announce(
          committed
            ? `${draft.label} dropped in ${positionText({ lane: laneIndexOf(board, draft.target.lane), column: columnIndexOf(board, draft.target.column), index: draft.index })}.`
            : `Move cancelled. ${draft.label} returned to ${columnLabel(board.columns[columnIndexOf(board, draft.from.column)])}.`
        );
        board.setGrabbed(null);
        board.setDraft(null);
        pendingFocus.current = draft.id;
        setFocusedId(draft.id);
        return;
      }
      case "cancel": {
        event.preventDefault();
        if (grabbing) {
          announce(`Move cancelled. ${draft.label} returned to ${columnLabel(board.columns[columnIndexOf(board, draft.from.column)])}.`);
          pendingFocus.current = draft.id;
          setFocusedId(draft.id);
        }
        board.setGrabbed(null);
        board.setDraft(null);
        return;
      }
      // The column-reorder axis belongs to the HEADER, not to a card. Swallowed here so `Alt`＋arrow
      // on a card cannot fall through to plain navigation.
      case "moveColumn": {
        event.preventDefault();
        return;
      }
    }
  };

  return (
    <section
      ref={rootRef}
      // Not a `role="group"` and not a bare `<div>`: the board IS a region a reader navigates to, and
      // `aria-roledescription` is what makes a screen reader say "board" instead of "region".
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-roledescription="board"
      className={cn(
        // The board is a SCROLLER, not a surface — no fill of its own, or it fights whatever page
        // hosts it.
        //
        // `items-stretch` at BOTH heights, and that is the design: a board's columns are drop
        // targets, and a column holding one card would otherwise be a third of the height of its
        // neighbour and correspondingly harder to aim at. `auto` and `fill` differ in where the
        // board gets its own height — from the tallest column, or from its parent — never in
        // whether the columns agree with each other.
        "flex w-full items-stretch overflow-x-auto",
        geometry.strip,
        height === "fill" && "min-h-0 flex-1",
        className
      )}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      // With no card anywhere there is no roving tab stop, so the REGION takes the tab stop instead —
      // an empty board must still be reachable, or a reader cannot discover it exists.
      tabIndex={tabStopId === null ? 0 : undefined}
    >
      {board.hasLanes ? (
        <LanedBoard
          board={board}
          cardSurface={cardSurface}
          columnDraft={columnDraft}
          columnHandlersFor={columnHandlersFor}
          draft={draft}
          dragHandlers={dragHandlers}
          geometry={geometry}
          handle={handle}
          hintId={`${scope}-hint`}
          loading={loading}
          onMoveColumn={moveColumnBy}
          rootMargin={rootMargin}
          scope={scope}
          surface={surface}
          tabStopId={tabStopId}
        />
      ) : (
        board.layout.map((laneView) =>
          laneView.cells.map((cell, columnIndex) => {
            const column = board.columns.find((c) => c.id === cell.column);
            if (column === undefined) return null;
            /* The same inverse as the cards' indicator: the source column stays on screen as a
             placeholder, so the RENDERED position is one past `index` once the insertion point is
             at or beyond the column's own slot. */
            const rawColumnIndex =
              columnDraft === null || columnDraft.index === null
                ? null
                : columnDraft.index >= columnDraft.fromIndex
                  ? columnDraft.index + 1
                  : columnDraft.index;
            return (
              <React.Fragment key={`${laneView.lane === null ? "" : laneView.lane.id}-${cell.column}`}>
                {rawColumnIndex === columnIndex ? <div aria-hidden="true" className={COLUMN_INDICATOR} /> : null}
                <BoardColumn
                  board={board}
                  cardSurface={cardSurface}
                  cell={cell}
                  column={column}
                  columnDragging={columnDraft?.id === cell.column}
                  columnHandlers={board.reorderColumns ? columnHandlersFor(cell.column) : null}
                  draft={draft}
                  dragHandlers={dragHandlers}
                  geometry={geometry}
                  handle={handle}
                  headerId={`${scope}-${cell.column}`}
                  height={height}
                  hintId={`${scope}-hint`}
                  loading={loading}
                  onMoveColumn={moveColumnBy}
                  rootMargin={rootMargin}
                  surface={surface}
                  tabStopId={tabStopId}
                />
                {/* Tail only — see `CellList`'s trailing indicator. */}
                {rawColumnIndex === columnIndex + 1 && columnIndex === laneView.cells.length - 1 ? (
                  <div aria-hidden="true" className={COLUMN_INDICATOR} />
                ) : null}
              </React.Fragment>
            );
          })
        )
      )}

      {/* The ghost lives at the BOARD root, outside every column's overflow box, and is `fixed` so
          no ancestor's `overflow` can clip it. `aria-hidden` because the live region already carries
          what it says — announcing the label twice is worse than not drawing it. */}
      {draft !== null && draft.point !== null ? (
        <div {...dragGhostProps} className={cn(CARD_GHOST, geometry.column, geometry.cardPad)} style={ghostPosition(draft.point, geometry.columnPx)}>
          <p className="truncate text-sm font-medium text-primary">{draft.label}</p>
        </div>
      ) : null}

      {columnDraft === null ? null : (
        <div {...dragGhostProps} className={cn(COLUMN_GHOST, geometry.column, geometry.header)} style={ghostPosition(columnDraft.point, geometry.columnPx)}>
          <p className={cn(HEADER_TITLE, geometry.title)}>{columnLabel(board.columns.find((c) => c.id === columnDraft.id))}</p>
        </div>
      )}

      <div className="sr-only" id={`${scope}-hint`}>
        {GRAB_HINT}
      </div>
      <div aria-live="polite" className="sr-only" role="status">
        {status}
      </div>
    </section>
  );
}

/* ── index helpers ────────────────────────────────────────────────────────── */

const columnIndexOf = <Item, Col extends string, Lane extends string>(board: UseKanbanResult<Item, Col, Lane>, column: Col) =>
  board.columns.findIndex((c) => c.id === column);

const laneIndexOf = <Item, Col extends string, Lane extends string>(board: UseKanbanResult<Item, Col, Lane>, lane: Lane | null) =>
  lane === null
    ? 0
    : Math.max(
        0,
        board.layout.findIndex((l) => l.lane?.id === lane)
      );

/** `querySelector` with the id in an ATTRIBUTE SELECTOR would need escaping; a scan does not. */
function cardElement(root: HTMLElement | null, id: string): HTMLElement | null {
  if (root === null) return null;
  for (const el of root.querySelectorAll<HTMLElement>("[data-kanban-card]")) {
    if (el.dataset.kanbanCard === id) return el;
  }
  return null;
}

/* ── the slot ─────────────────────────────────────────────────────────────── */

interface BoardColumnProps<Item, Col extends string, Lane extends string> {
  board: UseKanbanResult<Item, Col, Lane>;
  cardSurface: KanbanCardSurface;
  cell: { column: Col; lane: Lane | null; items: readonly Item[] };
  column: KanbanColumn<Col>;
  /** This column is the one being carried — it stays in place as a dashed well. */
  columnDragging: boolean;
  /** `null` when `columnReorder` is off: the header is then not draggable and takes no tab stop. */
  columnHandlers: DragHandlers | null;
  draft: KanbanDraft<Col, Lane> | null;
  dragHandlers: DragHandlers;
  geometry: (typeof KANBAN_GEOMETRY)[KanbanSize];
  handle: KanbanHandle;
  headerId: string;
  height: KanbanHeight;
  hintId: string;
  loading: boolean;
  onMoveColumn: (id: Col, delta: -1 | 1) => void;
  rootMargin: number;
  surface: KanbanSurface;
  tabStopId: string | null;
}

function BoardColumn<Item, Col extends string, Lane extends string>({
  board,
  cardSurface,
  cell,
  column,
  columnDragging,
  columnHandlers,
  draft,
  dragHandlers,
  geometry,
  handle,
  headerId,
  height,
  hintId,
  loading,
  onMoveColumn,
  rootMargin,
  surface,
  tabStopId,
}: BoardColumnProps<Item, Col, Lane>) {
  const isCollapsed = board.collapsedColumns.has(cell.column);

  if (isCollapsed) {
    return (
      <section
        aria-labelledby={headerId}
        /* `COLUMN_SURFACE.outlined`, not the `surface` member: a rail keeps its well on a `plain`
           board, because the box is the only thing saying a column is folded here (see RAIL_BASE). */
        className={cn(
          COLUMN_BASE,
          COLUMN_SURFACE.outlined,
          geometry.rail,
          column.disabled === true && COLUMN_DISABLED,
          height === "fill" && "h-full",
          column.className
        )}
        data-kanban-column={cell.column}
      >
        {/* The SAME section, a different body. A rail is still a drop target, so it carries the cell
            attributes — with no cards inside, `insertionIndex` resolves it to 0, which is what
            "dropped onto a collapsed column" means. */}
        <div className={RAIL_BASE} data-kanban-cell={cell.column} data-kanban-lane={cell.lane ?? ""}>
          {/* A real `<button>`, not a click handler on the rail: the rail is ALSO a drop target, and
              a `<div>` that both drops and activates is ambiguous to every assistive technology. */}
          <button
            aria-expanded={false}
            className="flex shrink-0 cursor-pointer rounded-md p-1 text-fg-quaternary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2"
            onClick={() => board.toggleColumn(cell.column)}
            type="button"
          >
            <ChevronsRightIcon aria-hidden="true" className="size-4" />
            <span className="sr-only">Expand column</span>
          </button>
          <h3 className={RAIL_TITLE} id={headerId}>
            {column.title}
          </h3>
          {/* The rail is the header, collapsed — so it carries the SAME caller slot rather than a
              summary of its own. A column that hides its count when narrowed hides it because the
              caller's node says so, not because the component made a second decision. */}
          {column.trailing == null ? null : <Slot className={HEADER_TRAILING}>{column.trailing}</Slot>}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headerId}
      className={cn(
        COLUMN_BASE,
        COLUMN_SURFACE[surface],
        geometry.column,
        column.disabled === true && COLUMN_DISABLED,
        height === "fill" && "h-full",
        columnDragging && COLUMN_PLACEHOLDER,
        column.className
      )}
      data-kanban-column={cell.column}
      data-kanban-column-dragging={columnDragging ? "" : undefined}
    >
      <ColumnHeader
        board={board}
        column={column}
        columnHandlers={columnHandlers}
        columnId={cell.column}
        geometry={geometry}
        handle={handle}
        headerId={headerId}
        onMoveColumn={onMoveColumn}
      />

      <CellList
        board={board}
        cardSurface={cardSurface}
        cell={cell}
        column={column}
        draft={draft}
        dragHandlers={dragHandlers}
        geometry={geometry}
        handle={handle}
        hintId={hintId}
        loading={loading}
        rootMargin={rootMargin}
        tabStopId={tabStopId}
      />
    </section>
  );
}

/* ── swimlanes ────────────────────────────────────────────────────────────── */

interface LanedBoardProps<Item, Col extends string, Lane extends string> {
  board: UseKanbanResult<Item, Col, Lane>;
  cardSurface: KanbanCardSurface;
  columnDraft: ColumnDraft<Col> | null;
  columnHandlersFor: (id: Col) => DragHandlers;
  draft: KanbanDraft<Col, Lane> | null;
  dragHandlers: DragHandlers;
  geometry: (typeof KANBAN_GEOMETRY)[KanbanSize];
  handle: KanbanHandle;
  hintId: string;
  loading: boolean;
  onMoveColumn: (id: Col, delta: -1 | 1) => void;
  rootMargin: number;
  scope: string;
  surface: KanbanSurface;
  tabStopId: string | null;
}

/**
 * The two-axis layout: one strip of column headers above N lane rows.
 *
 * The column headers HOIST out of the columns here, because a lane row must not repeat them — that is
 * the one structural difference between a laned board and a plain one, and it is why `ColumnHeader`
 * and `CellList` were extracted rather than inlined. Everything below the chrome is identical: the
 * same cells, the same drop targets, the same `layout` the keyboard model walks. *The un-laned board
 * IS the one-lane board*, so `keyboard.ts` needed no lane branch at all.
 *
 * `data-kanban-column` lives ONLY on the header strip's boxes here. The column-drag hit-test reads
 * that attribute for its rects, and a lane cell carrying it too would hand the same column N rects.
 */
function LanedBoard<Item, Col extends string, Lane extends string>({
  board,
  cardSurface,
  columnDraft,
  columnHandlersFor,
  draft,
  dragHandlers,
  geometry,
  handle,
  hintId,
  loading,
  onMoveColumn,
  rootMargin,
  scope,
  surface,
  tabStopId,
}: LanedBoardProps<Item, Col, Lane>) {
  /* The same inverse the cards use, on the column axis — see `CellList`'s `indicatorAt`. */
  const rawColumnIndex =
    columnDraft === null || columnDraft.index === null ? null : columnDraft.index >= columnDraft.fromIndex ? columnDraft.index + 1 : columnDraft.index;

  return (
    <div className={cn("flex min-w-max flex-col", geometry.strip)}>
      <div className={cn("flex items-stretch", geometry.strip)}>
        {/* A spacer, not a gutter: it holds the header strip in line with the lanes below without
            painting an edge of its own. */}
        <div aria-hidden="true" className={cn("shrink-0", geometry.gutter)} />
        {board.columns.map((column, columnIndex) => {
          const isCollapsed = board.collapsedColumns.has(column.id);
          return (
            <React.Fragment key={column.id}>
              {rawColumnIndex === columnIndex ? <div aria-hidden="true" className={COLUMN_INDICATOR} /> : null}
              <div
                className={cn(
                  COLUMN_BASE,
                  /* A collapsed column is a rail, and a rail keeps its well under either member. */
                  isCollapsed ? COLUMN_SURFACE.outlined : COLUMN_SURFACE[surface],
                  isCollapsed ? geometry.rail : geometry.column,
                  column.disabled === true && COLUMN_DISABLED,
                  columnDraft?.id === column.id && COLUMN_PLACEHOLDER,
                  column.className
                )}
                data-kanban-column={column.id}
                data-kanban-column-dragging={columnDraft?.id === column.id ? "" : undefined}
              >
                {isCollapsed ? (
                  <div className={cn(RAIL_BASE, "flex-none")}>
                    <button
                      aria-expanded={false}
                      className="flex shrink-0 cursor-pointer rounded-md p-1 text-fg-quaternary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2"
                      onClick={() => board.toggleColumn(column.id)}
                      type="button"
                    >
                      <ChevronsRightIcon aria-hidden="true" className="size-4" />
                      <span className="sr-only">Expand column</span>
                    </button>
                    <h3 className={RAIL_TITLE} id={`${scope}-${column.id}`}>
                      {column.title}
                    </h3>
                  </div>
                ) : (
                  <ColumnHeader
                    board={board}
                    column={column}
                    columnHandlers={board.reorderColumns ? columnHandlersFor(column.id) : null}
                    columnId={column.id}
                    geometry={geometry}
                    handle={handle}
                    headerId={`${scope}-${column.id}`}
                    onMoveColumn={onMoveColumn}
                  />
                )}
              </div>
              {/* Tail only — see `CellList`'s trailing indicator. */}
              {rawColumnIndex === columnIndex + 1 && columnIndex === board.columns.length - 1 ? <div aria-hidden="true" className={COLUMN_INDICATOR} /> : null}
            </React.Fragment>
          );
        })}
      </div>

      {board.layout.map((laneView) => {
        const lane = laneView.lane;
        if (lane === null) return null;
        const laneId = `${scope}-lane-${lane.id}`;
        const laneCollapsed = board.collapsedLanes.has(lane.id);
        const laneCollapsible = lane.collapsible === true;
        return (
          <section key={lane.id} aria-labelledby={laneId} className={cn(LANE_ROW, geometry.strip)} data-kanban-lane-row={lane.id}>
            <div className={cn(LANE_GUTTER, geometry.gutter)}>
              {/* The whole header is the disclosure — chevron AND name — which is why the heading
                  WRAPS the button rather than sitting beside it (the `<h3><button>` pattern), and why
                  the name lives in a `<span>` that carries `laneId`: the section is named by that
                  span alone, so the button's own control text can never leak into the lane's name. */}
              {laneCollapsible ? (
                <h3 className={cn("min-w-0 text-primary", geometry.title)}>
                  <button
                    aria-expanded={!laneCollapsed}
                    className={cn(LANE_TOGGLE, laneCollapsed && "text-secondary")}
                    onClick={() => board.toggleLane(lane.id)}
                    type="button"
                  >
                    {laneCollapsed ? (
                      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                    ) : (
                      <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                    )}
                    {lane.leading == null ? null : <Slot className="text-fg-quaternary [&>svg]:size-4">{lane.leading}</Slot>}
                    <span className="min-w-0 flex-1 truncate" id={laneId}>
                      {lane.title}
                    </span>
                  </button>
                </h3>
              ) : (
                /* `px-1` mirrors LANE_TOGGLE's, so a non-collapsible lane's title starts on the same
                   x as a collapsible one's chevron rather than 4px to its left. */
                <div className="flex items-center gap-1.5 px-1">
                  {lane.leading == null ? null : <Slot className="text-fg-quaternary [&>svg]:size-4">{lane.leading}</Slot>}
                  <h3 className={cn("min-w-0 flex-1 truncate text-primary", geometry.title)} id={laneId}>
                    {lane.title}
                  </h3>
                </div>
              )}
            </div>

            {laneView.cells.map((cell) => {
              const column = board.columns.find((c) => c.id === cell.column);
              if (column === undefined) return null;
              const isCollapsed = board.collapsedColumns.has(cell.column);
              return (
                <div
                  key={cell.column}
                  className={cn(
                    COLUMN_BASE,
                    /* The cells UNDER a collapsed column's rail follow the rail, so the folded column
                       reads as one continuous strip rather than a boxed head over naked stubs. */
                    isCollapsed ? COLUMN_SURFACE.outlined : COLUMN_SURFACE[surface],
                    isCollapsed ? geometry.rail : geometry.column,
                    laneCollapsed ? LANE_CELL_COLLAPSED : LANE_CELL_MIN,
                    column.disabled === true && COLUMN_DISABLED,
                    columnDraft?.id === cell.column && COLUMN_PLACEHOLDER
                  )}
                >
                  {laneCollapsed || isCollapsed ? (
                    /* Cards leave the DOM entirely — a hidden tab stop is worse than a missing one.
                       The box stays a drop target: with no cards inside, `insertionIndex` resolves
                       it to 0, which is what "dropped onto a collapsed lane" means. */
                    <div
                      className={cn("flex flex-1 items-center justify-center px-2 text-sm text-tertiary", laneCollapsed ? "py-1" : "py-3")}
                      data-kanban-cell={cell.column}
                      data-kanban-lane={cell.lane ?? ""}
                    >
                      {isCollapsed ? null : board.count({ column: cell.column, lane: cell.lane })}
                    </div>
                  ) : (
                    <CellList
                      board={board}
                      cardSurface={cardSurface}
                      cell={cell}
                      column={column}
                      draft={draft}
                      dragHandlers={dragHandlers}
                      geometry={geometry}
                      handle={handle}
                      hintId={hintId}
                      loading={loading}
                      rootMargin={rootMargin}
                      tabStopId={tabStopId}
                    />
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

/* ── the header, shared by the plain board and the swimlane strip ─────────── */

interface ColumnHeaderProps<Item, Col extends string, Lane extends string> {
  board: UseKanbanResult<Item, Col, Lane>;
  column: KanbanColumn<Col>;
  columnHandlers: DragHandlers | null;
  columnId: Col;
  geometry: (typeof KANBAN_GEOMETRY)[KanbanSize];
  /** ONE prop governs BOTH drag axes — see {@link KanbanBoardProps.handle}. */
  handle: KanbanHandle;
  headerId: string;
  onMoveColumn: (id: Col, delta: -1 | 1) => void;
}

/**
 * One column header. Lives outside `BoardColumn` because a SWIMLANE board hoists the whole strip of
 * them above the lanes — the same header, in a different place, never a second implementation.
 */
function ColumnHeader<Item, Col extends string, Lane extends string>({
  board,
  column,
  columnHandlers,
  columnId,
  geometry,
  handle,
  headerId,
  onMoveColumn,
}: ColumnHeaderProps<Item, Col, Lane>) {
  const collapsible = column.collapsible === true;
  /* The column axis follows the card axis, because `handle` is a statement about the BOARD's gesture
     model and a board that drags its cards from a grip but its columns from anywhere would answer the
     same press two ways. The keyboard axis is untouched here too: the header keeps its tab stop and
     its `Alt`＋arrow move under both members. */
  const grip = handle === "grip" && columnHandlers !== null;
  return (
    <header
      aria-roledescription={columnHandlers === null ? undefined : "draggable column"}
      className={cn(HEADER_BASE, geometry.header, columnHandlers !== null && (grip ? HEADER_GRIPPED : HEADER_DRAGGABLE))}
      onKeyDown={
        columnHandlers === null
          ? undefined
          : (event) => {
              /* `Alt`, not `Ctrl`: `Ctrl`＋`←`/`→` is Mission Control on macOS, hijacked at OS
                   level. Alt-ALONE is checked, so `Alt+⌘+←` cannot fall through to anything. */
              const intent = keyIntent(event, COLUMN_KEY_STATE);
              if (intent?.type !== "moveColumn") return;
              event.preventDefault();
              onMoveColumn(columnId, intent.delta);
            }
      }
      onMouseDown={grip ? undefined : columnHandlers?.onMouseDown}
      onTouchStart={grip ? undefined : columnHandlers?.onTouchStart}
      // A drag handle that no keyboard can reach is not a control. It takes a tab stop ONLY when
      // the axis is actually on.
      tabIndex={columnHandlers === null ? undefined : 0}
    >
      {/* FIRST in the header, mirroring the card's rail — one board, one place a drag begins. It is
          `aria-hidden` and not a `<button>` for the card grip's reason: the header already IS the
          keyboard control, and a nested button would be a second tab stop inside it. */}
      {grip ? (
        <span
          aria-hidden="true"
          className={CARD_GRIP}
          data-kanban-grip=""
          onMouseDown={columnHandlers?.onMouseDown}
          onTouchStart={columnHandlers?.onTouchStart}
        >
          <GripVerticalIcon />
        </span>
      ) : null}

      {/* Collapse is opt-in: without `collapsible: true` there is no control at all — a declaration
          state cannot override. */}
      {collapsible ? (
        <button
          aria-expanded
          className="flex shrink-0 cursor-pointer rounded-md p-0.5 text-fg-quaternary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2"
          onClick={() => board.toggleColumn(columnId)}
          type="button"
        >
          <ChevronsLeftIcon aria-hidden="true" className="size-4" />
          <span className="sr-only">Collapse column</span>
        </button>
      ) : null}

      {/* The caller's glyph — through `<Slot>`, and NEVER inside an `aria-hidden` wrapper. The
            header's own chrome below (the `⋯`, the `+`) is component-authored and keeps its own
            `aria-hidden` / label where it is rendered. */}
      {column.leading == null ? null : <Slot className="text-fg-quaternary [&>svg]:size-4">{column.leading}</Slot>}

      <h3 className={cn(HEADER_TITLE, geometry.title)} id={headerId}>
        {column.title}
      </h3>

      {/* The header's whole right side, in ONE caller slot — a count chip, a capacity readout, a
            help circle, an avatar stack, nothing. It used to be a built-in `<Badge>` fed by
            `board.count()` plus a `wipLimit` that rewrote it as `2/3` in amber; both are gone,
            because the board was choosing what a header SAYS while claiming (columns.ts) that the
            caller owns exactly that. `HEADER_TITLE` carries the `flex-1`, so this lands hard right,
            before the `⋯`/`+` the component does still own. */}
      {column.trailing == null ? null : <Slot className={HEADER_TRAILING}>{column.trailing}</Slot>}

      {column.actions?.menu === undefined ? null : (
        <DropdownMenu items={column.actions.menu} trigger={<ButtonUtility icon={<EllipsisIcon />} size="xs" tooltip="Column actions" variant="tertiary" />} />
      )}

      {/* The `+` is always rightmost — that is why it is a named field on `actions` rather than an
            entry in a generic list a caller could order wrongly. */}
      {column.actions?.add === undefined ? null : (
        <ButtonUtility
          icon={column.actions.add.icon ?? <PlusIcon />}
          onClick={() => column.actions?.add?.onClick(columnId)}
          size="xs"
          tooltip={column.actions.add.label}
          variant="tertiary"
        />
      )}
    </header>
  );
}

/* ── the cell, shared by the plain board and every swimlane row ───────────── */

interface CellListProps<Item, Col extends string, Lane extends string> {
  board: UseKanbanResult<Item, Col, Lane>;
  cardSurface: KanbanCardSurface;
  cell: { column: Col; lane: Lane | null; items: readonly Item[] };
  column: KanbanColumn<Col>;
  draft: KanbanDraft<Col, Lane> | null;
  dragHandlers: DragHandlers;
  geometry: (typeof KANBAN_GEOMETRY)[KanbanSize];
  handle: KanbanHandle;
  hintId: string;
  loading: boolean;
  rootMargin: number;
  tabStopId: string | null;
}

/**
 * One addressable list of cards, with its drop indicator and its loader row.
 *
 * Extracted for the same reason as {@link ColumnHeader}: a swimlane board renders N of these per
 * column, one per lane, and they must be the SAME list — same drop target, same indicator arithmetic,
 * same loader — or the two layouts would drift.
 */
function CellList<Item, Col extends string, Lane extends string>({
  board,
  cardSurface,
  cell,
  column,
  draft,
  dragHandlers,
  geometry,
  handle,
  hintId,
  loading,
  rootMargin,
  tabStopId,
}: CellListProps<Item, Col, Lane>) {
  /* Where the indicator goes, in RENDERED positions rather than in the `arrayMove` convention.
   *
   * The source card stays on screen as a placeholder, so the DOM list still contains it — while
   * `draft.index` is already post-removal. Adding one back inside the source cell is the exact
   * inverse of `toMove`'s subtraction. The one ambiguous input (`index === from.index` in the source
   * cell, which could have come from either side of the card) is unreachable: that IS the no-op, and
   * the veto reports it as `index: null` long before it gets here. */
  const indicatorAt =
    draft === null || draft.index === null || draft.target === null || draft.target.column !== cell.column || draft.target.lane !== cell.lane
      ? null
      : draft.from.column === cell.column && draft.from.lane === cell.lane && draft.index >= draft.from.index
        ? draft.index + 1
        : draft.index;

  return (
    <ul
      className={cn(CELL_BASE, geometry.cellPad, geometry.cellPadTop, geometry.cardGap)}
      aria-busy={board.pending.has(board.cellKey({ column: cell.column, lane: cell.lane })) || undefined}
      data-kanban-cell={cell.column}
      data-kanban-lane={cell.lane ?? ""}
      role="list"
    >
      {loading ? (
        <LoadingCards cardSurface={cardSurface} geometry={geometry} />
      ) : cell.items.length === 0 ? (
        <>
          {/* Inside the `<ul>`, never replacing it: the list has to stay in the DOM at zero cards
                or an empty column stops being a drop target. */}
          {indicatorAt === 0 ? <li aria-hidden="true" className={cn(DROP_INDICATOR, geometry.cardIndicator)} /> : null}
          <li className={CELL_EMPTY}>{column.emptyMessage ?? "Nothing here yet"}</li>
        </>
      ) : (
        cell.items.map((item, index) => {
          const id = board.getItemId(item);
          return (
            <React.Fragment key={id}>
              {indicatorAt === index ? <li aria-hidden="true" className={cn(DROP_INDICATOR, geometry.cardIndicator)} /> : null}
              <BoardCard
                board={board}
                cardSurface={cardSurface}
                disabled={column.disabled === true || board.isDisabled(item)}
                dragHandlers={dragHandlers}
                dragging={draft !== null && draft.kind === "pointer" && draft.id === id}
                geometry={geometry}
                handle={handle}
                hintId={hintId}
                id={id}
                isTabStop={id === tabStopId}
                item={item}
                refused={draft !== null && draft.id === id && draft.index === null}
              />
              {/* ONLY after the last card. Every interior position is already drawn as the NEXT
                  card's leading line — an unguarded trailing render draws position `n` twice (once
                  after card n-1, once before card n), which reads as two lines with the card gap
                  between them, while the two ends drew a single one. */}
              {indicatorAt === index + 1 && index === cell.items.length - 1 ? (
                <li aria-hidden="true" className={cn(DROP_INDICATOR, geometry.cardIndicator)} />
              ) : null}
            </React.Fragment>
          );
        })
      )}

      {/* After the last card, never instead of it — a cell that is still loading is still a list. */}
      {!loading && board.paged && board.hasMore({ column: cell.column, lane: cell.lane }) ? (
        <CellLoader board={board} cell={{ column: cell.column, lane: cell.lane }} dragging={draft !== null} rootMargin={rootMargin} />
      ) : null}
    </ul>
  );
}

/* ── the drag item's shell ────────────────────────────────────────────────── */

interface BoardCardProps<Item, Col extends string, Lane extends string> {
  board: UseKanbanResult<Item, Col, Lane>;
  cardSurface: KanbanCardSurface;
  disabled: boolean;
  dragHandlers: DragHandlers;
  /** This card is the one the POINTER is carrying — it stays in place as a dashed well. */
  dragging: boolean;
  geometry: (typeof KANBAN_GEOMETRY)[KanbanSize];
  handle: KanbanHandle;
  hintId: string;
  id: string;
  isTabStop: boolean;
  item: Item;
  /** The position currently under the pointer is refused. A wall: no indicator, no drop cursor. */
  refused: boolean;
}

function BoardCard<Item, Col extends string, Lane extends string>({
  board,
  cardSurface,
  disabled,
  dragHandlers,
  dragging,
  geometry,
  handle,
  hintId,
  id,
  isTabStop,
  item,
  refused,
}: BoardCardProps<Item, Col, Lane>) {
  const grabbed = board.grabbed === id;
  /* A disabled card drags from nowhere, so under `grip` it draws no grip either — the mark is the
     gesture, and one that answers nothing is the hover-revealed-signage mistake in another spelling. */
  const grip = handle === "grip" && !disabled;
  return (
    <li
      // NOT `role="button"`. The caller's node may hold buttons and links, and a nested interactive
      // inside a `role="button"` is invalid — the defect that makes a whole card unannounceable. A
      // plain `<li>` with a roving `tabIndex` gives the board one tab stop while the caller's own
      // controls stay independently tabbable, exactly as in a composite toolbar.
      aria-describedby={isTabStop && !disabled ? hintId : undefined}
      aria-roledescription="draggable card"
      className={cn(
        CARD_BASE,
        CARD_SURFACE[cardSurface],
        geometry.cardPad,
        // The gap is the grip's gutter and nothing else's — a `card`-mode shell must not add one
        // between a caller's own children, which is what a blanket `gap` on the flex box would do.
        handle === "grip" && cn(CARD_GRIP_ROW, geometry.cardGap),
        disabled && CARD_DISABLED,
        grabbed && CARD_GRABBED,
        dragging && CARD_PLACEHOLDER,
        refused && CARD_REFUSED
      )}
      data-kanban-card={id}
      data-kanban-dragging={dragging ? "" : undefined}
      data-kanban-grabbed={grabbed ? "" : undefined}
      // Under `grip` the gesture moves onto the glyph below, so the card arms nothing at all.
      onMouseDown={disabled || grip ? undefined : dragHandlers.onMouseDown}
      onTouchStart={disabled || grip ? undefined : dragHandlers.onTouchStart}
      tabIndex={isTabStop ? 0 : -1}
    >
      {/* A DISABLED card still draws it, greyed and inert (`CARD_DISABLED` dims every direct child,
          so the mark fades with the body). Hiding it would pull the title 24px left of every sibling
          in the column — the rail is a column, and a column that appears and disappears per card is
          a worse lie than a mark that says "not this one". */}
      {handle === "grip" ? (
        <span
          aria-hidden="true"
          className={cn(CARD_GRIP, disabled && "cursor-default active:cursor-default")}
          data-kanban-grip=""
          onMouseDown={grip ? dragHandlers.onMouseDown : undefined}
          onTouchStart={grip ? dragHandlers.onTouchStart : undefined}
        >
          <GripVerticalIcon />
        </span>
      ) : null}
      {/* The caller's node takes the second column and OWNS its own overflow — `min-w-0` is what lets
          a long title truncate rather than push the card wider than its own column. Only under `grip`:
          in `card` mode the node is the card's sole child and a wrapper would be a box for nothing.

          `flex flex-col` and no gap, because that is EXACTLY the context {@link CARD_BASE} gives the
          node under `card` — a plain block wrapper would silently restyle the caller's own children
          (measured: a full-width `<Button>` in a card shrank to its label the moment the member
          changed). One `card()` must render the same card under both. */}
      {handle === "grip" ? <div className="flex min-w-0 flex-1 flex-col">{board.card(item)}</div> : board.card(item)}
    </li>
  );
}

/* ── the paging loader ────────────────────────────────────────────────────── */

interface CellLoaderProps<Item, Col extends string, Lane extends string> {
  board: UseKanbanResult<Item, Col, Lane>;
  cell: KanbanCell<Col, Lane>;
  /** A live drag SUSPENDS the observer entirely — see the note on the effect below. */
  dragging: boolean;
  rootMargin: number;
}

function CellLoader<Item, Col extends string, Lane extends string>({ board, cell, dragging, rootMargin }: CellLoaderProps<Item, Col, Lane>) {
  const key = board.cellKey(cell);
  const isPending = board.pending.has(key);
  const isFailed = board.failed.has(key);
  const ref = React.useRef<HTMLButtonElement>(null);

  /* Read through refs so the observer below can be installed ONCE per cell rather than re-created on
   * every render — a caller's `hasMore`/`loadMore` are inline closures with a new identity each time. */
  const boardRef = React.useRef(board);
  boardRef.current = board;
  const cellRef = React.useRef(cell);
  cellRef.current = cell;

  React.useEffect(() => {
    const el = ref.current;
    /* Two reasons to install nothing, and the FIRST is the one this phase exists for.
     *
     * Autoscrolling to a column's bottom scrolls the loader into view, which would append a page
     * BENEATH the cursor — so the drop index the reader is aiming at shifts mid-gesture. The
     * observer is therefore detached for the whole life of a drag draft and re-armed when the draft
     * clears, which happens on both `onEnd` and `onCancel` because both set it to `null`.
     *
     * The second is jsdom, which has no `IntersectionObserver` at all. Degrading to the plain button
     * is not a fallback nobody uses — it is what makes this behaviour testable without a stub, and a
     * keyboard reader gets the identical affordance either way. */
    if (el === null || dragging) return;
    if (typeof globalThis.IntersectionObserver !== "function") return;

    const observer = new globalThis.IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) boardRef.current.loadMore(cellRef.current);
      },
      { rootMargin: `${rootMargin}px` }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [dragging, rootMargin]);

  return (
    <li className="shrink-0">
      <button
        ref={ref}
        className={cn(LOADER_ROW, isFailed && LOADER_FAILED)}
        disabled={isPending}
        onClick={() => (isFailed ? board.retryLoad(cell) : board.loadMore(cell))}
        type="button"
      >
        {isPending ? (
          <>
            <LoaderCircleIcon aria-hidden="true" className="size-4 animate-spin" />
            Loading…
          </>
        ) : isFailed ? (
          <>
            <RotateCwIcon aria-hidden="true" className="size-4" />
            Couldn&apos;t load — retry
          </>
        ) : (
          "Load more"
        )}
      </button>
    </li>
  );
}

/** The skeletons take the SAME surface as the real cards — a loading board must not change shape when it fills. */
function LoadingCards({ cardSurface, geometry }: { cardSurface: KanbanCardSurface; geometry: (typeof KANBAN_GEOMETRY)[KanbanSize] }) {
  return (
    <>
      {Array.from({ length: LOADING_CARDS }, (_, i) => (
        <li key={i} aria-hidden="true" className={cn(CARD_BASE, CARD_SURFACE[cardSurface], geometry.cardPad, "cursor-default gap-2")}>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </li>
      ))}
    </>
  );
}
