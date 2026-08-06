#!/usr/bin/env node
// jenosizeui a11y contrast + theme-parity gate.
//
//   pnpm contrast            — check WCAG AA contrast for the meaningful semantic
//                              role pairs in BOTH light and .dark, plus theme parity.
//   pnpm contrast --report   — print the full ratio table (no failure), for tuning.
//
// WHY: the whole system is token-driven in two themes, so contrast is COMPUTABLE —
// no eyeballing. A regression (someone lightens fg-muted, or a dark soft-surface
// drifts) is caught as a number, not a screenshot. This reads src/styles/theme.css
// (the single source of truth), resolves var()/color-mix()/oklch() to sRGB,
// composites translucent surfaces over their backdrop, and applies WCAG 2.1 AA.
//
// The theme.css parser and the sRGB resolver live in `scripts/theme-lib.mjs` — this file used to own
// them, and two other gates re-implemented the vocabulary half by hard-coding token stems as regex
// literals. One parser, one place to fix. Two defects were fixed in the extraction and both were
// SILENT:
//   · the declaration/`var()` regexes matched `[a-z0-9-]+`, with no underscore. Untitled UI's role
//     grammar is built on `_hover` / `_alt` / `_on-brand` / `_subtle`, so every such role would have
//     dropped out of LIGHT and DARK — and the theme-parity sweep below would then pass VACUOUSLY for
//     exactly those roles, because a name that never entered `LIGHT.keys()` can never be reported as
//     missing its `.dark` pairing.
//   · `isPrimitive` hard-coded the five ramp names, so a repalette would reclassify every stock ramp
//     stop as a semantic ROLE and demand a `.dark` pairing for all of them.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import { ROOT, assertDeclared, isPrimitive, over, ratio, readTheme, resolve, resolveValue, valueOf } from "./theme-lib.mjs";

const { light: LIGHT, dark: DARK } = readTheme();

// resolve a role for a theme, compositing over the page bg so translucent fg roles
// (rare) and translucent bg roles (soft surfaces in dark) get a real sRGB value.
function role(name, theme, backdropName = "bg") {
  const c = resolve(name, theme);
  if (!c) return null;
  if (c.a >= 1) return c;
  const bdRaw = valueOf(backdropName, theme);
  const bd = bdRaw && resolveValue(bdRaw, theme);
  return bd ? over(c, bd.a < 1 ? over(bd, { r: 255, g: 255, b: 255, a: 1 }) : bd) : c;
}

// ─────────────────────────── the pairs ───────────────────────────────────────
// AA text = 4.5 · AA large-text / UI component = 3.0. Disabled text is WCAG-exempt.
const TEXT = 4.5;
const UI = 3.0;
// The old categorical palette (indigo/purple/pink/orange/teal) is gone — `src/lib/color.ts` reduced
// the axis to six semantic tones, and its 55 token declarations sat unread for as long. `blue` stays:
// it is not a leftover but the indirection `utility-info-*` aliases.
const UTIL = ["gray", "brand", "success", "warning", "error", "info", "blue"];

// Escape hatch for pairs we deliberately allow below AA (e.g. a color held at a value some
// reference gave us). Such a pair is FROZEN at its current ratio — the gate still fails if
// it REGRESSES below the floor, and always reports it as a sub-AA warning. There is no
// longer any 1:1 contract that could outrank AA, so the bar for adding one is even higher
// than before. Currently EMPTY, and by design: rather than waive a
// sub-AA pair we either (a) bump the token one ramp step (fg-success/fg-warning/dark
// fg-subtle) or (b) point the on-tint context at the -700 `utility-*-fg` token instead
// of the neutral-surface `fg-*` (error text on a soft wash — see the tripwire below).
const WAIVERS = new Map();

// Roles intentionally identical in both themes (no `.dark` override on purpose, documented in
// theme.css): solid feedback fills, the scrim, the verified seal, the presence dot, and every
// `utility-*-accent` dot/icon tint (UUI keeps the saturated -500 stop in both modes). Anything ELSE
// that is light-only is a forgotten pairing. This turns the tribal "this one is constant on purpose"
// knowledge into an enforced allowlist — declare a constant by ABSENCE from `.dark` plus an entry
// here, never by re-declaring it identically, because a redundant restatement is invisible to this
// check and reads as an accident.
const CONSTANT_IN_DARK = new Set([
  "status-online",
  "verified",
  "bg-neutral-solid",
  "bg-neutral-solid-hover",
  "bg-success-solid",
  "bg-success-solid-hover",
  "bg-warning-solid",
  "bg-warning-solid-hover",
  "bg-info-solid",
  "bg-info",
  "bg-info-hover",
  "bg-overlay",
  ...UTIL.map((c) => `utility-${c}-accent`),
]);

