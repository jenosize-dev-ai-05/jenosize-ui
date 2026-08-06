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
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CSS = readFileSync(join(ROOT, "src/styles/theme.css"), "utf8");

// ─────────────────────────── parse theme.css ────────────────────────────────
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");

function block(selector) {
  // Find the rule whose selector is immediately followed by `{` — so ".dark" matches
  // the real `.dark {` rule, NOT the `.dark` substring inside `@custom-variant dark
  // (&:where(.dark, .dark *))` at the top of the file — then grab its { ... } body.
  const re = new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{");
  const m = re.exec(CSS);
  if (!m) return "";
  const open = m.index + m[0].length - 1;
  let depth = 0;
  for (let i = open; i < CSS.length; i++) {
    if (CSS[i] === "{") depth++;
    else if (CSS[i] === "}") {
      depth--;
      if (depth === 0) return CSS.slice(open + 1, i);
    }
  }
  return "";
}

function parseVars(body) {
  const map = new Map();
  const re = /(--color-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m;
  while ((m = re.exec(stripComments(body)))) map.set(m[1], m[2].trim());
  return map;
}

const LIGHT = parseVars(block("@theme"));
const DARK = parseVars(block(".dark"));

// value of a custom property in a theme: dark overrides fall back to the light @theme.
// Accepts short ("fg") or full ("--color-fg") names.
const key = (name) => (name.startsWith("--color-") ? name : `--color-${name}`);
const valueOf = (name, theme) => {
  const k = key(name);
  return theme === "dark" ? (DARK.get(k) ?? LIGHT.get(k)) : LIGHT.get(k);
};

// ─────────────────────────── color resolution ───────────────────────────────
function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const int = parseInt(h.slice(0, 6), 16);
  const a = h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255, a };
}

// OKLCH → sRGB (0..255). Only pure-black scrims use this today, but implement it fully.
function oklchToRgb(L, C, H, a = 1) {
  const hr = (H * Math.PI) / 180;
  const l_ = L + 0.3963377774 * (C * Math.cos(hr)) + 0.2158037573 * (C * Math.sin(hr));
  const m_ = L - 0.1055613458 * (C * Math.cos(hr)) - 0.0638541728 * (C * Math.sin(hr));
  const s_ = L - 0.0894841775 * (C * Math.cos(hr)) - 1.291485548 * (C * Math.sin(hr));
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const lin = [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const g = (u) => {
    const c = u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(c * 255)));
  };
  return { r: g(lin[0]), g: g(lin[1]), b: g(lin[2]), a };
}

// Resolve a CSS color value string → { r, g, b, a } in sRGB (a = alpha, unmultiplied).
function resolve(value, theme, seen = new Set()) {
  const v = value.trim();
  if (v.startsWith("#")) return hexToRgb(v);

  let mm = v.match(/^var\(\s*(--color-[a-z0-9-]+)\s*(?:,\s*([^)]+))?\)$/i);
  if (mm) {
    const ref = mm[1];
    if (seen.has(ref)) return null;
    seen.add(ref);
    const rv = valueOf(ref, theme) ?? mm[2];
    return rv ? resolve(rv, theme, seen) : null;
  }

  // color-mix(in oklab|srgb, <color> P%, transparent) → base color at alpha P%.
  mm = v.match(/^color-mix\(\s*in\s+\w+\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*transparent\s*\)$/i);
  if (mm) {
    const base = resolve(mm[1], theme, seen);
    if (!base) return null;
    return { ...base, a: base.a * (parseFloat(mm[2]) / 100) };
  }

  mm = v.match(/^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)$/i);
  if (mm) {
    const L = mm[1].endsWith("%") ? parseFloat(mm[1]) / 100 : parseFloat(mm[1]);
    return oklchToRgb(L, parseFloat(mm[2]), parseFloat(mm[3]), mm[4] ? parseFloat(mm[4]) : 1);
  }

  mm = v.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[/,]\s*([\d.]+))?\)$/i);
  if (mm) return { r: +mm[1], g: +mm[2], b: +mm[3], a: mm[4] ? parseFloat(mm[4]) : 1 };

  return null; // url(), keywords, unparseable
}

// composite a possibly-translucent color over an opaque backdrop.
const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});

function luminance({ r, g, b }) {
  const f = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(fg, bg) {
  const L1 = luminance(fg);
  const L2 = luminance(bg);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}

// resolve a role for a theme, compositing over the page bg so translucent fg roles
// (rare) and translucent bg roles (soft surfaces in dark) get a real sRGB value.
function role(name, theme, backdropName = "bg") {
  const raw = valueOf(name, theme);
  if (raw == null) return null;
  const c = resolve(raw, theme);
  if (!c) return null;
  if (c.a >= 1) return c;
  const bdRaw = valueOf(backdropName, theme);
  const bd = bdRaw && resolve(bdRaw, theme);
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
// intentionally constant across themes (documented in theme.css). This turns the
// tribal "this one is constant on purpose" knowledge into an enforced allowlist.
// Roles intentionally identical in both themes (no `.dark` override on purpose,
// documented in theme.css): solid feedback fills, the scrim, the verified seal, the
// presence dot, and every `utility-*-accent` dot/icon tint (UUI keeps the saturated
// -500 stop in both modes). Anything ELSE that is light-only is a forgotten pairing.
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
const isPrimitive = (n) => /^--color-(gray|brand|success|warning|error)-\d+$/.test(n);
const parityMissing = [];
for (const name of LIGHT.keys()) {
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

let ok = true;
if (washViolations.length) {
  ok = false;
  console.error("✖ error text on a soft wash must use `text-utility-error-fg` (-700), not `text-fg-error` (-600 → 4.44 on the wash):");
  for (const v of washViolations) console.error(`  ${v.file}:${v.line}`);
  console.error("");
}
if (failures.length) {
  ok = false;
  console.error("✖ WCAG AA contrast failures:\n");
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

  for (const f of failures)
if (ruleCollisions.length) {
  ok = false;
  console.error(`✖ Tree's guide rule (--color-${RULE_ROLE}) is indistinguishable from a row fill it is drawn over:`);
  for (const c of ruleCollisions) console.error(`  [${c.theme}] vs --color-${c.fillName}: ${c.r.toFixed(3)} < ${RULE_MIN}`);
  console.error("");
}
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
