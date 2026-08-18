/**
 * **The only file in `src/` allowed to name `lowlight` or `highlight.js`** — the same posture
 * `engine.ts` holds for `@tiptap/*` and `prosemirror-*`, and `pnpm engine:check` names both owners.
 *
 * It is a SEPARATE file from `engine.ts` for a reason that is structural rather than tidy: this
 * module names no `@tiptap/*`, no React and no DOM, so it can be reached from the **server-safe**
 * entry `jenosize-ui/rich-text-highlight` (see `bake.ts`). Folding it into the barrel would drag the
 * whole editor into a route handler, and `boundary:check` would say so.
 *
 * **Nine grammars, registered by hand, never `lowlight`'s `all`.** `all` is 192 grammars for a Select
 * that offers eleven members; these nine measure 76 kB minified / 25 kB gzip bundled (measured with
 * esbuild, extension included). Nine cover eleven because highlight.js registers a grammar's declared
 * ALIASES too: `html` is an alias of `xml`, and `tsx` of `typescript`
 * (`aliases: ['ts','tsx','mts','cts']`). `highlight.test.ts` asserts every non-null `attr` in
 * {@link CODE_LANGUAGES} resolves, so that table and this list cannot drift apart.
 *
 * **`highlightAuto` is REFUSED, and that is the load-bearing line.** The lowlight plugin's own branch
 * is `registered(language) ? highlight(…) : highlightAuto(…)` — so an absent language (`plain`, whose
 * `attr` is `null`) and an UNREGISTERED one (a foreign `language-go` block) both fall into
 * auto-detection, and the editor would guess a language and paint prose the author explicitly asked
 * to leave plain. It fails silently and prettily: a nicely-coloured plain block reads as a feature.
 * Worse, it contradicts a shipped, tested promise — an unknown language is treated as plain and keeps
 * its attribute untouched (`tools.test.ts`). Returning an empty root here makes both cases produce
 * ZERO decorations, and costs no tenth grammar.
 *
 * Rejected alternative: `.configure({ defaultLanguage: "plaintext" })`. `@tiptap/extension-code-block`
 * sets `language: { default: this.options.defaultLanguage }`, so that would stamp
 * `class="language-plaintext"` onto every new block — moving every stored document and every pixel
 * baseline — and it still auto-detects `language-go`.
 *
 * `lowlight` (MIT) and `highlight.js` (BSD-3-Clause) are plain direct dependencies for the same
 * phantom-dependency reason `engine.ts` records, and both are EXTERNALIZED in `tsup.config.ts`:
 * bundling someone else's grammar tables into `dist/` is what would oblige us to carry their notices.
 * `highlight.js` is pinned `~11.11.0`, not `^11`, because `lowlight@3` depends on `~11.11.0` and a
 * caret range installs a SECOND copy — grammars registered into an instance nothing reads.
 */
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import { createLowlight } from "lowlight";

const lowlight = createLowlight({
  bash,
  css,
  javascript,
  json,
  markdown,
  python,
  sql,
  typescript,
  xml,
});

/** The instance `extensions.ts` configures the code block with, and `bake.ts` re-runs at publish
 *  time. `createLowlight()` returns a plain object literal (`highlight` / `highlightAuto` /
 *  `listLanguages` / `register` / `registerAlias` / `registered`), so spreading it to override one
 *  method is safe rather than clever. */
export const codeHighlighter = {
  ...lowlight,
  /** No guessing — see the block above. An empty root is "highlight nothing", which is what both
   *  `plain` and an unrecognised `language-*` must render as. */
  highlightAuto: () => ({ type: "root" as const, children: [] }),
};

/**
 * One highlighted run of code: the text, and every hljs scope that covers it.
 *
 * **Flat and non-overlapping** — this is highlight.js's nested tree already collapsed. Both readers
 * need exactly this shape, which is the whole reason it is named here rather than inlined twice.
 */
export interface HighlightRun {
  text: string;
  classes: readonly string[];
}

/**
 * Collapse a lowlight tree into a flat run list — **a verbatim clone of the lowlight plugin's own
 * `parseNodes`**, and the clone is the point.
 *
 * The plugin (`@tiptap/extension-code-block-lowlight` 3.30.1, `lowlight-plugin.ts`) walks the hast
 * tree accumulating `className` down each branch and emits one `{ text, classes }` per LEAF, so a
 * string inside a meta run arrives as one run classed `["hljs-meta","hljs-string"]` rather than as
 * two nested elements. Each classed run then becomes exactly one `Decoration.inline`, i.e. exactly
 * one `<span class="…">` in the editor's DOM, with unclassed runs left as bare text.
 *
 * That flattening is what makes the published page able to match the editor **byte for byte**: the
 * baker emits this same list as markup instead of as decorations. It is not exported by upstream, so
 * it is copied — the same duplication `sanitize.ts` makes of `color.ts`'s `CSS_COLOR` and `theme.css`
 * makes of `rule.ts`'s paint, and it takes the same guard: `bake.test.ts` compares the editor's
 * rendered `<pre>` against the baked string for every language the Select offers, so an upstream
 * change to `parseNodes` fails at the next Tiptap bump rather than silently splitting the two paths.
 */
export function flattenHighlight(nodes: readonly unknown[], inherited: readonly string[] = []): HighlightRun[] {
  return nodes.flatMap((node) => {
    const element = node as { properties?: { className?: string[] }; children?: unknown[]; value?: string };
    const classes = [...inherited, ...(element.properties?.className ?? [])];
    if (element.children) return flattenHighlight(element.children, classes);
    return [{ text: element.value ?? "", classes }];
  });
}

/**
 * The runs for one block of code, or `null` when the language is not one we highlight.
 *
 * `null` rather than a single unclassed run, because "paints nothing" and "paints one colourless run"
 * are different answers to the caller: the baker must leave such a block's markup **untouched**, not
 * rewrite it into an equivalent it merely believes is the same.
 */
export function highlightRuns(language: string, code: string): HighlightRun[] | null {
  if (!codeHighlighter.registered(language)) return null;
  const tree = codeHighlighter.highlight(language, code);
  return flattenHighlight(tree.children ?? []);
}
