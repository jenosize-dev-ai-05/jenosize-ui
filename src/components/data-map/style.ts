/**
 * The generated basemap style — the component's biggest opinion, and the thing MapLibre
 * structurally cannot have.
 *
 * MapLibre ships a style spec of ~100 layer properties in raw hex, which every consumer maintains
 * **twice** (light and dark) and which drifts from the design system by the second sprint. This file
 * is the answer: one cartographic document, built from the house token layer, in both themes, with
 * no caller-authored JSON anywhere.
 *
 * ## The split — what is generated and what is source
 *
 * - **Colours are GENERATED** (`./style-colors.generated.ts`, from `theme.css`, gated by
 *   `pnpm map-style:check`). They are the only thing that can drift, and a `var()` in a paint
 *   property fails silently, so it has to be a resolved value proved fresh by a gate.
 * - **Cartography is SOURCE** — this file. The layer list, the filters, the zoom curves, the label
 *   hierarchy. None of it can drift from `theme.css`, and all of it is design work with a long tail
 *   ("that road is too loud at zoom 12"), so it is maintained by hand and read by humans.
 *
 * ## The schema is OpenMapTiles, and that is a compatibility decision
 *
 * Every layer below names a `source-layer` from the **OpenMapTiles** schema (`water`, `waterway`,
 * `landcover`, `park`, `building`, `transportation`, `transportation_name`, `boundary`, `place`,
 * `water_name`). That schema is the de-facto standard — OpenFreeMap, MapTiler, Stadia and any
 * self-hosted `planetiler`/`tilemaker` build all serve it — so one style document works against every
 * one of them, and the caller's `source` is genuinely just a URL.
 *
 * A **Shortbread** or custom-schema source would need a different layer set, and the honest failure
 * there is a blank map rather than an error: MapLibre skips a layer whose `source-layer` is absent
 * without complaining. That is documented on the `source` prop, not worked around.
 *
 * ## The one opinion worth restating here
 *
 * **The basemap is achromatic except for water and vegetation**, and `style.test.ts` proves it by
 * channel. Colour belongs to the DATA: a choropleth's whole job is to say something with hue, and a
 * base that also uses hue competes with the one thing this component exists to show. It is why
 * `positron` and not `liberty` is what sits under a choropleth. The full reasoning, including why
 * boundaries own `border-strong` while roads own the width curve, is in
 * `scripts/gen-map-style.mjs`'s header — beside the mapping it governs.
 *
 * ## What this document deliberately does NOT contain
 *
 * - **No `sprite`.** The reference styles draw city dots with `icon-image: "circle_11_black"` from a
 *   sprite atlas — a PNG ＋ JSON pair we would have to generate, host and version. Every label here is
 *   text-only. `02-engine-and-style.md` §3 says "prefer none"; this is that, and the cost is that a
 *   city has no dot, which on a choropleth is a feature: the polygon already marks the place.
 * - **No `light`, `sky`, `terrain` or 3D buildings.** Non-goals, by name.
 * - **No POI layer.** A `poi` source-layer exists and is deliberately unused: hundreds of restaurant
 *   labels over a sales choropleth is noise competing with the data.
 * - **No road casings.** The reference style spends 61 of its 111 layers on `transportation`, most of
 *   them casing/tunnel/bridge pairs. A data basemap wants roads as TEXTURE, so each class is a single
 *   stroke — which is also what keeps this document readable.
 */
import { devWarn } from "../../lib/dev-warn";

import { FONT, GLYPHS_URL, labelExpression } from "./glyphs";
import { MAP_STYLE_COLORS } from "./style-colors.generated";

import type { LevelData } from "./drill";
/* The SAME union `choroplethLayer`/`areasLayer` take for their own edge — one word, one shape. */
import type { MapOutline } from "./layers";
/* NOT re-exported from here. `unicorn/prefer-export-from` forbids import-and-re-export of the same
 * name, and these are needed locally — so the public spelling is published by the entry barrel,
 * which re-exports straight from the generated module. */
import type { MapStyleMode } from "./style-colors.generated";

/**
 * Where the ground comes from. **Ours is the STYLE; the DATA is always the caller's.**
 *
 * Three members, and the one that used to be here — `kind: "none"`, a flat themed plate with no
 * geometry at all — is **deleted**. Decision 5b (`50-decisions-log.md`): *"it's a map component, I
 * want to see a map ALL the time."* A component whose default rendering is "not a map" has the wrong
 * default, and every measurement in `_research/R5-visual-audit.md` was downstream of that one fact.
 *
 * What replaces it is not "nothing, renamed": a caller who genuinely wants a plain ground now brings
 * an outline and spells it `{ kind: "geojson", land, ground: "page" }` — there is still geometry, and
 * the polygons still ARE the map. What is gone is the mode where nothing is drawn.
 */
