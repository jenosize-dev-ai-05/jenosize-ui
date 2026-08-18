#!/usr/bin/env node
/* Gate: a test that builds a ProseMirror view TEARS IT DOWN, through the registry.
 *
 *   pnpm teardown:check
 *
 * **The bug this exists for is invisible where it happens and loud where it does not.** An `Editor`
 * whose test ends without `destroy()` keeps a live `DOMObserver`. `EditorView.destroy()` itself arms
 * `window.setTimeout(() => this.flush(), 20)` whenever that observer is holding mutation records
 * (`prosemirror-view` 1.42.2), so a deferred flush can land AFTER vitest has torn the jsdom
 * environment down — and `DOMObserver.flush` reads `document`. The throw is
 * `ReferenceError: document is not defined`, reported as an UNHANDLED ERROR rather than a failure:
 * the run exits non-zero while every test says passed, and vitest attributes it to whichever file
 * happened to be running at that moment, never to the file that leaked.
 *
 * Measured on 2026-08-18: nine of fourteen RTE test files had it, the error moved between
 * `find.test.ts`, `table.test.ts`, `RichTextEditor.test.tsx` and a colour test over several hours,
 * and four sessions each spent a diagnosis on the wrong file. Base rate was ~1 folder run in 3;
 * after all nine were fixed, 0 of 12.
 *
 * **Two shapes fail, and the second is why this is a gate rather than a comment.** Never destroying
 * at all is the obvious one. The dangerous one is an inline `destroy()` on a test's last line: it
 * READS as correct, and it is skipped exactly when an assertion above it throws — i.e. the leak fires
 * precisely when a test is already failing and the output is already confusing. So the rule is not
 * "call destroy somewhere", it is "tear down in a hook that runs whatever happened", and only a
 * check of the HOOK can tell those apart.
 *
 * The canonical shape is `image.test.ts`:
 *
 * ```ts
 * const live: Editor[] = [];
 * afterEach(() => { for (const editor of live) editor.destroy(); live.length = 0; });
 * ```
 *
 * SOURCE-ONLY, so it is a FAST gate. It runs before `test:run` rather than after, because the
 * failure mode it prevents is one that makes `test:run`'s own output untrustworthy — and FAST is a
 * prefix of FULL, so that ordering is structural rather than a convention someone can reshuffle.
 *
 * ── One hole, SEEN AND DECLINED — not missed ─────────────────────────────────────────────────────
 *
 * A hook that iterates a DIFFERENT collection still passes:
 * `afterEach(() => { for (const s of servers) s.destroy(); })` in a file that also builds editors.
 * So what this proves is "a hook tears down a collection", not "a hook tears down the EDITOR
 * collection". Closing that last step means knowing what the loop variable holds, which is the type
 * checker's job and not a regex's — and any regex that tried would have to match one spelling of the
 * registry (`live`), which is the exact over-fitting the matchers below were chosen to avoid. The
 * remaining hole needs a file that loops over a pool of non-editor objects AND builds editors;
 * nothing in this repo does, and the cost of chasing it is a gate that starts failing correct files.
 * Reviewed and left open on 2026-08-18. Reopen it only with a file that actually has that shape.
 *
 * ── What this scan ASSUMES, so the assumption fails loudly rather than silently ───────────────────
 *
 * Coverage is complete only while **every editor a test builds is built with a literal `new Editor(`
 * in that same file**. That is true today: all fourteen helpers are file-local, nothing exports a
 * shared `makeTestEditor`, and no non-test file in `src/` constructs one at all (`engine.ts` states
 * that second half as policy). Factor those fourteen local helpers into one shared util — a natural
 * thing to want — and this scan silently sees ZERO files. If that day comes, the fix is to follow the
 * import: check every file that imports the shared factory, not every file that says `new Editor(`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");

/** Constructing a view. `new Editor(` is the only way a test makes one — the React tree gets its
 *  instance from `useEditor`, and `render()`ing the component is torn down by testing-library's own
 *  cleanup, so neither is this rule's business. */
