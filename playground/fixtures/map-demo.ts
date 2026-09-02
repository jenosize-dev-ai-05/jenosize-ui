/**
 * Fixtures for the `data-map` showcase — **all generated, all seeded, none downloaded.**
 *
 * Four properties every one of them has, and each is a gate requirement rather than a preference:
 *
 * 1. **Seeded from a key, never `Math.random()`.** The pixel gate screenshots this page in both
 *    themes; a random figure changes the legend's break labels on every run. The hash is FNV-1a plus
 *    an xorshift finaliser, and the finaliser is the load-bearing half — the naive `h * 31 + c`
 *    collapses over short numeric keys, which is how twenty provinces once rendered as one flat band.
 * 2. **Skewed, because real data is.** A squared hash puts most areas low and a few high, which is
 *    the shape that makes `quantile` visibly beat equal-interval and makes a cluster ladder mean
 *    something.
 * 3. **No network.** Everything here is computed in the module. The only fetch on the page is the
 *    committed geometry under `playground/public/geo`, which is the same one the drill-down uses.
 * 4. **Bounded to Thailand's real box**, so a generated point set and the real province geometry
 *    frame together rather than one of them sitting in the Andaman Sea.
 */

/** Thailand's bounding box, `[west, south, east, north]`. Points are generated inside it. */
export const TH_BOX = [97.35, 5.6, 105.65, 20.47] as const;

/** FNV-1a ＋ xorshift. See property 1 in the header for why the finaliser is not optional. */
function seeded(key: string): number {
  let hash = 0x81_1c_9d_c5;
  for (let i = 0; i < key.length; i++) {
    hash = (hash ^ (key.codePointAt(i) ?? 0)) >>> 0;
    hash = Math.imul(hash, 0x01_00_01_93) >>> 0;
  }
  hash = (hash ^ (hash >>> 15)) >>> 0;
  hash = Math.imul(hash, 0x25_45_f4_91) >>> 0;
  hash = (hash ^ (hash >>> 13)) >>> 0;
  return hash / 2 ** 32;
}

/* ── F1 · the retail network ─────────────────────────────────────────────────────────────────── */

export interface Store {
  readonly storeId: string;
  readonly name: string;
  readonly lng: number;
  readonly lat: number;
  /** Monthly revenue, THB. */
  readonly revenue: number;
  /** Orders in the last week — what the density story weights by. */
  readonly orders: number;
  readonly status: "open" | "refit" | "closing";
}

/**
 * A retail network, at real Thai scale.
 *
 * R3 T7: CP All alone runs **15,430 stores**, and the shipped map's dev-warn fired at 500 — a
 * threshold nobody measured, thirty times under the commonest request in the domain. Twelve thousand
 * is enough to prove the WebGL path carries it and small enough that the module stays a few hundred
 * kB of numbers.
 *
 * Clustered around six seeds rather than uniform: a uniform scatter has no cluster structure, so a
 * cluster ladder looks like noise and the story it is telling is invisible.
 */
const CITY_SEEDS: readonly (readonly [number, number, number])[] = [
  [100.52, 13.75, 0.45], // Bangkok
  [98.99, 18.79, 0.12], // Chiang Mai
  [102.83, 16.44, 0.12], // Khon Kaen
  [100.89, 12.93, 0.11], // Chonburi
  [98.39, 7.89, 0.1], // Phuket
  [100.28, 6.99, 0.1], // Hat Yai
];

/** Cumulative weights, so the network is dense where Thailand actually is. */
function pickSeed(pick: number): readonly [number, number, number] {
  let cumulative = 0;
  for (const candidate of CITY_SEEDS) {
    cumulative += candidate[2];
    if (pick <= cumulative) return candidate;
  }
  return CITY_SEEDS[0] ?? [100.52, 13.75, 1];
}

/** σ, in degrees — ~60 km. The spread the density surface needs; see `boundedRadius`. */
const STORE_SIGMA = 0.55;

/** How far a store may land from its city, in σ. 2σ is ~120 km: a province away, not a country away. */
const STORE_MAX_SIGMA = 2;

