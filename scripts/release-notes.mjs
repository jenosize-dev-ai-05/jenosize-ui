#!/usr/bin/env node
// Release notes — ONE renderer for both CHANGELOG.md and the GitHub Release body.
//
//   node scripts/release-notes.mjs <tag>            print the notes for an existing tag
//   node scripts/release-notes.mjs <tag> --publish  create (or update) its GitHub Release
//   node scripts/release-notes.mjs --all --publish  backfill a Release for every v* tag
//
// RULE (owner, 2026-11-27): every released version has a GitHub Release whose body is these
// notes. `pnpm release --push` does it as its last reversible step and refuses to start without a
// working `gh`; this CLI is the retry / backfill path.
//
// The format is the conventional-changelog one (what release-please and semantic-release emit):
// a `⚠ BREAKING CHANGES` section first, then Features / Bug Fixes / …, each entry
// `- **scope:** subject ([sha](commit-url))`, and GitHub's own `**Full Changelog**: compare` footer.
// It is DERIVED from commits, never hand-written, so a commit subject is the release note — write
// it for the reader of this page.
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

const sh = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, stdio: "inherit", ...opts });
const shOut = (cmd) => execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

/** `owner/name` of the GitHub repo, from package.json's `repository` — the one place it is written. */
export const GITHUB_REPO = (() => {
  const url = typeof pkg.repository === "string" ? pkg.repository : (pkg.repository?.url ?? "");
  const m = url.match(/github\.com[/:]([^/]+\/[^/.]+)/);
  if (!m) throw new Error(`package.json "repository" is not a GitHub URL: ${url}`);
  return m[1];
})();
const WEB = `https://github.com/${GITHUB_REPO}`;

const GROUPS = [
  ["feat", "Features"],
  ["fix", "Bug Fixes"],
  ["perf", "Performance"],
  ["refactor", "Refactors"],
  ["docs", "Docs"],
  ["build", "Build"],
  ["ci", "CI"],
];

/** Every `v*` tag, highest semver first. */
export function versionTags() {
  return shOut("git tag --list 'v*' --sort=-v:refname").split("\n").filter(Boolean);
}

/** The tag released immediately before `tag` (by semver), or "" for the first one. */
export function previousTag(tag) {
  const all = versionTags();
  const i = all.indexOf(tag);
  return i === -1 ? (all[0] ?? "") : (all[i + 1] ?? "");
}

/**
 * The BREAKING note a commit body carries, in any of the three spellings this repo has used:
 * `BREAKING CHANGE: text`, `BREAKING: text`, or a `BREAKING CHANGES` heading over a list.
 */
function breakingNote(body) {
  const lines = body.split("\n").filter((l) => !/^Co-Authored-By:/i.test(l));
  const at = lines.findIndex((l) => /^BREAKING(?:[ -]CHANGES?)?\b:?/.test(l));
  if (at === -1) return null;
  const inline = lines[at].replace(/^BREAKING(?:[ -]CHANGES?)?:?\s*/, "").trim();
  const out = inline ? [inline] : [];
  let i = at + 1;
  if (!inline) while (i < lines.length && lines[i].trim() === "") i++;
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (l.trim() === "") {
      // A heading-form list may span blank lines between items; a paragraph ends at the first one.
      const nextText = lines.slice(i + 1).find((x) => x.trim() !== "");
      if (inline || nextText == null || !/^\s*[-*]\s|^\s{2,}/.test(nextText)) break;
      continue;
    }
    out.push(l);
  }
  return reflow(out);
}

/**
 * Undo a commit body's hard wrap: a line that starts a list item starts a new item, every other
 * line continues the one before. GitHub renders a single newline in a Release body as a line
 * break, so a 72-column body pasted verbatim reads as ragged verse.
 */
function reflow(lines) {
  const items = [];
  for (const raw of lines) {
    const l = raw.trim();
    if (l === "") continue;
    if (/^[-*]\s/.test(l) || items.length === 0) items.push(l.replace(/^[-*]\s+/, ""));
    else items[items.length - 1] += ` ${l}`;
  }
  return items.length ? items.join("\n") : null;
}

/** Conventional commits in a git range, parsed. Release commits are skipped. */
export function collect(range) {
  const raw = shOut(`git log ${range} --format=%H%x1f%s%x1f%b%x1e`);
  const commits = [];
  for (const rec of raw.split("\x1e")) {
    const [hash, subject, body = ""] = rec.replace(/^\n/, "").split("\x1f");
    if (!hash || !subject) continue;
    const m = subject.match(/^(\w+)(?:\(([^)]*)\))?(!)?:\s*(.+)$/);
    if (!m) continue;
    const [, type, scope, bang, text] = m;
    if (type === "chore" && scope === "release") continue;
    const note = breakingNote(body);
    commits.push({ hash, type, scope: scope ?? null, text: text.trim(), breaking: bang ? (note ?? text.trim()) : note });
  }
  return commits;
}

function entry(c, text = c.text) {
  const scope = c.scope ? `**${c.scope}:** ` : "";
  const link = `([${c.hash.slice(0, 7)}](${WEB}/commit/${c.hash}))`;
  // A multi-line note keeps its own lines, indented under the bullet.
  // A note that was a LIST stays one: its first item leads, the rest nest under it.
  const [first, ...rest] = text.split("\n");
  return [`- ${scope}${first} ${link}`, ...rest.map((l) => `  - ${l}`)].join("\n");
}

