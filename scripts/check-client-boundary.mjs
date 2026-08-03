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

/** The one entry that must render in a SERVER component: the no-flash script, which is pointless
 *  unless it runs before first paint. See `src/entries/theme-script.ts`. */
const SERVER_SAFE = "theme-script";

/** React APIs that do not exist in the `react-server` build — importing any of them is what made
 *  the barrel throw at import time in an RSC graph. */
const CLIENT_ONLY_REACT = /\b(createContext|useState|useReducer|useEffect|useLayoutEffect|useSyncExternalStore|useRef)\b/;

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const subpaths = Object.keys(pkg.exports ?? {}).filter((k) => !k.endsWith(".css"));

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
  const isServerSafe = file === `dist/${SERVER_SAFE}.js`;
  checked += 1;

  if (isServerSafe) {
    if (declaresBoundary(code)) missing.push(`${file} — the SERVER-safe entry must NOT declare a client boundary`);
    if (code.includes("chunk-")) missing.push(`${file} — imports a shared chunk, which can drag client code into the server graph`);
    const hit = CLIENT_ONLY_REACT.exec(code);
    if (hit) missing.push(`${file} — references \`${hit[1]}\`, which React's react-server build does not export`);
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

console.log(`✓ client boundaries OK — ${checked - 1} client entr(ies) declare \`"use client"\`; \`${SERVER_SAFE}\` stays server-safe`);
