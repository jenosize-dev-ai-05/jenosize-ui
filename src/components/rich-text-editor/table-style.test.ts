/**
 * The four style axes, on the REAL engine.
 *
 * Every question here is about how a *document* is shaped and serialized — whether an untouched
 * table is byte-identical, whether a fill round-trips through the same `jz-*` cascade a coloured run
 * uses, whether a width reaches the cells `createColGroup` actually reads — so a mocked state would
 * only assert our assumptions back at us. Same reasoning `table.test.ts` and `sync.test.ts` record.
 *
 * **The `applyColumnWidth` cases are the reason this file exists.** `createColGroup` builds the
 * `<colgroup>` from the FIRST row only, so a width written on the caret's own cell is invisible
 * unless the caret happens to be in row 1 — a tool that works on the top row and silently no-ops
 * everywhere else. Writing the whole column is the correction, and it is only worth anything if
 * something pins it.
 */
import { afterEach, describe, expect, it } from "vitest";

import { documentProseColors, proseName } from "./color";
import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import {
  applyCellAlign,
  applyCellFill,
  applyColumnWidth,
  applyTableTreatment,
  CELL_NODES,
  parseCellAlign,
  parseTableTreatment,
  PROSE_TABLE_TREATMENTS,
  readColumnWidth,
  readTableStyle,
  STORED_TABLE_TREATMENTS,
  tableStyleEqual,
} from "./table-style";

/** Torn down by the registry rather than by a call at the end of each test — see `table.test.ts`
 *  for the failure an inline `destroy()` produces (`teardown:check` gates this shape). */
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

/** An editor with a real `EditorView` attached, so what the VIEW rendered can be read back. Only the
 *  node-view case below needs one — everything else is a question about the document. */
function makeMountedEditor(content: string): Editor {
  const element = document.createElement("div");
  document.body.append(element);
  const editor = new Editor({ element, extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

/** `rows` × `columns` body cells, each holding its own address so a MOVE or a swap is legible in the
 *  serialized output rather than being a wall of identical `x`es. */
function tableHTML(rows: number, columns: number): string {
  let html = "<table><tbody>";
  for (let row = 0; row < rows; row++) {
    html += "<tr>";
    for (let column = 0; column < columns; column++) html += `<td><p>r${row}c${column}</p></td>`;
    html += "</tr>";
  }
  return `${html}</tbody></table><p>after</p>`;
}

/** Put the caret inside the first paragraph of one cell, addressed by row and column. Walks the real
 *  document rather than counting positions by hand — a table's boundary arithmetic changes with
 *  every attribute, and a hard-coded offset is a test that breaks for the wrong reason. */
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
  // +2 enters the cell and then its first paragraph.
  editor.commands.setTextSelection(pos + 2);
}

describe("the resting state is ABSENCE", () => {
  it("leaves an untouched table with no attribute of ours on it at all", () => {
    const html = makeTestEditor(tableHTML(2, 2)).getHTML();
    expect(html).not.toContain("data-treatment");
    expect(html).not.toContain("data-valign");
    expect(html).not.toContain("jz-cell");
  });

  it("returns a table to byte-identical HTML when every axis is set back to its resting value", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    const before = editor.getHTML();
    caretInCell(editor, 0, 0);

    applyTableTreatment(editor, "striped");
    applyCellAlign(editor, "bottom");
    applyCellFill(editor, proseName("blue"));
    applyColumnWidth(editor, "wide");
    expect(editor.getHTML()).not.toEqual(before);

    applyTableTreatment(editor, "grid");
    applyCellAlign(editor, "top");
    applyCellFill(editor, null);
    applyColumnWidth(editor, "auto");
    expect(editor.getHTML()).toEqual(before);
  });

  it("stores every treatment except the resting one", () => {
    expect([...STORED_TABLE_TREATMENTS]).toEqual(["striped", "plain"]);
    expect(PROSE_TABLE_TREATMENTS[0]).toBe("grid");
  });
});

describe("parsing refuses a value the stylesheet has no rule for", () => {
  it.each([null, "", "zebra", "DEFAULT"])("parses %o as absence rather than storing it", (raw) => {
    expect(parseTableTreatment(raw)).toBeNull();
  });

  it.each([null, "baseline", "centre"])("parses a vertical alignment %o as absence", (raw) => {
    expect(parseCellAlign(raw)).toBeNull();
  });

  it("keeps the two real members on both axes", () => {
    expect(parseTableTreatment("striped")).toBe("striped");
    expect(parseTableTreatment("plain")).toBe("plain");
    expect(parseCellAlign("middle")).toBe("middle");
    expect(parseCellAlign("bottom")).toBe("bottom");
  });
});

describe("the treatment rides the TABLE", () => {
  it("writes and re-reads a stored treatment", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInCell(editor, 1, 1);
    applyTableTreatment(editor, "striped");
    expect(editor.getHTML()).toContain('data-treatment="striped"');
    expect(readTableStyle(editor)?.treatment).toBe("striped");
  });

  it("survives a round trip through the editor's own serializer", () => {
    const first = makeTestEditor(tableHTML(1, 2));
    caretInCell(first, 0, 0);
    applyTableTreatment(first, "plain");
    const html = first.getHTML();
    expect(makeTestEditor(html).getHTML()).toEqual(html);
  });
});

