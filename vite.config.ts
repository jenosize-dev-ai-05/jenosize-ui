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
      // zod is the PLAYGROUND's own dep (FormPage uses it as a `check` predicate),
      // not part of the library contract — src/ never imports it.
      "zod",
      "clsx",
      "tailwind-merge",
    ],
  },
});