export type MapTileSource = MapSourceBase &
  /** A TileJSON endpoint — what every hosted provider gives you. */
  (
    | { readonly kind: "tilejson"; readonly url: string }
    /** Explicit tile URL templates, for a self-hosted build with no TileJSON in front of it. */
    | { readonly kind: "tiles"; readonly tiles: readonly string[]; readonly minzoom?: number; readonly maxzoom?: number }
    /**
     * **Your own GeoJSON as the ground** — a real cartographic plate, drawn from collections you
     * already hold. No tiles, no network, no key, and it works on a plane.
     *
     * Four strata rather than one plate, because a single land polygon on a page-coloured background
     * is what made the old showcase read as a failed load: there was nothing to orient against and
     * ~84% of the canvas was empty. Land ＋ water ＋ boundaries ＋ places is a map.
     *
     * It is the same geometry a drill-down `load` resolves to, so a caller who already has an outline
     * passes it here unchanged — and **the library still ships zero bytes of geometry.**
     */
    | {
        readonly kind: "geojson";
        /** The landmass — every landmass in view, not only the subject. A country alone in a blue field
         *  has nothing to orient against; its neighbours are what make it read as a place. */
        readonly land: MapGeoJson;
        /** Lakes and inland seas, as FILLS, drawn over the land. The sea is the `ground`, not a
         *  collection. */
        readonly water?: MapGeoJson;
        /** Rivers and canals, as LINES. A separate member from `water` because they are a different
         *  geometry with a different paint — a river drawn as a fill is a hairline sliver or nothing. */
        readonly rivers?: MapGeoJson;
        /** Internal administrative edges — a second, quieter rank under the coastline. */
        readonly boundaries?: MapGeoJson;
        /** International edges, drawn ABOVE `boundaries` in the emphatic role. Needed whenever `land` is
         *  a dissolved multi-country collection: the coastline then traces the continent and nothing
         *  says where one country stops and the next begins. */
        readonly borders?: MapGeoJson;
        /**
         * Populated places, labelled from a `name` property (`name:<lang>` is honoured where present,
         * exactly as a vector basemap's labels are).
         *
         * Two OPTIONAL properties rank them, and both are the house's own names rather than any
         * provider's: **`capital`** (truthy ⇒ drawn bold and one step larger) and **`rank`** (a number,
         * **0 = most important**), which drives both the zoom a label first appears at and which label
         * survives a collision. A collection carrying neither still draws — every place is then rank 0
         * and the engine's collision is the only hierarchy, which is what shipped before.
         */
        readonly places?: MapGeoJson;
        /**
         * A latitude/longitude grid. `"coarse"` is 20°, `"fine"` is 10°.
         *
         * Off by default: on a country-sized frame it is noise. On a WORLD frame it is the difference
         * between a map and a set of shapes — it says the surface is a globe and gives the eye something
         * to measure position against where there is no other reference.
         * @default "none"
         */
        readonly graticule?: "none" | "coarse" | "fine";
        /**
         * What is NOT land.
         *
         * `"water"` — the sea, and the default, because if you are drawing a land plate then what
         * surrounds it is sea; painting it the page colour is what makes a coastline read as a crop
         * mark rather than a shore. Decision 5: **water is blue**, and it is one of the two chromatic
         * exceptions the achromatic-basemap rule already carves out.
         *
         * `"page"` — for a plate that is not geography at all: a warehouse floor, a stadium bowl, a
         * seating chart. There the surround has no meaning and a blue field would invent one.
         *
         * A named union rather than a `sea?: boolean`, because the off state is a real answer that
         * deserves a name (the `OverflowMode` precedent, AGENTS §4).
         * @default "water"
         */
        readonly ground?: "water" | "page";
        /**
         * The coastline/boundary stroke around `land`.
         *
         * **`MapOutline`, the same union `choroplethLayer` and `areasLayer` take** — it was a
         * `boolean` here and a three-member union there, one word asking one question in two shapes,
         * so a caller who learned `outline: "hairline"` on a layer wrote `outline: true` on the
         * ground. `"none"` names the off state (the `ground` union two lines up already does), and
         * the weight axis it gains is real: a plate basemap under a dense choropleth wants
         * `"hairline"`, one under a single highlighted region wants `"strong"`.
         * @default "hairline"
         */
        readonly outline?: MapOutline;
      }
  );

