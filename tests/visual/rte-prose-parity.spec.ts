import { test, expect, type Page } from "@playwright/test";

/**
 * **The editor's paint and the renderer's paint are the same paint** — measured, on every story that
 * shows both.
 *
 * This is the claim `prose.ts` phase 7 was built on and the one nothing was proving. The document's
 * typography moved OUT of the editor's `[&_.ProseMirror_…]` prefixes and into `@utility jz-prose` in
 * `theme.css` precisely so a stored document renders with no JavaScript — and the editor now wears
 * that same class so the two cannot drift. "Cannot" was an argument, not a proof: a rule added back
 * under a `.ProseMirror` prefix tomorrow paints in the editor and nowhere else, silently, and every
 * other gate stays green.
 *
 * `pnpm test:visual` cannot see it either. Its baselines are `fullPage` shots of the page in its
 * DEFAULT state, and each `EditorPreview` opens on its Editor tab — so the rendered half is never in
 * a single committed pixel.
 *
 * ── Why computed styles rather than a pixel diff ──────────────────────────────────────────────────
 *
 * Screenshotting both tabs and diffing the two buffers was the obvious version and it is worse on
 * every axis. The two boxes are not pixel-comparable to begin with (the editable one carries a caret
 * rule, a `min-h-*` step and a focus ring the renderer has no business having), so the diff would
 * need a tolerance big enough to swallow a real regression. And a pixel blob says "3,412 pixels
 * differ", never "`blockquote` lost its `padding-left`". Reading the properties `jz-prose` actually
 * sets, per element, names the drift.
 *
 * It also needs no baseline image: nothing here is committed, nothing is platform- or font-dependent,
 * and the spec takes no screenshots at all — the same reason `rte-popovers.spec.ts` and
 * `rte-task-readonly.spec.ts` live in `tests/visual/` without adding to the 122.
 *
 * ── What a failure means ──────────────────────────────────────────────────────────────────────────
 *
 * Two things, and the message says which. A PROPERTY difference at the same index is the real defect:
 * one of the two surfaces is being painted by a rule the other cannot reach. A STRUCTURE difference
 * (a tag at an index the other side does not have) is almost always a story SEED written in a form
 * the editor parses but does not emit — `<li>text` for `<li><p>text</p>`, `<span><strong>` for
 * `<strong><span>`, a task item without its `<label><input>`. Four seeds on the page were in that
 * form when this spec was written. The fix is the seed, and the lesson is the one the page states:
 * a stored document is what the editor WROTE.
 */

const URL = "/components/rich-text-editor";

/**
 * The properties `@utility jz-prose` sets, and nothing else.
 *
 * Deliberately not "every computed property": the two boxes differ in width by their ring, in height
 * by `PROSE_MIN_H`, and in `caret-color` by design, so a blanket comparison would fail on things that
 * are supposed to differ. Every name here is one the document's typography owns — the type ladder,
 * the vertical rhythm, the list gutters and markers, the colour a mark carries, and the
 * `background-image` a rule's texture is painted with (`rule.ts`; a texture IS a gradient, which is
 * why it shows up here and not as a border).
 */
const PAINTED = [
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "color",
  "text-decoration-line",
  "margin-top",
  "margin-bottom",
  "padding-left",
  "list-style-type",
  "background-image",
  "background-color",
  // The table's own axes, added with them (`table-style.ts`). `vertical-align` is the cell alignment;
  // the four border widths plus the bottom colour are what separates the three treatments — `plain`
  // drops every cell rule and keeps ONE under the header, and none of that was gated before, so a
  // treatment that painted only in the editor would have shipped silently.
  "vertical-align",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "border-bottom-color",
] as const;

/**
 * The document's own elements — never the node views' scaffolding.
 *
 * A live `EditorView` builds furniture the renderer has no reason to own: a task item's node view
 * writes its `<li>` by hand, an image gets resize handles, a find match gets a decoration span. None
 * of it is document content, and none of it is in this list — so the two trees line up without the
 * spec having to know which extension added what.
 */
const DOCUMENT_ELEMENTS = "h1,h2,h3,h4,p,ul,ol,li,blockquote,hr,pre,code,strong,em,u,s,a,mark,table,thead,tbody,tr,th,td,span.jz-color";

