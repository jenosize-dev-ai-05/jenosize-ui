import { defineConfig, devices } from "@playwright/test";

// Deterministic visual-regression of the "ready" playground pages (vs OUR own
// baselines — fidelity-vs-Untitled is the separate LM-judge eval). Baselines are
// OS/font dependent, so generate + commit them on Linux/CI only:
//   pnpm exec playwright test --update-snapshots   (in CI)
export default defineConfig({
  testDir: "tests/visual",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:5173",
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 900 },
  },
  // Reduce animation flake; lock the diff tolerance low.
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled" } },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