/**
 * What every ground shares, whatever it is made of.
 *
 * An intersection rather than a member repeated three times: `glyphs` is a property of the ASSET
 * HOST, not of the geometry, so it is orthogonal to `kind` — and TypeScript distributes the
 * intersection over the union, so narrowing on `kind` still works exactly as before.
 */
interface MapSourceBase {
  /**
   * Where the label glyph atlas is served from — a `{fontstack}/{range}.pbf` template.
   *
   * **This is the one thing standing between a ground and offline labels.** MapLibre renders text
   * from SDF atlases it FETCHES; the default is OpenFreeMap's, so a map drawing nothing but the
   * caller's own GeoJSON still reaches a third party the moment it draws a single place name — or,
   * behind a firewall, draws none. Point this at a self-hosted subset (ten or so files for Latin ＋
   * Thai) and the whole ground is local.
   *
   * Genuinely open — it is a URL template with a documented grammar, and no union can describe one.
   * @default "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf"
   */
  readonly glyphs?: string;
}

/**
 * The ground a `<DataMap>` shows when the caller has not chosen one — decision 5b's other half.
 *
 * **This is a URL, not data.** "Zero bytes of geometry in the package" is intact: what is added is a
 * sensible pointer, and the two are different commitments.
 *
 * OpenFreeMap is the only tile host that is keyless, accountless and free, which are the three
 * properties that make a default work *without a decision*. It is also **donation-funded with no
 * SLA**, so three things ship with it and none is optional: this sentence, the recommendation ladder
 * in `docs/components/data-map.md`, and a production `dev-warn` when a build is still using it
 * (`warnDefaultSource` below). Overriding is one prop.
 */
export const DEFAULT_MAP_SOURCE: MapTileSource = { kind: "tilejson", url: "https://tiles.openfreemap.org/planet" };

/** The GeoJSON a `geojson` basemap draws — the same shape a drill-down `load` resolves to, so one
 *  collection serves both and there is no second geometry type to keep in step. */
export type MapGeoJson = LevelData;

/**
 * Decision 5b's third obligation, and the one that has to be code rather than prose.
 *
 * The default host is free, keyless and **has no SLA**. That is old risk R19 — *"donation-funded tile
 * host disappears"* — accepted at a larger blast radius than before: it moves from "the demo breaks"
 * to "every consumer who never set `source` breaks". Three things make the trade acceptable and all
 * three ship together: this warning, the sentence in the docs beside the default, and the fact that
 * overriding is one prop. Warned once per session, because a map that logs on every render is a
 * warning nobody reads.
 */
let warnedDefaultSource = false;
export function warnDefaultSource(): void {
  if (warnedDefaultSource) return;
  warnedDefaultSource = true;
  devWarn(
    "<DataMap> is using the DEFAULT basemap (OpenFreeMap). It is free and needs no key, and it has NO SLA — " +
      "set `source` before shipping anything load-bearing. See docs/components/data-map.md § Choosing a tile source."
  );
}

export interface BuildMapStyleOptions {
  readonly mode: MapStyleMode;
  readonly source: MapTileSource;
  /** Which language labels are drawn in. Rides the provider — see `glyphs.ts`. */
  readonly locale?: string;
  /** Override the glyph atlas. Present so self-hosting is a config change, not a refactor. */
  readonly glyphs?: string;
  /** Copy the STYLE itself renders. Only the `geojson` ground has any — its place labels come from
   *  the caller's own data, so nothing here is a string we author. Present so the shape is ready if a
   *  future stratum does author one. */
  readonly engineLabels?: { readonly markerTitle: string };
}

/** The source id every layer references. Internal — a caller never names it. */
export const BASEMAP_SOURCE_ID = "jz-basemap";

/**
 * The insertion point for the choropleth's own layers.
 *
 * A fill added at the end of the document paints **over every label**, which is the single most
 * common choropleth defect: the province names vanish under the data. So the drill-down adds its
 * fills `before` this layer id, and the label layers that follow it stay on top.
 *
 * It is a real (empty) layer rather than a convention, because `addLayer(layer, before)` needs an id
 * that exists — a missing one throws, and a THROW at exactly the moment new data lands is the worst
 * available failure.
 */
export const DATA_INSERTION_LAYER_ID = "jz-data-slot";

/* Zoom curves, named once so the ladder is legible and monotonic rather than 30 inline arrays.
 * `["interpolate", ["linear"], ["zoom"], z1, v1, z2, v2]` is the spec's own shape. */
const lineWidth = (stops: readonly (readonly [number, number])[]) => ["interpolate", ["linear"], ["zoom"], ...stops.flatMap(([zoom, width]) => [zoom, width])];

