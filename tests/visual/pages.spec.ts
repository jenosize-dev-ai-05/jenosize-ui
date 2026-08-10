import { test, expect } from "@playwright/test";

import { REGISTRY } from "../../playground/components-registry";

// Auto-grows: every registry entry flipped to `status: "ready"` is screenshotted in light + dark.
// All 40 entries are ready today, so this is 80 baselines and it needs no maintenance to stay
// exhaustive — flipping a new page to `ready` enrolls it. A page whose baseline does not exist yet
// FAILS rather than being quietly created; generate it with
// `pnpm exec playwright test -g "<slug>" --update-snapshots`.
const ready = REGISTRY.flatMap((group) => group.items).filter((item) => item.status === "ready");

// Local placeholder for the demo avatars (pravatar) so screenshots never depend
// on a network image.
const AVATAR_STUB = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#cccccc"/></svg>';

// Same for the demo country flags (flagcdn) on the Badge page — a live bitmap would make the
// baselines depend on the network.
const FLAG_STUB = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#9e9e9e"/></svg>';

/**
 * Slugs whose page renders TODAY, so their baseline would drift with the wall clock.
 *
 * **Freezing belongs here, not in the demo data.** These pages deliberately read the real clock — a
 * calendar or a date picker whose "today" is a constant written months ago demos a lie, and looks
 * broken to anyone who opens it. So the page stays honest and the TEST supplies the determinism:
 * `page.clock.setFixedTime` before `goto`, which every module-scope `new Date()` on the page then
 * reads.
 *
 * Scoped per-slug on purpose. Installing the clock for every page would move every baseline at once,
 * and a 26-baseline rewrite is exactly the accident `test:visual:update` has caused before.
 */
const PIN_CLOCK = new Set(["date-picker", "calendar", "date-input"]);

/**
 * The instant every pinned page renders at: **Wed 5 Aug 2026, 12:00 local.**
 *
 * A Wednesday midday on purpose. The relative demo data on those pages spreads events one day back
 * and one day forward from today and flips that at the week's edges, so a mid-week anchor is the case
 * with no flip in it; midday keeps the now-line inside a `[8, 18]` business-hours window.
 */
const PINNED_NOW = new Date(2026, 7, 5, 12, 0, 0);

for (const item of ready) {
  for (const theme of ["light", "dark"] as const) {
    test(`${item.slug} — ${theme}`, async ({ page }) => {
      if (PIN_CLOCK.has(item.slug)) await page.clock.setFixedTime(PINNED_NOW);

      await page.addInitScript((value) => {
        try {
          localStorage.setItem("jz-theme", value);
          // Kill the dev-only sidebar change tags. The sidebar is in every one of these fullPage
          // baselines, and the tags track `git status` — so without this, a dirty working tree
          // (i.e. every working tree) would fail all 80. Set before first paint: the hook reads
          // this key at module scope and then never fetches.
          localStorage.setItem("jz-changed", "off");
        } catch {
          /* ignore */
        }
      }, theme);

      await page.route("**/i.pravatar.cc/**", (route) => route.fulfill({ status: 200, contentType: "image/svg+xml", body: AVATAR_STUB }));
      await page.route("**/flagcdn.com/**", (route) => route.fulfill({ status: 200, contentType: "image/svg+xml", body: FLAG_STUB }));

      await page.goto(`/#/components/${item.slug}`);
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot(`${item.slug}-${theme}.png`, { fullPage: true });
    });
  }
}
