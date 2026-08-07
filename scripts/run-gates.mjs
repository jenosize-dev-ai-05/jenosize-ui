#!/usr/bin/env node
// Single source of truth for the gate suites run by the git hooks (.githooks/) and
// the release ritual (scripts/release.mjs). Keeps the "what must pass" list in ONE
// place so pre-commit / pre-push / release can never drift apart.
//
//   node scripts/run-gates.mjs fast   — deterministic + types/lint/format (git pre-commit)
//   node scripts/run-gates.mjs full   — fast + tests + build            (git pre-push / release)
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
  "snippet:check",
  "surface:check",
  "compound:check",
  "slots:check",
  "seamless:check",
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
// `test:visual` boots Vite and screenshots every ready page in both themes — 90 tests, ~48s. It sits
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
// `pack:check` reads `exports` against the built dist/ + the dist import graph: same FULL-only
// reason, and it is the LAST gate because it judges the exact artefact a consumer installs.
export const FULL = [...FAST, "test:run", "test:visual", "build", "styles:check", "boundary:check", "treeshake:check", "pack:check"];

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
  const level = process.argv[2] === "full" ? "full" : "fast";
  const gates = level === "full" ? FULL : FAST;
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