/**
 * A Gaussian radius that never exceeds `STORE_MAX_SIGMA` — by REJECTION, not by clamping.
 *
 * The uncapped tail reached 4σ (~240 km) and put stores in Myanmar, in Laos and in the Andaman Sea;
 * the showcase's own kitchen sink shipped cluster bubbles over open water. Clamping the COORDINATE to
 * the country bbox cannot fix that — a bbox is a rectangle and Thailand is not, so the clamp only
 * stops a point leaving the rectangle it was already wrong inside.
 *
 * Clamping the RADIUS was tried and is worse in a way that is obvious on screen: every tail point
 * piles up at exactly 2σ, so the heatmap story renders a disc with a hard geometric rim — a density
 * surface with a drawn edge reads as fake in a way a few offshore pins never did. Re-drawing from a
 * fresh hash keeps the Gaussian's shape inside the cap and leaves no pile-up (three attempts put the
 * residue at ~0.01%).
 *
 * Still an approximation rather than a point-in-polygon test: the geometry lives in
 * `playground/public/geo/*.json` and is fetched at runtime, so a fixture at module scope cannot reach
 * it. What is left is the coast near Phuket and Hat Yai, where 120 km from the town centre is
 * genuinely sometimes water.
 */
function boundedRadius(key: string, u: number): number {
  const sigmasFrom = (uniform: number) => Math.sqrt(-2 * Math.log(Math.max(1e-6, uniform)));
  let draw = sigmasFrom(u);
  for (let attempt = 1; draw > STORE_MAX_SIGMA && attempt <= 3; attempt++) {
    draw = sigmasFrom(seeded(`${key}:u${attempt}`));
  }
  return Math.min(draw, STORE_MAX_SIGMA) * STORE_SIGMA;
}

