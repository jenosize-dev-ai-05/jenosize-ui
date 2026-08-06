import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

import { defineConfig, type Options } from "tsup";

/* Every entry of the CLIENT build, hoisted so `onSuccess` can name its outputs. */
const CLIENT_ENTRY = {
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
  popover: "src/entries/popover.ts",
  drawer: "src/entries/drawer.ts",
  "sidebar-navigation": "src/entries/sidebar-navigation.ts",
  "header-navigation": "src/entries/header-navigation.ts",
  "dropdown-menu": "src/entries/dropdown-menu.ts",
  tooltip: "src/entries/tooltip.ts",
  tabs: "src/entries/tabs.ts",
  tag: "src/entries/tag.ts",
  badge: "src/entries/badge.ts",
  avatar: "src/entries/avatar.ts",
  indicator: "src/entries/indicator.ts",
  progress: "src/entries/progress.ts",
  toast: "src/entries/toast.ts",
  table: "src/entries/table.ts",
  tree: "src/entries/tree.ts",
  calendar: "src/entries/calendar.ts",
  "date-picker": "src/entries/date-picker.ts",
  pagination: "src/entries/pagination.ts",
  callout: "src/entries/callout.ts",
  illustration: "src/entries/illustration.ts",
  card: "src/entries/card.ts",
} as const;

/* Declare the client boundary on each built entry.
 *
 * It cannot be a `banner`, and it cannot be a source-level directive. Both were tried against real
 * builds: esbuild's banner IS injected, and then `treeshake: true` runs the output through rollup,
 * which reports "Module level directives cause errors when bundled, \"use client\" in
 * dist/badge.js was ignored" and drops it. A source-level `"use client"` in an entry file is
 * stripped the same way — it survived into no `dist/*.js`.
 *
 * Written on the SAME LINE as the existing first line, deliberately: a prepended newline would
 * shift every sourcemap mapping in the file by one. A directive only has to be the first
 * STATEMENT, not the first line.
 *
 * Entries only, not chunks. `"use client"` marks a boundary, and everything an already-client module
 * imports is client code by construction — so the entry the consumer names is the only file that
 * needs it.
 */
function markClientEntries(names: readonly string[]): void {
  for (const name of names) {
    const file = `dist/${name}.js`;
    const code = readFileSync(file, "utf8");
    if (code.startsWith('"use client"') || code.startsWith("'use client'")) continue;
    writeFileSync(file, `"use client";${code}`);
  }
}

const CLIENT = {
  // Main barrel + form adapter + theme + one entry per public component (from
  // src/entries/*). Object keys pin the dist filenames (dist/select.js, …). Shared
  // code (cn, the field scaffold, control-size, avatar/shared) is hoisted into a
  // shared dist/chunk-*.js by `splitting` — never duplicated per entry.
  entry: CLIENT_ENTRY,
  format: ["esm"],
  dts: true,
  // NOT `clean` — `pnpm build` empties dist/ itself first (scripts/clean-dist.mjs).
  // The three configs below run CONCURRENTLY, not in sequence: tsup's dts step honours
  // `clean` by deleting every *.d.ts in outDir, so this build's declaration pass wiped
  // `dist/theme-script.d.ts` (emitted at ~600ms by SERVER) a few seconds later. The ONE
  // entry that must be importable from a server component shipped with no types for
  // months, and only its `.js` survived, so nothing else noticed.
  clean: false,
  treeshake: true,
  // Explicit (ESM default) — required so the per-component entries share one chunk.
  splitting: true,
  sourcemap: true,
  // Externalize the engines so they are never bundled — two copies of either would each
  // carry their own state. For react-hook-form that means a `useWatch` reading a different
  // context than the `FormProvider` our `<Form>` renders (silently empty); for
  // @tanstack/react-table, two sets of row models.
  // Every engine here is a plain `dependency` — and ONLY that. It used to be a real dependency
  // AND an optional peer, on the theory that an app pinning its own copy would win and dedupe;
  // what actually happens is that pnpm resolves a name listed in both AS THE PEER, and an unmet
  // optional peer installs nothing. So `import { Button } from "jenosizeui"` threw
  // `Cannot find package 'date-fns'` on a clean consumer install. Declare it once, as a dep.
  // No schema library on purpose: `src/` never imports zod or a resolver package —
  // every rule is a `validate={{…}}` bag evaluated by our own resolver (src/form/rules.ts).
  external: ["react", "react-dom", "@base-ui/react", "react-hook-form", "@tanstack/react-table", "react-day-picker", "date-fns", "@date-fns/tz"],
  // Ship the @theme token layer next to the JS, per install.md (jenosizeui/theme.css), and stamp the
  // client boundary onto every entry in THIS build.
  onSuccess: async () => {
    copyFileSync("src/styles/theme.css", "dist/theme.css");
    markClientEntries(Object.keys(CLIENT_ENTRY));
  },
} satisfies Options;