describe("a cell's fill is the document's OWN colour cascade", () => {
  it("stores a palette pick as a name, in the same class shape a coloured run uses", () => {
    const editor = makeTestEditor(tableHTML(1, 2));
    caretInCell(editor, 0, 0);
    applyCellFill(editor, proseName("blue"));
    expect(editor.getHTML()).toContain('class="jz-cell jz-cell--blue"');
  });

  it("stores a custom literal on `--jz-cell`, never on `background-color` itself", () => {
    const editor = makeTestEditor(tableHTML(1, 2));
    caretInCell(editor, 0, 0);
    applyCellFill(editor, { kind: "solid", color: "#175cd3" });
    const html = editor.getHTML();
    expect(html).toContain("jz-cell--custom");
    expect(html).toContain("--jz-cell: #175cd3;");
    expect(html).not.toContain("background-color");
  });

  it("keeps a GRADIENT, which the divider refuses — a cell has no texture competing for the channel", () => {
    const editor = makeTestEditor(tableHTML(1, 2));
    caretInCell(editor, 0, 0);
    applyCellFill(editor, { kind: "gradient", gradient: "linear-gradient(90deg, #fff 0%, #000 100%)" });
    expect(editor.getHTML()).toContain("jz-cell--gradient");
  });

  it("round-trips a filled cell through the serializer", () => {
    const first = makeTestEditor(tableHTML(1, 2));
    caretInCell(first, 0, 1);
    applyCellFill(first, proseName("amber"));
    const html = first.getHTML();
    expect(makeTestEditor(html).getHTML()).toEqual(html);
  });

  it("is offered back by the document scan — the reason a node source names its ATTRIBUTE", () => {
    const editor = makeTestEditor(tableHTML(1, 2));
    caretInCell(editor, 0, 0);
    applyCellFill(editor, proseName("green"));
    expect(documentProseColors(editor, { kind: "node", nodes: CELL_NODES, attribute: "background" })).toEqual([proseName("green")]);
  });

  it("scans HEADER cells too, so half a table's palette is not invisible to the picker", () => {
    const editor = makeTestEditor("<table><tbody><tr><th><p>h</p></th></tr><tr><td><p>b</p></td></tr></tbody></table>");
    caretInCell(editor, 0, 0);
    applyCellFill(editor, proseName("red"));
    expect(documentProseColors(editor, { kind: "node", nodes: CELL_NODES, attribute: "background" })).toEqual([proseName("red")]);
  });
});

describe("a column's width reaches every row, not just the caret's", () => {
  it.each([
    ["narrow", 120],
    ["wide", 320],
  ] as const)("writes %s on the whole column", (step, px) => {
    const editor = makeTestEditor(tableHTML(3, 2));
    // Row 1, deliberately: `createColGroup` reads row 0, so a per-cell write here would be invisible.
    caretInCell(editor, 1, 1);
    expect(applyColumnWidth(editor, step)).toBe(true);

    const table = editor.state.doc.child(0);
    for (let row = 0; row < table.childCount; row++) {
      expect(table.child(row).child(1).attrs.colwidth).toEqual([px]);
      expect(table.child(row).child(0).attrs.colwidth).toBeNull();
    }
  });

  it("clears the width back to absence on `auto`", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInCell(editor, 0, 0);
    applyColumnWidth(editor, "narrow");
    applyColumnWidth(editor, "auto");
    expect(editor.state.doc.child(0).child(1).child(0).attrs.colwidth).toBeNull();
    expect(editor.getHTML()).not.toContain("colwidth");
  });

  it("refuses a table carrying a merged cell rather than widening the wrong column", () => {
    const editor = makeTestEditor('<table><tbody><tr><td colspan="2"><p>wide</p></td></tr><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table>');
    caretInCell(editor, 1, 0);
    expect(applyColumnWidth(editor, "wide")).toBe(false);
    expect(readTableStyle(editor)?.simple).toBe(false);
  });

  it.each([
    [null, "auto"],
    [[120], "narrow"],
    [[320], "wide"],
    [[214], null],
    [[], "auto"],
  ] as const)("reads %o back as %o", (stored, expected) => {
    expect(readColumnWidth(stored)).toBe(expected);
  });
});

