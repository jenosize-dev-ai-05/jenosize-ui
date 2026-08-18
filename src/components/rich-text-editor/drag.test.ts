/**
 * The drag handle's PURE half — the document transform, on the real engine.
 *
 * **What is deliberately not here.** `blockAt`, `blockNear`, `topLevelBlocks` and `dropGapAt` all
 * resolve a *screen* position, and jsdom has no layout: `posAtCoords` has no coordinates to answer
 * from and every `getBoundingClientRect` is a box of zeros, so a test of those would assert that
 * jsdom returns zeros. They are a browser-matrix row, and the reorder audit is what measured them
 * (see `DragHandle`'s header for the three-answers-on-one-line sweep).
 *
 * **What IS here is `moveBlock`, and it is the half that can silently corrupt a document.** Its whole
 * job is arithmetic across a deletion — a target position read in the OLD document and applied to the
 * new one — and getting that wrong moves a block by its own size, which reads as "the drop landed one
 * block off" and is invisible in any test that only checks the block moved at all.
 */
import { afterEach, describe, expect, it } from "vitest";

import { moveBlock } from "./DragHandle";
import { Editor } from "./engine";
import { buildExtensions } from "./extensions";

/** Every editor this file builds, destroyed after each case — the house registry (`image.test.ts`).
 *
 *  A view that outlives its test keeps a live `DOMObserver`, and `EditorView.destroy()` arms a 20ms
 *  `setTimeout(flush)`; one landing after vitest tears the environment down throws
 *  `ReferenceError: document is not defined`. Vitest reports that as an unhandled ERROR attributed to
 *  whichever file happens to be running next, never to the one that leaked — it has cost several
 *  sessions a wrong diagnosis already.
 *
 *  **An inline `destroy()` on a test's last line is NOT this**, and it is the shape that looks
 *  correct: that line is skipped whenever an assertion above it throws, so the leak happens precisely
 *  when a test is already failing. Written down because the next person will otherwise re-add it. */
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

/** The top-level blocks as `[position, text]`, which is what every assertion below is about. */
function blocks(editor: Editor): [number, string][] {
  const out: [number, string][] = [];
  let pos = 0;
  const { doc } = editor.state;
  for (let index = 0; index < doc.childCount; index++) {
    const child = doc.child(index);
    out.push([pos, child.textContent]);
    pos += child.nodeSize;
  }
  return out;
}

const text = (editor: Editor) => blocks(editor).map(([, value]) => value);

const DOC = "<p>one</p><p>two</p><p>three</p>";

describe("moveBlock — forwards", () => {
  it("maps the target THROUGH the deletion, so a forward move lands where it was aimed", () => {
    const editor = makeTestEditor(DOC);
    const [first, , third] = blocks(editor);
    // Move "one" to the gap AFTER "three" — the end of the document in OLD coordinates.
    expect(moveBlock(editor, first![0], third![0] + editor.state.doc.child(2).nodeSize)).toBe(true);
    expect(text(editor)).toEqual(["two", "three", "one"]);
  });

  it("moves a block one place forward without overshooting", () => {
    const editor = makeTestEditor(DOC);
    const [first, , third] = blocks(editor);
    // The gap BEFORE "three" — the failure mode is landing after it instead.
    expect(moveBlock(editor, first![0], third![0])).toBe(true);
    expect(text(editor)).toEqual(["two", "one", "three"]);
  });
});

describe("moveBlock — backwards", () => {
  it("moves a block to the top", () => {
    const editor = makeTestEditor(DOC);
    const third = blocks(editor)[2];
    expect(moveBlock(editor, third![0], 0)).toBe(true);
    expect(text(editor)).toEqual(["three", "one", "two"]);
  });

  it("moves a block one place back", () => {
    const editor = makeTestEditor(DOC);
    const [, second, third] = blocks(editor);
    expect(moveBlock(editor, third![0], second![0])).toBe(true);
    expect(text(editor)).toEqual(["one", "three", "two"]);
  });
});

describe("moveBlock — the drops that must change nothing", () => {
  it("refuses a drop inside the block's OWN range — picking it up and putting it back", () => {
    const editor = makeTestEditor(DOC);
    const second = blocks(editor)[1];
    expect(moveBlock(editor, second![0], second![0])).toBe(false);
    expect(text(editor)).toEqual(["one", "two", "three"]);
  });

  it("refuses a drop at the block's own END, which is the same gap by another name", () => {
    const editor = makeTestEditor(DOC);
    const second = blocks(editor)[1];
    const end = second![0] + editor.state.doc.child(1).nodeSize;
    expect(moveBlock(editor, second![0], end)).toBe(false);
    expect(text(editor)).toEqual(["one", "two", "three"]);
  });

  it("refuses a position the document does not contain, rather than THROWING", () => {
    // `doc.nodeAt` raises `RangeError: Position N outside of fragment` for an out-of-range number —
    // it does not answer `null` — and a drag spans real time, so `from` can outlive the document it
    // was read from. Uncaught, that throw lands inside a DOM event handler.
    const editor = makeTestEditor(DOC);
    expect(() => moveBlock(editor, 99, 0)).not.toThrow();
    expect(moveBlock(editor, 99, 0)).toBe(false);
    expect(moveBlock(editor, -1, 0)).toBe(false);
    expect(text(editor)).toEqual(["one", "two", "three"]);
  });
});

describe("moveBlock — structure", () => {
  it("moves a LIST as one block and leaves it a list, rather than flattening or absorbing it", () => {
    const editor = makeTestEditor("<p>one</p><ul><li><p>a</p></li><li><p>b</p></li></ul><p>two</p>");
    const list = blocks(editor)[1];
    expect(moveBlock(editor, list![0], 0)).toBe(true);
    expect(editor.state.doc.child(0).type.name).toBe("bulletList");
    expect(editor.state.doc.child(0).childCount).toBe(2);
    expect(text(editor)).toEqual(["ab", "one", "two"]);
  });

  it("keeps the block's own marks and node type", () => {
    const editor = makeTestEditor("<p>one</p><h2>heading</h2><p>two</p>");
    const heading = blocks(editor)[1];
    expect(moveBlock(editor, heading![0], 0)).toBe(true);
    const moved = editor.state.doc.child(0);
    expect(moved.type.name).toBe("heading");
    expect(moved.attrs.level).toBe(2);
  });

  it("is ONE undo step — the whole point of one transaction rather than a delete and an insert", () => {
    const editor = makeTestEditor(DOC);
    const third = blocks(editor)[2];
    moveBlock(editor, third![0], 0);
    expect(text(editor)).toEqual(["three", "one", "two"]);
    editor.commands.undo();
    expect(text(editor)).toEqual(["one", "two", "three"]);
  });
});
