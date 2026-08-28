import { test, expect } from "@playwright/test";

/**
 * The table page's pixel gate — **element-clipped, because its `fullPage` shot could not be rastered.**
 *
 * `pages.spec.ts` shoots every ready page `fullPage`, and Chromium's `fullPage` uses
 * `captureBeyondViewport`: it does **not scroll**, so the whole document must composite as ONE
 * surface at one instant. The table page is **1280 × 51,870px — 66.4 million pixels, ~265 MB of
 * raster, 57 viewports tall and 13× the median baseline** — and a renderer's raster budget is shared
 * across every page open in the process. Over budget Chromium does not throw: it leaves tiles
 * unrastered and the readback returns flat background. Measured: both PNGs 1280 × 51,870 (so LAYOUT
 * ran), **zero ink from y≈4,000 down**, and a diff ratio of 0.02 against a 1% budget — because the
 * page is mostly background, losing 47,000px of it reads as a 2% change. Both of Playwright's safety
 * nets pass it: it screenshots twice and waits for the two to MATCH, and two equally blank captures
 * match.
 *
 * `--workers=1` was tried and is NOT the fix. It passed once and failed the very next run, in the
 * release gates. Serialising removes contention between two captures; it does nothing about a single
 * 265 MB allocation that is already at the ceiling.
 *
 * **This file is the fix: the same coverage, never in one allocation.** One ordinary
 * element-clipped shot per top-level section — the biggest, `toolbar`, is 952 × 9,876 = **9.4 MP,
 * seven times under what broke** — plus one viewport shot of the page head, which is where the shell
 * chrome (sidebar, topbar, page header, section nav) is still gated now that the fullPage sweep skips
 * this slug. A failure here is a real visual diff in a named section instead of an unpainted region
 * somewhere in 51,870px.
 *
 * It is exactly what `map-stories.spec.ts` does, and for exactly the same reason: a capture the
 * renderer cannot afford is not a smaller picture, it is a blank one.
 *
 * Three rules every test here keeps:
 *
 * 1. **Scroll by hand to 140px, then let the locator capture.** The shell's `Topbar` is
 *    `sticky top-0 h-14` and `SectionNav` is `sticky top-14`, ~140px of chrome together, and a sticky
 *    bar paints at the SCROLLPORT's top — so an element whose box starts at viewport y=0 gets its
 *    first 140px covered, inside the clip. Putting the section's top at y=140 leaves the bars above
 *    the clip, and `scrollIntoViewIfNeeded` (which Playwright runs before capturing) then does
 *    nothing, because the element is already in view. The section's own `scroll-mt-28` is 112px,
 *    which is 28px SHORT of the chrome — so relying on the browser's scroll would put the nav over
 *    every heading.
 * 2. **Wait for the LAYOUT to hold still, not for the network.** `table-scenes.tsx`'s "Server-side"
 *    story simulates a round trip with `setTimeout(…, 450)` and grows its section by 120px after
 *    `networkidle`. That is a TIMING race, never a pixel difference — it is what killed the old
 *    fullPage test under load and always passed when run alone. The height must be unchanged for a
 *    CONTINUOUS window longer than the longest mount-time timer; 700ms clears 450ms with room.
 * 3. **Assert the clip ceiling.** An unenforced budget is a comment. A section that grows past
 *    `CLIP_CEILING` fails HERE, naming itself, rather than silently spending the raster this file
 *    exists to reclaim — and the fix when it does is to split that section, not to raise the number.
 */

/**
 * The tallest a single clip may be, in CSS px. **15,000px × 952 = 14.3 MP**, still 4.6× under the
 * 66 MP that returned blank tiles, and ~50% of headroom above today's tallest section (`toolbar`,
 * 9,876px).
 *
 * Deliberately not tight. The point is to catch a section that has grown into a SECOND table page,
 * not to police ordinary drift — a ceiling that fails on every added story would just be raised
 * without thought, which is how the fullPage shot got to 51,870px in the first place.
 */
const CLIP_CEILING = 15_000;

/** The chrome a sticky bar occupies at the scrollport's top: `Topbar` (56) ＋ `SectionNav` (~84). */
const STICKY_CHROME = 140;