const textSize = (stops: readonly (readonly [number, number])[]) => ["interpolate", ["linear"], ["zoom"], ...stops.flatMap(([zoom, size]) => [zoom, size])];

/**
 * Every label gets a halo of the page colour, and 1.25px is not a guess: below 1px an SDF halo is
 * thinner than the glyph's own antialiasing and disappears, and above ~1.5px it starts to read as an
 * outline rather than separation. This is the one number in the file that must stay in step between
 * light and dark, which is why it is a constant and not a per-layer literal.
 */
const HALO_WIDTH = 1.25;

/**
 * The graticule, computed rather than taken as data.
 *
 * It is a function of one number, so asking a caller to ship a collection of straight lines would be
 * asking them to carry something we can derive exactly. Meridians stop at ±85° because that is where
 * Web Mercator stops — a line to the pole is infinitely long on the plane. Both families are drawn
 * with intermediate vertices rather than as two-point segments: a parallel is a CURVE in Mercator
 * everywhere except the equator, and two points would cut a chord straight across the map.
 */
const span = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
const graticuleLine = (coordinates: readonly (readonly number[])[]) => ({
  type: "Feature" as const,
  properties: {},
  geometry: { type: "LineString", coordinates },
});

function graticuleData(step: number): MapGeoJson {
  return {
    type: "FeatureCollection",
    features: [
      ...span(-180, 180, step).map((lng) => graticuleLine(span(-85, 85, 5).map((lat) => [lng, lat]))),
      ...span(-80, 80, step).map((lat) => graticuleLine(span(-180, 180, 5).map((lng) => [lng, lat]))),
    ],
  };
}

/**
 * A STRUCTURAL identity for a `source`, so a change of basemap can be detected without comparing
 * style documents by reference.
 *
 * This exists because every call site writes `source` as an inline object literal — which is a NEW
 * object on every render, and therefore a new style document on every render. Gating a `setStyle` on
 * that identity would swap the basemap on every keystroke in a form beside the map; gating it on
 * `mode` alone — which is what shipped — meant `source` was **dead after mount**: the prop moved and
 * nothing happened, the defect §4 forbids by name.
 *
 * `geojson`'s four COLLECTIONS are deliberately not in the key. It is the caller's own collection, routinely a
 * few hundred kB, and hashing it on every render would cost far more than the swap it prevents — so
 * the consumer compares that ONE field by reference alongside this string.
 */
export function sourceKey(source: MapTileSource): string {
  // The atlas is part of every style document, whatever the ground is made of — so it is keyed once
  // here rather than in each branch.
  const glyphs = source.glyphs ? `@${source.glyphs}` : "";
  switch (source.kind) {
    case "tilejson": {
      return `tilejson:${source.url}${glyphs}`;
    }
    case "tiles": {
      return `tiles:${source.tiles.join("|")}:${source.minzoom ?? ""}:${source.maxzoom ?? ""}${glyphs}`;
    }
    case "geojson": {
      // Every field that changes the LAYER LIST is in the key; the collections themselves are
      // compared by reference by the consumer, for the reason in this function's header.
      return (
        [
          "geojson",
          source.ground ?? "water",
          source.outline === "none" ? "plate" : "outlined",
          source.water ? "w" : "",
          source.rivers ? "r" : "",
          source.boundaries ? "b" : "",
          source.borders ? "B" : "",
          source.places ? "p" : "",
          source.graticule ?? "none",
        ].join(":") + glyphs
      );
    }
  }
}

