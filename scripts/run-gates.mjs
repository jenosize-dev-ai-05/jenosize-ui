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
  // Every block's `#` permalink is unique per page. The id is DERIVED from the title (nobody
  // authors one, which is what puts a link on all ~1,100 blocks), so two blocks titled the same
  // silently share a URL and a link to either scrolls to whichever mounted last.
  "anchor:check",
  "compound:check",
  "slots:check",
  "seamless:check",
  // One rule vocabulary (`line`/`dot`/`dashed`) drawn from one paint — plus a self-test that
  // theme.css still declares both reader utilities, since a class naming a missing one emits
  // NOTHING and would blank every divider in the library without failing anything else.
  "rule:check",
  // A house colour written as a VALUE must come from `token()`, and every `--color-*` we name must
  // exist. `var(--color-nope)` is valid CSS — it throws nothing, warns nothing and the element just
  // keeps its inherited colour — so before this gate the ONE thing `src/lib/token.ts` was built to
  // prevent was unenforced, and 23 hand-written values had accumulated.
  "token:check",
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
  // Same profile, same drift: the map's basemap is a JSON document consumed by WebGL, so it carries
  // RESOLVED colours rather than classes — a `var()` in a paint property does not throw, it silently
  // fails to parse and the layer paints its default. `style-colors.generated.ts` is emitted from
  // theme.css, so a role that changes value (or is retired) must fail HERE rather than ship a map
  // painted in last month's greys. Only the colours are generated; the cartography is source.
  "map-style:check",
  /* The map's other four generators write COMMITTED files the pixel gate depends on, and none of them
   * had a freshness proof — nor could the completeness assertion below have caught that, because it
   * filters for scripts ending in `:check` and a `gen:*` script is invisible to it by construction.
   * The one that bites hardest is the glyph atlas: MapLibre FETCHES its text, so with that tree absent
   * every map renders unlabelled, every baseline fails at once, and nothing says why. Reads files
   * only — no build, no browser, no network. */
  "map-assets:check",
  // Same profile: reads theme.css + Tailwind's own theme, and greps sources.
  "typography:check",
  // No attribute written after `{...rest}` may DISCARD what the caller passed. `Switch` wrote
  // `aria-labelledby={hasLabel ? labelId : undefined}`, so the standalone call `warnNeedsName` tells
  // you to make rendered with no accessible name — silently, and only in a browser, because jsdom
  // tests passed by never passing the prop. Type-checks, lints clean, invisible to every other gate.
  "spread:check",
  // A vendored ENGINE is named in ONE file. `rich-text-editor/engine.ts` declares itself the only
  // file in `src/` allowed to say `@tiptap/*` or `prosemirror-*` and PRINTS the grep that proves it
  // — but a grep inside a TSDoc block runs nowhere, so until now the rule held only as long as
  // whoever was editing remembered it. Source-only, so FAST: it fails on the cause (an import that
  // would let tsup's `/^@tiptap\//` external miss a leak, inlining ~300 kB of ProseMirror into an
  // unrelated entry) before `build` + `treeshake:check` measure the effect.
  "engine:check",
  // A test that builds a ProseMirror view TEARS IT DOWN, in a hook. An undestroyed view leaves a
  // `DOMObserver` timer that fires after vitest tears jsdom down and throws
  // `ReferenceError: document is not defined` — an UNHANDLED error, so the run exits non-zero while
  // every test reports passed, and vitest blames whichever file was running rather than the leaker.
  // Nine of fourteen files had drifted from the registry `image.test.ts` documents, the error was
  // chased against three innocent files over several hours, and a comment was what had been asked to
  // hold the rule. Source-only, so FAST — and it runs BEFORE `test:run`, because the failure it
  // prevents is one that makes `test:run`'s own output untrustworthy.
  "teardown:check",
];
// Full: the fast set plus the heavier proofs.
// `test:visual` boots Vite and screenshots every ready page in both themes — 130 tests. It sits
// here rather than in FAST because of that cost, and it sits here AT ALL because there is no CI: the
// three GitHub Actions workflows were deleted (they could never fire on a GitLab remote), and this
// suite was the one they were carrying. For months it therefore ran NOWHERE and 80 committed
// baselines were compared by nothing — v1.0.0 shipped without a single pixel check. Pre-push and the
// release ritual are now the only layers that exist, so a proof that is not in this list is a proof
// that does not happen.
// The `--workers=2` in the `test:visual` SCRIPT is load-bearing, not a speed knob. Uncapped,
// Playwright takes a worker per core and the `table` pair flakes EVERY time here while passing
// alone and at 2 — so `gates full` failed for a harness reason rather than a code one. A pre-push
// gate that cries wolf is worse than a slow one: `--no-verify` is this repo's entire bypass surface
// (§10), and a gate nobody trusts is what teaches people to reach for it.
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
/**
 * What proves each generator's committed output is fresh — the gate name, or `null` with a reason.
 *
 * `null` is a real answer for two of these and the reason is the same: they reach the NETWORK
 * (`gen:map-ground` pulls Natural Earth, `gen:map-fonts` pulls glyph PBFs, both caching into
 * `.cache/`). A gate that needs the network is a gate that fails on a plane, so those outputs are
 * checked for PRESENCE and SHAPE by `map-assets:check` instead of being regenerated — which is the
 * failure that actually happens: a missing glyph atlas means every map draws without labels and every
 * baseline fails with no clue why.
 */
