#!/usr/bin/env node
/* The showcase's GLYPH ATLAS — the one thing standing between a local ground and offline labels.
 *
 *   pnpm gen:map-fonts     — download the SDF ranges into playground/public/fonts/
 *
 * ## The problem this solves
 *
 * MapLibre does not render text from a webfont. It renders from **signed-distance-field atlases** it
 * FETCHES, one file per 256-codepoint range per fontstack, from the style's `glyphs` URL. Ours points
 * at OpenFreeMap, so:
 *
 * - a map drawing nothing but the caller's own GeoJSON still reached a third party the moment it drew
 *   a single place name — which is why the showcase shipped with `places` deliberately omitted, and
 *   therefore with **no labels on any story**;
 * - the pixel gate's cluster-count layer was already fetching from that host on every run, so a
 *   "deterministic, offline" baseline had a network dependency nobody had noticed;
 * - `pnpm dev` on a plane drew a map with no text.
 *
 * `MapTileSource.glyphs` is the config point. This script fills in the other half: the files.
 *
 * ## Why only these ranges
 *
 * A full Noto Sans atlas is ~200 files per weight. These four ranges cover Basic Latin ＋ Latin-1,
 * Latin Extended-A, Thai, and General Punctuation — which is every character the showcase's own
 * fixtures and labels can produce. A range that is missing does not fail loudly: MapLibre draws the
 * characters it has and silently drops the rest, so adding a language means adding its range HERE.
 *
 * **Licence:** Noto Sans is SIL Open Font License 1.1. Recorded in `THIRD-PARTY-NOTICES.md`.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import { ROOT } from "./theme-lib.mjs";

const OUT = join(ROOT, "playground/public/fonts");
const SOURCE = "https://tiles.openfreemap.org/fonts";

/** The three stacks `src/components/data-map/glyphs.ts` declares. Italic is hydrography's, by
 *  century-old cartographic convention, and is only reached in the vector-tile ground — but the
 *  "live tiles" switch reaches it, so it ships. */
const STACKS = ["Noto Sans Regular", "Noto Sans Bold", "Noto Sans Italic"];

/** `[first, last]` codepoint per 256-block, as MapLibre names the files. */
const RANGES = [
  [0, 255], // Basic Latin ＋ Latin-1 Supplement
  [256, 511], // Latin Extended-A
  [3584, 3839], // Thai
  [8192, 8447], // General Punctuation ＋ Currency
];

async function main() {
  let downloaded = 0;
  let bytes = 0;
  for (const stack of STACKS) {
    const dir = join(OUT, stack);
    mkdirSync(dir, { recursive: true });
    for (const [from, to] of RANGES) {
      const name = `${from}-${to}.pbf`;
      const file = join(dir, name);
      if (existsSync(file)) continue;
      const url = `${SOURCE}/${encodeURIComponent(stack)}/${name}`;
      const response = await fetch(url);
      if (!response.ok) {
        console.error(`✖ ${url} → ${response.status}`);
        process.exit(1);
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      writeFileSync(file, buffer);
      downloaded += 1;
      bytes += buffer.length;
    }
  }
  console.log(
    downloaded === 0
      ? `✓ glyph atlas already complete — ${STACKS.length} stacks × ${RANGES.length} ranges in playground/public/fonts/`
      : `✓ wrote ${downloaded} glyph range${downloaded === 1 ? "" : "s"} (${(bytes / 1024).toFixed(0)} kB) to playground/public/fonts/`
  );
  console.log("  Noto Sans — SIL Open Font License 1.1. Recorded in THIRD-PARTY-NOTICES.md.");
}

await main();
