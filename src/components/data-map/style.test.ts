import { describe, expect, it } from "vitest";

import { FONT, GLYPHS_URL, labelExpression } from "./glyphs";
import { BASEMAP_SOURCE_ID, DATA_INSERTION_LAYER_ID, OSM_ATTRIBUTION, basemapAttribution, buildMapStyle, sourceKey } from "./style";
import { MAP_STYLE_COLORS } from "./style-colors.generated";

/** Every layer object in the document, typed loosely — a style is JSON. */
type Layer = { id: string; type: string; "source-layer"?: string; layout?: Record<string, unknown>; paint?: Record<string, unknown> };

const styleFor = (mode: "light" | "dark") => buildMapStyle({ mode, source: { kind: "tilejson", url: "https://example.test/planet" } });

const layersOf = (s: Record<string, unknown>) => s.layers as Layer[];

const MODES = ["light", "dark"] as const;

/** `#rrggbb` with all three channels equal. Compared per CHANNEL rather than by role name, because
 *  the point is the VALUE — a neutral-looking role that resolved to a tinted grey would pass a
 *  name-based check and fail the eye. */
const isNeutral = (hex: string) => hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7);

const channelsOf = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

describe("the style document", () => {
  it("is a valid v8 document with one source and no sprite", () => {
    const s = styleFor("light");
    expect(s.version).toBe(8);
    expect(Object.keys(s.sources as object)).toEqual([BASEMAP_SOURCE_ID]);
    // No `sprite` key AT ALL — an empty string would make MapLibre fetch one from the page root and
    // log a 404 on every style load. See style.ts's header on why we ship none.
    expect("sprite" in s).toBe(false);
  });

  it("points glyphs at the verified atlas", () => {
    expect(styleFor("light").glyphs).toBe(GLYPHS_URL);
    expect(GLYPHS_URL).toContain("{fontstack}");
    expect(GLYPHS_URL).toContain("{range}");
  });

  it("lets the glyph atlas be overridden without touching a layer", () => {
    // The whole reason the URL is one constant: self-hosting must be config, not a refactor.
    const s = buildMapStyle({
      mode: "light",
      source: { kind: "tilejson", url: "x" },
      glyphs: "https://fonts.internal/{fontstack}/{range}.pbf",
    });
    expect(s.glyphs).toBe("https://fonts.internal/{fontstack}/{range}.pbf");
  });

  it("asks ONLY for fontstacks the atlas actually serves", () => {
    // The failure this catches is SILENT: MapLibre substitutes a missing stack and the label renders
    // in something else. There is no Medium and no Inter — measured, see glyphs.ts.
    const served = new Set<string>([FONT.regular, FONT.bold, FONT.italic]);
    expect(served).toEqual(new Set(["Noto Sans Regular", "Noto Sans Bold", "Noto Sans Italic"]));

    const layers = layersOf(styleFor("light"));
    for (const layer of layers) {
      const fonts = layer.layout?.["text-font"] as string[] | undefined;
      if (!fonts) continue;
      for (const font of fonts) {
        expect(served, `layer "${layer.id}" asks for an unserved fontstack`).toContain(font);
      }
    }
  });

  it("supports both tile source shapes", () => {
    const tilejson = styleFor("light").sources as Record<string, Record<string, unknown>>;
    expect(tilejson[BASEMAP_SOURCE_ID]).toEqual({ type: "vector", url: "https://example.test/planet" });

    const raw = buildMapStyle({
      mode: "light",
      source: { kind: "tiles", tiles: ["https://t.test/{z}/{x}/{y}.pbf"], maxzoom: 12 },
    }).sources as Record<string, Record<string, unknown>>;
    expect(raw[BASEMAP_SOURCE_ID]).toEqual({
      type: "vector",
      tiles: ["https://t.test/{z}/{x}/{y}.pbf"],
      minzoom: 0,
      maxzoom: 12,
    });
  });
});

const EMPTY = { type: "FeatureCollection" as const, features: [] };
const plate = (extra: Record<string, unknown> = {}) => buildMapStyle({ mode: "light", source: { kind: "geojson", land: EMPTY, ...extra } as never });

