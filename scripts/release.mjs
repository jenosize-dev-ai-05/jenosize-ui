#!/usr/bin/env node
// jenosize-ui release ritual — the ONE step that cuts AND publishes a version tag.
//
//   pnpm release <patch|minor|major> [--dry-run] [--skip-checks] [--push] [--npm] [--npm-tag <name>]
//
// `--npm` publishes to the registry; `--npm-tag next` publishes WITHOUT moving `latest`, so the
// real tarball can be installed and tested before it becomes what everyone resolves to. Promote
// with `npm dist-tag add <pkg>@<version> latest`. Default dist-tag is `latest`.
//
// Does, in order: verify a clean tree → run the full gate suite (unless --skip-checks)
// → bump package.json → prepend a CHANGELOG.md section derived from the conventional
// commits since the last tag → commit → commit the freshly built dist/ ON TOP → put the
// annotated `v<x.y.z>` tag THERE → rewind the branch off the dist commit → push (or print
// the two push lines) → with --push, create the tag's GITHUB RELEASE. --dry-run previews the
// next version + changelog and mutates nothing.
//
// RULE (owner, 2026-11-27): a pushed version ALWAYS gets a GitHub Release, its body rendered by
// scripts/release-notes.mjs from the same commits as the CHANGELOG section. --push therefore
// refuses to start without a working `gh`, and a Release that fails leaves a retry command.
//
// Why the local dist commit: `jenosize-ui` installs as a GIT DEPENDENCY pinned by tag, so the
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

import { assertGhReady, changelogSection, collect, publishRelease } from "./release-notes.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PKG_PATH = join(ROOT, "package.json");
const CHANGELOG = join(ROOT, "CHANGELOG.md");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const skipChecks = args.includes("--skip-checks");
const push = args.includes("--push");
// `npm publish` is a ONE-WAY door (no replace, no unpublish after 72h), so it gets its own flag
// rather than riding along on --push. See the npm block at the bottom.
const npm = args.includes("--npm");
// The npm DIST-TAG — which name consumers resolve this version by. `latest` is what a bare
// `pnpm add jenosize-ui` gets, so publishing there is the step that reaches everyone at once.
// `--npm-tag next` publishes a version that is fully installable by exact name but moves nobody,
// which is how you test the real tarball before it becomes the default. Note the version number
// is burned either way — a dist-tag controls who RESOLVES to it, not whether it exists.
const npmTagIdx = args.indexOf("--npm-tag");
const npmTag = npmTagIdx === -1 ? "latest" : args[npmTagIdx + 1];
const bump = args.find((a) => ["patch", "minor", "major"].includes(a));

const die = (msg) => {
  console.error(`✖ ${msg}`);
  process.exit(1);
};
const sh = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: opts.capture ? "pipe" : "inherit", ...opts });
const shOut = (cmd) => sh(cmd, { capture: true }).trim();

if (!bump) die("usage: pnpm release <patch|minor|major> [--dry-run] [--skip-checks] [--push] [--npm] [--npm-tag <name>]");

// ─── next version ────────────────────────────────────────────────────────────
const pkg = JSON.parse(readFileSync(PKG_PATH, "utf8"));
const [maj, min, pat] = pkg.version.split(".").map(Number);
const next = { patch: `${maj}.${min}.${pat + 1}`, minor: `${maj}.${min + 1}.0`, major: `${maj + 1}.0.0` }[bump];
const tag = `v${next}`;

// ─── preflight ───────────────────────────────────────────────────────────────
// The --npm guards live HERE, not beside the publish call at the bottom: everything between the
// two is a 48s gate suite plus four commits, and a flag combination that was never going to be
// allowed should cost none of that.
if (npm && skipChecks) {
  die(
    "--npm with --skip-checks is refused. pack:check is the gate that judges the exact tarball a\n" +
      "  consumer installs, and an npm publish cannot be taken back — that trade is not on offer."
  );
}
if (npm && !push) {
  die(
    "--npm without --push is refused. Publishing a version whose tag never reached origin leaves\n" +
      "  the registry holding code nobody can audit. Add --push, or publish by hand afterwards."
  );
}
// A flag that is accepted and then ignored is worse than one that does not exist: you would read
// the green output as "published to next" and it went to latest.
// The GitHub Release is mandatory for a pushed version — check `gh` BEFORE a 7-minute gate run,
// not after the tag is already public.
if (push && !dryRun) {
  try {
    assertGhReady();
  } catch (error) {
    die(error.message);
  }
}
if (npmTagIdx !== -1 && !npm) die("--npm-tag has no meaning without --npm — nothing is being published.");
if (npmTagIdx !== -1 && (!npmTag || npmTag.startsWith("-"))) die("--npm-tag needs a name, e.g. `--npm-tag next`.");
// npm rejects a dist-tag that parses as a version, because `pnpm add pkg@1.2.3` would be ambiguous.
// Catching it here costs nothing; catching it at publish time costs a pushed tag.
if (/^v?\d+\.\d+/.test(npmTag)) die(`--npm-tag "${npmTag}" looks like a version — npm refuses dist-tags that parse as semver.`);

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
const commits = collect(range);
const date = new Date().toISOString().slice(0, 10);
const section = changelogSection(tag, lastTag, commits, date);

