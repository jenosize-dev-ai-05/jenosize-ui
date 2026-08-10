#!/usr/bin/env node
/**
 * Capture the VISUAL GALLERY — one screenshot per component × theme of OUR own
 * rendered component, for a consumer / AI agent to *see* what jenosize-ui ships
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
 *
 * The hero is CURATED per page (see captureHero): a `[data-hero]` ExampleBlock
 * preview showing the visually-distinct variants, or a `[data-hero-open]` trigger
 * whose overlay we open before shooting. NOT the interactive Playground (control
 * panel + one default instance), which is a poor gallery image.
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

/**
 * Screenshot a page's HERO, in priority order:
 *   1. `[data-hero-open]` — an overlay trigger. Click it, wait for the portal, then shoot
 *      the surface named by the attribute value (a CSS selector, e.g. `[role="dialog"]`);
 *      empty value → clip the viewport. This is how Dialog/DropdownMenu/Toast show their
 *      OPEN state, which is their only meaningful visual.
 *   2. `[data-hero]` — a curated ExampleBlock preview showing the distinct variants.
 *   3. fallback — the first ExampleBlock preview, else `<main>` — with a warning, so an
 *      unmarked page is loud instead of silently capturing the playground.
 */
async function captureHero(page, slug, out) {
  const openTrigger = page.locator("[data-hero-open]").first();
  if ((await openTrigger.count()) > 0) {
    const selector = (await openTrigger.getAttribute("data-hero-open")) || "";
    await openTrigger.scrollIntoViewIfNeeded();
    await openTrigger.click();
    await page.waitForTimeout(350); // let the portal mount + settle
    if (selector) {
      const surface = page.locator(selector).last();
      const visible = await surface
        .waitFor({ state: "visible", timeout: 4000 })
        .then(() => true)
        .catch(() => false);
      if (visible) {
        await surface.screenshot({ path: out });
        return;
      }
      console.warn(`[gallery] ${slug}: data-hero-open surface "${selector}" never became visible — clipping viewport`);
    }
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1120, height: 900 } });
    return;
  }

  const hero = page.locator("[data-hero]").first();
  if ((await hero.count()) > 0) {
    await hero.scrollIntoViewIfNeeded();
    await hero.screenshot({ path: out });
    return;
  }

  console.warn(`[gallery] ${slug}: no [data-hero] marker — falling back (mark a block \`hero\`).`);
  const firstExample = page.locator("main section").nth(1).locator("div").first();
  const target = (await firstExample.count()) > 0 ? firstExample : page.locator("main").first();
  await target.screenshot({ path: out });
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
  const failed = [];
  try {
    for (const slug of slugs) {
      for (const theme of THEMES) {
        // `changed=off` pins the dev-only sidebar change tags away, same way `theme` pins the theme —
        // a gallery shot must not depend on how dirty the working tree happens to be.
        await page.goto(`${BASE}/?theme=${theme}&changed=off#/components/${slug}`, { waitUntil: "networkidle" });
        // Let fonts/transitions settle so the hero isn't captured mid-animation.
        await page.waitForTimeout(250);
        const out = join(OUT, `${slug}.${theme}.png`);
        try {
          await captureHero(page, slug, out);
          shot++;
          console.log(`  ✓ ${slug}.${theme}.png`);
        } catch (error) {
          failed.push(`${slug}.${theme}`);
          console.warn(`  ✗ ${slug}.${theme} — ${error?.message?.split("\n")[0] ?? error}`);
        }
      }
    }
  } finally {
    await browser.close();
    if (vite) vite.kill();
  }
  console.log(`\n✓ gallery: ${shot} screenshots for ${slugs.length} component(s) → gallery/`);
  if (failed.length) console.warn(`✗ ${failed.length} failed: ${failed.join(", ")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