export function buildMapStyle(options: BuildMapStyleOptions): Record<string, unknown> {
  const { mode, source, locale = "en" } = options;
  // The SOURCE's own atlas wins, because it is the more specific statement — the ground and the
  // letters drawn on it are one asset decision, and a caller self-hosting one is self-hosting both.
  const glyphs = source.glyphs ?? options.glyphs ?? GLYPHS_URL;
  const c = MAP_STYLE_COLORS[mode];

  /**
   * The caller's own geometry AS the ground — a real plate, four strata deep.
   *
   * The seam (`DATA_INSERTION_LAYER_ID`) sits in the same place as in every other mode, so a data
   * layer's `addLayer(layer, before)` lands UNDER the labels and OVER the land in all three. A
   * `geojson` ground plus a choropleth on top is a legal, and very common, combination.
   */
  if (source.kind === "geojson") {
    const label = labelExpression(locale);
    // Decision 5: what is not land is sea, and the sea is blue. `"page"` is the escape for a plate
    // that is not geography (a floor, a bowl, a seating chart) — see the union's own note.
    const ground = source.ground === "page" ? c.background : c.water;
    const layers: Record<string, unknown>[] = [
      { id: "background", type: "background", paint: { "background-color": ground } },
      { id: "land", type: "fill", source: `${BASEMAP_SOURCE_ID}-land`, paint: { "fill-color": c.land } },
    ];

    if (source.water) {
      layers.push({
        id: "water",
        type: "fill",
        source: `${BASEMAP_SOURCE_ID}-water`,
        // The SAME role as the surround, so a lake and the sea are one substance. Two blues would
        // read as two kinds of water and there is only one.
        paint: { "fill-color": c.water },
      });
    }

    if (source.rivers) {
      layers.push({
        id: "waterway",
        type: "line",
        source: `${BASEMAP_SOURCE_ID}-rivers`,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          // The DARKER water role, not the fill's: a river is a hairline and a hairline in the lake
          // colour is invisible. Same pair the vector ground uses, for the same reason.
          "line-color": c.waterway,
          "line-width": lineWidth([
            [3, 0.4],
            [7, 0.9],
            [11, 1.6],
          ]),
        },
      });
    }

    /* A latitude/longitude grid, generated rather than taken as data: it is a function of two
     * numbers, so asking a caller to ship a collection of straight lines would be asking them to
     * carry something we can compute exactly. Drawn UNDER every boundary — it is a measuring aid,
     * and it must never compete with an edge that means something. */
    if (source.graticule && source.graticule !== "none") {
      layers.push({
        id: "graticule",
        type: "line",
        source: `${BASEMAP_SOURCE_ID}-graticule`,
        paint: {
          "line-color": c.boundaryRegion,
          "line-width": 0.5,
          // Faint enough to read as a grid rather than as geography. At full strength a 20° grid
          // out-reads every coastline on a world frame, which is the opposite of the point.
          "line-opacity": 0.35,
        },
      });
    }

    if (source.boundaries) {
      layers.push({
        id: "boundary-region",
        type: "line",
        source: `${BASEMAP_SOURCE_ID}-boundaries`,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.boundaryRegion,
          "line-width": lineWidth([
            [3, 0.4],
            [7, 0.7],
            [11, 1],
          ]),
          // Internal edges are a SETTING, not information — they must lose to whatever the data
          // layer paints on top of them, and at country zoom there are a lot of them.
          "line-opacity": 0.7,
        },
      });
    }

    if (source.borders) {
      layers.push({
        id: "boundary-country",
        type: "line",
        source: `${BASEMAP_SOURCE_ID}-borders`,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          // The emphatic edge — on a data map an international boundary must out-read every other
          // line on the ground, because it is the one the reader uses to find their country.
          "line-color": c.boundaryCountry,
          "line-width": lineWidth([
            [2, 0.6],
            [6, 1],
            [10, 1.5],
          ]),
        },
      });
    }

    if (source.outline !== "none") {
      layers.push({
        id: "land-outline",
        type: "line",
        source: `${BASEMAP_SOURCE_ID}-land`,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          // The country-boundary colour, because that is what a coastline drawn from an admin
          // collection IS. Held near a hairline: the geometry is the SETTING, and the markers or the
          // choropleth on top of it are the information.
          "line-color": c.boundaryCountry,
          "line-width": lineWidth([
            [3, 0.5],
            [6, 0.8],
            [10, 1.2],
          ]),
        },
      });
    }

    // The seam. Everything ABOVE it is chrome the data must not cover — which is why place labels
    // are pushed after it, exactly as the vector basemap pushes its own.
    layers.push({
      id: DATA_INSERTION_LAYER_ID,
      type: "background",
      paint: { "background-color": ground, "background-opacity": 0 },
    });

    if (source.places) {
      /* Rank drives THREE things, and it has to drive all three or it drives none: which labels
       * exist at this zoom (the filter), how big they are, and which one survives a collision
       * (`symbol-sort-key` — MapLibre places a lower key FIRST, so rank 0 wins). A collection with no
       * `rank` is entirely rank 0, which is the flat behaviour that shipped before. */
      const rank = ["coalesce", ["get", "rank"], 0];
      const isCapital = ["==", ["to-boolean", ["coalesce", ["get", "capital"], false]], true];
      const shared = {
        "text-field": label,
        "text-anchor": "top",
        "text-offset": [0, 0.5],
        "symbol-sort-key": rank,
        // A place plate is a point set with no collision hierarchy of its own, so the engine's is
        // the only thing stopping 400 overlapping names.
        "text-allow-overlap": false,
      };
      const paint = {
        "text-color": c.labelPlace,
        "text-halo-color": c.labelHalo,
        "text-halo-width": HALO_WIDTH,
        "text-halo-blur": 0.5,
      };

      layers.push(
        {
          id: "label-place",
          type: "symbol",
          source: `${BASEMAP_SOURCE_ID}-places`,
          // Every rank at once would put four hundred names on a world frame and the engine would drop
          // most of them arbitrarily. A ladder makes the thinning a DECISION: only the top rank at z3,
          // everything by z10.
          filter: ["all", ["!", isCapital], ["<=", rank, ["step", ["zoom"], 0, 4, 2, 6, 4, 8, 6, 10, 99]]],
          layout: {
            ...shared,
            "text-font": [FONT.regular],
            "text-size": textSize([
              [4, 10],
              [8, 12],
              [12, 14],
            ]),
          },
          paint: { ...paint, "text-color": c.labelPlaceMinor },
        },
        /* Capitals, above every other name and one step up in weight and size. Their own layer rather
         * than a `case` expression because `text-font` is a LAYOUT property: a data-driven font is not
         * expressible, so two ranks of type means two layers. */
        {
          id: "label-place-capital",
          type: "symbol",
          source: `${BASEMAP_SOURCE_ID}-places`,
          filter: isCapital,
          layout: {
            ...shared,
            "text-font": [FONT.bold],
            "text-size": textSize([
              [3, 11],
              [8, 13],
              [12, 15],
            ]),
          },
          paint,
        }
      );
    }

    return {
      version: 8,
      name: `jenosize-ui basemap (${mode}, geojson)`,
      glyphs,
      sources: {
        [`${BASEMAP_SOURCE_ID}-land`]: { type: "geojson", data: source.land },
        ...(source.water && { [`${BASEMAP_SOURCE_ID}-water`]: { type: "geojson", data: source.water } }),
        ...(source.rivers && { [`${BASEMAP_SOURCE_ID}-rivers`]: { type: "geojson", data: source.rivers } }),
        ...(source.boundaries && { [`${BASEMAP_SOURCE_ID}-boundaries`]: { type: "geojson", data: source.boundaries } }),
        ...(source.borders && { [`${BASEMAP_SOURCE_ID}-borders`]: { type: "geojson", data: source.borders } }),
        ...(source.places && { [`${BASEMAP_SOURCE_ID}-places`]: { type: "geojson", data: source.places } }),
        ...(source.graticule &&
          source.graticule !== "none" && {
            [`${BASEMAP_SOURCE_ID}-graticule`]: { type: "geojson", data: graticuleData(source.graticule === "fine" ? 10 : 20) },
          }),
      },
      layers,
    };
  }

  const label = labelExpression(locale);

  /** A text layer's shared chrome. Halo, letter-spacing and the `symbol` boilerplate that would
   *  otherwise be retyped a dozen times and drift on the tenth. */
  const textPaint = (color: string) => ({
    "text-color": color,
    "text-halo-color": c.labelHalo,
    "text-halo-width": HALO_WIDTH,
    // A halo with no blur has a hard edge that reads as a stroke; a little blur is what makes it
    // read as the page showing through.
    "text-halo-blur": 0.5,
  });

  const sourceSpec =
    source.kind === "tilejson"
      ? { type: "vector", url: source.url }
      : { type: "vector", tiles: [...source.tiles], minzoom: source.minzoom ?? 0, maxzoom: source.maxzoom ?? 14 };

  return {
    version: 8,
    name: `jenosize-ui basemap (${mode})`,
    glyphs,
    // No `sprite` key at all — see the header. An empty string here would make MapLibre fetch a
    // sprite from the page root and log a 404 per style load.
    sources: { [BASEMAP_SOURCE_ID]: sourceSpec },
    layers: [
      /* ── surfaces ───────────────────────────────────────────────────────── */
      {
        id: "background",
        type: "background",
        paint: { "background-color": c.background },
      },
      {
        // Wood and grass share one paint: at basemap weight the distinction is invisible and two
        // layers is two things to keep in step. `park` is separate only because it is a different
        // source-layer, not a different colour.
        id: "landcover",
        type: "fill",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "landcover",
        filter: ["match", ["get", "class"], ["wood", "grass", "scrub", "farmland"], true, false],
        paint: { "fill-color": c.greenspace },
      },
      {
        id: "park",
        type: "fill",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "park",
        paint: { "fill-color": c.greenspace },
      },
      {
        id: "water",
        type: "fill",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "water",
        // A tunnelled culvert is not visible water; drawing it puts a river through a hillside.
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: { "fill-color": c.water },
      },
      {
        id: "waterway",
        type: "line",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "waterway",
        filter: ["all", ["!=", ["get", "brunnel"], "tunnel"], ["match", ["get", "class"], ["river", "canal"], true, false]],
        layout: { "line-cap": "round" },
        paint: {
          "line-color": c.waterway,
          "line-width": lineWidth([
            [8, 0.6],
            [12, 1.4],
            [16, 3],
          ]),
        },
      },
      {
        // Buildings only exist in the tiles from z13, and below z14 they are a grey smear rather than
        // information — so the layer starts where it says something.
        id: "building",
        type: "fill",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "building",
        minzoom: 14,
        paint: {
          "fill-color": c.building,
          "fill-outline-color": c.buildingEdge,
          // Fading in avoids a hard pop of grey across the viewport at exactly z14.
          "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 1],
        },
      },

      /* ── roads. One colour step per class; the HIERARCHY is the width curve. ── */
      {
        id: "road-path",
        type: "line",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "transportation",
        minzoom: 13,
        filter: ["match", ["get", "class"], ["path", "track", "service"], true, false],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.roadPath,
          "line-width": lineWidth([
            [13, 0.5],
            [18, 3],
          ]),
        },
      },
      {
        id: "road-minor",
        type: "line",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "transportation",
        minzoom: 11,
        filter: ["match", ["get", "class"], ["minor", "tertiary"], true, false],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.roadMinor,
          "line-width": lineWidth([
            [11, 0.5],
            [14, 1.5],
            [18, 6],
          ]),
        },
      },
      {
        id: "road-major",
        type: "line",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "transportation",
        minzoom: 8,
        filter: ["match", ["get", "class"], ["primary", "secondary"], true, false],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.roadMajor,
          "line-width": lineWidth([
            [8, 0.6],
            [12, 1.6],
            [16, 5],
          ]),
        },
      },
      {
        // Motorway and trunk share `roadMajor`'s COLOUR and differ only in width — the header's
        // "roads differentiate by width, boundaries by colour" rule. Giving a motorway
        // `border-strong` would put it in competition with the country boundary at every zoom, and
        // the boundary is the line a reader is using to find their region.
        id: "road-motorway",
        type: "line",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "transportation",
        minzoom: 5,
        filter: ["match", ["get", "class"], ["motorway", "trunk"], true, false],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.roadMajor,
          "line-width": lineWidth([
            [5, 0.6],
            [10, 2],
            [14, 4],
            [18, 12],
          ]),
        },
      },

      /* ── boundaries ─────────────────────────────────────────────────────── */
      {
        // Sub-national: province / state / district. Dashed, because a solid line at this weight
        // reads as a road, and this is the edge a drill-down is about.
        id: "boundary-region",
        type: "line",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "boundary",
        minzoom: 4,
        filter: ["all", [">=", ["get", "admin_level"], 3], ["<=", ["get", "admin_level"], 6], ["!=", ["get", "maritime"], 1], ["!=", ["get", "disputed"], 1]],
        layout: { "line-join": "round" },
        paint: {
          "line-color": c.boundaryRegion,
          "line-dasharray": [3, 2],
          "line-width": lineWidth([
            [4, 0.5],
            [8, 1],
            [12, 1.5],
          ]),
        },
      },
      {
        // A country edge is the strongest line on the map — `border-strong`, the one role above
        // `border-primary`. `maritime != 1` keeps the ocean-side halves of a coastal border off the
        // water, where they read as a stray line in the sea.
        id: "boundary-country",
        type: "line",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1], ["!=", ["get", "disputed"], 1]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.boundaryCountry,
          "line-width": lineWidth([
            [1, 0.6],
            [6, 1.4],
            [12, 2.4],
          ]),
        },
      },

      /* ── the seam. Data goes BEFORE this; labels stay above it. ───────────
       * An empty `background` with zero opacity: it paints nothing, costs nothing, and gives
       * `addLayer(layer, before)` a real id to insert against. See DATA_INSERTION_LAYER_ID. */
      {
        id: DATA_INSERTION_LAYER_ID,
        type: "background",
        paint: { "background-color": c.background, "background-opacity": 0 },
      },

      /* ── labels ─────────────────────────────────────────────────────────── */
      {
        id: "label-water",
        type: "symbol",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "water_name",
        filter: ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false],
        layout: {
          "text-field": label,
          "text-font": [FONT.italic],
          "text-size": textSize([
            [4, 10],
            [10, 13],
          ]),
          "text-max-width": 6,
          "text-letter-spacing": 0.05,
        },
        paint: textPaint(c.labelWater),
      },
      {
        id: "label-road",
        type: "symbol",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "transportation_name",
        minzoom: 13,
        filter: ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary"], true, false],
        layout: {
          "text-field": label,
          "text-font": [FONT.regular],
          // Along the line, and rotating WITH the map — a road name that stays screen-upright
          // detaches from its road the moment the map is rotated.
          "symbol-placement": "line",
          "text-rotation-alignment": "map",
          "text-size": textSize([
            [13, 10],
            [18, 12],
          ]),
        },
        paint: textPaint(c.labelRoad),
      },
      {
        id: "label-place-minor",
        type: "symbol",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "place",
        minzoom: 9,
        filter: ["match", ["get", "class"], ["village", "suburb", "hamlet", "neighbourhood"], true, false],
        layout: {
          "text-field": label,
          "text-font": [FONT.regular],
          "text-size": textSize([
            [9, 10],
            [14, 13],
          ]),
          "text-max-width": 8,
        },
        paint: textPaint(c.labelPlaceMinor),
      },
      {
        id: "label-place",
        type: "symbol",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "place",
        minzoom: 5,
        filter: ["match", ["get", "class"], ["city", "town"], true, false],
        layout: {
          "text-field": label,
          "text-font": [FONT.regular],
          "text-size": textSize([
            [5, 11],
            [10, 14],
            [14, 17],
          ]),
          "text-max-width": 8,
          // There is no dot to sit above (no sprite — see the header), so the label centres on the
          // point rather than hanging below an anchor that is not drawn.
          "text-anchor": "center",
        },
        paint: textPaint(c.labelPlace),
      },
      {
        // Province / state names. Uppercase ＋ letter-spacing is the cartographic convention for an
        // administrative area, and it is what keeps these distinguishable from a city label without
        // spending a second colour or the one remaining weight.
        id: "label-region",
        type: "symbol",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "place",
        minzoom: 4,
        maxzoom: 10,
        filter: ["match", ["get", "class"], ["state", "province"], true, false],
        layout: {
          "text-field": label,
          "text-font": [FONT.regular],
          "text-size": textSize([
            [4, 10],
            [8, 13],
          ]),
          "text-max-width": 9,
          "text-letter-spacing": 0.12,
          // NOT `uppercase`: it is a no-op for Thai (which has no case) while mangling nothing, but
          // it also breaks nothing — so the transform stays off and the letter-spacing carries the
          // convention in every script. A style that only reads as "administrative" in Latin is
          // half a style for this component's actual audience.
        },
        paint: textPaint(c.labelRegion),
      },
      {
        id: "label-country",
        type: "symbol",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "place",
        maxzoom: 9,
        filter: ["==", ["get", "class"], "country"],
        layout: {
          "text-field": label,
          // The one emphasis step the atlas has. There is no Medium — see `glyphs.ts`.
          "text-font": [FONT.bold],
          "text-size": textSize([
            [2, 10],
            [6, 15],
          ]),
          "text-max-width": 7,
        },
        paint: textPaint(c.labelCountry),
      },
    ],
  };
}

