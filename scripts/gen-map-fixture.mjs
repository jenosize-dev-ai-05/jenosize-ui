#!/usr/bin/env node
/**
 * The MAP DEMO's geometry generator — `pnpm gen:map-fixture`.
 *
 * It writes `playground/public/geo/**` (the four drill levels the map page loads) and
 * `playground/fixtures/th-codes.generated.ts` (codes only, no geometry). Both are DEMO assets:
 * `package.json`'s `files` never packs `playground/`, so the library still ships **zero bytes of
 * geometry**, which is the whole reason `<ChoroplethMap>` takes `load` as a prop.
 *
 * ## Source
 *
 * The three Thai administrative GeoJSON files Jenosize already ships in production —
 * `lpp/web/public/static/geojson/` (byte-identical copies live in `ss/web/…`):
 *
 *   thailand-provinces.json      77 features    28,109 points   1.6 MB
 *   thailand-districts.json     928 features    71,650 points   4.6 MB
 *   thailand-subdistricts.json 7367 features   169,622 points    11 MB
 *
 * Properties carry TIS-1099 codes (`pro_code`/`amp_code`/`tam_code`), Thai AND English names, and
 * `reg_royin` — the six official regions. **Upstream licence is unverified**, and the output IS
 * redistributed — not by npm (`files` never packs `playground/`) but by GitHub Pages, because this
 * directory is Vite's publicDir and `ci.yml` deploys `build:play` on every `main` push. Full statement
 * in the header of `playground/fixtures/thailand.ts` § Provenance; clear it before the next push.
 *
 * This REPLACES a Natural Earth `ne_10m_admin_1` fixture that was broken three ways: regions were an
 * un-dissolved MultiPolygon of their provinces (so the one `line` layer painted every internal
 * seam), each ring was Douglas–Peucker'd INDEPENDENTLY (so shared borders diverged into slivers —
 * 103 of 1,099 region edges), and the two levels used different tolerances (so the coastline changed
 * SHAPE on drill).
 *
 * ## What this does to it
 *
 * - **Rounds to 5 dp (~1 m) and simplifies NOTHING.** Rounding is per-coordinate and deterministic,
 *   so a border shared by two features stays byte-identical and a sliver cannot exist. 69% of the
 *   source's province edges are already shared vertex-for-vertex, which is what makes that true.
 * - **Dissolves the six regions** from their member provinces by directed-edge cancellation: an edge
 *   whose exact reverse also exists is an internal border, so both are dropped; the survivors stitch
 *   into the region's real outline. Checked by AREA CONSERVATION — a surviving internal edge or an
 *   invented sliver moves the total, and the check fails the build.
 * - Keeps only the props the demo reads (`code`/`name`/`nameLocal`/`parent`/`bbox`) and adds a bbox
 *   per feature and per collection (the drill's `fitBounds` restores the parent's on the way back).
 * - Normalises winding to RFC 7946 (exterior CCW, holes CW).
 *
 * There is deliberately **no gate** keeping the output fresh: it is a fixture, and its source lives
 * in another repo on the author's machine.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as prettier from "prettier";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "playground", "public", "geo");
const CODES_FILE = join(ROOT, "playground", "fixtures", "th-codes.generated.ts");

const argSrc = process.argv.find((a) => a.startsWith("--src="))?.slice("--src=".length);
const SRC = resolve(ROOT, argSrc ?? "../lpp/web/public/static/geojson");

/** Coordinate precision. 5 dp is ~1 m — finer than the source's own survey accuracy, so this is a
 *  byte saving and not a simplification. Applied BEFORE the dissolve, so both sides of a shared
 *  border round to the same number. */
const DP = 5;

/** `reg_royin` → our region code + Thai name. NOT `reg_nesdb`, which splits the north in two and
 *  ships an upstream typo (`LowwerNorth`). */
const REGIONS = {
  North: { code: "TH-N", nameLocal: "ภาคเหนือ" },
  Northeast: { code: "TH-NE", nameLocal: "ภาคตะวันออกเฉียงเหนือ" },
  Central: { code: "TH-C", nameLocal: "ภาคกลาง" },
  East: { code: "TH-E", nameLocal: "ภาคตะวันออก" },
  West: { code: "TH-W", nameLocal: "ภาคตะวันตก" },
  South: { code: "TH-S", nameLocal: "ภาคใต้" },
};

const fail = (message) => {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
};

