import { defineConfig, devices } from "@playwright/test";

// Deterministic visual-regression of the "ready" playground pages, against OUR own baselines.
//
// This suite is a FULL gate (`scripts/run-gates.mjs`), so it runs on every `git push` and in the
// release ritual. There is NO CI — the three GitHub Actions workflows were deleted because they
// could not fire on a GitLab remote — which is why the two `process.env.CI` switches this file used
// to carry are gone: an env var that is never set is not a configuration, it is a disabled feature.
//
// Baselines are OS/font dependent, so the snapshot path keeps its `{platform}` suffix. In practice
// only the macOS set (`*-darwin.png`) exists and is committed; there are zero `*-linux.png` and no
// container left to generate them. The suffix stays because it is correct — a Linux run would write
// its own set rather than corrupt this one — not because a second set is expected.
//
// Refresh the current platform's set with:
//   pnpm exec playwright test --update-snapshots            # ALL 90 — rarely what you want
//   pnpm exec playwright test -g "button" --update-snapshots # one slug
export default defineConfig({
  testDir: "tests/visual",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}-{platform}{ext}",
  fullyParallel: true,
  // Unconditional. This was `!!process.env.CI`, i.e. never true — so a committed `test.only` would
  // have silently reduced the gate to ONE page and reported it green.
  forbidOnly: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 900 },
  },
  // Reduce animation flake; lock the diff tolerance low.
  //
  // `timeout` is the STABILITY budget, not a delay: before comparing, Playwright screenshots twice
  // and waits for the two to match. Headroom for the biggest pages (`table` is ~50,500px / 6.4MB), and
  // it costs nothing on a healthy run because it is a ceiling, not a sleep.
  //
  // It is NOT what fixed the `table` flake, and that is worth writing down: the diagnosis here was
  // "the machine cannot finish two captures in 5s", and raising this to 15s still failed. The real
  // cause was a DEMO TIMER — a 450ms simulated round trip on the table page growing its section by
  // 120px right after `networkidle`. The fix is the layout-settle wait in `tests/visual/pages.spec.ts`,
  // which is where the reasoning lives; this value is only a wider margin around it.
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", timeout: 15_000 } },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:5173",
    // Reuse a dev server that is already up — that is what keeps a pre-push run at ~48s instead of
    // paying a cold Vite boot every time.
    //
    // The hazard that buys: a LONG-RUNNING dev server can serve a STALE module, so a pass here can
    // be a pass against pixels that are no longer what the source renders. `pnpm dev` is pinned to
    // :5173 with `strictPort`, so there is only ever one server to suspect — if a baseline diff
    // looks impossible, restart it and re-run before believing either result.
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