describe("readTableStyle / tableStyleEqual", () => {
  it("is null outside a table, which is what keeps the style surface off ordinary prose", () => {
    const editor = makeTestEditor(tableHTML(1, 1));
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    expect(readTableStyle(editor)).toBeNull();
  });

  it("reports all four axes from one reading", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInCell(editor, 0, 0);
    applyTableTreatment(editor, "plain");
    applyCellAlign(editor, "middle");
    applyCellFill(editor, proseName("pink"));
    applyColumnWidth(editor, "narrow");
    expect(readTableStyle(editor)).toEqual({
      treatment: "plain",
      inCell: true,
      align: "middle",
      fill: proseName("pink"),
      width: "narrow",
      simple: true,
    });
  });

  it("compares two readings by value, so a keystroke does not re-render the surface", () => {
    const reading = { treatment: "grid", inCell: true, align: "top", fill: proseName("blue"), width: "auto", simple: true } as const;
    expect(tableStyleEqual(reading, { ...reading })).toBe(true);
    expect(tableStyleEqual(reading, { ...reading, fill: proseName("red") })).toBe(false);
    expect(tableStyleEqual(reading, { ...reading, align: "bottom" })).toBe(false);
    expect(tableStyleEqual(null, null)).toBe(true);
    expect(tableStyleEqual(null, reading)).toBe(false);
  });
});

/**
 * **The document changing is not the same as the DOM changing** — and for the `table` node those two
 * came apart, silently, until `extensions.ts` passed `View: null`.
 *
 * `resizable: false` does not mean "no node view": `Table.addNodeView()` bails only when
 * `isResizable || !View`, and `View` defaults to `TableView` — so turning resizing OFF installs one.
 * That class writes the node's attributes onto the `<table>` in its CONSTRUCTOR and its `update()`
 * returns `true` for any node of the same type without re-applying them, so a treatment toggle
 * updated `getHTML()` and left the rendered element alone for ever.
 *
 * Pinned here rather than left to the browser pass because it is a DOM fact, not a layout one — jsdom
 * answers it — and because the failure is invisible: every other gate stayed green while the feature
 * did nothing on screen.
 */
describe("an attribute change reaches the rendered element, not just the document", () => {
  it("re-renders the table when its treatment changes", () => {
    const editor = makeMountedEditor(tableHTML(2, 2));
    caretInCell(editor, 0, 0);
    applyTableTreatment(editor, "striped");

    const table = editor.view.dom.querySelector("table");
    expect(table?.dataset.treatment).toBe("striped");

    applyTableTreatment(editor, "grid");
    expect(editor.view.dom.querySelector("table")?.hasAttribute("data-treatment")).toBe(false);
  });

  it("re-renders a cell when its fill or alignment changes", () => {
    const editor = makeMountedEditor(tableHTML(2, 2));
    caretInCell(editor, 0, 0);
    applyCellFill(editor, proseName("blue"));
    applyCellAlign(editor, "middle");

    const cell = editor.view.dom.querySelector("td");
    expect(cell?.className).toContain("jz-cell--blue");
    expect(cell?.dataset.valign).toBe("middle");
  });

  it("still builds the colgroup the column widths ride in — what dropping the node view had to keep", () => {
    const editor = makeMountedEditor(tableHTML(2, 3));
    caretInCell(editor, 0, 1);
    applyColumnWidth(editor, "narrow");
    const cols = [...editor.view.dom.querySelectorAll(":scope colgroup > col")];
    expect(cols).toHaveLength(3);
    expect(cols[1]?.getAttribute("style")).toContain("120px");
  });
});
