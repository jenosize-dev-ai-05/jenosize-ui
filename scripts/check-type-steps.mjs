#!/usr/bin/env node
// jenosize-ui type-step gate.
//
//   pnpm typography:check   — fail if a source file uses a font-size step this library does not own
//   pnpm typography:audit   — survey mode: print the report, exit 0
//
// WHY THIS EXISTS. Renaming a `--text-*` token NEVER ERRORS, and the call site does not break — it
// silently falls through to Tailwind's own ladder, which is still live underneath ours because
// `theme.css` declares no `--text-*: initial` reset. Measured against tailwindcss 4.3.1 at the moment
// the display steps were renamed:
//
//   class        ours (before)            after, via Tailwind's fallthrough
//   text-2xl     24 / 32 / -0.018em       24 / 32 / NO TRACKING   ← size and line-height IDENTICAL
//   text-3xl     30 / 38 / -0.02em        30 / 36 / none          ← 2px line box
//   text-4xl     36 / 44 / -0.02em        36 / 40 / none          ← 4px
//   text-6xl     60 / 72 / -0.02em        60 / 60 / none          ← 12px, obvious
//
// `text-2xl` is the dangerous one: the ONLY difference is letter-spacing, so a missed call site is
// visually invisible — and the visual harness's `maxDiffPixelRatio: 0.01` absorbs a tracking change
// on a heading without moving a baseline. Nothing else in the repo can see it: there is no `--text-*`
// awareness in any other gate.
//
// WHY A GATE RATHER THAN `--text-2xl: initial`. The `initial` route works (proven: the rule stops
// being emitted entirely, so the element inherits its parent's size — loud and un-missable). It is
// rejected because `theme.css` is a DISTRIBUTED token layer: on the documented main install path the
// consumer writes `@import "tailwindcss"; @import "jenosize-ui/theme.css";`, so an `initial` in our
// `@theme` would delete `text-2xl` … `text-9xl` and `text-base` from THEIR app. Their marketing
// page's `text-4xl` would silently stop working and they would never guess why. (Untitled UI declines
// to do this too — zero `initial` in their theme — and still has zero leaks.)
//
// So: the miss is made loud in the pre-commit hook, on the commit that introduces it, at zero cost
// to a consumer.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import process from "node:process";

import { ROOT, TAILWIND_THEME_PATH, readTheme } from "./theme-lib.mjs";

const check = process.argv.includes("--check");
const SCAN = ["src", "playground"];

/**
 * The banned set, DERIVED: every font-size step Tailwind declares that we do not.
 *
 * Deriving it is what keeps it honest. A hard-coded list would silently stop covering a step the day
 * our ladder changes — which is the exact failure mode this whole file exists to prevent, one level
 * up. Add `--text-display-lg` to `theme.css` and `text-5xl` leaves the ban automatically; drop a step
 * from our ladder and it enters the ban the same commit.
 */
function bannedSteps() {
  /* A SIZE step only. Three things share the `--text-` prefix and none of them is one:
   *   · `--text-<step>--line-height` / `--letter-spacing` — sub-tokens OF a step, not steps;
   *   · `--text-color-*` — OUR property-scoped mirror namespace, which emits `text-primary` etc.;
   *   · `--text-shadow-*` — Tailwind's text-shadow scale.
   * Letting any of them through produces a ban list containing `2xl--line-height` and `shadow-lg`,
   * which bans nothing real and hides the fact that the derivation is broken. */
  const isSizeStep = (s) => !s.includes("--") && !s.startsWith("color-") && !s.startsWith("shadow-");
  const steps = (text) => new Set([...text.matchAll(/^\s*--text-([a-z0-9-]+(?:--[a-z-]+)?)\s*:/gm)].map((m) => m[1]).filter(isSizeStep));
  const ours = steps(readTheme().css);
  const stock = steps(readFileSync(TAILWIND_THEME_PATH, "utf8"));
  return [...stock].filter((s) => !ours.has(s)).sort((a, b) => b.length - a.length || a.localeCompare(b));
}

const BANNED = bannedSteps();
if (!BANNED.length) {
  console.error("✖ derived an EMPTY ban list — theme.css or Tailwind's theme did not parse.");
  console.error("  A gate that bans nothing is broken, not green.");
  process.exit(1);
}

/* Both boundaries, the same pair the colour rename proved. The lookbehind is what matters here:
 * `text-display-2xl` ENDS in `2xl`, so a pattern anchored only on the right would flag the legal
 * name. Anchored on the left, `text-2xl` simply does not occur inside `text-display-2xl`. */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp(`(?<![A-Za-z0-9_-])text-(${BANNED.map(esc).join("|")})(?![a-z0-9-])`, "g");

const files = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) {
      if (!/node_modules|dist|\.git/.test(p)) walk(p);
    } else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.|\.test-d\./.test(e.name)) files.push(p);
  }
};
for (const d of SCAN) walk(join(ROOT, d));

const offenders = [];
const waived = [];
for (const file of files) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    RE.lastIndex = 0;
    for (const m of line.matchAll(RE)) {
      const rec = { file: relative(ROOT, file), line: i + 1, cls: m[0] };
      // Escape hatch, same shape as `/* raw-ramp-ok: … */` and `/* surface-ok: … */`.
      if (line.includes("text-step-ok:") || (lines[i - 1] ?? "").includes("text-step-ok:")) waived.push(rec);
      else offenders.push(rec);
    }
  });
}

if (!offenders.length) {
  console.log(
    `✓ type steps OK — ${files.length} source file(s) use only our ladder (${BANNED.length} un-owned Tailwind step(s) banned: ${BANNED.slice().sort().join(", ")})`
  );
  if (waived.length) {
    console.log(`\n  ${waived.length} waived via /* text-step-ok: … */:`);
    for (const w of waived) console.log(`    · ${w.file}:${w.line}  ${w.cls}`);
  }
  process.exit(0);
}

console.error("✖ font-size step(s) this library does not declare:\n");
for (const o of offenders) console.error(`  ${o.file}:${o.line}  ${o.cls}`);
console.error(`\n  These resolve to TAILWIND's ladder, not ours — different line-height, no tracking, and`);
console.error(`  no error anywhere. Use a declared step: 2xs · xs · sm · md · lg · xl ·`);
console.error(`  display-xs · display-sm · display-md · display-lg · display-xl · display-2xl.`);
console.error(`  Genuinely irreducible? Annotate the line /* text-step-ok: <reason> */.\n`);

if (check) process.exit(1);
console.log(`(survey — ${offenders.length} un-owned step(s); run with --check to gate)`);
