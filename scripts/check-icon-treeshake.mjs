#!/usr/bin/env node
/* Gate: importing ONE icon from the catalogue ships ONE icon.
 *
 *   pnpm treeshake:check   — build real bundles and compare
 *
 * The whole Tier 2 architecture rests on this single claim. `src/components/icons/core/index.ts` is
 * one module with 1,179 imports, and `icons/flag` is 5.4 MB of vendored geometry — if either failed
 * to tree-shake, every consumer would ship the entire catalogue for one chevron. The reasoning for
 * why it works (upstream `sideEffects: false`, our own `"sideEffects": ["*.css"]`, ESM + rollup
 * treeshake) is sound but it is still reasoning. This measures it.
 *
 * FULL-only: it reads `dist/`, so `pnpm build` has to have run.
 *
 * The comparison, not the absolute number, is the test. A bundler version bump can move byte counts
 * a few percent; what must never change is that ONE icon is a tiny fraction of ALL icons.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/* The JS API, NOT `node_modules/.bin/esbuild`.
 *
 * This used to shell out to that path, which worked only by accident: esbuild is not resolvable from
 * the project root at all (it lives nested under `tsup`/`vite` in pnpm's strict layout), and the
 * `.bin` shim was a leftover from an earlier install. On a clean `pnpm install --frozen-lockfile`
 * pnpm links no transitive binary there, so the gate died with `spawnSync … ENOENT` the first time
 * it ran anywhere but a long-lived dev machine.
 *
 * An `import` resolves through Node's own algorithm, which holds whether the package is hoisted,
 * linked or nested — so the fix is not a better path, it is not asserting a filesystem layout that
 * pnpm never promised. `esbuild` is a declared devDependency now, which is what makes the import
 * legitimate: a gate that needs a bundler should say so. */
import { buildSync } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TMP = join(ROOT, "node_modules/.cache/icon-treeshake");

if (!existsSync(join(ROOT, "dist/icons.js"))) {
  console.error("✖ dist/icons.js is missing — run `pnpm build` first");
  process.exit(1);
}

/** Bundle one snippet and return its minified byte size. */
function sizeOf(name, source) {
  const entry = join(TMP, `${name}.js`);
  const out = join(TMP, `${name}.bundle.js`);
  writeFileSync(entry, source);
  /* React is EXTERNAL, so what we measure is icon bytes and nothing else. Bundling it put ~8 KB of
   * React into every case and made "one icon" look like 8.5 KB — swamping the very thing under test
   * and leaving the threshold measuring the React version instead of the tree-shaking. */
  buildSync({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    external: ["react", "react-dom"],
    outfile: out,
    logLevel: "error",
    absWorkingDir: ROOT,
  });
  return statSync(out).size;
}

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

const CORE = join(ROOT, "dist/icons.js");
const FLAG = join(ROOT, "dist/icons/flag.js");

const cases = [
  {
    label: "core: 1 icon",
    key: "coreOne",
    source: `import { SearchIcon } from ${JSON.stringify(CORE)};\nglobalThis.x = SearchIcon;\n`,
  },
  {
    label: "core: all 2,007",
    key: "coreAll",
    source: `import * as icons from ${JSON.stringify(CORE)};\nglobalThis.x = icons;\n`,
  },
  {
    label: "flag: 1 flag",
    key: "flagOne",
    source: `import { FlagThRectIcon } from ${JSON.stringify(FLAG)};\nglobalThis.x = FlagThRectIcon;\n`,
  },
  {
    label: "flag: all 542",
    key: "flagAll",
    source: `import * as flags from ${JSON.stringify(FLAG)};\nglobalThis.x = flags;\n`,
  },
];

const size = {};
for (const c of cases) size[c.key] = sizeOf(c.key, c.source);

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const errors = [];

/* One icon must be a rounding error next to the whole family. The thresholds are deliberately loose
 * — this is catching "tree-shaking broke entirely", not a 3% regression. */
/* 2 KB when the catalogue was `@untitledui/icons`, whose per-icon modules are standalone
 * `createElement` calls with nothing shared. Lucide builds every icon through one
 * `createLucideIcon` factory + `Icon` base component, so a single icon carries ~1.5 KB of shared
 * runtime that is amortised the moment a second icon is imported. That is a different shape, not a
 * regression: the RATIO test below is what actually detects broken tree-shaking, and it reads 0.36%
 * against a 5% limit. Raised to 4 KB so the absolute cap still catches "the whole barrel shipped"
 * (618 KB) without failing on a fixed factory. */
