#!/usr/bin/env node
// jenosize-ui `seamless` convention gate.
//
//   pnpm seamless:check       — fail on a fake-seamless className hack, a non-canonical spelling,
//                               a seamless-capable component that dropped its `seamless` prop, or
//                               one that stopped importing the shared recipe
//   node scripts/check-seamless.mjs   — survey mode: print offenders, exit 0
//
// WHY: a control placed inside another control's slot exposes a boolean `seamless` prop meaning
// "take that from the host, not from me" — it drops its own box (Button/Select/NativeSelect) or its
// own color (Badge). Both recipes, plus the divider/bleed, live once in `src/lib/seamless.tsx`;
// nobody hand-rolls a third one. This gate keeps that true. (House rule — AGENTS.md §4; full policy
// in docs/seamless-policy.md.)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENTS = join(ROOT, "src/components");
const PLAYGROUND = join(ROOT, "playground");

// Rule 1 — the fake-seamless className hack: a control's box stripped by hand instead of the
// `seamless` prop. The unmistakable cluster is `rounded-none` + `shadow-none` + (`ring-0`|`border-0`)
// on one line. (`src/lib/seamless.tsx` owns the canonical `SEAMLESS_BOX` string and is not scanned.)
const hasHack = (line) => /\brounded-none\b/.test(line) && /\bshadow-none\b/.test(line) && (/\bring-0\b/.test(line) || /\bborder-0\b/.test(line));

// Rule 2 — a non-canonical spelling of the affordance (only `seamless` is allowed).
//
// Anchored to `: boolean` because the affordance IS a boolean prop. Without that anchor the pattern
// also matched an object-literal KEY, and a style map is not a prop: `AREA_BAND` in
// `src/components/chart/shared.ts` legitimately keys a `detached | flush` union on where an area's
// fill sits against its own stroke, which has nothing to do with dropping a box inside a host's
// slot. Same failure the slots gate had — the fix is the regex's precision, never an allowlist.
const FORBIDDEN_NAME = /^\s*(borderless|bare|flush|unstyled|naked)\??:\s*boolean\b/;

// Rules 3+4 — every seamless-capable component must keep declaring its `seamless` prop AND must
// take its recipe from `src/lib/seamless.tsx` (both mechanisms live there) instead of inlining a
// third variant of the affordance, which is how the convention silently forks.
const SEAMLESS_CAPABLE = [
  "src/components/button/Button.tsx",
  "src/components/select/Select.tsx",
  "src/components/select/NativeSelect.tsx",
  // Badge is seamless via COLOR-inherit (not box-strip) — see docs/seamless-policy.md "Mechanism A".
  "src/components/badge/Badge.tsx",
  // Indicator is Mechanism A's other member: a DOT inherits the host color at full strength
  // (`bg-current`, no wash) plus a flat 6px box. It is what a `<Badge>`'s leading status dot became.
  "src/components/indicator/Indicator.tsx",
];
const DECLARES_SEAMLESS = /^\s*seamless\??:/m;
const IMPORTS_RECIPE = /from\s+"(?:\.\.\/)+lib\/seamless"/;

/** Every *.ts / *.tsx under `dir`, excluding tests. */
function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...sourceFiles(p));
    else if (/\.tsx?$/.test(name) && !name.includes(".test.")) out.push(p);
  }
  return out;
}

const rel = (p) => p.slice(ROOT.length + 1);
const hackHits = [];
const nameHits = [];

for (const file of [...sourceFiles(COMPONENTS), ...sourceFiles(PLAYGROUND)]) {
  const lines = readFileSync(file, "utf8").split("\n");
  const inComponents = file.startsWith(COMPONENTS);
  lines.forEach((line, i) => {
    if (hasHack(line)) hackHits.push({ file: rel(file), line: i + 1 });
    // The naming rule only applies to library component prop declarations.
    if (inComponents) {
      const m = line.match(FORBIDDEN_NAME);
      if (m) nameHits.push({ file: rel(file), line: i + 1, name: m[1] });
    }
  });
}

const missingProp = [];
const missingRecipe = [];
for (const f of SEAMLESS_CAPABLE) {
  const src = readFileSync(join(ROOT, f), "utf8");
  if (!DECLARES_SEAMLESS.test(src)) missingProp.push(f);
  if (!IMPORTS_RECIPE.test(src)) missingRecipe.push(f);
}

const check = process.argv.includes("--check");
const total = hackHits.length + nameHits.length + missingProp.length + missingRecipe.length;

if (total === 0) {
  console.log(
    `✓ seamless OK — no fake-seamless hacks, canonical naming, ${SEAMLESS_CAPABLE.length} capable component(s) declare \`seamless\` and import the shared recipe`
  );
  process.exit(0);
}

if (hackHits.length) {
  console.error("✖ fake-seamless className hack — strip the box with the `seamless` prop, not classes (docs/seamless-policy.md):\n");
  for (const h of hackHits)
    console.error(`  ${h.file}:${h.line}  ✗ rounded-none + shadow-none + ring-0/border-0  →  use \`seamless\` on <Button>/<Select>/<NativeSelect>`);
}
if (nameHits.length) {
  console.error("\n✖ non-canonical affordance name — the boxless mode is always spelled `seamless`:\n");
  for (const n of nameHits) console.error(`  ${n.file}:${n.line}  ✗ ${n.name}  →  rename to \`seamless\``);
}
if (missingProp.length) {
  console.error("\n✖ seamless-capable component is missing its `seamless` prop:\n");
  for (const f of missingProp) console.error(`  ${f}  ✗ no \`seamless?:\` declaration (remove it from SEAMLESS_CAPABLE or restore the prop)`);
}
if (missingRecipe.length) {
  console.error("\n✖ seamless-capable component does not import the shared recipe from `src/lib/seamless.tsx`:\n");
  for (const f of missingRecipe)
    console.error(`  ${f}  ✗ no \`from "../../lib/seamless"\`  →  compose SEAMLESS_COLOR (color-inherit) or SEAMLESS_CONTROL/SEAMLESS_BOX (box-strip)`);
  console.error("\n  Both mechanisms live in that one module on purpose — an inlined recipe forks the affordance (docs/seamless-policy.md).");
}

if (check) process.exit(1);
console.log(`\n(survey — ${total} issue(s); run with --check to gate)`);
