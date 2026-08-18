/**
 * Code-block syntax highlighting, against the real engine.
 *
 * Three things a naive suite would miss, and they are what this file leads with:
 *
 * 1. **The paint never enters the document.** `CodeBlockLowlight` emits decorations, so `value` must
 *    be byte-identical with highlighting on — the same claim `find.test.ts` opens with for search,
 *    and the reason `sanitize.ts` needed no change.
 * 2. **`plain` and an unknown language paint NOTHING.** The plugin's own fallback is
 *    `highlightAuto`, so both would otherwise be guessed at and coloured. `engine.ts` refuses it;
 *    without these two cases that refusal could be deleted and every other test would stay green.
 * 3. **The Select's table cannot drift from the registered grammars** — which is also what proves
 *    `html` and `tsx` resolve as hljs ALIASES rather than needing modules of their own.
 *
 * **jsdom limit, stated so nobody "strengthens" it later:** no stylesheet is applied here, so these
 * cases can prove the CLASS is on the span and never that the COLOUR is right. A `getComputedStyle`
 * assertion would pass vacuously. The colour is `pnpm test:visual`'s job.
 */
import { afterEach, describe, expect, it } from "vitest";

import { Editor } from "./engine";
import { buildExtensions } from "./extensions";
import { codeHighlighter } from "./highlighter";
import { CODE_LANGUAGE_ORDER, CODE_LANGUAGES } from "./tools";

/** Every editor this file builds, destroyed after each case — the house registry (`image.test.ts`).
 *  A view that outlives its test keeps a live `DOMObserver`, and `destroy()` arms a 20ms
 *  `setTimeout(flush)`; one landing after vitest tears the environment down throws
 *  `ReferenceError: document is not defined`, attributed to whichever file happens to be running
 *  rather than to the one that leaked. Inline `destroy()` on a test's last line is NOT this: it is
 *  skipped whenever an assertion above it throws, which is exactly when a test is already failing. */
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

const TS_BLOCK = '<pre><code class="language-typescript">export const x = 1</code></pre>';

/** Every hljs class the view painted, in document order — the whole of what "it highlighted" means in
 *  jsdom, where no stylesheet is applied and a colour cannot be read. */
function paintedClasses(editor: Editor): string {
  return [...editor.view.dom.querySelectorAll("[class*='hljs-']")].map((node) => node.className).join(" ");
}

describe("code block highlighting", () => {
  it("never enters the document — `value` is the same string it was without a highlighter", () => {
    const editor = makeTestEditor(TS_BLOCK);
    // Both halves matter: the paint happened AND the document did not move.
    expect(editor.view.dom.querySelectorAll(".hljs-keyword").length).toBeGreaterThan(0);
    expect(editor.getHTML()).toBe(TS_BLOCK);
    expect(editor.getHTML()).not.toContain("hljs");
  });

  it("paints a `typescript` block", () => {
    const editor = makeTestEditor(TS_BLOCK);
    expect(editor.view.dom.querySelectorAll(".hljs-keyword").length).toBeGreaterThan(0);
  });

  it("paints a `python` block differently from the same text as `sql`", () => {
    // The whole complaint this feature answers: eleven members that rendered identically.
    const python = makeTestEditor('<pre><code class="language-python">select = 1 # note</code></pre>');
    const sql = makeTestEditor('<pre><code class="language-sql">select = 1 # note</code></pre>');
    expect(paintedClasses(python)).not.toBe(paintedClasses(sql));
  });

  it("paints NOTHING for `plain` — auto-detection is refused, not merely unconfigured", () => {
    const editor = makeTestEditor("<pre><code>export const x = 1</code></pre>");
    expect(editor.view.dom.querySelectorAll("[class*='hljs-']")).toHaveLength(0);
  });

  it("paints nothing for a language the union does not name, and keeps its attribute", () => {
    const editor = makeTestEditor('<pre><code class="language-go">package main</code></pre>');
    expect(editor.view.dom.querySelectorAll("[class*='hljs-']")).toHaveLength(0);
    expect(editor.getHTML()).toContain('class="language-go"');
  });
});

describe("the language table and the registered grammars", () => {
  it("every language the Select offers is one the highlighter knows", () => {
    for (const key of CODE_LANGUAGE_ORDER) {
      const attr = CODE_LANGUAGES[key].attr;
      // `plain` is the ABSENCE of a grammar, deliberately — see `engine.ts`.
      if (attr === null) continue;
      expect(codeHighlighter.registered(attr), `${key} → ${attr}`).toBe(true);
    }
  });

  it("`html` and `tsx` resolve as ALIASES — which is why nine modules cover eleven members", () => {
    expect(codeHighlighter.listLanguages()).toHaveLength(9);
    expect(codeHighlighter.registered("html")).toBe(true);
    expect(codeHighlighter.registered("tsx")).toBe(true);
  });
});
