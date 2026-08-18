/**
 * The publish-time baker, and the claim it exists to keep: **a published page renders the same bytes
 * the editor renders.**
 *
 * The headline case is the first `describe` and it is the whole point of the file — for every
 * language the Select offers, a live editor's rendered `<pre>` is compared against the string
 * `highlightRichText` produces from the same stored document. They must be equal, not merely
 * equivalent, because they are two implementations of one flattening (`flattenHighlight` here, the
 * lowlight plugin's private `parseNodes` there) and a duplication takes a guard — the same posture
 * `sanitize.ts`'s copy of `CSS_COLOR` and `theme.css`'s retyping of `rule.ts` both hold. When Tiptap
 * next changes `parseNodes`, this is what fails, at the bump, instead of the two paths silently
 * drifting apart on a page nobody screenshots.
 *
 * The rest is what a baker gets wrong: baking twice, baking a block it does not understand, and
 * baking something the editor can no longer read back.
 */
import { afterEach, describe, expect, it } from "vitest";

import { highlightRichText } from "./bake";
import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { CODE_LANGUAGE_ORDER, CODE_LANGUAGES, type RichTextCodeLanguage } from "./tools";

/** The house registry (`image.test.ts`), not an inline `destroy()` on each test's last line: that
 *  line is skipped whenever an assertion above it throws, so the leak appears precisely when a test
 *  is already failing. A view that outlives its test keeps a live `DOMObserver` whose deferred flush
 *  throws `ReferenceError: document is not defined` under whichever file runs next. */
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

/** Text with something to colour in every language — a comment, a string and a keyword-ish token,
 *  since those are three different roles and a one-token snippet would prove almost nothing. */
const SNIPPETS: Record<RichTextCodeLanguage, string> = {
  plain: "Ship on Friday.",
  bash: '# deploy\npnpm release patch --push "next"',
  css: ".rule-y {\n  /* seam */\n  color: red;\n}",
  html: '<!-- nav -->\n<a href="/docs" class="link">Docs</a>',
  javascript: '// note\nexport const greeting = "hi";',
  json: '{ "name": "jenosize-ui", "private": true }',
  markdown: "# Title\n\nSome **bold** and a [link](/docs).",
  python: '"""docstring"""\nfrom pathlib import Path\n\nROLES = ("keyword", "string")',
  sql: "-- recent\nSELECT id, name FROM users WHERE active = 1;",
  tsx: '// note\nexport const Chip = () => <span className="chip">8</span>;',
  typescript: '// note\nexport const greeting: string = "hi";',
};

/** The stored shape our own serializer emits — `plain` carries no class at all. */
function storedDoc(language: RichTextCodeLanguage): string {
  const attr = CODE_LANGUAGES[language].attr;
  const body = SNIPPETS[language].replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return attr === null ? `<pre><code>${body}</code></pre>` : `<pre><code class="language-${attr}">${body}</code></pre>`;
}

/** What the EDITOR paints: the `<pre>`'s own markup, decorations included. */
function renderedByEditor(stored: string): string {
  const editor = makeTestEditor(stored);
  const html = editor.view.dom.querySelector("pre")?.outerHTML ?? "";
  return html;
}

describe("editor ↔ published parity", () => {
  it.each(CODE_LANGUAGE_ORDER)("renders %s identically in the editor and on a published page", (language) => {
    const stored = storedDoc(language);
    expect(highlightRichText(stored)).toBe(renderedByEditor(stored));
  });

  it("actually paints something for a real language — so the parity above is not two empties agreeing", () => {
    expect(highlightRichText(storedDoc("typescript"))).toContain('<span class="hljs-keyword">');
  });
});

describe("highlightRichText", () => {
  it("is idempotent — a pipeline that bakes twice does not double-wrap", () => {
    const once = highlightRichText(storedDoc("typescript"));
    expect(highlightRichText(once)).toBe(once);
  });

  it("leaves `plain` alone — no class in, no spans out", () => {
    const stored = storedDoc("plain");
    expect(highlightRichText(stored)).toBe(stored);
  });

  it("leaves a language it does not know alone, byte for byte", () => {
    const stored = '<pre><code class="language-go">package main</code></pre>';
    expect(highlightRichText(stored)).toBe(stored);
  });

  it("touches nothing outside a code block", () => {
    const stored = "<h2>Title</h2><p>Some <strong>prose</strong> and <code>inline</code>.</p>";
    expect(highlightRichText(stored)).toBe(stored);
  });

  it("bakes every block in a document, not just the first", () => {
    const stored = `${storedDoc("typescript")}<p>between</p>${storedDoc("sql")}`;
    const baked = highlightRichText(stored);
    expect(baked).toContain("<p>between</p>");
    expect(baked.split("<pre>")).toHaveLength(3); // two blocks ⇒ three fragments
    const [before, after] = baked.split("<p>between</p>", 2);
    expect(before).toContain('<span class="hljs-');
    expect(after).toContain('<span class="hljs-');
  });

  it("round-trips through the escaping — `<`, `>` and `&` survive as themselves", () => {
    const stored = '<pre><code class="language-html">&lt;a href="?a=1&amp;b=2"&gt;x&lt;/a&gt;</code></pre>';
    const baked = highlightRichText(stored);
    const editor = makeTestEditor(baked);
    expect(editor.getText()).toContain('<a href="?a=1&b=2">x</a>');
  });
});

describe("baked output is DERIVED — it is not a value, and this is what says so", () => {
  /**
   * **Baked HTML must never be fed back in as `value`/`content`, and here is the measured reason.**
   *
   * ProseMirror's document parser DROPS a whitespace-only text node that sits between element
   * siblings — a `\n` between two `<span>`s — and `preserveWhitespace: "full"` does NOT rescue it
   * (measured, both as the `content` option and via `setContent`). So a baked block read back as a
   * value loses every line break: `// note\nexport …` returns as `// noteexport …`.
   *
   * That is not a defect in the baker; it is why the pipeline is `sanitize → store → bake → render`
   * with the bake LAST and its output never written back. The test asserts the collapse rather than
   * wishing it away, so that anyone tempted to store baked HTML meets the reason first.
   *
   * **A real PASTE is unaffected**, and the difference is worth knowing: prosemirror-view's clipboard
   * parser handles `<pre>` specially, so pasting a baked code block from a published page into the
   * editor keeps its newlines and re-highlights live. Verified in Chromium rather than here — jsdom
   * has no `ClipboardEvent`, so the paste path is structurally untestable at this layer.
   */
  it("collapses when fed back as a VALUE — the reason the pipeline bakes last", () => {
    const editor = makeTestEditor(highlightRichText(storedDoc("typescript")));
    expect(editor.getText()).not.toContain("\n");
    expect(editor.getHTML()).not.toContain("hljs");
  });

  it("carries no `hljs` into the document either way — the spans are markup, never content", () => {
    const editor = makeTestEditor(highlightRichText(storedDoc("sql")));
    expect(editor.getHTML()).not.toContain("hljs");
  });
});