export const GENERATOR_VERIFIED_BY = {
  "gen:icons": "icons:check",
  "gen:tokens": "tokens:check",
  "gen:map-style": "map-style:check",
  "gen:map-fixture": "map-assets:check",
  "gen:map-plan": "map-assets:check",
  // Network-sourced — see the header. `map-assets:check` still asserts every frame and fontstack the
  // code can ask for is present and non-empty.
  "gen:map-ground": "map-assets:check",
  "gen:map-fonts": "map-assets:check",
  /* `null` — a one-shot SCAFFOLD, not a generated artefact. It writes a new component from a template
   * and is never re-run over its own output, so there is nothing that could drift; `check:component`
   * then holds whatever it produced, like any hand-written component. */
  "gen:component": null,
};

function assertGateListIsComplete() {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const declared = Object.keys(pkg.scripts).filter((s) => s.endsWith(":check") || s === "contrast");
  const missing = declared.filter((s) => !FULL.includes(s) && !NOT_A_GATE.has(s));
  if (missing.length > 0) {
    console.error(`✖ gate script(s) not in the FAST list: ${missing.join(", ")}`);
    console.error("  Add them to FAST, or to NOT_A_GATE with a written reason. A gate outside this list runs nowhere.");
    process.exit(1);
  }

  /* ── the second half of the closure, and it is the one that was missing ──────────────────────────
   *
   * The filter above reads scripts ending in `:check`. A GENERATOR does not, so a `gen:*` script whose
   * output is COMMITTED is invisible to the proof by construction — and four of the five map generators
   * sat outside every suite for exactly that reason. `gen:map-style` escaped only because someone gave
   * it a `--check` mode and a second script name; nothing here noticed the other four.
   *
   * So every `gen:*` must be ACCOUNTED FOR: either something in `FULL` verifies its output, or it is
   * listed below with a written reason. That turns an invisible hole into an annotated decision, which
   * is the same shape as `OPEN_BY_DESIGN` and `NOT_A_GATE`. */
  const generators = Object.keys(pkg.scripts).filter((s) => s.startsWith("gen:"));
  // `in`, not truthiness: `null` is a RECORDED answer ("cannot be verified, and here is why"), and a
  // falsy test would demand a gate for the two generators whose whole entry is that reason.
  const unverified = generators.filter((s) => !(s in GENERATOR_VERIFIED_BY));
  if (unverified.length > 0) {
    console.error(`✖ generator script(s) with no freshness proof: ${unverified.join(", ")}`);
    console.error("  Name the gate that verifies the output in GENERATOR_VERIFIED_BY, or say there why it cannot be verified.");
    console.error("  A generator whose committed output nothing checks is a file that drifts silently.");
    process.exit(1);
  }
  const dangling = Object.entries(GENERATOR_VERIFIED_BY).filter(([gen, by]) => generators.includes(gen) && by !== null && !FULL.includes(by));
  if (dangling.length > 0) {
    console.error(`✖ generator(s) whose named verifier is not in FULL: ${dangling.map(([g, b]) => `${g} → ${b}`).join(", ")}`);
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
