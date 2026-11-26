import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { createLowlight } from 'lowlight';

// src/components/rich-text-editor/highlighter.ts
var lowlight = createLowlight({
  bash,
  css,
  javascript,
  json,
  markdown,
  python,
  sql,
  typescript,
  xml
});
var codeHighlighter = {
  ...lowlight,
  /** No guessing — see the block above. An empty root is "highlight nothing", which is what both
   *  `plain` and an unrecognised `language-*` must render as. */
  highlightAuto: () => ({ type: "root", children: [] })
};
function flattenHighlight(nodes, inherited = []) {
  return nodes.flatMap((node) => {
    const element = node;
    const classes = [...inherited, ...element.properties?.className ?? []];
    if (element.children) return flattenHighlight(element.children, classes);
    return [{ text: element.value ?? "", classes }];
  });
}
function highlightRuns(language, code) {
  if (!codeHighlighter.registered(language)) return null;
  const tree = codeHighlighter.highlight(language, code);
  return flattenHighlight(tree.children ?? []);
}

// src/components/rich-text-editor/bake.ts
var CODE_BLOCK = /<pre><code class="language-([\w-]+)">([\S\s]*?)<\/code><\/pre>/g;
var ALREADY_BAKED = /<span class="hljs-/;
function decodeText(html) {
  return html.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");
}
function encodeText(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function highlightRichText(html) {
  return html.replaceAll(CODE_BLOCK, (whole, language, body) => {
    if (ALREADY_BAKED.test(body)) return whole;
    const runs = highlightRuns(language, decodeText(body));
    if (runs === null) return whole;
    const painted = runs.map((run) => run.classes.length > 0 ? `<span class="${run.classes.join(" ")}">${encodeText(run.text)}</span>` : encodeText(run.text)).join("");
    return `<pre><code class="language-${language}">${painted}</code></pre>`;
  });
}

export { highlightRichText };
//# sourceMappingURL=rich-text-highlight.js.map
//# sourceMappingURL=rich-text-highlight.js.map