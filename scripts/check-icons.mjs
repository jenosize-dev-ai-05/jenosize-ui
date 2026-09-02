#!/usr/bin/env node
/* Gate: the icon naming convention, and the anti-drift rule that keeps it true.
 *
 *   pnpm icons:audit   — report
 *   pnpm icons:check   — report + non-zero exit (CI)
 *
 * This gate exists because the OLD rule was a judgement call — `src/components/icons` said
 * "shared glyphs live here, single-consumer variants stay local" — and "single-consumer" is true
 * right up until it isn't. Fifteen glyphs re-accumulated across the component tree under it,
 * including the 14×14 check defined SIX times (Checkbox, Select, Combobox, DropdownMenu, Tree, Tag)
 * and the indeterminate dash twice. A judgement call cannot be gated; a location can.
 *
 * Five rules:
 *   1. every icon export ends in `Icon`               — so `<Input>` and `<InputIcon>` never collide
 *   2. the family prefix matches the directory        — `payment/` exports `Payment*Icon`
 *   3. no identifier is exported by two families      — UUI itself ships `Figma` in social AND
 *                                                       integration; the prefix is what separates them
 *   4. generated families are byte-identical to their generator's output
 *   5. no glyph component is defined outside the icons module; `lucide-react` is reached only
 *      through the catalogue, and `@untitledui/*` never reappears
 *
 * Rule 5 is the one doing the real work. The other four describe the convention; this one is why
 * the convention stays true next month.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ICONS_DIR = join(ROOT, "src/components/icons");
const CHECK = process.argv.includes("--check");

/* Tier 2 families: directory → the prefix every export in it must carry. `core` is the
 * unprefixed default family — an app author writes `SearchLgIcon`, not `CoreSearchLgIcon`. */
const FAMILIES = {
  core: "",
  payment: "Payment",
  app: "App",
  integration: "Integration",
  flag: "Flag",
};

/* `shared.ts` is deliberately absent from FAMILIES: it is the prop contract (`IconProps` /
 * `BrandIconProps`), not a family, so the family-prefix rule has nothing to check on it. There is no
 * longer a Tier 1 — the library's own chrome imports from `../icons/core` like everyone else.
 *
 * Shapes that are NOT glyphs, and so are allowed to draw their own inline `<svg>`. Each is
 * component geometry whose dimensions only make sense against that component's own box — putting
 * them in the icon set would invite a caller to use them as icons, which they are not. */
const NOT_A_GLYPH = new Set([
  "src/components/tooltip/Tooltip.tsx", // the 100×100 arrow wedge
  "src/components/indicator/Indicator.tsx", // the scalloped seal mark
  "src/components/payment-input/card-icons.tsx", // brand marks — Tier 2 `payment` absorbs these
  "src/components/qr-code/QrCode.tsx", // the module matrix — data geometry, sized only against its own grid
  // The gradient picker's dashed ANGLE GUIDE: one <line> from the value's angle. It is geometry the
  // component computes, not a drawing — and `docs/rule-policy.md` is explicit that a background-image
  // gradient cannot follow an arbitrary angle, so an SVG stroke is the only form the rule vocabulary
  // leaves available for it.
  "src/components/color-picker/GradientPicker.tsx",
  // The spiderfy fan's LEADER LINES: N `<line>`s from a cluster's centre to the fanned positions the
  // component computes from its own member count and `FAN_RADIUS`. Geometry, not a drawing — there is
  // no fixed shape here to put in a catalogue, and it is one `<svg>` rather than a border per pin
  // precisely because the lines must sit under every mark, which a stacking context per marker cannot
  // promise.
  "src/components/data-map/dom-markers.tsx",
]);

const errors = [];
const notes = [];

/* ------------------------------------------------------------------ rules 1–3: export naming */

/** Every `export function X` / `export const X` in a file, ignoring types. */
function exportsOf(src) {
  const names = [];
  for (const m of src.matchAll(/^export (?:function|const) ([A-Za-z0-9_]+)/gm)) names.push(m[1]);
  return names;
}

const byName = new Map(); // identifier → [family, …]
let checkedExports = 0;

