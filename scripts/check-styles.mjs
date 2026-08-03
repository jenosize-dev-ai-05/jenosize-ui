#!/usr/bin/env node
// jenosizeui precompiled-stylesheet gate.
//
//   pnpm styles:check   — fail if a semantic-token utility the sources use is absent from dist/styles.css
//   pnpm styles:audit   — survey mode: print the report, exit 0
//
// WHY: `src/styles/styles.css` uses `@import "tailwindcss" source(none)` plus explicit `@source`
// globs, so ONLY the listed directories are scanned. `../lib` was missing — and since
// `src/lib/color.ts` is the source of truth for the whole colour axis (a component imports the
// class string rather than spelling it), the shipped `jenosizeui/styles.css` had no
// `hover:bg-bg-brand-hover`, no `bg-bg-neutral-solid`, no solid hover fills, no
// `text-utility-*-accent` and no skeleton widths. Every consumer on the documented precompiled
// path got a primary Button with no hover fill.
//
// It was invisible three ways: `pnpm build` succeeded, `pnpm contrast` reads theme.css rather than
// dist, and dev is fine because Vite's own Tailwind plugin scans the whole repo. Only the shipped
// artifact was wrong.
//
// SCOPE: deliberately narrow. This checks utilities that name OUR OWN semantic roles
// (`bg-bg-*`, `text-fg-*`, `ring-ring*`, `border-border*`, `*-utility-*`) — the vocabulary
// `theme.css` defines and `@source` omissions actually break. It does NOT try to extract every
// Tailwind class in the repo: a gate that guesses at `flex` vs a word inside a sentence produces
// false positives, and a gate with false positives is one people learn to bypass.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SHEET = join(ROOT, "dist/styles.css");
const SCAN = ["src/components", "src/lib", "src/form", "src/theme"];

/**
 * A utility naming one of our semantic roles, with any leading variants (`hover:`, `data-[x]:`).
 *
 * Bounded by lookaround rather than by consuming whitespace: a leading `(?:^|\s)` would miss the
 * FIRST class in every string literal (preceded by the quote, not a space) and, because the match
 * ate the separator, every other class in a run. `:` is excluded from the left lookbehind so the
 * bare tail of `hover:bg-bg-brand-hover` is not also reported as its own class.
 */
const SEMANTIC_UTILITY =
  /(?<![\w:/\-[])((?:[a-z0-9-]+(?:\/[a-z0-9-]+)?(?:\[[^\]\s]*\])?:)*(?:bg-bg|text-fg|ring-ring|border-border|(?:bg|text|ring|border)-utility)-[a-z0-9-]+)(?![\w-])/g;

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

const missing = [...used].filter(([cls]) => !sheet.includes(toSelector(cls))).sort(([a], [b]) => a.localeCompare(b));

const check = process.argv.includes("--check");

if (missing.length === 0) {
  console.log(`✓ dist/styles.css complete — ${used.size} semantic-token utilities used by src/, every one emitted`);
  process.exit(0);
}

console.error("✖ semantic-token utilities used by src/ but ABSENT from the shipped dist/styles.css:\n");
for (const [cls, files] of missing)
  console.error(`  ${cls}\n      used by ${[...files].slice(0, 3).join(", ")}${files.size > 3 ? ` (+${files.size - 3} more)` : ""}`);
console.error("\n  A consumer importing `jenosizeui/styles.css` gets these as no-ops — the component renders unstyled.");
console.error("  Almost always a missing `@source` glob in src/styles/styles.css: it uses `source(none)`, so only");
console.error("  the listed directories are scanned. Add the directory those files live in.\n");

if (check) process.exit(1);
console.error(`(survey — ${missing.length} missing utility/utilities; run with --check to gate)`);
process.exit(0);
