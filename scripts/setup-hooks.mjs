#!/usr/bin/env node
// Point git at the committed .githooks/ dir so pre-commit / pre-push are active for
// anyone with a checkout. Idempotent; wired to the package.json `prepare` script so
// `pnpm install` activates it. No-ops safely when there is no checkout of these hooks
// (e.g. installed as a git dependency — .githooks/ is not in the published `files`).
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
