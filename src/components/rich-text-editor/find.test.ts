/**
 * Find & replace, against the real engine.
 *
 * The two assertions that would be missing from a naive suite are the ones this file leads with: that
 * a search leaves the DOCUMENT untouched (it is a decoration, and a mark-based implementation would
 * pass every "does it highlight" test while dirtying `value`), and that a match split by a mark is
 * still found (which a per-text-node search cannot do, and which is the shape any real document is
 * full of).
 */
import { afterEach, describe, expect, it } from "vitest";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { findMatches, readFindState, replaceAllMatches, replaceCurrent, setFindTerm, stepFindMatch } from "./find";

/**
 * Torn down by a registry, the shape `image.test.ts` documents — and here it is not merely tidiness.
 *
 * Every editor this file made used to be dropped on the floor, so their `EditorView`s outlived the
 * tests with live `DOMObserver`s. `prosemirror-view`'s observer arms a
 * `window.setTimeout(() => this.flush(), 20)` whenever it is holding mutation records, and a flush
 * that lands after vitest has torn the environment down throws an UNHANDLED
 * `ReferenceError: document is not defined` at `DOMObserver.flush` — which fails the run while every
 * test still reports as passed. It surfaced in roughly one folder run in six once the folder grew
 * enough files to shift the worker scheduling, and vitest named this file correctly: the views were
 * this file's.
 *
 * A `destroy()` on the last line of each test would not do: it is skipped whenever an assertion above
 * it throws, and a leaked view then outlives the failure that caused it.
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

describe("findMatches", () => {
  it("finds every occurrence, in document order", () => {
    const editor = makeTestEditor("<p>one two one</p>");
    const matches = findMatches(editor.state.doc, "one", false);
    expect(matches).toHaveLength(2);
    expect(matches[0]!.from).toBeLessThan(matches[1]!.from);
  });

  it("maps positions exactly — the matched range IS the matched word", () => {
    const editor = makeTestEditor("<p>hello world</p>");
    const match = findMatches(editor.state.doc, "world", false)[0]!;
    expect(editor.state.doc.textBetween(match.from, match.to)).toBe("world");
  });

  it("finds a word a MARK splits in two — the case a per-text-node search cannot see", () => {
    // `wo<strong>rd</strong>` is two text nodes; searching them separately finds neither "word".
    const editor = makeTestEditor("<p>a wo<strong>rd</strong> here</p>");
    const match = findMatches(editor.state.doc, "word", false)[0];
    expect(match).toBeDefined();
    expect(editor.state.doc.textBetween(match!.from, match!.to)).toBe("word");
  });

  it("searches every block, not just the first", () => {
    const editor = makeTestEditor("<p>alpha</p><h2>alpha</h2><ul><li>alpha</li></ul>");
    expect(findMatches(editor.state.doc, "alpha", false)).toHaveLength(3);
  });

  it("is case-insensitive by default and exact when asked", () => {
    const editor = makeTestEditor("<p>Cat cat CAT</p>");
    expect(findMatches(editor.state.doc, "cat", false)).toHaveLength(3);
    expect(findMatches(editor.state.doc, "cat", true)).toHaveLength(1);
  });

  it("does not report overlapping matches — a replace-all would corrupt what it just wrote", () => {
    const editor = makeTestEditor("<p>aaa</p>");
    expect(findMatches(editor.state.doc, "aa", false)).toHaveLength(1);
  });

  it("finds nothing for an empty term, which is what shows no highlight before anyone types", () => {
    const editor = makeTestEditor("<p>anything</p>");
    expect(findMatches(editor.state.doc, "", false)).toHaveLength(0);
  });
});

describe("the search never touches the document", () => {
  it("leaves `value` byte-identical", () => {
    const editor = makeTestEditor("<p>one two one</p>");
    const before = editor.getHTML();
    setFindTerm(editor, "one", false);
    stepFindMatch(editor, 1);
    expect(editor.getHTML()).toBe(before);
  });

  it("leaves the undo history alone — nothing to undo after a search", () => {
    const editor = makeTestEditor("<p>one two one</p>");
    setFindTerm(editor, "one", false);
    expect(editor.can().undo()).toBe(false);
  });
});

describe("stepFindMatch", () => {
  it("walks forward and wraps at the end rather than stopping", () => {
    const editor = makeTestEditor("<p>x x x</p>");
    setFindTerm(editor, "x", false);
    expect(readFindState(editor).index).toBe(0);
    stepFindMatch(editor, 1);
    expect(readFindState(editor).index).toBe(1);
    stepFindMatch(editor, 1);
    stepFindMatch(editor, 1);
    expect(readFindState(editor).index).toBe(0);
  });

  it("wraps backwards too", () => {
    const editor = makeTestEditor("<p>x x x</p>");
    setFindTerm(editor, "x", false);
    stepFindMatch(editor, -1);
    expect(readFindState(editor).index).toBe(2);
  });

  it("selects the match, which is what scrolls it into view", () => {
    const editor = makeTestEditor("<p>alpha beta</p>");
    setFindTerm(editor, "beta", false);
    stepFindMatch(editor, 0);
    const { from, to } = editor.state.selection;
    expect(editor.state.doc.textBetween(from, to)).toBe("beta");
  });

  it("does nothing at all with no matches", () => {
    const editor = makeTestEditor("<p>alpha</p>");
    setFindTerm(editor, "zzz", false);
    stepFindMatch(editor, 1);
    expect(readFindState(editor).index).toBe(0);
  });
});

describe("replaceCurrent", () => {
  it("replaces only the current match", () => {
    const editor = makeTestEditor("<p>cat cat</p>");
    setFindTerm(editor, "cat", false);
    replaceCurrent(editor, "dog");
    expect(editor.getText()).toBe("dog cat");
  });

  it("inserts the replacement as TEXT, never as markup", () => {
    const editor = makeTestEditor("<p>cat</p>");
    setFindTerm(editor, "cat", false);
    replaceCurrent(editor, "<b>dog</b>");
    expect(editor.getText()).toBe("<b>dog</b>");
    expect(editor.getHTML()).not.toContain("<b>");
  });

  it("re-finds after the edit, so the count reflects what is left", () => {
    const editor = makeTestEditor("<p>cat cat cat</p>");
    setFindTerm(editor, "cat", false);
    replaceCurrent(editor, "dog");
    expect(readFindState(editor).matches).toHaveLength(2);
  });
});

describe("replaceAllMatches", () => {
  it("replaces every match", () => {
    const editor = makeTestEditor("<p>cat</p><p>a cat and a cat</p>");
    setFindTerm(editor, "cat", false);
    replaceAllMatches(editor, "dog");
    expect(editor.getText()).toContain("a dog and a dog");
    expect(editor.getText()).not.toContain("cat");
  });

  it("is correct when the replacement is a DIFFERENT length — the reason it runs backwards", () => {
    // Forwards, the first replacement shifts every later position and the second lands mid-word.
    const editor = makeTestEditor("<p>ab ab ab</p>");
    setFindTerm(editor, "ab", false);
    replaceAllMatches(editor, "xyz");
    expect(editor.getText()).toBe("xyz xyz xyz");
  });

  it("is ONE undo step, not one per match", () => {
    const editor = makeTestEditor("<p>cat cat cat</p>");
    const before = editor.getText();
    setFindTerm(editor, "cat", false);
    replaceAllMatches(editor, "dog");
    editor.commands.undo();
    expect(editor.getText()).toBe(before);
  });

  it("keeps the marks around a replaced word rather than flattening the paragraph", () => {
    const editor = makeTestEditor("<p><strong>cat</strong> plain</p>");
    setFindTerm(editor, "plain", false);
    replaceAllMatches(editor, "simple");
    expect(editor.getHTML()).toContain("<strong>cat</strong>");
  });

  it("does nothing with no matches", () => {
    const editor = makeTestEditor("<p>alpha</p>");
    setFindTerm(editor, "zzz", false);
    replaceAllMatches(editor, "beta");
    expect(editor.getText()).toBe("alpha");
  });
});
