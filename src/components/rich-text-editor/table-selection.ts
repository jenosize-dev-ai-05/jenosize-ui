/**
 * **What the table selection LOOKS like — the two marks a table needs that a text editor does not.**
 *
 * A text selection paints itself: the browser draws the highlight and everyone understands it. A table
 * has two states the browser cannot draw, and this plugin is the class-per-cell that lets `prose.ts`
 * paint them:
 *
 * 1. **The caret's cell** (`jz-rte-cell-active`). It had NO mark at all, and that is a correctness
 *    problem rather than a cosmetic one: every table op is relative to it — *Add row above* means above
 *    THAT row, *Delete column* deletes THAT one — so the surface that runs them was pointing at a cell
 *    the user could only infer from a blinking caret two cells wide. Sheets marks the active cell; so
 *    do we.
 * 2. **The four EDGES of a selected rectangle** (`jz-rte-cell-sel` ＋ `-t` / `-r` / `-b` / `-l`). A
 *    `CellSelection` is a RECTANGLE, and `prosemirror-tables` marks every cell in it with one flat
 *    `selectedCell` class — enough for a wash, not enough for an outline, because a per-cell ring draws
 *    the interior grid lines too and reads as N boxes rather than one range. The edge classes are which
 *    side of the rectangle each cell is ON, so the ring paints once, around the whole thing.
 *
 * **Why the range moved off a flat wash.** The wash was `bg-brand-solid/25` over the cell's content,
 * and it tinted whatever was underneath — including a cell's own FILL colour (`table-style.ts`), which
 * is a colour the author chose and which a brand tint turns into a different one. The ring carries the
 * "these cells" signal and the wash drops to a whisper, so a filled cell still reads as its own colour
 * while selected.
 *
 * **The caret ring waits for the user, and that is a bug this file already had.** A fresh editor has a
 * selection before anyone has touched it — ProseMirror puts one at the start of the document — so a
 * document that OPENS with a table rendered a ring around cell 1,1 on load, in an editor nobody had
 * clicked. The gate is "has this view ever been focused", not "is it focused now", because the two
 * answer different questions: every surface that acts on the caret cell TAKES focus to do it (the op
 * menu is a `role="menu"`, and Base UI focuses its popup), so a live-focus gate would hide the mark at
 * exactly the moment the user is choosing which op to run on it. Same reasoning the editor's own
 * blurred-selection paint already ships with (`BLURRED_SELECTION`).
 *
 * **Both marks are DECORATIONS, not attributes.** They describe where the selection is, so they must
 * never reach the document: an attribute would serialize into `value`, survive a copy-paste, and be
 * asked for by `sanitize.ts`. A decoration is state.
 *
 * **The plugin is always mounted** — like `FindReplace` and `Placeholder` — because the extension set's
 * length must not change with a prop. Outside a table it costs one `instanceof` and one ancestor walk
 * per selection change.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { CellSelection, Decoration, DecorationSet, Extension, Plugin, PluginKey, TableMap } from "./engine";

import type { Editor, EditorState, ProseMirrorNode } from "./engine";

/** Set once the view has been focused — see the header: a never-touched editor must not ring a cell. */
const TOUCHED_KEY = new PluginKey<boolean>("jzTableSelectionTouched");

/** The caret's cell. */
export const CELL_ACTIVE_CLASS = "jz-rte-cell-active";
/** Every cell of a selected rectangle, plus one class per edge of the rectangle it lies on. */
export const CELL_SELECTED_CLASS = "jz-rte-cell-sel";
export const CELL_EDGE_CLASS = { top: "jz-rte-cell-sel-t", right: "jz-rte-cell-sel-r", bottom: "jz-rte-cell-sel-b", left: "jz-rte-cell-sel-l" } as const;

/** A cell node, by name. Both cell types wear both marks — a header cell is a cell. */
function isCell(node: ProseMirrorNode): boolean {
  return node.type.name === "tableCell" || node.type.name === "tableHeader";
}

/**
 * The cell the caret is in, as the position BEFORE it — or `null` outside a table.
 *
 * Walked off `$anchor` rather than through `prosemirror-tables`' own `selectionCell`, which THROWS
 * ("No cell found around position") rather than answering for a selection outside a table: this runs on
 * every selection change in every document, most of which have no table in them at all.
 */
export function activeCellPos(state: EditorState): number | null {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    if (isCell($anchor.node(depth))) return $anchor.before(depth);
  }
  return null;
}

