#!/usr/bin/env node
// Single source of truth for the gate suites run by the git hooks (.githooks/) and
// the release ritual (scripts/release.mjs). Keeps the "what must pass" list in ONE
// place so pre-commit / pre-push / release can never drift apart.
//
//   node scripts/run-gates.mjs fast   — deterministic + types/lint/format (git pre-commit)
//   node scripts/run-gates.mjs full   — fast + tests + build            (git pre-push / release)
//   node scripts/run-gates.mjs ci     — full MINUS test:visual          (.github/workflows/ci.yml)
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Fast: everything cheap + deterministic — safe to run on every commit (~10-15s).
export const FAST = [
  "typecheck",
  "lint",
  "format:check",
  "check:components",
  "catalog:check",
  "api:check",
  "docs:check",
  // The layer above docs:check — whether a spec is REACHABLE, not whether its prop table is right.
  "index:check",
  "play:check",
  // Keeps the sidebar's dev-only "new"/"updated" tags DERIVED (from `git status`) rather than
  // written down — which is what makes them impossible to commit — and keeps them out of the 80
  // pixel baselines the sidebar sits inside.
  "changed:check",
  "snippet:check",
  "surface:check",
  "compound:check",
  "slots:check",
  "seamless:check",
  // One rule vocabulary (`line`/`dot`/`dashed`) drawn from one paint — plus a self-test that
  // theme.css still declares both reader utilities, since a class naming a missing one emits
  // NOTHING and would blank every divider in the library without failing anything else.
  "rule:check",
  // No hard-coded user-facing copy: every string a person reads or HEARS comes from a component's
  // `labels.ts` through `useLabels`, so an app can translate the library. `sr-only` text and live
  // regions are invisible to `test:visual` and to every screenshot, so this gate is their only
  // proof — it found two announcements a manual sweep of the same files had missed.
  "i18n:check",
  "field:check",
  "icons:check",
  // Reads package.json + LICENSE + THIRD-PARTY-NOTICES.md + src comments — source-only, so FAST.
  // Its dist-side half (banners reached the bundle, notices are packed) is inside pack:check.
  "license:check",
  "props:check",
  "state:check",
  "contrast",
  "graph:check",
  // Reads theme.css + a committed markdown file — no build, no browser, so it is FAST by profile.
  "tokens:check",
  // Same profile: reads theme.css + Tailwind's own theme, and greps sources.
  "typography:check",
];
// Full: the fast set plus the heavier proofs.
// `test:visual` boots Vite and screenshots every ready page in both themes — 130 tests. It sits
// here rather than in FAST because of that cost, and it sits here AT ALL because there is no CI: the
// three GitHub Actions workflows were deleted (they could never fire on a GitLab remote), and this
// suite was the one they were carrying. For months it therefore ran NOWHERE and 80 committed
// baselines were compared by nothing — v1.0.0 shipped without a single pixel check. Pre-push and the
// release ritual are now the only layers that exist, so a proof that is not in this list is a proof
// that does not happen.
// `styles:check` reads the BUILT dist/styles.css, so it can only run after `build` — which is why
// it is a FULL-only gate rather than part of the fast set.
// `boundary:check` reads dist too — same reason it is FULL-only. It has to run AFTER `build`
// because what it verifies is a `build` post-step.
// `treeshake:check` bundles `dist/` with esbuild, so it is FULL-only for the same reason as
// `styles:check`/`boundary:check` — it measures the BUILT artefact, not the source.
// `dist-types:check` type-checks a fixture against the emitted `dist/*.d.ts`, so FULL-only for the
// same reason — and it exists because `typecheck` structurally CANNOT catch what it catches: in-repo
// every import resolves to `src/`, where a type shared by two subpaths is one type, while a consumer
// holds tsup's per-entry INLINED copy of it. A `unique symbol` brand is identical in source and
// incompatible across two entries, which is how `readSidebarState()` briefly could not be passed to
// the `state` prop that requires it, with every other gate green.
// `pack:check` reads `exports` against the built dist/ + the dist import graph: same FULL-only
// reason, and it is the LAST gate because it judges the exact artefact a consumer installs.
export const FULL = [...FAST, "test:run", "test:visual", "build", "styles:check", "boundary:check", "treeshake:check", "dist-types:check", "pack:check"];

