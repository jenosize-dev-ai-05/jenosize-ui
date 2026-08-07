#!/usr/bin/env node
/**
 * Build the CONSUMPTION CATALOG — the machine-readable index a human, an AI coding
 * agent, or the MCP server reads to USE jenosize-ui (not to author it).
 *
 *   pnpm catalog          # write catalog.json
 *   pnpm catalog --check   # verify catalog.json is up to date (CI)
 *
 * It derives everything from artifacts that already exist and are already gated, so
 * there is no second source to drift:
 *   - playground/components-registry.ts  → slug, title, status
 *   - package.json "exports"             → the import subpath per component
 *   - docs/components/<slug>.md          → summary, import line, props tables,
 *                                          usage code, variants/states/a11y/"fixed
 *                                          by design"/do-don't (the _TEMPLATE sections,
 *                                          which `check:component` already asserts exist)
 *
 * The catalog is the single substrate the four consumption surfaces sit on:
 *   props schema · usage examples+code · MCP server · visual gallery.
 *
 * Plain Node, no new deps. Pairs with `scripts/catalog-lib.mjs` (the pure builder the
 * MCP server imports directly, so the server never shells out).
 */
import { writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { buildCatalog } from "./catalog-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "catalog.json");
const check = process.argv.includes("--check");

const catalog = buildCatalog(ROOT);
const json = JSON.stringify(catalog, null, 2) + "\n";

if (check) {
  let current = "";
  try {
    current = readFileSync(OUT, "utf8");
  } catch {
    /* missing → will differ */
  }
  if (current !== json) {
    console.error("✗ catalog.json is out of date. Run `pnpm catalog` and commit the result.");
    process.exit(1);
  }
  console.log(`✓ catalog.json up to date — ${catalog.components.length} components.`);
} else {
  writeFileSync(OUT, json);
  const withSpec = catalog.components.filter((c) => c.spec).length;
  const props = catalog.components.reduce((n, c) => n + (c.spec?.props?.reduce((m, g) => m + g.rows.length, 0) ?? 0), 0);
  console.log(`✓ catalog.json written — ${catalog.components.length} components (${withSpec} with specs), ${props} documented props.`);
}