/** One selected cell: where it is, and which sides of the RECTANGLE it sits on. */
export interface SelectedCellEdges {
  pos: number;
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

/**
 * Every cell of a `CellSelection`, with its edges — the whole of the range ring's geometry.
 *
 * The rectangle comes from `TableMap`, because the DOM cannot answer it: a cell that spans two columns
 * is ONE `<td>` covering two grid columns, so "is this cell on the right edge" is `cell.right === rect.right`
 * in MAP coordinates and is not a question about its box. Positions are returned absolute (the map's are
 * relative to the table's content start), so a caller can hand them straight to `Decoration.node`.
 */
export function selectedCellEdges(state: EditorState): SelectedCellEdges[] {
  const selection = state.selection;
  if (!(selection instanceof CellSelection)) return [];
  const $anchor = selection.$anchorCell;
  // The table's own content start — `$anchorCell` resolves INSIDE the table, so its parent at depth-1
  // is the row and at depth-2 the table itself.
  const tableDepth = $anchor.depth - 1;
  const table = $anchor.node(tableDepth);
  const tableStart = $anchor.start(tableDepth);
  const map = TableMap.get(table);
  const rect = map.rectBetween($anchor.pos - tableStart, selection.$headCell.pos - tableStart);
  return map.cellsInRect(rect).map((relative) => {
    const cell = map.findCell(relative);
    return {
      pos: tableStart + relative,
      top: cell.top === rect.top,
      right: cell.right === rect.right,
      bottom: cell.bottom === rect.bottom,
      left: cell.left === rect.left,
    };
  });
}

/** The class string for one selected cell — the shared class plus an edge class per side it is on. */
export function edgeClasses(edges: SelectedCellEdges): string {
  const classes = [CELL_SELECTED_CLASS];
  if (edges.top) classes.push(CELL_EDGE_CLASS.top);
  if (edges.right) classes.push(CELL_EDGE_CLASS.right);
  if (edges.bottom) classes.push(CELL_EDGE_CLASS.bottom);
  if (edges.left) classes.push(CELL_EDGE_CLASS.left);
  return classes.join(" ");
}

/**
 * The decorations for one state — exported so `table-selection.test.ts` can assert the geometry against
 * a real document rather than through a mounted view.
 *
 * The caret mark and the range mark are mutually exclusive by construction: a `CellSelection` has no
 * single "active" cell to point at (the rectangle IS the answer), and a text selection has no
 * rectangle. That is why this is one function with two branches rather than two plugins that could
 * both be on.
 */
export function tableSelectionDecorations(state: EditorState, touched = true): DecorationSet {
  const selected = selectedCellEdges(state);
  if (selected.length > 0) {
    return DecorationSet.create(
      state.doc,
      selected.map((edges) => {
        const node = state.doc.nodeAt(edges.pos);
        return Decoration.node(edges.pos, edges.pos + (node?.nodeSize ?? 1), { class: edgeClasses(edges) });
      })
    );
  }
  // A range can only exist because someone made it, so it is never gated; a caret is there from birth.
  if (!touched) return DecorationSet.empty;
  const active = activeCellPos(state);
  if (active === null) return DecorationSet.empty;
  const node = state.doc.nodeAt(active);
  if (!node) return DecorationSet.empty;
  return DecorationSet.create(state.doc, [Decoration.node(active, active + node.nodeSize, { class: CELL_ACTIVE_CLASS })]);
}

/**
 * The extension.
 *
 * Gated on `editor.isEditable`, which is the one thing the plugin cannot read off `state`: a `readOnly`
 * document still has a selection (clicking a cell puts one there), and ringing a cell in a document
 * nobody can edit advertises an affordance that is not on offer. The renderer (`RichTextContent`) never
 * runs a plugin at all, so a stored document is unaffected either way.
 */
export const TableSelectionMarks = Extension.create({
  name: "jzTableSelection",

  addProseMirrorPlugins() {
    // Tiptap's extend protocol invokes a config method with the EXTENSION as `this`, which is the only
    // way to reach the editor from inside one — the same shape `extensions.ts` and `hr.ts` already use.
    // eslint-disable-next-line unicorn/no-this-outside-of-class -- Tiptap's extend protocol
    const editor = this.editor;
    return [
      new Plugin<boolean>({
        key: TOUCHED_KEY,
        // One flag, one direction: it flips on the view's first `focus` and never flips back. Blur is
        // deliberately NOT tracked — see the header on why a live-focus gate hides the mark exactly
        // when the op menu is open.
        state: {
          init: () => false,
          apply: (transaction, value) => value || transaction.getMeta(TOUCHED_KEY) === true,
        },
        props: {
          handleDOMEvents: {
            focus: (view) => {
              if (!TOUCHED_KEY.getState(view.state)) view.dispatch(view.state.tr.setMeta(TOUCHED_KEY, true));
              // Never handled: this is an observation, and returning `true` would swallow the event
              // ProseMirror's own selection handling needs.
              return false;
            },
          },
          decorations(state: EditorState) {
            return editor.isEditable ? tableSelectionDecorations(state, TOUCHED_KEY.getState(state) === true) : DecorationSet.empty;
          },
        },
      }),
    ];
  },
});

/* ------------------------------------------------------------- selecting a band */

/**
 * The table the caret is in, as everything a selection needs: the node, where its CONTENT starts, and
 * its grid map.
 *
 * `start`, not the position before the node: `TableMap`'s cell positions are relative to the table's
 * content, so every conversion in this file is `start + relative` and getting it wrong is an
 * off-by-one that lands the selection in a neighbouring cell rather than throwing.
 */
function tableAt(state: EditorState): { table: ProseMirrorNode; start: number; map: TableMap } | null {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    const node = $anchor.node(depth);
    if (node.type.name === "table") return { table: node, start: $anchor.start(depth), map: TableMap.get(node) };
  }
  return null;
}

