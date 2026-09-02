import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { changedComponents } from "./playground/dev/changed-components";

export default defineConfig({
  root: "playground",
  // `changedComponents()` is dev-only (`apply: "serve"`) — it serves the sidebar's new/updated tags
  // straight from `git status`, so they clear themselves on commit. See playground/dev/.
  plugins: [react(), tailwindcss(), changedComponents()],
  server: {
    // Pin the port so every tool (Playwright, the capture script, MCP screenshots) has one
    // canonical URL. `strictPort` makes a second `pnpm dev` FAIL LOUDLY ("Port 5173 is in use")
    // instead of silently hopping to 5174/5175/5176 and leaving zombie servers behind.
    port: 5173,
    strictPort: true,
    // Pre-transform the playground pages so a burst of parallel edits doesn't stampede the
    // on-demand transformer.
    warmup: { clientFiles: ["./playground/**/*.tsx"] },
  },
  optimizeDeps: {
    // Pre-bundle the heavy deps up front. Without this, editing many files surfaces new bare
    // imports mid-session → Vite re-optimizes and forces a full-page reload (the "server
    // restarted" symptom), worst with the many-subpath @base-ui/react. Add specific
    // `@base-ui/react/*` subpaths here too if a re-optimize reload still slips through.
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "@base-ui/react",
      "cmdk",
      "lucide-react",
      "react-hook-form",
      // The Tiptap engine. Not optional politeness — WITHOUT these three the spike page throws
      // "Invalid hook call … more than one copy of React in the same app" and the editor never
      // mounts. There is only ONE react on disk (`react@19.2.7`), so it is not a duplicate install:
      // `@tiptap/react` is discovered mid-session, pre-bundled on the fly into its own dep chunk,
      // and that chunk ends up holding a SECOND module instance of React while the app keeps using
      // the already-optimized `.vite/deps/react.js`. Two instances, one null hook dispatcher.
      // Exactly the failure the comment above predicts, which is why the fix is the same list.
      "@tiptap/core",
      "@tiptap/react",
      "@tiptap/starter-kit",
      // zod is the PLAYGROUND's own dep (FormPage uses it as a `check` predicate),
      // not part of the library contract — src/ never imports it.
      "zod",
      "clsx",
      "tailwind-merge",
    ],
    /**
     * **`maplibre-gl` must NOT be pre-bundled**, and the failure it causes is total but silent.
     *
     * MapLibre parses GeoJSON and builds tiles in a **Web Worker**, loaded from
     * `maplibre-gl-worker.mjs` as an ES module worker. Vite's dep optimizer rewrites the package but
     * does not serve that worker file, so the request 404s (`net::ERR_FAILED`) and the worker never
     * starts. The consequence is not an exception anywhere useful: the map mounts, the style loads,
     * the source and layers are added with the right paint expression — and **no feature ever
     * renders**, because nothing parsed the GeoJSON. `isSourceLoaded()` simply stays `false` forever.
     *
     * It cost an afternoon on the map page, which looked like a component bug from every angle:
     * correct camera over Thailand, correct source with its six features, correct `["match", ["id"],
     * …]` fill, zero rendered features. The only clue was a failed sub-resource request.
     *
     * Excluded here, Vite serves the package's own ESM and the worker URL resolves relative to it.
     * **Any consumer on Vite hits the same thing**, so it is documented on the component too.
     */
    exclude: ["maplibre-gl"],
  },
});
