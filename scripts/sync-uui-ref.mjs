#!/usr/bin/env node
// Sync the Untitled UI React source as a LOCAL, READ-ONLY visual reference.
//
//   pnpm ref:uui
//
// Clones (shallow) github.com/untitleduico/react into .refs/untitledui-react on
// first run, then fast-forward pulls on subsequent runs. The .refs/ dir is
// gitignored — it must NEVER be committed. It exists only so we can read exact
// visual values (heights, padding, radius, shadow layers, transition timing,
// per-state colors) and re-express them as our semantic @theme tokens on our
// Base UI structure (AGENTS.md §7/§8). Do NOT copy their React Aria logic or
// raw ramp classes, and do NOT reference PRO examples — free-tier / MIT only.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = "https://github.com/untitleduico/react";
const DEST = join(ROOT, ".refs", "untitledui-react");

const git = (args, opts = {}) =>
  execFileSync("git", args, { stdio: "inherit", cwd: ROOT, ...opts });

if (existsSync(join(DEST, ".git"))) {
  console.log(`↻ Updating existing ref at ${DEST}`);
  git(["-C", DEST, "pull", "--ff-only"]);
} else {
  console.log(`⇩ Cloning ${REPO} → ${DEST}`);
  git(["clone", "--depth", "1", REPO, DEST]);
}

console.log(`\n✓ Untitled UI reference ready at .refs/untitledui-react`);
console.log(
  "  Read-only 1:1 visual source. Free-tier / MIT only — do NOT reference PRO examples,",
);
console.log(
  "  do NOT copy React Aria logic or raw ramp classes. Map visual values → semantic tokens.",
);
