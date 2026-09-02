import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

import { defineConfig, type Options } from "tsup";

/* Every entry of the CLIENT build, hoisted so `onSuccess` can name its outputs. */
const CLIENT_ENTRY = {
  index: "src/index.ts",
  form: "src/form/index.ts",
  theme: "src/theme/index.ts",
  provider: "src/entries/provider.ts",
  helper: "src/entries/helper.ts",
  button: "src/entries/button.ts",
  input: "src/entries/input.ts",
  "number-input": "src/entries/number-input.ts",
  textarea: "src/entries/textarea.ts",
  "rich-text-editor": "src/entries/rich-text-editor.ts",
  select: "src/entries/select.ts",
  combobox: "src/entries/combobox.ts",
  checkbox: "src/entries/checkbox.ts",
  radio: "src/entries/radio.ts",
  switch: "src/entries/switch.ts",
  slider: "src/entries/slider.ts",
  "file-trigger": "src/entries/file-trigger.ts",
  dropzone: "src/entries/dropzone.ts",
  "payment-input": "src/entries/payment-input.ts",
  "date-input": "src/entries/date-input.ts",
  "color-input": "src/entries/color-input.ts",
  "tag-input": "src/entries/tag-input.ts",
  "verification-code-input": "src/entries/verification-code-input.ts",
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
  "progress-steps": "src/entries/progress-steps.ts",
  toast: "src/entries/toast.ts",
  "inline-banner": "src/entries/inline-banner.ts",
  "qr-code": "src/entries/qr-code.ts",
  "color-picker": "src/entries/color-picker.ts",
  table: "src/entries/table.ts",
  tree: "src/entries/tree.ts",
  "kanban-board": "src/entries/kanban-board.ts",
  calendar: "src/entries/calendar.ts",
  "date-calendar": "src/entries/date-calendar.ts",
  "date-picker": "src/entries/date-picker.ts",
  pagination: "src/entries/pagination.ts",
  carousel: "src/entries/carousel.ts",
  "data-map": "src/entries/data-map.ts",
  callout: "src/entries/callout.ts",
  illustration: "src/entries/illustration.ts",
  card: "src/entries/card.ts",
  skeleton: "src/entries/skeleton.ts",
  "scroll-area": "src/entries/scroll-area.ts",
  separator: "src/entries/separator.ts",
  "area-chart": "src/entries/area-chart.ts",
  "bar-chart": "src/entries/bar-chart.ts",
  "line-chart": "src/entries/line-chart.ts",
  "pie-chart": "src/entries/pie-chart.ts",
  "radar-chart": "src/entries/radar-chart.ts",
  "radial-chart": "src/entries/radial-chart.ts",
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

/* Carry the upstream copyright notice INTO the bundle that carries the artwork.
 *
 * MIT and ISC both require the notice "in all copies", and `files` publishes `dist/` — so a notice
 * that lives only in `src/**` (where the generator writes it) reaches no consumer at all. The packed
 * `THIRD-PARTY-NOTICES.md` is the primary discharge; this banner is for the case a single bundle is
 * lifted out of the package, which is exactly what a 4.9 MB file of somebody else's flags invites.
 *
 * Only the five bundles that carry a large VERBATIM body are stamped. Everything else (the Lucide
 * glyphs hoisted out of `house.tsx`, say) is short, scattered across every entry, and covered by the
 * packed notices file.
 *
 * `/*!` is the conventional "legal comment" marker that minifiers preserve. Written on the SAME LINE
 * for the reason `markClientEntries` documents, and inserted AFTER a leading `"use client"` because
 * a directive has to remain the first STATEMENT. */
const NOTICE: Record<string, string> = {
  "icons/flag": "flag-icons — MIT, Copyright (c) 2013 Panayiotis Lipiridis",
  "icons/payment": "Untitled UI React — MIT, Copyright (c) 2025 Untitled UI",
  "icons/app": "Untitled UI React — MIT, Copyright (c) 2025 Untitled UI",
  "icons/integration": "Untitled UI React — MIT, Copyright (c) 2025 Untitled UI",
  illustration: "Untitled UI React — MIT, Copyright (c) 2025 Untitled UI",
};

function stampLegalNotices(names: readonly string[]): void {
  for (const name of names) {
    const credit = NOTICE[name];
    if (!credit) continue;
    const file = `dist/${name}.js`;
    const code = readFileSync(file, "utf8");
    if (code.includes("THIRD-PARTY-NOTICES.md")) continue;
    const banner = `/*! Includes artwork from ${credit}. Full licence text in THIRD-PARTY-NOTICES.md, distributed with this package. */`;
    const directive = /^(?:"use client"|'use client');/.exec(code)?.[0] ?? "";
    writeFileSync(file, `${directive}${banner}${code.slice(directive.length)}`);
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
  // optional peer installs nothing. So `import { Button } from "jenosize-ui"` threw
  // `Cannot find package 'date-fns'` on a clean consumer install. Declare it once, as a dep.
  //
  // The `@tiptap/*` family is here for the usual reason plus a sharper one: ProseMirror is ~300 kB, and
  // an un-externalized engine gets INLINED into `dist/rich-text-editor.js`. That would make
  // `pack:check` pass for the wrong reason (no dist import left to follow) AND flip the
  // `THIRD-PARTY-NOTICES.md` answer, since redistributing a body of someone else's code inside `dist/`
  // is exactly what that file is scoped to. It is matched by PATTERN rather than by name: the family
  // grew from five packages to eleven in one phase, an exact-name list does not cover
  // `@tiptap/pm/state`-style subpaths, and the failure mode of a missing name is silent inlining
  // rather than a build error.
  // No schema library on purpose: `src/` never imports zod or a resolver package —
  // every rule is a `validate={{…}}` bag evaluated by our own resolver (src/form/rules.ts).
  external: [
    "react",
    "react-dom",
    "@base-ui/react",
    "react-hook-form",
    "@tanstack/react-table",
    "react-day-picker",
    "date-fns",
    "@date-fns/tz",
    "recharts",
    // One pattern rather than eleven exact names. Phase 3 added six more `@tiptap/extension-*`
    // packages, and an exact-name list is a thing to forget the next time — a forgotten name here
    // does not fail a build, it silently INLINES an engine. The regex also covers `@tiptap/pm/*`
    // subpaths, which the exact names never did (see the note above).
    /^@tiptap\//,
    // The highlighter behind the code block's `codeLanguage` Select, externalized for the SAME
    // two reasons as `@tiptap/*` — lowlight ＋ nine highlight.js grammars measure 76 kB minified
    // (25 kB gzip) bundled, and inlining them
    // would both hide the import from `pack:check` and flip the `THIRD-PARTY-NOTICES.md`
    // answer (highlight.js is BSD-3-Clause: redistributing it inside `dist/` would oblige us to
    // reproduce its notice and disclaimer). Externalized, we redistribute nothing.
    "lowlight",
    /^highlight\.js(\/|$)/,
    // The carousel's engine, externalized for the same two reasons and matched by PATTERN for the
    // same third one: we take `embla-carousel-react` and `embla-carousel-fade` today, and a family
    // that grows is exactly where an exact-name list silently inlines the newcomer instead of
    // failing. Externalized, the import stays a real dist edge that `pack:check` can follow and
    // `treeshake:check` can measure — inlined, "no embla in `dist/button.js`" would pass for the
    // wrong reason, because there would be no import left anywhere to find.
    /^embla-carousel/,
    // The map's engine, and the one where a missing name would cost the most. MapLibre GL JS
    // measures **~1.0 MB minified** as shipped (`dist/maplibre-gl.mjs` 554 kB ＋
    // `maplibre-gl-shared.mjs` 471 kB) — four times the ~230 kB the plan estimated, and more than
    // three times ProseMirror, whose inlining the note above is about. Inlined, it would (a) land
    // inside `dist/map.js` for every consumer, (b) make `pack:check` pass for the wrong reason
    // because there would be no dist import left to follow, and (c) flip the
    // `THIRD-PARTY-NOTICES.md` answer: MapLibre is BSD-3-Clause, so redistributing a megabyte of it
    // inside `dist/` obliges us to reproduce its notice and disclaimer. Externalized, we
    // redistribute nothing and the import stays a real edge `treeshake:check` can measure.
    //
    // Matched by PATTERN, not by exact name, for the reason the `@tiptap/*` note gives: the package
    // is ESM-only and publishes `maplibre-gl/dist/*` as a public subpath, so `maplibre-gl/dist/…`
    // specifiers resolve and an exact `"maplibre-gl"` would not cover them.
    /^maplibre-gl(\/|$)/,
  ],
  // Ship the @theme token layer next to the JS, per install.md (jenosize-ui/theme.css), and stamp the
  // client boundary onto every entry in THIS build.
  onSuccess: async () => {
    copyFileSync("src/styles/theme.css", "dist/theme.css");
    markClientEntries(Object.keys(CLIENT_ENTRY));
    // AFTER markClientEntries — the banner goes behind the directive it just wrote.
    stampLegalNotices(Object.keys(CLIENT_ENTRY));
  },
} satisfies Options;

/* The three SERVER-SAFE entries, built SEPARATELY and without the banner — see
 * `src/entries/theme-script.ts`, `src/entries/sidebar-state.ts` and `src/entries/rich-text-sanitize.ts`.
 * The first two exist because something has
 * to be right BEFORE the client runs: the theme, in a pre-paint script, and the sidebar's collapsed
 * state, which cannot be a script at all (it is a different tree, not a class) and so has to be read
 * from a cookie in the server layout.
 *
 * A second build rather than more entries in CLIENT: within one build `splitting` may hoist shared
 * code into a chunk that both this and a client entry import, and that chunk would carry the banner
 * (and, worse, could pull `createContext` into the server graph). Nothing is shared here — a string
 * builder, a `<script>`, and a cookie parse — so the cost of not sharing is nil.
 *
 * `splitting: false` also keeps these two from sharing a chunk with EACH OTHER, which is what
 * `check-client-boundary` asserts when it forbids a `chunk-` import in a server-safe entry. */
const SERVER = {
  entry: {
    "theme-script": "src/entries/theme-script.ts",
    "sidebar-state": "src/entries/sidebar-state.ts",
    // Sanitizing a stored document happens once, on WRITE, in a route handler — a place where pulling
    // React or `@tiptap/*` in would be absurd. `sanitize-html` is externalized like every other
    // dependency, so this entry is a few hundred bytes of options plus one call.
    "rich-text-sanitize": "src/entries/rich-text-sanitize.ts",
    // Baking a document's syntax highlighting is the same category as sanitizing it: once, on the
    // server, at publish. It pulls `lowlight` + nine grammars, which are externalized above, so this
    // entry is a regex, a flatten and an escape.
    "rich-text-highlight": "src/entries/rich-text-highlight.ts",
  },
  format: ["esm"],
  dts: true,
  // NOT `clean`: the three builds run concurrently and share one outDir — see CLIENT.
  clean: false,
  treeshake: true,
  splitting: false,
  sourcemap: true,
  external: [
    "react",
    "react-dom",
    "@base-ui/react",
    "react-hook-form",
    "@tanstack/react-table",
    "react-day-picker",
    "date-fns",
    "@date-fns/tz",
    "recharts",
    // One pattern rather than eleven exact names. Phase 3 added six more `@tiptap/extension-*`
    // packages, and an exact-name list is a thing to forget the next time — a forgotten name here
    // does not fail a build, it silently INLINES an engine. The regex also covers `@tiptap/pm/*`
    // subpaths, which the exact names never did (see the note above).
    /^@tiptap\//,
    // The highlighter behind the code block's `codeLanguage` Select, externalized for the SAME
    // two reasons as `@tiptap/*` — lowlight ＋ nine highlight.js grammars measure 76 kB minified
    // (25 kB gzip) bundled, and inlining them
    // would both hide the import from `pack:check` and flip the `THIRD-PARTY-NOTICES.md`
    // answer (highlight.js is BSD-3-Clause: redistributing it inside `dist/` would oblige us to
    // reproduce its notice and disclaimer). Externalized, we redistribute nothing.
    "lowlight",
    /^highlight\.js(\/|$)/,
  ],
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
  },
  format: ["esm"],
  dts: true,
  // NOT `clean`: the three builds run concurrently and share one outDir — see CLIENT.
  clean: false,
  treeshake: true,
  splitting: true,
  // NO sourcemap, unlike the other two builds. These entries are 100% GENERATED (gen-icons.mjs) —
  // stepping into `dist/icons/flag.js` to find the original `src/components/icons/flag/th.tsx` buys
  // a reader nothing, because both files are the same machine-written `<path d>`. Meanwhile the map
  // was 6.4 MB of a 17 MB package (38%, one file), and every `.map` embeds full `sourcesContent` —
  // i.e. it publishes the source of everything it covers. Cost/benefit is one-sided here; the CLIENT
  // and SERVER builds are hand-written and keep their maps.
  sourcemap: false,
  // `@untitledui/icons` / `@untitledui/file-icons` were listed here until the licence sweep removed
  // both packages (48e04b4). Externalising a dependency that cannot be imported is dead config.
  external: ["react", "react-dom"],
  // The four vendored-artwork bundles. Stamped from THIS build's onSuccess, not CLIENT's: the three
  // builds run concurrently over one outDir, so CLIENT cannot know these files exist yet.
  onSuccess: async () => {
    stampLegalNotices(["icons/flag", "icons/payment", "icons/app", "icons/integration"]);
  },
} satisfies Options;

/* The MCP server, published as the `jenosize-ui-mcp` bin.
 *
 * A FOURTH build rather than an entry in SERVER, for two reasons that are not the usual chunk
 * argument. It is a Node CLI, not a module a consumer imports: it needs a shebang (which no other
 * entry may carry) and it needs NO `.d.ts` at all, since nobody types against a bin. And its source
 * is `.mjs` under `scripts/` — dev tooling that also happens to ship — so keeping it out of the
 * declaration pass avoids emitting types for JavaScript that has none.
 *
 * Zero `external`: the server has no dependencies, which is the whole point of hand-rolling the
 * JSON-RPC transport (scripts/mcp/rpc.mjs). `@modelcontextprotocol/sdk` as a real dependency would
 * be installed by every app that wanted a Button.
 *
 * `scripts/catalog-lib.mjs` is deliberately NOT bundled in: bin.mjs reaches it through a computed
 * `import()` that esbuild cannot follow, so the dev-only catalog builder stays out of `dist/`. */
const BIN = {
  entry: { mcp: "scripts/mcp/bin.mjs" },
  format: ["esm"],
  dts: false,
  clean: false,
  /* NOT treeshaken, unlike every other build here. `treeshake: true` runs tsup's output through
   * rollup, and rollup cannot parse a hashbang: it reported `dist/mcp.js (2:1): Expected ident` on
   * the `#!/usr/bin/env node` that a bin is required to start with. Nothing is lost — this bundle is
   * four self-contained files with no dependencies, so there is no dead import to shake. (The same
   * rollup pass is what strips a `"use client"` directive; see markClientEntries above.) */
  treeshake: false,
  splitting: false,
  sourcemap: false,
  /* Node 22, not the shared es2021 target. This is a CLI that only ever runs under the `engines`
   * Node — and it uses TOP-LEVEL AWAIT (the catalog load, the serve loop), which es2021 rejects
   * outright. Overriding the target here rather than raising it globally keeps the library's own
   * output where the consumer-facing browser matrix wants it. */
  target: "node22",
  onSuccess: async () => {
    /* The catalog the SHIPPED server reads. Copied rather than imported, so it stays a JSON file a
     * consumer (or their agent) can read straight out of `node_modules` with no MCP client at all —
     * which is why `exports` names it too. Inlining it into the bundle would hide it. */
    copyFileSync("catalog.json", "dist/catalog.json");
  },
} satisfies Options;

export default defineConfig([CLIENT, SERVER, ICONS, BIN]);
