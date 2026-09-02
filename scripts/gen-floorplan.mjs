#!/usr/bin/env node
/* The showcase's warehouse floor plan — the fixture the `raster`/`image` story draws on.
 *
 *   pnpm gen:map-plan       — regenerate playground/public/map/warehouse-l1.{svg,png}
 *
 * ## Why a floor plan at all
 *
 * It is the story that reframes the whole component. Every other story says "our Thailand widget got
 * better"; this one says **"it is a canvas"**, and a reader who sees it immediately thinks of their
 * own stadium, factory, mall or seating chart. It is also the cheapest surprise on the page: the same
 * pins, the same popup, the same legend, the same chrome, over an image with four corners instead of a
 * basemap.
 *
 * ## Why BOTH an SVG and a PNG
 *
 * The SVG is the source a human edits — it is text, it diffs, and it is where the geometry lives. The
 * PNG is what the map actually loads, and that is not a preference: **MapLibre's `ImageSource` decodes
 * through `createImageBitmap`, which does not reliably accept an SVG blob.** When it refuses, nothing
 * throws — the source simply never finishes loading, so the map never fires `idle`, so
 * `data-map-idle` never latches and the story hangs with an empty console. That cost a debugging pass
 * and is exactly the class of silent failure the map's own docs keep warning about.
 *
 * The PNG is therefore committed (with a `.gitignore` exception, since `*.png` is otherwise ignored),
 * because `playground/public/` is Vite's publicDir and the pixel gate must not depend on a build step
 * having been run.
 *
 * ## Why it is drawn rather than downloaded
 *
 * `playground/public/` is published to GitHub Pages on every `main` push, so anything vendored here is
 * REDISTRIBUTED and its licence matters. A plan we draw has no licence question at all.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "playground/public/map");

/** 1600×1000 — a 1.6 aspect, which is what `warehouseCorners()` computes its lat/lng box from. Get
 *  the two out of step and the plan renders stretched, with nothing to report it. */
const WIDTH = 1600;
const HEIGHT = 1000;

/* Colours are LITERAL here, and deliberately so: this is a photograph-substitute — a scan of a
 * printed plan is what it stands in for — not a themed surface. A floor plan that inverted with the
 * app's theme would be the one thing on the page pretending imagery is ours to restyle. */
const INK = {
  wall: "#57534e",
  rack: "#d6d3d1",
  rackEdge: "#a8a29e",
  grid: "#e7e5e4",
  floor: "#fafaf9",
  pad: "#f5f5f4",
  label: "#78716c",
  dock: "#57534e",
  pack: "#fef3c6",
  packEdge: "#d97706",
  packInk: "#92400e",
};

function svg() {
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">`];
  parts.push(`<rect width="100%" height="100%" fill="${INK.pad}"/>`);
  parts.push(`<rect x="24" y="24" width="${WIDTH - 48}" height="${HEIGHT - 48}" fill="${INK.floor}" stroke="${INK.wall}" stroke-width="10"/>`);

  for (let x = 64; x < WIDTH - 24; x += 64) parts.push(`<line x1="${x}" y1="34" x2="${x}" y2="${HEIGHT - 34}" stroke="${INK.grid}" stroke-width="2"/>`);
  for (let y = 64; y < HEIGHT - 24; y += 64) parts.push(`<line x1="34" y1="${y}" x2="${WIDTH - 34}" y2="${y}" stroke="${INK.grid}" stroke-width="2"/>`);

  // Six aisle racks of ten bays — the same 6×10 grid `warehouseBins()` places bins on, so a bin sits
  // ON its bay rather than near it.
  for (let aisle = 0; aisle < 6; aisle++) {
    const y = 110 + aisle * 132;
    parts.push(`<rect x="140" y="${y}" width="${WIDTH - 420}" height="56" rx="6" fill="${INK.rack}" stroke="${INK.rackEdge}" stroke-width="3"/>`);
    for (let bay = 0; bay < 10; bay++) {
      const bx = Math.round(140 + ((WIDTH - 420) * bay) / 10);
      parts.push(`<line x1="${bx}" y1="${y}" x2="${bx}" y2="${y + 56}" stroke="${INK.rackEdge}" stroke-width="2"/>`);
    }
    parts.push(`<text x="70" y="${y + 38}" font-family="sans-serif" font-size="30" fill="${INK.label}">A${aisle + 1}</text>`);
  }

  for (let door = 0; door < 4; door++) {
    const y = 150 + door * 200;
    parts.push(`<rect x="${WIDTH - 120}" y="${y}" width="80" height="120" rx="4" fill="${INK.grid}" stroke="${INK.label}" stroke-width="4"/>`);
    parts.push(`<text x="${WIDTH - 110}" y="${y + 70}" font-family="sans-serif" font-size="24" fill="${INK.dock}">D${door + 1}</text>`);
  }

  parts.push(`<rect x="140" y="${HEIGHT - 140}" width="420" height="90" rx="8" fill="${INK.pack}" stroke="${INK.packEdge}" stroke-width="4"/>`);
  parts.push(`<text x="160" y="${HEIGHT - 85}" font-family="sans-serif" font-size="30" fill="${INK.packInk}">Packing</text>`);
  parts.push("</svg>");
  return parts.join("\n");
}

mkdirSync(OUT_DIR, { recursive: true });
const document_ = svg();
writeFileSync(join(OUT_DIR, "warehouse-l1.svg"), `${document_}\n`);

/* The raster, from the SAME document — rendered by the browser Playwright already installs, so there
 * is no image library to add for one fixture. Skipped with `--svg-only` for an environment with no
 * browser; the PNG is committed, so a fresh clone never needs this half. */
if (!process.argv.includes("--svg-only")) {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  await page.setContent(document_, { waitUntil: "load" });
  await page.screenshot({ path: join(OUT_DIR, "warehouse-l1.png") });
  await browser.close();
}

console.log(`✓ wrote playground/public/map/warehouse-l1.svg${process.argv.includes("--svg-only") ? "" : " ＋ .png"} — ${WIDTH}×${HEIGHT}`);