const PAIRS = [
  ["fg", "bg", TEXT, "body text"],
  ["fg", "bg-subtle", TEXT, "text on subtle surface"],
  ["fg", "bg-muted", TEXT, "text on muted surface"],
  // A neutral selected row (Tree) keeps `text-fg`, and both washes are translucent — the script
  // composites them over the page bg, so these two pairs measure the real pixels.
  ["fg", "bg-selected", TEXT, "label on a selected row"],
  ["fg", "bg-selected-hover", TEXT, "label on a selected+hovered row"],
  ["fg-muted", "bg", TEXT, "secondary text"],
  ["fg-secondary", "bg", TEXT, "form label"],
  ["fg-subtle", "bg", TEXT, "subtle/placeholder text"],
  ["fg-brand", "bg", TEXT, "link text"],
  ["fg-on-brand", "bg-brand", TEXT, "primary button label"],
  ["fg-error", "bg", TEXT, "error text"],
  // NOTE: no ["fg-error","bg-error-soft"] pair — `fg-error` (-600) is for error text on
  // the NEUTRAL surface only. Error text on a colored soft wash uses `utility-error-fg`
  // (-700), whose contrast on the wash is covered by the badge `utility-error-fg` pair
  // below. That the two never mix is enforced by the error-on-wash tripwire (bottom).
  ["fg-on-brand", "bg-error", TEXT, "destructive button label"],
  // Solid-fill button labels — Button `primary` (and Badge `solid`) in every color: a
  // WHITE label on the -600/-700 solid fill. success/warning are the -700 stops (bumped
  // from -600, which was sub-AA); `info` is the label-safe blue-600 `bg-info` (NOT the
  // sub-AA verified seal `bg-info-solid`). No waivers — each must clear AA for real.
  ["fg-on-brand", "bg-neutral-solid", TEXT, "neutral solid button label"],
  ["fg-on-brand", "bg-success-solid", TEXT, "success solid button label"],
  ["fg-on-brand", "bg-warning-solid", TEXT, "warning solid button label"],
  ["fg-on-brand", "bg-info", TEXT, "info solid button label"],
  /* The HOVER halves of the same pairs. A label has to stay legible for the whole gesture, and
   * these were missing — which is how `.dark`'s `bg-brand-hover` sat at 3.33:1 with this gate
   * green. `data-[loading]` uses the hover fill as well, so each of these is also a submit-in-
   * progress state, not just a transient one. */
  ["fg-on-brand", "bg-brand-hover", TEXT, "primary button label, hovered"],
  ["fg-on-brand", "bg-error-hover", TEXT, "destructive button label, hovered"],
  ["fg-on-brand", "bg-neutral-solid-hover", TEXT, "neutral solid button label, hovered"],
  ["fg-on-brand", "bg-success-solid-hover", TEXT, "success solid button label, hovered"],
  ["fg-on-brand", "bg-warning-solid-hover", TEXT, "warning solid button label, hovered"],
  ["fg-on-brand", "bg-info-hover", TEXT, "info solid button label, hovered"],
  ["fg-success", "bg", TEXT, "success text"],
  ["fg-success", "bg-success-soft", TEXT, "success text on success surface"],
  ["fg-warning", "bg", TEXT, "warning text"],
  ["fg-warning", "bg-warning-soft", TEXT, "warning text on warning surface"],
  // Like fg-error: `fg-info` is info text on the NEUTRAL surface only (the on-wash
  // context uses the -700 `utility-info-fg`, covered by the badge pair below).
  ["fg-info", "bg", TEXT, "info text"],
  ["fg-on-inverse", "bg-inverse", TEXT, "tooltip text"],
  ["fg-on-inverse-muted", "bg-inverse", TEXT, "tooltip supporting text"],
  ["fg-brand-tertiary", "bg", UI, "required asterisk"],
  ["ring", "bg", UI, "focus ring"],
  ...UTIL.map((c) => [`utility-${c}-fg`, `utility-${c}-soft`, TEXT, `badge ${c} text`]),
  // Badge / Tag DISMISS GLYPH on its own soft wash — an interactive non-text control, so WCAG
  // 1.4.11 wants 3:1. `src/lib/color.ts` renders it `text-utility-*-accent-muted` over
  // `utility-*-soft`. Never measured before, which is how it shipped: the gate only had the -700
  // `utility-*-fg` LABEL pair on the same wash, and a label and a 12px ✕ are different requirements.
  ...UTIL.map((c) => [`utility-${c}-accent-muted`, `utility-${c}-soft`, UI, `${c} badge dismiss glyph`]),
  // Callout's featured icon — a non-text glyph (WCAG 1.4.11 → 3:1) on the RAISED box, which is the
  // one treatment every tone now takes. `bg-raised` is `bg` in light, so these only differ from the
  // `fg-*`/`bg` pairs above in DARK, where the box sits one stop up from the page. Neutral rides
  // `fg-secondary`, the five colours the shared `FG` axis in `src/lib/color.ts`.
  ["fg-secondary", "bg-raised", UI, "callout neutral glyph"],
  ["fg-brand", "bg-raised", UI, "callout brand glyph"],
  ["fg-success", "bg-raised", UI, "callout success glyph"],
  ["fg-warning", "bg-raised", UI, "callout warning glyph"],
  ["fg-error", "bg-raised", UI, "callout error glyph"],
  ["fg-info", "bg-raised", UI, "callout info glyph"],
];

