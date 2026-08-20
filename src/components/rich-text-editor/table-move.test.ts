/**
 * Reordering, on the REAL engine — because the whole op is a rebuild of a live document and the two
 * things worth pinning are both engine facts: that the CONTENT ends up in the new order, and that
 * the CARET travels with the row it was in.
 *
 * The second is the one a mock could never catch. A move is one `replaceWith` of the table node, and
 * ProseMirror maps every position inside a replaced node to the same place — so without the explicit
 * `TextSelection.near` the caret stays where it *looked* while its row moved out from under it, and
 * the next keystroke lands in a different cell. That reads as data loss.
 */
import { afterEach, describe, expect, it } from "vitest";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { canMoveColumn, canMoveRow, moveColumn, moveRow } from "./table-move";

/** Torn down by the registry — see `table.test.ts` (`teardown:check` gates this shape). */
const live: Editor[] = [];

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

function makeTestEditor(content: string): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

/** Each cell holds its own address, so the order after a move is readable straight off the text. */
function tableHTML(rows: number, columns: number): string {
  let html = "<table><tbody>";
  for (let row = 0; row < rows; row++) {
    html += "<tr>";
    for (let column = 0; column < columns; column++) html += `<td><p>r${row}c${column}</p></td>`;
    html += "</tr>";
  }
  return `${html}</tbody></table>`;
}

function caretInCell(editor: Editor, row: number, column: number): void {
  let tablePos = -1;
  editor.state.doc.descendants((node, pos) => {
    if (tablePos === -1 && node.type.name === "table") tablePos = pos;
    return tablePos === -1;
  });
  const table = editor.state.doc.nodeAt(tablePos);
  if (!table) throw new Error("no table in the test document");
  let pos = tablePos + 1;
  for (let index = 0; index < row; index++) pos += table.child(index).nodeSize;
  pos += 1;
  const target = table.child(row);
  for (let index = 0; index < column; index++) pos += target.child(index).nodeSize;
  editor.commands.setTextSelection(pos + 2);
}

/** The table as a grid of strings — what a move is actually asserted against. */
function grid(editor: Editor): string[][] {
  const table = editor.state.doc.child(0);
  const rows: string[][] = [];
  for (let row = 0; row < table.childCount; row++) {
    const cells: string[] = [];
    const source = table.child(row);
    for (let column = 0; column < source.childCount; column++) cells.push(source.child(column).textContent);
    rows.push(cells);
  }
  return rows;
}

/** Which cell the caret is in now, as its text. The whole point of the explicit selection. */
function caretCellText(editor: Editor): string {
  const { $anchor } = editor.state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    const node = $anchor.node(depth);
    if (node.type.name === "tableCell" || node.type.name === "tableHeader") return node.textContent;
  }
  return "";
}

describe("moveRow", () => {
  it("swaps the caret's row with the one below it", () => {
    const editor = makeTestEditor(tableHTML(3, 2));
    caretInCell(editor, 0, 1);
    expect(moveRow(editor, 1)).toBe(true);
    expect(grid(editor)).toEqual([
      ["r1c0", "r1c1"],
      ["r0c0", "r0c1"],
      ["r2c0", "r2c1"],
    ]);
  });

  it("swaps upwards too", () => {
    const editor = makeTestEditor(tableHTML(3, 1));
    caretInCell(editor, 2, 0);
    expect(moveRow(editor, -1)).toBe(true);
    expect(grid(editor)).toEqual([["r0c0"], ["r2c0"], ["r1c0"]]);
  });

  it("takes the caret WITH the row — the one thing a position map cannot do here", () => {
    const editor = makeTestEditor(tableHTML(3, 2));
    caretInCell(editor, 0, 1);
    moveRow(editor, 1);
    expect(caretCellText(editor)).toBe("r0c1");
  });

  it("refuses at the edges, and leaves the document untouched", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInCell(editor, 0, 0);
    // Snapshotted AFTER the caret lands, not before: placing it is the first transaction, and
    // StarterKit's `trailingNode` appends the paragraph a document ending in a table always gets.
    // That paragraph is the editor being correct, and comparing across it would blame the move.
    const before = editor.getHTML();
    expect(canMoveRow(editor, -1)).toBe(false);
    expect(moveRow(editor, -1)).toBe(false);
    caretInCell(editor, 1, 0);
    expect(canMoveRow(editor, 1)).toBe(false);
    expect(moveRow(editor, 1)).toBe(false);
    expect(editor.getHTML()).toEqual(before);
  });

  it("moves a HEADER row like any other, because the schema is what says a row is a header", () => {
    const editor = makeTestEditor("<table><tbody><tr><th><p>h</p></th></tr><tr><td><p>b</p></td></tr></tbody></table>");
    caretInCell(editor, 0, 0);
    expect(moveRow(editor, 1)).toBe(true);
    expect(grid(editor)).toEqual([["b"], ["h"]]);
  });
});

describe("moveColumn", () => {
  it("swaps the caret's column in EVERY row", () => {
    const editor = makeTestEditor(tableHTML(2, 3));
    caretInCell(editor, 0, 0);
    expect(moveColumn(editor, 1)).toBe(true);
    expect(grid(editor)).toEqual([
      ["r0c1", "r0c0", "r0c2"],
      ["r1c1", "r1c0", "r1c2"],
    ]);
  });

  it("takes the caret with the column", () => {
    const editor = makeTestEditor(tableHTML(2, 3));
    caretInCell(editor, 1, 2);
    moveColumn(editor, -1);
    expect(caretCellText(editor)).toBe("r1c2");
  });

  it("refuses past the last column", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInCell(editor, 0, 1);
    expect(canMoveColumn(editor, 1)).toBe(false);
    expect(moveColumn(editor, 1)).toBe(false);
  });
});

describe("the merged-cell guard", () => {
  const MERGED = '<table><tbody><tr><td colspan="2"><p>wide</p></td></tr><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table>';

  it("reports both moves unavailable rather than acting on a guessed column index", () => {
    const editor = makeTestEditor(MERGED);
    caretInCell(editor, 1, 0);
    expect(canMoveRow(editor, -1)).toBe(false);
    expect(canMoveColumn(editor, 1)).toBe(false);
  });

  it("refuses the move itself, so the guard is not only advisory", () => {
    const editor = makeTestEditor(MERGED);
    caretInCell(editor, 1, 0);
    // After the caret lands — see the edge case above for why.
    const before = editor.getHTML();
    expect(moveRow(editor, -1)).toBe(false);
    expect(moveColumn(editor, 1)).toBe(false);
    expect(editor.getHTML()).toEqual(before);
  });
});

describe("outside a table", () => {
  it("answers false rather than throwing", () => {
    const editor = makeTestEditor("<p>plain prose</p>");
    editor.commands.setTextSelection(2);
    expect(canMoveRow(editor, 1)).toBe(false);
    expect(canMoveColumn(editor, 1)).toBe(false);
    expect(moveRow(editor, 1)).toBe(false);
    expect(moveColumn(editor, -1)).toBe(false);
  });
});
