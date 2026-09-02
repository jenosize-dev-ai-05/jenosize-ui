import { test, expect } from "@playwright/test";

/**
 * The map's own pixel gate — **and the only place a real canvas is compared.**
 *
 * `pages.spec.ts` shoots `fullPage`, and Chromium's `fullPage` uses `captureBeyondViewport`: it does
 * **not scroll**. So an `IntersectionObserver` rooted at the viewport never fires for a below-the-fold
 * stage during that capture, and the fullPage baseline contains **posters** everywhere except the two
 * eager maps above the fold.
 *
 * That reads like a problem and is the right outcome. A poster is deterministic SVG projected from a
 * committed fixture; a WebGL canvas is GPU-, driver- and ANGLE-backend-dependent, which is a large
 * part of why these baselines are `*-darwin.png`-only with no Linux set and no container to make one.
 * The fullPage shot's job is LAYOUT — page height, block order, legend placement, the sidebar — and a
 * poster in the same box preserves all of it.
 *
 * This file is the other half: ordinary **viewport** screenshots, which scroll normally, so the
 * observer fires and the engine mounts. Each is **element-clipped** to the story's stage, so a
 * baseline is ~60 kB rather than a slice of a 13,000 px page.
 *
 * Three rules every test here keeps:
 *
 * 1. **A fixed camera, never a fit.** A generated fixture with a fitted camera is a FLOAT — the
 *    framing depends on the container's measured size, which depends on the scrollbar, which depends
 *    on the page height. The stories pinned below either pin `camera` themselves or are compared with
 *    the tolerance the config already allows.
 * 2. **Wait for `data-map-idle`, not for a timeout.** The whole reason that attribute exists is that a
 *    height window says nothing about whether a canvas has painted, and the table flake already proved
 *    a bigger timeout does not fix a race.
 * 3. **Assert the context budget.** A browser holds ~16 WebGL contexts and silently discards the
 *    oldest past the cap — no throw, no console error, a canvas that stops painting. An unenforced
 *    budget is a comment, and this is the only place it can be enforced.
 */

/** The hard cap from decision 8. `<MapStage>` mounts on visibility and unmounts past two viewports;
 *  this is what proves it rather than hoping. */
const CONTEXT_BUDGET = 4;

/**
 * A per-story pixel budget, for the ONE story that needs more than the global 1%.
 *
 * A heatmap's paint is **GPU-interpolated into a framebuffer** — `heatmap-color` is sampled per
 * fragment from a density texture — so its output is not bit-identical across runs the way a fill or a
 * line is. It passes alone and drifts under full-suite load, which is the signature of a pass that has
 * not fully settled rather than of a changed picture.
 *
 * **Scoped here rather than raised globally**, because a tolerance is a BUDGET, not a queue: widening
 * the global 1% to cover one heatmap would spend it on all 136 baselines, and the next real 1.5% drift
 * anywhere would go unreported. 2% is what `40-demo-and-fixtures.md` budgeted for this story before it
 * existed.
 */
const TOLERANCE: Readonly<Record<string, number>> = { "where-the-orders-are": 0.02 };

/** The stories whose PAINT is the claim. Each is `[anchor, label]`, where the anchor is
 *  `slugify(title)` from `playground/ui/anchor.tsx` — the same id the page's own deep links use. */
/* The two stories that used to be absent are IN, and the fifth cause is fixed.
 *
 * `not-a-map-a-warehouse-floor-plan` and `per-100-000-not-per-province` rendered correctly and never
 * reported idle. `pendingSources()` — the diagnostic added for exactly this question — named the
 * cause: **`sourcesDirty`**, oscillating. Not a source failing to load (the first guess, and wrong);
 * something kept calling MapLibre's `_update()`, so `map.loaded()` never returned true even though
 * everything had painted. Four causes had already been found and fixed while chasing it — a
 * marker-layer loop, an unguarded paint re-apply, an unguarded `setLayoutProperty`, and a style swap
 * racing its own re-add.
 *
 * The fifth: every layer kind except the choropleth **ASSEMBLES** its FeatureCollection inside the
 * paint builder — points stamp `jz:tone` into properties, heat maps rows to weighted points — so the
 * builder returned a NEW object on every render. `use-map-paint.ts` compares a source's `data` by
 * reference (serialising it would be O(rows) per render), so the plan signature differed every
 * render, `setSourceData` fired every render, and the engine was never allowed to finish. These two
 * stories hit it hardest because both mount data-heavy layers that nothing else re-renders. The fix
 * is a `WeakMap` on the projection in `paint.ts` — projections are already cached against the
 * caller's own `rows`/`features` identities, so a stable projection IS the definition of "the data
 * has not changed". */
