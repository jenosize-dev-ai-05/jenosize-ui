/**
 * The table's two selection marks and the three bands a grip can select, on the REAL engine.
 *
 * Real rather than mocked for the reason `table.test.ts` records: every question here is about how a
 * DOCUMENT is shaped — which cells a column contains once one of them spans two, which sides of a
 * rectangle a cell is on — and a mocked state would only assert our own assumptions back at us.
 *
 * What is deliberately NOT here: whether the ring is VISIBLE. That is a paint (`prose.ts`) and a
 * browser measurement (`tests/visual/rte-table-selection.spec.ts`); jsdom has no layout and would pass
 * against a stylesheet that painted nothing.
 */
import { afterEach, describe, expect, it } from "vitest";

import { CellSelection, Editor, TextSelection } from "./engine";
import { buildExtensions } from "./extensions";
import {
  activeCellPos,
  CELL_ACTIVE_CLASS,
  CELL_SELECTED_CLASS,
  edgeClasses,
  selectBand,
  selectedBands,
  selectedCellEdges,
  tableSelectionDecorations,
} from "./table-selection";

/** Torn down by the registry — see `image.test.ts`: an inline `destroy()` is skipped whenever an
 *  assertion above it throws, and an undestroyed view leaves a timer armed past this file's teardown. */
const live: Editor[] = [];

afterEach(() => {
  for (const editor of live) editor.destroy();
  live.length = 0;
});

/** `rows × columns` of `r{row}c{col}`, so every assertion can name the cell it means. */
function grid(rows: number, columns: number): string {
  const body = Array.from(
    { length: rows },
    (_, row) => `<tr>${Array.from({ length: columns }, (_, col) => `<td><p>r${row}c${col}</p></td>`).join("")}</tr>`
  ).join("");
  return `<table><tbody>${body}</tbody></table><p>after</p>`;
}

function makeEditor(content: string): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

/** The caret in the cell whose text is `text`. */
function caretIn(editor: Editor, text: string): Editor {
  let pos = -1;
  editor.state.doc.descendants((node, at) => {
    if (pos < 0 && node.isTextblock && node.textContent === text) pos = at + 1;
  });
  expect(pos, `no cell holding ${text}`).toBeGreaterThan(0);
  editor.commands.setTextSelection(pos);
  return editor;
}

/** Every cell the decorations mark, by the text it holds — the shape a reader of the screen would
 *  describe, rather than a list of document positions. */
function decorated(editor: Editor): { text: string; classes: string[] }[] {
  const set = tableSelectionDecorations(editor.state);
  // `find()` with no arguments answers every decoration in the set.
  return set.find().map((decoration) => {
    const node = editor.state.doc.nodeAt(decoration.from);
    // A node decoration keeps its attributes on `type.attrs`, which prosemirror-view's typings do not
    // publish — so the READ is cast, rather than the property being accessed on the typed object (which
    // is a compile error `vitest` alone never sees, because it transpiles without typechecking).
    const attrs = (decoration as unknown as { type?: { attrs?: { class?: string } } }).type?.attrs;
    return { text: node?.textContent ?? "", classes: (attrs?.class ?? "").split(" ").filter(Boolean) };
  });
}

describe("the caret's cell", () => {
  it("is the cell the selection sits in, whatever depth the caret is at", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "r1c0");
    const pos = activeCellPos(editor.state);
    expect(pos).not.toBeNull();
    expect(editor.state.doc.nodeAt(pos ?? 0)?.textContent).toBe("r1c0");
  });

  it("is `null` outside a table — the paragraph after it is not a cell", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "after");
    expect(activeCellPos(editor.state)).toBeNull();
  });

  it("marks exactly one cell, and only when there is no range", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c1");
    const marks = decorated(editor);
    expect(marks).toHaveLength(1);
    expect(marks[0]?.text).toBe("r0c1");
    expect(marks[0]?.classes).toEqual([CELL_ACTIVE_CLASS]);
  });

  it("waits for the first focus — a never-touched editor rings nothing", () => {
    // The bug this guards: a document that OPENS with a table has a selection at its start before
    // anyone has clicked, so cell 1,1 wore a ring on load.
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c0");
    expect(tableSelectionDecorations(editor.state, false).find()).toHaveLength(0);
    expect(tableSelectionDecorations(editor.state, true).find()).toHaveLength(1);
  });
});

