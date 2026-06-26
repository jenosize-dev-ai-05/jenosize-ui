import { copyFileSync } from "node:fs";
import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  treeshake: true,
  sourcemap: true,
  external: ["react", "react-dom", "@base-ui/react"],
  // Ship the @theme token layer next to the JS, per install.md (jenosizeui/theme.css).
  onSuccess: async () => {
    copyFileSync("src/styles/theme.css", "dist/theme.css");
  },
});
