#!/usr/bin/env node
// jenosizeui release ritual — the ONE step that cuts AND publishes a version tag.
//
//   pnpm release <patch|minor|major> [--dry-run] [--skip-checks] [--push]
//
// Does, in order: verify a clean tree → run the full gate suite (unless --skip-checks)
// → bump package.json → prepend a CHANGELOG.md section derived from the conventional
// commits since the last tag → commit → commit the freshly built dist/ ON TOP → put the
// annotated `v<x.y.z>` tag THERE → rewind the branch off the dist commit → push (or print
// the two push lines). --dry-run previews the next version + changelog and mutates nothing.
//
// Why the local dist commit: `jenosizeui` installs as a GIT DEPENDENCY pinned by tag, so the
// tagged tree must already contain dist/ (`files: ["dist"]` packs it) — a consumer runs no
// build. That used to be a GitHub Actions job (.github/workflows/release.yml) which could
// never fire: this repo lives on GitLab, so v0.1.0 shipped a stale 5-file dist for months.
// The publisher is now the machine that cuts the release — no runner, no CI token.
//
// dist/ is gitignored, so it is force-added onto a commit that is NEVER on the branch: the
// tag is the only ref that reaches it, and `main` stays dist-free.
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
const push = args.includes("--push");
const bump = args.find((a) => ["patch", "minor", "major"].includes(a));

const die = (msg) => {
  console.error(`✖ ${msg}`);
  process.exit(1);
};
const sh = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: opts.capture ? "pipe" : "inherit", ...opts });
const shOut = (cmd) => sh(cmd, { capture: true }).trim();

if (!bump) die("usage: pnpm release <patch|minor|major> [--dry-run] [--skip-checks] [--push]");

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

// ─── gates (same FULL suite the pre-push hook runs — single source in run-gates.mjs) ─
if (!skipChecks) {
  console.log("running release gates (full)…");
  try {
    sh("node scripts/run-gates.mjs full");
  } catch {
    die("release gates failed — not releasing.");
  }
}

// ─── write, commit ───────────────────────────────────────────────────────────
const header = "# Changelog\n\n";
const prev = existsSync(CHANGELOG) ? readFileSync(CHANGELOG, "utf8").replace(/^# Changelog\n+/, "") : "";
writeFileSync(CHANGELOG, header + section + prev);

pkg.version = next;
writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2) + "\n");

sh(`git add package.json CHANGELOG.md`);
// --no-verify on both commits: the pre-commit hook runs the FAST gates, a strict subset of the
// FULL suite this script just ran. Re-running them here proves nothing and costs ~15s twice.
sh(`git commit --no-verify -m "chore(release): ${tag}"`);

// ─── publish: the tag carries dist/ ──────────────────────────────────────────
// `--skip-checks` skipped the gate suite, and `build` is its last step — so dist/ may be stale
// or absent. Build unconditionally in that case; otherwise the gates' own build is the artifact.
if (skipChecks) {
  console.log("building dist/ (gates were skipped)…");
  sh("pnpm build");
}
if (!existsSync(join(ROOT, "dist", "index.js"))) die("dist/index.js is missing — run `pnpm build` and retry.");

const branch = shOut("git rev-parse --abbrev-ref HEAD");
const releaseCommit = shOut("git rev-parse HEAD");

sh(`git add -f dist`);
sh(`git commit --no-verify -m "chore(release): prebuilt dist for ${tag}"`);
sh(`git tag -a ${tag} -m "${tag}"`);

// Rewind the BRANCH off the dist commit — the tag keeps that commit alive, and `main` never
// carries dist/. --soft (not --hard) leaves the built files on disk; unstaging returns them to
// their normal ignored-and-untracked state, so the working tree is exactly as it was.
sh(`git reset --soft ${releaseCommit}`);
sh(`git restore --staged dist`);

const pushBranch = `git push --no-verify origin ${branch}`;
const pushTag = `git push --no-verify origin ${tag}`;

if (push) {
  // --no-verify: the pre-push hook is the same FULL suite, already run above.
  sh(pushBranch);
  sh(pushTag);
  console.log(`\n✓ released ${tag} — branch + tag pushed.`);
} else {
  console.log(`\n✓ committed + tagged ${tag} (dist/ committed on the tag only).`);
  console.log(`  Push BOTH — the tag is not reachable from the branch, so --follow-tags will not carry it:`);
  console.log(`    ${pushBranch}`);
  console.log(`    ${pushTag}`);
}
console.log(`\n  Consumers install it with:`);
console.log(`    pnpm add jenosizeui@"git+ssh://git@gitlab.jenosize.io/package/jenosize-ui.git#${tag}"`);
