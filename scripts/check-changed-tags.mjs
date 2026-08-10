#!/usr/bin/env node
// The CHANGE-TAG gate — the dev-only "new"/"updated" chips in the playground sidebar.
//
//   pnpm changed:audit   — report
//   pnpm changed:check   — same, non-zero exit on any finding (FAST gate; reads source only)
//
// The tags exist so a manual test pass knows which pages to open. The requirement that makes them
// safe is "they must never survive a commit", and the way that is met is STRUCTURAL rather than
// procedural: nothing is written anywhere. The map is derived from `git status` on every request by
// a dev-only Vite plugin, so committing is what erases it — there is no flag to remember to delete.
//
// This gate pins the four properties that keep it that way. Each one, if it rots, fails somewhere
// expensive and confusing: a hardcoded flag ships a stale "new" chip to a tagged release; an
// unguarded hook fetches a 404 in a build; a plugin without `apply: "serve"` follows the library
// into `dist`; and a visual spec that forgets the opt-out fails all 80 pixel baselines at once, on
// every dirty tree, for a reason the diff will not name.
//
//   1. `playground/components-registry.ts` declares NO change-flag field  (nowhere to write one);
//   2. the client hook is guarded by `import.meta.env.DEV` + the `jz-changed` opt-out;
//   3. the Vite plugin is `apply: "serve"`;
//   4. `tests/visual/pages.spec.ts` sets `jz-changed` to `off` before first paint.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");

const REGISTRY = "playground/components-registry.ts";
const HOOK = "playground/dev/useChangedComponents.ts";
const PLUGIN = "playground/dev/changed-components.ts";
const VISUAL_SPEC = "tests/visual/pages.spec.ts";

/**
 * Field names that would mean "a change tag was written down".
 *
 * The registry is the ONE file a tag could plausibly be parked in — it is the sidebar's data source
 * and it is committed. `status` is the legitimate neighbour (`"ready" | "todo"`), which is why this
 * list is spelled out rather than being a `/(flag|new|changed)/` sweep.
 */
const FORBIDDEN_FIELDS = ["flag", "isNew", "changed", "changeFlag", "updated"];

const findings = [];
const fail = (msg) => findings.push(msg);

/**
 * Strip comments, so every assertion below is about CODE.
 *
 * Not optional politeness — the first cut of this gate matched raw source, and each of these files
 * explains its own guard in a comment (``apply: "serve"` is load-bearing`, `` `import.meta.env.DEV`
 * — the endpoint only exists under dev``). Deleting the actual guard therefore left the gate green,
 * because the prose ABOUT the guard still matched. Two of six negative tests passed when they had to
 * fail, which is the exact shape of a gate that proves nothing.
 */
function codeOnly(src) {
  let out = "";
  let quote = null;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    const next = src[i + 1];
    if (quote) {
      if (c === "\\") {
        out += c + (next ?? "");
        i += 1;
        continue;
      }
      if (c === quote) quote = null;
      out += c;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      quote = c;
      out += c;
      continue;
    }
    if (c === "/" && next === "/") {
      while (i < src.length && src[i] !== "\n") i += 1;
      out += "\n";
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i += 1;
      i += 1;
      continue;
    }
    out += c;
  }
  return out;
}

/** Read a required file as CODE; a missing one is itself a finding (the feature was deleted half-way). */
function read(rel) {
  const abs = join(ROOT, rel);
  if (!existsSync(abs)) {
    fail(`${rel} is missing — the change-tag feature is half-removed. Delete it whole (plugin + hook + sidebar prop + this gate) or restore it.`);
    return null;
  }
  return codeOnly(readFileSync(abs, "utf8"));
}

// ── 1. the registry carries no change flag ───────────────────────────────────
// Matched as a real object/interface KEY (`^\s*flag?:`), not a bare substring: "updated" appears in
// prose in half these files, and a gate that trips on a comment is a gate people delete.
const registry = read(REGISTRY);
if (registry !== null) {
  for (const field of FORBIDDEN_FIELDS) {
    const key = new RegExp(String.raw`^\s*${field}\??\s*:`, "m");
    if (key.test(registry)) {
      fail(
        `${REGISTRY} declares a \`${field}:\` field — a change tag must never be written down. ` +
          `The tags come from \`git status\` via ${PLUGIN}, which is what makes them vanish on commit.`
      );
    }
  }
}

// ── 2. the client hook is dev-guarded ────────────────────────────────────────
const hook = read(HOOK);
if (hook !== null) {
  if (!hook.includes("import.meta.env.DEV")) {
    fail(`${HOOK} does not check \`import.meta.env.DEV\` — the /__changed-components endpoint only exists under \`pnpm dev\`.`);
  }
  if (!hook.includes('"jz-changed"')) {
    fail(`${HOOK} does not read the \`"jz-changed"\` opt-out key — \`?changed=off\` and the visual spec both depend on it.`);
  }
}

// ── 3. the plugin is serve-only ──────────────────────────────────────────────
const plugin = read(PLUGIN);
if (plugin !== null && !/apply:\s*"serve"/.test(plugin)) {
  fail(`${PLUGIN} does not set \`apply: "serve"\` — that is what keeps the git probe out of every non-dev build by construction.`);
}

// ── 4. the pixel gate opts out before first paint ────────────────────────────
// The sidebar is inside all 80 `fullPage: true` baselines, so this line is the only thing standing
// between a dirty working tree and 80 red tests.
const spec = read(VISUAL_SPEC);
if (spec !== null && !/setItem\(\s*"jz-changed"\s*,\s*"off"\s*\)/.test(spec)) {
  fail(`${VISUAL_SPEC} does not \`localStorage.setItem("jz-changed", "off")\` — without it a dirty tree moves every one of the 80 baselines.`);
}

if (findings.length === 0) {
  console.log("✓ change tags OK — derived from git, dev-only, and invisible to the pixel gate (4/4 assertions)");
  process.exit(0);
}

console.error(`✖ change tags: ${findings.length} finding(s)\n`);
for (const f of findings) console.error(`  • ${f}`);
console.error(`\n  The change tags are a DERIVED, dev-only affordance — see AGENTS.md §9 and playground/dev/.`);
process.exit(check ? 1 : 0);
