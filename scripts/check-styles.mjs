#!/usr/bin/env node
// jenosize-ui precompiled-stylesheet gate.
//
//   pnpm styles:check   — fail if a semantic-token utility the sources use is absent from dist/styles.css
//   pnpm styles:audit   — survey mode: print the report, exit 0
//
// WHY: `src/styles/styles.css` uses `@import "tailwindcss" source(none)` plus explicit `@source`
// globs, so ONLY the listed directories are scanned. `../lib` was missing — and since
// `src/lib/color.ts` is the source of truth for the whole colour axis (a component imports the
// class string rather than spelling it), the shipped `jenosize-ui/styles.css` had no
// `hover:bg-bg-brand-hover`, no `bg-bg-neutral-solid`, no solid hover fills, no
// `text-utility-*-accent` and no skeleton widths. Every consumer on the documented precompiled
// path got a primary Button with no hover fill.
//
// It was invisible three ways: `pnpm build` succeeded, `pnpm contrast` reads theme.css rather than
// dist, and dev is fine because Vite's own Tailwind plugin scans the whole repo. Only the shipped
// artifact was wrong.
//
// SCOPE: deliberately narrow. This checks utilities that name OUR OWN semantic roles — the
// vocabulary `theme.css` defines and `@source` omissions actually break. It does NOT try to extract
// every Tailwind class in the repo: a gate that guesses at `flex` vs a word inside a sentence
// produces false positives, and a gate with false positives is one people learn to bypass.
//
// The vocabulary is DERIVED from `theme.css` via `scripts/theme-lib.mjs`, never spelled here. It
// used to be a hard-coded stem alternation (`bg-bg|text-fg|ring-ring|border-border|*-utility`), and
// that shape is the most dangerous one a gate can have: retire those stems in a rename and the regex
// does not FAIL, it matches NOTHING — and this gate, the only one that can catch a corrupted class
// name, prints `✓ 0 semantic-token utilities used` and exits 0. Deriving it also fixed a defect the
// narrow version shipped with: it never saw the CROSS-LAYER spellings (`stroke-border`,
// `fill-fg-subtle`, `divide-border`, `bg-border`, `ring-bg`), which are live and numerous.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import { ROOT, allSemanticClasses, semanticUtilityRe } from "./theme-lib.mjs";

const SHEET = join(ROOT, "dist/styles.css");
const SCAN = ["src/components", "src/lib", "src/form", "src/theme"];

/** Every spelling `theme.css` can produce — long AND mirrored-short — with variants and opacity. */
const SEMANTIC_UTILITY = semanticUtilityRe();

/* SELF-TEST: the pattern must match every class its own vocabulary can produce.
 *
 * `used.size === 0` (below) catches TOTAL blindness. This catches PARTIAL blindness, which is worse
 * because the gate keeps printing a plausible number. It has already happened once: the pattern was
 * built from `--color-*` roles only, so when the token layer grew a property-scoped mirror the SHORT
 * spellings (`bg-primary`, `text-secondary`) stopped matching — 88 of 204 utilities were counted and
 * the gate reported completeness over the 88. */
{
  const blind = allSemanticClasses().filter((c) => {
    SEMANTIC_UTILITY.lastIndex = 0;
    const m = SEMANTIC_UTILITY.exec(c);
    return !m || m[1] !== c;
  });
  if (blind.length) {
    console.error(`✖ SEMANTIC_UTILITY does not match ${blind.length} class(es) its own vocabulary produces — the pattern is stale:\n`);
    for (const c of blind.slice(0, 12)) console.error(`  ${c}`);
    if (blind.length > 12) console.error(`  … +${blind.length - 12} more`);
    console.error("\n  A gate that matches only part of the vocabulary still prints a number, which is why this is checked.\n");
    process.exit(1);
  }
  // MUST reset. `SEMANTIC_UTILITY` is a /g regex, so the last `exec` above leaves `lastIndex` mid-
  // string — and `String.prototype.matchAll` COPIES `lastIndex` onto the matcher it clones. Leave it
  // set and the main scan below starts every string literal at an offset, silently losing matches
  // (measured: 203 classes found became 138). The self-test would then have caused exactly the
  // partial blindness it exists to detect.
  SEMANTIC_UTILITY.lastIndex = 0;
}

/** Escape a class name the way Tailwind writes it into a selector (`hover\:bg-bg-brand-hover`). */
const toSelector = (cls) => "." + cls.replace(/[:[\]/.]/g, (ch) => `\\${ch}`);

function sourceFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(f) && !/\.(test|test-d)\.tsx?$/.test(f)) out.push(p);
    }
  };
  if (existsSync(dir)) walk(dir);
  return out;
}

if (!existsSync(SHEET)) {
  console.error("✖ dist/styles.css is missing — run `pnpm build` first (this gate checks the SHIPPED artifact, not the sources).");
  process.exit(1);
}
const sheet = readFileSync(SHEET, "utf8");

// class → the files that use it
const used = new Map();
for (const dir of SCAN) {
  for (const file of sourceFiles(join(ROOT, dir))) {
    // Comments first: a class name in prose is not a usage, and a doc comment that quotes one in
    // backticks would otherwise read as a template literal. (Tailwind's own scan is dumber and may
    // emit it anyway — a spurious extra rule is harmless; a spurious FAILURE here is not.)
    const src = readFileSync(file, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    // Then string literals only — that is where a class actually gets applied.
    for (const lit of src.match(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g) ?? []) {
      for (const m of lit.matchAll(SEMANTIC_UTILITY)) {
        const cls = m[1];
        if (!used.has(cls)) used.set(cls, new Set());
        used.get(cls).add(file.slice(ROOT.length + 1));
      }
    }
  }
}

// A gate that matched nothing is broken, not green. `used` is empty only if the derived vocabulary
// no longer describes the tree — the exact silent failure that made this whole file worth
// rewriting. Fail here rather than report completeness over an empty set.
if (used.size === 0) {
  console.error("✖ SEMANTIC_UTILITY matched nothing across " + SCAN.join(", ") + ".");
  console.error("  That is not 'no semantic utilities are used' — it is a broken vocabulary.");
  console.error("  The pattern is built from theme.css by scripts/theme-lib.mjs; check that the");
  console.error("  @theme block still parses and that roleNames() is non-empty.\n");
  process.exit(1);
}

const missing = [...used].filter(([cls]) => !sheet.includes(toSelector(cls))).sort(([a], [b]) => a.localeCompare(b));

const check = process.argv.includes("--check");

if (missing.length === 0) {
  console.log(`✓ dist/styles.css complete — ${used.size} semantic-token utilities used by src/, every one emitted`);
  process.exit(0);
}

console.error("✖ semantic-token utilities used by src/ but ABSENT from the shipped dist/styles.css:\n");
for (const [cls, files] of missing)
  console.error(`  ${cls}\n      used by ${[...files].slice(0, 3).join(", ")}${files.size > 3 ? ` (+${files.size - 3} more)` : ""}`);
console.error("\n  A consumer importing `jenosize-ui/styles.css` gets these as no-ops — the component renders unstyled.");
console.error("  Almost always a missing `@source` glob in src/styles/styles.css: it uses `source(none)`, so only");
console.error("  the listed directories are scanned. Add the directory those files live in.\n");

if (check) process.exit(1);
console.error(`(survey — ${missing.length} missing utility/utilities; run with --check to gate)`);
process.exit(0);
