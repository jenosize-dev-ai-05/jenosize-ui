#!/usr/bin/env node
/* The showcase's BASEMAP GEOMETRY, cut from Natural Earth.
 *
 *   pnpm gen:map-ground            — rebuild every extract into playground/public/ground/
 *   pnpm gen:map-ground --fetch    — re-download the Natural Earth sources first
 *
 * ## Why this exists
 *
 * Every story on the DataMap page used to draw one silhouette — Thailand, alone, on a flat blue
 * rectangle. No neighbours, no coastline detail, no lakes, no rivers, no place names. That is not a
 * cartographic choice, it is the absence of one: the component's `geojson` ground takes six strata
 * and the page passed two, so the showcase rendered the most degraded version of its own feature
 * (`_research/R5-visual-audit.md` §A measured ~84% of every canvas as empty).
 *
 * A country needs its neighbours to read as a place. This script cuts them.
 *
 * ## Why Natural Earth, and why it is COMMITTED
 *
 * Natural Earth is **public domain** — *"No permission is needed to use Natural Earth. Crediting the
 * authors is unnecessary."* — which is the one licence that survives being republished to GitHub
 * Pages inside `playground/public/`. It is also the reference dataset every cartographic tool ships
 * with, so a reader who knows maps recognises the shapes.
 *
 * The output is committed rather than fetched at runtime for the reason the whole fixture strategy
 * exists: **the pixel gate must be deterministic and `pnpm dev` must work offline.** A basemap that
 * arrives over the network is a basemap that differs between two runs of the same test.
 *
 * ## Why it CLIPS, and why the clip is padded
 *
 * Keeping whole features whose bbox meets the frame was the first attempt and it does not hold: a
 * `conus` extract then pulls in the entirety of Canada because its bounding box overlaps, which
 * measured 1.1 MB for a frame showing a sliver of Ontario, and `new-york` measured 491 kB for three
 * countries. Clipping takes those to 534 kB and 8 kB.
 *
 * The reason a clip is normally the wrong answer — a country sliced along the frame's right margin
 * reads as a coastline that is not there — is answered by `pad`: every extract is cut to a rectangle
 * several degrees LARGER than the frame it serves, so the cut edges sit outside the viewport and the
 * geometry runs off the frame exactly as a real map's does.
 *
 * Two more things buy the size budget: dropping every property but the two we draw with, and
 * rounding coordinates to 4 decimal places (~11 m at the equator, well under a pixel at any zoom
 * these extracts open at, and worth roughly half the byte count).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";

import { ROOT } from "./theme-lib.mjs";

const CACHE = join(ROOT, ".cache/natural-earth");
const OUT = join(ROOT, "playground/public/ground");

/** The mirror. `nvkelso/natural-earth-vector` is Natural Earth's own repository and serves ready
 *  GeoJSON, which skips a shapefile-reading dependency for a build step that runs twice a year. */
const SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson";

/** What each extract may draw from. `admin_1` is the province/state rank — only needed where a story
 *  wants internal edges it does not already have from its own data. */
const SETS = {
  countries110: "ne_110m_admin_0_countries",
  countries50: "ne_50m_admin_0_countries",
  states50: "ne_50m_admin_1_states_provinces",
  lakes110: "ne_110m_lakes",
  lakes50: "ne_50m_lakes",
  rivers50: "ne_50m_rivers_lake_centerlines",
  places110: "ne_110m_populated_places_simple",
  places50: "ne_50m_populated_places_simple",
};

/**
 * The extracts, one per story frame.
 *
 * `bbox` is the FRAME the story opens at, widened by `pad` degrees so the ground continues past every
 * edge — a map whose land stops exactly at the viewport edge reads as a cut-out, which is the defect
 * the whole file exists to fix.
 */
const EXTRACTS = {
  /** The whole planet, for a global choropleth or a global point set. */
  world: { bbox: [-180, -60, 180, 84], pad: 0, countries: "countries110", lakes: "lakes110", places: "places110", maxPlaceRank: 4 },
  /** Mainland Southeast Asia — Thailand and every neighbour that touches it. */
  "southeast-asia": { bbox: [90, 0, 112, 24], pad: 6, countries: "countries50", lakes: "lakes50", rivers: "rivers50", places: "places50", maxPlaceRank: 8 },
  /** The contiguous United States, for a state-level choropleth. */
  conus: {
    bbox: [-125, 24, -66, 50],
    pad: 5,
    countries: "countries50",
    states: "states50",
    lakes: "lakes50",
    rivers: "rivers50",
    places: "places50",
    maxPlaceRank: 7,
  },
  /** The New York metropolitan area, for a metro-scale density or point story. */
  "new-york": {
    bbox: [-74.6, 40.3, -73.3, 41.2],
    pad: 0.6,
    countries: "countries50",
    states: "states50",
    lakes: "lakes50",
    rivers: "rivers50",
    places: "places50",
    maxPlaceRank: 10,
  },
  /** Western and central Europe. */
  europe: { bbox: [-11, 35, 32, 61], pad: 4, countries: "countries50", lakes: "lakes50", rivers: "rivers50", places: "places50", maxPlaceRank: 7 },
};

