#!/usr/bin/env node
// The docs-INDEX gate — the two hand-written lists that tell a reader what exists.
//
//   pnpm docs:index    — report
//   pnpm index:check   — same, non-zero exit on any finding (FAST gate; reads source + markdown)
//
// `pnpm docs:check` already gates every spec's PROP TABLE against its source. Nothing gated the
// layer above it: whether the spec is REACHABLE at all. Both lists had rotted silently —
// `README.md` claimed "Components (28)" while 36 shipped, and `docs/README.md`'s index was missing
// twelve entire specs (table, tree, card, callout, popover, progress, date-picker, …). A component
// nobody can find from the front page is undocumented in the only sense that matters, and this is
// exactly the kind of drift a human never notices: the list still looks like a list.
//
// THREE assertions, all keyed on the SLUG rather than a display name — spec H1s are deliberately
// inconsistent ("Date input" vs "DatePicker · DateRangePicker · …"), so a name-derived check would
// be a gate about prose:
//
//   1. every `docs/components/<slug>.md` is linked from `docs/README.md`;
//   2. `README.md`'s `## Components (N)` count matches the component set, and every component's name
//      appears in the list under it;
//   3. every name that list advertises is really exported from `src/index.ts` — the reverse
//      direction, so the front page can't promise an export that does not exist.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");

/**
 * Specs that are NOT a component, so they belong in the docs index but not in the component COUNT.
 * Keep this reasoned and tiny — it is the only place the two lists are allowed to differ.
 */
const NOT_A_COMPONENT = new Map([
  ["icons", "a generated ~1,900-glyph catalogue on the jenosize-ui/icons* subpaths — a family, not a component"],
  // The chart FAMILY overview. It owns what all six chart specs share (the hidden engine, the two
  // palettes, formatValue, the accessibility model, the token table) so those sections live in one
  // place instead of drifting across six copies. There is no `chart` slug, export or page.
  ["chart", "the chart family overview — shared concepts for the six *-chart specs, not a component"],
]);

/**
 * Slugs whose exported name is not the PascalCase of the slug. One entry today; a second spelling
 * belongs here rather than in a widened regex, so the mismatch stays visible.
 */
const NAME_ALIAS = new Map([
  ["radio", "RadioGroup"], // the group is the public control; a lone radio is never rendered alone
  ["date-picker", "DatePicker"], // the spec covers four; DatePicker is the one the index advertises
]);

const pascal = (slug) =>
  slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");

const nameOf = (slug) => NAME_ALIAS.get(slug) ?? pascal(slug);

const findings = [];
const fail = (msg) => findings.push(msg);

// ─── the shipped set, derived from the spec files themselves ─────────────────
const SPECS_DIR = join(ROOT, "docs/components");
const slugs = readdirSync(SPECS_DIR)
  .filter((f) => f.endsWith(".md") && f !== "_TEMPLATE.md")
  .map((f) => f.replace(/\.md$/, ""))
  .sort();
const components = slugs.filter((s) => !NOT_A_COMPONENT.has(s));

// ─── 1) docs/README.md links every spec ──────────────────────────────────────
const docsIndex = readFileSync(join(ROOT, "docs/README.md"), "utf8");
const unlinked = slugs.filter((s) => !docsIndex.includes(`./components/${s}.md`));
if (unlinked.length > 0) {
  fail(
    `docs/README.md does not link ${unlinked.length} spec(s): ${unlinked.join(", ")}\n` +
      `    Add each as \`- [<slug>](./components/<slug>.md)\` in the Component index.`
  );
}

// ─── 2) README.md's count + names ────────────────────────────────────────────
const readme = readFileSync(join(ROOT, "README.md"), "utf8");
const heading = /^##\s+Components\s*\((\d+)\)\s*$/m.exec(readme);
if (!heading) {
  fail("README.md has no `## Components (N)` heading — the gate reads the count from it.");
} else {
  const claimed = Number(heading[1]);
  if (claimed !== components.length) {
    fail(
      `README.md says "Components (${claimed})" but ${components.length} components ship (one spec each, ${[...NOT_A_COMPONENT.keys()].join("/")} excluded).`
    );
  }

  /* Only the block BETWEEN this heading and the next one. Matching the whole file would let a name
   * mentioned anywhere — a quick-start snippet, a prose aside — satisfy the list. */
  const after = readme.slice(heading.index + heading[0].length);
  const block = after.split(/^##\s+/m)[0] ?? "";
  const absent = components.map(nameOf).filter((n) => !new RegExp(`\\b${n}\\b`).test(block));
  if (absent.length > 0) fail(`README.md's component list is missing: ${absent.join(", ")}`);
}

// ─── 3) every advertised name is a real export ───────────────────────────────
const barrel = readFileSync(join(ROOT, "src/index.ts"), "utf8");
const phantom = components.map(nameOf).filter((n) => !new RegExp(`\\b${n}\\b`).test(barrel));
if (phantom.length > 0) {
  fail(`name(s) in the index that src/index.ts does not export: ${phantom.join(", ")} — fix the barrel, the alias map, or the list.`);
}

// A spec with no component source is a doc for something that does not exist.
for (const slug of components) {
  if (!existsSync(join(ROOT, `src/components/${slug}`))) {
    fail(`docs/components/${slug}.md has no src/components/${slug}/ — delete the spec or add it to NOT_A_COMPONENT with a reason.`);
  }
}

// ─── report ──────────────────────────────────────────────────────────────────
if (findings.length === 0) {
  console.log(`✓ docs index OK — ${slugs.length} specs all linked; README lists ${components.length} components, every name exported`);
  process.exit(0);
}
console.error(`✖ docs index: ${findings.length} finding(s)\n`);
for (const f of findings) console.error(`  • ${f}`);
process.exit(check ? 1 : 0);
