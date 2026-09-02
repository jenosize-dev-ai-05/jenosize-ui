/* Thailand administrative geometry — a PLAYGROUND FIXTURE, and the library ships none of it.
 *
 * `00-overview.md` decision 5: the package contains ZERO bytes of geometry. The geometry this page
 * loads lives in `playground/public/geo/`, which `package.json`'s `files: ["dist", …]` never packs,
 * so it is a demo asset and not a shipped one. That distinction is the whole point — a component
 * that TAKES geometry as a prop works for a country nobody here has seen, and one that BUNDLED
 * Thailand would work for exactly one.
 *
 * ## Provenance
 *
 * The three Thai administrative GeoJSON files Jenosize already ships in production —
 * `lpp/web/public/static/geojson/thailand-{provinces,districts,subdistricts}.json` (byte-identical
 * copies live in `ss/web/…`, and lpp serves them per-parent from `src/app/api/districts/[province]`).
 * They carry TIS-1099 codes (`pro_code`/`amp_code`/`tam_code`), Thai AND English names, and
 * `reg_royin` — the six ราชบัณฑิต regions. **The upstream licence of those files is unverified.**
 *
 * **npm ships zero bytes of them, but a public web page serves all of them.** Those are two different
 * facts and only the first one used to be written down here. `package.json`'s `files: ["dist", …]`
 * never packs `playground/`, so the published package genuinely contains no geometry — that part
 * holds. What does not: `vite.config.ts` sets `root: "playground"`, which makes this directory Vite's
 * **publicDir**, so `pnpm build:play` copies all 1,012 files verbatim into `dist-play/` and
 * `.github/workflows/ci.yml`'s `deploy` job uploads that to **GitHub Pages on every `main` push**.
 * Committing the fixture therefore DOES redistribute it, publicly, from there. `pnpm license:check`
 * scopes itself to `src/` vendored families and cannot see this at all, so no gate will ever raise it.
 * **Clear the provenance before the next `main` push** — this is owed now, not "before that changes".
 *
 * Regenerate with **`pnpm gen:map-fixture`** (`--src=<dir>` to point elsewhere). Its header documents
 * the 5-dp rounding, the region dissolve and the area check; there is deliberately no gate keeping
 * the output fresh, because the source lives in another repo.
 *
 * ## Four REAL levels: ภาค → จังหวัด → อำเภอ → ตำบล
 *
 * 8,378 areas — 6 regions, 77 provinces, 928 districts, 7,367 subdistricts — across 1,012 files, one
 * per `(level, parentId)`, so a request is ~7 kB at the deep end rather than an 11 MB download.
 * `09-playground.md` expected to SYNTHESISE a child level; nothing here is invented.
 *
 * _(This REPLACES a Natural Earth `ne_10m_admin_1` fixture, which was broken three ways and looked
 * it: a region was an un-dissolved MultiPolygon of its member provinces, so the one `line` layer
 * painted every internal seam; each ring was Douglas–Peucker'd INDEPENDENTLY, so shared borders
 * diverged into slivers — 103 of 1,099 region edges; and the two levels used different tolerances
 * (0.05° vs 0.012°), so the coastline changed SHAPE on drill. The regions here are dissolved from the
 * same rings the province level paints, and nothing is simplified at all.)_
 */
import { withBase } from "../base";

import { TH_REGION_CODES as REGION_CODES } from "./th-codes.generated";

import type { LevelData } from "../../src/components/data-map/drill";

export { TH_ALL_CODES, TH_DISTRICT_CODES, TH_PROVINCE_CODES, TH_REGION_CODES, TH_SUBDISTRICT_CODES } from "./th-codes.generated";

/** The four levels, in the order a drill-down walks them. `label` is the caller's own word, which is
 *  why it is a prop and not a label — the component never owns it. */
export const TH_DRILL_LEVELS = [
  { key: "region", label: "ภาค" },
  { key: "province", label: "จังหวัด" },
  { key: "district", label: "อำเภอ" },
  { key: "subdistrict", label: "ตำบล" },
] as const;

