#!/usr/bin/env node
/**
 * Turn a `vite build` of the playground into something GitHub Pages can actually serve.
 *
 * Three gaps, all invisible locally because Vite's dev server and `vite preview` paper over the
 * first one and nobody looks for the other two:
 *
 *  1. **No SPA fallback.** Pages serves static files, so `GET /jenosize-ui/components/button`
 *     matches no file and returns GitHub's own 404 page — measured, not assumed. Every deep link
 *     into the demo was dead, which is exactly the link a report or an MCP tool wants to hand
 *     someone. Pages DOES serve a `404.html` for any unmatched path, so copying `index.html` to it
 *     makes the router see the URL and render the page. (The status stays 404; browsers do not
 *     care, and no crawler needs to index a component page.)
 *  2. **The machine-readable contracts are only on raw.githubusercontent.com.** An agent reading
 *     the library should not have to know a hosting detail of where the source happens to live, and
 *     `raw.` sends `Access-Control-Allow-Origin: *` but is rate-limited and unversioned. Copying
 *     them beside the demo puts them on the same origin as the thing they describe.
 *  3. **Nothing tells an agent the contracts exist.** `llms.txt` is the convention that does, and
 *     it is a static file, so this is the one place it can live.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const OUT = join(ROOT, "dist-play");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

if (!existsSync(join(OUT, "index.html"))) {
  console.error(`finish-pages: no ${OUT}/index.html — run \`pnpm build:play\` (this script runs after vite build).`);
  process.exit(1);
}

/* 1 — the SPA fallback. */
copyFileSync(join(OUT, "index.html"), join(OUT, "404.html"));

/* 2 — the contracts, beside the demo they describe. */
const copied = [];
for (const file of ["catalog.json", "api-snapshot.md"]) {
  if (!existsSync(join(ROOT, file))) {
    console.error(`finish-pages: ${file} is missing — run \`pnpm catalog\` / \`pnpm api\` first.`);
    process.exit(1);
  }
  copyFileSync(join(ROOT, file), join(OUT, file));
  copied.push(file);
}

/* 2b — MapLibre's worker, which no bundler can emit.
 *
 * The DataMap page's real maps were blank on the deployed site, and had been since the page
 * shipped — a pre-existing defect this script is simply the right place to fix. MapLibre picks its
 * worker filename at RUNTIME and builds the URL with `new URL(`./${t}`, import.meta.url)`, a
 * specifier rollup cannot analyse, so the file is never emitted as an asset and the browser asks
 * for `assets/maplibre-gl-worker.mjs` and gets a 404 (silently: MapLibre logs a fallback warning
 * and paints nothing).
 *
 * Copied to exactly where that runtime URL resolves — beside the bundled chunk that constructs it —
 * so no source change and no `setWorkerUrl` call is needed. Its one import,
 * `./maplibre-gl-shared.mjs`, has to land beside it for the same reason. Both are BSD-3-Clause and
 * carry their own licence header; this is the playground deploy, which the package never packs.
 */
const WORKER_DIR = join(OUT, "assets");
for (const file of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  const from = join(ROOT, "node_modules/maplibre-gl/dist", file);
  if (!existsSync(from)) {
    console.error(`finish-pages: ${file} not found in node_modules/maplibre-gl/dist — has the package layout changed?`);
    process.exit(1);
  }
  copyFileSync(from, join(WORKER_DIR, file));
  copied.push(file);
}

/* 3 — the index an agent looks for. Generated, so the version and the component count cannot drift
 * from the package that ships. */
const catalog = JSON.parse(readFileSync(join(ROOT, "catalog.json"), "utf8"));
const site = process.env.PAGES_URL ?? "https://jenosize-dev-ai-05.github.io/jenosize-ui";
const llms = `# jenosize-ui

> React ${pkg.peerDependencies.react.replace(">=", "")} component library: ${catalog.componentCount} components on Base UI primitives, styled with Tailwind CSS v4 semantic tokens. TypeScript, ESM-only, one import subpath per component. Install: \`npm i jenosize-ui react react-dom @base-ui/react\`.

Read the catalog before generating any UI with this library. Import from \`jenosize-ui\` or the
per-component subpath, pass data through the documented props (\`options\` / \`items\` /
\`columns\` + \`rows\`), never invent a prop, and never pass colors or styling — \`className\` is
layout and spacing only.

## Contracts

- [Component catalog](${site}/catalog.json): every component as JSON — import path, summary, prop tables, usage code, variants, states, accessibility, do/don't.
- [Public API snapshot](${site}/api-snapshot.md): every export with its full type signature.
- [Live demo](${site}/): each component rendered, light and dark. Per component: ${site}/components/<slug>?theme=light

## MCP

An MCP server ships in the package — no clone required:

    npx -p jenosize-ui jenosize-ui-mcp

Tools: list_components, get_component, get_props, get_usage, search_components, screenshot_component.

## Source

- [Repository](https://github.com/jenosize-dev-ai-05/jenosize-ui)
- [Component specs](https://github.com/jenosize-dev-ai-05/jenosize-ui/tree/main/docs/components)
- [npm](https://www.npmjs.com/package/${pkg.name}) — version ${pkg.version}
`;
writeFileSync(join(OUT, "llms.txt"), llms);

console.log(`✓ pages: 404.html fallback, llms.txt, ${copied.join(" + ")} → dist-play/`);
