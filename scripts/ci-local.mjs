#!/usr/bin/env node
/**
 * Run the CI suite the way CI runs it — in a **clean checkout**, not in this working tree.
 *
 * ## The hole this closes
 *
 * Every gate in `run-gates.mjs` reads the WORKING TREE, which is deliberate and is what makes a
 * multi-commit split cheap. But it also means a gate can pass here because of state CI does not
 * have, and nothing in the hooks can see the difference. That is not hypothetical — it shipped:
 *
 * `tests/dist-types/*` imports `../../dist/<entry>` on purpose (it type-checks the BUILT `.d.ts`,
 * the cross-entry interop `tsc --noEmit` structurally cannot see). `lint` is second in FAST and
 * `build` is FULL-only, so nothing produces `dist/` before the linter asks about it. Locally a stale
 * `dist/` from a previous build was always lying around, so `pnpm lint` passed. On a fresh clone
 * there is none, so it failed with two `import-x/no-unresolved` errors — and because the Pages
 * `deploy` job is `needs: gates`, **the docs site silently stopped publishing for three weeks and
 * four consecutive red runs.** Every local hook was green throughout.
 *
 * ## Why an environment, not a longer gate list
 *
 * `pnpm gates ci` already IS the right list (FULL minus `test:visual`, derived by subtraction). The
 * thing that differed was never the list — it was the filesystem. So this script reproduces the
 * environment instead, and gets four divergences for the price of one:
 *
 *  1. **gates that read untracked build output** — `dist/`, the bug above.
 *  2. **a lockfile out of sync with `package.json`** — `--frozen-lockfile` fails on CI and nowhere
 *     else, because a plain local `pnpm install` just fixes it and moves on.
 *  3. **anything leaning on `.refs/`** — gitignored, so it does not exist in a fresh checkout.
 *  4. **anything leaning on an UNCOMMITTED file.** The biggest of the four and the least visible: a
 *     working-tree gate cannot tell a tracked file from one you forgot to `git add`, so a commit can
 *     pass every hook and still fail a fresh clone. A worktree at the push tip can only see what is
 *     actually committed.
 *
 * ## What it deliberately does NOT do
 *
 * No `test:visual`. `gates ci` excludes it by subtraction because the baselines are `*-darwin.png`
 * and there is no Linux set — and here the reason is different but the answer is the same: the pixel
 * gate needs a dev server on the pinned `:5173`, and this script must never race the one the
 * developer is using. `pre-push` runs `gates full` for that, in this tree, where it belongs.
 *
 * No `pnpm ref:uui` when `.refs/` already exists here: that would re-clone a large read-only mirror
 * over the network on every push. The worktree gets a **symlink** to the existing one instead, which
 * reproduces what CI HAS (the ref present) without paying for what CI DOES to get it. With no local
 * `.refs/`, it falls back to the real clone, so a first run is still correct.
 */
import { execSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";

const ROOT = process.cwd();
/** The commit to prove. HEAD is the push tip for an ordinary `git push`; overridable for a spot check. */
const REF = process.argv[2] ?? "HEAD";

const sh = (cmd, opts = {}) => execSync(cmd, { stdio: "pipe", encoding: "utf8", ...opts }).trim();
const step = (label) => console.log(`\n▶ ${label}`);

/** Run a command in the worktree, streaming its output. Returns the exit code. */
const run = (cmd, args, cwd) => spawnSync(cmd, args, { cwd, stdio: "inherit", shell: false }).status ?? 1;

const sha = sh(`git rev-parse ${REF}`);
const subject = sh(`git log -1 --pretty=%s ${sha}`);

/* A worktree, not a clone: it shares this repo's object database, so there is no network fetch and
 * no second copy of the history — but the FILES are materialised fresh from the commit, which is the
 * whole point. Gitignored paths (`dist/`, `.refs/`, `node_modules/`) simply are not there. */
const dir = mkdtempSync(join(tmpdir(), "jz-ci-"));
const tree = join(dir, "tree");

console.log(`▶ ci:local — proving ${sha.slice(0, 8)} in a clean checkout`);
console.log(`  ${subject}`);
console.log(`  worktree: ${tree}`);

let code = 1;
try {
  sh(`git worktree add --detach --quiet ${JSON.stringify(tree)} ${sha}`);

  /* The reference mirror. See the header: symlinked when it exists, cloned when it does not. */
  const refs = resolve(ROOT, ".refs");
  if (existsSync(refs)) {
    symlinkSync(refs, join(tree, ".refs"), "dir");
    console.log("  .refs: symlinked from this checkout (no re-clone)");
  }

  step("pnpm install --frozen-lockfile");
  code = run("pnpm", ["install", "--frozen-lockfile"], tree);
  if (code !== 0) {
    console.error("\n✖ ci:local — `pnpm install --frozen-lockfile` failed.");
    console.error("  The lockfile does not match package.json. A plain `pnpm install` here would");
    console.error("  paper over it; CI cannot. Run `pnpm install` and COMMIT pnpm-lock.yaml.");
    process.exit(code);
  }

  if (!existsSync(join(tree, ".refs"))) {
    step("pnpm ref:uui");
    code = run("pnpm", ["ref:uui"], tree);
    if (code !== 0) process.exit(code);
  }

  step("pnpm gates ci");
  code = run("pnpm", ["gates", "ci"], tree);
} finally {
  /* Always, even on a failure or a Ctrl-C: a leaked worktree makes `git worktree list` lie and the
   * next run's `add` collide. `--force` because node_modules makes the tree dirty by definition. */
  try {
    sh(`git worktree remove --force ${JSON.stringify(tree)}`);
  } catch {
    /* The add may never have happened. Fall through to the directory removal, which is enough. */
  }
  sh("git worktree prune");
  rmSync(dir, { recursive: true, force: true });
}

if (code === 0) {
  console.log(`\n✓ ci:local — ${sha.slice(0, 8)} passes \`gates ci\` in a clean checkout`);
  console.log("  Local green now means CI green: same list, same filesystem.");
} else {
  console.error(`\n✖ ci:local — ${sha.slice(0, 8)} FAILS in a clean checkout while passing in this tree.`);
  console.error("  That gap is the point of this gate. The gate above depends on something not in");
  console.error("  the commit: build output (`dist/`), a gitignored path, or a file you did not");
  console.error("  `git add`. Fix the dependency, not this script.");
}
process.exit(code);
