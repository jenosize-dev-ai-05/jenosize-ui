/**
 * The showcase's basemap geometry — Natural Earth, cut per frame by `scripts/gen-map-ground.mjs`.
 *
 * ## Why the demo needs this at all
 *
 * `<DataMap source={{ kind: "geojson", … }}>` takes six strata — land, water, rivers, boundaries,
 * borders, places — and the page used to pass two: one Thai landmass and one province outline. So
 * every story rendered the most degraded version of the component's own feature: a silhouette on a
 * flat blue rectangle with nothing to orient against, which `_research/R5-visual-audit.md` §A
 * measured as ~84% empty canvas. A country needs its neighbours, its coastline, its lakes and its
 * capital city to read as a place rather than as a shape.
 *
 * ## Why it is fetched rather than imported
 *
 * The extracts are a megabyte across five frames. Importing them would put every byte in the
 * playground's main chunk, for stories most readers never scroll to; fetching per extract means a
 * frame's ground arrives with the story that needs it, on the same trigger `MapStage` uses to mount
 * its canvas. `withBase` because the deployed demo is served from a sub-path.
 *
 * **Licence:** Natural Earth is public domain — *"No permission is needed to use Natural Earth."*
 * Credited in `THIRD-PARTY-NOTICES.md` anyway, which is the honest thing rather than the required one.
 */
import { withBase } from "../base";

import type { MapGeoJson, MapTileSource } from "../../src";

/** The frames the generator cuts. Adding one is a line in `EXTRACTS` there and a member here. */
export type GroundExtract = "world" | "southeast-asia" | "conus" | "new-york" | "europe";

/** Which strata each extract actually has. A frame with no inland water gets no `water.json`, and
 *  asking for one would be a 404 on every story that uses it. */
const STRATA: Record<GroundExtract, readonly Stratum[]> = {
  world: ["land", "water", "places"],
  "southeast-asia": ["land", "water", "rivers", "places"],
  conus: ["land", "water", "rivers", "boundaries", "places"],
  "new-york": ["land", "rivers", "boundaries", "places"],
  europe: ["land", "water", "rivers", "places"],
};

type Stratum = "land" | "water" | "rivers" | "boundaries" | "places";

export interface Ground {
  readonly land: MapGeoJson;
  readonly water?: MapGeoJson;
  readonly rivers?: MapGeoJson;
  readonly boundaries?: MapGeoJson;
  readonly places?: MapGeoJson;
}

/* One promise per extract for the whole page. Caching the PROMISE rather than the result is what
 * makes a story mounting mid-flight join the request already in the air instead of starting a
 * second — the same rule the Thai geometry loader already follows. */
const CACHE = new Map<GroundExtract, Promise<Ground>>();

export function loadGround(extract: GroundExtract): Promise<Ground> {
  const hit = CACHE.get(extract);
  if (hit) return hit;
  const promise = (async () => {
    const strata = STRATA[extract];
    const loaded = await Promise.all(
      strata.map(async (stratum) => {
        const response = await fetch(withBase(`/ground/${extract}/${stratum}.json`));
        if (!response.ok) throw new Error(`ground ${extract}/${stratum}: ${response.status}`);
        return [stratum, (await response.json()) as MapGeoJson] as const;
      })
    );
    return Object.fromEntries(loaded) as unknown as Ground;
  })();
  CACHE.set(extract, promise);
  return promise;
}

/**
 * The `source` a story hands `<DataMap>`, built from a loaded extract.
 *
 * **`borders` is `land` again.** Natural Earth's country polygons are the same geometry whether you
 * fill them or stroke them, and the component draws the two at different ranks: the fill is the
 * plate, the stroke is the international boundary. Passing one collection twice is what gives a
 * continent internal edges without shipping a second file.
 */
export function groundSource(ground: Ground | undefined, options: { readonly graticule?: "none" | "coarse" | "fine" } = {}): MapTileSource {
  if (!ground) {
    // NEVER `undefined` while the fetch is in flight: `source` defaults to OpenFreeMap, so one render
    // with no value makes every story on this page reach a third party — which is exactly the
    // determinism the pixel gate depends on and the offline `pnpm dev` this fixture strategy exists
    // to preserve. An empty plate paints the themed ground and waits.
    return { kind: "geojson", land: EMPTY, outline: "hairline" };
  }
  return {
    kind: "geojson",
    land: ground.land,
    borders: ground.land,
    ...(ground.water && { water: ground.water }),
    ...(ground.rivers && { rivers: ground.rivers }),
    ...(ground.boundaries && { boundaries: ground.boundaries }),
    ...(ground.places && { places: ground.places }),
    ...(options.graticule && { graticule: options.graticule }),
    outline: "hairline",
  };
}

export const EMPTY: MapGeoJson = { type: "FeatureCollection", features: [] };
