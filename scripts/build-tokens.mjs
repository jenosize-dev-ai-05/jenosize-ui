#!/usr/bin/env node
// jenosizeui token-doc generator.
//
//   pnpm tokens         — regenerate the GENERATED sections of docs/theme.md from src/styles/theme.css
//   pnpm tokens:check   — fail if the committed doc has drifted from theme.css
//
// WHY THIS EXISTS. `docs/theme.md` §1–§2 was hand-maintained, and it did not drift — it became a
// DIFFERENT FILE. Measured against the shipped `theme.css` at the moment this generator was written:
// it documented 32 of 108 roles; every primitive value was `oklch()` where we ship hex (the header
// even asserted "we ship oklch" — we do not); it listed 5 shadows where we ship 7, tinted cool gray
// where ours are pure black; its §2 table was structurally broken from `--color-bg-brand-solid` onward,
// 25 rows swallowed into a preceding blockquote so they did not render as a table at all; and NINE
// of its values contradicted shipped, commented, gate-enforced a11y fixes — `fg-success` -600 (we
// ship -700), dark `fg-subtle` gray-500 (we ship -400), dark `bg-brand-hover` brand-500 (we ship
// -700), dark `ring` brand-400 (we ship -500), and all four soft washes at the wrong recipe.
//
// A doc in that state is worse than no doc, because it reads as a SPEC: a fidelity sweep that
// believed it would have reverted five separate a11y decisions and called it a cleanup. The fix is
// not to correct it once — it is to make it impossible for it to be wrong, by deriving it from the
// only file that can be right.
//
// Prose sections (§3 sizing constants, §4 rationale, the illustration-ramp narrative) are NOT
// generated — no generator can produce intent — and live outside the markers, untouched.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import prettier from "prettier";

import { ROOT, isPrimitive, readTheme, resolve, toHex, valueOf } from "./theme-lib.mjs";

const DOC = join(ROOT, "docs/theme.md");
const TYPE_DOC = join(ROOT, "docs/typography.md");
const START = "<!-- BEGIN GENERATED: pnpm tokens -->";
const END = "<!-- END GENERATED -->";

/* ── The refusal rule ────────────────────────────────────────────────────────────────────────────
 * Any declaration the model cannot fully account for is a HARD ERROR that aborts the write — never
 * an omitted row and never a "?" cell. The precedent is `api-snapshot.mjs`: "a snapshot generated
 * from a tree that does not parse is not a record of anything. Fail before writing rather than let a
 * half-broken tree be laundered into the committed contract." A doc that silently drops the one role
 * it could not read is exactly how the file this replaces got to 32-of-108. */
const refusals = [];
const refuse = (why) => refusals.push(why);

// ─────────────────────────── the model ───────────────────────────────────────

/**
 * Families, in document order. A role that matches no family is a REFUSAL, never an "other" bucket.
 *
 * `text-*` and `fg-*` are two families, and the property prefix does NOT tell you which: `text-*` is
 * TYPE (headings, labels, hints) and `fg-*` is NON-TEXT FOREGROUND (icons, dots, bars). An icon
 * coloured with `text-fg-quaternary` belongs to `fg-*` — `text-` is the property, `fg-quaternary` is
 * the role. The split is a colour fact, not a naming preference: the two families carry the same
 * value at the same rank in LIGHT and diverge in DARK, so a mis-filed role is invisible in the light
 * baseline and wrong in the dark one.
 */
const FAMILIES = [
  ["Surfaces", (n) => n.startsWith("bg-")],
  ["Text (type)", (n) => n.startsWith("text-") && n !== "tooltip-supporting-text"],
  ["Foreground (icons, dots, bars)", (n) => n.startsWith("fg-")],
  ["Borders", (n) => n.startsWith("border-")],
  ["Focus ring", (n) => n.startsWith("focus-ring")],
  ["Utility (per-hue badge/tag ramp)", (n) => n.startsWith("utility-")],
  ["Illustration", (n) => n.startsWith("illustration-")],
  ["Component", (n) => n === "tooltip-supporting-text" || n === "verified"],
];

const familyOf = (short) => FAMILIES.find(([, test]) => test(short))?.[0] ?? null;

/**
 * Render a DECLARED value compactly: a `var()` chain to a ramp becomes the stop's own name, a
 * translucent mix becomes `base @N%`. This is the column that says WHERE a role points, which is the
 * thing a reader is actually looking up; the resolved hex beside it says what that means in pixels.
 */
