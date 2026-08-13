import { DRAG_GHOST, DROP_LINE, DROP_LINE_Y, DROP_LINE_X, dragGhostProps, ghostPosition } from './chunk-5ZPUAGOP.js';
import { useAutoScroll, useDrag } from './chunk-P6CON2R2.js';
import { DropdownMenu } from './chunk-ZD3MOLIB.js';
import { Skeleton } from './chunk-LLPWQDF7.js';
import { surfaceBox } from './chunk-45Y2ZGNK.js';
import { ButtonUtility } from './chunk-AZ7DKRBY.js';
import { Slot } from './chunk-52IFGFTL.js';
import { ChevronsRightIcon, ChevronRightIcon, ChevronDownIcon, GripVerticalIcon, ChevronsLeftIcon, EllipsisIcon, PlusIcon, LoaderCircleIcon, RotateCwIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels, usePublishedLabels, LabelsContext } from './chunk-RJTVCA62.js';
import { warnNeedsName, devWarn } from './chunk-QDYE5LVT.js';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

// src/components/kanban-board/dnd.ts
function insertionIndex(y, rects) {
  for (const [index, rect] of rects.entries()) {
    if (y < (rect.top + rect.bottom) / 2) return index;
  }
  return rects.length;
}
function toMove(id, from, toCell, rawIndex) {
  const sameCell = from.column === toCell.column && from.lane === toCell.lane;
  const index = sameCell && rawIndex > from.index ? rawIndex - 1 : rawIndex;
  return { id, from, to: { ...toCell, index } };
}
function structurallyAllowed(move, ctx) {
  if (move.from.column === move.to.column && move.from.lane === move.to.lane && move.from.index === move.to.index) return false;
  if (ctx.isColumnDisabled(move.from.column) || ctx.isColumnDisabled(move.to.column)) return false;
  return !ctx.isItemDisabled(move.id);
}
function columnInsertionIndex(x, rects) {
  for (const [index, rect] of rects.entries()) {
    if (x < (rect.left + rect.right) / 2) return index;
  }
  return rects.length;
}
function toColumnMove(id, fromIndex, rawIndex) {
  return { id, index: rawIndex > fromIndex ? rawIndex - 1 : rawIndex };
}

// src/components/kanban-board/keyboard.ts
var countAt = (state, lane, column) => state.counts[lane]?.[column] ?? 0;
function landings(state, lane, column) {
  if (state.collapsed[column] === true) return 1;
  return countAt(state, lane, column);
}
function slots(state, lane, column) {
  if (state.collapsed[column] === true) return 1;
  const len = countAt(state, lane, column);
  const origin = state.origin;
  const sameCell = origin !== null && origin.lane === lane && origin.column === column;
  return sameCell ? Math.max(1, len) : len + 1;
}
var clamp = (value, max) => Math.max(0, Math.min(value, max));
function nextLanding(state, lane, from, step) {
  const width = state.collapsed.length;
  for (let column = from; column >= 0 && column < width; column += step) {
    if (landings(state, lane, column) > 0) return column;
  }
  return null;
}
function navigateVertical(state, step) {
  const { lane, column, index } = state.cursor;
  const here = landings(state, lane, column);
  const next = index + step;
  if (next >= 0 && next < here) return { type: "focus", cursor: { lane, column, index: next } };
  for (let candidate = lane + step; candidate >= 0 && candidate < state.counts.length; candidate += step) {
    const size = landings(state, candidate, column);
    if (size > 0) return { type: "focus", cursor: { lane: candidate, column, index: step === 1 ? 0 : size - 1 } };
  }
  return null;
}
function navigateAcross(state, step) {
  const { lane, column, index } = state.cursor;
  const target = nextLanding(state, lane, column + step, step);
  if (target === null) return null;
  return { type: "focus", cursor: { lane, column: target, index: clamp(index, landings(state, lane, target) - 1) } };
}
function grabVertical(state, step) {
  const { lane, column, index } = state.cursor;
  const next = index + step;
  if (next >= 0 && next < slots(state, lane, column)) return { type: "draft", cursor: { lane, column, index: next } };
  for (let candidate = lane + step; candidate >= 0 && candidate < state.counts.length; candidate += step) {
    const size = slots(state, candidate, column);
    if (size > 0) return { type: "draft", cursor: { lane: candidate, column, index: step === 1 ? 0 : size - 1 } };
  }
  return null;
}
function grabAcross(state, step) {
  const { lane, column, index } = state.cursor;
  const target = column + step;
  if (target < 0 || target >= state.collapsed.length) return null;
  return { type: "draft", cursor: { lane, column: target, index: clamp(index, slots(state, lane, target) - 1) } };
}
function keyIntent(event, state) {
  const grabbing = state.mode === "grab";
  if (event.altKey === true && !grabbing) {
    if (event.ctrlKey === true || event.metaKey === true || event.shiftKey === true) return null;
    if (event.key === "ArrowLeft") return { type: "moveColumn", delta: -1 };
    if (event.key === "ArrowRight") return { type: "moveColumn", delta: 1 };
    return null;
  }
  if (event.altKey === true || event.ctrlKey === true || event.metaKey === true || event.shiftKey === true) return null;
  switch (event.key) {
    case "ArrowUp": {
      return grabbing ? grabVertical(state, -1) : navigateVertical(state, -1);
    }
    case "ArrowDown": {
      return grabbing ? grabVertical(state, 1) : navigateVertical(state, 1);
    }
    case "ArrowLeft": {
      return grabbing ? grabAcross(state, -1) : navigateAcross(state, -1);
    }
    case "ArrowRight": {
      return grabbing ? grabAcross(state, 1) : navigateAcross(state, 1);
    }
    case "Home": {
      const { lane, column } = state.cursor;
      const size = grabbing ? slots(state, lane, column) : landings(state, lane, column);
      if (size === 0 || state.cursor.index === 0) return null;
      return { type: grabbing ? "draft" : "focus", cursor: { lane, column, index: 0 } };
    }
    case "End": {
      const { lane, column } = state.cursor;
      const size = grabbing ? slots(state, lane, column) : landings(state, lane, column);
      if (size === 0 || state.cursor.index === size - 1) return null;
      return { type: grabbing ? "draft" : "focus", cursor: { lane, column, index: size - 1 } };
    }
    case " ":
    case "Enter": {
      if (grabbing) return { type: "drop" };
      return state.grabbable ? { type: "grab" } : null;
    }
    case "Escape": {
      return grabbing ? { type: "cancel" } : null;
    }
    default: {
      return null;
    }
  }
}