/**
 * The page's top-level `<section id>` blocks, in document order — the whole page between the head
 * and the end.
 *
 * Authored rather than derived, on purpose: a spec that enumerates whatever ids it finds cannot fail
 * when a section DISAPPEARS, which is the one regression a coverage list is for. The ids are the
 * page's own `SECTIONS` nav targets plus the labels block, so a new section shows up as a missing
 * baseline the first time it runs.
 */
const SECTIONS: readonly (readonly [string, string])[] = [
  ["playground", "the kitchen sink"],
  ["columns", "the column set — cell, sort, align, width, pin, overflow, bands"],
  ["toolbar", "the band above the rows — search, filters, actions, visibility"],
  ["rows", "selection, bulk actions, row actions, row click, expansion"],
  ["layout", "sticky head, responsive cards, pagination, states"],
  ["why", "paginate vs pagination, no compound parts, the five invariants"],
  ["scenes", "the real screens — team, approvals, server-side, editable, lazy tree"],
  ["reference", "the variant and state matrix"],
  ["translating-this-components-copy", "the labels block"],
];

const THEMES = ["light", "dark"] as const;

// Same stubs as `pages.spec.ts`: a live bitmap would make these baselines depend on the network.
const AVATAR_STUB = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#cccccc"/></svg>';
const FLAG_STUB = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#9e9e9e"/></svg>';

async function openTablePage(page: import("@playwright/test").Page, theme: "light" | "dark") {
  /* `?theme=` and `?changed=off` are the HARNESS's overrides — the app reads both before first
   * paint. `jz-changed` kills the dev-only sidebar change tags, which track `git status`; without it
   * a dirty working tree (i.e. every working tree) would move the head shot. They belong in a
   * driver's URL and never in a link handed to a reader. */
  await page.route("**/i.pravatar.cc/**", (route) => route.fulfill({ status: 200, contentType: "image/svg+xml", body: AVATAR_STUB }));
  await page.route("**/flagcdn.com/**", (route) => route.fulfill({ status: 200, contentType: "image/svg+xml", body: FLAG_STUB }));

  await page.goto(`/components/table?theme=${theme}&changed=off`);
  await page.waitForLoadState("networkidle");

  // Rule 2 — see this file's header. The 700ms floor clears the 450ms server-side demo timer.
  await page.waitForFunction(
    () => {
      const w = window as unknown as { __h?: number; __since?: number };
      const h = document.documentElement.scrollHeight;
      const now = performance.now();
      if (w.__h !== h) {
        w.__h = h;
        w.__since = now;
        return false;
      }
      return now - (w.__since ?? now) >= 700;
    },
    undefined,
    { polling: 100, timeout: 20_000 }
  );
}

for (const theme of THEMES) {
  test(`table head — ${theme}`, async ({ page }) => {
    await openTablePage(page, theme);
    /* A plain VIEWPORT shot at scroll 0, and the only one here that includes the shell. The clipped
     * section shots below are 952px wide — the content column — so the sidebar, the topbar and the
     * page header would otherwise have no baseline on this page at all once the fullPage sweep skips
     * it. 1280 × 900 is 1.2 MP. */
    await expect(page).toHaveScreenshot(`table-head-${theme}.png`);
  });

  for (const [id, what] of SECTIONS) {
    test(`table ${id} — ${theme} (${what})`, async ({ page }) => {
      await openTablePage(page, theme);

      const section = page.locator(`section#${id}`);
      await expect(section).toBeAttached();

      // Rule 1 — put the section's top under the sticky chrome, so no bar lands inside the clip.
      await page.evaluate(
        ([selector, offset]) => {
          const node = document.querySelector(selector as string);
          if (!node) return;
          window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY - (offset as number));
        },
        [`section#${id}`, STICKY_CHROME] as const
      );

      // Rule 3 — a section that has grown into a second table page fails here, by name.
      const height = await section.evaluate((node) => Math.round(node.getBoundingClientRect().height));
      expect(height, `section#${id} is ${height}px — split it rather than raising CLIP_CEILING`).toBeLessThanOrEqual(CLIP_CEILING);

      await expect(section).toHaveScreenshot(`table-${id}-${theme}.png`);
    });
  }
}