const CORE_MAX = 4 * 1024;
const FLAG_MAX = 24 * 1024;
const RATIO_MAX = 0.05;

if (size.coreOne > CORE_MAX) errors.push(`one core icon bundles to ${kb(size.coreOne)} (limit ${kb(CORE_MAX)})`);
if (size.flagOne > FLAG_MAX) errors.push(`one flag bundles to ${kb(size.flagOne)} (limit ${kb(FLAG_MAX)})`);

const coreRatio = size.coreOne / size.coreAll;
const flagRatio = size.flagOne / size.flagAll;
if (coreRatio > RATIO_MAX) errors.push(`one core icon is ${(coreRatio * 100).toFixed(1)}% of all 2,007 (limit ${RATIO_MAX * 100}%)`);
if (flagRatio > RATIO_MAX) errors.push(`one flag is ${(flagRatio * 100).toFixed(1)}% of all 542 (limit ${RATIO_MAX * 100}%)`);

console.log("  icon tree-shaking, measured on real bundles:");
for (const c of cases) console.log(`    ${c.label.padEnd(18)} ${kb(size[c.key]).padStart(10)}`);
console.log(`    core ratio ${(coreRatio * 100).toFixed(2)}%   ·   flag ratio ${(flagRatio * 100).toFixed(2)}%`);

if (errors.length > 0) {
  console.error("\n✖ icon tree-shaking is broken:");
  for (const e of errors) console.error(`  ${e}`);
  console.error('\n  Check that package.json still has `"sideEffects": ["*.css"]`, that tsup keeps');
  console.error('  `format: ["esm"]` + `treeshake: true`, and that the generated families export plain');
  console.error("  consts rather than being wrapped in a Record/object literal (which pins every entry).");
  process.exit(1);
}

console.log("\n✓ icon tree-shaking OK — one icon ships one icon");

/* ── The engine half: importing a component must not ship an EDITOR ───────────────────────────────
 *
 * Same claim, different family, and the stake is larger. `dist/rich-text-editor.js` sits on Tiptap +
 * ProseMirror — ~300 kB of engine. That is a fair price for an editor and no price at all for a
 * `Badge`, so what must be true is that the subpaths do not share a chunk with it.
 *
 * Nothing about that is guaranteed by the imports alone: tsup emits SHARED chunks across entries, so
 * one helper hoisted out of the editor and into a chunk `button.js` already imports would drag the
 * whole engine graph behind it — invisibly, because every source file still type-checks, the
 * containment gate still passes (no source file names `@tiptap`), and the editor still works. The
 * only thing that reveals it is following the built graph.
 *
 * Measured by BUNDLING rather than grepping. `@tiptap/*` is external in `dist/` (tsup keeps the
 * import), so a grep would have to chase every chunk edge by hand; esbuild does exactly that walk
 * already. Bundled with the engine NOT external, a leak resolves out of node_modules and leaves a
 * `node_modules/@tiptap/…` module path in the output.
 *
 * ── Two entries, because a negative alone proves nothing ──────────────────────────────────────────
 *
 * "button contains no `prosemirror`" is exactly the shape of probe this repo has been burned by: a
 * substring test that can only ever pass says nothing about whether it CAN fail. So the editor entry
 * is bundled the same way as a POSITIVE control — it must match. If a future tsup config marked the
 * engine external in a way esbuild also honoured, or the entry name changed, both bundles would come
 * back clean and the negative would silently become vacuous. The control is what makes the negative
 * mean something.
 *
 * A size RATIO was tried here first and removed: button measured 8.7% of the editor against a 10%
 * cap, so the gate would fail the first time either number moved for an ordinary reason (Tiptap
 * shrinking is enough), and it was measuring shared-chunk weight rather than the engine. Sizes are
 * still PRINTED — they are the thing a reader wants — but nothing is asserted about them.
 */
const CONTROL = join(ROOT, "dist/button.js");
const EDITOR = join(ROOT, "dist/rich-text-editor.js");
const CAROUSEL = join(ROOT, "dist/carousel.js");

