import * as React from "react";

import { devWarn } from "../../lib/dev-warn";

import { structurallyAllowed } from "./dnd";

import type { KanbanCell, KanbanColumn, KanbanColumnMove, KanbanLane, KanbanMove, KanbanPosition } from "./columns";
import type { MoveContext } from "./dnd";
import type { Point } from "../../lib/drag";

/* ────────────────────────────────────────────────────────────────────────────
 * `useKanban` — the board's engine, and the ONE state owner.
 *
 * ## The rule the whole file is built on
 *
 * **The hook owns STATE; the caller owns DATA.** It never mutates `items` or `columns`, never holds
 * a shadow copy, and never sorts. It derives a read-only projection (`layout`), tracks the view
 * state a caller does not care about (collapse, drag draft, keyboard grab, per-cell paging), and
 * *reports intent* (`onMove`, `onColumnMove`, `loadMore`). `docs/api-policy.md` § one state owner:
 * *"a hook that owns state does not therefore own the DATA."*
 *
 * That is what makes the drag layer a pure function plus a callback, and it is why
 * `<KanbanBoard board={board}>` takes **no** `items`/`columns`/`getRowId` of its own — a second
 * channel means props that are silently dead and duplicates that can disagree.
 * ──────────────────────────────────────────────────────────────────────────── */

/* ── options ──────────────────────────────────────────────────────────────── */

/**
 * Present ⇒ swimlanes are on.
 *
 * Both fields are genuinely required, so `{}` is rejected without reaching for `AtLeastOne` —
 * Tree's `reorder` lesson: a required field does that job on its own, and `AtLeastOne` would only
 * make both optional again.
 */
export interface KanbanLanesOptions<Item, Lane extends string = string> {
  lanes: readonly KanbanLane<Lane>[];
  /** `NoInfer` so `Lane` is inferred from `lanes` ONLY — a stray key is an error, not a widening. */
  getLaneId: (item: Item) => NoInfer<Lane>;
}

/** Present ⇒ the column headers are draggable. Required `onColumnMove` rejects `{}` on its own. */
export interface KanbanColumnReorder<Col extends string = string> {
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
export interface KanbanLoadMore<Col extends string = string, Lane extends string = string> {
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

export interface UseKanbanOptions<Item, Col extends string = string, Lane extends string = string> {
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

/* ── the derived projection ───────────────────────────────────────────────── */

export interface KanbanCellView<Item, Col extends string, Lane extends string> {
  column: Col;
  lane: Lane | null;
  /** The caller's order, filtered. Never sorted, never stabilised. */
  items: readonly Item[];
}

export interface KanbanLaneView<Item, Col extends string, Lane extends string> {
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
export interface KanbanDraft<Col extends string = string, Lane extends string = string> {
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

/* ── the result ───────────────────────────────────────────────────────────── */

export interface UseKanbanResult<Item, Col extends string = string, Lane extends string = string> {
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

  /* paging — the `useTree` async contract, re-paid per cell */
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