/** The grouped sections — shared by CHANGELOG.md and the GitHub Release body. */
export function renderBody(commits) {
  const parts = [];
  const breaking = commits.filter((c) => c.breaking);
  if (breaking.length) parts.push(`### ⚠ BREAKING CHANGES\n\n${breaking.map((c) => entry(c, c.breaking)).join("\n")}`);
  for (const [type, heading] of GROUPS) {
    const items = commits.filter((c) => c.type === type);
    if (items.length) parts.push(`### ${heading}\n\n${items.map((c) => entry(c)).join("\n")}`);
  }
  return parts.length ? parts.join("\n\n") : "_No conventional-commit changes since the last tag._";
}

/** The CHANGELOG.md section for one version. */
export function changelogSection(tag, prevTag, commits, date) {
  const title = prevTag ? `[${tag}](${WEB}/compare/${prevTag}...${tag})` : tag;
  return `## ${title} — ${date}\n\n${renderBody(commits)}\n\n`;
}

/** The GitHub Release body: the same sections, plus how to install it and the compare footer. */
export function releaseBody(tag, prevTag, commits) {
  const version = tag.replace(/^v/, "");
  const footer = prevTag ? `\n\n**Full Changelog**: ${WEB}/compare/${prevTag}...${tag}` : "";
  return `${renderBody(commits)}\n\n### Install\n\n\`\`\`sh\npnpm add ${pkg.name}@${version}\n\`\`\`${footer}\n`;
}

/** The date a tag was cut (its own date for an annotated tag), as YYYY-MM-DD. */
function tagDate(tag) {
  return shOut(`git log -1 --format=%cs ${tag}`);
}

/**
 * Create the GitHub Release for an existing, pushed tag — or update its notes if one exists.
 * The tag reaches GitHub through the GitLab push MIRROR, not from here, so this waits for it
 * rather than letting `gh` invent a tag on the default branch (which would point at a commit
 * WITHOUT dist/ — the one thing a release tag must carry).
 */
export function publishRelease(tag, { waitSeconds = 600 } = {}) {
  const prevTag = previousTag(tag);
  const body = releaseBody(tag, prevTag, collect(prevTag ? `${prevTag}..${tag}` : tag));
  const file = join(mkdtempSync(join(tmpdir(), "jz-notes-")), `${tag}.md`);
  writeFileSync(file, body);

  const deadline = Date.now() + waitSeconds * 1000;
  for (;;) {
    try {
      shOut(`gh api repos/${GITHUB_REPO}/git/ref/tags/${tag} --silent`);
      break;
    } catch {
      if (Date.now() > deadline) {
        throw new Error(`${tag} has not reached github.com/${GITHUB_REPO} after ${waitSeconds}s — is the GitLab push mirror running?`);
      }
      console.log(`  waiting for the mirror to carry ${tag} to GitHub…`);
      execSync("sleep 15");
    }
  }

  const isLatest = versionTags()[0] === tag;
  const flags = [`--title ${tag}`, `--notes-file "${file}"`, `--latest=${isLatest}`];
  if (/-/.test(tag)) flags.push("--prerelease");
  let exists = true;
  try {
    shOut(`gh release view ${tag} --repo ${GITHUB_REPO} --json tagName`);
  } catch {
    exists = false;
  }
  if (exists) sh(`gh release edit ${tag} --repo ${GITHUB_REPO} ${flags.join(" ")}`);
  else sh(`gh release create ${tag} --repo ${GITHUB_REPO} --verify-tag ${flags.join(" ")}`);
  return `${WEB}/releases/tag/${tag}`;
}

/** Fail fast (before a 7-minute gate run) when the Release step could not possibly succeed. */
export function assertGhReady() {
  try {
    shOut("gh auth status");
    shOut(`gh api repos/${GITHUB_REPO} --silent`);
  } catch {
    throw new Error(
      `\`gh\` cannot reach github.com/${GITHUB_REPO}. A GitHub Release is part of every pushed release.\n` +
        `  Fix it with \`gh auth login\` (needs the \`repo\` scope), then re-run.`
    );
  }
}

// ─── CLI ─────────────────────────────────────────────────────────────────────
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const publish = args.includes("--publish");
  const all = args.includes("--all");
  const tags = all ? [...versionTags()].reverse() : args.filter((a) => !a.startsWith("--"));
  if (!tags.length) {
    console.error("usage: node scripts/release-notes.mjs <tag> [--publish] | --all [--publish]");
    process.exit(1);
  }
  for (const tag of tags) {
    if (!versionTags().includes(tag)) {
      console.error(`✖ ${tag} is not a v* tag in this repo.`);
      process.exit(1);
    }
    if (!publish) {
      const prev = previousTag(tag);
      console.log(`# ${tag} — ${tagDate(tag)}\n\n${releaseBody(tag, prev, collect(prev ? `${prev}..${tag}` : tag))}`);
      continue;
    }
    console.log(`✓ ${publishRelease(tag, { waitSeconds: 0 })}`);
  }
}