if (existsSync(CONTROL) && existsSync(EDITOR) && existsSync(CAROUSEL)) {
  /* `node_modules/` scopes the match to a real dependency edge. Our own sources say "prosemirror" in
   * sixteen COMMENTS — esbuild preserves legal comments and can preserve others — so an unscoped
   * match would fail on prose. A path through node_modules cannot be prose.
   *
   * Not minified, and that is the point: minification renames identifiers but not module PATHS, and
   * the string being looked for is a path. `sizeOf` above minifies, so this is its own build. */
  const ENGINE_PATH = /node_modules[/\\](?:@tiptap[/\\]|prosemirror-|lowlight[/\\]|highlight\.js[/\\])/;
  /* The carousel's engine gets its OWN pattern and its OWN control rather than being folded into the
   * one above, for the reason that file's second `ENGINES` row records: a leak should name the engine
   * that leaked. Folding them together would report "the editor engine is not contained" for a stray
   * `embla-carousel-fade`, and send the next reader into `rich-text-editor/`. */
  const CAROUSEL_ENGINE_PATH = /node_modules[/\\]embla-carousel/;

  const engineOf = (key, entry, name) => {
    const src = join(TMP, `${key}.js`);
    const out = join(TMP, `${key}.bundle.js`);
    writeFileSync(src, `import { ${name} } from ${JSON.stringify(entry)};\nglobalThis.x = ${name};\n`);
    buildSync({
      entryPoints: [src],
      bundle: true,
      minify: false,
      format: "esm",
      platform: "browser",
      external: ["react", "react-dom", "react/jsx-runtime", "@base-ui/react", "@base-ui/react/*"],
      outfile: out,
      logLevel: "error",
      absWorkingDir: ROOT,
    });
    const built = readFileSync(out, "utf8");
    return { size: statSync(out).size, engine: ENGINE_PATH.test(built), carousel: CAROUSEL_ENGINE_PATH.test(built) };
  };

  const control = engineOf("engine-control", CONTROL, "Button");
  const editor = engineOf("engine-reference", EDITOR, "RichTextEditor");
  const carousel = engineOf("engine-carousel", CAROUSEL, "Carousel");

  console.log("\n  engine isolation, measured on real bundles:");
  console.log(
    `    jenosize-ui/button           ${kb(control.size).padStart(9)}   editor: ${control.engine ? "YES" : "no"}   embla: ${control.carousel ? "YES" : "no"}`
  );
  console.log(`    jenosize-ui/rich-text-editor ${kb(editor.size).padStart(9)}   editor: ${editor.engine ? "YES" : "no"}  ← positive control`);
  console.log(`    jenosize-ui/carousel         ${kb(carousel.size).padStart(9)}   embla:  ${carousel.carousel ? "YES" : "no"}  ← positive control`);

  const engineErrors = [];
  if (control.engine) engineErrors.push("dist/button.js reaches @tiptap/* or prosemirror-* through the built chunk graph");
  if (!editor.engine) {
    engineErrors.push("dist/rich-text-editor.js does NOT reach the engine — the probe cannot fail, so the button result above proves nothing");
  }
  if (control.carousel) engineErrors.push("dist/button.js reaches embla-carousel through the built chunk graph");
  if (!carousel.carousel) {
    engineErrors.push("dist/carousel.js does NOT reach embla-carousel — the probe cannot fail, so the button result above proves nothing about it");
  }

  if (engineErrors.length > 0) {
    console.error("\n✖ the editor engine is not contained:");
    for (const e of engineErrors) console.error(`  ${e}`);
    console.error("\n  A component subpath must not pull ProseMirror. Look for a helper that moved out of");
    console.error("  `src/components/rich-text-editor/` into shared code (`src/lib/`, a barrel), which puts");
    console.error("  it in a tsup chunk both entries import. `pnpm engine:check` covers the source-level");
    console.error("  half of this rule; this is the built-artefact half, and only this one sees chunks.");
    process.exit(1);
  }

  console.log("✓ engine isolation OK — a component subpath ships no editor");
} else {
  /* Not silently skipped: a gate that quietly passes when its input is missing is the "passing check
   * on the wrong artifact" failure this repo has paid for more than once. */
  console.error("\n✖ dist/button.js, dist/rich-text-editor.js or dist/carousel.js is missing — run `pnpm build` first");
  process.exit(1);
}