const STORIES: readonly (readonly [string, string])[] = [
  ["four-levels-deep-and-back", "the hierarchy at its root level"],
  ["twelve-thousand-stores", "the WebGL path ＋ the cluster ladder"],
  ["where-the-orders-are", "the heatmap member"],
  ["the-route-it-took-and-the-fleet-still-driving-it", "lines with a casing ＋ arrows"],
  ["not-a-map-a-warehouse-floor-plan", "raster over a non-geographic canvas"],
  // TWO `<DataMap>`s in one block — which is also the tightest live test of the context budget.
  ["per-100-000-not-per-province", "a rate beside its raw count"],
  /* CONTROLLED selection with `emphasis: "isolate"`, which nothing else on this page paints: every
   * other story leaves the choropleth at full opacity, so the dimming pass had no baseline at all. */
  ["click-the-map-or-sweep-the-table", "controlled selection ＋ isolate"],
];

const THEMES = ["light", "dark"] as const;

for (const theme of THEMES) {
  for (const [anchor, what] of STORIES) {
    test(`${anchor} — ${theme} (${what})`, async ({ page }) => {
      /* `?theme=` and `?changed=off` are the HARNESS's overrides — the app reads both before first
       * paint. They belong in a driver's URL and never in a link handed to a reader.
       *
       * **No fragment**, deliberately. We scroll by locator two lines down, so the fragment adds
       * nothing — and one of these anchors (`per-100-000-not-per-province`) did not resolve when it was
       * in the URL while every other one did, which is a router question rather than a map one. Not
       * carrying it removes the variable. */
      /* THE BASELINE IS OFFLINE, and now that is enforced rather than assumed.
       *
       * It was not true before. MapLibre renders text from SDF atlases it FETCHES, so the cluster
       * story's `cluster-count` layer was pulling glyphs from `tiles.openfreemap.org` on every run —
       * a third-party request inside a suite whose whole premise is determinism, and one nobody had
       * noticed because it succeeded. `pnpm gen:map-fonts` vendors those ranges under
       * `playground/public/fonts/` and every story points `glyphs` at them, so the request is gone;
       * this route makes its RETURN a failure instead of a silent dependency. The stories' own
       * "Live tiles" switch is opt-in and the harness never clicks it. */
      await page.route("https://tiles.openfreemap.org/**", (route) => route.abort());

      await page.goto(`/components/data-map?theme=${theme}&changed=off`);
      await page.waitForLoadState("networkidle");

      /* Take the shell's sticky bar OUT of the stacking order for the duration of the capture.
       *
       * An element screenshot captures whatever is painted over that box, and `Topbar` is
       * `sticky top-0 h-14`. Most stages happen to land clear of it; the selection story puts its map
       * in a flex ROW beside a table, so the stage sits at its section's top and Playwright's own
       * pre-capture `scrollIntoViewIfNeeded` parks it at y=0 — under 56px of topbar, which then sat in
       * the baseline. Scrolling by hand does not hold: Playwright re-scrolls before it shoots, and a
       * stage mounting its canvas moves the layout under any earlier scroll (both were measured).
       *
       * Un-sticking it is the fix that cannot be undone by a later scroll, and it changes nothing
       * about the map — the bar is chrome this spec never means to photograph. `pages.spec.ts` still
       * captures it, in the `fullPage` shots, which is where it belongs. */
      await page.addStyleTag({ content: ".sticky { position: static !important; }" });

      const block = page.locator(`[id="${anchor}"]`);
      await expect(block).toBeVisible();
      // Scrolling is what makes the observer fire — see this file's header.
      await block.scrollIntoViewIfNeeded();

      const stage = block.locator("[data-map-stage]").first();
      await expect(stage).toHaveAttribute("data-map-stage", "live", { timeout: 20_000 });

      await page.waitForFunction(
        (id) => {
          const root = document.querySelector(`[id="${id}"]`);
          const nodes = [...(root?.querySelectorAll("[data-map-idle]") ?? [])];
          return nodes.length > 0 && nodes.every((n) => n.getAttribute("data-map-idle") === "true");
        },
        anchor,
        { polling: 100, timeout: 25_000 }
      );

      /* The budget, asserted at rest. `<MapStage>`'s hysteresis means a stage two viewports away has
       * already unmounted, so this number is a property of the mechanism rather than of this scroll
       * position. */
      expect(await page.locator("canvas").count()).toBeLessThanOrEqual(CONTEXT_BUDGET);

      await expect(stage).toHaveScreenshot(
        `map-story-${anchor}-${theme}.png`,
        TOLERANCE[anchor] === undefined ? undefined : { maxDiffPixelRatio: TOLERANCE[anchor] }
      );
    });
  }
}
