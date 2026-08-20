/**
 * The table op table, on the REAL engine — every question it answers is about how a *document* is
 * shaped (how many rows, where the table starts, whether a delete would empty it), so a mocked state
 * would only assert our assumptions back at us. Same reasoning `sync.test.ts` and `suggestion.test.ts`
 * record.
 *
 * **The `can()` cases are the reason this file exists.** prosemirror-tables writes its "would this
 * empty the table" guard inside `if (dispatch)`, and Tiptap's `can()` never dispatches — so the engine
 * answers `true` for a delete it will then silently refuse, which is a live-looking button that does
 * nothing. `tableShape` is the correction, and it is only worth anything if something pins it.
 */
import { afterEach, describe, expect, it } from "vitest";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { readTableFlags, selectedTable, TABLE_MENU_GROUPS, TABLE_OPS, TABLE_STANDALONE_OPS, tableFlagsEqual, tableShape } from "./table";

/**
 * **Torn down by the registry, not by a call at the end of each test** — the same shape
 * `image.test.ts` uses, and for the reason written there: a `destroy()` on the last line is skipped
 * whenever an assertion above it throws, so a leaked view outlives the very failure that caused it.
 * An undestroyed ProseMirror view leaves a `DOMObserver` timer armed (`stop()` schedules a 20ms
 * `flush`, and both `destroy()` and `focus()` call it), which fires after vitest has torn this
 * file's jsdom environment down and throws `ReferenceError: document is not defined`. Vitest reports
 * that as an unhandled ERROR attributed to whichever file happened to be running — so the run exits
 * non-zero while every test still says passed, and the blame lands on an innocent file.
 */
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

/** A table with `rows` × `columns` body cells and no header, plus a paragraph after it so "am I in a
 *  table" has a false case to answer in the same document. */
function tableHTML(rows: number, columns: number): string {
  const row = `<tr>${"<td><p>x</p></td>".repeat(columns)}</tr>`;
  return `<p>before</p><table><tbody>${row.repeat(rows)}</tbody></table><p>after</p>`;
}

/** Put the caret in the first cell. `2` is inside the first paragraph of the first cell: the table
 *  opens at 9 (after `<p>before</p>`), so anything past its first two boundaries is in a cell. */
function caretInFirstCell(editor: Editor): void {
  const { doc } = editor.state;
  let table = -1;
  doc.descendants((node, pos) => {
    if (table === -1 && node.type.name === "table") table = pos;
    return table === -1;
  });
  editor.commands.setTextSelection(table + 4);
}

describe("selectedTable", () => {
  it("answers the table's own position when the caret is in a cell", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInFirstCell(editor);
    const pos = selectedTable(editor);
    expect(pos).not.toBeNull();
    expect(editor.state.doc.nodeAt(pos ?? -1)?.type.name).toBe("table");
  });

  it("is null outside a table — which is what keeps the floating strip off ordinary prose", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    editor.commands.focus("start");
    expect(selectedTable(editor)).toBeNull();
  });

  it("is a POSITION, not a boolean — the strip anchors to the node's box", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInFirstCell(editor);
    // The paragraph before it is 9 wide, so the table cannot be at 0 — a boolean would have hidden
    // that, and `createNodeAnchor` would have measured the document instead of the grid.
    expect(selectedTable(editor)).toBeGreaterThan(0);
  });
});

describe("tableShape", () => {
  it("counts rows and columns", () => {
    const editor = makeTestEditor(tableHTML(3, 4));
    caretInFirstCell(editor);
    expect(tableShape(editor)).toEqual({ rows: 3, columns: 4 });
  });

  it("counts a merged cell through its colspan, not as one child", () => {
    const editor = makeTestEditor('<table><tbody><tr><td colspan="2"><p>wide</p></td></tr><tr><td><p>a</p></td><td><p>b</p></td></tr></tbody></table>');
    caretInFirstCell(editor);
    // A naive `childCount` would report the first row as one column and disable a legal delete.
    expect(tableShape(editor)?.columns).toBe(2);
  });

  it("is null outside a table", () => {
    const editor = makeTestEditor("<p>plain</p>");
    editor.commands.focus("end");
    expect(tableShape(editor)).toBeNull();
  });
});

describe("TABLE_OPS", () => {
  it("has a unique key per op — the key is what the flags record is keyed by", () => {
    expect(new Set(TABLE_OPS.map((op) => op.key)).size).toBe(TABLE_OPS.length);
  });

  it("gives every op a glyph and a label, because BOTH surfaces render both", () => {
    for (const op of TABLE_OPS) {
      // Not `toBeTypeOf("function")`: a Lucide icon is a `forwardRef` OBJECT, so the honest assertion
      // is that something renderable is there — the same shape `icons/core` re-exports.
      expect(op.icon).toBeTruthy();
      expect(op.label).toMatch(/^table/);
    }
  });

  it("declares its groups in contiguous runs — a group that resumes would draw two separators", () => {
    const seen = new Set<string>();
    let previous = "";
    for (const op of TABLE_OPS) {
      if (op.group === previous) continue;
      expect(seen.has(op.group)).toBe(false);
      seen.add(op.group);
      previous = op.group;
    }
  });

  it("offers the header-row toggle — the capability a table inserted without one had no way back to", () => {
    expect(TABLE_OPS.map((op) => op.key)).toContain("toggleHeaderRow");
    expect(TABLE_OPS.map((op) => op.key)).toContain("toggleHeaderColumn");
  });

  it("marks exactly the ops that destroy content, and `deleteTable` is the only one that closes", () => {
    expect(TABLE_OPS.filter((op) => op.destructive).map((op) => op.key)).toEqual(["deleteRow", "deleteColumn", "deleteTable"]);
    expect(TABLE_OPS.filter((op) => op.closes).map((op) => op.key)).toEqual(["deleteTable"]);
  });
});

