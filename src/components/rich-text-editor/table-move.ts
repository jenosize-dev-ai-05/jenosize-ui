/**
 * **Move a row or a column — the two structural ops prosemirror-tables does not ship.**
 *
 * Every other op in `TABLE_OPS` is one call into `@tiptap/extension-table`. Reordering is not: the
 * package offers add, delete, merge, split and the header toggles, and nothing that changes the
 * ORDER of what is already there (read from `dist/index.d.ts` at the pinned 3.30.1, not from the
 * docs). So the only way to move a row up was to add one above, retype it, and delete the original —
 * which is not a capability, it is a workaround a user has to invent.
 *
 * ## How it works, and why it replaces the whole table
 *
 * A swap is expressed as **one `replaceWith` of the table node**, rebuilt with its children in the
 * new order, rather than as a pair of surgical splices. Two reasons, both learned from the shape of
 * the alternative: a splice has to run backwards (an earlier edit invalidates every later position)
 * and it produces two undo steps where the user made one gesture. Rebuilding is a single step, and
 * ProseMirror's own diffing keeps the transaction small anyway.
 *
 * `Fragment` never appears here: a node type's `create(attrs, content)` takes a plain ARRAY of nodes
 * and builds the fragment itself, so the move is written without widening `engine.ts`'s import
 * inventory for one constructor.
 *
 * ## The merged-cell guard
 *
 * Both ops refuse a table that carries a `colspan` or a `rowspan` — {@link isSimpleTable}, shared
 * with `table-style.ts`, which states the reasoning in full. In short: with a merge in play a cell's
 * index within its row is not its column index, and a row can be half-owned by the row above it, so
 * "swap these two" has no meaning the user could predict. The op reports itself unavailable (its
 * menu row greys out) rather than acting on a guess — the same posture `tableShape` takes about the
 * two deletes `editor.can()` lies about.
 *
 * That refusal is the honest cost of not reaching for prosemirror-tables' `TableMap`, which lives
 * behind the boundary `engine.ts` owns and which would be the upgrade path if merged tables ever
 * need to reorder.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { TextSelection } from "./engine";
import { CELL_NODES, isSimpleTable, TABLE_NODE } from "./table-style";

import type { Editor, EditorState, ProseMirrorNode } from "./engine";

/** Which way a move goes. A signed step rather than two booleans or four op names: the axis is the
 *  caller's (there is a `moveRow` and a `moveColumn`), and within an axis "before" and "after" are
 *  one question with two answers (AGENTS §4 — mutually exclusive ⇒ one union). */
export type MoveDelta = -1 | 1;

/** Everything both ops need from the document, resolved once. `null` whenever the move cannot be
 *  described at all — outside a table, outside a cell, or in a table carrying a merged cell. */
interface MoveContext {
  /** Position BEFORE the table node. */
  pos: number;
  table: ProseMirrorNode;
  /** The caret's row index within the table. */
  row: number;
  /** The caret's cell index within its row. Equal to the column index ONLY because the table is
   *  simple, which is checked before this is built. */
  column: number;
}

function readContext(state: EditorState): MoveContext | null {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    if (!CELL_NODES.includes($anchor.node(depth).type.name as (typeof CELL_NODES)[number])) continue;
    // A cell's grandparent is the table: cell at `depth`, row at `depth - 1`, table at `depth - 2`.
    const tableDepth = depth - 2;
    if (tableDepth < 1) return null;
    const table = $anchor.node(tableDepth);
    if (table.type.name !== TABLE_NODE || !isSimpleTable(table)) return null;
    return { pos: $anchor.before(tableDepth), table, row: $anchor.index(tableDepth), column: $anchor.index(depth - 1) };
  }
  return null;
}

/** Is the target index a row/column that exists? The bounds check is the whole of "can", once the
 *  context resolved — a first row cannot move up, a last column cannot move right. */
function inBounds(index: number, count: number): boolean {
  return index >= 0 && index < count;
}

/** Where the caret lands after the rebuild: the START of the cell it was in, at its new address.
 *  Computed against the NEW rows rather than mapped through the transaction, because a whole-node
 *  replace maps every inside position to the same place and the caret would stay where it looked. */
