#!/usr/bin/env node
// jenosizeui `seamless` convention gate.
//
//   pnpm seamless:check       — fail on a fake-seamless className hack, a non-canonical spelling,
//                               or a seamless-capable component that dropped its `seamless` prop
//   node scripts/check-seamless.mjs   — survey mode: print offenders, exit 0
//
// WHY: an embeddable control that must sit FLUSH inside an `<Input>` add-on slot (a Copy button,
// a protocol/currency picker) exposes a boolean `seamless` prop that drops its own box
// (radius/shadow/ring/bg + offset focus outline). The mechanism + divider/bleed live once in
// `src/lib/seamless.tsx`; callers never hand-roll it. This gate keeps that true. (House rule —
// AGENTS.md §4; full policy in docs/seamless-policy.md.)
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
const FORBIDDEN_NAME = /^\s*(borderless|bare|flush|unstyled|naked)\??:/;

// Rule 3 — every seamless-capable component must keep declaring its `seamless` prop.
const SEAMLESS_CAPABLE = ["src/components/button/Button.tsx", "src/components/select/Select.tsx", "src/components/select/NativeSelect.tsx"];
const DECLARES_SEAMLESS = /^\s*seamless\??:/m;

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

const missingProp = SEAMLESS_CAPABLE.filter((f) => !DECLARES_SEAMLESS.test(readFileSync(join(ROOT, f), "utf8")));

const check = process.argv.includes("--check");
const total = hackHits.length + nameHits.length + missingProp.length;

if (total === 0) {
  console.log(`✓ seamless OK — no fake-seamless hacks, canonical naming, ${SEAMLESS_CAPABLE.length} capable component(s) declare \`seamless\``);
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

if (check) process.exit(1);
console.log(`\n(survey — ${total} issue(s); run with --check to gate)`);
