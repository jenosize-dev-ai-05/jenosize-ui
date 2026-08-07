#!/usr/bin/env node
// jenosize-ui token rename — ours → Untitled UI v8 semantic role names.
//
//   node scripts/rename-tokens.mjs --verify     five invariants over the map (run BEFORE editing)
//   node scripts/rename-tokens.mjs --census     the (prefix × role) occurrence grid, measured
//   node scripts/rename-tokens.mjs --apply      the transform, both channels, one pass each
//   node scripts/rename-tokens.mjs --leftovers  every OLD spelling still present after --apply
//   node scripts/rename-tokens.mjs --idempotent assert f(f(x)) === f(x) over the whole tree
//
// ── THE ORDERING RULE, AND WHY IT IS THE WHOLE SCRIPT ────────────────────────────────────────────
//
// ONE regex per channel, alternation sorted by DESCENDING STRING LENGTH, guarded by BOTH a lookbehind
// and a lookahead, applied in ONE left-to-right pass. Never N sequential replaceAll calls, never a
// per-family script.
//
// `text-fg` is a strict prefix of 20 other tokens and `bg-bg` of 27. Applied alphabetically or
// shortest-first, `text-fg → text-primary` fires INSIDE `text-fg-muted` and produces
// `text-primary-muted` in 551 places — a valid-LOOKING Tailwind utility that resolves to nothing,
// with no build error, no type error and no lint error. Sorting the FULL PATTERN STRING (not the
// role) is what makes it correct: a strict string prefix is always shorter than the string
// containing it, so descending length guarantees the longer alternative is offered first at every
// position.
//
// The LOOKAHEAD is separately load-bearing: it is what makes the transform IDEMPOTENT. At the role
// channel the target vocabulary CONTAINS the source vocabulary (`bg` → `bg-primary`, `bg-error` →
// `bg-error-solid`, `border-strong` → `border-primary`), so a second pass re-matches without it —
// `--color-bg-primary` → `--color-bg-primary-primary` → and so on, compounding once per attempt.
// Both variants produce identical output on the FIRST pass, so the defect is invisible until you
// re-run — and re-running is the likely recovery path for a 5,500-site edit that dies half-way.
//
// The guards are deliberately ASYMMETRIC and must stay that way:
//   · `/` is excluded from the lookahead — six live sites end a token with a Tailwind opacity
//     modifier (`bg-bg/80`, `text-fg-on-brand/70`), so `/` must be a boundary.
//   · `_` is INCLUDED in both. The plan proposed excluding it from the lookahead on the grounds that
//     the TARGET grammar is built on `_hover` — but that reasoning is about the output, and it breaks
//     idempotence on the one row where a target CONTAINS its source across an underscore:
//     `border-error` → `border-error_subtle` re-matched on a second pass and produced
//     `border-error_subtle_subtle` (24 spellings, measured). Our OLD names contain no underscores at
//     all, so a source token is never legitimately followed by one — verified across src/,
//     playground/, scripts/, docs/ and tests/: ZERO sites. Including `_` costs nothing and is what
//     makes the recovery re-run free.
//   · `:` must NOT be in the lookbehind. Every modifier form puts a `:` immediately before the
//     token and there are 40+ in use — `hover:` `data-[checked]:` `group-hover/row:`
//     `enabled:not-data-[active]:hover:` `has-[:focus-visible]:` `[&>svg]:` `placeholder:`.
//     (check-styles.mjs DOES exclude `:` there, for the opposite reason — it must not report the
//     bare tail of `hover:bg-bg-brand-hover` as a second class. Do not copy that regex here.)
//
// Never key on the bare role word. `bg`, `fg`, `border`, `ring` collide with structural Tailwind
// utilities that must not be touched: bare `border` 267 · `ring` 338 · `outline` 227 · `ring-1` 101
// · `ring-inset` 86 · `bg-transparent` 23 · `divide-y` 17, and `text-` is shared with 632 `text-sm`.
// The pattern is ALWAYS the full `<prefix>-<role>` pair, or `--color-<role>`.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import process from "node:process";

import { PROPERTY_PREFIXES, ROOT, readTheme, resolve, toHex } from "./theme-lib.mjs";

