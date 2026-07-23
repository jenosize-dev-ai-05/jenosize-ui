#!/usr/bin/env node
// jenosizeui release ritual — the local step that CUTS a version tag; release.yml
// (triggered on the pushed `v*` tag) is the publisher that builds + attaches dist/.
//
//   pnpm release <patch|minor|major> [--dry-run] [--skip-checks]
//
// Does, in order: verify a clean tree → run the full gate suite (unless --skip-checks)
// → bump package.json → prepend a CHANGELOG.md section derived from the conventional
// commits since the last tag → commit + annotated `v<x.y.z>` tag → print the push line.
// --dry-run previews the next version + changelog and mutates nothing.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PKG_PATH = join(ROOT, "package.json");
const CHANGELOG = join(ROOT, "CHANGELOG.md");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const skipChecks = args.includes("--skip-checks");
const bump = args.find((a) => ["patch", "minor", "major"].includes(a));

const die = (msg) => {
  console.error(`✖ ${msg}`);
  process.exit(1);
};
const sh = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: opts.capture ? "pipe" : "inherit", ...opts });
const shOut = (cmd) => sh(cmd, { capture: true }).trim();

if (!bump) die("usage: pnpm release <patch|minor|major> [--dry-run] [--skip-checks]");

// ─── next version ────────────────────────────────────────────────────────────
const pkg = JSON.parse(readFileSync(PKG_PATH, "utf8"));
const [maj, min, pat] = pkg.version.split(".").map(Number);
const next = { patch: `${maj}.${min}.${pat + 1}`, minor: `${maj}.${min + 1}.0`, major: `${maj + 1}.0.0` }[bump];
const tag = `v${next}`;

// ─── preflight ───────────────────────────────────────────────────────────────
if (!dryRun) {
  if (shOut("git status --porcelain")) die("working tree is not clean — commit or stash first.");
  const existing = shOut("git tag --list " + tag);
  if (existing) die(`tag ${tag} already exists.`);
}

// ─── changelog from conventional commits since the last tag ──────────────────
// Highest existing v* tag by semver (not `git describe`, which needs the tag to be an
// ancestor of HEAD — ours may sit on a diverged line). `<tag>..HEAD` is still well
// defined: commits reachable from HEAD but not from the tag.
const lastTag = shOut("git tag --list 'v*' --sort=-v:refname").split("\n").filter(Boolean)[0] ?? "";
const range = lastTag ? `${lastTag}..HEAD` : "HEAD";
const subjects = shOut(`git log ${range} --pretty=format:%s`).split("\n").filter(Boolean);

const GROUPS = [
  ["feat", "Features"],
  ["fix", "Bug Fixes"],
  ["perf", "Performance"],
  ["refactor", "Refactors"],
  ["docs", "Docs"],
  ["build", "Build"],
  ["ci", "CI"],
];
const buckets = new Map(GROUPS.map(([k]) => [k, []]));
for (const s of subjects) {
  const m = s.match(/^(\w+)(?:\([^)]*\))?!?:\s*(.+)$/);
  if (!m) continue;
  const [, type] = m;
  if (type === "chore" && /^chore\(release\)/.test(s)) continue; // skip prior release commits
  if (buckets.has(type)) buckets.get(type).push(s.trim());
}
const date = new Date().toISOString().slice(0, 10);
let section = `## ${tag} — ${date}\n\n`;
let any = false;
for (const [key, heading] of GROUPS) {
  const items = buckets.get(key);
  if (!items.length) continue;
  any = true;
  section += `### ${heading}\n\n`;
  for (const it of items) section += `- ${it.replace(/^(\w+)(\([^)]*\))?!?:\s*/, "")}\n`;
  section += "\n";
}
if (!any) section += "_No conventional-commit changes since the last tag._\n\n";

// ─── preview ─────────────────────────────────────────────────────────────────
console.log(`\n${pkg.version} → ${next}  (${bump})   tag ${tag}`);
console.log(`commits since ${lastTag || "start"}: ${subjects.length}\n`);
console.log(section.replace(/\n/g, "\n  "));

if (dryRun) {
  console.log("(--dry-run: nothing written, committed, or tagged)");
  process.exit(0);
}

// ─── gates ───────────────────────────────────────────────────────────────────
if (!skipChecks) {
  console.log("running release gates…");
  for (const cmd of [
    "pnpm typecheck",
    "pnpm lint",
    "pnpm format:check",
    "pnpm check:components",
    "pnpm catalog:check",
    "pnpm api:check",
    "pnpm contrast",
    "pnpm graph:check",
    "pnpm test:run",
    "pnpm build",
  ]) {
    try {
      sh(cmd);
    } catch {
      die(`gate failed: ${cmd} — not releasing.`);
    }
  }
}

// ─── write, commit, tag ──────────────────────────────────────────────────────
const header = "# Changelog\n\n";
const prev = existsSync(CHANGELOG) ? readFileSync(CHANGELOG, "utf8").replace(/^# Changelog\n+/, "") : "";
writeFileSync(CHANGELOG, header + section + prev);

pkg.version = next;
writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2) + "\n");

sh(`git add package.json CHANGELOG.md`);
sh(`git commit -m "chore(release): ${tag}"`);
sh(`git tag -a ${tag} -m "${tag}"`);

console.log(`\n✓ committed + tagged ${tag}.`);
console.log(`  Push to trigger release.yml (build + GitHub Release):`);
console.log(`    git push --follow-tags`);