describe("readTableFlags — the `can()` correction", () => {
  it("refuses to delete the last ROW, which the engine reports as possible", () => {
    const editor = makeTestEditor(tableHTML(1, 3));
    caretInFirstCell(editor);
    // The engine's own answer, for contrast: it says yes, and then does nothing.
    expect(editor.can().deleteRow()).toBe(true);
    expect(readTableFlags(editor).deleteRow).toBe(false);
  });

  it("refuses to delete the last COLUMN for the same reason", () => {
    const editor = makeTestEditor(tableHTML(3, 1));
    caretInFirstCell(editor);
    expect(readTableFlags(editor).deleteColumn).toBe(false);
  });

  it("allows both once there is more than one of each", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInFirstCell(editor);
    const flags = readTableFlags(editor);
    expect(flags.deleteRow).toBe(true);
    expect(flags.deleteColumn).toBe(true);
  });

  it("reports `inTable`, which is what switches the popover between its two states", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    editor.commands.focus("start");
    expect(readTableFlags(editor).inTable).toBe(false);
    caretInFirstCell(editor);
    expect(readTableFlags(editor).inTable).toBe(true);
  });

  it("refuses a merge on a single cell — the silent no-op a live button would hide", () => {
    const editor = makeTestEditor(tableHTML(2, 2));
    caretInFirstCell(editor);
    expect(readTableFlags(editor).mergeCells).toBe(false);
  });
});

describe("tableFlagsEqual", () => {
  it("compares key COUNT first — the asymmetry that froze the toolbar strip", () => {
    expect(tableFlagsEqual({ a: true }, { a: true, b: true })).toBe(false);
    expect(tableFlagsEqual({ a: true, b: true }, { a: true })).toBe(false);
  });

  it("is true only when every flag agrees", () => {
    expect(tableFlagsEqual({ a: true, b: false }, { a: true, b: false })).toBe(true);
    expect(tableFlagsEqual({ a: true, b: false }, { a: true, b: true })).toBe(false);
  });

  it("treats null as its own answer rather than as an empty record", () => {
    expect(tableFlagsEqual(null, null)).toBe(true);
    expect(tableFlagsEqual(null, {})).toBe(false);
  });
});

/**
 * The MENU's level 1 — the thing a second op list would drift from. Every assertion here is about the
 * DERIVATION rather than about the four names: a group that stopped covering `TABLE_OPS`, or one that
 * kept a stale destructive tone after gaining a neutral op, is the failure this pins.
 */
describe("TABLE_MENU_GROUPS — level 1, derived from the op table", () => {
  it("covers every op exactly once, between the groups and the standalone ops", () => {
    const grouped = TABLE_MENU_GROUPS.flatMap((spec) => spec.ops.map((op) => op.key));
    const standalone = TABLE_STANDALONE_OPS.map((op) => op.key);
    // Compared as SETS rather than as sorted lists: `toSorted` is past this project's `lib`, and a
    // hand-sorted copy would only be asserting the sort.
    expect(new Set([...grouped, ...standalone])).toEqual(new Set(TABLE_OPS.map((op) => op.key)));
    expect(new Set([...grouped, ...standalone]).size).toBe(TABLE_OPS.length);
  });

  it("keeps `TABLE_OPS`' own order, inside a group and between groups", () => {
    const order = TABLE_OPS.map((op) => op.key);
    const groupedInOrder = TABLE_MENU_GROUPS.flatMap((spec) => spec.ops.map((op) => op.key));
    expect(groupedInOrder).toEqual(order.filter((key) => groupedInOrder.includes(key)));
  });

  it("gives each group one name and one glyph, and names no group twice", () => {
    for (const spec of TABLE_MENU_GROUPS) {
      expect(typeof spec.label).toBe("string");
      // `toBeTruthy` and not `toBeTypeOf("function")`: a Lucide icon is a `forwardRef` OBJECT.
      expect(spec.icon).toBeTruthy();
      expect(spec.ops.length).toBeGreaterThan(0);
    }
    expect(new Set(TABLE_MENU_GROUPS.map((spec) => spec.group)).size).toBe(TABLE_MENU_GROUPS.length);
  });

  it("derives `destructive` from the ops rather than declaring it — a mixed group is NOT destructive", () => {
    for (const spec of TABLE_MENU_GROUPS) {
      expect(spec.destructive).toBe(spec.ops.every((op) => op.destructive === true));
    }
    // The one group that IS all-destructive today, named so the derivation has something to prove.
    expect(TABLE_MENU_GROUPS.find((spec) => spec.group === "delete")?.destructive).toBe(true);
    expect(TABLE_MENU_GROUPS.find((spec) => spec.group === "insert")?.destructive).toBe(false);
  });

  it("keeps the single-op group OUT of level 1 — deleting the table is a top-level row", () => {
    expect(TABLE_MENU_GROUPS.some((spec) => spec.group === "table")).toBe(false);
    expect(TABLE_STANDALONE_OPS.map((op) => op.key)).toEqual(["deleteTable"]);
  });
});
