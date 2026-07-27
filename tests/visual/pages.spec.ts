import { test, expect } from "@playwright/test";

import { REGISTRY } from "../../playground/components-registry";

// Auto-grows: every registry entry flipped to `status: "ready"` is screenshotted
// in light + dark. Today that's just `avatar`; the Button/Input pilot adds more.
const ready = REGISTRY.flatMap((group) => group.items).filter((item) => item.status === "ready");

// Local placeholder for the demo avatars (pravatar) so screenshots never depend
// on a network image.
const AVATAR_STUB = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#cccccc"/></svg>';

// Same for the demo country flags (flagcdn) on the Badge page — a live bitmap would make the
// baselines depend on the network.
const FLAG_STUB = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#9e9e9e"/></svg>';

for (const item of ready) {
  for (const theme of ["light", "dark"] as const) {
    test(`${item.slug} — ${theme}`, async ({ page }) => {
      await page.addInitScript((value) => {
        try {
          localStorage.setItem("jz-theme", value);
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