  /* config echoed back — the view's single source, so nothing can disagree */
  columns: readonly KanbanColumn<Col>[];
  lanes: readonly KanbanLane<Lane>[] | null;
  card: (item: Item) => React.ReactNode;
  getItemId: (item: Item) => string;
  getItemLabel: (item: Item) => string;
  isDisabled: (item: Item) => boolean;
  isColumnDisabled: (column: Col) => boolean;
  hasLanes: boolean;
}

/* ── helpers ──────────────────────────────────────────────────────────────── */

const EMPTY_SET: ReadonlySet<string> = new Set<string>();
const emptySet = <T extends string>(): ReadonlySet<T> => EMPTY_SET as ReadonlySet<T>;
const EMPTY_ITEMS: readonly never[] = [];

const toSet = <T extends string>(v: ReadonlySet<T> | readonly T[] | undefined): ReadonlySet<T> | undefined =>
  v === undefined ? undefined : v instanceof Set ? v : new Set(v as readonly T[]);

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
export function cellKey<Col extends string, Lane extends string>(cell: KanbanCell<Col, Lane>): string {
  return `${cell.column.length}|${cell.column}${cell.lane === null ? "" : `|${cell.lane}`}`;
}

/** One unknown id, and how many items it swallowed — so the warning fires once, not per item. */
interface UnknownIds {
  count: number;
  first: string;
}

function record(into: Map<string, UnknownIds>, value: string, itemId: string): void {
  const seen = into.get(value);
  if (seen) seen.count += 1;
  else into.set(value, { count: 1, first: itemId });
}

/* ── the hook ─────────────────────────────────────────────────────────────── */

export function useKanban<Item, const Col extends string = string, const Lane extends string = string>(
  options: UseKanbanOptions<Item, Col, Lane>
): UseKanbanResult<Item, Col, Lane> {
  const { items, columns, getItemId, getColumnId, getItemLabel, card, disabledItems, onCollapsedColumnsChange, onCollapsedLanesChange } = options;

  /* One resolved shape per optional axis: `null` is off, an object is on. Everything below asks the
   * resolved value rather than re-narrowing the `false | {…}` union, so "is paging on" has ONE
   * spelling — `useTable`'s `pg` idiom. NEVER put one of these in a dependency array: a caller
   * writes the config inline, so its identity changes every render. Depend on the FIELDS. */
  const lanesOptions = options.lanes ?? null;
  const reorderOptions = options.columnReorder === false ? null : (options.columnReorder ?? null);
  const pagingOptions = options.paging === false ? null : (options.paging ?? null);

  const laneList = lanesOptions?.lanes ?? null;
  const getLaneId = lanesOptions?.getLaneId ?? null;
  const hasLanes = laneList !== null;
  const totalOf = pagingOptions?.total ?? null;

  /* ── the projection ─────────────────────────────────────────────────────
   * ONE pass over `items`, bucketing by cell key. O(n), and it preserves the caller's order for
   * free — which is the whole contract, since `items` order within a cell IS the card order. */

  const derived = React.useMemo(() => {
    const declaredColumns = new Set<string>(columns.map((c) => c.id));
    const declaredLanes = laneList === null ? null : new Set<string>(laneList.map((l) => l.id));

    const byCell = new Map<string, Item[]>();
    const byId = new Map<string, Item>();
    const unknownColumn = new Map<string, UnknownIds>();
    const unknownLane = new Map<string, UnknownIds>();

    for (const item of items) {
      const id = getItemId(item);
      byId.set(id, item);

      const column = getColumnId(item);
      /* An item whose column is not declared is DROPPED. Rendering it would invent a slot the
       * caller never wrote; swallowing it silently is how a caller loses a card and blames the
       * drag. So: dropped, and reported. */
      if (!declaredColumns.has(column)) {
        record(unknownColumn, column, id);
        continue;
      }

      let lane: Lane | null = null;
      if (getLaneId !== null && declaredLanes !== null) {
        const raw = getLaneId(item);
        if (!declaredLanes.has(raw)) {
          record(unknownLane, raw, id);
          continue;
        }
        lane = raw;
      }

      const key = cellKey({ column, lane });
      const bucket = byCell.get(key);
      if (bucket) bucket.push(item);
      else byCell.set(key, [item]);
    }

    for (const [value, seen] of unknownColumn) {
      devWarn(
        `useKanban: dropped ${seen.count} item(s) whose \`getColumnId\` returned "${value}", which is not a declared column ` +
          `(first: "${seen.first}"). Declare that column, or filter the item out of \`items\`.`
      );
    }
    for (const [value, seen] of unknownLane) {
      devWarn(
        `useKanban: dropped ${seen.count} item(s) whose \`getLaneId\` returned "${value}", which is not a declared lane ` +
          `(first: "${seen.first}"). Declare that lane, or filter the item out of \`items\`.`
      );
    }

    /* DENSE, in `columns` order, even when empty — a sparse projection would make the view's grid
     * and the keyboard's `←`/`→` bounds two different lists. */
    const lanesToRender: readonly (KanbanLane<Lane> | null)[] = laneList ?? [null];
    const layout: readonly KanbanLaneView<Item, Col, Lane>[] = lanesToRender.map((lane) => {
      const laneId = lane === null ? null : lane.id;
      return {
        lane,
        cells: columns.map((column) => ({
          column: column.id,
          lane: laneId,
          items: byCell.get(cellKey({ column: column.id, lane: laneId })) ?? (EMPTY_ITEMS as readonly Item[]),
        })),
      };
    });

    return { layout, byCell, byId };
  }, [columns, getColumnId, getItemId, getLaneId, items, laneList]);

  const { layout, byCell, byId } = derived;

  const columnById = React.useMemo(() => new Map<string, KanbanColumn<Col>>(columns.map((c) => [c.id, c])), [columns]);

  /* ── counts ─────────────────────────────────────────────────────────────
   * Both of these are PUBLIC and nothing in the view reads them: the header draws no count of its
   * own, so a chip is a node the caller composes into `column.trailing`. They still resolve
   * `paging.total` before the loaded length, which is the one thing a caller cannot do from outside
   * — a column holding 400 server-side rows must not report the 50 it has fetched. */

  const count = React.useCallback((cell: KanbanCell<Col, Lane>) => totalOf?.(cell) ?? byCell.get(cellKey(cell))?.length ?? 0, [byCell, totalOf]);

  const columnCount = React.useCallback(
    (column: Col) => {
      if (laneList === null) return count({ column, lane: null });
      let sum = 0;
      for (const lane of laneList) sum += count({ column, lane: lane.id });
      return sum;
    },
    [count, laneList]
  );

  /* ── collapse ───────────────────────────────────────────────────────────
   * Two independent axes, the same controlled/uncontrolled triple each: state seeded once from
   * `default*`, the controlled prop shadowing it when present, and every mutation copy-on-write
   * through ONE commit that skips `setState` while controlled.
   *
   * `latest*` is the set as of the last COMMIT, not the last render. Without it two `toggleColumn`
   * calls in one tick both build from the same rendered value and the second discards the first —
   * the defect that made Tree's `*` key expand exactly one sibling. */

  const [collapsedColumnsState, setCollapsedColumnsState] = React.useState<ReadonlySet<Col>>(() => toSet(options.defaultCollapsedColumns) ?? emptySet<Col>());
  const collapsedColumns = toSet(options.collapsedColumns) ?? collapsedColumnsState;
  const latestColumns = React.useRef(collapsedColumns);
  latestColumns.current = collapsedColumns;

  const [collapsedLanesState, setCollapsedLanesState] = React.useState<ReadonlySet<Lane>>(() => toSet(options.defaultCollapsedLanes) ?? emptySet<Lane>());
  const collapsedLanes = toSet(options.collapsedLanes) ?? collapsedLanesState;
  const latestLanes = React.useRef(collapsedLanes);
  latestLanes.current = collapsedLanes;

  const controlledColumns = options.collapsedColumns !== undefined;
  const toggleColumn = React.useCallback(
    (id: Col) => {
      // Collapse is opt-in, and the absent `collapsible` is a DECLARATION exactly like an explicit
      // `false`; state must not be able to override it, or the prop is a lie. Same reason
      // `defaultCollapsedColumns` is filtered on read below.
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

  const controlledLanes = options.collapsedLanes !== undefined;
  const laneById = React.useMemo(() => new Map<string, KanbanLane<Lane>>((laneList ?? []).map((l) => [l.id, l])), [laneList]);
  const toggleLane = React.useCallback(
    (id: Lane) => {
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

  /* A column that has not opted into `collapsible` is never collapsed, whatever the state says —
   * and an unknown id in the set is not collapsible either. Read side rather than write side,
   * because the state may be CONTROLLED — the hook cannot reach into a caller's set, so it filters
   * what it reports instead. */
  const effectiveCollapsedColumns = React.useMemo(() => {
    let filtered: ReadonlySet<Col> | null = null;
    for (const id of collapsedColumns) {
      if (columnById.get(id)?.collapsible !== true) {
        filtered = new Set([...collapsedColumns].filter((c) => columnById.get(c)?.collapsible === true));
        break;
      }
    }
    return filtered ?? collapsedColumns;
  }, [collapsedColumns, columnById]);

  const effectiveCollapsedLanes = React.useMemo(() => {
    let filtered: ReadonlySet<Lane> | null = null;
    for (const id of collapsedLanes) {
      if (laneById.get(id)?.collapsible !== true) {
        filtered = new Set([...collapsedLanes].filter((l) => laneById.get(l)?.collapsible === true));
        break;
      }
    }
    return filtered ?? collapsedLanes;
  }, [collapsedLanes, laneById]);

  /* ── paging, per cell ───────────────────────────────────────────────────
   * **The hook never holds the fetched cards.** `loadMore(cell)` resolves once the CALLER has
   * appended them to `items`; all this knows is that the cell was in flight and is not any more.
   * `useTree`'s `loadChildren` contract with the merge step deleted, because a board's merge is
   * `items.concat(page)` and needs no helper.
   *
   * The six traps `useTree` already paid for are re-paid here PER CELL rather than rediscovered.
   * Each one is annotated where it lands. */

  const [pending, setPending] = React.useState<ReadonlySet<string>>(() => emptySet<string>());
  const [failed, setFailed] = React.useState<ReadonlySet<string>>(() => emptySet<string>());

  /* 1 · A LIVE-attempt map, not an "ever attempted" set. A SUCCESS is not a blocker — `hasMore` is.
   *     Tree left successful ids in its set forever, which made a reloaded branch permanently
   *     unfetchable. Only two states block a refetch, and both say why:
   *        flight   don't duplicate a request that is already out
   *        failed   `retryLoad` is the only way back; a re-scroll must not silently spend another
   *                 request against an endpoint that is down
   *     Synchronous, because `pending`/`failed` above are a render behind — too late for the
   *     decision the observer's callback has to make inside the event that starts the fetch. */
  const attemptState = React.useRef(new Map<string, "flight" | "failed">());
  /** 3 · A per-cell generation counter, so a settle that a `retryLoad` superseded is dropped. */
  const attempt = React.useRef(new Map<string, number>());
  /* 4 · `true` on MOUNT, not only `false` in cleanup. A cleanup-only version is wrong in dev and
   *     silently so: StrictMode mounts, cleans up and mounts again, so the flag latched `false` on
   *     that first cleanup and never came back — every settle was dropped, every cell span forever,
   *     and every test passed because there is no StrictMode in a test by default. */
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const pagingRef = React.useRef(pagingOptions);
  pagingRef.current = pagingOptions;

  const fetchPage = React.useCallback((cell: KanbanCell<Col, Lane>) => {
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

    const settle = (fn: () => void) => {
      if (!mounted.current) return;
      if (attempt.current.get(key) !== mine) return;
      fn();
    };

    /* 5 · `release` runs OUTSIDE the settle guard, because it writes a ref. A cell that vanished
     *     mid-flight and came back would otherwise stay marked `flight` forever — permanently
     *     unfetchable, with nothing left to clear it. The one guard that still applies is the
     *     supersede check: a newer attempt owns the entry and an older answer must not touch it. */
    const release = (next: "failed" | null) => {
      if (attempt.current.get(key) !== mine) return;
      if (next === null) attemptState.current.delete(key);
      else attemptState.current.set(key, next);
    };

    const clearPending = () =>
      setPending((prev) => {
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
        /* 6 · The rejection is SWALLOWED into `failed` — never rethrown into a render, never
         *     `console.error`ed. A caller who wants telemetry has their own `loadMore` body. */
        release("failed");
        settle(() => {
          clearPending();
          setFailed((prev) => new Set(prev).add(key));
        });
      }
    );
  }, []);

  const hasMore = React.useCallback((cell: KanbanCell<Col, Lane>) => pagingRef.current?.hasMore(cell) === true, []);

  /* 2 · Only `flight` and `failed` block. "We fetched this once" is NOT a blocker — the loaded items
   *     are, and `hasMore` reads those from the caller's data, so the truth stays in one place.
   *
   * 7 · Assigned during RENDER rather than in an effect, so the very first auto-fire — an observer
   *     that intersects before any effect has run — already reaches the real loader. */
  const loadMore = React.useCallback(
    (cell: KanbanCell<Col, Lane>) => {
      if (pagingRef.current === null) return;
      if (!hasMore(cell)) return;
      if (attemptState.current.has(cellKey(cell))) return;
      fetchPage(cell);
    },
    [fetchPage, hasMore]
  );

  /** The ONLY way out of `failed` — it clears the block and re-fires in one step. */
  const retryLoad = React.useCallback(
    (cell: KanbanCell<Col, Lane>) => {
      if (pagingRef.current === null) return;
      attemptState.current.delete(cellKey(cell));
      fetchPage(cell);
    },
    [fetchPage]
  );

  /* ── the veto ───────────────────────────────────────────────────────────
   * Two layers, and the order is not negotiable: the structural rules run FIRST and cannot be
   * overridden, then the caller's `canMove` only NARROWS. `dnd.ts` owns the geometry-aware rules
   * (WIP); the two that need no geometry live here. */

  const isDisabled = React.useCallback((item: Item) => disabledItems?.(item) === true, [disabledItems]);
  const isColumnDisabled = React.useCallback((column: Col) => columnById.get(column)?.disabled === true, [columnById]);

  const callerCanMove = options.canMove;
  const onMove = options.onMove;

  /* Every structural rule lives in ONE pure function in `dnd.ts`, over two lookups — so the pointer
   * drop, the keyboard grab and a caller calling `canMove` by hand all get the same answer from the
   * same code. This object is the only thing that has to know where those lookups come from. */
  const moveContext = React.useMemo<MoveContext<Col>>(
    () => ({
      isColumnDisabled,
      isItemDisabled: (id) => {
        const item = byId.get(id);
        return item !== undefined && isDisabled(item);
      },
    }),
    [byId, isColumnDisabled, isDisabled]
  );

  const canMove = React.useCallback(
    (move: KanbanMove<Col, Lane>) => {
      // Structural FIRST, and it cannot be overridden — the caller's veto only ever narrows.
      if (!structurallyAllowed(move, moveContext)) return false;
      return callerCanMove?.(move) ?? true;
    },
    [callerCanMove, moveContext]
  );

  const move = React.useCallback(
    (candidate: KanbanMove<Col, Lane>) => {
      if (!canMove(candidate)) return;
      onMove(candidate);
    },
    [canMove, onMove]
  );

  /* ── column reorder ─────────────────────────────────────────────────────
   * The card trio's mirror. The hook reports; **the caller reorders the `columns` array** — the
   * same rule, because `columns` is data. */

  const reorderColumns = reorderOptions !== null;
  const onColumnMove = reorderOptions?.onColumnMove;
  const callerCanMoveColumn = reorderOptions?.canMoveColumn;

  const canMoveColumn = React.useCallback(
    (candidate: KanbanColumnMove<Col>) => {
      if (onColumnMove === undefined) return false;
      const at = columns.findIndex((c) => c.id === candidate.id);
      if (at === -1) return false;
      // The no-op, in the `arrayMove` convention: `index` is the destination AFTER removal, so a
      // column already sitting there has not moved.
      if (at === candidate.index) return false;
      if (candidate.index < 0 || candidate.index > columns.length - 1) return false;
      return callerCanMoveColumn?.(candidate) ?? true;
    },
    [callerCanMoveColumn, columns, onColumnMove]
  );

  const moveColumn = React.useCallback(
    (candidate: KanbanColumnMove<Col>) => {
      if (!canMoveColumn(candidate)) return;
      onColumnMove?.(candidate);
    },
    [canMoveColumn, onColumnMove]
  );

  /* ── the live gesture ───────────────────────────────────────────────────
   * Published here rather than held in the view so the ghost, the source placeholder, the drop
   * indicator and keyboard grab mode all render from ONE place. */

  const [draft, setDraft] = React.useState<KanbanDraft<Col, Lane> | null>(null);
  const [grabbed, setGrabbed] = React.useState<string | null>(null);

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
    hasLanes,
  };
}