function cellStart(rows: readonly ProseMirrorNode[], tablePos: number, row: number, column: number): number {
  let pos = tablePos + 1;
  for (let index = 0; index < row; index++) pos += (rows[index] as ProseMirrorNode).nodeSize;
  // +1 enters the row.
  pos += 1;
  const target = rows[row] as ProseMirrorNode;
  for (let index = 0; index < column && index < target.childCount; index++) pos += target.child(index).nodeSize;
  // +1 enters the cell; `TextSelection.near` walks on to the first text position inside it.
  return pos + 1;
}

/** Swap two members of an array, as a new array. */
function swapped<T>(items: readonly T[], a: number, b: number): T[] {
  const next = [...items];
  const first = next[a] as T;
  next[a] = next[b] as T;
  next[b] = first;
  return next;
}

/** Every row of a table, as an array — the shape both ops rebuild from. */
function rowsOf(table: ProseMirrorNode): ProseMirrorNode[] {
  const rows: ProseMirrorNode[] = [];
  for (let index = 0; index < table.childCount; index++) rows.push(table.child(index));
  return rows;
}

/** Every cell of a row, as an array. */
function cellsOf(row: ProseMirrorNode): ProseMirrorNode[] {
  const cells: ProseMirrorNode[] = [];
  for (let index = 0; index < row.childCount; index++) cells.push(row.child(index));
  return cells;
}

/**
 * Move the caret's row up (`-1`) or down (`+1`).
 *
 * @returns whether the move happened — `false` for the first row going up, the last going down, a
 * merged table, or a caret outside a table. The same answer {@link canMoveRow} gives without
 * dispatching, which is what a menu row's `disabled` reads.
 */
export function moveRow(editor: Editor, delta: MoveDelta): boolean {
  return runMove(editor, delta, "row");
}

/** Move the caret's column left (`-1`) or right (`+1`). Same contract as {@link moveRow}. */
export function moveColumn(editor: Editor, delta: MoveDelta): boolean {
  return runMove(editor, delta, "column");
}

/** Whether {@link moveRow} would do anything. Read by the op's `can`, so a first row's "move up" is
 *  greyed rather than live-and-inert — the `indent` defect this component has already paid for. */
export function canMoveRow(editor: Editor, delta: MoveDelta): boolean {
  if (editor.isDestroyed) return false;
  const context = readContext(editor.state);
  return context !== null && inBounds(context.row + delta, context.table.childCount);
}

export function canMoveColumn(editor: Editor, delta: MoveDelta): boolean {
  if (editor.isDestroyed) return false;
  const context = readContext(editor.state);
  if (context === null) return false;
  // A simple table's first row has one cell per column, so its width IS the column count.
  const columns = context.table.firstChild?.childCount ?? 0;
  return inBounds(context.column + delta, columns);
}

/** The one implementation. The two axes differ only in what is reordered and where the caret lands,
 *  so a second copy of the rebuild is exactly the drift `TABLE_OPS` exists to prevent. */
function runMove(editor: Editor, delta: MoveDelta, axis: "row" | "column"): boolean {
  // No `.focus()` — see `table-style.ts`'s note on the same decision. The command runs against
  // ProseMirror's stored selection (a blur does not disturb it), which is what every other member of
  // `TABLE_OPS` already relies on, and chaining focus would additionally ask Tiptap for a
  // `scrollIntoView` the caller never wanted.
  return editor.commands.command(({ tr, state, dispatch }) => {
    const context = readContext(state);
    if (context === null) return false;
    const { pos, table, row, column } = context;

    const isRow = axis === "row";
    const from = isRow ? row : column;
    const to = from + delta;
    const count = isRow ? table.childCount : (table.firstChild?.childCount ?? 0);
    if (!inBounds(to, count)) return false;
    if (!dispatch) return true;

    const rows = isRow
      ? swapped(rowsOf(table), from, to)
      : // Every row swaps the SAME pair of indices — that is what a column move is, and it is only
        // expressible because the table is simple.
        rowsOf(table).map((source) => source.type.create(source.attrs, swapped(cellsOf(source), from, to)));

    tr.replaceWith(pos, pos + table.nodeSize, table.type.create(table.attrs, rows));
    // The cell the caret was in, at its NEW address: a row move carries it to `to`, a column move
    // keeps its row and carries it to `to` across.
    const caret = cellStart(rows, pos, isRow ? to : row, isRow ? column : to);
    tr.setSelection(TextSelection.near(tr.doc.resolve(caret)));
    return true;
  });
}
