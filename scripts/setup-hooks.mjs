#!/usr/bin/env node
// Point git at the committed .githooks/ dir so pre-commit / pre-push are active for
// anyone with a checkout. Idempotent; run once per fresh clone via `pnpm hooks:install`.
//
// It is deliberately NOT the `prepare` script: npm/pnpm run `prepare` when a package is
// installed as a GIT DEPENDENCY, which made every consumer install pull our whole
// devDependency tree and build the library — for nothing, since a release tag already
// carries a prebuilt dist/. No `prepare` key means no consumer-side build.
//
// No-ops safely when there is no checkout of these hooks.
import { execSync } from "node:child_process";
import { chmodSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const hooksDir = join(ROOT, ".githooks");

if (!existsSync(join(hooksDir, "pre-commit"))) process.exit(0); // not our repo checkout

try {
  execSync("git rev-parse --is-inside-work-tree", { cwd: ROOT, stdio: "ignore" });
} catch {
  process.exit(0); // not a git work tree
}

for (const h of ["pre-commit", "pre-push"]) chmodSync(join(hooksDir, h), 0o755);
execSync("git config core.hooksPath .githooks", { cwd: ROOT, stdio: "ignore" });
console.log("✓ git hooks active (core.hooksPath → .githooks): pre-commit=fast gates, pre-push=full gates");
