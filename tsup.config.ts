import { copyFileSync } from "node:fs";

import { defineConfig } from "tsup";

export default defineConfig({
  // Two entries: the main barrel + the optional RHF/Zod form adapter subpath.
  // Object form pins the output names -> dist/index.js + dist/form.js.
  entry: { index: "src/index.ts", form: "src/form/index.ts" },
  format: ["esm"],
  dts: true,
  clean: true,
  treeshake: true,
  sourcemap: true,
  // Externalize peers (incl. the OPTIONAL form peers) so they are never bundled —
  // a second react-hook-form copy would break the consumer's form context.
  external: ["react", "react-dom", "@base-ui/react", "react-hook-form", "@hookform/resolvers", "zod"],
  // Ship the @theme token layer next to the JS, per install.md (jenosizeui/theme.css).
  onSuccess: async () => {
    copyFileSync("src/styles/theme.css", "dist/theme.css");
  },
});