const BUILDS_EDITOR = /\bnew Editor\s*\(/;

/** Where a teardown hook starts. The body is examined separately — see {@link teardownHook}. */
const HOOK_START = /after(?:Each|All)\s*\(/g;

/** How far past a hook's opening the scan reads. Bounded, so that an `afterEach` doing something
 *  unrelated plus a `destroy()` five hundred lines away inside some test does not read as a pass;
 *  generous enough for a real hook that clears mocks and resets timers before tearing views down.
 *  A hook whose `destroy()` genuinely sits past this is a FALSE FAIL — the failure message says so,
 *  because the instinct otherwise is to add an allowlist entry rather than widen the span. */
const HOOK_SPAN = 800;

/** Tearing down a COLLECTION, which is what "registry" means.
 *
 *  Requiring the iteration — not merely a `.destroy()` somewhere in the hook — is what closes the
 *  hole a substring match leaves open: `afterEach(() => { mockServer.destroy(); })` in a file that
 *  also builds editors would otherwise satisfy this gate while every editor in it leaked. That is
 *  the same "a substring match passes a near-miss" defect this repo has already paid for once.
 *  Spelling-agnostic on purpose (`for…of`, `.forEach`, `.map`), since over-fitting one spelling is
 *  how a correct file starts failing. */
const ITERATES = /\bfor\s*\(|\.forEach\s*\(|\.map\s*\(/;
const DESTROYS = /\.destroy\s*\(\)/;

/** True when the file tears views down in a hook that iterates a collection. */
function teardownHook(source) {
  HOOK_START.lastIndex = 0;
  for (let match = HOOK_START.exec(source); match !== null; match = HOOK_START.exec(source)) {
    const body = source.slice(match.index, match.index + HOOK_SPAN);
    if (DESTROYS.test(body) && ITERATES.test(body)) return true;
  }
  return false;
}

function* testFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* testFiles(path);
    else if (/\.test\.tsx?$/.test(name)) yield path;
  }
}

const offenders = [];
let checked = 0;

for (const path of testFiles(SRC)) {
  const source = readFileSync(path, "utf8");
  if (!BUILDS_EDITOR.test(source)) continue;
  checked += 1;
  if (!teardownHook(source)) offenders.push(relative(ROOT, path));
}

if (offenders.length > 0) {
  console.error(`\n✖ ${offenders.length} test file(s) build a ProseMirror view with no teardown hook:\n`);
  for (const file of offenders) console.error(`  ${file}`);
  console.error(`
  An undestroyed view leaves a DOMObserver timer running. It fires after vitest tears the
  environment down and throws \`ReferenceError: document is not defined\` — an UNHANDLED error,
  blamed on whichever file was running, not on this one. An inline \`destroy()\` on a test's last
  line does NOT count: it is skipped whenever an assertion above it throws.

  Fix: the registry in src/components/rich-text-editor/image.test.ts —

    const live: Editor[] = [];
    afterEach(() => { for (const editor of live) editor.destroy(); live.length = 0; });

  The hook must ITERATE a collection, so that one `.destroy()` on something unrelated cannot
  satisfy it. If your teardown is already correct and this still fails, the likely cause is the
  ${HOOK_SPAN}-character span this scan reads past a hook's opening — move the destroy loop earlier
  in the hook, or widen HOOK_SPAN with a note. Do NOT add an allowlist: there is no shape of this
  bug that is acceptable, only spans this scan reads badly.
`);
  process.exit(1);
}

/* A floor, and the header names exactly why it is needed: `BUILDS_EDITOR` is a PER-FILE literal
 * match, so the day the fourteen local helpers collapse into one shared `makeTestEditor` the scan
 * finds zero files and prints the same tick it prints for a healthy tree. A gate whose success line
 * is derived from a counter that can legitimately be 0 is not a gate. The floor is 1, not 14 —
 * pinning the exact count would fail on every honest new editor test — and the number is in the
 * message so a sudden drop is visible in the log.
 *
 * If a shared factory IS the right refactor, teach `BUILDS_EDITOR` its name in the same commit.
 * That is the point: this fails and makes you do it, rather than going quiet. */
if (checked === 0) {
  console.error("\n✖ editor teardown scan found 0 files that build a view.");
  console.error("  Either every editor test is gone, or the view is now built somewhere BUILDS_EDITOR");
  console.error("  cannot see (a shared factory, a renamed helper). Teach it the new shape — do not");
  console.error("  leave a gate that reports a tick for an empty scan.\n");
  process.exit(1);
}

console.log(`✓ editor teardown OK — ${checked} test file(s) build a view, every one tears it down in a hook`);
