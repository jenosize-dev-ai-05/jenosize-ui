/**
 * `clearFormat`, as assertions — on the REAL engine, for the same reason `sync.test.ts` builds one:
 * every case here turns on Tiptap behaviour (which marks `unsetAllMarks` considers clearable, what
 * an empty selection makes it skip, how `clearNodes` maps positions), so a mock would only assert
 * our assumptions back at us.
 *
 * The link cases are the point. Tiptap's Link declares no `clearable: false`, so it clears with
 * every other mark — the opposite of Google Docs and Word, and therefore the thing most likely to
 * be "fixed" by someone who never read the decision in `tools.ts`.
 */
import { afterEach, describe, expect, it } from "vitest";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { CODE_LANGUAGES, readCodeLanguage, TOOL_REGISTRY } from "./tools";

/** A headless editor on the REAL extension set — `buildExtensions`, not a bare StarterKit, because
 *  our `link` options (protocols, `openOnClick`, autolink) are part of what is being asserted. */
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

const clearFormat = (editor: Editor) => TOOL_REGISTRY.clearFormat.run(editor);

/** Run a tool exactly the way the toolbar does — through the registry, never by calling the command
 *  directly, so the test exercises the table the component actually reads. */
const run = (editor: Editor, id: keyof typeof TOOL_REGISTRY) => TOOL_REGISTRY[id].run(editor);

describe("clearFormat", () => {
  it("drops the link mark along with the rest of the formatting", () => {
    const editor = makeTestEditor('<p>go to <a href="https://x.com"><strong>the site</strong></a> now</p>');
    editor.commands.selectAll();

    clearFormat(editor);

    expect(editor.getHTML()).toBe("<p>go to the site now</p>");
  });

  it("keeps the text when it drops the href", () => {
    const editor = makeTestEditor('<p><a href="https://x.com">read the docs</a></p>');
    editor.commands.selectAll();

    clearFormat(editor);

    expect(editor.getText()).toBe("read the docs");
    expect(editor.isActive("link")).toBe(false);
  });

  it("splits a link when only its middle is selected — the two ends keep their href", () => {
    const editor = makeTestEditor('<p><a href="https://x.com">abcdefgh</a></p>');
    editor.commands.setTextSelection({ from: 3, to: 7 });

    clearFormat(editor);

    const html = editor.getHTML();
    expect(html).toContain(">ab</a>cdef<a");
    expect(html.match(/<a /g)).toHaveLength(2);
  });

  it("does not re-autolink a bare URL it just unlinked", () => {
    // `autolink: true` is on, and the cleared text is a valid URL — but a mark step produces no
    // changed range, so the autolink plugin has nothing to act on. Asserted rather than assumed:
    // a link that reappears the instant you clear it is a button that looks broken.
    const editor = makeTestEditor('<p><a href="https://x.com">https://x.com</a> </p>');
    editor.commands.selectAll();

    clearFormat(editor);

    expect(editor.getHTML()).not.toContain("<a ");
  });

  describe("with no selection", () => {
    it("clears the WHOLE block the caret sits in — marks included, not just the block type", () => {
      const editor = makeTestEditor('<h2>title <a href="https://x.com"><em>link</em></a></h2>');
      editor.commands.setTextSelection(9); // inside "link"

      clearFormat(editor);

      expect(editor.getHTML()).toContain("<p>title link</p>");
      expect(editor.getHTML()).not.toContain("<a ");
      expect(editor.getHTML()).not.toContain("<em>");
    });

    it("leaves the caret at the same offset in the block", () => {
      const editor = makeTestEditor("<h2>title link</h2>");
      editor.commands.setTextSelection(9);

      clearFormat(editor);

      const { $from, empty } = editor.state.selection;
      expect(empty).toBe(true);
      expect($from.pos - $from.start()).toBe(8);
    });

    it("survives being lifted out of a list, where every position after the block moves", () => {
      const editor = makeTestEditor("<ul><li><p><strong>item</strong></p></li></ul>");
      editor.commands.setTextSelection(5); // inside "item"

      clearFormat(editor);

      expect(editor.getHTML()).toContain("<p>item</p>");
      expect(editor.getHTML()).not.toContain("<ul>");
      expect(editor.state.selection.empty).toBe(true);
      expect(editor.state.selection.$from.parent.textContent).toBe("item");
    });

    it("leaves the other blocks alone", () => {
      const editor = makeTestEditor("<h2>first</h2><h2>second</h2>");
      editor.commands.setTextSelection(3); // inside "first"

      clearFormat(editor);

      expect(editor.getHTML()).toContain("<p>first</p>");
      expect(editor.getHTML()).toContain("<h2>second</h2>");
    });
  });
});

