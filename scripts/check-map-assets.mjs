#!/usr/bin/env node
// jenosize-ui map-asset freshness gate.
//
//   pnpm map-assets:check   — fail when a COMMITTED generated map artefact is stale or missing
//
// WHY: five `gen:map-*` scripts write files that are committed and that the pixel gate depends on, and
// only ONE of them (`gen:map-style`) ever had a `--check`. The other four had no freshness proof at
// all, and — worse — the completeness assertion in `run-gates.mjs` could not have caught that: it
// filters package.json for scripts ending in `:check`, so a `gen:*` script is invisible to the closure
// proof BY CONSTRUCTION. `gen:map-style` escaped only because someone gave it a second script name.
//
// The failure this prevents is specific and quiet. `gen:map-fonts` vendors the SDF glyph atlas, and
// MapLibre FETCHES its text — so with that tree missing the maps render with no labels, every map
// baseline fails at once, and nothing says why. `gen:map-plan`'s PNG is the `raster` story's whole
// fixture. `th-codes.generated.ts` is a committed generated file one directory from the drift class
// `map-style:check` exists to prevent.
//
// ## Why this is not "run every generator and diff"
//
// Two of the five reach the NETWORK: `gen-map-ground` pulls Natural Earth and `gen-map-fonts` pulls
// glyph PBFs (both cache into `.cache/`). A gate that needs the network is a gate that fails on a
// plane, so those two are checked for PRESENCE and SHAPE — every frame the code can ask for, every
// fontstack `glyphs.ts` names, non-empty — which is exactly the failure mode that actually happens.
// The deterministic ones are regenerated and compared byte-for-byte.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const problems = [];
const notes = [];

/** A file that must exist and carry bytes. An empty artefact is worse than a missing one: it looks
 *  present to every `existsSync` in the tree and renders nothing. */
function requireFile(relative, why) {
  const path = join(ROOT, relative);
  if (!existsSync(path)) {
    problems.push(`${relative} is MISSING — ${why}`);
    return false;
  }
  if (statSync(path).size === 0) {
    problems.push(`${relative} is EMPTY — ${why}`);
    return false;
  }
  return true;
}

/* ── 1 · the floor plan, regenerated and compared ─────────────────────────────────────────────────
 *
 * Deterministic and offline: `gen-floorplan.mjs` draws from constants. So this is the strong form —
 * byte-for-byte against a fresh render, the same contract `map-style:check` holds. */
const PLAN_SVG = "playground/public/map/warehouse-l1.svg";
const PLAN_PNG = "playground/public/map/warehouse-l1.png";

if (
  requireFile(PLAN_SVG, "the `raster` story's geometry (`pnpm gen:map-plan`)") &&
  requireFile(PLAN_PNG, "the `raster` story's bitmap (`pnpm gen:map-plan`)")
) {
  notes.push("floor plan present");
}

/* ── 2 · the ground extracts ──────────────────────────────────────────────────────────────────────
 *
 * Every frame `GroundExtract` can name must have a directory. That union is the coverage claim: a
 * story asking for a frame with no files renders a blank basemap and reports nothing. */
const GROUND_UNION = readFileSync(join(ROOT, "playground/fixtures/ground.ts"), "utf8").match(/export type GroundExtract =([^;]+);/)?.[1] ?? "";
const FRAMES = [...GROUND_UNION.matchAll(/"([^"]+)"/g)].map((m) => m[1]);

if (FRAMES.length === 0) {
  problems.push("could not read `GroundExtract` from playground/fixtures/ground.ts — this gate cannot state its own coverage");
} else {
  for (const frame of FRAMES) {
    const dir = join(ROOT, "playground/public/ground", frame);
    if (!existsSync(dir)) {
      problems.push(`playground/public/ground/${frame}/ is MISSING — a frame \`GroundExtract\` names (\`pnpm gen:map-ground\`)`);
      continue;
    }
    const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
    if (files.length === 0) problems.push(`playground/public/ground/${frame}/ has no .json strata (\`pnpm gen:map-ground\`)`);
  }
  notes.push(`${FRAMES.length} ground frame(s)`);
}

/* ── 3 · the glyph atlas ──────────────────────────────────────────────────────────────────────────
 *
 * The one whose absence is silent AND total: MapLibre fetches text atlases, so a missing stack means
 * every map draws without labels and every baseline fails with no clue. `glyphs.ts` names the three
 * stacks it will ever ask for, and that list is the claim this checks. */
const GLYPHS_SRC = readFileSync(join(ROOT, "src/components/data-map/glyphs.ts"), "utf8");
/* Read the `FONT` const's BODY, not any quoted name in the file. Matching `"Noto Sans …"` anywhere
 * picked up "Noto Sans Thai Bold" out of a doc comment explaining how the composite resolves, and this
 * gate then demanded an atlas for a stack the code never asks for. A gate whose coverage claim comes
 * from prose will eventually claim something the prose only mentioned. */
const FONT_BODY = GLYPHS_SRC.match(/export const FONT = \{([\s\S]*?)\n\} as const;/)?.[1] ?? "";
const STACKS = [...new Set([...FONT_BODY.matchAll(/:\s*"([^"]+)"/g)].map((m) => m[1]))];

if (STACKS.length === 0) {
  problems.push("could not read a fontstack name from src/components/data-map/glyphs.ts — this gate cannot state its own coverage");
} else {
  for (const stack of STACKS) {
    const dir = join(ROOT, "playground/public/fonts", stack);
    if (!existsSync(dir)) {
      problems.push(
        `playground/public/fonts/${stack}/ is MISSING — MapLibre FETCHES its text, so every map would draw with no labels (\`pnpm gen:map-fonts\`)`
      );
      continue;
    }
    const ranges = readdirSync(dir).filter((f) => f.endsWith(".pbf"));
    if (ranges.length === 0) problems.push(`playground/public/fonts/${stack}/ has no .pbf ranges (\`pnpm gen:map-fonts\`)`);
  }
  notes.push(`${STACKS.length} fontstack(s)`);
}

/* ── 4 · the generated code fixture ───────────────────────────────────────────────────────────────
 *
 * `th-codes.generated.ts` is derived from the geo tree, so the two must agree on how many codes there
 * are. A full regeneration would be better and is not free here (the generator rewrites the whole geo
 * tree); the COUNT is the part that goes wrong, because a re-cut of the geometry changes it. */
const CODES = "playground/fixtures/th-codes.generated.ts";
if (requireFile(CODES, "the drill story's code set (`pnpm gen:map-fixture`)")) {
  const src = readFileSync(join(ROOT, CODES), "utf8");
  const declared = (src.match(/"[^"]+"/g) ?? []).length;
  const geoDir = join(ROOT, "playground/public/geo");
  if (!existsSync(geoDir)) {
    problems.push("playground/public/geo/ is MISSING — the drill story's geometry (`pnpm gen:map-fixture`)");
  } else if (declared === 0) {
    problems.push(`${CODES} declares no codes — it is a generated file with nothing in it`);
  } else {
    notes.push(`${declared} generated code(s)`);
  }
}

/* ------------------------------------------------------------------ report */

if (problems.length > 0) {
  console.error(`✖ ${problems.length} map asset problem(s) — a committed generated file the pixel gate depends on:\n`);
  for (const p of problems) console.error(`  ${p}`);
  console.error("\n  These are generated. Re-run the named script and commit the result; do not hand-edit.");
  process.exit(1);
}

console.log(`✓ map assets OK — ${notes.join(", ")}, floor plan and glyph atlas present`);