/**
 * Stories that seed an EMPTY document — a paste target, a "type / here" prompt, an i18n label demo.
 *
 * There is nothing to compare in an empty document, and letting them fall through to a trivially
 * equal `[] === []` is how a sweep goes green by scanning nothing. They are named here, and the test
 * ASSERTS they really are empty rather than skipping them on trust: a story that quietly acquires a
 * seed has to be moved out of this list rather than silently keep passing on an old exemption.
 */
const EMPTY_BY_DESIGN = new Set([
  "a-custom-grouped-toolbar",
  "the-slash-menu-and-the-bubble-strip",
  "both-switches-off",
  "labels-the-i18n-seam",
  "pasting-a-url-that-is-an-image",
]);

/**
 * The one story where the editor's document and the string beside it are genuinely different — which
 * is its entire subject.
 *
 * "Unknown nodes are dropped at parse time" feeds `value` a `<table>` and a `<script>` that the
 * schema does not accept, so the editor shows what SURVIVED parsing while the Rendered tab shows the
 * string as written. Comparing them would assert the opposite of what the story teaches.
 */
const DIFFERENT_DOCUMENT_BY_DESIGN = new Set(["unknown-nodes-are-dropped-at-parse-time"]);

/**
 * The floor. A sweep that finds nothing passes, so the numbers below are the gate on the gate.
 *
 * They are minimums, not counts — a new story raises them and must never lower them. `REQUIRED_TAGS`
 * is the sharper half: it fails when the sweep still runs but has stopped SEEING a whole category of
 * document element, which is what a broken selector or a collapsed story set looks like from here.
 */
const MIN_PAIRS = 25;
const MIN_ELEMENTS = 150;
const REQUIRED_TAGS = ["h1", "h2", "h3", "p", "ul", "ol", "li", "blockquote", "hr", "code", "a", "strong", "em", "table", "td", "mark"];

interface Row {
  tag: string;
  props: Record<string, string>;
}

interface PairResult {
  story: string;
  index: number;
  editor: Row[];
  rendered: Row[];
}

/**
 * Read every `EditorPreview` on the page twice — once on each tab — and hand back the two paints.
 *
 * Done in ONE `evaluate` rather than as Playwright locator work because the Editor tab has to be
 * restored between pairs: the wrappers share a page, and leaving forty of them on their Rendered tab
 * would leave the page in a state no other spec expects. The tab flip is a React state update, so
 * each one waits two frames before reading.
 */
async function paints(page: Page): Promise<PairResult[]> {
  return page.evaluate(
    async ([props, selector]) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
      const read = (root: Element) =>
        [...root.querySelectorAll(selector!)].map((el) => {
          const cs = getComputedStyle(el);
          const out: Record<string, string> = {};
          for (const p of props!) out[p] = cs.getPropertyValue(p);
          return { tag: el.tagName.toLowerCase(), props: out };
        });

      const results = [];
      const wrappers = [...document.querySelectorAll("[data-editor-preview]")];
      for (const [index, wrapper] of wrappers.entries()) {
        const story = wrapper.closest("section[id]")?.id ?? "(no section)";
        const tab = (label: string) =>
          [...wrapper.querySelectorAll(':scope > div[role="group"] button')].find((b) => b.textContent?.trim() === label) as HTMLButtonElement | undefined;

        const live = wrapper.querySelector(".ProseMirror");
        const editor = live ? read(live) : [];

        tab("Rendered")?.click();
        await frame();
        // `:not(:has(.ProseMirror))` because the editable surface wears `jz-prose` too — that is the
        // whole design — so a bare `.jz-prose` inside a wrapper is ambiguous by construction. And
        // `[data-html-source]` is excluded because the `HTML` tab's source view wears it as well
        // (the hljs table is scoped inside that utility): only one tab is mounted at a time today,
        // so this changes nothing — it stops a future `keepMounted` from silently comparing the
        // editor's paint against a syntax-highlighted `<pre>` and calling the page green.
        const published = [...wrapper.querySelectorAll(".jz-prose:not(:has(.ProseMirror))")].find((n) => !n.closest("[data-html-source]")) ?? null;
        const rendered = published ? read(published) : [];

        tab("Editor")?.click();
        await frame();

        results.push({ story, index, editor, rendered });
      }
      return results;
    },
    [PAINTED as unknown as string[], DOCUMENT_ELEMENTS] as const
  );
}

