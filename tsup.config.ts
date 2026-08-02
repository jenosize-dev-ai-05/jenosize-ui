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
    "file-trigger": "src/entries/file-trigger.ts",
    "payment-input": "src/entries/payment-input.ts",
    "date-input": "src/entries/date-input.ts",
    "tag-input": "src/entries/tag-input.ts",
    breadcrumb: "src/entries/breadcrumb.ts",
    dialog: "src/entries/dialog.ts",
    drawer: "src/entries/drawer.ts",
    sidebar: "src/entries/sidebar.ts",
    "dropdown-menu": "src/entries/dropdown-menu.ts",
    tooltip: "src/entries/tooltip.ts",
    tabs: "src/entries/tabs.ts",
    tag: "src/entries/tag.ts",
    badge: "src/entries/badge.ts",
    avatar: "src/entries/avatar.ts",
    indicator: "src/entries/indicator.ts",
    toast: "src/entries/toast.ts",
    table: "src/entries/table.ts",
    pagination: "src/entries/pagination.ts",
    callout: "src/entries/callout.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  treeshake: true,
  // Explicit (ESM default) — required so the per-component entries share one chunk.
  splitting: true,
  sourcemap: true,
  // Externalize peers (incl. the OPTIONAL `react-hook-form`) so they are never bundled —
  // a second react-hook-form copy would break the consumer's form context, and
  // `jenosizeui/form` re-exports RHF's own `Controller`/`useFormContext`, so the
  // consumer's copy and ours MUST be the same module.
  // No schema library here on purpose: `src/` never imports zod or a resolver package —
  // every rule is a `validate={{…}}` bag evaluated by our own resolver (src/form/rules.ts).
  // `@tanstack/react-table` is a real `dependency` (Table cannot render without an engine) but is
  // ALSO declared an optional peer so an app pinning its own v8 wins and pnpm dedupes. Externalized
  // either way — two bundled copies would each carry their own row models.
  external: ["react", "react-dom", "@base-ui/react", "react-hook-form", "@tanstack/react-table"],
  // Ship the @theme token layer next to the JS, per install.md (jenosizeui/theme.css).
  onSuccess: async () => {
    copyFileSync("src/styles/theme.css", "dist/theme.css");
  },
});