const MAP_ARG = process.argv.indexOf("--map");
const MAP_PATH = MAP_ARG !== -1 ? process.argv[MAP_ARG + 1] : join(ROOT, "scripts/token-rename-map.json");
const MAP = JSON.parse(readFileSync(MAP_PATH, "utf8"));
const ROLE = MAP.role;
const UNMAPPED = Object.keys(MAP._unmapped).filter((k) => k !== "_");

// ── the layer model ─────────────────────────────────────────────────────────────────────────────
//
// `--color-bg-primary` emits `bg-bg-primary`, NOT `bg-primary`. The short spelling comes from a
// second, property-scoped alias layer (`--background-color-*`, `--text-color-*`, `--border-color-*`,
// `--ring-color-*`, `--outline-color-*`), which exists for only three families. So the short form is
// legal on exactly five prefixes, and every other prefix can only be spelled long.
//
// This is why the utility channel is DERIVED rather than hand-written: the prefix→layer legality is
// not uniform. `ring-primary` is legal via the mirror (the EDGE colour); `ring-bg-primary` is also
// legal but is the SURFACE colour, a different value in the same tailwind-merge group. And
// `divide-primary` is not legal at all.
const LAYERS = [
  { test: (r) => r.startsWith("bg-"), strip: "bg-", short: ["bg"] },
  { test: (r) => r.startsWith("text-"), strip: "text-", short: ["text"] },
  { test: (r) => r.startsWith("border-"), strip: "border-", short: ["border", "ring", "outline"] },
  // fg-*, utility-*, focus-ring*, tooltip-supporting-text, verified: NO mirror, long spelling IS the
  // idiom (250+ sites upstream). Do not "fix" them.
  { test: () => true, strip: null, short: [] },
];
const layerOf = (role) => LAYERS.find((l) => l.test(role));

/** `border-brand-solid` is deleted as a ROLE but survives as a CLASS, produced by the edge mirror
 *  aliasing `--color-bg-brand-solid`. Handled explicitly because no role-map row can express it. */
const CLASS_OVERRIDE = {
  "border-border-brand-solid": "border-brand-solid",
  "ring-border-brand-solid": "ring-brand-solid",
  "outline-border-brand-solid": "outline-brand-solid",
  "bg-border-brand-solid": "bg-bg-brand-solid",
  "stroke-border-brand-solid": "stroke-bg-brand-solid",
  "fill-border-brand-solid": "fill-bg-brand-solid",
};

/** The target utility spelling for a source `<prefix>-<sourceRole>`. */
function targetClass(prefix, sourceRole) {
  const direct = CLASS_OVERRIDE[`${prefix}-${sourceRole}`];
  if (direct) return direct;
  const role = ROLE[sourceRole] ?? sourceRole;
  const layer = layerOf(role);
  if (layer.short.includes(prefix)) return `${prefix}-${role.slice(layer.strip.length)}`;
  return `${prefix}-${role}`;
}

/** Every source role the transform knows: mapped, unmapped-but-respellable, and the deleted one. */
const ALL_SOURCE_ROLES = [...new Set([...Object.keys(ROLE), ...UNMAPPED, "border-brand-solid"])];

/**
 * The derived utility channel: every (prefix × source role) whose spelling actually changes.
 *
 * `_sourceHasMirrors` says which VOCABULARY the source names are written in, and it is not cosmetic.
 * The pre-port vocabulary had no mirror layer, so a role was always spelled long
 * (`bg-bg-info`). Once the mirror exists, the same role is spelled SHORT (`bg-info`). A later map
 * whose sources are post-port names must therefore compute `from` through the mirror rules too —
 * otherwise it looks for `bg-bg-info`, finds nothing, and reports a clean sweep over a tree it never
 * touched.
 */
function buildUtilityMap() {
  const sourceMirrored = MAP._sourceHasMirrors === true;
  const classOf = (prefix, role) => {
    const layer = layerOf(role);
    return layer.short.includes(prefix) ? `${prefix}-${role.slice(layer.strip.length)}` : `${prefix}-${role}`;
  };
  const out = {};
  for (const prefix of PROPERTY_PREFIXES) {
    for (const role of ALL_SOURCE_ROLES) {
      const from = sourceMirrored ? classOf(prefix, role) : `${prefix}-${role}`;
      const to = targetClass(prefix, role);
      if (from !== to) out[from] = to;
    }
  }
  return out;
}