describe("the geojson ground", () => {
  it("draws land, its coastline and the data seam — a PLATE, not a blank", () => {
    // Decision 5b deleted `kind: "none"`: a component whose default rendering is "not a map" has the
    // wrong default, and every measurement in the visual audit was downstream of that one fact.
    expect(layersOf(plate()).map((l) => l.id)).toEqual(["background", "land", "land-outline", DATA_INSERTION_LAYER_ID]);
  });

  it("paints the surround as WATER by default — decision 5", () => {
    // If you are drawing a land plate, what surrounds it is sea. Painting it the page colour is what
    // makes a coastline read as a crop mark rather than a shore.
    expect(layersOf(plate())[0]?.paint?.["background-color"]).toBe(MAP_STYLE_COLORS.light.water);
  });

  it("paints the page colour when the plate is NOT geography", () => {
    // A warehouse floor, a stadium bowl, a seating chart: the surround has no meaning there and a
    // blue field would invent one.
    expect(layersOf(plate({ ground: "page" }))[0]?.paint?.["background-color"]).toBe(MAP_STYLE_COLORS.light.background);
  });

  it("adds a stratum per collection the caller supplies, and none for those they do not", () => {
    const full = plate({ water: EMPTY, rivers: EMPTY, boundaries: EMPTY, borders: EMPTY, places: EMPTY, graticule: "coarse" });
    expect(layersOf(full).map((l) => l.id)).toEqual([
      "background",
      "land",
      "water",
      "waterway",
      // The grid sits UNDER every boundary: it is a measuring aid and must never compete with an edge
      // that means something.
      "graticule",
      "boundary-region",
      "boundary-country",
      "land-outline",
      DATA_INSERTION_LAYER_ID,
      "label-place",
      "label-place-capital",
    ]);
  });

  it("ranks place labels — capitals bold and above, the rest thinned by zoom", () => {
    // R6 §7: a place plate has no collision hierarchy of its own, so without a rank the engine drops
    // names arbitrarily and a world frame loses its capitals to a village.
    const ids = layersOf(plate({ places: EMPTY })).map((l) => l.id);
    expect(ids.indexOf("label-place-capital")).toBeGreaterThan(ids.indexOf("label-place"));

    const [minor, capital] = layersOf(plate({ places: EMPTY })).slice(-2);
    expect(capital?.layout?.["text-font"]).toEqual([FONT.bold]);
    expect(minor?.layout?.["text-font"]).toEqual([FONT.regular]);
    // Lower key first, so rank 0 wins a collision against rank 6.
    expect(minor?.layout?.["symbol-sort-key"]).toEqual(["coalesce", ["get", "rank"], 0]);
  });

  it("computes the graticule rather than asking the caller to ship one", () => {
    // It is a function of one number. A 20° grid is 19 meridians ＋ 9 parallels.
    const grid = (
      buildMapStyle({ mode: "light", source: { kind: "geojson", land: EMPTY, graticule: "coarse" } as never }).sources as Record<
        string,
        { data: { features: unknown[] } }
      >
    )["jz-basemap-graticule"];
    expect(grid?.data.features).toHaveLength(19 + 9);
  });

  it("lets a caller self-host the glyph atlas — the one thing between a plate and OFFLINE labels", () => {
    // MapLibre FETCHES its text atlases, so a map drawing nothing but the caller's own GeoJSON still
    // reached a third party the moment it drew a single place name.
    const local = "/fonts/{fontstack}/{range}.pbf";
    expect(buildMapStyle({ mode: "light", source: { kind: "geojson", land: EMPTY, glyphs: local } as never }).glyphs).toBe(local);
    expect(buildMapStyle({ mode: "light", source: { kind: "tilejson", url: "https://x/y", glyphs: local } }).glyphs).toBe(local);
    // …and the source's own answer beats the build option, because it is the more specific statement.
    expect(
      buildMapStyle({ mode: "light", source: { kind: "tilejson", url: "https://x/y", glyphs: local }, glyphs: "https://other/{fontstack}/{range}.pbf" }).glyphs
    ).toBe(local);
  });

  it("keys the style on every new stratum, or a ground that gains one never swaps", () => {
    const base = { kind: "geojson", land: EMPTY } as const;
    const keys = [
      sourceKey(base),
      sourceKey({ ...base, rivers: EMPTY }),
      sourceKey({ ...base, borders: EMPTY }),
      sourceKey({ ...base, graticule: "fine" }),
      sourceKey({ ...base, glyphs: "/f/{fontstack}/{range}.pbf" }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("keeps place labels ABOVE the data seam, exactly as a vector basemap does", () => {
    // The single most common choropleth defect is a fill that paints over every label.
    const ids = layersOf(plate({ places: EMPTY })).map((l) => l.id);
    expect(ids.indexOf("label-place")).toBeGreaterThan(ids.indexOf(DATA_INSERTION_LAYER_ID));
  });

  it("draws a lake in the SAME role as the sea — one substance, one colour", () => {
    const water = layersOf(plate({ water: EMPTY })).find((l) => l.id === "water");
    expect(water?.paint?.["fill-color"]).toBe(MAP_STYLE_COLORS.light.water);
  });

  it("names no source-layer anywhere, so nothing silently fails to paint", () => {
    const all = layersOf(plate({ water: EMPTY, boundaries: EMPTY, places: EMPTY }));
    for (const layer of all) expect(layer["source-layer"]).toBeUndefined();
  });
});

describe("the data seam", () => {
  it("puts the insertion layer BELOW every label", () => {
    // The single most common choropleth defect: a fill appended to the document paints over every
    // label and the province names vanish under the data. The drill-down inserts `before` this id,
    // so the ordering here is the guarantee.
    const layers = layersOf(styleFor("light"));
    const seam = layers.findIndex((l) => l.id === DATA_INSERTION_LAYER_ID);
    expect(seam).toBeGreaterThan(-1);

    const labels = layers.map((l, i) => ({ i, id: l.id })).filter(({ id }) => id.startsWith("label-"));
    expect(labels.length).toBeGreaterThan(0);
    for (const { i, id } of labels) {
      expect(i, `label "${id}" must paint above the data seam`).toBeGreaterThan(seam);
    }
  });

  it("puts the insertion layer ABOVE every basemap surface and line", () => {
    // The other half: data must cover land, water and roads, or a choropleth fill sits under the
    // roads it is meant to tint.
    const layers = layersOf(styleFor("light"));
    const seam = layers.findIndex((l) => l.id === DATA_INSERTION_LAYER_ID);
    for (const [i, layer] of layers.entries()) {
      if (layer.type === "symbol" || layer.id === DATA_INSERTION_LAYER_ID) continue;
      expect(i, `"${layer.id}" must paint below the data seam`).toBeLessThan(seam);
    }
  });

  it("is a real layer, so `addLayer(l, before)` cannot throw", () => {
    // A missing `before` id THROWS, and a throw at exactly the moment new data lands is the worst
    // available failure — hence a real (invisible) layer rather than a convention.
    const seam = layersOf(styleFor("light")).find((l) => l.id === DATA_INSERTION_LAYER_ID)!;
    expect(seam.type).toBe("background");
    expect(seam.paint?.["background-opacity"]).toBe(0);
  });
});

describe("both themes", () => {
  it("builds the same layer set in light and dark", () => {
    // A theme is a different set of VALUES, never a different set of layers — otherwise a `setStyle`
    // swap changes what exists and the drill-down's re-apply has a moving target.
    expect(layersOf(styleFor("dark")).map((l) => l.id)).toEqual(layersOf(styleFor("light")).map((l) => l.id));
  });

  it("uses a different colour for every part in the two themes where the roles differ", () => {
    // Not a blanket "all differ": `labelHalo` and `background` are the same ROLE, and a role that
    // resolved identically in both themes would mean the dark map is painting light values.
    const { light, dark } = MAP_STYLE_COLORS;
    expect(light.background).not.toBe(dark.background);
    expect(light.water).not.toBe(dark.water);
    expect(light.labelCountry).not.toBe(dark.labelCountry);
  });

  it("keeps the halo equal to the page colour in both themes", () => {
    // A halo IS the page, thickened. If it ever diverges from `background`, labels grow a visible
    // outline instead of separation.
    for (const mode of MODES) {
      expect(MAP_STYLE_COLORS[mode].labelHalo).toBe(MAP_STYLE_COLORS[mode].background);
    }
  });

  it("keeps every label's halo width in step across layers", () => {
    const widths = new Set<unknown>();
    for (const mode of MODES) {
      const layers = layersOf(styleFor(mode));
      for (const layer of layers) {
        if (layer.type === "symbol") widths.add(layer.paint?.["text-halo-width"]);
      }
    }
    expect(widths.size).toBe(1);
  });
});

/**
 * The rule applies to the **BASEMAP**, and the split matters.
 *
 * - Basemap parts are neutral, except the two features a reader identifies BY their colour.
 * - The DATA chrome is a different question: the selected stroke is deliberately brand, because the
 *   drilled region is the one place on the map where the active state is ours to name. Sweeping it
 *   into the achromatic rule would either fail honestly or force the rule to be watered down, so it
 *   gets its own assertion instead.
 */
const BASEMAP_CHROMATIC = new Set(["water", "waterway", "greenspace"]);
const DATA_PARTS = new Set(["dataStroke", "dataHoverStroke", "dataSelectedStroke", "dataNoDataStroke"]);

describe("the achromatic rule", () => {
  it("spends colour on water and vegetation, and NOTHING else in the basemap", () => {
    for (const mode of MODES) {
      // Filtered rather than `continue`d inside the loop: same assertion, and the failure message
      // still names the part.
      const neutralParts = Object.entries(MAP_STYLE_COLORS[mode]).filter(([part]) => !BASEMAP_CHROMATIC.has(part) && !DATA_PARTS.has(part));
      for (const [part, hex] of neutralParts) {
        // A well-meant "let us tint the motorways" fails here rather than in review.
        expect(isNeutral(hex), `${mode}.${part} = ${hex} must be neutral`).toBe(true);
      }
    }
  });

  it("keeps both exceptions genuinely chromatic", () => {
    // The other direction, and it is not redundant: if `bg-success-primary` were ever retuned to a
    // grey, parks would silently become buildings and the assertion above would still pass.
    for (const mode of MODES) {
      const chromatic = Object.entries(MAP_STYLE_COLORS[mode]).filter(([part]) => BASEMAP_CHROMATIC.has(part));
      for (const [part, hex] of chromatic) {
        expect(isNeutral(hex), `${mode}.${part} = ${hex} must be chromatic`).toBe(false);
      }
    }
  });

  it("keeps the data chrome neutral EXCEPT the selected stroke", () => {
    // Hover is an edge in the emphatic neutral, so it cannot be mistaken for a bin change — the one
    // thing a choropleth must never do on a pointer move. Selection is brand, on purpose.
    for (const mode of MODES) {
      const colors = MAP_STYLE_COLORS[mode];
      expect(isNeutral(colors.dataStroke), `${mode}.dataStroke`).toBe(true);
      expect(isNeutral(colors.dataHoverStroke), `${mode}.dataHoverStroke`).toBe(true);
      expect(isNeutral(colors.dataNoDataStroke), `${mode}.dataNoDataStroke`).toBe(true);
      expect(isNeutral(colors.dataSelectedStroke), `${mode}.dataSelectedStroke`).toBe(false);
    }
  });

  it("keeps the two exceptions PALE enough to lose to a data fill", () => {
    // They must say "water" and "park" while still reading as ground under a choropleth. In light
    // that means near the top of the ramp; in dark, near the bottom. A saturated mid-tone here would
    // fight every bin colour.
    for (const part of ["water", "greenspace"] as const) {
      const light = channelsOf(MAP_STYLE_COLORS.light[part]);
      expect(Math.min(...light), `light.${part} should be pale`).toBeGreaterThan(0xd0);
      const dark = channelsOf(MAP_STYLE_COLORS.dark[part]);
      expect(Math.max(...dark), `dark.${part} should be deep`).toBeLessThan(0x60);
    }
  });
});

describe("labels speak the app's language", () => {
  it("prefers the locale's own name property", () => {
    expect(labelExpression("th")).toEqual(["coalesce", ["get", "name:th"], ["get", "name:latin"], ["get", "name"]]);
  });

  it("reduces a full locale tag to a bare language subtag", () => {
    // OpenMapTiles keys are `name:th`, never `name:th-TH`.
    expect(labelExpression("th-TH")).toEqual(labelExpression("th"));
    expect(labelExpression("en-GB")).toEqual(labelExpression("en"));
  });

  it("always ends the chain at `name`, which every feature has", () => {
    const chain = labelExpression("xx") as unknown[];
    expect(chain.at(-1)).toEqual(["get", "name"]);
  });

  it("draws ONE language, never a two-line Latin + non-Latin stack", () => {
    // The reference styles `concat(name:latin, "\n", name:nonlatin)`, which doubles every label's
    // height and roughly doubles collisions — on a province map that is the difference between
    // labelled and not.
    const serialized = JSON.stringify(labelExpression("th"));
    expect(serialized).not.toContain("concat");
    expect(serialized).not.toContain(String.raw`\n`);
  });

  it("threads the locale into every text layer", () => {
    const s = buildMapStyle({ mode: "light", source: { kind: "tilejson", url: "x" }, locale: "th" });
    const symbols = layersOf(s).filter((l) => l.type === "symbol");
    expect(symbols.length).toBeGreaterThan(3);
    for (const layer of symbols) {
      expect(JSON.stringify(layer.layout?.["text-field"]), `layer "${layer.id}"`).toContain("name:th");
    }
  });
});

describe("the schema contract", () => {
  it("names only OpenMapTiles source-layers", () => {
    // A layer whose `source-layer` is absent from the tiles is skipped SILENTLY — the failure is a
    // blank map, not an error. So the vocabulary is pinned here.
    const schema = new Set(["water", "waterway", "landcover", "park", "building", "transportation", "transportation_name", "boundary", "place", "water_name"]);
    const allLayers = layersOf(styleFor("light"));
    for (const layer of allLayers) {
      const sl = layer["source-layer"];
      if (sl === undefined) {
        // Only the two `background` layers may have none.
        expect(layer.type).toBe("background");
        continue;
      }
      expect(schema, `layer "${layer.id}"`).toContain(sl);
    }
  });

  it("mounts no POI layer", () => {
    // Deliberate: hundreds of restaurant labels over a sales choropleth is noise competing with the
    // data. Named in a test so "the reference style has one" does not quietly restore it.
    expect(layersOf(styleFor("light")).some((l) => l["source-layer"] === "poi")).toBe(false);
  });

  it("gives every layer a unique id", () => {
    const ids = layersOf(styleFor("light")).map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

/**
 * `sourceKey` — the structural identity that lets a basemap change be detected without comparing
 * style documents by reference. It exists because every call site writes `source` inline, so the
 * object is new on every render; and `geojson`'s `data` is deliberately absent from it, compared by
 * reference by the consumer instead.
 */
describe("sourceKey", () => {
  it("is stable across two structurally equal literals", () => {
    expect(sourceKey({ kind: "tilejson", url: "https://a.test/x" })).toBe(sourceKey({ kind: "tilejson", url: "https://a.test/x" }));
    expect(sourceKey({ kind: "tiles", tiles: ["https://a.test/{z}/{x}/{y}.pbf"], maxzoom: 14 })).toBe(
      sourceKey({ kind: "tiles", tiles: ["https://a.test/{z}/{x}/{y}.pbf"], maxzoom: 14 })
    );
  });

  it("separates every kind, and every field that changes the DOCUMENT", () => {
    const keys = [
      sourceKey({ kind: "tilejson", url: "https://a.test/x" }),
      sourceKey({ kind: "tilejson", url: "https://b.test/x" }),
      sourceKey({ kind: "tiles", tiles: ["https://a.test/{z}/{x}/{y}.pbf"] }),
      sourceKey({ kind: "tiles", tiles: ["https://a.test/{z}/{x}/{y}.pbf"], maxzoom: 14 }),
      // `outline` adds/removes a whole layer, so it has to be in the key.
      sourceKey({ kind: "geojson", land: EMPTY }),
      sourceKey({ kind: "geojson", land: EMPTY, outline: "none" }),
      // Every field that adds or removes a STRATUM is in the key too, for the same reason.
      sourceKey({ kind: "geojson", land: EMPTY, water: EMPTY }),
      sourceKey({ kind: "geojson", land: EMPTY, boundaries: EMPTY }),
      sourceKey({ kind: "geojson", land: EMPTY, places: EMPTY }),
      sourceKey({ kind: "geojson", land: EMPTY, ground: "page" }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("IGNORES a `geojson` collection's data, which the consumer compares by reference", () => {
    // Hashing a few hundred kB of the caller's own geometry on every render would cost far more than
    // the swap it prevents — so this field is the one the key omits, on purpose.
    const a = sourceKey({ kind: "geojson", land: EMPTY });
    const b = sourceKey({ kind: "geojson", land: { type: "FeatureCollection", features: [{ properties: { code: "TH-N" } }] } });
    expect(a).toBe(b);
  });
});

describe("basemapAttribution", () => {
  const EMPTY = { type: "FeatureCollection", features: [] } as const;

  it("credits OSM for tiles, both ways of naming them", () => {
    expect(basemapAttribution({ kind: "tilejson", url: "https://tiles.example.com/planet" })).toBe(OSM_ATTRIBUTION);
    expect(basemapAttribution({ kind: "tiles", tiles: ["https://x/{z}/{x}/{y}.pbf"] })).toBe(OSM_ATTRIBUTION);
  });

  it("credits NOBODY for the caller's own GeoJSON — there is no OSM in it to credit", () => {
    // The defect this function exists to fix: `attribution` defaulted to the OSM line, so a ground
    // built from the caller's geometry printed a provenance claim that was simply false.
    expect(basemapAttribution({ kind: "geojson", land: EMPTY })).toBeUndefined();
    expect(basemapAttribution({ kind: "geojson", land: EMPTY, ground: "page" })).toBeUndefined();
  });
});
