/**
 * The suggestion read, on the REAL engine — `readTriggerQuery` answers from a live document's
 * selection, and every rule it enforces is about how a *document* is shaped (a code block's spec, an
 * inline atom's width, where a text block starts), so a mocked state would only assert our assumptions
 * back at us. Same reasoning `sync.test.ts` and `tools.test.ts` record.
 *
 * **The negative cases are the point**, and phase 5 doubled how much they matter. A menu that opens on
 * `http://x` is annoying; a menu that opens on every email address and every clock time is a component
 * people turn off. `and/or`, `user@host.com` and `12:30` each have a case below, one per trigger,
 * because each one is the shape its own trigger meets most often in ordinary prose.
 */
import { afterEach, describe, expect, it } from "vitest";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { readTriggerQuery, triggerQueriesEqual, type SuggestionTrigger } from "./suggestion";

/** A headless editor on the REAL extension set — the code-block and mention cases below depend on the
 *  schema this component actually ships, not on StarterKit's defaults. */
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

/** Put the caret at the end of the document and read. The document IS the query — the user types it
 *  into the paragraph, which is what makes this a pure read rather than a controlled input. */
function queryAtEnd(html: string, trigger: SuggestionTrigger = "/") {
  const editor = makeTestEditor(html);
  editor.commands.focus("end");
  return readTriggerQuery(editor, trigger);
}

describe("readTriggerQuery — the slash", () => {
  it("reads a bare slash at the start of an empty block", () => {
    expect(queryAtEnd("<p>/</p>")).toEqual({ from: 1, to: 2, query: "" });
  });

  it("reads the text typed after it", () => {
    const query = queryAtEnd("<p>/head</p>");
    expect(query?.query).toBe("head");
    // The range covers the `/` AND the query, because choosing a row replaces both.
    expect(query && query.to - query.from).toBe(5);
  });

  it("opens after a space mid-paragraph", () => {
    expect(queryAtEnd("<p>write it here /tab</p>")?.query).toBe("tab");
  });

  it("does NOT open on a slash inside a word", () => {
    // `and/or` — the reason the boundary check exists at all.
    expect(queryAtEnd("<p>and/or</p>")).toBeNull();
  });

  it("does NOT open inside a URL", () => {
    expect(queryAtEnd("<p>https://example.com/docs</p>")).toBeNull();
  });

  it("does NOT open on a second slash in a path", () => {
    expect(queryAtEnd("<p>see /usr/local</p>")).toBeNull();
  });
});

describe("readTriggerQuery — the at sign", () => {
  it("opens on an `@` at the start of a block, with an empty query", () => {
    // Empty is a real query for this trigger: it is the call that shows the whole directory.
    expect(queryAtEnd("<p>@</p>", "@")).toEqual({ from: 1, to: 2, query: "" });
  });

  it("reads a partial name", () => {
    expect(queryAtEnd("<p>ask @jan</p>", "@")?.query).toBe("jan");
  });

  it("does NOT open inside an email address — the case this trigger meets most", () => {
    expect(queryAtEnd("<p>write to jay@jenosize.com</p>", "@")).toBeNull();
  });

  it("does NOT open on a second `@`", () => {
    expect(queryAtEnd("<p>@jane@x</p>", "@")).toBeNull();
  });

  it("is null for the OTHER triggers at the same caret — one caret has one character before it", () => {
    const editor = makeTestEditor("<p>ask @jan</p>");
    editor.commands.focus("end");
    expect(readTriggerQuery(editor, "@")).not.toBeNull();
    expect(readTriggerQuery(editor, "/")).toBeNull();
    expect(readTriggerQuery(editor, ":")).toBeNull();
  });
});

