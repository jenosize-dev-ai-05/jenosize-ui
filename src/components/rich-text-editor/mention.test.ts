/**
 * The mention node, against the real schema.
 *
 * The assertions that matter are all about the ROUND TRIP, because a mention's whole job is to survive
 * one: an app stores `value`, hands it back later, and the id it looks the person up by has to still be
 * there. A node that renders correctly and parses back empty looks perfect in a demo and loses data in
 * production — which is the same shape as the echo-ring defect this initiative already recorded.
 */
import { afterEach, describe, expect, it } from "vitest";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { insertMention, MENTION_ID_ATTRIBUTE } from "./mention";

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

function makeTestEditor(content = "<p></p>"): Editor {
  const editor = new Editor({ extensions: buildExtensions({ placeholder: undefined, editable: true, maxLength: undefined }), content });
  live.push(editor);
  return editor;
}

const STORED = '<p>ask <span data-mention data-mention-id="u_7" data-mention-label="Jane Doe">@Jane Doe</span> about it</p>';

describe("the mention node", () => {
  it("parses a stored mention back with its id and label intact", () => {
    const editor = makeTestEditor(STORED);
    const html = editor.getHTML();
    expect(html).toContain(`${MENTION_ID_ATTRIBUTE}="u_7"`);
    expect(html).toContain('data-mention-label="Jane Doe"');
  });

  it("round-trips: parse then serialize is stable", () => {
    const once = makeTestEditor(STORED).getHTML();
    const twice = makeTestEditor(once).getHTML();
    expect(twice).toBe(once);
  });

  it("parses back even with NO `mentions` function anywhere — the node is always in the schema", () => {
    // The read-only case: an app rendering a stored document passes no source, and the mention must
    // still be a mention rather than being dropped as an unknown node.
    expect(makeTestEditor(STORED).getHTML()).toContain("data-mention");
  });

  it("renders the `@` into the text itself, so a document is legible without our stylesheet", () => {
    expect(makeTestEditor(STORED).getText()).toBe("ask @Jane Doe about it");
  });

  it("is an atom — the label cannot be edited into something the id no longer matches", () => {
    const editor = makeTestEditor(STORED);
    const type = editor.schema.nodes.mention;
    expect(type?.isAtom).toBe(true);
    expect(type?.isInline).toBe(true);
  });

  it("survives a paste through the cleanup, which strips classes but keeps `data-*`", () => {
    const editor = makeTestEditor(`<p><span class="mention-chip" data-mention data-mention-id="u_1" data-mention-label="Ann"></span></p>`);
    expect(editor.getHTML()).toContain('data-mention-id="u_1"');
  });
});

describe("insertMention", () => {
  it("inserts the node and a trailing space, so the caret leaves the atom", () => {
    const editor = makeTestEditor("<p></p>");
    editor.commands.focus("end");
    insertMention(editor, { id: "u_9", label: "Kim" });
    expect(editor.getHTML()).toContain('data-mention-id="u_9"');
    expect(editor.getText()).toBe("@Kim ");
  });

  it("stores only what the document needs — `hint` and `leading` are menu-only", () => {
    const editor = makeTestEditor("<p></p>");
    editor.commands.focus("end");
    insertMention(editor, { id: "u_2", label: "Lee", hint: "@lee · Design" });
    expect(editor.getHTML()).not.toContain("Design");
  });
});