/** Coordinate precision, in decimal places. 4 dp is ~11 m at the equator — far under a pixel at any
 *  zoom these extracts open at, and worth roughly half the byte count. */
const PRECISION = 4;

async function download(name) {
  const file = join(CACHE, `${name}.geojson`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  mkdirSync(CACHE, { recursive: true });
  const url = `${SOURCE}/${name}.geojson`;
  process.stdout.write(`  ↓ ${name}… `);
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`\n✖ ${url} → ${response.status}`);
    process.exit(1);
  }
  const text = await response.text();
  writeFileSync(file, text);
  console.log(`${(text.length / 1024 / 1024).toFixed(1)} MB`);
  return JSON.parse(text);
}

/** Every coordinate of a geometry, walked without allocating a flat array of the whole thing. */
function eachPosition(geometry, visit) {
  const walk = (node) => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === "number") {
      visit(node);
      return;
    }
    for (const child of node) walk(child);
  };
  walk(geometry?.coordinates);
}

function bboxOf(feature) {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  eachPosition(feature.geometry, ([lng, lat]) => {
    if (lng < west) west = lng;
    if (lng > east) east = lng;
    if (lat < south) south = lat;
    if (lat > north) north = lat;
  });
  return [west, south, east, north];
}

const intersects = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

/** Round in place. The geometry is ours — it was parsed from a cache file this script owns — so a
 *  copy would double peak memory on a 100 MB source for nothing. */
function round(geometry) {
  const factor = 10 ** PRECISION;
  eachPosition(geometry, (position) => {
    position[0] = Math.round(position[0] * factor) / factor;
    position[1] = Math.round(position[1] * factor) / factor;
    // Natural Earth carries an elevation on some line geometries; nothing here draws in 3D.
    if (position.length > 2) position.length = 2;
  });
  return geometry;
}

/**
 * Sutherland–Hodgman: a polygon ring clipped to a rectangle, one edge at a time.
 *
 * The classic algorithm, and it is the right one here because the clip region is a rectangle and the
 * output must stay a closed ring the renderer can fill. Clipping against each of the four half-planes
 * in turn keeps that property; the cost is that a concave ring touching the rectangle twice comes back
 * joined along the boundary, which is invisible when the boundary is outside the frame — see `pad`.
 */
function clipRing(ring, [west, south, east, north]) {
  const edges = [
    { inside: (p) => p[0] >= west, at: (a, b) => [west, lerpY(a, b, west)] },
    { inside: (p) => p[0] <= east, at: (a, b) => [east, lerpY(a, b, east)] },
    { inside: (p) => p[1] >= south, at: (a, b) => [lerpX(a, b, south), south] },
    { inside: (p) => p[1] <= north, at: (a, b) => [lerpX(a, b, north), north] },
  ];
  let output = ring;
  for (const edge of edges) {
    const input = output;
    output = [];
    for (const [i, current] of input.entries()) {
      const previous = input[(i + input.length - 1) % input.length];
      const currentIn = edge.inside(current);
      if (edge.inside(previous) !== currentIn) output.push(edge.at(previous, current));
      if (currentIn) output.push(current);
    }
    if (output.length === 0) return undefined;
  }
  // Closed, because a fill ring must be — the algorithm returns an implicit loop.
  if (output.length < 3) return undefined;
  const first = output[0];
  const last = output.at(-1);
  if (first[0] !== last[0] || first[1] !== last[1]) output.push([first[0], first[1]]);
  return output;
}

const lerpY = (a, b, x) => (b[0] === a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]));
const lerpX = (a, b, y) => (b[1] === a[1] ? a[0] : a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]));

/** A LineString clipped to the rectangle, as the list of pieces that survive. A river leaving and
 *  re-entering the frame is two lines, not one line with a chord across the map. */