// ── the transform ────────────────────────────────────────────────────────────────────────────────
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const byLen = (a, b) => b.length - a.length || a.localeCompare(b);

function compile(map, wrap = (k) => k) {
  const keys = Object.keys(map).sort(byLen);
  if (!keys.length) return (t) => t;
  const re = new RegExp(`(?<![A-Za-z0-9_-])(${keys.map((k) => esc(wrap(k))).join("|")})(?![a-z0-9_-])`, "g");
  const back = new Map(keys.map((k) => [wrap(k), wrap(map[k])]));
  return (text) => text.replace(re, (m) => back.get(m) ?? m);
}

const UTILITY = buildUtilityMap();
const renameUtility = compile(UTILITY);
const renameRole = compile(ROLE, (k) => `--color-${k}`);
// The two channels' patterns are disjoint — `--color-` never appears inside a utility spelling and a
// utility spelling never appears after `--color-` — so order does not matter.
export const transform = (text) => renameRole(renameUtility(text));

// ── the tree ─────────────────────────────────────────────────────────────────────────────────────
const SCAN_DIRS = ["src", "playground", "scripts", "docs", "tests", ".claude/hooks"];
const SCAN_FILES = ["AGENTS.md", "README.md", "eslint.config.mjs"];
// `.tmpl` is load-bearing: a stale scaffold template produces a component whose class strings
// resolve to NOTHING, and `check-component.mjs` cannot see it — that gate bans raw RAMP stops, not
// role names that fail to resolve.
const EXT = /\.(ts|tsx|mjs|js|css|md|html|json|tmpl)$/;
/** `.claude/plans/**` is deliberately absent from SCAN_DIRS: they are DATED RECORDS of what was
 *  decided when, and renaming a token inside one falsifies it. `.claude/skills/**` is absent for a
 *  different reason — its "UUI role → our token" crosswalk does not get RENAMED under this port, it
 *  largely DISAPPEARS (once the vocabulary IS UUI's there is nothing to translate), so it is a
 *  rewrite by hand, not a substitution. */
const SKIP_DIR = /(^|\/)(node_modules|dist|\.git|__screenshots__|\.refs)$/;
/** Two classes, both would be corrupted by a blind substitution:
 *  · GENERATED from sources that are themselves renamed — regenerate, never transform.
 *  · files whose comments NARRATE the old vocabulary as history ("it used to be `bg-bg|text-fg`").
 *    Transforming those rewrites the history into something that never happened. Hand-reviewed. */
const SKIP_FILE = /(catalog\.json|graph\.json|api-snapshot\.md|token-rename-map\.json|pnpm-lock\.yaml|rename-tokens\.mjs|theme-lib\.mjs|check-styles\.mjs)$/;

function treeFiles() {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) {
        if (!SKIP_DIR.test(p)) walk(p);
      } else if (EXT.test(e.name) && !SKIP_FILE.test(p)) out.push(p);
    }
  };
  for (const d of SCAN_DIRS) {
    const p = join(ROOT, d);
    try {
      if (statSync(p).isDirectory()) walk(p);
    } catch {
      /* optional directory */
    }
  }
  for (const f of SCAN_FILES) {
    const p = join(ROOT, f);
    try {
      if (statSync(p).isFile()) out.push(p);
    } catch {
      /* optional file */
    }
  }
  return out.sort();
}

// ── modes ────────────────────────────────────────────────────────────────────────────────────────
const arg = (n) => process.argv.includes(n);
let failed = false;
const bad = (m) => {
  console.error(`  ✖ ${m}`);
  failed = true;
};

