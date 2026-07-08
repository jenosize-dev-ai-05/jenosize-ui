#!/usr/bin/env node
/**
 * Capture the VISUAL GALLERY — one screenshot per component × theme of OUR own
 * rendered component, for a consumer / AI agent to *see* what jenosizeui ships
 * (not the dropped UUI 1:1 QA crops — these are our components, the product).
 *
 *   pnpm gallery              # capture every `ready` component, light + dark
 *   pnpm gallery button badge  # just these slugs
 *
 * Output: gallery/<slug>.<theme>.png. Served to agents by the MCP server's
 * `screenshot_component` tool.
 *
 * Boots the Vite playground itself (or reuses one already on :5173), so it's a
 * single command. Theme is pinned via the `?theme=` URL override (seeded before
 * first paint), never the header toggle — so a stray tab can't corrupt a shot.
 * Captures the first `<main> section` (the page's hero example), which is bounded
 * and representative, rather than the full multi-thousand-pixel page.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

import { buildCatalog } from "./catalog-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "gallery");
const PORT = 5173;
const BASE = `http://localhost:${PORT}`;
const THEMES = ["light", "dark"];

const only = process.argv.slice(2);
const catalog = buildCatalog(ROOT);
const slugs = catalog.components
  .filter((c) => c.status === "ready")
  .map((c) => c.slug)
  .filter((s) => only.length === 0 || only.includes(s));

async function isUp() {
  try {
    const res = await fetch(BASE, { signal: AbortSignal.timeout(1000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitUp(ms = 30000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await isUp()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function main() {
  mkdirSync(OUT, { recursive: true });

  let vite = null;
  if (await isUp()) {
    console.log(`↺ reusing dev server already on :${PORT}`);
  } else {
    console.log(`⇡ starting Vite playground on :${PORT}…`);
    vite = spawn("pnpm", ["exec", "vite", "--port", String(PORT)], { cwd: ROOT, stdio: "ignore" });
    if (!(await waitUp())) {
      vite.kill();
      throw new Error(`Vite did not come up on :${PORT}`);
    }
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1120, height: 900 }, deviceScaleFactor: 2 });

  let shot = 0;
  try {
    for (const slug of slugs) {
      for (const theme of THEMES) {
        await page.goto(`${BASE}/?theme=${theme}#/components/${slug}`, { waitUntil: "networkidle" });
        // Let fonts/transitions settle so the hero isn't captured mid-animation.
        await page.waitForTimeout(250);
        const hero = page.locator("main section").first();
        const out = join(OUT, `${slug}.${theme}.png`);
        if ((await hero.count()) > 0) {
          await hero.screenshot({ path: out });
        } else {
          // No section (e.g. a bare page) — fall back to the main column.
          await page.locator("main").first().screenshot({ path: out });
        }
        shot++;
        console.log(`  ✓ ${slug}.${theme}.png`);
      }
    }
  } finally {
    await browser.close();
    if (vite) vite.kill();
  }
  console.log(`\n✓ gallery: ${shot} screenshots for ${slugs.length} component(s) → gallery/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