/**
 * Phase 3's tools, on the same real engine.
 *
 * These are the claims that would otherwise rest on the extension's documentation: that the schema
 * knows the node at all, that a command reaches it, and — for the two scripts — that a rule the schema
 * does NOT enforce is enforced by us.
 */
describe("Tier 2 tools", () => {
  it("superscript and subscript exclude each other, which the SCHEMA does not do", () => {
    const editor = makeTestEditor("<p>x2</p>");
    editor.commands.setTextSelection({ from: 2, to: 3 });

    run(editor, "superscript");
    expect(editor.getHTML()).toContain("<sup>2</sup>");

    // The pair is the point: neither mark declares `excludes` upstream, so without the `unsetX` in
    // each `run` the character would carry BOTH and render as a superscript inside a subscript.
    run(editor, "subscript");
    const html = editor.getHTML();
    expect(html).toContain("<sub>2</sub>");
    expect(html).not.toContain("<sup>");
    expect(editor.isActive("superscript")).toBe(false);
  });

  it("inserts a task list whose items are real checkboxes", () => {
    const editor = makeTestEditor("<p>ship it</p>");
    editor.commands.setTextSelection(3);

    run(editor, "taskList");

    const html = editor.getHTML();
    // Prove the node parsed before asserting anything about it — an empty document would pass a bare
    // "does not contain <ul>" assertion vacuously.
    expect(html).toContain('data-type="taskList"');
    expect(html).toContain('data-checked="false"');
    expect(editor.getText()).toContain("ship it");
  });

  it("writes alignment onto the block, and exactly one align tool reads active", () => {
    const editor = makeTestEditor("<p>centred</p>");
    editor.commands.setTextSelection(3);

    run(editor, "alignCenter");

    expect(editor.getHTML()).toContain("text-align: center");
    expect(TOOL_REGISTRY.alignCenter.isActive(editor)).toBe(true);
    expect(TOOL_REGISTRY.alignLeft.isActive(editor)).toBe(false);
    expect(TOOL_REGISTRY.alignRight.isActive(editor)).toBe(false);
    expect(TOOL_REGISTRY.alignJustify.isActive(editor)).toBe(false);
  });

  it("reads an UNALIGNED block as left — the attribute is absent, so four bare `isActive`s would light none", () => {
    const editor = makeTestEditor("<p>plain</p>");
    editor.commands.setTextSelection(3);

    // `TextAlign`'s `defaultAlignment` is null at 3.30.1, so this is genuinely `isActive({textAlign:
    // "left"}) === false` under the hood. `activeAlignment` is what makes the question have an answer.
    expect(editor.isActive({ textAlign: "left" })).toBe(false);
    expect(TOOL_REGISTRY.alignLeft.isActive(editor)).toBe(true);
  });

  it("pressing left UNSETS rather than writing `text-align: left` into the document", () => {
    const editor = makeTestEditor("<p>plain</p>");
    editor.commands.setTextSelection(3);

    run(editor, "alignCenter");
    expect(editor.getHTML()).toContain("text-align");

    run(editor, "alignLeft");

    // The whole point: returning to the resting state leaves the HTML as it started, rather than
    // stamping a style attribute onto a block that was already rendering left.
    expect(editor.getHTML()).toBe("<p>plain</p>");
    expect(TOOL_REGISTRY.alignLeft.isActive(editor)).toBe(true);
  });

  it("inserts a horizontal rule as a real node", () => {
    const editor = makeTestEditor("<p>above</p>");
    editor.commands.setTextSelection(3);

    run(editor, "hr");

    expect(editor.getHTML()).toContain("<hr>");
  });

  describe("code block language", () => {
    it("round-trips through the `language-` class every renderer already reads", () => {
      const editor = makeTestEditor("<p>const x = 1</p>");
      editor.commands.setTextSelection(3);
      run(editor, "codeBlock");

      editor.commands.updateAttributes("codeBlock", { language: CODE_LANGUAGES.typescript.attr });

      expect(editor.getHTML()).toContain('class="language-typescript"');
      expect(readCodeLanguage(editor)).toBe("typescript");
      // And the pick PAINTS — asserted through the toolbar's own path, because for a long time this
      // Select wrote an attribute nothing rendered and all eleven members looked identical. The rest
      // of the highlighting contract is `highlight.test.ts`.
      expect(editor.view.dom.querySelectorAll(".hljs-keyword").length).toBeGreaterThan(0);
    });

    it("`plain` writes NO language class — it is the node's own attribute default", () => {
      const editor = makeTestEditor('<pre><code class="language-typescript">const x = 1</code></pre>');
      editor.commands.setTextSelection(3);
      expect(readCodeLanguage(editor)).toBe("typescript");

      editor.commands.updateAttributes("codeBlock", { language: CODE_LANGUAGES.plain.attr });

      expect(editor.getHTML()).not.toContain("language-");
      expect(editor.getText()).toContain("const x = 1");
    });

    it("reads a language the union does not name as `plain`, and leaves the document alone", () => {
      // A document authored elsewhere can carry `language-go`. The Select has no option for it, so it
      // shows `plain` — but nothing REWRITES the attribute to make the control look right, because
      // that would edit the caller's document to suit our chrome.
      const editor = makeTestEditor('<pre><code class="language-go">package main</code></pre>');
      editor.commands.setTextSelection(3);

      expect(readCodeLanguage(editor)).toBe("plain");
      expect(editor.getHTML()).toContain('class="language-go"');
    });

    it("is unavailable outside a code block, and available inside one", () => {
      const editor = makeTestEditor("<p>prose</p>");
      editor.commands.setTextSelection(3);
      expect(TOOL_REGISTRY.codeLanguage.isDisabled?.(editor)).toBe(true);

      run(editor, "codeBlock");
      expect(TOOL_REGISTRY.codeLanguage.isDisabled?.(editor)).toBe(false);
    });
  });

  describe("table", () => {
    it("inserts one, with a header row", () => {
      const editor = makeTestEditor("<p></p>");
      editor.commands.insertTable({ rows: 3, cols: 2, withHeaderRow: true });

      const html = editor.getHTML();
      // `<table` without the closing bracket: the node serializes with a `style="min-width: …"` from
      // its `<colgroup>` sizing even with `resizable: false`.
      expect(html).toContain("<table");
      expect(html.match(/<tr>/g)).toHaveLength(3);
      expect(html.match(/<th /g)).toHaveLength(2);
      expect(TOOL_REGISTRY.table.isActive(editor)).toBe(true);
    });

    it("reports which ops are available — merge needs more than one cell", () => {
      const editor = makeTestEditor("<p></p>");
      editor.commands.insertTable({ rows: 2, cols: 2, withHeaderRow: false });

      // The caret lands in the first cell, so there is one cell selected and nothing to merge WITH.
      // This is what the popover's disabled state reads, and why it is not just decoration.
      expect(editor.can().mergeCells()).toBe(false);
      expect(editor.can().addRowAfter()).toBe(true);
      expect(editor.can().deleteTable()).toBe(true);
    });

    it("`can()` LIES about deleting the last row or column — the engine refuses, and says it would not", () => {
      const editor = makeTestEditor("<p></p>");
      editor.commands.insertTable({ rows: 1, cols: 1, withHeaderRow: false });

      // prosemirror-tables puts its "would this empty the table" guard inside `if (dispatch)`, and
      // Tiptap's `can()` runs every command with `dispatch: undefined` — so the guard never runs.
      expect(editor.can().deleteColumn()).toBe(true);
      expect(editor.can().deleteRow()).toBe(true);

      // …and the command itself does nothing. This is the pair that made a live-looking button inert
      // in the browser, which is why `TablePopover` corrects `can()` with the table's real shape.
      editor.commands.deleteColumn();
      editor.commands.deleteRow();
      expect(editor.getHTML()).toContain("<table");
    });

    it("`isActive` is false once the caret leaves the table — the popover's mode switch", () => {
      const editor = makeTestEditor("<p>before</p>");
      editor.commands.setTextSelection(3);
      editor.commands.insertTable({ rows: 2, cols: 2, withHeaderRow: false });
      expect(TOOL_REGISTRY.table.isActive(editor)).toBe(true);

      editor.commands.setTextSelection(2);
      expect(TOOL_REGISTRY.table.isActive(editor)).toBe(false);
    });
  });

  it("inserts an image with an explicit alt, including an empty one", () => {
    const editor = makeTestEditor("<p></p>");

    editor.commands.setImage({ src: "https://example.com/a.png", alt: "" });

    const html = editor.getHTML();
    expect(html).toContain('src="https://example.com/a.png"');
    // `alt=""` is a claim (decorative); a MISSING alt is an unanswered question that assistive tech
    // fills in by reading the file name out loud.
    expect(html).toContain('alt=""');
  });

  it("drops a base64 image rather than inlining a megabyte into `value`", () => {
    const editor = makeTestEditor(
      '<p>text</p><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==">'
    );

    expect(editor.getText()).toContain("text");
    expect(editor.getHTML()).not.toContain("data:image");
  });
});