// src/components/kanban-board/labels.ts
var KANBAN_BOARD_LABELS = {
  expandColumn: "Expand column",
  collapseColumn: "Collapse column",
  /** The per-column overflow menu's trigger tooltip. */
  columnActions: "Column actions",
  /** The fallback behind a column's own `emptyMessage`. */
  emptyColumn: "Nothing here yet",
  loadMore: "Load more",
  loading: "Loading\u2026",
  loadFailed: "Couldn't load \u2014 retry",
  /* ── the keyboard drag's live region ───────────────────────────────── */
  grabbed: (ctx) => `${ctx.label} grabbed. Use arrow keys to move, space to drop, escape to cancel.`,
  /**
   * The cursor's position, as a FRAGMENT composed into three other messages.
   *
   * It stays a separate key precisely because it is a fragment: a translation that reorders
   * "lane, column, position N of M" cannot do so if the phrase is baked into its three callers.
   * The ctx carries already-resolved display titles, never board internals.
   */
  positionText: (ctx) => `${ctx.lane == null ? "" : `${ctx.lane}, `}${ctx.column}, position ${ctx.index} of ${ctx.total}`,
  position: (ctx) => `${ctx.label}, ${ctx.position}.`,
  dropped: (ctx) => `${ctx.label} dropped in ${ctx.position}.`,
  cancelled: (ctx) => `Move cancelled. ${ctx.label} returned to ${ctx.column}.`,
  /** The COLUMN reorder (Alt+←/→ on a header), announced through the same one status region. */
  columnMoved: (ctx) => `${ctx.column} moved to position ${ctx.index} of ${ctx.total}.`,
  /**
   * Every card's `aria-describedby` — the longest single sentence the board speaks, and the last one
   * still hard-coded. It hid in a module `const`, which is a shape no gate rule matches, behind a
   * `sr-only` the line-scoped `sr-only` rule could not see across.
   */
  grabHint: "Press space or enter to pick this card up, then use the arrow keys to move it.",
  /**
   * `aria-roledescription` — spoken IN PLACE OF the role, so an untranslated value leaves a screen
   * reader with no fallback at all. Three of them, and the gate had no rule for the attribute.
   */
  roleBoard: "board",
  roleColumn: "draggable column",
  roleCard: "draggable card"
};

