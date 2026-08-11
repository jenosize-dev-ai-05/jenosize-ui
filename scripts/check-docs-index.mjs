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
// FOUR assertions, all keyed on the SLUG rather than a display name — spec H1s are deliberately
// inconsistent ("Date input" vs "DatePicker · DateRangePicker · …"), so a name-derived check would
// be a gate about prose:
//
//   1. every `docs/components/<slug>.md` is linked from `docs/README.md`;
//   2. `README.md`'s `## Components (N)` count matches the component set, and every component's name
//      appears in the list under it;
//   3. every name that list advertises is really exported from `src/index.ts` — the reverse
//      direction, so the front page can't promise an export that does not exist.
//   4. the icon-catalogue sentence beside that list is true: its SUBPATH set matches package.json
//      `exports`, and its rounded glyph count is within 5% of what the generated families export.
//
// Assertion 4 exists because the count is excluded from assertion 2 (`icons` is NOT_A_COMPONENT — a
// family, not a component) and nothing replaced that coverage. The README therefore advertised a
// `/icons/file` subpath for however long since `@untitledui/file-icons` was deleted — a front-page
// import instruction that resolves to nothing — beside a "~1,900" count that had been true at 1,900
// and was 2,643 by the time anyone read it. Both halves are DERIVED here, so neither can rot again:
// a family added or dropped moves the subpath set, and a `pnpm gen:icons` that changes the total by
// more than 5% forces the sentence to be rewritten.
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
  // Its count + subpath list are not unchecked, though — assertion 4 below derives both.
  ["icons", "a generated multi-thousand-glyph catalogue on the jenosize-ui/icons* subpaths — a family, not a component"],
  // The chart FAMILY overview. It owns what all six chart specs share (the hidden engine, the two
  // palettes, formatValue, the accessibility model, the token table) so those sections live in one
  // place instead of drifting across six copies. There is no `chart` slug, export or page.
  ["chart", "the chart family overview — shared concepts for the six *-chart specs, not a component"],
  // The non-component utilities the library exports — today `token()`, a function in `src/lib`
  // shipped at `jenosize-ui/helper`. There is no `Helper` export and no `src/components/helper/`.
  ["helper", "the helpers spec — `token()` and friends live in src/lib, not in src/components"],
  // App-level configuration: `JenosizeUIProvider` renders three nested contexts and no DOM, so it is
  // not a control the component COUNT is about. It is also the one slug whose exported name is not
  // the PascalCase of itself — the export is `JenosizeUIProvider`, and there is no `Provider` — so
  // assertion 3 would demand a name that must never exist. It ships from src/provider/ on the
  // `jenosize-ui/provider` subpath; its spec is reachable from docs/README.md's policy list.
  ["provider", "app-level configuration on the jenosize-ui/provider subpath — three contexts, no DOM; the export is `JenosizeUIProvider`"],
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

// ─── 4) the icon-catalogue sentence is true ──────────────────────────────────
/* The families, derived from what a consumer can actually import. `./icons` is the core one; the rest
 * are `./icons/<family>` and appear in the README as the bare `/<family>` suffix. */
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const iconSubpaths = Object.keys(pkg.exports ?? {}).filter((k) => k === "./icons" || k.startsWith("./icons/"));
const families = iconSubpaths.map((k) => k.replace(/^\.\/icons\/?/, "")).filter(Boolean);

/* The total the sentence rounds. Counted from the GENERATED barrels rather than the source files,
 * because that is the surface: `flag` ships two exports per flag (rect + square), so a file count
 * would understate it by 271. `type` re-exports are not glyphs and do not count. */
let iconExports = 0;
for (const k of iconSubpaths) {
  const family = k.replace(/^\.\/icons\/?/, "") || "core";
  const barrel = join(ROOT, `src/components/icons/${family}/index.ts`);
  if (!existsSync(barrel)) {
    fail(`package.json exports "${k}" but src/components/icons/${family}/index.ts does not exist — the subpath resolves to nothing.`);
    continue;
  }
  for (const line of readFileSync(barrel, "utf8").split("\n")) {
    if (!line.startsWith("export")) continue;
    const braced = /export\s*\{([^}]*)\}/.exec(line);
    if (braced) iconExports += braced[1].split(",").filter((n) => n.trim() && !n.includes("type ")).length;
    else if (/^export (const|function|class)\s+\w/.test(line)) iconExports++;
  }
}

/* The sentence itself: a bolded `~N,NNN-icon catalogue` followed by the parenthesised subpath list.
 * Matched as one unit so a README that dropped the sentence fails rather than silently passing. */
const iconSentence = /\*\*~?([\d,]+)-icon catalogue\*\*[^(]*\(([^)]*)\)/.exec(readme);
if (!iconSentence) {
  fail("README.md has no `**~N,NNN-icon catalogue** (…subpaths…)` sentence — the gate reads the count and the subpath list from it.");
} else {
  const claimed = Number(iconSentence[1].replaceAll(",", ""));
  /* 5%, because the count is DELIBERATELY rounded — a README that tracked the exact total would
   * churn on every upstream Lucide bump. A stale-by-a-whole-family claim clears that band easily:
   * the "~1,900" this assertion was written for was 28% low. */
  const drift = Math.abs(claimed - iconExports) / iconExports;
  if (drift > 0.05) {
    fail(
      `README.md advertises a "~${iconSentence[1]}-icon catalogue" but the generated families export ${iconExports} ` +
        `(${(drift * 100).toFixed(0)}% off, tolerance 5%). Round the real total and update the sentence.`
    );
  }

  /* Every family the sentence lists must be a real subpath, and every real subpath must be listed —
   * both directions, because the failure that motivated this was the FORMER: `/file` outlived the
   * `@untitledui/file-icons` deletion and stayed a front-page import instruction for nothing. */
  const listed = [...iconSentence[2].matchAll(/`\/([a-z-]+)`/g)].map((m) => m[1]);
  const phantomFamilies = listed.filter((f) => !families.includes(f));
  const unlistedFamilies = families.filter((f) => !listed.includes(f));
  if (phantomFamilies.length > 0) {
    fail(
      `README.md advertises icon subpath(s) package.json does not export: ${phantomFamilies.map((f) => `/${f}`).join(", ")} — delete them from the sentence.`
    );
  }
  if (unlistedFamilies.length > 0) {
    fail(`README.md's icon sentence omits shipped subpath(s): ${unlistedFamilies.map((f) => `/${f}`).join(", ")} — add them.`);
  }
}

// ─── report ──────────────────────────────────────────────────────────────────
if (findings.length === 0) {
  console.log(
    `✓ docs index OK — ${slugs.length} specs all linked; README lists ${components.length} components, every name exported; ` +
      `icon sentence matches ${iconExports} export(s) across ${iconSubpaths.length} subpath(s)`
  );
  process.exit(0);
}
console.error(`✖ docs index: ${findings.length} finding(s)\n`);
for (const f of findings) console.error(`  • ${f}`);
process.exit(check ? 1 : 0);