/** A whole column, a whole row, or the whole grid — the three bands a grip can ask for. */
export type TableBand = { kind: "column"; index: number } | { kind: "row"; index: number } | { kind: "table" };

/**
 * The cell COVERING a grid slot, as a position relative to the table's content.
 *
 * `map.map` is a slot-per-grid-cell array, so a merged cell's position appears in every slot it covers
 * — which is exactly what a band needs and what `cellsInRect` cannot give: that helper answers cells
 * whose TOP-LEFT corner is inside the rectangle, so a cell spanning columns 0–1 is invisible to a query
 * about column 1. Measured, before this: selecting column 1 of a table whose first row is one
 * `colspan="2"` cell selected the second row's cell and silently skipped the wide one.
 */
function cellAtSlot(map: TableMap, row: number, column: number): number | undefined {
  return map.map[row * map.width + column];
}

/**
 * Select a whole column, row or table — what a grip does.
 *
 * **The band selectors are `prosemirror-tables`' own** (`CellSelection.colSelection` / `.rowSelection`),
 * not a rectangle we assemble: they normalise a band that contains a merged cell to include the WHOLE of
 * that cell, which is the same rule the engine's own ops apply afterwards. Building the rectangle here
 * would mean re-deriving that rule and disagreeing with it at the edges.
 *
 * Returns `false` rather than throwing on an out-of-range index: a grip's index is measured from the DOM
 * one frame ago, and a document can change under it (a collaborator, an undo, a `value` swap).
 */
export function selectBand(editor: Editor, band: TableBand): boolean {
  if (editor.isDestroyed) return false;
  const { state } = editor.view;
  const found = tableAt(state);
  if (!found) return false;
  const { start, map } = found;

  if (band.kind === "column" && (band.index < 0 || band.index >= map.width)) return false;
  if (band.kind === "row" && (band.index < 0 || band.index >= map.height)) return false;

  const corners =
    band.kind === "column"
      ? [cellAtSlot(map, 0, band.index), cellAtSlot(map, map.height - 1, band.index)]
      : band.kind === "row"
        ? [cellAtSlot(map, band.index, 0), cellAtSlot(map, band.index, map.width - 1)]
        : [cellAtSlot(map, 0, 0), cellAtSlot(map, map.height - 1, map.width - 1)];
  const [from, to] = corners;
  if (from === undefined || to === undefined) return false;

  const { doc } = state;
  const $from = doc.resolve(start + from);
  const $to = doc.resolve(start + to);
  const selection =
    band.kind === "column"
      ? CellSelection.colSelection($from, $to)
      : band.kind === "row"
        ? CellSelection.rowSelection($from, $to)
        : CellSelection.create(doc, start + from, start + to);
  editor.view.dispatch(state.tr.setSelection(selection));
  // The document keeps focus, so the ops that act on this selection reach it — and the grip itself
  // prevents its own `mousedown` default, so the click never took focus away in the first place.
  editor.view.focus();
  return true;
}

/**
 * Which band the current selection IS, or `null` — what paints a grip as active.
 *
 * A band is "selected" only when the selection covers the WHOLE of it: a two-cell selection inside a
 * five-row column is not that column, and a grip that lit up for it would be claiming a state the ops
 * do not see.
 */
export function selectedBands(state: EditorState): { columns: number[]; rows: number[]; whole: boolean } {
  const empty = { columns: [], rows: [], whole: false };
  const selection = state.selection;
  if (!(selection instanceof CellSelection)) return empty;
  const found = tableAt(state);
  if (!found) return empty;
  const { start, map } = found;
  const rect = map.rectBetween(selection.$anchorCell.pos - start, selection.$headCell.pos - start);
  const columns = rect.top === 0 && rect.bottom === map.height ? range(rect.left, rect.right) : [];
  const rows = rect.left === 0 && rect.right === map.width ? range(rect.top, rect.bottom) : [];
  return { columns, rows, whole: columns.length === map.width && rows.length === map.height };
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let index = from; index < to; index++) out.push(index);
  return out;
}