describe("a selected rectangle", () => {
  it("gives every cell the shared class, and an edge class per side of the RANGE it is on", () => {
    const editor = makeEditor(grid(3, 3));
    caretIn(editor, "r0c0");
    // A 2×2 rectangle, top-left of a 3×3 grid.
    const anchor = activeCellPos(editor.state) ?? 0;
    caretIn(editor, "r1c1");
    const head = activeCellPos(editor.state) ?? 0;
    editor.view.dispatch(editor.state.tr.setSelection(CellSelection.create(editor.state.doc, anchor, head)));

    const marks = decorated(editor);
    expect(marks.map((mark) => mark.text)).toEqual(["r0c0", "r0c1", "r1c0", "r1c1"]);
    const of = (text: string) => marks.find((mark) => mark.text === text)?.classes ?? [];
    // Each corner carries its two OUTER sides and neither inner one — which is what makes the four
    // arms meet as one box instead of drawing the interior grid.
    expect(of("r0c0")).toEqual([CELL_SELECTED_CLASS, "jz-rte-cell-sel-t", "jz-rte-cell-sel-l"]);
    expect(of("r0c1")).toEqual([CELL_SELECTED_CLASS, "jz-rte-cell-sel-t", "jz-rte-cell-sel-r"]);
    expect(of("r1c0")).toEqual([CELL_SELECTED_CLASS, "jz-rte-cell-sel-b", "jz-rte-cell-sel-l"]);
    expect(of("r1c1")).toEqual([CELL_SELECTED_CLASS, "jz-rte-cell-sel-r", "jz-rte-cell-sel-b"]);
  });

  it("marks a single-cell range on ALL four sides", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c0");
    const cell = activeCellPos(editor.state) ?? 0;
    editor.view.dispatch(editor.state.tr.setSelection(CellSelection.create(editor.state.doc, cell, cell)));
    expect(edgeClasses(selectedCellEdges(editor.state)[0]!)).toBe(
      `${CELL_SELECTED_CLASS} jz-rte-cell-sel-t jz-rte-cell-sel-r jz-rte-cell-sel-b jz-rte-cell-sel-l`
    );
  });

  it("replaces the caret mark rather than joining it", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c0");
    const cell = activeCellPos(editor.state) ?? 0;
    editor.view.dispatch(editor.state.tr.setSelection(CellSelection.create(editor.state.doc, cell, cell)));
    expect(decorated(editor).flatMap((mark) => mark.classes)).not.toContain(CELL_ACTIVE_CLASS);
  });

  it("is nothing at all when the selection is a plain text range", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "after");
    expect(selectedCellEdges(editor.state)).toHaveLength(0);
  });
});

describe("selectBand — what a grip does", () => {
  it("selects a whole column", () => {
    const editor = caretIn(makeEditor(grid(3, 2)), "r0c0");
    expect(selectBand(editor, { kind: "column", index: 1 })).toBe(true);
    expect(decorated(editor).map((mark) => mark.text)).toEqual(["r0c1", "r1c1", "r2c1"]);
  });

  it("selects a whole row", () => {
    const editor = caretIn(makeEditor(grid(3, 2)), "r0c0");
    expect(selectBand(editor, { kind: "row", index: 2 })).toBe(true);
    expect(decorated(editor).map((mark) => mark.text)).toEqual(["r2c0", "r2c1"]);
  });

  it("selects every cell", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c0");
    expect(selectBand(editor, { kind: "table" })).toBe(true);
    expect(decorated(editor)).toHaveLength(4);
  });

  it("refuses an index the table does not have, rather than throwing", () => {
    // A grip's index is measured from the DOM one frame ago, and the document can change under it.
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c0");
    expect(selectBand(editor, { kind: "column", index: 9 })).toBe(false);
    expect(selectBand(editor, { kind: "row", index: -1 })).toBe(false);
  });

  it("refuses when the caret is not in a table at all", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "after");
    expect(selectBand(editor, { kind: "row", index: 0 })).toBe(false);
  });

  it("WIDENS a band that contains a merged cell, because a CellSelection is a rectangle", () => {
    // Row 0 is one cell spanning both columns. Asking for column 1 therefore cannot stop at column 1:
    // the wide cell is in it, and a rectangle containing that cell contains column 0 as well. The
    // engine's own `colSelection` applies that rule — which is exactly why the band is built with it
    // rather than from a rectangle we assemble. (Assembling one with `cellsInRect` produced the OTHER
    // answer, and it was wrong in the way that matters: it skipped the merged cell entirely, so the
    // very cell a user pointed at was left out of the selection the ops then acted on.)
    const editor = makeEditor(
      "<table><tbody><tr><td colspan='2'><p>wide</p></td></tr><tr><td><p>r1c0</p></td><td><p>r1c1</p></td></tr></tbody></table><p>after</p>"
    );
    caretIn(editor, "r1c0");
    expect(selectBand(editor, { kind: "column", index: 1 })).toBe(true);
    expect(decorated(editor).map((mark) => mark.text)).toEqual(["wide", "r1c0", "r1c1"]);
    // And the grip readout tells the truth about it: BOTH columns now read as selected.
    expect(selectedBands(editor.state).columns).toEqual([0, 1]);
  });
});

describe("selectedBands — what lights a grip up", () => {
  it("names the column when the selection covers the whole of it", () => {
    const editor = caretIn(makeEditor(grid(3, 2)), "r0c0");
    selectBand(editor, { kind: "column", index: 0 });
    expect(selectedBands(editor.state)).toEqual({ columns: [0], rows: [], whole: false });
  });

  it("names the row, and both axes plus `whole` for the entire grid", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c0");
    selectBand(editor, { kind: "row", index: 1 });
    expect(selectedBands(editor.state)).toEqual({ columns: [], rows: [1], whole: false });
    selectBand(editor, { kind: "table" });
    expect(selectedBands(editor.state)).toEqual({ columns: [0, 1], rows: [0, 1], whole: true });
  });

  it("names NOTHING for a partial rectangle — a grip must not claim a state the ops cannot see", () => {
    const editor = makeEditor(grid(3, 3));
    caretIn(editor, "r0c0");
    const anchor = activeCellPos(editor.state) ?? 0;
    caretIn(editor, "r1c0");
    const head = activeCellPos(editor.state) ?? 0;
    // Two of three rows in column 0: neither a column nor a row.
    editor.view.dispatch(editor.state.tr.setSelection(CellSelection.create(editor.state.doc, anchor, head)));
    expect(selectedBands(editor.state)).toEqual({ columns: [], rows: [], whole: false });
  });

  it("names nothing for a plain caret", () => {
    const editor = caretIn(makeEditor(grid(2, 2)), "r0c0");
    expect(editor.state.selection instanceof TextSelection).toBe(true);
    expect(selectedBands(editor.state)).toEqual({ columns: [], rows: [], whole: false });
  });
});