/* The no-flash script, built SEPARATELY and without the banner — see `src/entries/theme-script.ts`.
 * A second build rather than a second entry: within one build `splitting` may hoist shared code into
 * a chunk that both this and a client entry import, and that chunk would carry the banner (and,
 * worse, could pull `createContext` into the server graph). Nothing is shared here — the whole entry
 * is a string builder and a `<script>` — so the cost of not sharing is nil. */
const SERVER = {
  entry: { "theme-script": "src/entries/theme-script.ts" },
  format: ["esm"],
  dts: true,
  // NOT `clean`: the three builds run concurrently and share one outDir — see CLIENT.
  clean: false,
  treeshake: true,
  splitting: false,
  sourcemap: true,
  external: ["react", "react-dom", "@base-ui/react", "react-hook-form", "@tanstack/react-table", "react-day-picker", "date-fns", "@date-fns/tz"],
} satisfies Options;

/* The icon catalogue — six subpaths, built SEPARATELY and WITHOUT the client boundary.
 *
 * An icon here is a pure function returning an `<svg>`: no hooks, no context, nothing outside the
 * `react-server` build. Stamping `"use client"` on it would drag any RSC page that renders a single
 * chevron into the client graph — the exact cost the boundary exists to contain — so these entries
 * are deliberately server-safe and `scripts/check-client-boundary.mjs` lists them as such.
 *
 * `flag/*.tsx` does call `React.useId()` to namespace its gradient ids, which is a client hook. That
 * is fine: `useId` exists in the react-server build, and a flag rendered on the server simply gets a
 * server-generated id.
 *
 * A separate build rather than extra entries in CLIENT, for the same reason SERVER is separate:
 * within one build `splitting` may hoist shared code into a chunk that both a client entry and an
 * icon entry import, and that chunk would then carry the banner.
 *
 * The upstream icon packages are externalised, never bundled — they are optional peers, and their
 * LICENSE forbids redistributing the geometry (docs/icon-policy.md). Bundling them would do exactly
 * that, so this line is load-bearing beyond build size. */
const ICONS = {
  entry: {
    icons: "src/entries/icons.ts",
    "icons/payment": "src/entries/icons/payment.ts",
    "icons/app": "src/entries/icons/app.ts",
    "icons/integration": "src/entries/icons/integration.ts",
    "icons/flag": "src/entries/icons/flag.ts",
    "icons/file": "src/entries/icons/file.ts",
  },
  format: ["esm"],
  dts: true,
  // NOT `clean`: the three builds run concurrently and share one outDir — see CLIENT.
  clean: false,
  treeshake: true,
  splitting: true,
  sourcemap: true,
  external: ["react", "react-dom", "@untitledui/icons", "@untitledui/file-icons"],
} satisfies Options;

export default defineConfig([CLIENT, SERVER, ICONS]);
