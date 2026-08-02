#!/usr/bin/env node
// Single source of truth for the gate suites run by the git hooks (.githooks/) and
// the release ritual (scripts/release.mjs). Keeps the "what must pass" list in ONE
// place so pre-commit / pre-push / release can never drift apart.
//
//   node scripts/run-gates.mjs fast   — deterministic + types/lint/format (git pre-commit)
//   node scripts/run-gates.mjs full   — fast + tests + build            (git pre-push / release)
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Fast: everything cheap + deterministic — safe to run on every commit (~10-15s).
export const FAST = [
  "typecheck",
  "lint",
  "format:check",
  "check:components",
  "catalog:check",
  "api:check",
  "docs:check",
  "play:check",
  "snippet:check",
  "compound:check",
  "slots:check",
  "seamless:check",
  "field:check",
  "props:check",
  "contrast",
  "graph:check",
];
// Full: the fast set plus the heavier proofs. (test:visual is intentionally NOT here —
// it boots Vite + is OS/font-sensitive; it runs in the pinned container in CI.)
export const FULL = [...FAST, "test:run", "build"];

// Run directly (not imported) → execute the requested level.
if (import.meta.url === `file://${process.argv[1]}`) {
  const level = process.argv[2] === "full" ? "full" : "fast";
  const gates = level === "full" ? FULL : FAST;
  console.log(`▶ running ${level} gates (${gates.length})`);
  for (const g of gates) {
    try {
      execSync(`pnpm ${g}`, { cwd: ROOT, stdio: "inherit" });
    } catch {
      console.error(`\n✖ gate failed: pnpm ${g}\n  (bypass once with --no-verify if you must)`);
      process.exit(1);
    }
  }
  console.log(`\n✓ ${level} gates passed`);
}