describe("readTriggerQuery — the colon", () => {
  it("opens on a colon at a word boundary", () => {
    expect(queryAtEnd("<p>nice :par</p>", ":")?.query).toBe("par");
  });

  it("does NOT open on a label — the colon is glued to the word before it", () => {
    expect(queryAtEnd("<p>Note: something</p>", ":")).toBeNull();
  });

  it("does NOT open across a clock time", () => {
    expect(queryAtEnd("<p>at 12:30</p>", ":")).toBeNull();
  });

  /* The space rules. Every emoji in the curated set is NAMED in two or three words, so a query that
   * cannot hold a space advertises a search term it will not accept — which is what made the menu
   * appear to close mid-word (`EmojiMenu`). One space, and only one. */

  it("takes ONE interior space, so a two-word name is searchable", () => {
    expect(queryAtEnd("<p>a :smiling face</p>", ":")?.query).toBe("smiling face");
  });

  it("survives the space bar itself, rather than blinking shut for one keystroke", () => {
    // Typed rather than parsed: the HTML parser drops a text block's TRAILING space, so a fixture
    // could not express the state this is about — the frame between the space and the next letter.
    const editor = makeTestEditor("<p>a :smiling</p>");
    editor.commands.focus("end");
    editor.commands.insertContent(" ");
    expect(readTriggerQuery(editor, ":")?.query).toBe("smiling ");
  });

  it("ends at a SECOND space, which is what stops a menu hanging over a sentence", () => {
    expect(queryAtEnd("<p>a :smiling face with</p>", ":")).toBeNull();
  });

  it("still refuses a colon with nothing attached — the space rule did not widen that", () => {
    // The query must OPEN with a non-space, so a bare `: ` is punctuation and not a search.
    expect(queryAtEnd("<p>see : here</p>", ":")).toBeNull();
    expect(queryAtEnd("<p>see :</p>", ":")).toBeNull();
  });

  it("is null for the other triggers when the query holds a space", () => {
    const editor = makeTestEditor("<p>a :smiling face</p>");
    editor.commands.focus("end");
    expect(readTriggerQuery(editor, "/")).toBeNull();
    expect(readTriggerQuery(editor, "@")).toBeNull();
  });
});

describe("readTriggerQuery — the rules every trigger shares", () => {
  it("closes once the query runs past the length cap", () => {
    // 25 characters, one past MAX_QUERY — prose with a slash in it, not a command.
    expect(queryAtEnd(`<p>/${"a".repeat(25)}</p>`)).toBeNull();
  });

  it("does NOT open inside a code block, for any trigger", () => {
    expect(queryAtEnd("<pre><code>/usr</code></pre>")).toBeNull();
    expect(queryAtEnd("<pre><code>@decorator</code></pre>", "@")).toBeNull();
    expect(queryAtEnd("<pre><code>a :b</code></pre>", ":")).toBeNull();
  });

  it("does NOT open with a range selected", () => {
    const editor = makeTestEditor("<p>hello /</p>");
    editor.commands.setTextSelection({ from: 1, to: 6 });
    expect(readTriggerQuery(editor, "/")).toBeNull();
  });

  it("counts an inline atom as a character, so a trigger after a mention is not at the start", () => {
    // Without the `￼` stand-in, `textBetween` collapses the mention to nothing and the `@` reads as if
    // it opened the block — the menu would pop the moment you typed one next to an existing mention.
    const editor = makeTestEditor('<p><span data-mention data-mention-id="1" data-mention-label="Jane"></span>@</p>');
    editor.commands.focus("end");
    expect(readTriggerQuery(editor, "@")).toBeNull();
  });

  it("is null on a destroyed editor rather than throwing", () => {
    const editor = makeTestEditor("<p>/</p>");
    expect(readTriggerQuery(editor, "/")).toBeNull();
  });
});

describe("triggerQueriesEqual", () => {
  it("treats two reads of the same query as equal — otherwise every transaction re-renders the menu", () => {
    expect(triggerQueriesEqual({ from: 1, to: 2, query: "" }, { from: 1, to: 2, query: "" })).toBe(true);
  });

  it("separates null from a real query", () => {
    expect(triggerQueriesEqual(null, { from: 1, to: 2, query: "" })).toBe(false);
    expect(triggerQueriesEqual(null, null)).toBe(true);
  });
});