if (arg("--verify")) {
  const { light } = readTheme();
  const sources = new Set(Object.keys(ROLE));
  const targets = new Set(Object.values(ROLE));

  // Stated as "no target name is also a source name", but the property that actually matters is
  // stronger: no target may BEGIN with a source at a token boundary, or a second pass re-matches the
  // prefix. `border-error` → `border-error_subtle` satisfies the weak form and violates this one.
  console.log("invariant 1 — no target begins with a source at a token boundary");
  for (const t of targets) {
    for (const s of sources) {
      // Safe only while the lookahead treats the joining character as a NON-boundary. `[a-z0-9_-]`
      // is exactly that set, which is why `_` had to join it: `border-error_subtle` is otherwise a
      // second-pass rewrite of `border-error`.
      if (t === s) bad(`target \`${t}\` is also a source — a second pass would rewrite it again`);
      else if (t.startsWith(s) && !/[a-z0-9_-]/.test(t[s.length]))
        bad(
          `target \`${t}\` begins with source \`${s}\` across \`${t[s.length]}\`, which the lookahead treats as a boundary — a second pass would rewrite the prefix`
        );
    }
  }

  console.log("invariant 2 — every source role exists in theme.css");
  for (const s of sources) if (!light.has(`--color-${s}`)) bad(`source \`${s}\` is not declared in theme.css — it would rename nothing, silently`);

  console.log("invariant 3 — every role in theme.css is mapped or explicitly unmapped");
  const known = new Set([...sources, ...UNMAPPED, ...Object.keys(MAP._deleted)]);
  for (const n of light.keys()) {
    if (!n.startsWith("--color-")) continue;
    const short = n.slice(8);
    if (/^(gray|brand|success|warning|error)-\d+$/.test(short)) continue; // primitives
    if (!known.has(short)) bad(`role \`${short}\` is neither mapped nor in _unmapped — it would be renamed nowhere`);
  }

  console.log("invariant 4 — no two sources map to the same target unless declared in _collapse");
  const seen = new Map();
  for (const [s, t] of Object.entries(ROLE)) {
    if (seen.has(t)) {
      const other = seen.get(t);
      const declared = MAP._collapse[s]?.target === t || MAP._collapse[other]?.target === t;
      if (!declared) bad(`\`${s}\` and \`${other}\` both map to \`${t}\` with no _collapse entry + value proof`);
    } else seen.set(t, s);
  }

  console.log("invariant 5 — the transform is idempotent on its own vocabulary");
  const probe = [...Object.keys(UTILITY), ...Object.keys(ROLE).map((k) => `--color-${k}`)].join(" ");
  const once = transform(probe);
  if (transform(once) !== once) bad("transform(transform(x)) !== transform(x) — the lookahead is not holding");

  console.log(`\n  role rows: ${Object.keys(ROLE).length} · unmapped: ${UNMAPPED.length} · derived utility rows: ${Object.keys(UTILITY).length}`);
  console.log(failed ? "\n✖ map invariants FAILED\n" : "\n✓ all five map invariants hold\n");
  process.exit(failed ? 1 : 0);
}

if (arg("--census")) {
  const grid = new Map();
  for (const f of treeFiles()) {
    const text = readFileSync(f, "utf8");
    for (const [from] of Object.entries(UTILITY)) {
      const re = new RegExp(`(?<![A-Za-z0-9_-])${esc(from)}(?![a-z0-9_-])`, "g");
      const n = (text.match(re) ?? []).length;
      if (n) grid.set(from, (grid.get(from) ?? 0) + n);
    }
  }
  const rows = [...grid].sort((a, b) => b[1] - a[1]);
  for (const [k, n] of rows) console.log(String(n).padStart(6) + "  " + k);
  console.log(`\n${rows.length} distinct spellings · ${rows.reduce((a, [, n]) => a + n, 0)} occurrences`);
  process.exit(0);
}

if (arg("--leftovers")) {
  // Every OLD spelling that survived. `--color-<old>` too, since the role channel is separate.
  const stale = new Map();
  for (const f of treeFiles()) {
    const text = readFileSync(f, "utf8");
    const probe = (s) => {
      const re = new RegExp(`(?<![A-Za-z0-9_-])${esc(s)}(?![a-z0-9_-])`, "g");
      const n = (text.match(re) ?? []).length;
      if (n) {
        if (!stale.has(s)) stale.set(s, []);
        stale.get(s).push(`${relative(ROOT, f)} ×${n}`);
      }
    };
    for (const s of Object.keys(UTILITY)) probe(s);
    for (const s of Object.keys(ROLE)) probe(`--color-${s}`);
  }
  if (!stale.size) {
    console.log("✓ no old token spellings remain");
    process.exit(0);
  }
  for (const [s, where] of [...stale].sort((a, b) => b[1].length - a[1].length))
    console.log(`  ${s}\n      ${where.slice(0, 6).join(", ")}${where.length > 6 ? ` (+${where.length - 6})` : ""}`);
  console.log(`\n✖ ${stale.size} old spelling(s) still present`);
  process.exit(1);
}

