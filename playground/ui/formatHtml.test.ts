import { describe, expect, it } from "vitest";

import { formatHtml } from "./formatHtml";

/* The expectations are written as flush-left template literals rather than joined arrays of padded
 * strings: the indentation IS what is under test, so the assertion should look like the output. */

const NESTED_LIST = `<ul>
  <li>
    <p>Four axes</p>
    <ul>
      <li>
        <p>Fill</p>
      </li>
    </ul>
  </li>
</ul>`;

const TASK_LIST = `<ul data-type="taskList">
  <li data-checked="true">
    <label><input type="checkbox" checked="checked"><span></span></label>
    <div>
      <p>Ship it</p>
    </div>
  </li>
</ul>`;

const TABLE = `<table>
  <tbody>
    <tr>
      <th>
        <p>H</p>
      </th>
      <td>
        <p>C</p>
      </td>
    </tr>
  </tbody>
</table>`;

describe("formatHtml", () => {
  it("keeps an inline run on its block's line", () => {
    expect(formatHtml("<h2>Release notes</h2><p><strong>v2.1</strong> ships <em>table</em> styling.</p>")).toBe(
      "<h2>Release notes</h2>\n<p><strong>v2.1</strong> ships <em>table</em> styling.</p>"
    );
  });

  it("indents a nested list", () => {
    expect(formatHtml("<ul><li><p>Four axes</p><ul><li><p>Fill</p></li></ul></li></ul>")).toBe(NESTED_LIST);
  });

  it("leaves a <pre> byte-identical, internal newlines and indentation included", () => {
    const pre = '<pre><code class="language-typescript">const a = 1;\n  if (a) {\n    go();\n  }\n</code></pre>';
    expect(formatHtml(`<p>Before</p>${pre}`)).toBe(`<p>Before</p>\n${pre}`);
  });

  it("does not re-indent a <pre> that sits inside a block", () => {
    expect(formatHtml("<blockquote><p>Note</p><pre><code>a\n  b</code></pre></blockquote>")).toBe(
      "<blockquote>\n  <p>Note</p>\n  <pre><code>a\n  b</code></pre>\n</blockquote>"
    );
  });

  it("handles a task list — the void <input> gets no closing tag", () => {
    const input =
      '<ul data-type="taskList"><li data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Ship it</p></div></li></ul>';
    expect(formatHtml(input)).toBe(TASK_LIST);
  });

  it("puts a void block on its own line", () => {
    expect(formatHtml("<p>a</p><hr><p>b</p>")).toBe("<p>a</p>\n<hr>\n<p>b</p>");
  });

  it("keeps an inline <img> and <br> on the line", () => {
    expect(formatHtml('<p>one<br>two <img src="a.png" alt="A"></p>')).toBe('<p>one<br>two <img src="a.png" alt="A"></p>');
  });

  it("emits an empty block as one line", () => {
    expect(formatHtml("<p></p>")).toBe("<p></p>");
  });

  it("survives an attribute value containing > and quotes", () => {
    expect(formatHtml('<p><span style="--x: 1" data-q="a &gt; b &quot;c&quot;">x</span></p>')).toBe(
      '<p><span style="--x: 1" data-q="a > b &quot;c&quot;">x</span></p>'
    );
  });

  it("indents a table", () => {
    expect(formatHtml("<table><tbody><tr><th><p>H</p></th><td><p>C</p></td></tr></tbody></table>")).toBe(TABLE);
  });

  it("escapes text so the output is re-parseable", () => {
    expect(formatHtml("<p>a &lt; b &amp; c</p>")).toBe("<p>a &lt; b &amp; c</p>");
  });

  it("returns an empty string for an empty document", () => {
    expect(formatHtml("")).toBe("");
    expect(formatHtml(" \t\n ")).toBe("");
  });
});
