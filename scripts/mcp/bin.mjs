#!/usr/bin/env node
/**
 * jenosize-ui MCP server — the CONSUMPTION surface for AI coding agents.
 *
 * It lets an agent building an app that USES jenosize-ui ask the library about itself — what
 * components exist, their props and variants, and copy-paste usage — so it generates correct,
 * on-contract code instead of guessing.
 *
 * Runs in two places from ONE implementation, and the difference is resolved by probing the disk
 * rather than by a flag, so neither caller has to know which mode it is in:
 *
 *   - **a checkout** (`pnpm mcp`) — builds the catalog FRESH from
 *     `playground/components-registry.ts` + `docs/components/*.md`, and serves real screenshots
 *     from `gallery/`. Nothing to regenerate before an authoring session.
 *   - **an installed package** (`npx -p jenosize-ui jenosize-ui-mcp`) — reads the `catalog.json`
 *     snapshot shipped in `dist/`, and serves demo URLs instead of PNGs. No clone, no build step,
 *     and the data describes the version actually installed, which a snapshot fetched from `main`
 *     would not.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { serve } from "./rpc.mjs";
import { createTools } from "./tools.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

/* The deployed playground. Overridable so a fork does not have to patch source, but the default is
 * the real site — a wrong default here is a tool that hands an agent a dead link. */
const DEMO_BASE = process.env.JENOSIZE_UI_DEMO_BASE ?? "https://jenosize-dev-ai-05.github.io/jenosize-ui";

/** First existing ancestor (self included) that satisfies `test`, within `depth` levels. */
const findUp = (from, test, depth = 4) => {
  let dir = from;
  for (let i = 0; i <= depth; i++) {
    if (test(dir)) return dir;
    const up = dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return null;
};

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

/* A checkout is identified by the two inputs the live build actually needs — not by "is there a
 * .git", which is true of a consumer's own repo and would send it down a path with no data. */
const repoRoot = findUp(HERE, (d) => existsSync(join(d, "playground/components-registry.ts")) && existsSync(join(d, "scripts/catalog-lib.mjs")));

/** @returns {Promise<{ catalog: object, source: string }>} */
async function loadCatalog() {
  if (repoRoot) {
    // Computed specifier on purpose: a bundler cannot follow it, so the dev-only catalog builder is
    // never pulled into `dist/mcp.js`. It is only ever resolved when the files above exist.
    const { buildCatalog } = await import(pathToFileURL(join(repoRoot, "scripts/catalog-lib.mjs")).href);
    return { catalog: buildCatalog(repoRoot), source: "live (registry + docs)" };
  }
  // Shipped snapshot: beside the bundle in `dist/`, or one level up when running from source.
  const snapshot = [join(HERE, "catalog.json"), join(HERE, "..", "catalog.json"), join(HERE, "..", "..", "catalog.json")].find((f) => existsSync(f));
  if (!snapshot) {
    console.error(
      "[jenosize-ui-mcp] no catalog found. Expected dist/catalog.json beside this bundle (installed), " +
        "or a checkout with playground/components-registry.ts (source). Reinstall jenosize-ui, or run `pnpm catalog` in a checkout."
    );
    process.exit(1);
  }
  return { catalog: readJson(snapshot), source: `snapshot (${snapshot.replace(`${HERE}/`, "")})` };
}

const pkgFile = findUp(HERE, (d) => existsSync(join(d, "package.json")) && readJson(join(d, "package.json")).name === "jenosize-ui");
const version = pkgFile ? readJson(join(pkgFile, "package.json")).version : "0.0.0";

const { catalog, source } = await loadCatalog();

/* Gallery COVERAGE, reported at startup.
 *
 * `gallery/` is caught by .gitignore's blanket `*.png`, so no gate can assert its freshness — which
 * made it the one surface able to rot in total silence (27 of 55 slugs once had no shot at all, and
 * the only way to find out was to ask for one and be told "not yet"). A per-call error is too late;
 * this line is the standing signal. Installed from npm there is no gallery at all and the tool
 * serves demo URLs, so the line says that instead of reporting nothing missing. */
const galleryDir = repoRoot && existsSync(join(repoRoot, "gallery")) ? join(repoRoot, "gallery") : null;
const shot = galleryDir
  ? catalog.components.filter((c) => existsSync(join(galleryDir, `${c.slug}.light.png`)) && existsSync(join(galleryDir, `${c.slug}.dark.png`)))
  : [];
const gallery = !galleryDir
  ? `screenshots → ${DEMO_BASE}`
  : shot.length === catalog.components.length
    ? `gallery complete (${shot.length}×2)`
    : `gallery ${shot.length}/${catalog.components.length} — run \`pnpm gallery\` (missing: ${catalog.components
        .filter((c) => !shot.includes(c))
        .map((c) => c.slug)
        .join(", ")})`;

const tools = createTools({ catalog, galleryDir, demoBase: DEMO_BASE });

// stderr, always: stdout carries only JSON-RPC frames.
console.error(`[jenosize-ui-mcp] v${version} — ${catalog.components.length} components from ${source}, ${Object.keys(tools).length} tools, ${gallery}.`);

await serve({ serverInfo: { name: "jenosize-ui", version }, tools });