function clipLine(line, frame) {
  const [west, south, east, north] = frame;
  const inside = (p) => p[0] >= west && p[0] <= east && p[1] >= south && p[1] <= north;
  const pieces = [];
  let piece = [];
  for (const point of line) {
    if (inside(point)) piece.push(point);
    else if (piece.length > 1) {
      pieces.push(piece);
      piece = [];
    } else piece = [];
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces;
}

/** Clip a geometry to the frame, dropping it entirely when nothing survives. */
function clipGeometry(geometry, frame) {
  const rings = (polygon) => polygon.map((ring) => clipRing(ring, frame)).filter(Boolean);
  switch (geometry.type) {
    case "Polygon": {
      const out = rings(geometry.coordinates);
      return out.length > 0 ? { type: "Polygon", coordinates: out } : undefined;
    }
    case "MultiPolygon": {
      const out = geometry.coordinates.map((polygon) => rings(polygon)).filter((polygon) => polygon.length > 0);
      return out.length > 0 ? { type: "MultiPolygon", coordinates: out } : undefined;
    }
    case "LineString": {
      const out = clipLine(geometry.coordinates, frame);
      if (out.length === 0) return undefined;
      return out.length === 1 ? { type: "LineString", coordinates: out[0] } : { type: "MultiLineString", coordinates: out };
    }
    case "MultiLineString": {
      const out = geometry.coordinates.flatMap((line) => clipLine(line, frame));
      return out.length > 0 ? { type: "MultiLineString", coordinates: out } : undefined;
    }
    default: {
      // A Point either is in the frame or is not; the bbox test above already decided.
      return geometry;
    }
  }
}

/**
 * Cut a collection to the frame.
 *
 * The bbox test is the cheap rejection; the clip is what keeps the payload honest. Without it a
 * `conus` extract pulls in the WHOLE of Canada because its bounding box overlaps — 1.1 MB for a
 * frame that shows a sliver of Ontario. Clipping is what takes that to a tenth.
 */
function cut(collection, frame, properties) {
  const features = [];
  for (const feature of collection.features) {
    if (!feature.geometry) continue;
    if (!intersects(bboxOf(feature), frame)) continue;
    const geometry = clipGeometry(round(feature.geometry), frame);
    if (!geometry) continue;
    features.push({ type: "Feature", properties: properties(feature.properties ?? {}), geometry });
  }
  return { type: "FeatureCollection", features };
}

/** A country/state/lake name, in whatever Natural Earth calls it. `name` is the property the map's
 *  own label expression reads (`glyphs.ts`), so the translation happens here rather than there. */
const nameOf = (p) => String(p.NAME_EN ?? p.NAME ?? p.ADMIN ?? p.name ?? "");

/**
 * A populated place's RANK, in the house's own 0-is-most-important convention.
 *
 * Natural Earth ships `SCALERANK` (0–10, ascending, already exactly that convention) and marks
 * capitals in `FEATURECLA` as `"Admin-0 capital"`. Translating both here is what lets the component
 * stay ignorant of any provider's schema — it reads `rank` and `capital` and nothing else.
 */
const placeProps = (p) => ({
  name: nameOf(p),
  rank: Number(p.SCALERANK ?? p.scalerank ?? 5),
  capital: String(p.FEATURECLA ?? p.featurecla ?? "").startsWith("Admin-0 capital"),
});

async function main() {
  const loaded = new Map();
  const load = async (key) => {
    if (!loaded.has(key)) loaded.set(key, await download(SETS[key]));
    return loaded.get(key);
  };

  const summary = [];
  for (const [name, config] of Object.entries(EXTRACTS)) {
    const [w, s, e, n] = config.bbox;
    const frame = [w - config.pad, s - config.pad, e + config.pad, n + config.pad];
    const dir = join(OUT, name);
    mkdirSync(dir, { recursive: true });

    const strata = {};
    strata.land = cut(await load(config.countries), frame, (p) => ({ name: nameOf(p) }));
    // The SAME collection as `land`, drawn again as lines: a dissolved landmass has no internal
    // edges, so without this a continent is one shape and nothing says where a country ends.
    strata.borders = strata.land;
    if (config.states) strata.boundaries = cut(await load(config.states), frame, (p) => ({ name: nameOf(p) }));
    if (config.lakes) strata.water = cut(await load(config.lakes), frame, (p) => ({ name: nameOf(p) }));
    if (config.rivers) strata.rivers = cut(await load(config.rivers), frame, () => ({}));
    if (config.places) {
      const all = cut(await load(config.places), frame, placeProps);
      // Thinned HERE as well as by the style's zoom filter: shipping 7,000 place names to draw 40 is
      // a payload cost the filter cannot refund.
      strata.places = { type: "FeatureCollection", features: all.features.filter((f) => f.properties.rank <= config.maxPlaceRank) };
    }

    let total = 0;
    for (const [stratum, collection] of Object.entries(strata)) {
      // `borders` is `land` under a second name — one file, referenced twice by the loader.
      if (stratum === "borders") continue;
      const file = join(dir, `${stratum}.json`);
      mkdirSync(dirname(file), { recursive: true });
      const text = JSON.stringify(collection);
      writeFileSync(file, text);
      total += text.length;
    }
    summary.push({ name, ...Object.fromEntries(Object.entries(strata).map(([k, v]) => [k, v.features.length])), size: `${(total / 1024).toFixed(0)} kB` });
  }

  console.table(summary);
  console.log(`✓ wrote ${Object.keys(EXTRACTS).length} ground extracts to playground/public/ground/`);
  console.log("  Natural Earth — public domain. Credited in THIRD-PARTY-NOTICES.md anyway.");
}

await main();