// src/components/kanban-board/shared.ts
var COLUMN_WELL = surfaceBox("outlined", "none");
var CARD_WELL = surfaceBox("outlined", "sm");
var KANBAN_GEOMETRY = {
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
    gutter: "w-36"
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
    gutter: "w-40"
  }
};
var COLUMN_BASE = "flex shrink-0 flex-col overflow-hidden rounded-xl";
var COLUMN_DISABLED = "opacity-60";
var HEADER_BASE = "flex shrink-0 items-center gap-2";
var HEADER_TITLE = "min-w-0 flex-1 truncate text-primary";
var CELL_BASE = "flex min-h-0 flex-1 flex-col overflow-y-auto";
var CARD_BASE = cn(
  "relative flex cursor-grab flex-col rounded-lg",
  "outline-focus-ring",
  "focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing"
);
var CARD_GRIP_ROW = "flex-row items-start cursor-default active:cursor-default";
var CARD_GRIP = "-ml-0.5 shrink-0 cursor-grab text-fg-quaternary active:cursor-grabbing [&>svg]:size-4";
var CARD_DISABLED = "cursor-default active:cursor-default [&>*]:opacity-50";
var CARD_GRABBED = "outline-2 outline-offset-2 outline-brand shadow-lg";
var CARD_PLACEHOLDER = "border-2 border-secondary border-dashed bg-transparent shadow-none ring-0 [&>*]:opacity-40";
var CARD_GHOST = cn(DRAG_GHOST, "rotate-2");
var DROP_INDICATOR = cn(DROP_LINE, DROP_LINE_Y, "shrink-0 list-none");
var HEADER_DRAGGABLE = "cursor-grab outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2 active:cursor-grabbing";
var HEADER_GRIPPED = "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2";
var COLUMN_PLACEHOLDER = "border-2 border-secondary border-dashed bg-transparent ring-0 [&>*]:opacity-40";
var COLUMN_GHOST = cn(DRAG_GHOST, "flex rotate-1 items-center gap-2 rounded-xl", COLUMN_WELL);
var COLUMN_INDICATOR = cn(DROP_LINE, DROP_LINE_X, "-mx-px shrink-0 self-stretch");
var CARD_REFUSED = "cursor-not-allowed";
var CELL_EMPTY = "flex flex-1 items-center justify-center rounded-lg px-3 py-6 text-center text-sm text-tertiary";
var LOADER_ROW = "flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-brand-secondary outline-focus-ring transition-colors duration-100 ease-linear hover:bg-ghost-hover focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:text-tertiary";
var LOADER_FAILED = "text-error-primary hover:bg-error-primary";
var RAIL_BASE = "flex min-h-0 flex-1 cursor-pointer flex-col items-center gap-2 py-2";
var RAIL_TITLE = "min-h-0 flex-1 truncate text-sm font-semibold text-primary [writing-mode:vertical-rl] rotate-180";
var HEADER_TRAILING = "[&>svg]:size-4";
var LANE_GUTTER = "sticky left-0 z-2 flex shrink-0 flex-col gap-1 bg-primary py-2 pr-3 pl-1";
var LANE_ROW = "flex items-stretch";
var LANE_CELL_MIN = "min-h-24";
var LANE_CELL_COLLAPSED = "min-h-9";
var LANE_TOGGLE = "-my-1 flex w-full cursor-pointer items-center gap-1.5 rounded-md px-1 py-1 text-left outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2";
var LOADING_CARDS = 3;
var ANNOUNCE_MS = 300;
var OWNED_KEYS = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);
var DEFAULT_ROOT_MARGIN = 240;
var COLUMN_KEY_STATE = {
  counts: [],
  collapsed: [],
  cursor: { lane: 0, column: 0, index: 0 },
  mode: "navigate",
  origin: null,
  grabbable: false
};
function resolveRootMargin(value) {
  if (value === void 0) return DEFAULT_ROOT_MARGIN;
  if (Number.isFinite(value)) return value;
  devWarn(`<KanbanBoard> \`paging.rootMargin\` must be a finite number of pixels \u2014 got ${value}. Falling back to ${DEFAULT_ROOT_MARGIN}.`);
  return DEFAULT_ROOT_MARGIN;
}
var columnLabel = (column) => column === void 0 ? "" : typeof column.title === "string" ? column.title : column.id;
function KanbanBoard(props) {
  const { board, size = "md", height = "auto", handle = "card", bordered = true, loading = false, labels, className } = props;
  const t = useLabels("kanbanBoard", KANBAN_BOARD_LABELS, labels);
  const publishedLabels = usePublishedLabels("kanbanBoard", labels);
  const ariaLabel = props["aria-label"];
  const ariaLabelledBy = props["aria-labelledby"];
  const geometry = KANBAN_GEOMETRY[size];
  const rootMargin = resolveRootMargin(board.pagingRootMargin);
  const scope = React.useId();
  const rootRef = React.useRef(null);
  warnNeedsName("KanbanBoard", ariaLabel != null || ariaLabelledBy != null, "`aria-label` or `aria-labelledby`");
  const addresses = React.useMemo(() => {
    const byId = /* @__PURE__ */ new Map();
    let first = null;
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
  const collapsed = React.useMemo(() => board.columns.map((column) => board.collapsedColumns.has(column.id)), [board.collapsedColumns, board.columns]);
  const [focusedId, setFocusedId] = React.useState(null);
  const tabStopId = board.grabbed ?? (focusedId !== null && addresses.byId.has(focusedId) ? focusedId : addresses.first);
  const pendingFocus = React.useRef(null);
  React.useLayoutEffect(() => {
    const id = pendingFocus.current;
    if (id === null) return;
    pendingFocus.current = null;
    const card = cardElement(rootRef.current, id);
    card?.focus();
    card?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  const [status, setStatus] = React.useState("");
  const announceTimer = React.useRef(null);
  const announce = React.useCallback((message) => {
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
  const cellOf = React.useCallback(
    (cursor) => {
      const laneView = board.layout[cursor.lane];
      const cell = laneView?.cells[cursor.column];
      return cell === void 0 ? null : { column: cell.column, lane: cell.lane };
    },
    [board.layout]
  );
  const positionText = React.useCallback(
    (cursor) => {
      const cell = board.layout[cursor.lane]?.cells[cursor.column];
      const total = cell === void 0 ? 0 : cell.items.length;
      const laneTitle = board.layout[cursor.lane]?.lane;
      return t.positionText({
        lane: laneTitle == null ? void 0 : columnLabel({ id: laneTitle.id, title: laneTitle.title }),
        column: columnLabel(board.columns[cursor.column]),
        index: cursor.index + 1,
        total: Math.max(total, cursor.index + 1)
      });
    },
    [board.columns, board.layout, t]
  );
  const dragNodeRef = React.useRef(null);
  const autoScroll = useAutoScroll(dragNodeRef, {
    // A board's columns scroll vertically and its strip horizontally, and a drag toward the
    // bottom-right corner needs both at once — the reason `useAutoScroll` grew an axis at all.
    axis: "both"
  });
  const boardRef = React.useRef(board);
  boardRef.current = board;
  const resolveDrop = React.useCallback((point, from, id) => {
    if (typeof document.elementFromPoint !== "function") return { target: null, index: null };
    const under = document.elementFromPoint(point.x, point.y);
    const cellEl = under === null ? null : under.closest("[data-kanban-cell]");
    if (cellEl === null) return { target: null, index: null };
    const column = cellEl.dataset.kanbanCell;
    if (column === void 0) return { target: null, index: null };
    const laneAttr = cellEl.dataset.kanbanLane;
    const target = { column, lane: laneAttr === void 0 || laneAttr === "" ? null : laneAttr };
    const rects = [];
    for (const el of cellEl.querySelectorAll("[data-kanban-card]")) {
      const rect = el.getBoundingClientRect();
      rects.push({ id: el.dataset.kanbanCard ?? "", top: rect.top, bottom: rect.bottom });
    }
    const live = boardRef.current;
    const candidate = toMove(id, from, target, insertionIndex(point.y, rects));
    return { target, index: live.canMove(candidate) ? candidate.to.index : null };
  }, []);
  const pending = React.useRef(null);
  const armCard = React.useCallback((event) => {
    event.stopPropagation();
    const origin = event.target;
    const card = origin?.closest("[data-kanban-card]") ?? null;
    pending.current = card === null || origin === null ? null : { card, origin };
  }, []);
  const dragHandlers = React.useMemo(
    () => ({
      onMouseDown: (event) => {
        armCard(event);
        dragRef.current?.onMouseDown(event);
      },
      onTouchStart: (event) => {
        armCard(event);
        dragRef.current?.onTouchStart(event);
      }
    }),
    [armCard]
  );
  const drag = useDrag({
    onStart: (point) => {
      const armed = pending.current;
      pending.current = null;
      if (armed === null) return null;
      const { card, origin } = armed;
      if (origin.closest("button, a, input, select, textarea, [contenteditable], [data-kanban-nodrag]") !== null) return null;
      const id = card.dataset.kanbanCard;
      if (id === void 0) return null;
      const live = boardRef.current;
      const entry = addresses.byId.get(id);
      if (entry === void 0) return null;
      const laneView = live.layout[entry.cursor.lane];
      const cell = laneView?.cells[entry.cursor.column];
      if (cell === void 0) return null;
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
        kind: "pointer"
      };
    },
    onMove: (draft2, point) => {
      const resolved = resolveDrop(point, draft2.from, draft2.id);
      const next = { ...draft2, point, target: resolved.target ?? draft2.target, index: resolved.index };
      boardRef.current.setDraft(next);
      return next;
    },
    onEnd: (draft2) => {
      autoScroll.disarm();
      dragNodeRef.current = null;
      boardRef.current.setDraft(null);
      if (draft2.point === null) return;
      const resolved = resolveDrop(draft2.point, draft2.from, draft2.id);
      if (resolved.target === null || resolved.index === null) return;
      boardRef.current.move({ id: draft2.id, from: draft2.from, to: { ...resolved.target, index: resolved.index } });
    },
    onCancel: () => {
      autoScroll.disarm();
      dragNodeRef.current = null;
      boardRef.current.setDraft(null);
    }
  });
  const dragRef = React.useRef(null);
  dragRef.current = drag.handlers;
  const [columnDraft, setColumnDraft] = React.useState(null);
  const columnDraftRef = React.useRef(null);
  columnDraftRef.current = columnDraft;
  const pendingColumn = React.useRef(null);
  const resolveColumnDrop = React.useCallback((point, id, fromIndex) => {
    const root = rootRef.current;
    if (root === null) return null;
    const rects = [];
    for (const el of root.querySelectorAll("[data-kanban-column]")) {
      const rect = el.getBoundingClientRect();
      rects.push({ id: el.dataset.kanbanColumn ?? "", left: rect.left, right: rect.right });
    }
    const candidate = toColumnMove(id, fromIndex, columnInsertionIndex(point.x, rects));
    return boardRef.current.canMoveColumn(candidate) ? candidate.index : null;
  }, []);
  const columnDrag = useDrag({
    onStart: (point) => {
      const armed = pendingColumn.current;
      pendingColumn.current = null;
      if (armed === null) return null;
      if (armed.origin.closest("button, a, [data-kanban-nodrag]") !== null) return null;
      const live = boardRef.current;
      const fromIndex = live.columns.findIndex((c) => c.id === armed.id);
      if (fromIndex === -1) return null;
      const next = { id: armed.id, fromIndex, index: null, point };
      setColumnDraft(next);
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
    }
  });
  const columnDragRef = React.useRef(null);
  columnDragRef.current = columnDrag.handlers;
  const columnHandlersFor = React.useCallback(
    (id) => ({
      onMouseDown: (event) => {
        event.stopPropagation();
        pendingColumn.current = { id, origin: event.target };
        columnDragRef.current?.onMouseDown(event);
      },
      onTouchStart: (event) => {
        event.stopPropagation();
        pendingColumn.current = { id, origin: event.target };
        columnDragRef.current?.onTouchStart(event);
      }
    }),
    []
  );
  const moveColumnBy = React.useCallback(
    (id, delta) => {
      const live = boardRef.current;
      const at = live.columns.findIndex((c) => c.id === id);
      if (at === -1) return;
      const candidate = { id, index: at + delta };
      if (!live.canMoveColumn(candidate)) return;
      live.moveColumn(candidate);
      announceRef.current(t.columnMoved({ column: columnLabel(live.columns[at]), index: candidate.index + 1, total: live.columns.length }));
    },
    [t]
  );
  const draft = board.draft;
  const onFocus = (event) => {
    const card = event.target.closest("[data-kanban-card]");
    const id = card?.dataset.kanbanCard;
    if (id !== void 0 && id !== focusedId) setFocusedId(id);
  };
  const onKeyDown = (event) => {
    const target = event.target;
    const card = target.closest("[data-kanban-card]");
    if (card === null || target !== card) return;
    const id = card.dataset.kanbanCard;
    if (id === void 0) return;
    const grabbing = board.grabbed !== null && draft !== null;
    const entry = addresses.byId.get(grabbing ? draft.id : id);
    if (entry === void 0) return;
    const origin = grabbing ? { lane: laneIndexOf(board, draft.from.lane), column: columnIndexOf(board, draft.from.column), index: draft.from.index } : null;
    const cursor = grabbing && draft.target !== null ? { lane: laneIndexOf(board, draft.target.lane), column: columnIndexOf(board, draft.target.column), index: draft.index ?? draft.from.index } : entry.cursor;
    const ownColumn = board.columns[entry.cursor.column];
    const state = {
      counts,
      collapsed,
      cursor,
      mode: grabbing ? "grab" : "navigate",
      origin,
      // A disabled card is a valid navigation LANDING but not a valid grab SOURCE, and so is a card
      // in a disabled column — both arrive at `keyboard.ts` as this one boolean.
      grabbable: !board.isDisabled(entry.item) && ownColumn !== void 0 && !board.isColumnDisabled(ownColumn.id)
    };
    const intent = keyIntent(event, state);
    if (intent === null) {
      if (OWNED_KEYS.has(event.key) && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) event.preventDefault();
      return;
    }
    switch (intent.type) {
      case "focus": {
        const cell = board.layout[intent.cursor.lane]?.cells[intent.cursor.column];
        const next = cell?.items[intent.cursor.index];
        if (next === void 0) return;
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
          kind: "keyboard"
        });
        announce(t.grabbed({ label }));
        return;
      }
      case "draft": {
        event.preventDefault();
        if (!grabbing) return;
        const cell = cellOf(intent.cursor);
        if (cell === null) return;
        const candidate = { id: draft.id, from: draft.from, to: { ...cell, index: intent.cursor.index } };
        const backHome = cell.column === draft.from.column && cell.lane === draft.from.lane && intent.cursor.index === draft.from.index;
        if (!backHome && !board.canMove(candidate)) return;
        board.setDraft({ ...draft, target: cell, index: intent.cursor.index });
        announce(t.position({ label: draft.label, position: positionText(intent.cursor) }));
        return;
      }
      case "drop": {
        event.preventDefault();
        if (!grabbing || draft.target === null || draft.index === null) return;
        const candidate = { id: draft.id, from: draft.from, to: { ...draft.target, index: draft.index } };
        const committed = board.canMove(candidate);
        if (committed) board.move(candidate);
        const landing = { lane: laneIndexOf(board, draft.target.lane), column: columnIndexOf(board, draft.target.column), index: draft.index };
        const origin2 = columnLabel(board.columns[columnIndexOf(board, draft.from.column)]);
        announce(committed ? t.dropped({ label: draft.label, position: positionText(landing) }) : t.cancelled({ label: draft.label, column: origin2 }));
        board.setGrabbed(null);
        board.setDraft(null);
        pendingFocus.current = draft.id;
        setFocusedId(draft.id);
        return;
      }
      case "cancel": {
        event.preventDefault();
        if (grabbing) {
          const origin2 = columnLabel(board.columns[columnIndexOf(board, draft.from.column)]);
          announce(t.cancelled({ label: draft.label, column: origin2 }));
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
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsxs(
    "section",
    {
      ref: rootRef,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-roledescription": t.roleBoard,
      className: cn(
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
      ),
      onFocus,
      onKeyDown,
      tabIndex: tabStopId === null ? 0 : void 0,
      children: [
        board.hasLanes ? /* @__PURE__ */ jsx(
          LanedBoard,
          {
            board,
            bordered,
            columnDraft,
            columnHandlersFor,
            draft,
            dragHandlers,
            geometry,
            handle,
            hintId: `${scope}-hint`,
            loading,
            onMoveColumn: moveColumnBy,
            rootMargin,
            scope,
            tabStopId
          }
        ) : board.layout.map(
          (laneView) => laneView.cells.map((cell, columnIndex) => {
            const column = board.columns.find((c) => c.id === cell.column);
            if (column === void 0) return null;
            const rawColumnIndex = columnDraft === null || columnDraft.index === null ? null : columnDraft.index >= columnDraft.fromIndex ? columnDraft.index + 1 : columnDraft.index;
            return /* @__PURE__ */ jsxs(React.Fragment, { children: [
              rawColumnIndex === columnIndex ? /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: COLUMN_INDICATOR }) : null,
              /* @__PURE__ */ jsx(
                BoardColumn,
                {
                  board,
                  bordered,
                  cell,
                  column,
                  columnDragging: columnDraft?.id === cell.column,
                  columnHandlers: board.reorderColumns ? columnHandlersFor(cell.column) : null,
                  draft,
                  dragHandlers,
                  geometry,
                  handle,
                  headerId: `${scope}-${cell.column}`,
                  height,
                  hintId: `${scope}-hint`,
                  loading,
                  onMoveColumn: moveColumnBy,
                  rootMargin,
                  tabStopId
                }
              ),
              rawColumnIndex === columnIndex + 1 && columnIndex === laneView.cells.length - 1 ? /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: COLUMN_INDICATOR }) : null
            ] }, `${laneView.lane === null ? "" : laneView.lane.id}-${cell.column}`);
          })
        ),
        draft !== null && draft.point !== null ? /* @__PURE__ */ jsx("div", { ...dragGhostProps, className: cn(CARD_GHOST, geometry.column, geometry.cardPad), style: ghostPosition(draft.point, geometry.columnPx), children: /* @__PURE__ */ jsx("p", { className: "truncate text-sm font-medium text-primary", children: draft.label }) }) : null,
        columnDraft === null ? null : /* @__PURE__ */ jsx("div", { ...dragGhostProps, className: cn(COLUMN_GHOST, geometry.column, geometry.header), style: ghostPosition(columnDraft.point, geometry.columnPx), children: /* @__PURE__ */ jsx("p", { className: cn(HEADER_TITLE, geometry.title), children: columnLabel(board.columns.find((c) => c.id === columnDraft.id)) }) }),
        /* @__PURE__ */ jsx("div", { className: "sr-only", id: `${scope}-hint`, children: t.grabHint }),
        /* @__PURE__ */ jsx("div", { "aria-live": "polite", className: "sr-only", role: "status", children: status })
      ]
    }
  ) });
}
var columnIndexOf = (board, column) => board.columns.findIndex((c) => c.id === column);
var laneIndexOf = (board, lane) => lane === null ? 0 : Math.max(
  0,
  board.layout.findIndex((l) => l.lane?.id === lane)
);
function cardElement(root, id) {
  if (root === null) return null;
  for (const el of root.querySelectorAll("[data-kanban-card]")) {
    if (el.dataset.kanbanCard === id) return el;
  }
  return null;
}
function BoardColumn({
  board,
  bordered,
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
  tabStopId
}) {
  const t = useLabels("kanbanBoard", KANBAN_BOARD_LABELS, void 0);
  const isCollapsed = board.collapsedColumns.has(cell.column);
  if (isCollapsed) {
    return /* @__PURE__ */ jsx(
      "section",
      {
        "aria-labelledby": headerId,
        className: cn(COLUMN_BASE, COLUMN_WELL, geometry.rail, column.disabled === true && COLUMN_DISABLED, height === "fill" && "h-full", column.className),
        "data-kanban-column": cell.column,
        children: /* @__PURE__ */ jsxs("div", { className: RAIL_BASE, "data-kanban-cell": cell.column, "data-kanban-lane": cell.lane ?? "", children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              "aria-expanded": false,
              className: "flex shrink-0 cursor-pointer rounded-md p-1 text-fg-quaternary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2",
              onClick: () => board.toggleColumn(cell.column),
              type: "button",
              children: [
                /* @__PURE__ */ jsx(ChevronsRightIcon, { "aria-hidden": "true", className: "size-4" }),
                /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.expandColumn })
              ]
            }
          ),
          /* @__PURE__ */ jsx("h3", { className: RAIL_TITLE, id: headerId, children: column.title }),
          column.trailing == null ? null : /* @__PURE__ */ jsx(Slot, { className: HEADER_TRAILING, children: column.trailing })
        ] })
      }
    );
  }
  return /* @__PURE__ */ jsxs(
    "section",
    {
      "aria-labelledby": headerId,
      className: cn(
        COLUMN_BASE,
        bordered && COLUMN_WELL,
        geometry.column,
        column.disabled === true && COLUMN_DISABLED,
        height === "fill" && "h-full",
        columnDragging && COLUMN_PLACEHOLDER,
        column.className
      ),
      "data-kanban-column": cell.column,
      "data-kanban-column-dragging": columnDragging ? "" : void 0,
      children: [
        /* @__PURE__ */ jsx(
          ColumnHeader,
          {
            board,
            column,
            columnHandlers,
            columnId: cell.column,
            geometry,
            handle,
            headerId,
            onMoveColumn
          }
        ),
        /* @__PURE__ */ jsx(
          CellList,
          {
            board,
            cell,
            column,
            draft,
            dragHandlers,
            geometry,
            handle,
            hintId,
            loading,
            rootMargin,
            tabStopId
          }
        )
      ]
    }
  );
}
function LanedBoard({
  board,
  bordered,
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
  tabStopId
}) {
  const t = useLabels("kanbanBoard", KANBAN_BOARD_LABELS, void 0);
  const rawColumnIndex = columnDraft === null || columnDraft.index === null ? null : columnDraft.index >= columnDraft.fromIndex ? columnDraft.index + 1 : columnDraft.index;
  return /* @__PURE__ */ jsxs("div", { className: cn("flex min-w-max flex-col", geometry.strip), children: [
    /* @__PURE__ */ jsxs("div", { className: cn("flex items-stretch", geometry.strip), children: [
      /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: cn("shrink-0", geometry.gutter) }),
      board.columns.map((column, columnIndex) => {
        const isCollapsed = board.collapsedColumns.has(column.id);
        return /* @__PURE__ */ jsxs(React.Fragment, { children: [
          rawColumnIndex === columnIndex ? /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: COLUMN_INDICATOR }) : null,
          /* @__PURE__ */ jsx(
            "div",
            {
              className: cn(
                COLUMN_BASE,
                /* A collapsed column is a rail, and a rail keeps its well under either member. */
                isCollapsed || bordered ? COLUMN_WELL : void 0,
                isCollapsed ? geometry.rail : geometry.column,
                column.disabled === true && COLUMN_DISABLED,
                columnDraft?.id === column.id && COLUMN_PLACEHOLDER,
                column.className
              ),
              "data-kanban-column": column.id,
              "data-kanban-column-dragging": columnDraft?.id === column.id ? "" : void 0,
              children: isCollapsed ? /* @__PURE__ */ jsxs("div", { className: cn(RAIL_BASE, "flex-none"), children: [
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    "aria-expanded": false,
                    className: "flex shrink-0 cursor-pointer rounded-md p-1 text-fg-quaternary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2",
                    onClick: () => board.toggleColumn(column.id),
                    type: "button",
                    children: [
                      /* @__PURE__ */ jsx(ChevronsRightIcon, { "aria-hidden": "true", className: "size-4" }),
                      /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.expandColumn })
                    ]
                  }
                ),
                /* @__PURE__ */ jsx("h3", { className: RAIL_TITLE, id: `${scope}-${column.id}`, children: column.title })
              ] }) : /* @__PURE__ */ jsx(
                ColumnHeader,
                {
                  board,
                  column,
                  columnHandlers: board.reorderColumns ? columnHandlersFor(column.id) : null,
                  columnId: column.id,
                  geometry,
                  handle,
                  headerId: `${scope}-${column.id}`,
                  onMoveColumn
                }
              )
            }
          ),
          rawColumnIndex === columnIndex + 1 && columnIndex === board.columns.length - 1 ? /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: COLUMN_INDICATOR }) : null
        ] }, column.id);
      })
    ] }),
    board.layout.map((laneView) => {
      const lane = laneView.lane;
      if (lane === null) return null;
      const laneId = `${scope}-lane-${lane.id}`;
      const laneCollapsed = board.collapsedLanes.has(lane.id);
      const laneCollapsible = lane.collapsible === true;
      return /* @__PURE__ */ jsxs("section", { "aria-labelledby": laneId, className: cn(LANE_ROW, geometry.strip), "data-kanban-lane-row": lane.id, children: [
        /* @__PURE__ */ jsx("div", { className: cn(LANE_GUTTER, geometry.gutter), children: laneCollapsible ? /* @__PURE__ */ jsx("h3", { className: cn("min-w-0 text-primary", geometry.title), children: /* @__PURE__ */ jsxs(
          "button",
          {
            "aria-expanded": !laneCollapsed,
            className: cn(LANE_TOGGLE, laneCollapsed && "text-secondary"),
            onClick: () => board.toggleLane(lane.id),
            type: "button",
            children: [
              laneCollapsed ? /* @__PURE__ */ jsx(ChevronRightIcon, { "aria-hidden": "true", className: "size-4 shrink-0 text-fg-quaternary" }) : /* @__PURE__ */ jsx(ChevronDownIcon, { "aria-hidden": "true", className: "size-4 shrink-0 text-fg-quaternary" }),
              lane.leading == null ? null : /* @__PURE__ */ jsx(Slot, { className: "text-fg-quaternary [&>svg]:size-4", children: lane.leading }),
              /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate", id: laneId, children: lane.title })
            ]
          }
        ) }) : (
          /* `px-1` mirrors LANE_TOGGLE's, so a non-collapsible lane's title starts on the same
             x as a collapsible one's chevron rather than 4px to its left. */
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 px-1", children: [
            lane.leading == null ? null : /* @__PURE__ */ jsx(Slot, { className: "text-fg-quaternary [&>svg]:size-4", children: lane.leading }),
            /* @__PURE__ */ jsx("h3", { className: cn("min-w-0 flex-1 truncate text-primary", geometry.title), id: laneId, children: lane.title })
          ] })
        ) }),
        laneView.cells.map((cell) => {
          const column = board.columns.find((c) => c.id === cell.column);
          if (column === void 0) return null;
          const isCollapsed = board.collapsedColumns.has(cell.column);
          return /* @__PURE__ */ jsx(
            "div",
            {
              className: cn(
                COLUMN_BASE,
                /* The cells UNDER a collapsed column's rail follow the rail, so the folded column
                   reads as one continuous strip rather than a boxed head over naked stubs. */
                isCollapsed || bordered ? COLUMN_WELL : void 0,
                isCollapsed ? geometry.rail : geometry.column,
                laneCollapsed ? LANE_CELL_COLLAPSED : LANE_CELL_MIN,
                column.disabled === true && COLUMN_DISABLED,
                columnDraft?.id === cell.column && COLUMN_PLACEHOLDER
              ),
              children: laneCollapsed || isCollapsed ? (
                /* Cards leave the DOM entirely — a hidden tab stop is worse than a missing one.
                   The box stays a drop target: with no cards inside, `insertionIndex` resolves
                   it to 0, which is what "dropped onto a collapsed lane" means. */
                /* @__PURE__ */ jsx(
                  "div",
                  {
                    className: cn("flex flex-1 items-center justify-center px-2 text-sm text-tertiary", laneCollapsed ? "py-1" : "py-3"),
                    "data-kanban-cell": cell.column,
                    "data-kanban-lane": cell.lane ?? "",
                    children: isCollapsed ? null : board.count({ column: cell.column, lane: cell.lane })
                  }
                )
              ) : /* @__PURE__ */ jsx(
                CellList,
                {
                  board,
                  cell,
                  column,
                  draft,
                  dragHandlers,
                  geometry,
                  handle,
                  hintId,
                  loading,
                  rootMargin,
                  tabStopId
                }
              )
            },
            cell.column
          );
        })
      ] }, lane.id);
    })
  ] });
}
function ColumnHeader({
  board,
  column,
  columnHandlers,
  columnId,
  geometry,
  handle,
  headerId,
  onMoveColumn
}) {
  const t = useLabels("kanbanBoard", KANBAN_BOARD_LABELS, void 0);
  const collapsible = column.collapsible === true;
  const grip = handle === "grip" && columnHandlers !== null;
  return /* @__PURE__ */ jsxs(
    "header",
    {
      "aria-roledescription": columnHandlers === null ? void 0 : t.roleColumn,
      className: cn(HEADER_BASE, geometry.header, columnHandlers !== null && (grip ? HEADER_GRIPPED : HEADER_DRAGGABLE)),
      onKeyDown: columnHandlers === null ? void 0 : (event) => {
        const intent = keyIntent(event, COLUMN_KEY_STATE);
        if (intent?.type !== "moveColumn") return;
        event.preventDefault();
        onMoveColumn(columnId, intent.delta);
      },
      onMouseDown: grip ? void 0 : columnHandlers?.onMouseDown,
      onTouchStart: grip ? void 0 : columnHandlers?.onTouchStart,
      tabIndex: columnHandlers === null ? void 0 : 0,
      children: [
        grip ? /* @__PURE__ */ jsx(
          "span",
          {
            "aria-hidden": "true",
            className: CARD_GRIP,
            "data-kanban-grip": "",
            onMouseDown: columnHandlers?.onMouseDown,
            onTouchStart: columnHandlers?.onTouchStart,
            children: /* @__PURE__ */ jsx(GripVerticalIcon, {})
          }
        ) : null,
        collapsible ? /* @__PURE__ */ jsxs(
          "button",
          {
            "aria-expanded": true,
            className: "flex shrink-0 cursor-pointer rounded-md p-0.5 text-fg-quaternary outline-focus-ring hover:bg-ghost-hover focus-visible:outline-2",
            onClick: () => board.toggleColumn(columnId),
            type: "button",
            children: [
              /* @__PURE__ */ jsx(ChevronsLeftIcon, { "aria-hidden": "true", className: "size-4" }),
              /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.collapseColumn })
            ]
          }
        ) : null,
        column.leading == null ? null : /* @__PURE__ */ jsx(Slot, { className: "text-fg-quaternary [&>svg]:size-4", children: column.leading }),
        /* @__PURE__ */ jsx("h3", { className: cn(HEADER_TITLE, geometry.title), id: headerId, children: column.title }),
        column.trailing == null ? null : /* @__PURE__ */ jsx(Slot, { className: HEADER_TRAILING, children: column.trailing }),
        column.actions?.menu === void 0 ? null : /* @__PURE__ */ jsx(DropdownMenu, { items: column.actions.menu, trigger: /* @__PURE__ */ jsx(ButtonUtility, { icon: /* @__PURE__ */ jsx(EllipsisIcon, {}), size: "xs", tooltip: t.columnActions, variant: "tertiary" }) }),
        column.actions?.add === void 0 ? null : /* @__PURE__ */ jsx(
          ButtonUtility,
          {
            icon: column.actions.add.icon ?? /* @__PURE__ */ jsx(PlusIcon, {}),
            onClick: () => column.actions?.add?.onClick(columnId),
            size: "xs",
            tooltip: column.actions.add.label,
            variant: "tertiary"
          }
        )
      ]
    }
  );
}
function CellList({
  board,
  cell,
  column,
  draft,
  dragHandlers,
  geometry,
  handle,
  hintId,
  loading,
  rootMargin,
  tabStopId
}) {
  const t = useLabels("kanbanBoard", KANBAN_BOARD_LABELS, void 0);
  const indicatorAt = draft === null || draft.index === null || draft.target === null || draft.target.column !== cell.column || draft.target.lane !== cell.lane ? null : draft.from.column === cell.column && draft.from.lane === cell.lane && draft.index >= draft.from.index ? draft.index + 1 : draft.index;
  return /* @__PURE__ */ jsxs(
    "ul",
    {
      className: cn(CELL_BASE, geometry.cellPad, geometry.cellPadTop, geometry.cardGap),
      "aria-busy": board.pending.has(board.cellKey({ column: cell.column, lane: cell.lane })) || void 0,
      "data-kanban-cell": cell.column,
      "data-kanban-lane": cell.lane ?? "",
      role: "list",
      children: [
        loading ? /* @__PURE__ */ jsx(LoadingCards, { geometry }) : cell.items.length === 0 ? /* @__PURE__ */ jsxs(Fragment, { children: [
          indicatorAt === 0 ? /* @__PURE__ */ jsx("li", { "aria-hidden": "true", className: cn(DROP_INDICATOR, geometry.cardIndicator) }) : null,
          /* @__PURE__ */ jsx("li", { className: CELL_EMPTY, children: column.emptyMessage ?? t.emptyColumn })
        ] }) : cell.items.map((item, index) => {
          const id = board.getItemId(item);
          return /* @__PURE__ */ jsxs(React.Fragment, { children: [
            indicatorAt === index ? /* @__PURE__ */ jsx("li", { "aria-hidden": "true", className: cn(DROP_INDICATOR, geometry.cardIndicator) }) : null,
            /* @__PURE__ */ jsx(
              BoardCard,
              {
                board,
                disabled: column.disabled === true || board.isDisabled(item),
                dragHandlers,
                dragging: draft !== null && draft.kind === "pointer" && draft.id === id,
                geometry,
                handle,
                hintId,
                id,
                isTabStop: id === tabStopId,
                item,
                refused: draft !== null && draft.id === id && draft.index === null
              }
            ),
            indicatorAt === index + 1 && index === cell.items.length - 1 ? /* @__PURE__ */ jsx("li", { "aria-hidden": "true", className: cn(DROP_INDICATOR, geometry.cardIndicator) }) : null
          ] }, id);
        }),
        !loading && board.paged && board.hasMore({ column: cell.column, lane: cell.lane }) ? /* @__PURE__ */ jsx(CellLoader, { board, cell: { column: cell.column, lane: cell.lane }, dragging: draft !== null, rootMargin }) : null
      ]
    }
  );
}
function BoardCard({
  board,
  disabled,
  dragHandlers,
  dragging,
  geometry,
  handle,
  hintId,
  id,
  isTabStop,
  item,
  refused
}) {
  const t = useLabels("kanbanBoard", KANBAN_BOARD_LABELS, void 0);
  const grabbed = board.grabbed === id;
  const grip = handle === "grip" && !disabled;
  return /* @__PURE__ */ jsxs(
    "li",
    {
      "aria-describedby": isTabStop && !disabled ? hintId : void 0,
      "aria-roledescription": t.roleCard,
      className: cn(
        CARD_BASE,
        CARD_WELL,
        geometry.cardPad,
        // The gap is the grip's gutter and nothing else's — a `card`-mode shell must not add one
        // between a caller's own children, which is what a blanket `gap` on the flex box would do.
        handle === "grip" && cn(CARD_GRIP_ROW, geometry.cardGap),
        disabled && CARD_DISABLED,
        grabbed && CARD_GRABBED,
        dragging && CARD_PLACEHOLDER,
        refused && CARD_REFUSED
      ),
      "data-kanban-card": id,
      "data-kanban-dragging": dragging ? "" : void 0,
      "data-kanban-grabbed": grabbed ? "" : void 0,
      onMouseDown: disabled || grip ? void 0 : dragHandlers.onMouseDown,
      onTouchStart: disabled || grip ? void 0 : dragHandlers.onTouchStart,
      tabIndex: isTabStop ? 0 : -1,
      children: [
        handle === "grip" ? /* @__PURE__ */ jsx(
          "span",
          {
            "aria-hidden": "true",
            className: cn(CARD_GRIP, disabled && "cursor-default active:cursor-default"),
            "data-kanban-grip": "",
            onMouseDown: grip ? dragHandlers.onMouseDown : void 0,
            onTouchStart: grip ? dragHandlers.onTouchStart : void 0,
            children: /* @__PURE__ */ jsx(GripVerticalIcon, {})
          }
        ) : null,
        handle === "grip" ? /* @__PURE__ */ jsx("div", { className: "flex min-w-0 flex-1 flex-col", children: board.card(item) }) : board.card(item)
      ]
    }
  );
}
function CellLoader({ board, cell, dragging, rootMargin }) {
  const t = useLabels("kanbanBoard", KANBAN_BOARD_LABELS, void 0);
  const key = board.cellKey(cell);
  const isPending = board.pending.has(key);
  const isFailed = board.failed.has(key);
  const ref = React.useRef(null);
  const boardRef = React.useRef(board);
  boardRef.current = board;
  const cellRef = React.useRef(cell);
  cellRef.current = cell;
  React.useEffect(() => {
    const el = ref.current;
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
  return /* @__PURE__ */ jsx("li", { className: "shrink-0", children: /* @__PURE__ */ jsx(
    "button",
    {
      ref,
      className: cn(LOADER_ROW, isFailed && LOADER_FAILED),
      disabled: isPending,
      onClick: () => isFailed ? board.retryLoad(cell) : board.loadMore(cell),
      type: "button",
      children: isPending ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(LoaderCircleIcon, { "aria-hidden": "true", className: "size-4 animate-spin" }),
        t.loading
      ] }) : isFailed ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(RotateCwIcon, { "aria-hidden": "true", className: "size-4" }),
        t.loadFailed
      ] }) : t.loadMore
    }
  ) });
}
function LoadingCards({ geometry }) {
  return /* @__PURE__ */ jsx(Fragment, { children: Array.from({ length: LOADING_CARDS }, (_, i) => /* @__PURE__ */ jsxs("li", { "aria-hidden": "true", className: cn(CARD_BASE, CARD_WELL, geometry.cardPad, "cursor-default gap-2"), children: [
    /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-3/4" }),
    /* @__PURE__ */ jsx(Skeleton, { className: "h-3 w-1/2" })
  ] }, i)) });
}
var EMPTY_SET = /* @__PURE__ */ new Set();
var emptySet = () => EMPTY_SET;
var EMPTY_ITEMS = [];
var toSet = (v) => v === void 0 ? void 0 : v instanceof Set ? v : new Set(v);
function cellKey(cell) {
  return `${cell.column.length}|${cell.column}${cell.lane === null ? "" : `|${cell.lane}`}`;
}
function record(into, value, itemId) {
  const seen = into.get(value);
  if (seen) seen.count += 1;
  else into.set(value, { count: 1, first: itemId });
}
function useKanban(options) {
  const { items, columns, getItemId, getColumnId, getItemLabel, card, disabledItems, onCollapsedColumnsChange, onCollapsedLanesChange } = options;
  const lanesOptions = options.lanes ?? null;
  const reorderOptions = options.columnReorder === false ? null : options.columnReorder ?? null;
  const pagingOptions = options.paging === false ? null : options.paging ?? null;
  const laneList = lanesOptions?.lanes ?? null;
  const getLaneId = lanesOptions?.getLaneId ?? null;
  const hasLanes = laneList !== null;
  const totalOf = pagingOptions?.total ?? null;
  const derived = React.useMemo(() => {
    const declaredColumns = new Set(columns.map((c) => c.id));
    const declaredLanes = laneList === null ? null : new Set(laneList.map((l) => l.id));
    const byCell2 = /* @__PURE__ */ new Map();
    const byId2 = /* @__PURE__ */ new Map();
    const unknownColumn = /* @__PURE__ */ new Map();
    const unknownLane = /* @__PURE__ */ new Map();
    for (const item of items) {
      const id = getItemId(item);
      byId2.set(id, item);
      const column = getColumnId(item);
      if (!declaredColumns.has(column)) {
        record(unknownColumn, column, id);
        continue;
      }
      let lane = null;
      if (getLaneId !== null && declaredLanes !== null) {
        const raw = getLaneId(item);
        if (!declaredLanes.has(raw)) {
          record(unknownLane, raw, id);
          continue;
        }
        lane = raw;
      }
      const key = cellKey({ column, lane });
      const bucket = byCell2.get(key);
      if (bucket) bucket.push(item);
      else byCell2.set(key, [item]);
    }
    for (const [value, seen] of unknownColumn) {
      devWarn(
        `useKanban: dropped ${seen.count} item(s) whose \`getColumnId\` returned "${value}", which is not a declared column (first: "${seen.first}"). Declare that column, or filter the item out of \`items\`.`
      );
    }
    for (const [value, seen] of unknownLane) {
      devWarn(
        `useKanban: dropped ${seen.count} item(s) whose \`getLaneId\` returned "${value}", which is not a declared lane (first: "${seen.first}"). Declare that lane, or filter the item out of \`items\`.`
      );
    }
    const lanesToRender = laneList ?? [null];
    const layout2 = lanesToRender.map((lane) => {
      const laneId = lane === null ? null : lane.id;
      return {
        lane,
        cells: columns.map((column) => ({
          column: column.id,
          lane: laneId,
          items: byCell2.get(cellKey({ column: column.id, lane: laneId })) ?? EMPTY_ITEMS
        }))
      };
    });
    return { layout: layout2, byCell: byCell2, byId: byId2 };
  }, [columns, getColumnId, getItemId, getLaneId, items, laneList]);
  const { layout, byCell, byId } = derived;
  const columnById = React.useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);
  const count = React.useCallback((cell) => totalOf?.(cell) ?? byCell.get(cellKey(cell))?.length ?? 0, [byCell, totalOf]);
  const columnCount = React.useCallback(
    (column) => {
      if (laneList === null) return count({ column, lane: null });
      let sum = 0;
      for (const lane of laneList) sum += count({ column, lane: lane.id });
      return sum;
    },
    [count, laneList]
  );
  const [collapsedColumnsState, setCollapsedColumnsState] = React.useState(() => toSet(options.defaultCollapsedColumns) ?? emptySet());
  const collapsedColumns = toSet(options.collapsedColumns) ?? collapsedColumnsState;
  const latestColumns = React.useRef(collapsedColumns);
  latestColumns.current = collapsedColumns;
  const [collapsedLanesState, setCollapsedLanesState] = React.useState(() => toSet(options.defaultCollapsedLanes) ?? emptySet());
  const collapsedLanes = toSet(options.collapsedLanes) ?? collapsedLanesState;
  const latestLanes = React.useRef(collapsedLanes);
  latestLanes.current = collapsedLanes;
  const controlledColumns = options.collapsedColumns !== void 0;
  const toggleColumn = React.useCallback(
    (id) => {
      if (columnById.get(id)?.collapsible !== true) return;
      const next = new Set(latestColumns.current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      latestColumns.current = next;
      if (!controlledColumns) setCollapsedColumnsState(next);
      onCollapsedColumnsChange?.(next);
    },
    [columnById, controlledColumns, onCollapsedColumnsChange]
  );
  const controlledLanes = options.collapsedLanes !== void 0;
  const laneById = React.useMemo(() => new Map((laneList ?? []).map((l) => [l.id, l])), [laneList]);
  const toggleLane = React.useCallback(
    (id) => {
      if (laneById.get(id)?.collapsible !== true) return;
      const next = new Set(latestLanes.current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      latestLanes.current = next;
      if (!controlledLanes) setCollapsedLanesState(next);
      onCollapsedLanesChange?.(next);
    },
    [controlledLanes, laneById, onCollapsedLanesChange]
  );
  const effectiveCollapsedColumns = React.useMemo(() => {
    let filtered = null;
    for (const id of collapsedColumns) {
      if (columnById.get(id)?.collapsible !== true) {
        filtered = new Set([...collapsedColumns].filter((c) => columnById.get(c)?.collapsible === true));
        break;
      }
    }
    return filtered ?? collapsedColumns;
  }, [collapsedColumns, columnById]);
  const effectiveCollapsedLanes = React.useMemo(() => {
    let filtered = null;
    for (const id of collapsedLanes) {
      if (laneById.get(id)?.collapsible !== true) {
        filtered = new Set([...collapsedLanes].filter((l) => laneById.get(l)?.collapsible === true));
        break;
      }
    }
    return filtered ?? collapsedLanes;
  }, [collapsedLanes, laneById]);
  const [pending, setPending] = React.useState(() => emptySet());
  const [failed, setFailed] = React.useState(() => emptySet());
  const attemptState = React.useRef(/* @__PURE__ */ new Map());
  const attempt = React.useRef(/* @__PURE__ */ new Map());
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const pagingRef = React.useRef(pagingOptions);
  pagingRef.current = pagingOptions;
  const fetchPage = React.useCallback((cell) => {
    const paging = pagingRef.current;
    if (paging === null) return;
    const key = cellKey(cell);
    attemptState.current.set(key, "flight");
    const mine = (attempt.current.get(key) ?? 0) + 1;
    attempt.current.set(key, mine);
    setPending((prev) => new Set(prev).add(key));
    setFailed((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    const settle = (fn) => {
      if (!mounted.current) return;
      if (attempt.current.get(key) !== mine) return;
      fn();
    };
    const release = (next) => {
      if (attempt.current.get(key) !== mine) return;
      if (next === null) attemptState.current.delete(key);
      else attemptState.current.set(key, next);
    };
    const clearPending = () => setPending((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    void paging.loadMore(cell).then(
      () => {
        release(null);
        settle(clearPending);
      },
      () => {
        release("failed");
        settle(() => {
          clearPending();
          setFailed((prev) => new Set(prev).add(key));
        });
      }
    );
  }, []);
  const hasMore = React.useCallback((cell) => pagingRef.current?.hasMore(cell) === true, []);
  const loadMore = React.useCallback(
    (cell) => {
      if (pagingRef.current === null) return;
      if (!hasMore(cell)) return;
      if (attemptState.current.has(cellKey(cell))) return;
      fetchPage(cell);
    },
    [fetchPage, hasMore]
  );
  const retryLoad = React.useCallback(
    (cell) => {
      if (pagingRef.current === null) return;
      attemptState.current.delete(cellKey(cell));
      fetchPage(cell);
    },
    [fetchPage]
  );
  const isDisabled = React.useCallback((item) => disabledItems?.(item) === true, [disabledItems]);
  const isColumnDisabled = React.useCallback((column) => columnById.get(column)?.disabled === true, [columnById]);
  const callerCanMove = options.canMove;
  const onMove = options.onMove;
  const moveContext = React.useMemo(
    () => ({
      isColumnDisabled,
      isItemDisabled: (id) => {
        const item = byId.get(id);
        return item !== void 0 && isDisabled(item);
      }
    }),
    [byId, isColumnDisabled, isDisabled]
  );
  const canMove = React.useCallback(
    (move2) => {
      if (!structurallyAllowed(move2, moveContext)) return false;
      return callerCanMove?.(move2) ?? true;
    },
    [callerCanMove, moveContext]
  );
  const move = React.useCallback(
    (candidate) => {
      if (!canMove(candidate)) return;
      onMove(candidate);
    },
    [canMove, onMove]
  );
  const reorderColumns = reorderOptions !== null;
  const onColumnMove = reorderOptions?.onColumnMove;
  const callerCanMoveColumn = reorderOptions?.canMoveColumn;
  const canMoveColumn = React.useCallback(
    (candidate) => {
      if (onColumnMove === void 0) return false;
      const at = columns.findIndex((c) => c.id === candidate.id);
      if (at === -1) return false;
      if (at === candidate.index) return false;
      if (candidate.index < 0 || candidate.index > columns.length - 1) return false;
      return callerCanMoveColumn?.(candidate) ?? true;
    },
    [callerCanMoveColumn, columns, onColumnMove]
  );
  const moveColumn = React.useCallback(
    (candidate) => {
      if (!canMoveColumn(candidate)) return;
      onColumnMove?.(candidate);
    },
    [canMoveColumn, onColumnMove]
  );
  const [draft, setDraft] = React.useState(null);
  const [grabbed, setGrabbed] = React.useState(null);
  return {
    layout,
    count,
    columnCount,
    hasMore,
    loadMore,
    pending,
    failed,
    retryLoad,
    paged: pagingOptions !== null,
    pagingRootMargin: pagingOptions?.rootMargin,
    collapsedColumns: effectiveCollapsedColumns,
    toggleColumn,
    collapsedLanes: effectiveCollapsedLanes,
    toggleLane,
    canMove,
    move,
    reorderColumns,
    canMoveColumn,
    moveColumn,
    draft,
    setDraft,
    grabbed,
    setGrabbed,
    cellKey,
    columns,
    lanes: laneList,
    card,
    getItemId,
    getItemLabel,
    isDisabled,
    isColumnDisabled,
    hasLanes
  };
}

export { KanbanBoard, cellKey, useKanban };
//# sourceMappingURL=chunk-KJ5JUS53.js.map
//# sourceMappingURL=chunk-KJ5JUS53.js.map