const read = (file) => {
  try {
    return JSON.parse(readFileSync(join(SRC, file), "utf8"));
  } catch (error) {
    fail(
      `cannot read ${join(SRC, file)}\n\n` +
        `  This fixture is generated from the three Thai admin GeoJSON files that lpp and ss ship:\n` +
        `    <lpp|ss>/web/public/static/geojson/thailand-{provinces,districts,subdistricts}.json\n\n` +
        `  Point at them with:  pnpm gen:map-fixture --src=../lpp/web/public/static/geojson\n\n` +
        `  (${error.message})`
    );
  }
};

/* ── geometry helpers ──────────────────────────────────────────────────────────────────────────── */

const round = (n) => Number(n.toFixed(DP));
const key = (p) => `${p[0]},${p[1]}`;
/** Shoelace. Positive ⇒ counter-clockwise, which RFC 7946 wants for an exterior ring. */
const signedArea = (ring) => {
  let sum = 0;
  for (let i = 0; i + 1 < ring.length; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return sum / 2;
};

/** Round, drop consecutive duplicates, re-close. `null` when rounding left fewer than 3 distinct
 *  points — a ring that small is a rounding artefact, not a place. */
function cleanRing(ring) {
  const out = [];
  for (const point of ring) {
    const rounded = [round(point[0]), round(point[1])];
    if (!out.length || key(out.at(-1)) !== key(rounded)) out.push(rounded);
  }
  while (out.length > 1 && key(out[0]) === key(out.at(-1))) out.pop();
  return out.length >= 3 ? [...out, out[0]] : null;
}

/** Every polygon of a geometry as `[ring…]`, cleaned. */
function polygonsOf(geometry) {
  const raw = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return raw.map((polygon) => polygon.map(cleanRing).filter(Boolean)).filter((polygon) => polygon.length);
}

/** RFC 7946 winding: exterior CCW, holes CW. */
const wind = (ring, ccw) => (signedArea(ring) > 0 === ccw ? ring : [...ring].reverse());
const orient = (polygon) => polygon.map((ring, index) => wind(ring, index === 0));

function bboxOf(polygons) {
  let west = Infinity,
    south = Infinity,
    east = -Infinity,
    north = -Infinity;
  for (const polygon of polygons)
    for (const point of polygon[0]) {
      if (point[0] < west) west = point[0];
      if (point[0] > east) east = point[0];
      if (point[1] < south) south = point[1];
      if (point[1] > north) north = point[1];
    }
  return [west, south, east, north];
}

const collectionBbox = (features) => {
  const boxes = features.map((f) => f.properties.bbox);
  return [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
};

/** A ring's own area, holes subtracted by the caller's winding. */
const polygonArea = (polygon) => polygon.reduce((sum, ring, index) => sum + (index === 0 ? Math.abs(signedArea(ring)) : -Math.abs(signedArea(ring))), 0);

/* ── the dissolve ──────────────────────────────────────────────────────────────────────────────── */

/** Ray-cast, majority-voted over a few vertices so a shared node cannot flip the answer. */
function ringInside(inner, outer) {
  let votes = 0;
  const samples = [0, Math.floor(inner.length / 4), Math.floor(inner.length / 2), Math.floor((3 * inner.length) / 4)];
  for (const index of samples) {
    const [x, y] = inner[index % inner.length];
    let hit = false;
    for (let i = 0, j = outer.length - 2; i < outer.length - 1; j = i++) {
      const [xi, yi] = outer[i];
      const [xj, yj] = outer[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    if (hit) votes++;
  }
  return votes > samples.length / 2;
}

/**
 * The union of `polygons` (each `[ring…]`) as a MultiPolygon's coordinate array.
 *
 * Directed-edge cancellation, which is exact rather than approximate BECAUSE the source is
 * topologically clean: neighbours share a border vertex-for-vertex, so the two traversals of it are
 * exact reverses and both drop out. Where they are not, the edge survives and the area check below
 * reports it — the one thing a silent dissolve must never do.
 */
function dissolve(polygons, label) {
  const remaining = new Map(); // "a|b" → count, directed
  for (const polygon of polygons)
    for (const ring of polygon)
      for (let i = 0; i + 1 < ring.length; i++) {
        const from = key(ring[i]);
        const to = key(ring[i + 1]);
        const reverse = `${to}|${from}`;
        const count = remaining.get(reverse) ?? 0;
        if (count) {
          if (count === 1) remaining.delete(reverse);
          else remaining.set(reverse, count - 1);
        } else {
          const forward = `${from}|${to}`;
          remaining.set(forward, (remaining.get(forward) ?? 0) + 1);
        }
      }

  /** node → outgoing nodes. */
  const next = new Map();
  for (const [edge, count] of remaining) {
    const [from, to] = edge.split("|");
    if (!next.has(from)) next.set(from, []);
    for (let i = 0; i < count; i++) next.get(from).push(to);
  }

  const num = (node) => node.split(",").map(Number);
  const angle = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]);
  const rings = [];
  while (next.size) {
    const [start] = next.keys();
    let current = start;
    let previous = null;
    const ring = [num(start)];
    for (;;) {
      const outgoing = next.get(current);
      if (!outgoing?.length) fail(`dissolve(${label}): the boundary walk dead-ended at ${current} — the source is not topologically clean here`);
      let pick = 0;
      if (outgoing.length > 1 && previous) {
        // At a node where three or more boundaries meet, take the sharpest right turn. Any other
        // choice can splice two disjoint rings into one self-touching ring.
        const back = angle(num(current), num(previous));
        let best = -Infinity;
        outgoing.forEach((candidate, index) => {
          let turn = back - angle(num(current), candidate);
          while (turn <= 0) turn += 2 * Math.PI;
          while (turn > 2 * Math.PI) turn -= 2 * Math.PI;
          if (turn > best) {
            best = turn;
            pick = index;
          }
        });
      }
      const chosen = outgoing.splice(pick, 1)[0];
      if (!outgoing.length) next.delete(current);
      ring.push(num(chosen));
      previous = current;
      current = chosen;
      if (current === start) break;
    }
    if (ring.length >= 4) rings.push(ring);
  }

  // Nest: a ring contained in an odd number of others is a hole, and belongs to the smallest ring
  // containing it. Handles arbitrary depth (an island in a lake) rather than assuming two levels.
  const sorted = rings.map((ring, index) => ({ ring, index, area: Math.abs(signedArea(ring)) })).sort((a, b) => b.area - a.area);
  const parents = sorted.map(({ ring }, i) => {
    for (let j = i - 1; j >= 0; j--) if (ringInside(ring, sorted[j].ring)) return j;
    return -1;
  });
  const depth = sorted.map((_, i) => {
    let d = 0;
    for (let p = parents[i]; p !== -1; p = parents[p]) d++;
    return d;
  });

  const result = [];
  const slotOf = new Map();
  sorted.forEach((entry, i) => {
    if (depth[i] % 2 === 0) {
      slotOf.set(i, result.length);
      result.push([wind(entry.ring, true)]);
    } else {
      const slot = slotOf.get(parents[i]);
      if (slot === undefined) fail(`dissolve(${label}): a hole with no exterior ring`);
      result[slot].push(wind(entry.ring, false));
    }
  });

  const before = polygons.reduce((sum, polygon) => sum + polygonArea(polygon), 0);
  const after = result.reduce((sum, polygon) => sum + polygonArea(polygon), 0);
  const drift = Math.abs(after - before) / before;
  if (drift > 1e-5)
    fail(`dissolve(${label}): area drifted ${(drift * 100).toFixed(6)}% (${before} → ${after}) — an internal edge survived, or a sliver was invented`);
  return { coordinates: result, drift, points: rings.reduce((n, r) => n + r.length, 0) };
}

/* ── build ─────────────────────────────────────────────────────────────────────────────────────── */

const provincesSrc = read("thailand-provinces.json");
const districtsSrc = read("thailand-districts.json");
const subdistrictsSrc = read("thailand-subdistricts.json");

/** One output feature. `parent` is the code of the level above, so a demo can group without a join. */
function feature(polygons, { code, name, nameLocal, parent }) {
  const oriented = polygons.map(orient);
  return {
    type: "Feature",
    properties: { code, name, nameLocal, ...(parent ? { parent } : {}), bbox: bboxOf(oriented) },
    geometry: oriented.length === 1 ? { type: "Polygon", coordinates: oriented[0] } : { type: "MultiPolygon", coordinates: oriented },
  };
}

const provinces = provincesSrc.features.map((f) => {
  const region = REGIONS[f.properties.reg_royin];
  if (!region) fail(`unknown reg_royin ${JSON.stringify(f.properties.reg_royin)} on province ${f.properties.pro_th}`);
  return {
    region: region.code,
    feature: feature(polygonsOf(f.geometry), {
      code: String(f.properties.pro_code),
      name: f.properties.pro_en,
      nameLocal: f.properties.pro_th,
      parent: region.code,
    }),
  };
});

const districts = districtsSrc.features.map((f) => ({
  province: String(f.properties.pro_code),
  feature: feature(polygonsOf(f.geometry), {
    code: String(f.properties.amp_code),
    name: f.properties.amp_en,
    nameLocal: f.properties.amp_th,
    parent: String(f.properties.pro_code),
  }),
}));

const subdistricts = subdistrictsSrc.features.map((f) => ({
  district: String(f.properties.amp_code),
  feature: feature(polygonsOf(f.geometry), {
    code: String(f.properties.tam_code),
    name: f.properties.tam_en,
    nameLocal: f.properties.tam_th,
    parent: String(f.properties.amp_code),
  }),
}));

/* Regions: dissolved from the CLEANED province rings, so the outline the country view paints is the
 * same geometry the province view paints — no shape change on drill. */
const regionFeatures = [];
const drifts = [];
for (const [regRoyin, { code, nameLocal }] of Object.entries(REGIONS)) {
  const members = provincesSrc.features.filter((f) => f.properties.reg_royin === regRoyin).flatMap((f) => polygonsOf(f.geometry));
  if (!members.length) fail(`region ${code} has no member provinces`);
  const { coordinates, drift, points } = dissolve(members, code);
  const oriented = coordinates; // dissolve() already wound them
  regionFeatures.push({
    type: "Feature",
    properties: { code, name: regRoyin, nameLocal, bbox: bboxOf(oriented) },
    geometry: oriented.length === 1 ? { type: "Polygon", coordinates: oriented[0] } : { type: "MultiPolygon", coordinates: oriented },
  });
  drifts.push({ code, memberPolygons: members.length, rings: oriented.reduce((n, p) => n + p.length, 0), points, drift });
}

/* ── write ─────────────────────────────────────────────────────────────────────────────────────── */

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const written = [];
function writeCollection(relative, features) {
  const path = join(OUT, relative);
  mkdirSync(dirname(path), { recursive: true });
  const collection = { type: "FeatureCollection", bbox: collectionBbox(features), features };
  const json = JSON.stringify(collection);
  writeFileSync(path, json);
  written.push({ relative, features: features.length, bytes: json.length });
}

const groupBy = (rows, pick) => {
  const map = new Map();
  for (const row of rows) {
    const k = pick(row);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(row.feature);
  }
  return map;
};

writeCollection("region.json", regionFeatures);
const provincesByRegion = groupBy(provinces, (row) => row.region);
for (const [region, features] of provincesByRegion) writeCollection(join("province", `${region}.json`), features);
const districtsByProvince = groupBy(districts, (row) => row.province);
for (const [province, features] of districtsByProvince) writeCollection(join("district", `${province}.json`), features);
const subdistrictsByDistrict = groupBy(subdistricts, (row) => row.district);
for (const [district, features] of subdistrictsByDistrict) writeCollection(join("subdistrict", `${district}.json`), features);

/* Referential integrity: a drill that lands on a level with no file is a 404 the demo cannot recover
 * from, and it is silent until someone clicks that exact row. */
for (const province of provincesByRegion.values())
  for (const f of province) {
    if (!districtsByProvince.has(f.properties.code)) fail(`province ${f.properties.code} (${f.properties.nameLocal}) has no districts`);
  }
for (const district of districtsByProvince.values())
  for (const f of district) {
    if (!subdistrictsByDistrict.has(f.properties.code)) fail(`district ${f.properties.code} (${f.properties.nameLocal}) has no subdistricts`);
  }

/* Codes, DE-DUPLICATED, with anything dropped reported rather than swallowed.
 *
 * The source has exactly one genuine defect and this is where it surfaces: `tam_code` 451504 is
 * carried by TWO different ตำบล in ร้อยเอ็ด — บ้านดู่ (อ.อาจสามารถ) and ชมสะอาด (อ.เมยวดี), whose own
 * `amp_code` says its subdistrict codes should start 4519. Both are real places, so both keep their
 * geometry (they live in different files, so nothing collides when painted); only the CODE LIST is
 * a set, because a duplicate row is what `<ChoroplethMap>` dev-warns about — and it did, which is
 * how this was found. */
const duplicates = [];
const codesOf = (map, level) => {
  const seen = new Set();
  for (const feature of [...map.values()].flat()) {
    const code = feature.properties.code;
    if (seen.has(code)) duplicates.push(`${level} ${code} (${feature.properties.nameLocal})`);
    else seen.add(code);
  }
  return [...seen];
};
const list = (codes) => codes.map((code) => `"${code}"`).join(", ");
const codesSource = `/* GENERATED by \`pnpm gen:map-fixture\` — do not edit.
 *
 * Codes only, no geometry: the demo's seeded \`thaiSales()\` needs every code SYNCHRONOUSLY (a row
 * missing at a level renders that area as "no data"), and the geometry itself is fetched per level
 * from \`playground/public/geo/\`. See \`thailand.ts\` for the provenance of both.
 */

/** The six ราชบัณฑิต regions. */
export const TH_REGION_CODES: readonly string[] = [${list(regionFeatures.map((f) => f.properties.code))}];

/** 77 provinces, by TIS-1099 \`pro_code\`. */
export const TH_PROVINCE_CODES: readonly string[] = [${list(codesOf(provincesByRegion, "province"))}];

/** ${districts.length} districts (อำเภอ), by \`amp_code\`. */
export const TH_DISTRICT_CODES: readonly string[] = [${list(codesOf(districtsByProvince, "district"))}];

/** ${subdistricts.length} subdistricts (ตำบล), by \`tam_code\`. */
export const TH_SUBDISTRICT_CODES: readonly string[] = [${list(codesOf(subdistrictsByDistrict, "subdistrict"))}];

/** Every code at every level — what a demo joining rows across the whole drill needs. */
export const TH_ALL_CODES: readonly string[] = [...TH_REGION_CODES, ...TH_PROVINCE_CODES, ...TH_DISTRICT_CODES, ...TH_SUBDISTRICT_CODES];
`;

/* Format with the repo's own prettier config BEFORE writing, exactly as `gen-icons.mjs` does and for
 * the same reason: raw output would be rewritten by the next `pnpm format`, and `format:check` would
 * then report a freshly generated file as hand-edited. (The geometry itself is in `.prettierignore` —
 * 1,012 minified JSON payloads, where pretty-printing multiplies the bytes and proves nothing.) */
const prettierConfig = await prettier.resolveConfig(join(ROOT, "package.json"));
writeFileSync(CODES_FILE, await prettier.format(codesSource, { ...prettierConfig, filepath: CODES_FILE }));

/* ── report ────────────────────────────────────────────────────────────────────────────────────── */

const pointsOf = (features) =>
  features.reduce((n, f) => {
    const polygons = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    return n + polygons.reduce((m, polygon) => m + polygon.reduce((k, ring) => k + ring.length, 0), 0);
  }, 0);
const mb = (bytes) => `${(bytes / 1e6).toFixed(2)} MB`;

console.log(`\nsource  ${SRC}`);
console.log(`output  playground/public/geo/  +  ${CODES_FILE.replace(`${ROOT}/`, "")}\n`);
console.log("level          files  features   points        bytes");
for (const [level, features, files] of [
  ["region", regionFeatures, 1],
  ["province", [...provincesByRegion.values()].flat(), provincesByRegion.size],
  ["district", [...districtsByProvince.values()].flat(), districtsByProvince.size],
  ["subdistrict", [...subdistrictsByDistrict.values()].flat(), subdistrictsByDistrict.size],
]) {
  const bytes = written
    .filter((w) => (level === "region" ? w.relative === "region.json" : w.relative.startsWith(`${level}/`)))
    .reduce((n, w) => n + w.bytes, 0);
  console.log(
    `${level.padEnd(13)} ${String(files).padStart(5)}  ${String(features.length).padStart(8)}  ${String(pointsOf(features)).padStart(7)}  ${mb(bytes).padStart(11)}`
  );
}
console.log(
  `${"TOTAL".padEnd(13)} ${String(written.length).padStart(5)}  ${String(regionFeatures.length + provinces.length + districts.length + subdistricts.length).padStart(8)}  ${" ".repeat(7)}  ${mb(written.reduce((n, w) => n + w.bytes, 0)).padStart(11)}`
);

console.log("\ndissolve — area must be CONSERVED exactly; anything else means a seam survived");
for (const row of drifts) {
  console.log(
    `  ${row.code.padEnd(6)} ${String(row.memberPolygons).padStart(3)} member polygons → ${String(row.rings).padStart(3)} rings, ${String(row.points).padStart(5)} points, drift ${(row.drift * 100).toFixed(6)}%`
  );
}
if (duplicates.length) {
  console.log(`\nupstream duplicate codes — geometry kept, the code list de-duplicated:\n  ${duplicates.join("\n  ")}`);
}
console.log("");