/**
 * The demo's `load` — a real `fetch`, which is what the page's own shown snippet has always claimed.
 *
 * One URL per `(level, parentId)`, which is why the fixture is split per parent. **No cache here on
 * purpose:** the cache, the abort, and the generation check that stops province A's districts landing
 * under province B's breadcrumb are all `drill.ts`'s, and that is the whole boundary — a second cache
 * in the demo would misrepresent what a caller actually writes.
 */
export async function loadThailandLevel(level: string, parentId?: string): Promise<LevelData> {
  const key = `${level}${parentId ? `/${parentId}` : ""}`;
  // `withBase` because the deployed demo is served from a sub-path (GitHub Pages project site):
  // a root-absolute `/geo/…` resolves to the DOMAIN root there and 404s. In dev the base is `/`,
  // so this is an identity and the shown snippet stays the plain fetch a consumer writes.
  const response = await fetch(withBase(`/geo/${key}.json`));
  if (!response.ok) throw new Error(`geo ${key}: ${response.status}`);
  return (await response.json()) as LevelData;
}

/**
 * Every province, as ONE collection.
 *
 * The fixture is split per PARENT — `/geo/province/TH-N.json` and five siblings — because that split
 * is what the drill-down's `load(level, parentId)` asks for, and splitting it is the whole reason a
 * 1,012-file dataset can be walked without downloading it. A story that wants all 77 provinces at once
 * therefore has to concatenate them, which is exactly what a caller shipping a single-level map would
 * do, so the demo is not cheating: it is the other real usage.
 */
export async function loadAllProvinces(): Promise<LevelData> {
  const parts = await Promise.all(REGION_CODES.map((code) => loadThailandLevel("province", code)));
  return { type: "FeatureCollection", features: parts.flatMap((part) => part.features) };
}

/** A row shape for the demos — the caller's own domain object, not an `Option`. */
export interface ThaiSalesRow {
  readonly code: string;
  readonly baht: number;
  readonly kg: number;
}

/**
 * Deterministic pseudo-sales per area code.
 *
 * **Seeded from the code, never `Math.random()`** — the pixel gate screenshots this page in both
 * themes, and a random figure would change the legend's break labels on every run. The distribution
 * is deliberately SKEWED (a squared hash), because that is what real sales data looks like and it is
 * what makes `quantile` visibly beat equal-interval on the page.
 */
function seeded(code: string): number {
  // FNV-1a plus an xorshift finalizer, and the finalizer is the load-bearing half. The former hash
  // was `h * 31 + c`, taken `% 1000` — which spreads fine over long keys like "TH-NE" and COLLAPSES
  // over the short numeric ones this fixture now uses: every 2-digit `pro_code` lands in 567…824, so
  // 20 provinces rendered as one flat band of the lightest bin and the quantile-vs-equal story the
  // page exists to tell disappeared. An avalanche step is what makes one changed digit move the whole
  // word.
  let hash = 0x81_1c_9d_c5;
  for (let i = 0; i < code.length; i++) {
    hash = (hash ^ (code.codePointAt(i) ?? 0)) >>> 0;
    hash = Math.imul(hash, 0x01_00_01_93) >>> 0;
  }
  hash = (hash ^ (hash >>> 15)) >>> 0;
  hash = Math.imul(hash, 0x25_45_f4_91) >>> 0;
  hash = (hash ^ (hash >>> 13)) >>> 0;
  return hash / 2 ** 32;
}

export function thaiSales(codes: readonly string[]): ThaiSalesRow[] {
  return codes.map((code) => {
    const t = seeded(code);
    return {
      code,
      // Squared, so most areas are small and a few are large — the shape that makes equal-interval
      // collapse to one colour.
      baht: Math.round(t * t * 9_800_000 + 12_000),
      kg: Math.round(t * t * 42_000 + 90),
    };
  });
}