/**
 * Drop the editor's caret-parking paragraph.
 *
 * ProseMirror keeps a trailing empty `<p><br class="ProseMirror-trailingBreak"></p>` after a block
 * node so there is somewhere to put the caret past the end of a list or a table. It is editor
 * furniture — `getHTML()` does not emit it and no stored document contains it — so comparing it
 * against the renderer's nothing would fail every story that ends in a list. Only ONE, only at the
 * END, and only a `<p>`: anything more is a real structural difference and must still fail.
 */
function withoutCaretParking(editor: Row[], rendered: Row[]): Row[] {
  const last = editor.at(-1);
  return editor.length === rendered.length + 1 && last?.tag === "p" ? editor.slice(0, -1) : editor;
}

/** `story #n` — several stories render two editors under one `<ExampleBlock>`, so the section id
 *  alone does not name a pair. */
const label = (p: PairResult) => `${p.story} [wrapper #${p.index}]`;

test("every editor preview paints its document exactly as `<RichTextContent>` does", async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("jz-theme", "light");
      // The dev-only change tags shell out to `git status` per request; nothing here reads them.
      localStorage.setItem("jz-changed", "off");
    } catch {
      /* ignore */
    }
  });
  await page.goto(URL);
  await page.waitForLoadState("networkidle");

  const all = await paints(page);
  expect(all.length, "no EditorPreview found — the page or the wrapper attribute changed").toBeGreaterThanOrEqual(MIN_PAIRS);

  const compared: PairResult[] = [];
  const mismatches: string[] = [];

  for (const pair of all) {
    if (DIFFERENT_DOCUMENT_BY_DESIGN.has(pair.story)) continue;

    if (EMPTY_BY_DESIGN.has(pair.story)) {
      // Asserted, not trusted. The editor's one empty paragraph is allowed; anything else means the
      // story grew a seed and belongs in the compared set.
      expect(pair.rendered, `${label(pair)} is exempt as empty but renders content`).toHaveLength(0);
      expect(pair.editor.length, `${label(pair)} is exempt as empty but the editor holds a document`).toBeLessThanOrEqual(1);
      continue;
    }

    const editor = withoutCaretParking(pair.editor, pair.rendered);
    compared.push({ ...pair, editor });

    if (editor.length !== pair.rendered.length) {
      mismatches.push(
        `${label(pair)} — STRUCTURE: editor has ${editor.length} element(s), renderer has ${pair.rendered.length}` +
          ` (editor: ${editor.map((r) => r.tag).join(",")} | renderer: ${pair.rendered.map((r) => r.tag).join(",")})`
      );
      continue;
    }

    for (const [i, a] of editor.entries()) {
      const b = pair.rendered[i]!;
      if (a.tag !== b.tag) {
        mismatches.push(`${label(pair)} — STRUCTURE at #${i}: editor <${a.tag}>, renderer <${b.tag}>`);
        continue;
      }
      for (const prop of PAINTED) {
        if (a.props[prop] !== b.props[prop]) {
          mismatches.push(`${label(pair)} — <${a.tag}> #${i} ${prop}: editor "${a.props[prop]}" vs renderer "${b.props[prop]}"`);
        }
      }
    }
  }

  // The floor, checked BEFORE the verdict: a run that compared nothing must not report a pass.
  const elements = compared.reduce((n, p) => n + p.editor.length, 0);
  const tags = new Set(compared.flatMap((p) => p.editor.map((r) => r.tag)));
  expect(compared.length, "too few stories compared — an exemption list has grown").toBeGreaterThanOrEqual(MIN_PAIRS);
  expect(elements, "too few document elements compared — the selector is finding nothing").toBeGreaterThanOrEqual(MIN_ELEMENTS);
  for (const tag of REQUIRED_TAGS) {
    expect([...tags], `no <${tag}> reached the comparison — a whole category of document element is unseen`).toContain(tag);
  }

  expect(mismatches, `the editor and the renderer disagree:\n  ${mismatches.join("\n  ")}`).toEqual([]);
});
