/**
 * Capture OUR rendered components as LM-judge candidates.
 *
 * References are named `<state>.<theme>.png` (theme = light | dark) under
 * tests/visual/reference/<component>/. For each, this screenshots the element a playground
 * page marks with the THEME-AGNOSTIC `data-fidelity="<state>"` (e.g. "on", "disabled"),
 * with the theme pinned deterministically via the playground's `?theme=` URL override, into
 * tests/visual/candidates/<component>/<state>.<theme>.png — framed to match the reference crop.
 *
 * Theme is pinned by URL (not by the header toggle or the tab's last state), so a human
 * playing with light/dark in another browser can never corrupt a capture.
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

type Theme = "light" | "dark";
interface Shot {
  component: string;
  state: string;
  theme: Theme;
  /** Reference/candidate filename, e.g. "on.dark.png". */
  file: string;
}

/** Map a component dir to the playground slug (1:1 today; override here if they ever diverge). */
function slugForComponent(component: string): string {
  return component;
}

/** Discover the (component, state, theme) shots we have a reference for. */
async function referenceShots(): Promise<Shot[]> {
  const out: Shot[] = [];
  let components: string[] = [];
  try {
    components = (await readdir(REFERENCE_DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return out;
  }
  for (const component of components) {
    for (const file of await readdir(join(REFERENCE_DIR, component))) {
      if (!file.endsWith(".png")) continue;
      const match = file.match(/^(.+)\.(light|dark)\.png$/);
      if (!match) {
        console.warn(`[capture] skipping ${component}/${file} — name references as "<state>.<theme>.png" (theme = light|dark).`);
        continue;
      }
      out.push({ component, state: match[1]!, theme: match[2] as Theme, file });
    }
  }
  return out;
}

async function main() {
  const shots = await referenceShots();
  if (shots.length === 0) {
    console.warn(`[capture] no references under ${REFERENCE_DIR} — add Untitled UI crops first (see its README).`);
    return;
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  for (const { component, state, theme, file } of shots) {
    // Pin the theme via the URL override (the no-flash script reads ?theme and seeds jz-theme
    // before first paint), so the capture never depends on the toggle or prior tab state.
    await page.goto(`${BASE_URL}/?theme=${theme}#/components/${slugForComponent(component)}`);
    await page.waitForLoadState("networkidle");

    const target = page.locator(`[data-fidelity="${state}"]`).first();
    const out = join(CANDIDATE_DIR, component, file);
    await mkdir(dirname(out), { recursive: true });

    if ((await target.count()) > 0) {
      await target.screenshot({ path: out });
    } else {
      console.warn(`[capture] no [data-fidelity="${state}"] on /#/components/${component} — capturing full page`);
      await page.screenshot({ path: out, fullPage: true });
    }
    console.warn(`[capture] ${component}/${file} -> ${out}`);
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
