import type { KanbanCell, KanbanColumnMove, KanbanMove, KanbanPosition } from "./columns";

/* ────────────────────────────────────────────────────────────────────────────
 * The board's drop geometry and its structural veto — PURE, and that is the whole point of the file.
 *
 * Rects arrive as ARGUMENTS. Nothing here reads the DOM, which is what keeps the boundary cases
 * assertable rather than approximable (jsdom returns zeros from `getBoundingClientRect`), and what
 * lets the pointer drop, the keyboard grab and a caller calling `canMove` by hand all get the same
 * answer from the same code:
 *
 *     grep -v "^ \*" src/components/kanban-board/dnd.ts | grep -n "getBoundingClientRect\|document\.\|window\."
 *
 * (comment lines excluded, or this paragraph matches its own check — the same care `tree/dnd.ts`
 * takes with its containment note.)
 * ──────────────────────────────────────────────────────────────────────────── */

/** One card's vertical extent, in viewport coordinates. Passed IN — see the note above. */
export interface CardRect {
  id: string;
  top: number;
  bottom: number;
}

/**
 * Which slot does `y` land on, given the cards ALREADY in the target list?
 *
 * Midpoint split per card: above a card's midpoint inserts before it, below inserts after. The tie —
 * exactly ON the midpoint — is assigned to **after**, so the bands tile the list once with nothing
 * falling through.
 *
 * An empty list is **0, never `null`**. A `null` here would make an empty column undroppable, which
 * is the one drop a board must always accept.
 */
export function insertionIndex(y: number, rects: readonly CardRect[]): number {
  for (const [index, rect] of rects.entries()) {
    if (y < (rect.top + rect.bottom) / 2) return index;
  }
  return rects.length;
}

/**
 * Normalise a raw `(cell, insertion point)` into a `KanbanMove` in the **`arrayMove` convention**.
 *
 * This is the ONE place "two indices wearing one `number`" is resolved (see `columns.ts` §
 * `KanbanPosition.index`). When the source and target cell are the SAME and the insertion point sits
 * after the card's own slot, the index drops by one — because the card vacates that slot on the way
 * out. Cross-cell moves never decrement: the card was never in the target list.
 *
 * Worked: `[A, B, C]`, dragging `A` past `C`. The raw insertion point is 3 (after the last card), the
 * source index is 0, so the reported destination is **2** — not 3. Every consumer reads this
 * function's output; two call sites computing it independently is the classic off-by-one, and it is
 * why this is a named function rather than three lines inside a pointer handler.
 */
export function toMove<Col extends string, Lane extends string>(
  id: string,
  from: KanbanPosition<Col, Lane>,
  toCell: KanbanCell<Col, Lane>,
  rawIndex: number
): KanbanMove<Col, Lane> {
  const sameCell = from.column === toCell.column && from.lane === toCell.lane;
  const index = sameCell && rawIndex > from.index ? rawIndex - 1 : rawIndex;
  return { id, from, to: { ...toCell, index } };
}

/** The two lookups the structural rules need. Both are a question about the BOARD, not the DOM. */
export interface MoveContext<Col extends string> {
  isColumnDisabled: (column: Col) => boolean;
  isItemDisabled: (id: string) => boolean;
}

/**
 * The structural veto. Runs BEFORE the caller's `canMove` and cannot be overridden by it.
 *
 * Four rules, in order. None of them is a preference — each one describes a move that would leave the
 * board in a state the caller did not ask for and could not undo from the callback.
 *
 * **A capacity rule is deliberately NOT one of them.** `wipLimit` used to add a fifth ("refuse a
 * cross-column drop into a full column"), and it went with the header chip that displayed it: a cap
 * the board enforces but never shows is a silent refusal, which reads as a broken drag. A caller who
 * wants one owns both halves now — the readout in `column.trailing`, and the veto in `canMove`:
 *
 * ```ts
 * const board = useKanban({
 *   // `: boolean` is REQUIRED, not style. `canMove` is deferred, so `board` is assigned by the time
 *   // a drag calls it — but TS still has to infer `board`'s type from an initializer that mentions
 *   // `board`, and without the annotation that cycle fails as TS7022 + TS7023.
 *   canMove: (m): boolean => m.from.column === m.to.column || board.columnCount(m.to.column) < CAP[m.to.column],
 * });
 * ```
 *
 * That same-column escape is not optional. An intra-column reorder does not change the column's
 * count, so refusing one makes a full column unsortable — a rule that reads as a bug every time.
 *
 * A caller who already tallies their own rows for the `trailing` chip can read that tally here
 * instead and skip the self-reference entirely; `board.columnCount` earns its place only when the
 * board is PAGED, since it resolves `paging.total` ahead of the rows actually loaded.
 */
export function structurallyAllowed<Col extends string, Lane extends string>(move: KanbanMove<Col, Lane>, ctx: MoveContext<Col>): boolean {
  // 1 · A NO-OP. A drop that changed nothing must never reach `onMove`, where a caller turns it into
  //     a history entry, a PATCH request, or a dirty form.
  if (move.from.column === move.to.column && move.from.lane === move.to.lane && move.from.index === move.to.index) return false;

  // 2 + 3 · Either end disabled. Both directions, because a disabled column refuses drops IN and OUT.
  if (ctx.isColumnDisabled(move.from.column) || ctx.isColumnDisabled(move.to.column)) return false;

  // 4 · The card itself refuses. Last rule, so it returns the verdict directly.
  return !ctx.isItemDisabled(move.id);
}

/* ── the second axis: columns ─────────────────────────────────────────────── */

/** One column's horizontal extent, in viewport coordinates. Passed IN, like {@link CardRect}. */
export interface ColumnRect {
  id: string;
  left: number;
  right: number;
}

/**
 * Which column slot does `x` land on? The same midpoint split as {@link insertionIndex}, turned 90°.
 *
 * A COLLAPSED column is a valid landing and needs no special case here: its rail has a rect like any
 * other, just a narrower one.
 */
export function columnInsertionIndex(x: number, rects: readonly ColumnRect[]): number {
  for (const [index, rect] of rects.entries()) {
    if (x < (rect.left + rect.right) / 2) return index;
  }
  return rects.length;
}

/**
 * Normalise a raw column insertion point into a `KanbanColumnMove`, in the same `arrayMove`
 * convention as {@link toMove}.
 *
 * A separate function rather than a shared generic, because the two operate on different vocabularies
 * (a column has no cell to compare) — but the ARITHMETIC is deliberately identical and lives in these
 * two places only. `columns` is a single list, so the source is always "the same list": the
 * decrement applies whenever the insertion point is past the column's own slot.
 */
export function toColumnMove<Col extends string>(id: Col, fromIndex: number, rawIndex: number): KanbanColumnMove<Col> {
  return { id, index: rawIndex > fromIndex ? rawIndex - 1 : rawIndex };
}