function declaredForm(raw) {
  if (raw == null) return null;
  const v = raw.trim();
  let m = v.match(/^var\(\s*--color-([a-z0-9_-]+)\s*\)$/i);
  if (m) return `\`${m[1]}\``;
  m = v.match(/^color-mix\(\s*in\s+\w+\s*,\s*var\(\s*--color-([a-z0-9_-]+)\s*\)\s+([\d.]+)%\s*,\s*transparent\s*\)$/i);
  if (m) return `\`${m[1]}\` @${m[2]}%`;
  m = v.match(/^color-mix\(\s*in\s+\w+\s*,\s*(#[0-9a-f]{3,8})\s+([\d.]+)%\s*,\s*transparent\s*\)$/i);
  if (m) return `\`${m[1]}\` @${m[2]}%`;
  return `\`${v}\``;
}

function buildModel() {
  const { light, dark } = readTheme();

  // Refusal 2: a property declared in `.dark` with no `@theme` counterpart has no light value at
  // all, so every consumer silently inherits the dark one.
  for (const name of dark.keys()) if (!light.has(name)) refuse(`\`${name}\` is declared in .dark but absent from @theme`);

  /* Refusal 2b — MIRROR COMPLETENESS, in BOTH blocks.
   *
   * The property-scoped mirror layer (`--background-color-*`, `--text-color-*`, `--border-color-*`,
   * `--ring-color-*`, `--outline-color-*`) is ~40% of this file's colour lines and carries not one
   * value, which is exactly why it must be checked rather than trusted. Its two failure modes are
   * both invisible:
   *   · a MISSING alias silently drops the short spelling (`bg-secondary` compiles to nothing);
   *   · an alias missing from `.dark` is worse — a custom property inherits its ALREADY-SUBSTITUTED
   *     value, so the short spelling keeps painting its LIGHT colour in dark while the long spelling
   *     flips correctly. Half the page gets the memo.
   * Neither produces a build error, a lint error, or a failing test. */
  const MIRRORS = [
    ["bg-", ["--background-color-"]],
    ["text-", ["--text-color-"]],
    ["border-", ["--border-color-", "--ring-color-", "--outline-color-"]],
  ];
  for (const name of light.keys()) {
    if (!name.startsWith("--color-")) continue;
    const short = name.slice("--color-".length);
    if (short === "tooltip-supporting-text") continue; // component token; long spelling by design
    const fam = MIRRORS.find(([p]) => short.startsWith(p));
    if (!fam) continue;
    for (const ns of fam[1]) {
      const alias = ns + short.slice(fam[0].length);
      if (!light.has(alias)) refuse(`\`${name}\` has no \`${alias}\` mirror — its short spelling compiles to nothing`);
      else if (!dark.has(alias)) refuse(`\`${alias}\` is missing from the .dark block — the short spelling would stay frozen at its LIGHT value in dark`);
    }
  }

  const ramps = new Map(); // family → Map(stop → hex)
  const roles = new Map(FAMILIES.map(([f]) => [f, []]));

  for (const name of light.keys()) {
    if (!name.startsWith("--color-")) continue;
    const short = name.slice("--color-".length);

    if (isPrimitive(name)) {
      const [, fam, stop] = /^--color-([a-z]+)-(\d{2,3})$/.exec(name);
      const c = resolve(name, "light");
      if (!c) refuse(`primitive \`${name}\` does not resolve in light`);
      if (!ramps.has(fam)) ramps.set(fam, new Map());
      ramps.get(fam).set(+stop, c ? toHex(c) : "?");
      continue;
    }

    const family = familyOf(short);
    // Refusal 3: an unfamilied role would drop into a bucket nobody reads. Adding a family is a
    // deliberate edit to FAMILIES above — which is exactly the review a new token layer wants.
    if (!family) {
      refuse(`\`${name}\` matches no family in FAMILIES — add one rather than let the row vanish`);
      continue;
    }

    const lc = resolve(name, "light");
    const dc = resolve(name, "dark");
    // Refusal 1: a blank hex beside a role is the self-contradiction this generator exists to stop.
    if (!lc) refuse(`\`${name}\` does not resolve in light (value: ${valueOf(name, "light")})`);
    if (!dc) refuse(`\`${name}\` does not resolve in dark (value: ${valueOf(name, "dark")})`);

    roles.get(family).push({
      name,
      short,
      lightDecl: declaredForm(light.get(name)),
      darkDecl: dark.has(name) ? declaredForm(dark.get(name)) : null,
      lightHex: lc ? toHex(lc) : "?",
      darkHex: dc ? toHex(dc) : "?",
      constant: !dark.has(name),
    });
  }

  // Non-colour @theme tokens that belong to this doc. Typography is typography.md's.
  const others = [...light.entries()].filter(([n]) => /^--(radius|shadow|ease|drawer-duration)-/.test(n) || n === "--textarea-resize-handle");

  return { ramps, roles, others, light, dark };
}

// ─────────────────────────── the render ──────────────────────────────────────

const swatch = (hex) => `\`${hex}\``;

function renderRamps(ramps) {
  const stops = [...new Set([...ramps.values()].flatMap((m) => [...m.keys()]))].sort((a, b) => a - b);
  const out = [`| ramp | ${stops.join(" | ")} |`, `| --- | ${stops.map(() => "---").join(" | ")} |`];
  for (const [fam, m] of ramps) out.push(`| **${fam}** | ${stops.map((s) => (m.has(s) ? swatch(m.get(s)) : "—")).join(" | ")} |`);
  return out.join("\n");
}

function renderRoleTable(rows) {
  const out = ["| role | light | dark | light resolves to | dark resolves to |", "| --- | --- | --- | --- | --- |"];
  for (const r of rows) {
    const darkCell = r.constant ? "_constant_" : r.darkDecl;
    out.push(`| \`--color-${r.short}\` | ${r.lightDecl} | ${darkCell} | ${swatch(r.lightHex)} | ${swatch(r.darkHex)} |`);
  }
  return out.join("\n");
}

function render(model) {
  const { ramps, roles, others } = model;
  const roleCount = [...roles.values()].reduce((n, rows) => n + rows.length, 0);
  const rampCount = [...ramps.values()].reduce((n, m) => n + m.size, 0);

  const parts = [
    START,
    "",
    "<!-- Everything between these markers is GENERATED from src/styles/theme.css by `pnpm tokens`.",
    "     Do not hand-edit: `pnpm tokens:check` fails on drift, and a hand-edit here is how this",
    "     file previously came to document 32 of 108 roles with nine values that contradicted",
    "     shipped a11y fixes. Change the token, then regenerate. -->",
    "",
    "## 1. Primitives — the ramps",
    "",
    `${rampCount} primitive stops across ${ramps.size} ramps. **Components never name one of these** (AGENTS §7):`,
    "they are the value source for the semantic roles in §2, and nothing else. Hex, as shipped —",
    "`theme.css` declares hex, not `oklch`.",
    "",
    renderRamps(ramps),
    "",
    "Zero primitives carry a `.dark` override: the ramps are theme-constant by construction, and dark",
    "mode works by re-pointing ROLES at different stops.",
    "",
    "## 2. Semantic roles",
    "",
    `${roleCount} roles. The **light** / **dark** columns give what the role POINTS AT; the two`,
    "`resolves to` columns give the composited sRGB value, so a translucent role shows the pixel a",
    "reader would sample rather than its recipe. A dark cell reading _constant_ means the role has no",
    "`.dark` override **on purpose** — that is declared by absence plus an allowlist entry in",
    "`scripts/check-contrast.mjs`, and `pnpm contrast` fails on any role that is light-only by accident.",
    "",
    "> **Rule for component specs:** consume semantic roles only. If no role fits, ADD one to",
    "> `theme.css` (with its `.dark` pairing) — never reach past the token layer to a ramp stop.",
  ];

  for (const [family, rows] of roles) {
    if (!rows.length) continue;
    parts.push("", `### ${family} (${rows.length})`, "", renderRoleTable(rows));
  }

  if (others.length) {
    parts.push(
      "",
      "### Radii · shadows · motion",
      "",
      "Not colour, and not typography (that is [`typography.md`](./typography.md)) — the rest of the",
      "`@theme` block, verbatim.",
      "",
      "| token | value |",
      "| --- | --- |",
      ...others.map(([n, v]) => `| \`${n}\` | \`${v.length > 110 ? v.slice(0, 107) + "…" : v}\` |`)
    );
  }

  parts.push("", END);
  return parts.join("\n");
}

// ─────────────────────────── check-or-write ──────────────────────────────────

const model = buildModel();
const generated = render(model);

/* ─────────────────────────── the type ladder ────────────────────────────────
 *
 * Same source, same refusal rules, second document. `docs/typography.md` rotted the same way
 * `docs/theme.md` did — it advertised "an 7-stop size scale" while nine shipped, listed a
 * `--font-sans` without the Noto Sans Thai fallback the Thai-coverage fix added, and documented
 * named styles carrying tracking values the ladder no longer has. Generating it closes that loop. */
function renderTypeLadder() {
  const { light } = readTheme();
  /* A SIZE step, not a sub-token and not another `--text-` namespace. The `[a-z0-9-]+` character
   * class matches a DOUBLE hyphen too, so `--text-2xs--line-height` satisfies a naive pattern and
   * gets treated as a step whose own line-height is missing. Exclude `--` explicitly. */
  const isStep = (n) =>
    /^--text-[a-z0-9-]+$/.test(n) && !n.slice("--text-".length).includes("--") && !n.startsWith("--text-color-") && !n.startsWith("--text-shadow-");
  const px = (rem) => {
    const m = /^([\d.]+)rem$/.exec(rem.trim());
    return m ? `${Math.round(parseFloat(m[1]) * 16 * 100) / 100}px` : rem.trim();
  };
  const rows = [];
  for (const name of light.keys()) {
    if (!isStep(name)) continue;
    const step = name.slice("--text-".length);
    const size = light.get(name);
    const lh = light.get(`${name}--line-height`);
    const ls = light.get(`${name}--letter-spacing`);
    // A step with no line-height would inherit a RATIO from Tailwind's own ladder; a step with no
    // letter-spacing leaves the property inheritable. Both are silent, so both are refusals.
    if (!lh) refuse(`\`${name}\` has no \`--line-height\` — it would fall back to Tailwind's ratio leading`);
    if (!ls) refuse(`\`${name}\` has no \`--letter-spacing\` — the property stays inheritable at that step`);
    rows.push({ step, size, lh, ls });
  }
  const out = [
    START,
    "",
    "<!-- GENERATED from src/styles/theme.css by `pnpm tokens`. Do not hand-edit — `pnpm tokens:check`",
    "     fails on drift. Prose sections below the marker are hand-written. -->",
    "",
    "## 1. The size ladder",
    "",
    `${rows.length} steps. Names are Untitled UI v8's; the \`display-*\` half is a RENAME of what this`,
    "library already shipped, not a re-scale. Sizes are literal `rem` — deliberately not the",
    "reference's `calc(var(--spacing) * n)`, which would make the whole type scale parasitic on a",
    "SPACING token a consumer is documented to change.",
    "",
    "| step | size | line-height | ratio | letter-spacing |",
    "| --- | --- | --- | --- | --- |",
    ...rows.map((r) => {
      const sPx = parseFloat(px(r.size));
      const lPx = parseFloat(px(r.lh));
      const ratio = Number.isFinite(sPx) && Number.isFinite(lPx) && sPx ? (lPx / sPx).toFixed(4).replace(/0+$/, "").replace(/\.$/, "") : "—";
      return `| \`text-${r.step}\` | \`${r.size}\` (${px(r.size)}) | \`${r.lh}\` (${px(r.lh)}) | ${ratio} | \`${r.ls}\` |`;
    }),
    "",
    "Tracking starts at 36px (`display-md`), matching the reference: `display-xs` and `display-sm` are",
    "bare there too. Every tracked step is exactly `-0.02em` — written in `em`, not the reference's px,",
    "because the two are identical at the token's own size but only `em` re-derives correctly if the",
    "element is re-sized by a sibling utility.",
    "",
    "> **`text-base` and `text-2xl` … `text-9xl` are BANNED in `src/**` and `playground/**`.** They are",
    "> Tailwind's steps, not ours — still live because this file declares no `--text-*: initial` reset,",
    "> which is deliberate (an `initial` here would delete them from a CONSUMER's app). A call site that",
    "> uses one silently gets Tailwind's ratio leading and no tracking. `pnpm typography:check` derives",
    "> the ban list by subtracting our ladder from Tailwind's, so it cannot go stale.",
    "",
    "## 2. Families and weights",
    "",
    "| token | value |",
    "| --- | --- |",
    `| \`--font-sans\` | \`${(light.get("--font-sans") || "").replace(/\s+/g, " ").trim()}\` |`,
    `| \`--font-mono\` | \`${(light.get("--font-mono") || "").replace(/\s+/g, " ").trim()}\` |`,
    "",
    "`--font-sans` is what puts Inter on `<html>`: Tailwind's preflight sets",
    "`font-family: --theme(--default-font-family)` and `--default-font-family` resolves through it. That",
    "is why the reference's `--font-body` / `--font-display` split is NOT adopted — renaming the token",
    "would break the chain silently, and upstream the split is vestigial anyway (`font-body` is used",
    "once, on a `<kbd>`, and `font-display` never).",
    "",
    "**No `--font-weight-*` tokens are declared.** The four we used to declare were byte-identical to",
    "Tailwind's, so all four were dead no-ops. The policy stands: **three weights** — 400 body, 500 for",
    "a label or emphasised row, 600 for a title or control label. 700 is reserved for rare display",
    "emphasis and currently has no caller in `src/`.",
    "",
    END,
  ];
  return out.join("\n");
}

/* ─────────────────────────── check-or-write ────────────────────────────────── */

async function splice(path, generated, label) {
  const doc = readFileSync(path, "utf8");
  const s = doc.indexOf(START);
  const e = doc.indexOf(END);
  if (s === -1 || e === -1) {
    console.error(`✖ ${label} is missing the generated-section markers.\n  Expected ${START} … ${END}`);
    process.exit(1);
  }
  /* Run the spliced document through Prettier with the repo's own resolved config.
   *
   * Not cosmetic — LOAD-BEARING. Prettier owns markdown-table column alignment, and `format:check` is
   * a FAST gate. An unformatted generator would put `pnpm tokens` and `pnpm format` in a permanent
   * fight: format the doc and `tokens:check` calls it stale; regenerate and `format:check` calls it
   * unformatted. Generating through Prettier makes the two gates agree by construction. */
  const spliced = doc.slice(0, s) + generated + doc.slice(e + END.length);
  const next = await prettier.format(spliced, { ...(await prettier.resolveConfig(path)), filepath: path });
  return { doc, next, s, e, path, label };
}

const targets = [await splice(DOC, generated, "docs/theme.md"), await splice(TYPE_DOC, renderTypeLadder(), "docs/typography.md")];

// The type renderer can add refusals, so re-check AFTER both models are built.
if (refusals.length) {
  console.error("✖ refusing to generate — the token layer did not fully parse:\n");
  for (const r of refusals) console.error(`  · ${r}`);
  console.error("\n  A doc generated from a theme that does not parse is not a record of anything.\n");
  process.exit(1);
}

const roleCount = [...model.roles.values()].reduce((n, r) => n + r.length, 0);

if (process.argv.includes("--check")) {
  const stale = targets.filter((t) => t.next !== t.doc);
  if (!stale.length) {
    console.log(`✓ token docs current — ${roleCount} semantic roles + the type ladder, generated from theme.css`);
    process.exit(0);
  }
  for (const t of stale) {
    console.error(`✖ ${t.label} is stale — src/styles/theme.css has moved since it was generated.\n`);
    // Name what changed, rather than saying "stale" — `api-snapshot.mjs` re-parses for the same reason.
    const rowsOf = (x) => new Map([...x.matchAll(/^\| (`--?[^`]+`|`text-[^`]+`) \| (.*) \|$/gm)].map((m) => [m[1], m[2]]));
    const before = rowsOf(t.doc.slice(t.s, t.e));
    const after = rowsOf(t.next);
    for (const [k, v] of after) {
      if (!before.has(k)) console.error(`  + ${k}`);
      else if (before.get(k) !== v) console.error(`  ~ ${k}\n      committed: ${before.get(k)}\n      theme.css: ${v}`);
    }
    for (const k of before.keys()) if (!after.has(k)) console.error(`  − ${k}`);
    console.error("");
  }
  console.error("  Run `pnpm tokens` to regenerate.\n");
  process.exit(1);
}

for (const t of targets) writeFileSync(t.path, t.next);
console.log(
  `✓ token docs regenerated — ${roleCount} semantic roles, ${[...model.ramps.values()].reduce((n, m) => n + m.size, 0)} primitive stops, and the type ladder`
);
