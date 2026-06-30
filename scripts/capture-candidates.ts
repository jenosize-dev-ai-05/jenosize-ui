/**
 * Capture OUR rendered components as LM-judge candidates.
 *
 * For each (component, state) it screenshots the element a playground page marks
 * with `data-fidelity="<state>"` into tests/visual/candidates/<component>/<state>.png,
 * framed to match the Untitled UI reference crop in tests/visual/reference/.
 *
 * Requires the dev server (defaults to http://localhost:5173 — start `pnpm dev`,
 * or the visual-eval workflow boots it). Run:  pnpm tsx scripts/capture-candidates.ts
 */
import { mkdir, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import process from "node:process";

import { chromium } from "@playwright/test";

const BASE_URL = process.env.JZ_BASE_URL ?? "http://localhost:5173";
const REFERENCE_DIR = join(process.cwd(), "tests/visual/reference");
const CANDIDATE_DIR = join(process.cwd(), "tests/visual/candidates");

/** Map a component dir to the playground slug (1:1 today; override here if they ever diverge). */
function slugForComponent(component: string): string {
  return component;
}

/** Discover the (component, state) pairs we have a reference for. */
async function referencePairs(): Promise<Array<{ component: string; state: string }>> {
  const out: Array<{ component: string; state: string }> = [];
  let components: string[] = [];
  try {
    components = (await readdir(REFERENCE_DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return out;
  }
  for (const component of components) {
    const files = await readdir(join(REFERENCE_DIR, component));
    for (const file of files) {
      if (file.endsWith(".png")) out.push({ component, state: file.replace(/\.png$/, "") });
    }
  }
  return out;
}

async function main() {
  const pairs = await referencePairs();
  if (pairs.length === 0) {
    console.warn(`[capture] no references under ${REFERENCE_DIR} — add Untitled UI crops first (see its README).`);
    return;
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  for (const { component, state } of pairs) {
    const dark = state.endsWith("-dark");
    await page.addInitScript(
      (value) => {
        try {
          localStorage.setItem("jz-theme", value);
        } catch {
          /* ignore */
        }
      },
      dark ? "dark" : "light"
    );

    await page.goto(`${BASE_URL}/#/components/${slugForComponent(component)}`);
    await page.waitForLoadState("networkidle");

    const target = page.locator(`[data-fidelity="${state}"]`).first();
    const out = join(CANDIDATE_DIR, component, `${state}.png`);
    await mkdir(dirname(out), { recursive: true });

    if ((await target.count()) > 0) {
      await target.screenshot({ path: out });
    } else {
      console.warn(`[capture] no [data-fidelity="${state}"] on /#/components/${component} — capturing full page`);
      await page.screenshot({ path: out, fullPage: true });
    }
    console.warn(`[capture] ${component}/${state} -> ${out}`);
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