/**
 * CI: FULL minus the one gate a Linux runner cannot honestly run.
 *
 * `test:visual` compares against 110 committed `*-darwin.png` baselines and there are ZERO
 * `*-linux.png` (see playwright.config.ts — the `{platform}` suffix is why a Linux run would write
 * its own set rather than corrupt this one, and no container exists to generate that set). On
 * ubuntu-latest every one of the 110 page tests fails as a missing baseline, so putting it here would
 * make CI permanently red and teach everyone to ignore it.
 *
 * DERIVED from FULL by subtraction, never hand-listed. The comment above FULL records what
 * happened the last time CI hand-copied a subset: 9 steps were named and 8 contract gates ran
 * nowhere. A gate added to FAST/FULL tomorrow lands here automatically; only an explicit
 * exclusion is spelled out, and it costs a written reason.
 *
 * So the pixel gate remains a LOCAL pre-push proof. CI is not a superset of the git hooks.
 */
const CI_EXCLUDES = new Set(["test:visual"]);
export const CI = FULL.filter((g) => !CI_EXCLUDES.has(g));

/**
 * Gate scripts that exist in package.json but are deliberately NOT in FAST, each with its reason.
 * Anything else matching `*:check` must be listed above — see the completeness test below.
 *
 * Empty today. It used to hold `test:visual`, which is now in FULL — a name in both lists is a
 * contradiction, and the reason it carried ("runs in the pinned container in CI") named a CI that
 * no longer exists.
 */
const NOT_A_GATE = new Map();

/**
 * The list above claims to be the single source of truth for "what must pass". That claim is only
 * true if nothing can quietly exist outside it — which is exactly how CI ended up hand-copying a
 * 9-step subset while 8 contract gates ran nowhere. Read package.json and prove the set is closed.
 */
function assertGateListIsComplete() {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const declared = Object.keys(pkg.scripts).filter((s) => s.endsWith(":check") || s === "contrast");
  const missing = declared.filter((s) => !FULL.includes(s) && !NOT_A_GATE.has(s));
  if (missing.length > 0) {
    console.error(`✖ gate script(s) not in the FAST list: ${missing.join(", ")}`);
    console.error("  Add them to FAST, or to NOT_A_GATE with a written reason. A gate outside this list runs nowhere.");
    process.exit(1);
  }
}

// Run directly (not imported) → execute the requested level.
if (import.meta.url === `file://${process.argv[1]}`) {
  assertGateListIsComplete();
  const LEVELS = { fast: FAST, ci: CI, full: FULL };
  const requested = process.argv[2] ?? "fast";
  // Reject an unknown level instead of falling back to `fast`. Three names now exist, so a typo
  // (`ful`, `CI`) would otherwise run the SMALLEST suite and print a green tick — a pre-push that
  // silently skipped the tests, the build and the pixel gate while reporting success.
  if (!Object.hasOwn(LEVELS, requested)) {
    console.error(`✖ unknown gate level "${requested}" — expected one of: ${Object.keys(LEVELS).join(", ")}`);
    process.exit(1);
  }
  const level = requested;
  const gates = LEVELS[level];
  console.log(`▶ running ${level} gates (${gates.length})`);
  for (const g of gates) {
    try {
      execSync(`pnpm ${g}`, { cwd: ROOT, stdio: "inherit" });
    } catch {
      console.error(`\n✖ gate failed: pnpm ${g}\n  (bypass once with --no-verify if you must)`);
      process.exit(1);
    }
  }
  console.log(`\n✓ ${level} gates passed`);
}
