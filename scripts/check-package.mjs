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
//     honours `optional: true` and installs nothing, so `import { Button } from "jenosizeui"`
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
// Optional peers are legal, but only for an entry that is opt-in BY DESIGN: `jenosizeui/icons`
// re-exports @untitledui/* (licence: re-export, never vendor — see docs/icon-policy.md), and a
// consumer who never imports that subpath must not have to install them. Anything reachable
// from the root barrel must resolve with nothing but `pnpm add jenosizeui`.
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
const SPEC_RE = /(?:\bfrom\s*|\bimport\s*)["']([^"']+)["']/g;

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
          `exports["${subpath}"] imports \`${spec}\`, declared only as an OPTIONAL peer — pnpm installs nothing for it, so this entry throws on a plain \`pnpm add jenosizeui\`.`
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
