import { copyFileSync } from "node:fs";

import { defineConfig } from "tsup";

export default defineConfig({
  // Main barrel + form adapter + theme + one entry per public component (from
  // src/entries/*). Object keys pin the dist filenames (dist/select.js, …). Shared
  // code (cn, the field scaffold, control-size, avatar/shared) is hoisted into a
  // shared dist/chunk-*.js by `splitting` — never duplicated per entry.
  entry: {
    index: "src/index.ts",
    form: "src/form/index.ts",
    theme: "src/theme/index.ts",
    button: "src/entries/button.ts",
    input: "src/entries/input.ts",
    "number-input": "src/entries/number-input.ts",
    textarea: "src/entries/textarea.ts",
    select: "src/entries/select.ts",
    combobox: "src/entries/combobox.ts",
    checkbox: "src/entries/checkbox.ts",
    radio: "src/entries/radio.ts",
    switch: "src/entries/switch.ts",
    "file-input": "src/entries/file-input.ts",
    "payment-input": "src/entries/payment-input.ts",
    "date-input": "src/entries/date-input.ts",
    "tag-input": "src/entries/tag-input.ts",
    dialog: "src/entries/dialog.ts",
    "dropdown-menu": "src/entries/dropdown-menu.ts",
    tooltip: "src/entries/tooltip.ts",
    tabs: "src/entries/tabs.ts",
    tag: "src/entries/tag.ts",
    badge: "src/entries/badge.ts",
    avatar: "src/entries/avatar.ts",
    indicator: "src/entries/indicator.ts",
    toast: "src/entries/toast.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  treeshake: true,
  // Explicit (ESM default) — required so the per-component entries share one chunk.
  splitting: true,
  sourcemap: true,
  // Externalize peers (incl. the OPTIONAL form peers) so they are never bundled —
  // a second react-hook-form copy would break the consumer's form context.
  external: ["react", "react-dom", "@base-ui/react", "react-hook-form", "@hookform/resolvers", "zod"],
  // Ship the @theme token layer next to the JS, per install.md (jenosizeui/theme.css).
  onSuccess: async () => {
    copyFileSync("src/styles/theme.css", "dist/theme.css");
  },
});