for (const [family, prefix] of Object.entries(FAMILIES)) {
  const dir = join(ICONS_DIR, family);
  if (!existsSync(dir)) continue;

  for (const file of readdirSync(dir).filter((f) => /\.tsx?$/.test(f))) {
    const src = readFileSync(join(dir, file), "utf8");
    for (const name of exportsOf(src)) {
      const where = `src/components/icons/${family}/${file}`;

      /* The naming rules describe icon COMPONENTS. A family may also ship data — `FILE_ICON_TYPES`
       * is the canonical order the catalogue page and the docs iterate, exactly like
       * `ILLUSTRATION_TYPES`. Requiring it to end in `Icon` was the gate mistaking a list for a
       * glyph, so scope the rules to PascalCase identifiers and leave SCREAMING_SNAKE data alone. */
      if (/^[A-Z0-9_]+$/.test(name)) continue;

      checkedExports++;

      if (!name.endsWith("Icon")) {
        errors.push(`${where}: \`${name}\` must end in \`Icon\` — a bare noun collides with a component (\`Input\` vs \`InputIcon\`)`);
      }
      if (prefix && !name.startsWith(prefix)) {
        errors.push(`${where}: \`${name}\` must start with \`${prefix}\` — the family prefix is what separates it from the other families`);
      }
      byName.set(name, [...(byName.get(name) ?? []), family]);
    }
  }
}

for (const [name, families] of byName) {
  if (families.length > 1) {
    errors.push(`\`${name}\` is exported by ${families.length} families (${families.join(", ")}) — one of them needs its family prefix`);
  }
}

/* ---------------------------------------------------------- rule 4: generated output is fresh */

if (existsSync(join(ROOT, "scripts/gen-icons.mjs"))) {
  try {
    execFileSync("node", [join(ROOT, "scripts/gen-icons.mjs"), "--check"], { cwd: ROOT, stdio: "pipe" });
  } catch (error) {
    const out = `${error.stdout ?? ""}${error.stderr ?? ""}`.trim();
    errors.push(`generated icon families are stale or hand-edited — run \`pnpm gen:icons\`${out ? `\n    ${out.split("\n").join("\n    ")}` : ""}`);
  }
} else {
  notes.push("scripts/gen-icons.mjs not present yet — rule 4 (generated output is fresh) is not being enforced");
}

/* ------------------------------------------- rule 5: no glyph defined outside the icons module */

/** Blank every comment body while keeping the line count, so reported line numbers stay true. */
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, (m) => "\n".repeat((m.match(/\n/g) ?? []).length)).replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/**
 * Blank every string / template-literal BODY, keeping the quotes and the line count.
 *
 * The same precision fix as {@link stripComments}, for the same reason one line down: a `<svg` inside a
 * QUOTED string is markup being generated, never a glyph being drawn. JSX cannot quote its own tag, so
 * nothing real is lost — while `qr-code/to-file.ts` builds a standalone `<svg>` document as a string and
 * `lib/download.ts` repairs a serialized one with `.replace("<svg", …)`, and neither draws anything.
 * Without this they are two false positives that NOT_A_GLYPH would have to launder, which is the wrong
 * end to fix: that hatch is for component GEOMETRY, and a file-format string is not geometry.
 */
