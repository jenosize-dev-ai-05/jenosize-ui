#!/usr/bin/env node
// jenosize-ui deterministic component gate (the shared contract binding the
// generator, the new-component skill, and hand-written code).
//
//   pnpm check:component <name>     — gate one component
//   pnpm check:components           — gate EVERY status:"ready" registry entry
//
// Asserts: component/spec/page/test files exist; the barrel exports <Name>; the spec
// keeps the required _TEMPLATE sections (no leftover <ComponentName> placeholder);
// the registry entry is status:"ready" wired to <Name>Page; the component's tests carry
// an axe assertion; and the component has NO raw Tailwind ramp stops (same vocabulary
// as eslint), `/* raw-ramp-ok */` aside.
//
// WAIVED slugs are skipped by design (documented reason), not silently.
import { existsSync, readdirSync, readFileSync } from "node:fs";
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

// Slugs the per-component gate does not apply to, with the reason it is waived.
// `form` ships from src/form/ on the `jenosize-ui/form` subpath (RHF + Zod adapter) —
// no src/components/ folder, no docs/components spec, no main-barrel export by design.
const WAIVED = new Map([
  ["form", "src/form/ subpath package (jenosize-ui/form) — conventional paths do not apply"],
  // The two Foundations pages document the TOKEN LAYER, not a component: there is no
  // src/components/colors, no `./colors` export and no prop table to write, because the thing
  // being documented is `src/styles/theme.css`. Both pages render entirely from the model
  // `pnpm tokens` generates, so their content cannot drift from what ships.
  // Keep this list identical to the one in scripts/catalog-lib.mjs — the duplication is
  // deliberate, and the two must not disagree.
  ["colors", "foundations page — documents the theme.css token layer; there is no src/components/colors"],
  ["typography", "foundations page — documents the type scale; there is no src/components/typography"],
  ["helper", "not a component — `token()` is a function in src/lib, shipped at `jenosize-ui/helper`; there is no src/components/helper"],
  // App-level CONFIGURATION, not a control: `JenosizeUIProvider` renders three nested contexts and
  // no DOM of its own. It ships from src/provider/ on the `jenosize-ui/provider` subpath (and the
  // main barrel), so the four conventional paths this gate derives — src/components/provider/
  // Provider.tsx, its test, and a `./components/provider/Provider` barrel line — are all wrong for
  // it. Note this waiver is NARROWER than the others above: `docs/components/provider.md` DOES
  // exist, so `catalog:check` needs no waiver and the MCP server serves its real prop table. Also
  // covered by src/provider/Provider.test.tsx (`link` at every site) plus
  // src/lib/{labels,locale}.integration.test.tsx for the other two concerns.
  ["provider", "app-level provider at src/provider/, shipped at `jenosize-ui/provider`; there is no src/components/provider (the spec DOES exist)"],
  [
    "icons",
    // A FAMILY, not a component: ~1,900 generated exports across six subpaths, with no `<Icons>` to
    // render, no variants/states of its own, and deliberately nothing in the main barrel (icons ship
    // from `jenosize-ui/icons*` so an app pays for only the family it imports). Inventing an `Icons`
    // component to satisfy this gate would be a shim that exists for the gate and nothing else.
    // It is not ungated: `pnpm icons:check` covers naming + generation freshness + no stray glyphs,
    // `pnpm treeshake:check` covers the bundle claim, and icons.test.tsx renders every one of them.
    "generated icon catalogue on the jenosize-ui/icons* subpaths — see docs/icon-policy.md",
  ],
]);

/**
 * Slugs whose component file is NOT `<Pascal(slug)>.tsx`, with the names it actually ships.
 *
 * NOT a waiver, and the distinction is the point: every other check still runs — spec sections, the
 * playground page, the registry wiring, the barrel export (per name), and the axe requirement. A
 * blanket `WAIVED` entry would have skipped the a11y check that both of `map`'s test files already
 * satisfy, which is how a waiver quietly becomes a hole.
 *
 * The table is EMPTY today, and that is a result rather than an accident: the map used to be its one
 * member, because the `map` slug shipped two components and neither could be called `Map` (a
 * `Map.tsx` shadows the JavaScript built-in — that episode cost a test file its real prop types).
 * `data-map` ships ONE component named for its slug, so the exception dissolved with the components
 * it was written for. Keep the mechanism: the next family will want it.
 */
const COMPONENT_FILES = new Map([]);