/* ── guide-rule-vs-row-fill tripwire ─────────────────────────────────────────
 *
 * `Tree` draws its guide rules as children of the row, ON TOP of the row's own fill, so the rule and
 * every fill it can be drawn over must stay distinguishable. This is not a text-contrast question and
 * it bit twice: `bg-muted` is byte-identical to `--color-border` in dark (both gray-800) and
 * `bg-muted-hover` is byte-identical to it in light (both gray-200) — so the rules vanished exactly
 * where a fill covered them, in one theme each, with every other gate green.
 *
 * 1.2:1 is a deliberately low bar: a 1px hairline needs separation, not AA. The point is to fail LOUD
 * on "these two are the same colour", which no other check in the repo can see. */
const RULE_ROLE = "border-strong";
const RULE_OVER = ["bg", "bg-selected", "bg-selected-hover", "bg-ghost-hover"];
const RULE_MIN = 1.2;

/* Every role this gate NAMES must actually be declared. Without this, a rename that misses the gate
 * does not make it fail — the named pair simply stops resolving or the parity sweep silently skips a
 * role, and the gate reports a smaller, greener sweep. `PAIRS.length` in the success line is the only
 * other signal, and nobody reads a count. */
assertDeclared(new Set([...PAIRS.flatMap(([fg, bg]) => [fg, bg]), ...CONSTANT_IN_DARK, RULE_ROLE, ...RULE_OVER]), "check-contrast.mjs");

// ─────────────────────────── run ────────────────────────────────────────────
const report = process.argv.includes("--report");
const themes = ["light", "dark"];
const round2 = (n) => Math.round(n * 100) / 100;
const failures = [];
const warnings = [];
const rows = [];

for (const theme of themes) {
  for (const [fgName, bgName, min, label] of PAIRS) {
    const bg = role(bgName, theme);
    const fg = role(fgName, theme, bgName);
    if (!fg || !bg) {
      rows.push({ theme, label, fgName, bgName, r: null, min });
      continue; // a role that doesn't resolve is a parity/typo problem, flagged below
    }
    const r = round2(ratio(over(fg, bg), bg));
    const waiver = WAIVERS.get(`${theme}|${fgName}|${bgName}`);
    rows.push({ theme, label, fgName, bgName, r, min, waiver });
    if (waiver) {
      if (r < waiver.floor) failures.push({ theme, label, fgName, bgName, r, min: waiver.floor, regressed: true });
      else warnings.push({ theme, label, fgName, bgName, r, note: waiver.note });
    } else if (r < min) {
      failures.push({ theme, label, fgName, bgName, r, min });
    }
  }
}

// theme parity: semantic roles present in light must have a dark pairing, unless
// intentionally constant across themes — the allowlist is hoisted to the top of the
// file so the existence assertion can cover it.
const parityMissing = [];
for (const name of LIGHT.keys()) {
  // `readTheme()` returns EVERY custom property, not just colours — the radius, shadow, motion and
  // type tokens live in the same `@theme` block and are theme-constant by construction. Only colour
  // roles owe a `.dark` pairing.
  if (!name.startsWith("--color-")) continue;
  if (isPrimitive(name)) continue;
  const short = name.replace("--color-", "");
  if (DARK.has(name) || CONSTANT_IN_DARK.has(short)) continue;
  parityMissing.push(short);
}