function stripStrings(src) {
  return src.replace(/(['"`])(?:\\.|(?!\1)[\s\S])*\1/g, (m, q) => q + "\n".repeat((m.match(/\n/g) ?? []).length) + q);
}

/** A `<svg>` inside a file that is not the icons module: a glyph that escaped. */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.tsx?$/.test(entry.name) && !/\.test(-d)?\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

const SRC = join(ROOT, "src");
let scannedFiles = 0;

for (const file of walk(SRC)) {
  const rel = relative(ROOT, file);
  if (rel.startsWith("src/components/icons/")) continue;
  if (rel.startsWith("src/components/illustration/")) continue; // authored artwork, not glyphs
  if (NOT_A_GLYPH.has(rel)) continue;

  scannedFiles++;
  const src = readFileSync(file, "utf8");

  /* Scan CODE only. This codebase documents its icon rules at length, so `<svg>` appears in prose
   * far more often than in JSX — six of the first run's hits were comments (`Bare-\`<svg>\` cap for
   * the leading slot…`). Blanking comments while PRESERVING line count is what makes the reported
   * line number still point at the real thing. A per-line `//` strip was not enough: most of the
   * prose lives in block comments and `{/* … *\/}` JSX comments.
   *
   * String bodies go the same way, and for the same reason — see `stripStrings`. */
  const lines = stripStrings(stripComments(src)).split("\n");
  for (const [i, line] of lines.entries()) {
    /* `|$` matters, and it was missing: the scan is per LINE, so a prettier-wrapped opening tag whose
     * first attribute sits on the NEXT line ends the line at `<svg` with no following character, and
     * `[\s>]` could never match it. Every multi-line inline glyph in `src/` was therefore invisible to
     * a BLOCKING gate — including the one this run was added to cover, whose NOT_A_GLYPH entry was
     * consequently dead text that read as coverage. (Same shape as the line-scoped regex that could
     * not see a prettier-wrapped span.) */
    if (!/<svg([\s>]|$)/.test(line)) continue;
    errors.push(
      `${rel}:${i + 1}: an inline \`<svg>\` glyph — every fixed glyph comes from the catalogue (\`../icons/core\`).\n` +
        `    If it is component GEOMETRY rather than an icon (an arrow wedge, a seal mark), add the file to NOT_A_GLYPH in this gate with a reason.`
    );
  }
}

/* ------------------------------------- rule 5b: lucide-react is reached through the catalogue */

/* This rule used to ban `lucide-react` outright, back when it was a leftover to be removed. It is
 * now the SOURCE of both tiers, so the ban inverted: what must not reappear is `@untitledui/*`,
 * whose LICENSE forbids redistributing the glyphs in original or modified form (docs/icon-policy.md).
 *
 * `lucide-react` itself is still not free to import anywhere: everything outside the two icon
 * modules must go through `jenosize-ui/icons`, because the catalogue is what narrows Lucide's props
 * to `IconComponent` (no `size`, no `color`, no SVG spread — AGENTS §4/§7). A demo importing Lucide
 * directly would teach the wrong surface AND leak those props. */
const ICON_SOURCE_MODULES = new Set([join(ROOT, "src/components/icons/core/index.ts")]);

for (const dir of ["src", "playground"]) {
  const base = join(ROOT, dir);
  if (!existsSync(base) || !statSync(base).isDirectory()) continue;
  for (const file of walk(base)) {
    const src = readFileSync(file, "utf8");
    if (src.includes('from "lucide-react"') && !ICON_SOURCE_MODULES.has(file)) {
      errors.push(
        `${relative(ROOT, file)}: imports \`lucide-react\` directly — go through \`jenosize-ui/icons\`, which narrows the props to \`IconComponent\``
      );
    }
    if (/from "@untitledui\//.test(src)) {
      errors.push(`${relative(ROOT, file)}: imports \`@untitledui/*\` — its LICENSE forbids redistributing the glyphs; the catalogue is Lucide (ISC) now`);
    }
  }
}

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const declared = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
for (const name of Object.keys(declared)) {
  if (name.startsWith("@untitledui/"))
    errors.push(`package.json still lists \`${name}\` — the catalogue moved to lucide-react (ISC) and nothing should pull it back in`);
}
if (!pkg.dependencies?.["lucide-react"]) {
  errors.push(
    "`lucide-react` must be a plain `dependency` — it is the source of both icon tiers, so a consumer who installs nothing else still gets a chevron"
  );
}

/* ------------------------------------------------------------------------------------ report */

for (const note of notes) console.log(`  · ${note}`);

if (errors.length > 0) {
  console.error(`\n✖ icon convention — ${errors.length} problem(s):\n`);
  for (const e of errors) console.error(`  ${e}`);
  console.error("");
  if (CHECK) process.exit(1);
} else {
  console.log(`✓ icon convention — ${checkedExports} generated export(s) named correctly, ${scannedFiles} source file(s) free of stray glyphs`);
}
