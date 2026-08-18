/**
 * `highlightRichText` — bake the editor's syntax paint INTO a stored document, so a published page
 * renders exactly what the editor renders.
 *
 * ── Why this exists at all ────────────────────────────────────────────────────────────────────────
 *
 * Highlighting in the editor is a ProseMirror **decoration** — a view artefact. That is what keeps
 * `value` byte-identical and the sanitizer untouched (see `engine.ts`), and it is also its limit:
 * `RichTextContent`, an Astro page or a Go template render the stored string with no editor view, so
 * a code block there paints flat. Nothing static can fix that, because highlighting requires PARSING
 * the code; a stylesheet cannot do it. So the spans have to exist in the HTML, and something has to
 * put them there. This is that something, and it runs **once, at publish**, not on every keystroke.
 *
 * ── The byte-for-byte claim, and why it holds ─────────────────────────────────────────────────────
 *
 * The lowlight plugin flattens hljs's nested tree into a linear, non-overlapping run list and emits
 * one `Decoration.inline` per classed run — so the editor's `<pre>` is a flat sequence of
 * `<span class="…">` and bare text, never nested. This function walks the SAME list (through
 * `flattenHighlight`, a clone of the plugin's own `parseNodes`) from the SAME `codeHighlighter`, and
 * writes it as markup. Identical input, identical algorithm, identical output — `bake.test.ts`
 * asserts exactly that, per language, by comparing a live editor's rendered `<pre>` against this
 * function's string.
 *
 * ── Where it goes in a pipeline, which is the one thing to get right ──────────────────────────────
 *
 * **AFTER sanitizing, never before:** `sanitizeRichText` allows `class` only on `pre`/`code` and only
 * matching `language-*`, so a baked document handed back to it comes out plain again. The order is
 * `editor → sanitizeRichText → store → highlightRichText → render`. Baking last is also what keeps
 * the sanitizer's allowlist as narrow as it is today — widening it to accept `hljs-*` on `span` would
 * be permanent, and buys nothing.
 *
 * **The stored document stays the source of truth, and baked output is NOT a value.** Feeding it back
 * as `value`/`content` loses every line break, measured: ProseMirror's document parser drops a
 * whitespace-only text node sitting between element siblings — the `\n` between two `<span>`s — and
 * `preserveWhitespace: "full"` does not rescue it. `bake.test.ts` asserts that collapse rather than
 * wishing it away, so the rule meets anyone tempted to store the output.
 *
 * A real **paste** is a different code path and is unaffected: prosemirror-view's clipboard parser
 * handles `<pre>` specially, so copying a baked code block off a published page and pasting it into
 * the editor keeps its newlines and re-highlights live. Verified in Chromium, because jsdom has no
 * `ClipboardEvent` and cannot reach that path at all. Worth stating explicitly — it is the difference
 * between "do not store this" (true) and "do not let users copy this" (false).
 *
 * ── What it deliberately does NOT touch ───────────────────────────────────────────────────────────
 *
 * Only `<pre><code class="language-X">…</code></pre>` in exactly the shape this library's own
 * serializer emits, whose content is plain escaped text by schema. A block with no language, a
 * language we do not highlight (`language-go`), and anything already carrying `hljs-` spans are all
 * left untouched — the last one is what makes baking idempotent, so a pipeline that runs twice does
 * not double-wrap.
 */
import { highlightRuns } from "./highlighter";

/** The block shape our serializer emits. `[\s\S]*?` is lazy so two blocks never merge into one, and
 *  the content is text-only by schema, so there is no nested-tag case to parse. */
const CODE_BLOCK = /<pre><code class="language-([\w-]+)">([\S\s]*?)<\/code><\/pre>/g;

/** Already baked — the guard that makes a second run a no-op rather than a double wrap. */
const ALREADY_BAKED = /<span class="hljs-/;

/** Decode the four entities a text node can carry. `&amp;` LAST, or `&amp;lt;` would decode twice. */
function decodeText(html: string): string {
  return html.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");
}

/** Re-encode for a text position. Exactly what a DOM `innerHTML` emits, which is what the
 *  editor-vs-baked comparison in `bake.test.ts` measures against. */
function encodeText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/**
 * Bake syntax highlighting into every code block of a stored document.
 *
 * @param html - a document as produced by `<RichTextEditor>`'s `onChange` (ideally already through
 *   `sanitizeRichText`).
 * @returns the same document with `<span class="hljs-…">` runs inside its highlightable code blocks.
 *   Every other byte is unchanged, and a document with no code block comes back identical.
 */
export function highlightRichText(html: string): string {
  return html.replaceAll(CODE_BLOCK, (whole, language: string, body: string) => {
    if (ALREADY_BAKED.test(body)) return whole;
    const runs = highlightRuns(language, decodeText(body));
    if (runs === null) return whole;
    const painted = runs
      .map((run) => (run.classes.length > 0 ? `<span class="${run.classes.join(" ")}">${encodeText(run.text)}</span>` : encodeText(run.text)))
      .join("");
    return `<pre><code class="language-${language}">${painted}</code></pre>`;
  });
}
