#!/usr/bin/env node
// jenosizeui deterministic component gate (the shared contract binding the
// generator, the new-component skill, and hand-written code).
//
//   pnpm check:component <name>
//
// Asserts: component/spec/page files exist; the barrel exports <Name>; the spec
// keeps the required _TEMPLATE sections (no leftover <ComponentName> placeholder);
// the registry entry is status:"ready" wired to <Name>Page; and the component has
// NO raw Tailwind ramp stops (same vocabulary as eslint), `/* raw-ramp-ok */` aside.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const pascal = (slug) =>
  slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");

// Same vocabulary as eslint.config.mjs / the guardrail hook.
const RAMP =
  "(?:gray|brand|success|warning|error|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
const PROP = "(?:bg|text|border|ring|from|via|to|fill|stroke|outline|divide|accent|caret|decoration|placeholder)";
const STOP = "(?:25|50|100|200|300|400|500|600|700|800|900|950)";
const RAMP_RE = new RegExp(`${PROP}-${RAMP}-${STOP}`);

const REQUIRED_SECTIONS = ["## Anatomy", "## Usage", "## Props", "## Variants", "## States", "## Tokens used", "## Accessibility"];

function main() {
  const slug = process.argv[2];
  if (!slug) {
    console.error("usage: pnpm check:component <name>");
    process.exit(1);
  }
  const NAME = pascal(slug);
  const errors = [];

  const compPath = join(ROOT, `src/components/${slug}/${NAME}.tsx`);
  const specPath = join(ROOT, `docs/components/${slug}.md`);
  const pagePath = join(ROOT, `playground/pages/${NAME}Page.tsx`);

  // 1) files exist
  for (const [label, path] of [
    ["component", compPath],
    ["spec", specPath],
    ["page", pagePath],
  ]) {
    if (!existsSync(path)) errors.push(`missing ${label}: ${path.replace(ROOT + "/", "")}`);
  }

  // 2) barrel export
  const index = readFileSync(join(ROOT, "src/index.ts"), "utf8");
  if (!index.includes(`./components/${slug}/${NAME}`)) {
    errors.push(`src/index.ts does not export ./components/${slug}/${NAME}`);
  }

  // 3) spec sections + no leftover placeholder
  if (existsSync(specPath)) {
    const spec = readFileSync(specPath, "utf8");
    for (const section of REQUIRED_SECTIONS) {
      if (!spec.includes(section)) errors.push(`spec missing section "${section}"`);
    }
    if (spec.includes("<ComponentName>")) errors.push("spec still has the <ComponentName> placeholder");
  }

  // 4) registry: ready + wired to <Name>Page, not a leftover todo()
  const registry = readFileSync(join(ROOT, "playground/components-registry.ts"), "utf8");
  if (new RegExp(`todo\\(\\s*"${slug}"`).test(registry)) {
    errors.push(`registry still has todo("${slug}") — flip it to a ready entry`);
  } else {
    const entryRe = new RegExp(`slug:\\s*"${slug}"[\\s\\S]{0,160}?status:\\s*"ready"`);
    if (!entryRe.test(registry)) errors.push(`registry has no ready entry for "${slug}"`);
    if (!registry.includes(`page: ${NAME}Page`)) errors.push(`registry entry not wired to ${NAME}Page`);
  }

  // 5) token discipline — no raw ramp stops in the component (raw-ramp-ok aside)
  if (existsSync(compPath)) {
    const lines = readFileSync(compPath, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (RAMP_RE.test(line) && !line.includes("raw-ramp-ok")) {
        errors.push(`raw ramp stop in ${NAME}.tsx:${i + 1} -> ${line.trim().slice(0, 80)}`);
      }
    });
  }

  if (errors.length > 0) {
    console.error(`\ncheck:component ${slug} — FAILED (${errors.length}):`);
    for (const e of errors) console.error("  ✗ " + e);
    console.error("");
    process.exit(1);
  }
  console.warn(`check:component ${slug} — OK ✓`);
}

main();
