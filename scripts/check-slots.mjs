#!/usr/bin/env node
// jenosizeui slot-naming gate.
//
//   pnpm slots:check       — fail if a component declares a leading/trailing content slot
//                            under a non-canonical name (CI / pre-commit)
//   node scripts/check-slots.mjs   — survey mode: print offenders, exit 0
//
// WHY: a component's leading/trailing content slot (the ReactNode you drop an <Avatar>,
// <Badge>, icon, or dot into) is ALWAYS named `leading` / `trailing` — never `leadingIcon`,
// `trailingIcon`, `startIcon`, or `endIcon`. One name across the whole library so a reader
// (and the code-gen) never has to remember which component spells it which way. The slot is
// node-typed on purpose: the caller composes the node and owns its size; the control just
// places it. (House rule — AGENTS.md §4.)
//
// Scope: this flags ONLY the `*Icon` / start/end antipattern. Text affixes (`prefix`/`suffix`),
// single-icon controls (`ButtonUtility.icon`), and interactive add-ons (`leadingAddon`/
// `trailingAddon`) are DIFFERENT concepts and intentionally out of scope.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENTS = join(ROOT, "src/components");

// A forbidden slot-prop DECLARATION: `leadingIcon?: …`, `startIcon: …`, `prefix: …`, etc.
// (line-anchored so comments / string literals / usages that merely mention the word don't trip it).
const FORBIDDEN = /^\s*(leadingIcon|trailingIcon|startIcon|endIcon|iconLeading|iconTrailing|prefix|suffix)\??:/;
const SUGGEST = {
  leadingIcon: "leading",
  trailingIcon: "trailing",
  startIcon: "leading",
  endIcon: "trailing",
  iconLeading: "leading",
  iconTrailing: "trailing",
  // A text affix is a `leading` / `trailing` STRING (a string renders as muted affix text).
  prefix: "leading (a string)",
  suffix: "trailing (a string)",
};

/** Every *.ts / *.tsx under src/components, excluding tests. */
function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...sourceFiles(p));
    else if (/\.tsx?$/.test(name) && !name.includes(".test.")) out.push(p);
  }
  return out;
}

const offenders = [];
for (const file of sourceFiles(COMPONENTS)) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    const m = line.match(FORBIDDEN);
    if (m) offenders.push({ file: file.slice(ROOT.length + 1), line: i + 1, name: m[1], fix: SUGGEST[m[1]] });
  });
}

const check = process.argv.includes("--check");

if (!offenders.length) {
  console.log("✓ slot naming OK — every leading/trailing content slot uses the canonical `leading` / `trailing`");
  process.exit(0);
}

console.error("✖ non-canonical slot prop(s) — a leading/trailing content slot must be named `leading` / `trailing` (AGENTS.md §4):\n");
for (const o of offenders) console.error(`  ${o.file}:${o.line}  ✗ ${o.name}  →  rename to \`${o.fix}\``);
console.error("\n  The slot is a node you pass (an <Avatar>/<Badge>/icon/dot). Text affixes (prefix/suffix), a single-icon");
console.error("  control's `icon`, and interactive `leadingAddon`/`trailingAddon` are different concepts and NOT flagged.");

if (check) process.exit(1);
console.log(`\n(survey — ${offenders.length} offender(s); run with --check to gate)`);
