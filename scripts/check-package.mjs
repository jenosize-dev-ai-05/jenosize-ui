#!/usr/bin/env node
// The PACKAGING gate — proves the tarball a consumer installs is actually usable.
//
//   pnpm pack:audit   — report
//   pnpm pack:check   — same, non-zero exit on any finding (FULL gate; reads dist/)
//
// Every other gate reads the SOURCE. This one reads the BUILT package the way npm/pnpm
// does — `files` + `exports` + the import graph under dist/ — because that is the only
// place these three defects are visible, and all three had actually shipped:
//
//  1. an `exports` subpath whose target file does not exist in dist/ (the tag that shipped
//     a 5-file dist against a 48-entry exports map: every subpath was a hard resolve error);
//  2. a runtime import that NOTHING declares, or that only an OPTIONAL peer declares — pnpm
//     honours `optional: true` and installs nothing, so `import { Button } from "jenosize-ui"`
//     died on `Cannot find package 'date-fns'` even though date-fns sat in `dependencies`
//     (a name listed in BOTH is resolved as the peer, and an unmet optional peer is absent);
//  3. a `prepare` script — npm/pnpm run it when a package is installed as a git dependency,
//     dragging the whole devDependency tree into every consumer install to rebuild a dist/
//     the release tag already carries.
//
// It also asserts the toolchain declaration (`engines` + `packageManager`), which is metadata of the
// same kind: it describes the package, it only ever breaks via a `package.json` edit, and there is no
// other gate reading this file.
//
// Optional peers are legal, but only for an entry that is opt-in BY DESIGN: `jenosize-ui/icons`
// re-exports @untitledui/* (licence: re-export, never vendor — see docs/icon-policy.md), and a
// consumer who never imports that subpath must not have to install them. Anything reachable
// from the root barrel must resolve with nothing but `pnpm add jenosize-ui`.
import { existsSync, readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

/** Entries allowed to reach an OPTIONAL peer — opt-in subpaths, never the root barrel. */
const OPTIONAL_PEER_OK = new Set(["./icons", "./icons/payment", "./icons/app", "./icons/integration", "./icons/flag", "./icons/file"]);

const findings = [];
const fail = (msg) => findings.push(msg);

// ─── declarations ────────────────────────────────────────────────────────────
const deps = new Set(Object.keys(pkg.dependencies ?? {}));
const peers = new Set(Object.keys(pkg.peerDependencies ?? {}));
const optionalPeers = new Set(
  Object.entries(pkg.peerDependenciesMeta ?? {})
    .filter(([, v]) => v?.optional)
    .map(([k]) => k)
);
const builtins = new Set(builtinModules.flatMap((m) => [m, `node:${m}`]));

// A name in BOTH dependencies and peerDependencies resolves as the PEER. That is the trap
// behind defect 2: the `dependencies` entry reads like a guarantee and provides none.
for (const name of deps) {
  if (peers.has(name)) fail(`\`${name}\` is in BOTH dependencies and peerDependencies — the peer wins, so the dependency entry is dead. Pick one.`);
}
if (pkg.scripts?.prepare)
  fail("`prepare` script present — it runs a full devDeps install + build in EVERY consumer of this git dependency. Use `hooks:install`.");
if (!(pkg.files ?? []).includes("dist")) fail('`files` must include "dist" — nothing else is packed.');

// Sourcemaps are built (tsup `sourcemap: true`) but must NOT be published. They are ~11 MB of the
// tarball and their `sourcesContent` embeds every .tsx verbatim, so packing them ships the whole
// source tree to anyone who runs `npm pack`. The negation keeps them on disk for local debugging
// and out of the artifact; asserting it here is what stops a future `files` edit re-adding 11 MB
// silently, since nothing about a too-large tarball fails on its own.
if (!(pkg.files ?? []).includes("!dist/**/*.map"))
  fail('`files` must include the "!dist/**/*.map" negation — otherwise 117 sourcemaps (~11 MB, with full .tsx sourcesContent) are published.');

// A scoped name defaults to RESTRICTED on npm, and a restricted publish on a free account fails
// with `402 Payment Required` — at the very last step of a release, after four commits and a
// pushed tag. One field prevents it, so the field is required rather than remembered.
if (pkg.name?.startsWith("@") && pkg.publishConfig?.access !== "public")
  fail(`\`${pkg.name}\` is scoped, so \`publishConfig.access\` must be "public" — npm defaults a scoped package to restricted and the publish 402s.`);

// The dist-side half of `license:check` (that gate reads source; this one reads the built package).
// MIT/ISC require the copyright notice "in all copies", and `files` publishes dist/ — so a notice
// living only in a `src/` comment reaches nobody. Two things have to be true of the ARTIFACT:
// the notice files are packed, and the bundles carrying a large verbatim body name their upstream.
// `stampLegalNotices()` in tsup.config.ts writes the banners; this asserts they survived the build.
const PACKED_NOTICES = ["LICENSE", "THIRD-PARTY-NOTICES.md"];
for (const f of PACKED_NOTICES) {
  if (!(pkg.files ?? []).includes(f)) fail(`\`files\` must include "${f}" — \`files\` is an allowlist, so the notice never reaches the tarball.`);
  else if (!existsSync(join(ROOT, f)))
    fail(`\`files\` lists "${f}" but the file does not exist — npm packs nothing and the licence claim has no text behind it.`);
}
/** Bundles carrying vendored artwork → the upstream their `/*!` banner must name. */
const VENDORED_BUNDLES = {
  "dist/icons/flag.js": "flag-icons",
  "dist/icons/payment.js": "Untitled UI React",
  "dist/icons/app.js": "Untitled UI React",
  "dist/icons/integration.js": "Untitled UI React",
  "dist/illustration.js": "Untitled UI React",
};
for (const [file, upstream] of Object.entries(VENDORED_BUNDLES)) {
  const abs = join(ROOT, file);
  if (!existsSync(abs)) continue; // a missing entry is already reported by the exports walk below
  const head = readFileSync(abs, "utf8").slice(0, 1000);
  if (!head.includes("/*!") || !head.includes(upstream) || !head.includes("THIRD-PARTY-NOTICES.md"))
    fail(`${file} vendors ${upstream} artwork but carries no legal banner naming it — check \`stampLegalNotices()\` in tsup.config.ts.`);
}

// The inverse assertion, and the sharper one: the CORE catalogue must contain no geometry at all.
// `@untitledui/icons` forbids distributing its glyphs "in original or modified form", so the entire
// licensing posture in docs/icon-policy.md rests on `dist/icons.js` being pure re-export. Dropping
// that package from `external` in tsup.config.ts would inline 1,179 glyphs and silently convert this
// package into the "derivative icon library" that LICENSE names — with nothing else to catch it.
const CORE_BUNDLE = "dist/icons.js";
if (existsSync(join(ROOT, CORE_BUNDLE))) {
  const core = readFileSync(join(ROOT, CORE_BUNDLE), "utf8");
  const geometry = [...core.matchAll(/\bd:\s*"[Mm]\s*[-\d]/g)].length;
  if (geometry > 0)
    fail(
      `${CORE_BUNDLE} contains ${geometry} inlined path(s) — the core catalogue must be re-export ONLY. \`@untitledui/icons\` forbids redistributing its geometry; check that it is still in \`external\` for the ICONS build.`
    );
}

// The toolchain this package is BUILT and GATED on. Both fields are packaging metadata — `engines`
// travels to consumers (npm warns EBADENGINE, pnpm fails under strict-engines), `packageManager`
// pins the local install so a lockfile is never written by a different pnpm major. They live here
// rather than in a gate of their own because a `package.json` edit is exactly how they go missing,
// and this is the gate that already reads `package.json` the way a package manager does.
if (!pkg.engines?.node) fail("`engines.node` is missing — the Node version this package is built and gated on is undeclared.");
if (!pkg.engines?.pnpm) fail("`engines.pnpm` is missing — declare the pnpm major, since the lockfile format depends on it.");
if (!pkg.packageManager) fail("`packageManager` is missing — without it corepack cannot pin the pnpm version that wrote pnpm-lock.yaml.");

/** "@scope/name/sub" → "@scope/name" · "name/sub" → "name" */
const packageOf = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);

// ─── walk each entry's import graph ──────────────────────────────────────────
/**
 * An `import`/`from` specifier in a built chunk.
 *
 * **The capture rejects whitespace, and that is the whole precision of this scan.** The regex reads
 * raw text, so it also fires inside STRINGS and COMMENTS — and a user-facing label ending in the word
 * "from" (`"No colors to choose from"`) puts `from"` in the source, after which a naive `[^"']+`
 * swallows everything up to the next quote and reports a paragraph of English as a missing
 * dependency. A module specifier is a path or a package name and never contains a space or a
 * newline, so excluding both keeps every real import and drops every prose accident.
 *
 * **The trailing `;` is the second half, and it was added because the first half is not enough.** A
 * ONE-WORD quotation right after the word "from" is shaped exactly like a specifier — a comment
 * reading ``narrowed from "everything" to "everything except a colour"`` reported `everything` as an
 * undeclared dependency, and the package it named does not exist, so the failure read as a real
 * packaging break. Every import esbuild emits is a STATEMENT and therefore semicolon-terminated
 * (`import … from "x";` · `export … from "x";`), while prose is not. Measured before changing it:
 * across `dist/index.js` and its largest chunk the old pattern found 127 specifiers and this one
 * finds 126 — the difference is exactly the sentence above. Dynamic `import("…")` was never matched
 * by either (the paren stops `\bimport\s*["']`), so nothing regressed there.
 */
const SPEC_RE = /(?:\bfrom\s*|\bimport\s*)["']([^"'\s]+)["']\s*;/g;

/** Bare specifiers reachable from `file`, following relative imports (the tsup chunks). */
function reachableBareSpecs(file, seen = new Set()) {
  const abs = resolve(file);
  if (seen.has(abs)) return new Set();
  seen.add(abs);
  if (!existsSync(abs)) return new Set();
  const src = readFileSync(abs, "utf8");
  const out = new Set();
  for (const [, spec] of src.matchAll(SPEC_RE)) {
    if (spec.startsWith(".")) {
      for (const s of reachableBareSpecs(join(dirname(abs), spec), seen)) out.add(s);
    } else {
      out.add(spec);
    }
  }
  return out;
}

for (const [subpath, target] of Object.entries(pkg.exports ?? {})) {
  const entries = typeof target === "string" ? { import: target } : target;
  for (const [condition, file] of Object.entries(entries)) {
    const abs = join(ROOT, file);
    if (!existsSync(abs)) {
      fail(`exports["${subpath}"].${condition} → ${file} does not exist. Run \`pnpm build\`; if it still does not, the entry is missing from tsup.config.ts.`);
      continue;
    }
    if (!file.endsWith(".js")) continue; // a .d.ts / .css target only has to EXIST; its "imports" are not runtime resolutions

    for (const spec of reachableBareSpecs(abs)) {
      const name = packageOf(spec);
      if (builtins.has(name) || builtins.has(spec)) continue;
      if (deps.has(name)) continue;
      if (peers.has(name)) {
        if (!optionalPeers.has(name)) continue;
        if (OPTIONAL_PEER_OK.has(subpath)) continue;
        fail(
          `exports["${subpath}"] imports \`${spec}\`, declared only as an OPTIONAL peer — pnpm installs nothing for it, so this entry throws on a plain \`pnpm add jenosize-ui\`.`
        );
        continue;
      }
      fail(
        `exports["${subpath}"] imports \`${spec}\` — \`${name}\` is in NEITHER dependencies nor peerDependencies (a devDependency does not reach consumers).`
      );
    }
  }
}

// ─── report ──────────────────────────────────────────────────────────────────
const unique = [...new Set(findings)];
if (unique.length === 0) {
  console.log(`✓ packaging: ${Object.keys(pkg.exports ?? {}).length} export entries resolve; every runtime import is declared`);
  process.exit(0);
}
console.error(`✖ packaging: ${unique.length} finding(s) — this package would not install cleanly\n`);
for (const f of unique) console.error(`  • ${f}`);
console.error(`\n  (read by ${relative(ROOT, fileURLToPath(import.meta.url))} — it reads dist/, so it runs AFTER build)`);
process.exit(check ? 1 : 0);