if (arg("--idempotent")) {
  let n = 0;
  for (const f of treeFiles()) {
    const once = transform(readFileSync(f, "utf8"));
    if (transform(once) !== once) {
      bad(`${relative(ROOT, f)} — f(f(x)) !== f(x)`);
      n++;
    }
  }
  console.log(failed ? `\n✖ ${n} file(s) not idempotent\n` : `\n✓ transform is idempotent over ${treeFiles().length} files\n`);
  process.exit(failed ? 1 : 0);
}

if (arg("--apply")) {
  let changed = 0;
  let sites = 0;
  for (const f of treeFiles()) {
    const before = readFileSync(f, "utf8");
    const after = transform(before);
    if (after === before) continue;
    // count changed spellings, cheaply: differing lines
    const a = before.split("\n");
    const b = after.split("\n");
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) sites++;
    writeFileSync(f, after);
    changed++;
  }
  console.log(`✓ rewrote ${changed} file(s), ${sites} changed line(s)`);
  process.exit(0);
}

if (arg("--prove-values")) {
  /* THE CHEAP PROOF, and it runs in a second rather than after a 74-screenshot run.
   *
   * For every source role: resolve it against `git show HEAD:src/styles/theme.css`, resolve its
   * TARGET against the working tree, and require the two to be equal in BOTH themes. A rename that
   * survives this cannot change a pixel — and when one does not, this names the role instead of
   * handing you a diff image.
   *
   * Comparing per ROLE rather than as a value multiset is the stronger form: a multiset stays equal
   * if two roles swap values, which is exactly the `text-quaternary` / `fg-quaternary` trap (the two
   * families carry the same value at the same rank in LIGHT and diverge in DARK, so a mis-filed role
   * is invisible in the light baseline and wrong in the dark one). */
  const { execFileSync } = await import("node:child_process");
  const { makeResolver, parseThemeText } = await import("./theme-lib.mjs");
  const headCss = execFileSync("git", ["show", "HEAD:src/styles/theme.css"], { cwd: ROOT, encoding: "utf8" });
  const before = makeResolver(parseThemeText(headCss));
  const after = makeResolver(parseThemeText(readFileSync(join(ROOT, "src/styles/theme.css"), "utf8")));

  const px = (c) => (c ? toHex(c) : "UNRESOLVED");
  let n = 0;
  const rows = [...Object.entries(ROLE), ...UNMAPPED.map((r) => [r, r]), ...Object.entries(MAP._deleted).map(([r, d]) => [r, d.valueSuccessor])];
  for (const [src, tgt] of rows) {
    if (!tgt) continue; // deleted with no value successor (border-brand-solid → a mirror alias)
    for (const th of ["light", "dark"]) {
      const b = px(before.resolve(src, th));
      const a = px(after.resolve(tgt, th));
      if (b !== a) {
        bad(`[${th}] ${src} was ${b} → ${tgt} is ${a}`);
        n++;
      }
    }
  }
  console.log(
    failed
      ? `\n✖ ${n} role(s) changed value — this commit is NOT zero-pixel\n`
      : `\n✓ zero-pixel: all ${rows.filter(([, t]) => t).length} source roles resolve identically through their targets, both themes\n`
  );
  process.exit(failed ? 1 : 0);
}

if (arg("--resolved")) {
  // The cheap value proof's data source: every role's resolved colour in both themes, as a SORTED
  // MULTISET of values with no keys. The keys are SUPPOSED to change; the values are not.
  const { light } = readTheme();
  const vals = [];
  for (const n of light.keys()) {
    if (!n.startsWith("--color-")) continue;
    for (const th of ["light", "dark"]) {
      const c = resolve(n, th);
      vals.push(`${th} ${c ? toHex(c) : "UNRESOLVED " + n}`);
    }
  }
  console.log(vals.sort().join("\n"));
  process.exit(0);
}

// Importable (the tests and one-off probes use `transform`); only complain when run with no mode.
if (process.argv[1]?.endsWith("rename-tokens.mjs")) {
  console.error("usage: rename-tokens.mjs --verify | --census | --apply | --leftovers | --idempotent | --resolved");
  process.exit(1);
}