/** OSM/ODbL attribution is a legal requirement, not a preference — which is why
 *  `attribution?: "compact" | "expanded"` has no `false` member (`00-overview.md` decision 11) and
 *  why we render the text ourselves rather than mounting MapLibre's control. The SOURCE's own
 *  attribution rides its TileJSON; this is the floor when a caller supplies raw tile URLs and there
 *  is no TileJSON to read one from. */
export const OSM_ATTRIBUTION = "© OpenStreetMap contributors";

/**
 * The credit the GROUND owes, derived from where the ground came from.
 *
 * Split out because one string was doing two jobs and got one of them wrong. `attribution` is
 * documented as "the caller's own credit line" and defaulted to the BASEMAP's, so a map drawing the
 * caller's own GeoJSON — no tiles, no network, not one byte of OSM — still printed
 * "© OpenStreetMap contributors". That is not a licence risk in the dangerous direction; it is a
 * false statement about provenance, which is the thing an attribution line exists to get right.
 *
 * Tiles credit OSM unconditionally, `geojson` credits nobody. A tile source pointed somewhere
 * non-OSM is over-credited rather than under-credited, and that is the correct way to be wrong here:
 * every layer this file builds names the **OpenMapTiles** schema, which is OSM-derived, so a tile
 * source that is not is the rare case — and the caller can still add their own line, which is what
 * the prop was always for.
 */
export function basemapAttribution(source: MapTileSource): string | undefined {
  return source.kind === "geojson" ? undefined : OSM_ATTRIBUTION;
}
