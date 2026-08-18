/**
 * Paste cleanup, against the markup the two applications people actually paste from.
 *
 * Every fixture here is a shape lifted from a real clipboard payload rather than invented, because the
 * failure mode this feature exists to prevent is specifically *plausible* markup: `<b
 * style="font-weight:normal">` looks like a mistake in a test and is exactly what Google Docs writes.
 * A test suite made of tidy examples would pass while the real paste stayed broken.
 */
import { describe, expect, it } from "vitest";

import { cleanPastedHTML } from "./paste";

describe("cleanPastedHTML — Google Docs", () => {
  it("unwraps the `font-weight: normal` bold wrapper, so a paste does not arrive entirely bold", () => {
    // THE regression. A naive style strip leaves a real `<b>` around the whole document.
    const html = '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-x"><p dir="ltr">Hello</p></b>';
    const cleaned = cleanPastedHTML(html);
    expect(cleaned).not.toMatch(/<b[\s>]/);
    expect(cleaned).not.toMatch(/<strong[\s>]/);
    expect(cleaned).toContain("Hello");
  });

  it("keeps a bold that a span was carrying in `font-weight`", () => {
    // The mirror case: strip styles first and every bold in the pasted text is lost.
    const cleaned = cleanPastedHTML('<p><span style="font-weight:700;color:#111">bold</span> plain</p>');
    expect(cleaned).toMatch(/<strong>bold<\/strong>/);
    expect(cleaned).not.toContain("color");
  });

  it("keeps italic, underline and strike the same way", () => {
    expect(cleanPastedHTML('<span style="font-style:italic">i</span>')).toContain("<em>i</em>");
    expect(cleanPastedHTML('<span style="text-decoration:underline">u</span>')).toContain("<u>u</u>");
    expect(cleanPastedHTML('<span style="text-decoration:line-through">s</span>')).toContain("<s>s</s>");
  });

  it("nests several derived marks in a stable order rather than the source's", () => {
    const cleaned = cleanPastedHTML('<span style="font-weight:bold;font-style:italic">x</span>');
    expect(cleaned).toContain("<strong><em>x</em></strong>");
  });
});

describe("cleanPastedHTML — Word", () => {
  it("removes the stylesheet Word ships with every paste", () => {
    const cleaned = cleanPastedHTML("<style>p.MsoNormal { mso-style-parent: ''; }</style><p>Real text</p>");
    expect(cleaned).not.toContain("MsoNormal");
    expect(cleaned).toContain("Real text");
  });

  it("removes conditional comments", () => {
    expect(cleanPastedHTML("<!--[if gte mso 9]><xml>junk</xml><![endif]--><p>text</p>")).not.toContain("mso");
  });

  it("unwraps a namespaced tag but keeps the text inside it", () => {
    expect(cleanPastedHTML("<p><o:p>kept</o:p></p>")).toBe("<p>kept</p>");
  });

  it("drops the class soup", () => {
    expect(cleanPastedHTML('<p class="MsoNormal">text</p>')).toBe("<p>text</p>");
  });
});

describe("cleanPastedHTML — what it deliberately keeps", () => {
  it("keeps `text-align`, which the schema reads back", () => {
    expect(cleanPastedHTML('<p style="text-align:center;font-family:Arial">centred</p>')).toBe('<p style="text-align: center">centred</p>');
  });

  it("keeps a code block's language class", () => {
    expect(cleanPastedHTML('<pre><code class="language-ts hljs">x</code></pre>')).toContain('class="language-ts"');
  });

  it("keeps `data-*`, so a copy out of this editor and back in survives", () => {
    const cleaned = cleanPastedHTML('<span data-mention data-mention-id="7" data-mention-label="Jane" class="x">@Jane</span>');
    expect(cleaned).toContain('data-mention-id="7"');
    expect(cleaned).not.toContain('class="x"');
  });

  it("keeps an anchor's href and a link's target/rel", () => {
    const cleaned = cleanPastedHTML('<a href="https://x.com" target="_blank" rel="noopener" style="color:red">x</a>');
    expect(cleaned).toContain('href="https://x.com"');
    expect(cleaned).toContain('target="_blank"');
    expect(cleaned).not.toContain("color:red");
  });

  it("keeps empty paragraphs — deleting authored content is worse than tidying it", () => {
    expect(cleanPastedHTML("<p>a</p><p></p><p>b</p>")).toBe("<p>a</p><p></p><p>b</p>");
  });

  it("does not unwrap a `div`, which would run two pasted blocks together", () => {
    expect(cleanPastedHTML("<div>a</div><div>b</div>")).toBe("<div>a</div><div>b</div>");
  });
});

describe("cleanPastedHTML — degenerate input", () => {
  it("returns plain text unchanged", () => {
    expect(cleanPastedHTML("just words")).toBe("just words");
  });

  it("returns an empty string unchanged", () => {
    expect(cleanPastedHTML("")).toBe("");
  });
});
