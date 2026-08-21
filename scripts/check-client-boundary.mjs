#!/usr/bin/env node
/* Gate: every built entry declares its React client boundary, and the ONE server-safe entry does
 * not.
 *
 * This exists because the mechanism is a build post-step, and a build post-step can stop working
 * without anything failing. It already did once: esbuild's `banner` injected `"use client"`, then
 * `treeshake: true` ran the output through rollup, which reports "Module level directives cause
 * errors when bundled" and drops it. The build stayed green and shipped 0 of 32 boundaries. A
 * source-level directive in the entry file is stripped the same way.
 *
 * Reads `package.json` `exports` rather than a hand-kept list, so a new subpath is covered the day
 * it is added instead of the day someone remembers.
 *
 * FULL-only: it reads `dist/`, so it needs `build` to have run.
 */
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";

/** The entries that must render in a SERVER component, both because something has to be settled
 *  before the client runs:
 *
 *  - `theme-script` — the no-flash script, pointless unless it runs before first paint.
 *  - `rich-text-sanitize` — cleans a stored document ON WRITE, in a route handler or server action.
 *    Sanitizing on read runs per paint and protects only the callers who used our renderer; on write
 *    it is once per document, forever. Nothing in that path should pull React or `@tiptap/*` in, and
 *    this gate is what says so if it ever does.
 *  - `sidebar-state` — the rail's cookie read. Collapsed is a different TREE, not a class, so no
 *    pre-paint script can correct it afterwards; the SERVER has to render the right one, which means
 *    the server layout has to be able to import this.
 *  - `rich-text-highlight` — bakes a code block's syntax spans into a stored document at PUBLISH.
 *    The editor's highlighting is a ProseMirror decoration, i.e. a view artefact, so a published page
 *    rendered with no editor paints flat; a stylesheet cannot fix that, because highlighting means
 *    parsing the code. It reaches lowlight through `highlighter.ts`, which deliberately names no
 *    `@tiptap/*` and no DOM — this gate is what says so if that ever stops being true and the whole
 *    editor starts arriving in a route handler.
 */
const SERVER_SAFE = ["theme-script", "sidebar-state", "rich-text-sanitize", "rich-text-highlight"];

/** The icon catalogue subpaths — `./icons` and `./icons/<family>`. Server-safe, see below. */
const ICON_SUBPATH = /^\.\/icons(\/|$)/;

/** React APIs that do not exist in the `react-server` build — importing any of them is what made
 *  the barrel throw at import time in an RSC graph. */
const CLIENT_ONLY_REACT = /\b(createContext|useState|useReducer|useEffect|useLayoutEffect|useSyncExternalStore|useRef)\b/;

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
/* Only subpaths that resolve to BUILT JAVASCRIPT. The client/server boundary is a directive at the
 * top of a `.js` entry, so an export target that is not JS has no boundary to declare and no file at
 * `dist/<name>.js` to look for.
 *
 * Keyed off the TARGET rather than the subpath's own extension, which is what this filter used to
 * do (`!k.endsWith(".css")`). That form only knew about the two stylesheets, so the day
 * `./catalog.json` was added — the catalog the shipped MCP bin reads — the gate looked for
 * `dist/catalog.json.js` and failed a correct export map. An extension allowlist is a thing to
 * forget; "does it end in .js" is the actual question. */
const exportTarget = (value) => (typeof value === "string" ? value : (value?.import ?? value?.default ?? ""));
const subpaths = Object.entries(pkg.exports ?? {})
  .filter(([, value]) => exportTarget(value).endsWith(".js"))
  .map(([key]) => key);

const entryFile = (subpath) => `dist/${subpath === "." ? "index" : subpath.replace(/^\.\//, "")}.js`;
const declaresBoundary = (code) => code.startsWith('"use client"') || code.startsWith("'use client'");

const missing = [];
const absent = [];
let checked = 0;

for (const subpath of subpaths) {
  const file = entryFile(subpath);
  if (!existsSync(file)) {
    absent.push(`${subpath} → ${file}`);
    continue;
  }
  const code = readFileSync(file, "utf8");
  checked += 1;

  if (SERVER_SAFE.some((name) => file === `dist/${name}.js`)) {
    if (declaresBoundary(code)) missing.push(`${file} — the SERVER-safe entry must NOT declare a client boundary`);
    if (code.includes("chunk-")) missing.push(`${file} — imports a shared chunk, which can drag client code into the server graph`);
    const hit = CLIENT_ONLY_REACT.exec(code);
    if (hit) missing.push(`${file} — references \`${hit[1]}\`, which React's react-server build does not export`);
    continue;
  }

  /* The icon subpaths are server-renderable too, but for a different reason than theme-script, so
   * they get a different rule. An icon is a pure function returning an `<svg>` — marking it
   * `"use client"` would drag any RSC page rendering one chevron into the client graph, which is the
   * cost the boundary exists to CONTAIN, not to impose. They are allowed to share a chunk with each
   * other (that is `splitting` hoisting icon code, not client code), and `flag/*` legitimately calls
   * `useId`, which the react-server build does export. */
  if (ICON_SUBPATH.test(subpath)) {
    if (declaresBoundary(code)) {
      missing.push(`${file} — an icon entry must NOT declare a client boundary (it would make every RSC page rendering one icon a client page)`);
    }
    continue;
  }

  if (!declaresBoundary(code)) missing.push(`${file} — no \`"use client"\` boundary`);
}

if (absent.length > 0) {
  console.error("✖ declared subpath(s) with no built entry — run `pnpm build` first, or the export map is wrong:");
  for (const line of absent) console.error(`  ${line}`);
  process.exit(1);
}

if (missing.length > 0) {
  console.error("✖ client-boundary check failed:");
  for (const line of missing) console.error(`  ${line}`);
  console.error("\n  The boundary is stamped in tsup.config.ts `onSuccess` (markClientEntries). It cannot be a");
  console.error("  banner or a source directive — rollup's treeshake pass strips both.");
  process.exit(1);
}

const serverSafe = subpaths.filter((s) => SERVER_SAFE.includes(s.replace(/^\.\//, "")) || ICON_SUBPATH.test(s)).length;
console.log(
  `✓ client boundaries OK — ${checked - serverSafe} client entr(ies) declare \`"use client"\`; ${serverSafe} server-safe (${SERVER_SAFE.map((n) => `\`${n}\``).join(" + ")} + the icon subpaths)`
);
