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
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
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
