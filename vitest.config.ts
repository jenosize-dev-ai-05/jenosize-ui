// Separate from vite.config.ts ON PURPOSE: vite.config.ts sets root:"playground",
// which Vitest would otherwise inherit and break src/ test resolution.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    /* The library's own tests, plus the gate scripts' self-tests.
     *
     * `scripts/` is here because of one gate that could not prove itself: `run-gates.mjs` exports
     * FAST/FULL/CI and asserts the list is CLOSED (`assertGateListIsComplete`), but that assertion
     * runs only as a side effect of actually running a suite — nothing imported the lists, so the
     * property could not fail in isolation, and it is the property that stops a gate from existing
     * outside the one list that makes it happen. A test cannot live beside its script unless the
     * runner looks there, so the runner looks there. `.mjs` only: `scripts/` is plain Node ESM.
     *
     * `playground/` is here for the same reason, one level down: a playground UTILITY has no paint,
     * so `pnpm test:visual` cannot see whether it is right. `formatHtml` indents a document's
     * serialized HTML for the RichTextEditor page's `HTML` tab, and its one load-bearing rule —
     * leave a `<pre>` byte-identical, because a code block's whitespace is content — fails silently
     * and only inside one story. Nothing else in `playground/` has a test today, so this widening
     * pulls in exactly that file. */
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs", "playground/**/*.test.{ts,tsx}"],
    css: false,
    globals: false,

    /* Coverage is a MAP, not a gate — `pnpm coverage`, and deliberately in no gate suite.
     *
     * There are no `thresholds` here and that is the decision, not an omission. Four ways a floor
     * blocks a change that is fine: deleting a well-tested component or adding a large
     * obviously-correct generated module drops the global number, so the "fix" is editing the number;
     * v8 instrumentation lengthens the run and perturbs the timing-sensitive paths (the drag
     * `requestAnimationFrame` work, the `document.fonts.ready` re-measure), producing failures that
     * exist only under coverage; jsdom caps the honest ceiling well below 100 (this run already logs
     * `getContext() not implemented` 19 times, before ResizeObserver and `scrollIntoView` branches);
     * and a per-file floor blocks a green suite over one new file. `scripts/check-styles.mjs` states
     * the house doctrine — "a gate with false positives is one people learn to bypass."
     *
     * What IS gated instead, and is a better proxy: `pnpm check:component` requires an axe assertion
     * per component, the `*.test-d.tsx` files run under `pnpm typecheck`, and `pnpm test:visual`
     * pixel-checks every ready page.
     */
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      reportsDirectory: "coverage",
      /* The library's own source. `src/test` is the harness, `src/entries` is re-export-only
       * plumbing, and the generated icon catalogue is ~1,900 one-line components whose sheer count
       * would swamp every real number here (`icons.test.tsx` renders them all regardless). */
      include: ["src/**"],
      exclude: [
        "src/test/**",
        "src/entries/**",
        "src/components/icons/{core,payment,app,integration,flag,file}/**",
        "src/**/*.test.{ts,tsx}",
        "src/**/*.test-d.tsx",
      ],
    },
  },
});