if (report) {
  for (const theme of themes) {
    console.log(`\n${theme.toUpperCase()}`);
    for (const row of rows.filter((r) => r.theme === theme)) {
      const val = row.r == null ? "UNRESOLVED" : row.r.toFixed(2);
      const mark = row.r == null ? "?" : row.waiver ? (row.r < row.waiver.floor ? "✖" : "~") : row.r < row.min ? "✖" : "✓";
      console.log(`  ${mark} ${val.padStart(10)}  (min ${row.min})  ${row.label}  [${row.fgName} on ${row.bgName}]`);
    }
  }
  console.log(
    `\nparity: ${parityMissing.length ? "MISSING → " + parityMissing.join(", ") : "all light roles have a dark pairing or are allow-listed constants"}`
  );
  process.exit(0);
}

// ─────────────────── error-on-wash source tripwire ───────────────────────────
// The computed pairs above prove each TOKEN pair is ≥AA; this proves COMPONENTS pick
// the right token for their background. `fg-error` (-600) clears AA on the neutral
// surface but only 4.44 on the error soft wash — so error text sitting on the wash must
// use the on-tint `utility-error-fg` (-700) instead. We scan component sources for a
// className that puts `text-fg-error` on a `*bg-error-soft` surface WITHOUT the
// `text-utility-error-fg` override on the same line. Per-line (class maps here are
// one-line-per-variant); a legitimately multi-line cn() could slip past, but the check
// only ever under-reports — it never false-positives on correct code.
const COMPONENTS_DIR = join(ROOT, "src/components");
const FG_ERROR = /text-fg-error(?![\w-])/; // not text-fg-error-secondary
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return e.isFile() && e.name.endsWith(".tsx") && !e.name.endsWith(".test.tsx") ? [p] : [];
  });
const washViolations = [];
for (const file of walk(COMPONENTS_DIR)) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (line.includes("bg-error-soft") && FG_ERROR.test(line) && !line.includes("text-utility-error-fg")) {
      washViolations.push({ file: file.replace(ROOT + "/", ""), line: i + 1 });
    }
  });
}

// The guide-rule tripwire itself. `RULE_ROLE` / `RULE_OVER` / `RULE_MIN` are declared beside PAIRS.
const ruleCollisions = [];
for (const theme of themes) {
  const rule = role(RULE_ROLE, theme);
  for (const fillName of RULE_OVER) {
    const fill = role(fillName, theme);
    if (!rule || !fill) continue;
    const r = ratio(rule, fill);
    if (r < RULE_MIN) ruleCollisions.push({ theme, fillName, r });
  }
}

let ok = true;
if (ruleCollisions.length) {
  ok = false;
  console.error(`✖ Tree's guide rule (--color-${RULE_ROLE}) is indistinguishable from a row fill it is drawn over:`);
  for (const c of ruleCollisions) console.error(`  [${c.theme}] vs --color-${c.fillName}: ${c.r.toFixed(3)} < ${RULE_MIN}`);
  console.error("");
}
if (washViolations.length) {
  ok = false;
  console.error("✖ error text on a soft wash must use `text-utility-error-fg` (-700), not `text-fg-error` (-600 → 4.44 on the wash):");
  for (const v of washViolations) console.error(`  ${v.file}:${v.line}`);
  console.error("");
}
if (failures.length) {
  ok = false;
  console.error("✖ WCAG AA contrast failures:\n");
  for (const f of failures)
    console.error(
      `  [${f.theme}] ${f.label}: ${f.r.toFixed(2)} < ${f.min}${f.regressed ? " (REGRESSED below its frozen waiver floor)" : ""}  (${f.fgName} on ${f.bgName})`
    );
}
const unresolved = rows.filter((r) => r.r == null);
if (unresolved.length) {
  ok = false;
  console.error("\n✖ roles that failed to resolve (typo or missing token?):");
  for (const u of unresolved) console.error(`  [${u.theme}] ${u.fgName} on ${u.bgName} (${u.label})`);
}
if (parityMissing.length) {
  ok = false;
  console.error("\n✖ semantic roles defined in light but missing a .dark pairing:");
  for (const p of parityMissing) console.error(`  --color-${p}`);
  console.error("  Add a .dark override, or add it to CONSTANT_IN_DARK in scripts/check-contrast.mjs if it is intentionally theme-constant.");
}

if (warnings.length) {
  console.error(`${ok ? "" : "\n"}⚠ below WCAG AA but waived + frozen (regression-gated, not a failure):`);
  for (const w of warnings) console.error(`  [${w.theme}] ${w.label}: ${w.r.toFixed(2)} < 4.5 — ${w.note}  (${w.fgName} on ${w.bgName})`);
}

if (ok) {
  const suffix = warnings.length ? `, ${warnings.length} frozen sub-AA warning${warnings.length === 1 ? "" : "s"}` : "";
  console.log(`\n✓ contrast + parity OK — ${PAIRS.length} pairs × ${themes.length} themes${suffix}`);
  process.exit(0);
}
process.exit(1);