// ─── preview ─────────────────────────────────────────────────────────────────
console.log(`\n${pkg.version} → ${next}  (${bump})   tag ${tag}`);
console.log(`conventional commits since ${lastTag || "start"}: ${commits.length}\n`);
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
  // The GitHub Release: reversible (edit/delete), so it goes BEFORE the one-way npm publish.
  console.log(`\ncreating the GitHub Release for ${tag}…`);
  try {
    console.log(`✓ ${publishRelease(tag)}`);
  } catch (error) {
    die(
      `${tag} is pushed, but its GitHub Release is NOT created (${error.message}).\n` +
        `  The rule is that every released version has one. Finish it with:\n` +
        `    pnpm release:notes ${tag} --publish`
    );
  }
} else {
  console.log(`\n✓ committed + tagged ${tag} (dist/ committed on the tag only).`);
  console.log(`  Push BOTH — the tag is not reachable from the branch, so --follow-tags will not carry it:`);
  console.log(`    ${pushBranch}`);
  console.log(`    ${pushTag}`);
  console.log(`  …then create its GitHub Release (every released version has one):`);
  console.log(`    pnpm release:notes ${tag} --publish`);
}
console.log(`\n  Consumers install it with:`);
console.log(`    pnpm add jenosize-ui@"git+ssh://git@gitlab.jenosize.io/package/jenosize-ui.git#${tag}"`);

// ─── npm: a SEPARATE, opt-in step ────────────────────────────────────────────
// Deliberately not automatic, and deliberately not implied by --push. Pushing a tag is reversible
// within this org; `npm publish` is a one-way door — a published version cannot be replaced, only
// deprecated, and unpublish is blocked after 72h. Two preconditions it cannot check for itself:
//
//  1. WRITTEN owner sign-off to release Jenosize-owned code as MIT under this name. Until that
//     exists, publishing is the wrong action no matter how green the gates are.
//  2. `pnpm license:check` + `pnpm pack:check` — both already ran in the FULL suite above, so the
//     tarball's LICENSE, THIRD-PARTY-NOTICES.md and per-bundle legal banners are proven present.
//
// Ordering is deliberate: this runs AFTER both pushes. A push is retryable, a publish is not — so
// the reversible half of the release goes first, and a publish that fails leaves a tag that is
// merely un-published (recoverable with one command) rather than a registry version with no tag.
const publishCmd = `npm publish --access public --tag ${npmTag}`;
const promoteCmd = `npm dist-tag add ${pkg.name}@${next} latest`;

if (npm) {
  console.log(`\npublishing ${tag} to npm as dist-tag "${npmTag}"…`);
  try {
    sh(publishCmd);
  } catch {
    die(
      `${tag} is committed, tagged and PUSHED — but not published.\n` +
        `  Nothing needs undoing. Finish it with:  ${publishCmd}\n` +
        `  (ENEEDAUTH means run 'npm login'; E403 means the name is taken by another account.)`
    );
  }
  console.log(`✓ published ${pkg.name}@${next} to npm under "${npmTag}".`);

  if (npmTag === "latest") {
    console.log(`  Every consumer's next \`pnpm add ${pkg.name}\` resolves to this version.`);
  } else {
    // A non-latest publish is HALF a release: installable, but nobody is pointed at it. Say so
    // loudly — the silent failure this guards against is believing you shipped when a bare
    // `pnpm add` still resolves to the old version (or, on a first publish, to nothing).
    console.log(`\n  ⚠ NOT the default version — a bare \`pnpm add ${pkg.name}\` does NOT resolve here.`);
    console.log(`    Test it:     pnpm add ${pkg.name}@${npmTag}`);
    console.log(`    Promote it:  ${promoteCmd}`);
  }
} else {
  console.log(`\n  npm (opt-in, one-way): re-run with --npm, or publish this tag by hand:`);
  console.log(`    ${publishCmd}`);
  console.log(`  Requires written owner sign-off first — see docs/icon-policy.md § Licensing.`);
}
