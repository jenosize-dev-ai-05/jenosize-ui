/**
 * Indent a rich-text document's serialized HTML so a reader can see its STRUCTURE.
 *
 * `editor.getHTML()` emits one line — `<h2>Release notes</h2><p><strong>v2.1</strong> ships …` — and
 * one line is what the three raw `<pre>` dumps on the RichTextEditor page already showed. It is
 * honest but unreadable past about two blocks, so the `HTML` tab in `EditorPreview` runs it through
 * here first.
 *
 * **Parsed with `DOMParser`, not a regex.** A tokenizer has to get quoting right (an attribute value
 * may contain `>`), void elements right (`<br>` has no closing tag), and case-folding right; the
 * parser gets all three by construction, and it is available both in the browser and under vitest's
 * jsdom env, so the tests run against the same code path the page does.
 *
 * **The output is a RE-serialization, so it is not byte-identical to `value`.** Attribute quoting is
 * normalized and tag names are lower-cased. That is the same normalization `getHTML()` itself
 * applies (it serializes a ProseMirror doc through `DOMSerializer`), and the panel exists for
 * reading and copying rather than for diffing — but do not use this to compare two documents.
 */

/** Blocks get a line of their own and open an indent level. Anything not named here is INLINE and
 *  stays on its parent's line, because a line break inside a run of text is content. */
const BLOCK = new Set([
  "address",
  "blockquote",
  "div",
  "dd",
  "dl",
  "dt",
  "figcaption",
  "figure",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "li",
  "ol",
  "p",
  "pre",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "tr",
  "ul",
]);

/** No closing tag, so no children to indent either. */
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

const INDENT = "  ";

/** `<tag a="1" b>` — attributes in the order the parser saw them, values escaped as an attribute. */
function openTag(el: Element): string {
  let out = `<${el.localName}`;
  for (const attr of el.attributes) {
    out += ` ${attr.name}="${attr.value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`;
  }
  return `${out}>`;
}

function escapeText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Serialize a node and everything under it onto ONE line — the inline case. */
function inlineOf(node: Node): string {
  if (node.nodeType === 3 /* text */) return escapeText(node.nodeValue ?? "");
  if (node.nodeType === 8 /* comment */) return `<!--${node.nodeValue ?? ""}-->`;
  if (node.nodeType !== 1 /* element */) return "";
  const el = node as Element;
  if (VOID.has(el.localName)) return openTag(el);
  let out = openTag(el);
  for (const child of el.childNodes) out += inlineOf(child);
  return `${out}</${el.localName}>`;
}

function isBlock(node: Node): boolean {
  return node.nodeType === 1 && BLOCK.has((node as Element).localName);
}

/** Emit `node` at `depth`, pushing one string per LINE onto `lines`. */
function emit(node: Node, depth: number, lines: string[]): void {
  const pad = INDENT.repeat(depth);

  if (node.nodeType === 3 /* text */) {
    // A text node between blocks is whitespace the serializer never emitted; a text node beside
    // inline siblings is handled by `inlineOf` on the PARENT and never reaches here.
    const text = (node.nodeValue ?? "").trim();
    if (text) lines.push(pad + escapeText(text));
    return;
  }
  if (node.nodeType !== 1) {
    if (node.nodeType === 8) lines.push(`${pad}<!--${node.nodeValue ?? ""}-->`);
    return;
  }

  const el = node as Element;

  // `<pre>` verbatim, as ONE token. Its whitespace IS content — a code block's newlines and its
  // leading indentation are the thing the reader is looking at — so re-indenting it would corrupt
  // exactly the document the code-block story is about. The internal lines therefore sit at column
  // 0 rather than at `pad`, which is the correct answer, not a compromise.
  if (el.localName === "pre") {
    lines.push(pad + inlineOf(el));
    return;
  }

  if (VOID.has(el.localName)) {
    lines.push(pad + openTag(el));
    return;
  }

  // A block whose children are all inline is one line: `<p><strong>v2.1</strong> ships …</p>`.
  const children = [...el.childNodes];
  if (!children.some(isBlock)) {
    lines.push(pad + inlineOf(el));
    return;
  }

  lines.push(pad + openTag(el));
  for (const child of children) emit(child, depth + 1, lines);
  lines.push(`${pad}</${el.localName}>`);
}

/** Indent a serialized rich-text document. Returns `""` for an empty/whitespace-only input. */
export function formatHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const lines: string[] = [];
  for (const child of doc.body.childNodes) emit(child, 0, lines);
  return lines.join("\n");
}