function checkOne(slug) {
  const NAME = pascal(slug);
  /** Every component this slug ships — `[NAME]` for all but the families above. */
  const NAMES = COMPONENT_FILES.get(slug) ?? [NAME];
  const errors = [];

  const specPath = join(ROOT, `docs/components/${slug}.md`);
  const pagePath = join(ROOT, `playground/pages/${NAME}Page.tsx`);

  // 1) files exist (a component without a contract test is not done)
  const perName = NAMES.flatMap((name) => [
    ["component", join(ROOT, `src/components/${slug}/${name}.tsx`)],
    ["test", join(ROOT, `src/components/${slug}/${name}.test.tsx`)],
  ]);
  for (const [label, path] of [["spec", specPath], ["page", pagePath], ...perName]) {
    if (!existsSync(path)) errors.push(`missing ${label}: ${path.replace(ROOT + "/", "")}`);
  }

  // 2) barrel export — one per component the slug ships
  const index = readFileSync(join(ROOT, "src/index.ts"), "utf8");
  for (const name of NAMES) {
    if (!index.includes(`./components/${slug}/${name}`)) {
      errors.push(`src/index.ts does not export ./components/${slug}/${name}`);
    }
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

  /* 5) a11y — the component's tests must actually run axe.
   *
   * `pnpm test:run` is described as "unit + a11y", and today that is true: 38 of 38 components carry
   * one, 74 assertions in total. Nothing REQUIRED it though, so it was a habit — and a habit is what
   * the next component skips. Checking it here (rather than inventing a gate) is deliberate: this is
   * already the file that says what "a finished component" means.
   *
   * Scans EVERY `*.test.tsx` in the folder, not just `<Name>.test.tsx`. Two components would fail a
   * narrower check while being fully covered: `calendar` asserts across `Calendar.test.tsx` +
   * `drag.test.tsx`, and `date-picker` across `DateCalendar.test.tsx` + `DatePicker.test.tsx`.
   *
   * Both halves are required. The import alone is satisfied by `import { axe }` with no expectation
   * ever run, and a bare `toHaveNoViolations` alone would match the word in a comment.
   *
   * Matched by REGEX, not `includes` — a substring test passes on a near-miss, which the gate's own
   * negative test caught: `toHaveNoViolationsXX` contains `toHaveNoViolations`, and
   * `"vitest-axe-nope"` contains `"vitest-axe"`. So the import must be a real specifier and the
   * matcher must be CALLED. (Same shape as the `py-2.5`-contains-`py-2` trap in the class tests.)
   */
  const dir = join(ROOT, `src/components/${slug}`);
  if (existsSync(dir)) {
    const tests = readdirSync(dir).filter((f) => f.endsWith(".test.tsx"));
    const sources = tests.map((f) => readFileSync(join(dir, f), "utf8"));
    const imports = sources.some((s) => /from\s*["']vitest-axe["']/.test(s));
    const asserts = sources.some((s) => /\btoHaveNoViolations\s*\(/.test(s));
    if (!imports || !asserts) {
      errors.push(
        `no axe assertion in src/components/${slug}/*.test.tsx — add \`import { axe } from "vitest-axe"\` ` +
          `plus \`expect(await axe(container)).toHaveNoViolations()\` (missing: ${[!imports && "the import", !asserts && "the assertion"].filter(Boolean).join(" + ")})`
      );
    }
  }

  // 6) token discipline — no raw ramp stops in the component (raw-ramp-ok aside). Every component the
  //    slug ships, so a two-component family cannot hide a ramp in its second file.
  for (const name of NAMES) {
    const path = join(ROOT, `src/components/${slug}/${name}.tsx`);
    if (!existsSync(path)) continue;
    readFileSync(path, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (RAMP_RE.test(line) && !line.includes("raw-ramp-ok")) {
          errors.push(`raw ramp stop in ${name}.tsx:${i + 1} -> ${line.trim().slice(0, 80)}`);
        }
      });
  }

  return errors;
}

function readyRegistrySlugs() {
  const registry = readFileSync(join(ROOT, "playground/components-registry.ts"), "utf8");
  const slugs = [];
  for (const m of registry.matchAll(/slug:\s*"([^"]+)"[\s\S]{0,200}?status:\s*"ready"/g)) slugs.push(m[1]);
  return slugs;
}

function report(slug, errors) {
  if (errors.length > 0) {
    console.error(`\ncheck:component ${slug} — FAILED (${errors.length}):`);
    for (const e of errors) console.error("  ✗ " + e);
    console.error("");
    return false;
  }
  console.warn(`check:component ${slug} — OK ✓`);
  return true;
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error("usage: pnpm check:component <name> | pnpm check:components");
    process.exit(1);
  }

  if (arg === "--all") {
    const slugs = readyRegistrySlugs();
    let failed = 0;
    for (const slug of slugs) {
      if (WAIVED.has(slug)) {
        console.warn(`check:component ${slug} — WAIVED (${WAIVED.get(slug)})`);
        continue;
      }
      if (!report(slug, checkOne(slug))) failed++;
    }
    console.warn(`\ncheck:components — ${slugs.length} registry entries, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  }

  if (WAIVED.has(arg)) {
    console.warn(`check:component ${arg} — WAIVED (${WAIVED.get(arg)})`);
    return;
  }
  if (!report(arg, checkOne(arg))) process.exit(1);
}

main();