export function thaiStores(count = 12_000): readonly Store[] {
  const stores: Store[] = [];
  for (let i = 0; i < count; i++) {
    const key = `store-${i}`;
    const seed = pickSeed(seeded(`${key}:city`));
    // A Box–Muller-ish spread from two independent hashes: a uniform square around each seed would
    // read as six rectangles, which is exactly what a reader notices as fake.
    const u = Math.max(1e-6, seeded(`${key}:u`));
    const v = seeded(`${key}:v`);
    // Bounded so the Gaussian tail cannot leave the country — see `boundedRadius`.
    const radius = boundedRadius(key, u);
    const lng = seed[0] + radius * Math.cos(2 * Math.PI * v);
    const lat = seed[1] + radius * Math.sin(2 * Math.PI * v) * 0.8;
    const t = seeded(`${key}:rev`);
    const s = seeded(`${key}:status`);
    stores.push({
      storeId: key,
      name: `Store ${String(i + 1).padStart(5, "0")}`,
      lng: clamp(lng, TH_BOX[0], TH_BOX[2]),
      lat: clamp(lat, TH_BOX[1], TH_BOX[3]),
      revenue: Math.round(t * t * 4_200_000 + 180_000),
      orders: Math.round(seeded(`${key}:ord`) ** 2 * 900 + 10),
      status: s < 0.86 ? "open" : s < 0.95 ? "refit" : "closing",
    });
  }
  return stores;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/* ── F2 · thirty-six months ──────────────────────────────────────────────────────────────────── */

export interface MonthlySale {
  readonly code: string;
  readonly month: string;
  readonly baht: number;
}

/** Already-formatted display labels ＋ an opaque key. **The map never parses a date** — formatting
 *  owns locale, zone and era, and those belong to the app. */
export interface MonthFrame {
  readonly key: string;
  readonly label: string;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export function monthFrames(count = 36): readonly MonthFrame[] {
  const frames: MonthFrame[] = [];
  for (let i = 0; i < count; i++) {
    const year = 2023 + Math.floor(i / 12);
    const month = i % 12;
    frames.push({ key: `${year}-${String(month + 1).padStart(2, "0")}`, label: `${MONTH_NAMES[month]} ${year}` });
  }
  return frames;
}

/**
 * A value per area per month, with a **trend and a seasonal wave** rather than independent noise.
 *
 * Independent noise per frame is what makes a time choropleth look like static: nothing moves in a
 * direction, so pressing play conveys no information at all. A per-area trend plus a shared seasonal
 * term is the minimum structure a reader can actually see moving.
 */
export function monthlySales(codes: readonly string[], frames: readonly MonthFrame[]): readonly MonthlySale[] {
  const rows: MonthlySale[] = [];
  for (const code of codes) {
    const base = seeded(code) ** 2 * 9_800_000 + 120_000;
    // Some areas grow, some shrink — a map where everything rises together says only "time passed".
    const trend = (seeded(`${code}:trend`) - 0.45) * 0.04;
    for (const [i, frame] of frames.entries()) {
      const season = 1 + 0.18 * Math.sin((i / 12) * 2 * Math.PI + seeded(`${code}:phase`) * 6);
      rows.push({ code, month: frame.key, baht: Math.round(base * (1 + trend * i) * season) });
    }
  }
  return rows;
}

/* ── F3 · the fleet ──────────────────────────────────────────────────────────────────────────── */

export interface Trace {
  readonly vehicleId: string;
  readonly driver: string;
  readonly path: readonly (readonly [number, number])[];
  readonly status: "moving" | "stopped" | "late";
}

/**
 * Six delivery traces, each a walk from one city seed toward another.
 *
 * A random walk rather than a straight line, because a straight line between two points is a
 * `LineString` with two coordinates and proves nothing about how a route renders — the casing, the
 * dash phase and the direction arrows only show their behaviour on a path with corners.
 */
export function fleetTraces(): readonly Trace[] {
  const traces: Trace[] = [];
  for (let i = 0; i < 6; i++) {
    const from = CITY_SEEDS[i % CITY_SEEDS.length]!;
    const to = CITY_SEEDS[(i + 2) % CITY_SEEDS.length]!;
    const steps = 24;
    const path: (readonly [number, number])[] = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const wobble = (seeded(`trace-${i}-${s}`) - 0.5) * 0.35 * Math.sin(t * Math.PI);
      path.push([from[0] + (to[0] - from[0]) * t + wobble, from[1] + (to[1] - from[1]) * t + wobble * 0.7]);
    }
    const s = seeded(`trace-${i}:status`);
    traces.push({
      vehicleId: `veh-${i + 1}`,
      driver: `Driver ${i + 1}`,
      path,
      status: s < 0.6 ? "moving" : s < 0.85 ? "stopped" : "late",
    });
  }
  return traces;
}

/* ── F5 · the correctness fixtures ───────────────────────────────────────────────────────────── */

export interface CensusRow {
  readonly code: string;
  readonly cases: number;
  readonly population: number;
  readonly winner: "green" | "blue" | "orange";
  /** Year-on-year change, as a percentage. Signed on purpose — this is the diverging story. */
  readonly changePct: number;
}

/**
 * The rows that make the **cartographic ethic** stories possible.
 *
 * `cases` ＋ `population` is R6's #5 anti-pattern in fixture form: a choropleth of raw counts draws a
 * population map every time, and the only way to show that is to paint the same data both ways side
 * by side. `changePct` is the diverging one — a delta on a sequential ramp is unreadable, and you
 * cannot demonstrate that with data that is all positive.
 */
export function censusRows(codes: readonly string[]): readonly CensusRow[] {
  return codes.map((code) => {
    const p = seeded(`${code}:pop`);
    const c = seeded(`${code}:cases`);
    const w = seeded(`${code}:win`);
    // Population is heavy-tailed and cases track it LOOSELY — which is exactly what makes the raw
    // map look like a population map and the per-capita map look like something else entirely.
    const population = Math.round(p ** 2 * 5_400_000 + 180_000);
    return {
      code,
      cases: Math.round(population * (0.002 + c * 0.006)),
      population,
      winner: w < 0.42 ? "green" : w < 0.78 ? "blue" : "orange",
      changePct: Math.round((seeded(`${code}:chg`) - 0.48) * 84 * 10) / 10,
    };
  });
}

/* ── F4 · the warehouse ──────────────────────────────────────────────────────────────────────── */

/**
 * The floor plan's corner box.
 *
 * **The honest caveat, with a number.** MapLibre is Mercator-only, so a floor plan is mapped into a
 * small lat/lng box. Across a 0.008° tall box at 13.74°N the north–south scale varies by
 * `tan(lat) × Δlat_rad ≈ 0.2447 × 1.4e-4 ≈ 0.0034%` — under **0.04px on a 1,000px image**. The
 * distortion is genuinely negligible; what matters is the ASPECT, because a `Δlng × Δlat` box renders
 * with its height stretched by `1 / cos(lat)`, so the corners must be computed from the image's
 * aspect rather than guessed. `warehouseCorners` below does that.
 */
export const WAREHOUSE_CENTER = [100.505, 13.746] as const;

export interface Corners {
  readonly topLeft: readonly [number, number];
  readonly topRight: readonly [number, number];
  readonly bottomRight: readonly [number, number];
  readonly bottomLeft: readonly [number, number];
}

/** Corners for an image of a given aspect, centred on a point and `widthDegrees` wide. The height is
 *  divided by `cos(lat)` so the image is not stretched — see `WAREHOUSE_CENTER`. */
export function warehouseCorners(widthDegrees = 0.012, aspect = 1.6): Corners {
  const [lng, lat] = WAREHOUSE_CENTER;
  const halfW = widthDegrees / 2;
  const halfH = (widthDegrees / aspect / 2) * Math.cos((lat * Math.PI) / 180);
  return {
    topLeft: [lng - halfW, lat + halfH],
    topRight: [lng + halfW, lat + halfH],
    bottomRight: [lng + halfW, lat - halfH],
    bottomLeft: [lng - halfW, lat - halfH],
  };
}

export interface StorageBin {
  readonly binId: string;
  readonly aisle: string;
  readonly lng: number;
  readonly lat: number;
  readonly picks: number;
  readonly fill: "empty" | "part" | "full";
}

/** Bins laid out on the floor plan's own grid — six aisles of ten, inside the image box. */
export function warehouseBins(): readonly StorageBin[] {
  const corners = warehouseCorners();
  const bins: StorageBin[] = [];
  const west = corners.bottomLeft[0];
  const east = corners.bottomRight[0];
  const south = corners.bottomLeft[1];
  const north = corners.topLeft[1];
  for (let aisle = 0; aisle < 6; aisle++) {
    for (let bay = 0; bay < 10; bay++) {
      const key = `A${aisle + 1}-${String(bay + 1).padStart(2, "0")}`;
      const f = seeded(`${key}:fill`);
      bins.push({
        binId: key,
        aisle: `Aisle ${aisle + 1}`,
        lng: west + ((east - west) * (bay + 1)) / 11,
        lat: south + ((north - south) * (aisle + 1)) / 7,
        picks: Math.round(seeded(`${key}:picks`) ** 2 * 420 + 4),
        fill: f < 0.3 ? "empty" : f < 0.75 ? "part" : "full",
      });
    }
  }
  return bins;
}

/* ── delivery zones, for the `areas` story ───────────────────────────────────────────────────── */

/** A circle in lng/lat, `steps` points around a centre. Ten lines, and deliberately NOT `@turf/buffer`
 *  — that one function alone is **66 kB gzip**, 71% of a twelve-function set. */
export function circleAround(center: readonly [number, number], radiusDegrees: number, steps = 48): (readonly [number, number])[] {
  const ring: (readonly [number, number])[] = [];
  const stretch = 1 / Math.cos((center[1] * Math.PI) / 180);
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    ring.push([center[0] + Math.cos(angle) * radiusDegrees * stretch, center[1] + Math.sin(angle) * radiusDegrees]);
  }
  return ring;
}

/** Catchment zones around the six city seeds — the `areas` layer's fixture. */
export function deliveryZones(): {
  type: "FeatureCollection";
  features: { type: "Feature"; id: string; geometry: unknown; properties: Record<string, unknown> }[];
} {
  return {
    type: "FeatureCollection",
    features: CITY_SEEDS.map((seed, i) => ({
      type: "Feature" as const,
      id: `zone-${i}`,
      geometry: { type: "Polygon", coordinates: [circleAround([seed[0], seed[1]], 0.55 + seed[2])] },
      properties: {
        name: ["Bangkok metro", "Chiang Mai", "Khon Kaen", "Eastern seaboard", "Phuket", "Hat Yai"][i] ?? `Zone ${i}`,
        sla: seeded(`zone-${i}`) < 0.6 ? "same-day" : "next-day",
      },
    })),
  };
}
