/**
 * `RichTextContent` + `sanitizeRichText` — the phase 7 renderer.
 *
 * **The load-bearing test in this file is the `renderToString` pair.** It is the whole justification
 * for the component existing: the editor paints nothing on the server (asserted in
 * `RichTextEditor.test.tsx` § "server rendering"), and this does. If someone later "fixes" the editor
 * by flipping `immediatelyRender`, that test fails rather than this one — which is the right way
 * round, because the flip is the thing that must not happen.
 */
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { RichTextContent } from "./RichTextContent";
import { sanitizeRichText } from "./sanitize";

const STORED = "<h2>Quarterly review</h2><p>Revenue rose by <strong>12%</strong>.</p>";

/** The tag names a fragment contains, in order.
 *
 *  Round-trips are compared on THIS rather than on byte equality, because `sanitize-html` normalises
 *  attribute quoting and self-closing form — asserting on those would be testing the library instead
 *  of the allowlist, and would fail on a patch release that changed nothing we care about. */
const tagsIn = (html: string): string[] => Array.from(html.matchAll(/<([a-z][a-z0-9]*)/g), (m) => m[1] ?? "");

describe("RichTextContent", () => {
  it("paints the document in renderToString — the half the editor cannot do", () => {
    const html = renderToString(<RichTextContent value={STORED} />);

    expect(html).toContain("<h2>Quarterly review</h2>");
    expect(html).toContain("<strong>12%</strong>");
  });

  it("wears the renderer class, so the paint is the SAME description the editor uses", () => {
    const { container } = render(<RichTextContent value={STORED} />);
    const root = container.firstElementChild;

    expect(root?.className.split(/\s+/)).toContain("jz-prose");
  });

  it("carries the numbering member as its own utility, one at a time", () => {
    const { container, unmount } = render(<RichTextContent value="<ol><li><p>one</p></li></ol>" />);
    // TOKEN-matched rather than a substring — `jz-prose` is a prefix of both utility names, so
    // `includes()` on the whole string would pass for either.
    expect(container.firstElementChild?.className.split(/\s+/)).toContain("jz-prose-decimal");
    unmount();

    const outline = render(<RichTextContent value="<ol><li><p>one</p></li></ol>" numbering="outline" />);
    const classes = outline.container.firstElementChild?.className.split(/\s+/);
    expect(classes).toContain("jz-prose-outline");
    expect(classes).not.toContain("jz-prose-decimal");
  });

  /* Headings and links, and deliberately NOT a task list. Upstream's STATIC `renderHTML` emits an
   * empty `<span>` inside the checkbox's `<label>` — only the live node view fills it in — so a task
   * list here would fail on an input with no accessible name, which is a gap in
   * `@tiptap/extension-list`, not in this component. Closing it needs an ATTRIBUTE on the element
   * (`sanitizeRichText` injecting `aria-label`/`disabled`, or a NodeView); the paint layer cannot
   * reach it, and `jz-prose` only holds the box inert to the POINTER. Written down in
   * `docs/components/rich-text-editor.md` § `taskList` so the missing coverage stays a decision. */
  it("has no axe violations — rendered prose has real headings and links", async () => {
    const { container } = render(<RichTextContent value='<h2>Title</h2><p>Body with a <a href="https://example.com">link</a>.</p>' />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders a link the reader can actually follow", () => {
    render(<RichTextContent value='<p><a href="https://example.com">docs</a></p>' />);

    expect(screen.getByRole("link", { name: "docs" }).getAttribute("href")).toBe("https://example.com");
  });
});

describe("sanitizeRichText", () => {
  /* The three that matter most: script execution, the protocol hole, and the event-handler hole.
   * Each is a payload that reaches the DOM through `dangerouslySetInnerHTML` if it survives. */

  it("drops a <script> and does NOT leave its body as visible text", () => {
    // `nonTextTags` is what makes the second half true. The sanitize-html default keeps inner text,
    // which is right for a `<form>` wrapper and very wrong here — the payload would be printed.
    const clean = sanitizeRichText("<p>safe</p><script>window.pwned = 1</script>");

    expect(clean).toContain("<p>safe</p>");
    expect(clean).not.toContain("script");
    expect(clean).not.toContain("pwned");
  });

  it("strips a javascript: href while keeping the link text", () => {
    const clean = sanitizeRichText('<p><a href="javascript:alert(1)">click</a></p>');

    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("click");
  });

  it("strips every event handler attribute", () => {
    const clean = sanitizeRichText('<p onmouseover="alert(1)">hover</p><img src="https://x.test/a.png" onerror="alert(1)">');

    expect(clean).not.toContain("onmouseover");
    expect(clean).not.toContain("onerror");
  });

  it("refuses a data: image — the same answer `allowBase64: false` gives on the way in", () => {
    const clean = sanitizeRichText('<img src="data:image/png;base64,iVBORw0KGgo=" alt="x">');

    expect(clean).not.toContain("data:");
  });

  it("drops a <style> block outright — a stylesheet is not content and reaches the whole page", () => {
    const clean = sanitizeRichText("<style>body{display:none}</style><p>text</p>");

    expect(clean).not.toContain("display:none");
    expect(clean).toContain("<p>text</p>");
  });

  /* The other half of a sanitizer's job, and the half that is usually missing: it must not eat the
   * document. Each of these is a node or attribute the SCHEMA produces, so losing it would be silent
   * data loss on write — worse than the XSS, because it is unrecoverable. */

  it.each([
    ["headings", "<h1>a</h1><h2>b</h2><h3>c</h3>"],
    ["h4-h6, which the schema accepts even though the toolbar does not offer them", "<h4>d</h4><h5>e</h5><h6>f</h6>"],
    ["marks", "<p><strong>b</strong><em>i</em><s>s</s><u>u</u><code>c</code></p>"],
    ["scripts", "<p><sup>1</sup><sub>2</sub></p>"],
    ["blockquote and rule", "<blockquote><p>q</p></blockquote><hr />"],
    ["code blocks with their language class", '<pre class="language-ts"><code>const x = 1</code></pre>'],
    ["lists", "<ul><li><p>a</p></li></ul><ol><li><p>b</p></li></ol>"],
    ["tables with spans", '<table><tbody><tr><th colspan="2">h</th></tr><tr><td>a</td><td>b</td></tr></tbody></table>'],
    ["images", '<img src="https://x.test/a.png" alt="a" />'],
    ["links", '<p><a href="https://example.com">x</a></p>'],
  ])("keeps %s", (_label, html) => {
    expect(tagsIn(sanitizeRichText(html))).toEqual(tagsIn(html));
  });

  it("keeps a task list, including the checkbox and its checked state", () => {
    const stored = '<ul data-type="taskList"><li data-checked="true"><label><input type="checkbox" checked="checked"></label><div><p>done</p></div></li></ul>';
    const clean = sanitizeRichText(stored);

    expect(clean).toContain('data-type="taskList"');
    expect(clean).toContain('data-checked="true"');
    expect(clean).toContain('type="checkbox"');
  });

  it("keeps a mention's stored label — dropping it would silently corrupt the name", () => {
    const clean = sanitizeRichText('<p><span data-mention="" data-mention-id="u_1" data-mention-label="Jane">@Jane</span></p>');

    expect(clean).toContain('data-mention-id="u_1"');
    expect(clean).toContain('data-mention-label="Jane"');
  });

  it("keeps a text-align style and nothing else in the style attribute", () => {
    const clean = sanitizeRichText('<p style="text-align: center; position: fixed; background-image: url(x)">a</p>');

    expect(clean).toContain("text-align:center");
    expect(clean).not.toContain("position");
    expect(clean).not.toContain("background-image");
  });

  it("forces rel on a target=_blank link, whatever the document arrived with", () => {
    // A new tab without `rel` leaks the referrer — the invariant `extensions.ts` applies on the way in,
    // applied again here because a document can reach the renderer without passing through the editor.
    const clean = sanitizeRichText('<p><a href="https://x.test" target="_blank" rel="">x</a></p>');

    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  /* ── The table's own look. Every attribute below is a closed set the STYLESHEET interprets, so what
     is proven here is that the sanitizer lets the paint through — a stripped `data-treatment` would
     render a striped table as a plain grid the first time it was saved, which is the silent kind of
     wrong this file exists to catch. */
  it("keeps a table's treatment, a cell's vertical alignment and a cell's fill", () => {
    const html = sanitizeRichText(
      '<table data-treatment="striped"><tbody><tr><td data-valign="middle" class="jz-cell jz-cell--blue"><p>filled</p></td></tr></tbody></table>'
    );
    expect(html).toContain('data-treatment="striped"');
    expect(html).toContain('data-valign="middle"');
    expect(html).toContain("jz-cell jz-cell--blue");
  });

  it("keeps a cell's CUSTOM fill on its custom property, and refuses a url() in it", () => {
    const kept = sanitizeRichText('<table><tbody><tr><td class="jz-cell jz-cell--custom" style="--jz-cell:#175cd3">x</td></tr></tbody></table>');
    expect(kept).toContain("--jz-cell:#175cd3");

    const forged = sanitizeRichText(
      '<table><tbody><tr><td class="jz-cell jz-cell--gradient" style="--jz-cell-gradient:url(https://evil.test/x)">x</td></tr></tbody></table>'
    );
    expect(forged).not.toContain("url(");
  });

  it("drops a class on a cell that is not one of ours", () => {
    const html = sanitizeRichText('<table><tbody><tr><td class="bg-red-500 jz-cell--blue">x</td></tr></tbody></table>');
    expect(html).not.toContain("bg-red-500");
    expect(html).toContain("jz-cell--blue");
  });

  it("keeps a cell's own text-align, which the schema has always been able to carry", () => {
    // `@tiptap/extension-table` declares an `align` attribute on both cell types and renders it as an
    // inline style — how a pasted markdown table carries its column alignment. Before `style` was
    // allowed here it rendered in the editor and vanished the first time the document was written.
    const html = sanitizeRichText('<table><tbody><tr><td style="text-align: right">x</td></tr></tbody></table>');
    expect(html).toContain("text-align:right");
  });

  it("drops a class that is not a code language — a document must not paint itself with host classes", () => {
    const clean = sanitizeRichText('<pre class="language-ts absolute inset-0 z-50"><code>x</code></pre>');

    expect(clean).toContain("language-ts");
    expect(clean).not.toContain("inset-0");
  });
});
