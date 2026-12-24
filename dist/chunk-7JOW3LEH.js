import { Card } from './chunk-6FGLABYH.js';
import { Skeleton } from './chunk-MTOTPAYZ.js';
import { Slider } from './chunk-PRWPFBA5.js';
import { Popover } from './chunk-XNXBO44X.js';
import { Checkbox } from './chunk-LKUAVDWP.js';
import { useLocaleConfig } from './chunk-YIHKQ63K.js';
import { Button } from './chunk-3ZZZPT5G.js';
import { ButtonUtility } from './chunk-MVF7FA4D.js';
import { FILL, SOLID, ACCENT } from './chunk-6T3QAO5K.js';
import { XIcon, PlusIcon, MinusIcon, CrosshairIcon, RotateCcwIcon, ChevronUpIcon, ChevronDownIcon, PauseIcon, PlayIcon, ChevronLeftIcon, LayersIcon, MinimizeIcon, MaximizeIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { devWarn, warnPositiveInt } from './chunk-SF3HCW4G.js';
import { __privateAdd, __privateSet, __privateGet } from './chunk-VHAA22YE.js';
import { useId, useState, useCallback, useMemo, useEffect, useRef, useReducer } from 'react';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';
import { createPortal } from 'react-dom';

// src/components/data-map/layers.ts
var MAP_OPACITY = { full: 1, strong: 0.8, medium: 0.6, faint: 0.35 };
function choroplethLayer(spec) {
  return { ...spec, kind: "choropleth" };
}
function pointsLayer(spec) {
  return { ...spec, kind: "points" };
}
function heatmapLayer(spec) {
  return { ...spec, kind: "heatmap" };
}
function linesLayer(spec) {
  return { ...spec, kind: "lines" };
}
function areasLayer(spec) {
  return { ...spec, kind: "areas" };
}
function rasterLayer(spec) {
  return { ...spec, kind: "raster" };
}
function isLevels(features) {
  return "levels" in features;
}
function toneOf(tone, datum, fallback = "brand") {
  if (tone === void 0) return fallback;
  return typeof tone === "function" ? tone(datum) : tone;
}

// src/components/data-map/glyphs.ts
var GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
var FONT = {
  /** Body labels — places, roads, water. */
  regular: "Noto Sans Regular",
  /** The one emphasis step available. Countries, and the current drill level's own label. */
  bold: "Noto Sans Bold",
  /** Hydrography, by century-old cartographic convention — which is how water labels stay legible
   *  without spending colour on them (see `gen-map-style.mjs`'s header). */
  italic: "Noto Sans Italic"
};
function labelExpression(locale) {
  const language = locale.split("-", 1)[0]?.toLowerCase() ?? "en";
  return [
    "coalesce",
    ["get", `name:${language}`],
    // Only useful when the requested language IS Latin-script; harmless otherwise, because
    // `coalesce` skips a missing property.
    ["get", "name:latin"],
    ["get", "name"]
  ];
}

// src/components/data-map/style-colors.generated.ts
var MAP_STYLE_COLORS = {
  light: {
    background: "#ffffff",
    water: "#eff6ff",
    waterway: "#bedbff",
    greenspace: "#f0fdf4",
    building: "#fafafa",
    buildingEdge: "#e5e5e5",
    land: "#fafafa",
    roadMajor: "#d4d4d4",
    roadMinor: "#e5e5e5",
    roadPath: "#f5f5f5",
    boundaryCountry: "#a1a1a1",
    boundaryRegion: "#d4d4d4",
    labelCountry: "#171717",
    labelRegion: "#404040",
    labelPlace: "#404040",
    labelPlaceMinor: "#525252",
    labelRoad: "#737373",
    labelWater: "#525252",
    labelHalo: "#ffffff",
    dataStroke: "#e5e5e5",
    dataHoverStroke: "#a1a1a1",
    dataSelectedStroke: "#9e77ed",
    dataNoDataStroke: "#a1a1a1",
    lineCasing: "#ffffff",
    pointCasing: "#ffffff",
    clusterEdge: "#a1a1a1",
    clusterText: "#171717"
  },
  dark: {
    background: "#0a0a0a",
    water: "#162456",
    waterway: "#193cb8",
    greenspace: "#032e15",
    building: "#171717",
    buildingEdge: "#262626",
    land: "#171717",
    roadMajor: "#404040",
    roadMinor: "#262626",
    roadPath: "#171717",
    boundaryCountry: "#525252",
    boundaryRegion: "#404040",
    labelCountry: "#fafafa",
    labelRegion: "#d4d4d4",
    labelPlace: "#d4d4d4",
    labelPlaceMinor: "#a1a1a1",
    labelRoad: "#a1a1a1",
    labelWater: "#a1a1a1",
    labelHalo: "#0a0a0a",
    dataStroke: "#262626",
    dataHoverStroke: "#525252",
    dataSelectedStroke: "#b692f6",
    dataNoDataStroke: "#525252",
    lineCasing: "#0a0a0a",
    pointCasing: "#0a0a0a",
    clusterEdge: "#525252",
    clusterText: "#fafafa"
  }
};
var MAP_SEQUENTIAL_SCALES = {
  light: {
    neutral: ["#d4d4d4", "#a1a1a1", "#737373", "#525252", "#404040"],
    brand: ["#d6bbfb", "#b692f6", "#9e77ed", "#7f56d9", "#6941c6"],
    success: ["#7bf1a8", "#05df72", "#00c950", "#00a63e", "#008236"],
    warning: ["#ffd230", "#ffb900", "#fe9a00", "#e17100", "#bb4d00"],
    error: ["#ffa2a2", "#ff6467", "#fb2c36", "#e7000b", "#c10007"],
    info: ["#8ec5ff", "#51a2ff", "#2b7fff", "#155dfc", "#1447e6"]
  },
  dark: {
    neutral: ["#404040", "#525252", "#737373", "#a1a1a1", "#d4d4d4"],
    brand: ["#6941c6", "#7f56d9", "#9e77ed", "#b692f6", "#d6bbfb"],
    success: ["#008236", "#00a63e", "#00c950", "#05df72", "#7bf1a8"],
    warning: ["#bb4d00", "#e17100", "#fe9a00", "#ffb900", "#ffd230"],
    error: ["#c10007", "#e7000b", "#fb2c36", "#ff6467", "#ffa2a2"],
    info: ["#1447e6", "#155dfc", "#2b7fff", "#51a2ff", "#8ec5ff"]
  }
};
var MAP_CLUSTER_FILLS = {
  light: {
    neutral: { fill: "#e5e5e5", text: "#171717" },
    brand: { fill: "#e9d7fe", text: "#171717" },
    success: { fill: "#b9f8cf", text: "#171717" },
    warning: { fill: "#fee685", text: "#171717" },
    error: { fill: "#ffc9c9", text: "#171717" },
    info: { fill: "#bedbff", text: "#171717" }
  },
  dark: {
    neutral: { fill: "#404040", text: "#fafafa" },
    brand: { fill: "#53389e", text: "#fafafa" },
    success: { fill: "#016630", text: "#fafafa" },
    warning: { fill: "#973c00", text: "#fafafa" },
    error: { fill: "#9f0712", text: "#fafafa" },
    info: { fill: "#193cb8", text: "#fafafa" }
  }
};
var MAP_TONE_COLORS = {
  light: {
    neutral: { soft: "#f5f5f5", fill: "#737373", strong: "#404040" },
    brand: { soft: "#f4ebff", fill: "#9e77ed", strong: "#6941c6" },
    success: { soft: "#dcfce7", fill: "#00c950", strong: "#008236" },
    warning: { soft: "#fef3c6", fill: "#fe9a00", strong: "#bb4d00" },
    error: { soft: "#ffe2e2", fill: "#fb2c36", strong: "#c10007" },
    info: { soft: "#dbeafe", fill: "#2b7fff", strong: "#1447e6" }
  },
  dark: {
    neutral: { soft: "#262626", fill: "#737373", strong: "#d4d4d4" },
    brand: { soft: "#42307d", fill: "#9e77ed", strong: "#d6bbfb" },
    success: { soft: "#0d542b", fill: "#00c950", strong: "#7bf1a8" },
    warning: { soft: "#7b3306", fill: "#fe9a00", strong: "#ffd230" },
    error: { soft: "#82181a", fill: "#fb2c36", strong: "#ffa2a2" },
    info: { soft: "#1c398e", fill: "#2b7fff", strong: "#8ec5ff" }
  }
};
var MAP_DIVERGING_SCALES = {
  light: {
    "error-success": ["#c10007", "#fb2c36", "#ffa2a2", "#fafafa", "#7bf1a8", "#00c950", "#008236"],
    "error-brand": ["#c10007", "#fb2c36", "#ffa2a2", "#fafafa", "#d6bbfb", "#9e77ed", "#6941c6"],
    "warning-brand": ["#bb4d00", "#fe9a00", "#ffd230", "#fafafa", "#d6bbfb", "#9e77ed", "#6941c6"]
  },
  dark: {
    "error-success": ["#ffa2a2", "#fb2c36", "#c10007", "#171717", "#008236", "#00c950", "#7bf1a8"],
    "error-brand": ["#ffa2a2", "#fb2c36", "#c10007", "#171717", "#6941c6", "#9e77ed", "#d6bbfb"],
    "warning-brand": ["#ffd230", "#fe9a00", "#bb4d00", "#171717", "#6941c6", "#9e77ed", "#d6bbfb"]
  }
};
var MAP_HEAT_SCALE = {
  light: ["#bedbff", "#2b7fff", "#9e77ed", "#fe9a00", "#e7000b"],
  dark: ["#193cb8", "#2b7fff", "#9e77ed", "#fe9a00", "#ff6467"]
};

// src/components/data-map/style.ts
var DEFAULT_MAP_SOURCE = { kind: "tilejson", url: "https://tiles.openfreemap.org/planet" };
var warnedDefaultSource = false;
function warnDefaultSource() {
  if (warnedDefaultSource) return;
  warnedDefaultSource = true;
  devWarn(
    "<DataMap> is using the DEFAULT basemap (OpenFreeMap). It is free and needs no key, and it has NO SLA \u2014 set `source` before shipping anything load-bearing. See docs/components/data-map.md \xA7 Choosing a tile source."
  );
}
var BASEMAP_SOURCE_ID = "jz-basemap";
var DATA_INSERTION_LAYER_ID = "jz-data-slot";
var lineWidth = (stops) => ["interpolate", ["linear"], ["zoom"], ...stops.flatMap(([zoom, width]) => [zoom, width])];
var textSize = (stops) => ["interpolate", ["linear"], ["zoom"], ...stops.flatMap(([zoom, size]) => [zoom, size])];
var HALO_WIDTH = 1.25;
var span = (from, to, by) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
var graticuleLine = (coordinates) => ({
  type: "Feature",
  properties: {},
  geometry: { type: "LineString", coordinates }
});
function graticuleData(step) {
  return {
    type: "FeatureCollection",
    features: [
      ...span(-180, 180, step).map((lng) => graticuleLine(span(-85, 85, 5).map((lat) => [lng, lat]))),
      ...span(-80, 80, step).map((lat) => graticuleLine(span(-180, 180, 5).map((lng) => [lng, lat])))
    ]
  };
}
function sourceKey(source) {
  const glyphs = source.glyphs ? `@${source.glyphs}` : "";
  switch (source.kind) {
    case "tilejson": {
      return `tilejson:${source.url}${glyphs}`;
    }
    case "tiles": {
      return `tiles:${source.tiles.join("|")}:${source.minzoom ?? ""}:${source.maxzoom ?? ""}${glyphs}`;
    }
    case "geojson": {
      return [
        "geojson",
        source.ground ?? "water",
        source.outline === "none" ? "plate" : "outlined",
        source.water ? "w" : "",
        source.rivers ? "r" : "",
        source.boundaries ? "b" : "",
        source.borders ? "B" : "",
        source.places ? "p" : "",
        source.graticule ?? "none"
      ].join(":") + glyphs;
    }
  }
}
function buildMapStyle(options) {
  const { mode, source, locale = "en" } = options;
  const glyphs = source.glyphs ?? options.glyphs ?? GLYPHS_URL;
  const c = MAP_STYLE_COLORS[mode];
  if (source.kind === "geojson") {
    const label2 = labelExpression(locale);
    const ground = source.ground === "page" ? c.background : c.water;
    const layers = [
      { id: "background", type: "background", paint: { "background-color": ground } },
      { id: "land", type: "fill", source: `${BASEMAP_SOURCE_ID}-land`, paint: { "fill-color": c.land } }
    ];
    if (source.water) {
      layers.push({
        id: "water",
        type: "fill",
        source: `${BASEMAP_SOURCE_ID}-water`,
        // The SAME role as the surround, so a lake and the sea are one substance. Two blues would
        // read as two kinds of water and there is only one.
        paint: { "fill-color": c.water }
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
            [11, 1.6]
          ])
        }
      });
    }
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
          "line-opacity": 0.35
        }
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
            [11, 1]
          ]),
          // Internal edges are a SETTING, not information — they must lose to whatever the data
          // layer paints on top of them, and at country zoom there are a lot of them.
          "line-opacity": 0.7
        }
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
            [10, 1.5]
          ])
        }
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
            [10, 1.2]
          ])
        }
      });
    }
    layers.push({
      id: DATA_INSERTION_LAYER_ID,
      type: "background",
      paint: { "background-color": ground, "background-opacity": 0 }
    });
    if (source.places) {
      const rank = ["coalesce", ["get", "rank"], 0];
      const isCapital = ["==", ["to-boolean", ["coalesce", ["get", "capital"], false]], true];
      const shared = {
        "text-field": label2,
        "text-anchor": "top",
        "text-offset": [0, 0.5],
        "symbol-sort-key": rank,
        // A place plate is a point set with no collision hierarchy of its own, so the engine's is
        // the only thing stopping 400 overlapping names.
        "text-allow-overlap": false
      };
      const paint = {
        "text-color": c.labelPlace,
        "text-halo-color": c.labelHalo,
        "text-halo-width": HALO_WIDTH,
        "text-halo-blur": 0.5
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
              [12, 14]
            ])
          },
          paint: { ...paint, "text-color": c.labelPlaceMinor }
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
              [12, 15]
            ])
          },
          paint
        }
      );
    }
    return {
      version: 8,
      name: `jenosize-ui basemap (${mode}, geojson)`,
      glyphs,
      sources: {
        [`${BASEMAP_SOURCE_ID}-land`]: { type: "geojson", data: source.land },
        ...source.water && { [`${BASEMAP_SOURCE_ID}-water`]: { type: "geojson", data: source.water } },
        ...source.rivers && { [`${BASEMAP_SOURCE_ID}-rivers`]: { type: "geojson", data: source.rivers } },
        ...source.boundaries && { [`${BASEMAP_SOURCE_ID}-boundaries`]: { type: "geojson", data: source.boundaries } },
        ...source.borders && { [`${BASEMAP_SOURCE_ID}-borders`]: { type: "geojson", data: source.borders } },
        ...source.places && { [`${BASEMAP_SOURCE_ID}-places`]: { type: "geojson", data: source.places } },
        ...source.graticule && source.graticule !== "none" && {
          [`${BASEMAP_SOURCE_ID}-graticule`]: { type: "geojson", data: graticuleData(source.graticule === "fine" ? 10 : 20) }
        }
      },
      layers
    };
  }
  const label = labelExpression(locale);
  const textPaint = (color) => ({
    "text-color": color,
    "text-halo-color": c.labelHalo,
    "text-halo-width": HALO_WIDTH,
    // A halo with no blur has a hard edge that reads as a stroke; a little blur is what makes it
    // read as the page showing through.
    "text-halo-blur": 0.5
  });
  const sourceSpec = source.kind === "tilejson" ? { type: "vector", url: source.url } : { type: "vector", tiles: [...source.tiles], minzoom: source.minzoom ?? 0, maxzoom: source.maxzoom ?? 14 };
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
        paint: { "background-color": c.background }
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
        paint: { "fill-color": c.greenspace }
      },
      {
        id: "park",
        type: "fill",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "park",
        paint: { "fill-color": c.greenspace }
      },
      {
        id: "water",
        type: "fill",
        source: BASEMAP_SOURCE_ID,
        "source-layer": "water",
        // A tunnelled culvert is not visible water; drawing it puts a river through a hillside.
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: { "fill-color": c.water }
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
            [16, 3]
          ])
        }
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
          "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 1]
        }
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
            [18, 3]
          ])
        }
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
            [18, 6]
          ])
        }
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
            [16, 5]
          ])
        }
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
            [18, 12]
          ])
        }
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
            [12, 1.5]
          ])
        }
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
            [12, 2.4]
          ])
        }
      },
      /* ── the seam. Data goes BEFORE this; labels stay above it. ───────────
       * An empty `background` with zero opacity: it paints nothing, costs nothing, and gives
       * `addLayer(layer, before)` a real id to insert against. See DATA_INSERTION_LAYER_ID. */
      {
        id: DATA_INSERTION_LAYER_ID,
        type: "background",
        paint: { "background-color": c.background, "background-opacity": 0 }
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
            [10, 13]
          ]),
          "text-max-width": 6,
          "text-letter-spacing": 0.05
        },
        paint: textPaint(c.labelWater)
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
            [18, 12]
          ])
        },
        paint: textPaint(c.labelRoad)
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
            [14, 13]
          ]),
          "text-max-width": 8
        },
        paint: textPaint(c.labelPlaceMinor)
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
            [14, 17]
          ]),
          "text-max-width": 8,
          // There is no dot to sit above (no sprite — see the header), so the label centres on the
          // point rather than hanging below an anchor that is not drawn.
          "text-anchor": "center"
        },
        paint: textPaint(c.labelPlace)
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
            [8, 13]
          ]),
          "text-max-width": 9,
          "text-letter-spacing": 0.12
          // NOT `uppercase`: it is a no-op for Thai (which has no case) while mangling nothing, but
          // it also breaks nothing — so the transform stays off and the letter-spacing carries the
          // convention in every script. A style that only reads as "administrative" in Latin is
          // half a style for this component's actual audience.
        },
        paint: textPaint(c.labelRegion)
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
            [6, 15]
          ]),
          "text-max-width": 7
        },
        paint: textPaint(c.labelCountry)
      }
    ]
  };
}
var OSM_ATTRIBUTION = "\xA9 OpenStreetMap contributors";
function basemapAttribution(source) {
  return source.kind === "geojson" ? void 0 : OSM_ATTRIBUTION;
}

// src/components/data-map/camera.ts
function resolveTransition(transition, reducedMotion) {
  if (reducedMotion) return "jump";
  return transition ?? "ease";
}
function warnCamera(target) {
  const { zoom, pitch, bearing } = target;
  if (zoom !== void 0 && (!Number.isFinite(zoom) || zoom < 0 || zoom > 24)) {
    devWarn(`<DataMap> camera zoom ${zoom} is outside MapLibre's 0\u201324 scale; the engine will clamp it.`);
  }
  if (pitch !== void 0 && (!Number.isFinite(pitch) || pitch < 0 || pitch > 85)) {
    devWarn(`<DataMap> camera pitch ${pitch} is outside MapLibre's 0\u201385 range; the engine will clamp it.`);
  }
  if (bearing !== void 0 && !Number.isFinite(bearing)) {
    devWarn(`<DataMap> camera bearing ${bearing} is not a finite number; it wraps, so any real angle is valid.`);
  }
}
function resolveMove(move, reducedMotion) {
  warnCamera(move);
  const transition = resolveTransition(move.transition, reducedMotion);
  if (transition === "jump") {
    const { duration: _duration, ...rest } = move;
    return { ...rest, transition };
  }
  return { ...move, transition };
}
function resolveFit(move, reducedMotion) {
  if (!reducedMotion) return move;
  return { ...move, duration: 0, intro: "instant" };
}
function chromePadding(chrome, minimum = 24) {
  const legend = chrome.legendWidth ?? 0;
  const controls = chrome.controlsWidth ?? 0;
  const onLeft = chrome.legendSide === "left";
  return {
    top: Math.max(minimum, chrome.breadcrumbHeight ?? 0),
    // Controls and the legend can share a side; the padding owed is whichever is wider, not the sum.
    right: Math.max(minimum, onLeft ? controls : Math.max(legend, controls)),
    // The attribution and the time bar BOTH sit along the bottom edge and the bar is the taller of
    // the two, so — as with the right edge — the debt is the larger, not the sum.
    bottom: Math.max(minimum, chrome.attributionHeight ?? 0, chrome.timeHeight ?? 0),
    left: Math.max(minimum, onLeft ? legend : 0)
  };
}
var TARGET = "pointer-events-auto pointer-coarse:p-3";
function MapChrome({ view, controls, labels, root, formatNumber }) {
  const has = (control) => controls.includes(control);
  const trail = view.drill.frames;
  return /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-3", children: [
    trail.length > 1 ? /* @__PURE__ */ jsx(Breadcrumb, { view, labels }) : /* @__PURE__ */ jsx("span", {}),
    /* @__PURE__ */ jsxs("div", { className: "pointer-events-auto flex items-start gap-1", children: [
      has("layers") && view.layers.length > 1 ? /* @__PURE__ */ jsx(LayersPanel, { view, labels, formatNumber }) : null,
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1", children: [
        has("zoom") ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(
            ButtonUtility,
            {
              size: "sm",
              className: TARGET,
              icon: /* @__PURE__ */ jsx(PlusIcon, {}),
              tooltip: labels.zoomIn,
              onClick: () => view.setCamera({ zoom: view.camera.zoom + 1 })
            }
          ),
          /* @__PURE__ */ jsx(
            ButtonUtility,
            {
              size: "sm",
              className: TARGET,
              icon: /* @__PURE__ */ jsx(MinusIcon, {}),
              tooltip: labels.zoomOut,
              onClick: () => view.setCamera({ zoom: view.camera.zoom - 1 })
            }
          )
        ] }) : null,
        has("fitData") ? /* @__PURE__ */ jsx(ButtonUtility, { size: "sm", className: TARGET, icon: /* @__PURE__ */ jsx(CrosshairIcon, {}), tooltip: labels.fitToData, onClick: () => view.fitTo("data") }) : null,
        has("reset") ? (
          // A RETURN arrow, not the expand glyph it used to wear. `reset` puts the camera back where
          // the map opened; `fullscreen` is the one that expands, and the two shared an icon for as
          // long as only one of them existed.
          /* @__PURE__ */ jsx(ButtonUtility, { size: "sm", className: TARGET, icon: /* @__PURE__ */ jsx(RotateCcwIcon, {}), tooltip: labels.resetView, onClick: () => view.resetView() })
        ) : null,
        has("fullscreen") ? /* @__PURE__ */ jsx(FullscreenButton, { root, labels }) : null
      ] })
    ] })
  ] });
}
function FullscreenButton({ root, labels }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const sync = () => setActive(document.fullscreenElement === root);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [root]);
  if (!root || typeof document === "undefined" || !document.fullscreenEnabled) return null;
  const label = active ? labels.exitFullscreen : labels.fullscreen;
  return /* @__PURE__ */ jsx(
    ButtonUtility,
    {
      size: "sm",
      className: TARGET,
      icon: active ? /* @__PURE__ */ jsx(MinimizeIcon, {}) : /* @__PURE__ */ jsx(MaximizeIcon, {}),
      ...active ? {} : { tooltip: label },
      "aria-label": label,
      "aria-pressed": active,
      onClick: () => {
        if (active) void document.exitFullscreen().catch(() => {
        });
        else void root.requestFullscreen().catch(() => {
        });
      }
    }
  );
}
function Breadcrumb({ view, labels }) {
  const trail = view.drill.frames;
  return /* @__PURE__ */ jsx(Card, { variant: "outlined", shadow: "sm", padding: "none", className: "pointer-events-auto", children: /* @__PURE__ */ jsxs("nav", { className: "flex items-center gap-1 px-2 py-1.5", children: [
    /* @__PURE__ */ jsx(ButtonUtility, { size: "xs", variant: "tertiary", icon: /* @__PURE__ */ jsx(ChevronLeftIcon, {}), tooltip: labels.drillUp, onClick: () => view.drillUp() }),
    trail.map((frame, index) => {
      const current = index === trail.length - 1;
      const label = frame.parentLabel ?? labels.drillRoot;
      return /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
        index > 0 ? /* @__PURE__ */ jsx("span", { className: "text-xs text-quaternary", children: "/" }) : null,
        current ? (
          // Where you already are: a control to here is a no-op that would still take a tab
          // stop, so it is marked and left inert.
          /* @__PURE__ */ jsx("span", { className: "rounded-sm px-1 text-xs font-semibold text-primary", "aria-current": "page", children: label })
        ) : (
          /* A real destination. `drillUp(index)` jumps straight to that DEPTH — these were
             inert `<span>`s, so a four-level trail took three presses of the back button to
             get home and the crumbs were decoration. */
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              className: "rounded-sm px-1 text-xs text-tertiary outline-focus-ring hover:text-secondary_hover focus-visible:outline-2 focus-visible:outline-offset-2",
              "aria-label": labels.drillTo({ level: label }),
              onClick: () => view.drillUp(index),
              children: label
            }
          )
        )
      ] }, `${frame.level}-${index}`);
    })
  ] }) });
}
function LayersPanel({
  view,
  labels,
  formatNumber
}) {
  return /* @__PURE__ */ jsx(
    Popover,
    {
      size: "panel",
      padding: "sm",
      side: "bottom",
      align: "end",
      trigger: /* @__PURE__ */ jsx(ButtonUtility, { size: "sm", className: TARGET, icon: /* @__PURE__ */ jsx(LayersIcon, {}), tooltip: labels.layers }),
      children: /* @__PURE__ */ jsxs("div", { className: "flex w-56 flex-col gap-2", children: [
        /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-secondary", children: labels.layers }),
        view.layers.map((layer) => /* @__PURE__ */ jsx(
          Checkbox,
          {
            size: "md",
            checked: layer.visible,
            label: layer.label,
            hint: layer.renderedCount > 0 ? formatNumber(layer.renderedCount) : void 0,
            "aria-label": layer.visible ? labels.hideLayer({ layer: layer.label }) : labels.showLayer({ layer: layer.label }),
            onCheckedChange: (checked) => view.setLayerVisible(layer.id, checked)
          },
          layer.id
        ))
      ] })
    }
  );
}

// src/components/data-map/cluster.ts
function clusterPoints(points, zoom, options = {}) {
  const radius = options.radius ?? 48;
  const maxZoom = options.maxZoom ?? 14;
  if (zoom > maxZoom || radius <= 0) {
    return points.map((point) => ({ id: point.id, x: point.x, y: point.y, members: [point] }));
  }
  const cells = /* @__PURE__ */ new Map();
  for (const point of points) {
    const key = `${Math.floor(point.x / radius)}:${Math.floor(point.y / radius)}`;
    const bucket = cells.get(key);
    if (bucket) bucket.push(point);
    else cells.set(key, [point]);
  }
  const clusters = [];
  for (const members of cells.values()) {
    const first = members[0];
    if (!first) continue;
    if (members.length === 1) {
      clusters.push({ id: first.id, x: first.x, y: first.y, members });
      continue;
    }
    let sumX = 0;
    let sumY = 0;
    for (const member of members) {
      sumX += member.x;
      sumY += member.y;
    }
    clusters.push(assemble(members, sumX / members.length, sumY / members.length));
  }
  return deoverlap(clusters, radius);
}
function assemble(members, x, y) {
  const ids = members.map((member) => member.id);
  ids.sort((a, b) => a.localeCompare(b));
  return { id: `cluster:${ids.join("|")}`, x, y, members };
}
var DEOVERLAP_PASSES = 4;
function deoverlap(clusters, radius) {
  const minimum = radius;
  let current = clusters;
  for (let pass = 0; pass < DEOVERLAP_PASSES; pass++) {
    const { merged, anyMerge } = mergePass(current, minimum);
    current = merged;
    if (!anyMerge) break;
  }
  return current;
}
function mergePass(clusters, minimum) {
  const sorted = [...clusters];
  sorted.sort((a, b) => a.x - b.x || a.y - b.y || a.id.localeCompare(b.id));
  const merged = [];
  const taken = /* @__PURE__ */ new Set();
  let anyMerge = false;
  for (const [i, cluster] of sorted.entries()) {
    if (taken.has(i)) continue;
    const grown = absorb(sorted, i, taken, minimum);
    const same = grown.members.length === cluster.members.length;
    if (!same) anyMerge = true;
    merged.push(same ? cluster : assemble(grown.members, grown.sumX / grown.members.length, grown.sumY / grown.members.length));
  }
  return { merged, anyMerge };
}
function absorb(clusters, i, taken, minimum) {
  const start = clusters[i];
  if (!start) return { members: [], sumX: 0, sumY: 0 };
  let members = start.members;
  let sumX = start.x * start.members.length;
  let sumY = start.y * start.members.length;
  for (let j = i + 1; j < clusters.length; j++) {
    if (taken.has(j)) continue;
    const other = clusters[j];
    if (!other) continue;
    const centreX = sumX / members.length;
    if (other.x - centreX > minimum) break;
    if (Math.hypot(other.x - centreX, other.y - sumY / members.length) >= minimum) continue;
    taken.add(j);
    members = [...members, ...other.members];
    sumX += other.x * other.members.length;
    sumY += other.y * other.members.length;
  }
  return { members, sumX, sumY };
}

// src/components/data-map/engine.ts
var wrap = (map) => map;
var raw = (instance) => instance;
var enginePromise;
async function loadEngine() {
  enginePromise ??= (async () => {
    const m = await import('maplibre-gl');
    return { Map: m.Map, Marker: m.Marker };
  })();
  return enginePromise;
}
function isEngineLoaded() {
  return enginePromise !== void 0;
}
function isEngineSupported() {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    const lose = gl?.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}
function defined(options) {
  const out = {};
  for (const [key, value] of Object.entries(options)) {
    if (value !== void 0) out[key] = value;
  }
  return out;
}
var lngLat = (t) => [t[0], t[1]];
var bounds = (b) => [
  [b[0], b[1]],
  [b[2], b[3]]
];
var padding = (p) => p ? { top: p.top, right: p.right, bottom: p.bottom, left: p.left } : void 0;
function createMap(engine, init) {
  const framing = init.bounds ? defined({ padding: padding(init.fitPadding), maxZoom: init.fitMaxZoom }) : void 0;
  const map = new engine.Map(
    defined({
      container: init.container,
      style: init.style,
      center: init.center ? lngLat(init.center) : [0, 0],
      zoom: init.zoom ?? 1,
      bearing: init.bearing ?? 0,
      pitch: init.pitch ?? 0,
      minZoom: init.minZoom,
      maxZoom: init.maxZoom,
      maxBounds: init.maxBounds ? bounds(init.maxBounds) : void 0,
      // MapLibre lets `bounds` override `center`/`zoom`, and it resolves BEFORE the first paint —
      // which is the whole point: nothing else can put the opening frame in front of the reader
      // rather than behind a post-`load` correction.
      bounds: init.bounds ? bounds(init.bounds) : void 0,
      fitBoundsOptions: framing,
      // Removes the WIDGET. The attribution TEXT is legally required and our own chrome renders it.
      attributionControl: false,
      // Not required by MapLibre's licence — it is opt-in upstream — and we do not display it.
      maplibreLogo: false,
      // A map in a scrolling page must not eat the wheel: ⌘/ctrl+wheel zooms, a two-finger drag pans.
      // The same reasoning already refused `embla-carousel-wheel-gestures` in the carousel.
      cooperativeGestures: init.cooperativeGestures ?? true,
      // `prefers-reduced-motion` is handled by the CAMERA layer, not here — this flag would also kill
      // the cross-fade of tile loading, which is not the motion anyone was complaining about.
      fadeDuration: init.fadeDuration,
      // D4 / correction C1 — the engine's own chrome, in the app's language. See `MapInit.locale`.
      locale: init.locale
    })
  );
  return wrap(map);
}
function destroyMap(instance) {
  if (!instance) return;
  const map = raw(instance);
  try {
    map.remove();
  } catch {
  }
}
function onMapEvent(instance, event, listener) {
  const map = raw(instance);
  map.on(event, listener);
  return () => {
    try {
      map.off(event, listener);
    } catch {
    }
  };
}
function getCamera(instance) {
  const map = raw(instance);
  const c = map.getCenter();
  return { center: [c.lng, c.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
}
function moveCamera(instance, move) {
  const map = raw(instance);
  const target = defined({
    center: move.center ? lngLat(move.center) : void 0,
    zoom: move.zoom,
    bearing: move.bearing,
    pitch: move.pitch,
    padding: padding(move.padding)
  });
  if (move.transition === "fly") {
    map.flyTo(defined({ ...target, duration: move.duration }));
    return;
  }
  if (move.transition === "ease") {
    map.easeTo(defined({ ...target, duration: move.duration }));
    return;
  }
  map.jumpTo(target);
}
function fitBounds(instance, move) {
  if (move.bounds.some((n) => !Number.isFinite(n))) return false;
  const map = raw(instance);
  const container = map.getContainer();
  const width = container?.clientWidth ?? 0;
  const height = container?.clientHeight ?? 0;
  if (width <= 0 || height <= 0) return false;
  const requested = move.padding;
  let fitted = requested;
  if (requested) {
    const horizontal = requested.left + requested.right;
    const vertical = requested.top + requested.bottom;
    const scaleX = horizontal > 0 ? Math.min(1, width * 0.8 / horizontal) : 1;
    const scaleY = vertical > 0 ? Math.min(1, height * 0.8 / vertical) : 1;
    fitted = {
      top: Math.floor(requested.top * scaleY),
      right: Math.floor(requested.right * scaleX),
      bottom: Math.floor(requested.bottom * scaleY),
      left: Math.floor(requested.left * scaleX)
    };
  }
  try {
    const instant = move.intro === "instant";
    const linear = instant ? true : void 0;
    const duration = move.duration ?? (instant ? 0 : void 0);
    if (move.fit !== "cover") {
      map.fitBounds(bounds(move.bounds), defined({ padding: padding(fitted), duration, maxZoom: move.maxZoom, linear }));
      return true;
    }
    const camera = map.cameraForBounds(bounds(move.bounds), defined({ padding: padding(fitted), maxZoom: move.maxZoom }));
    if (!camera || camera.zoom === void 0) {
      map.fitBounds(bounds(move.bounds), defined({ padding: padding(fitted), duration, maxZoom: move.maxZoom, linear }));
      return true;
    }
    const [west, south, east, north] = move.bounds;
    const mercatorY = (lat) => {
      const clamped = Math.max(-85.05, Math.min(85.05, lat));
      const sin = Math.sin(clamped * Math.PI / 180);
      return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
    };
    const spanX = Math.abs(east - west) / 360;
    const spanY = Math.abs(mercatorY(north) - mercatorY(south));
    const usableWidth = Math.max(1, width - (fitted?.left ?? 0) - (fitted?.right ?? 0));
    const usableHeight = Math.max(1, height - (fitted?.top ?? 0) - (fitted?.bottom ?? 0));
    const delta = spanX > 0 && spanY > 0 ? Math.abs(Math.log2(usableWidth * spanY / (usableHeight * spanX))) : 0;
    const zoom = Math.min((move.maxZoom ?? 24) + 4, camera.zoom + Math.min(delta, 3));
    map.easeTo(defined({ center: camera.center, zoom, duration }));
    return true;
  } catch {
    return false;
  }
}
function addSource(instance, id, spec, layers = [], beforeLayerId) {
  const map = raw(instance);
  map.addSource(id, spec);
  for (const layer of layers) {
    const before = beforeLayerId && map.getLayer(beforeLayerId) ? beforeLayerId : void 0;
    map.addLayer(layer, before);
  }
}
function removeSourceAndLayers(instance, id, layerIds) {
  const map = raw(instance);
  for (const layerId2 of layerIds) {
    try {
      if (map.getLayer(layerId2)) map.removeLayer(layerId2);
    } catch {
    }
  }
  try {
    if (map.getSource(id)) map.removeSource(id);
  } catch {
  }
}
function setSourceData(instance, id, data) {
  const source = raw(instance).getSource(id);
  source?.setData?.(data);
}
function setPaint(instance, layerId2, property, value) {
  try {
    raw(instance).setPaintProperty(layerId2, property, value);
  } catch {
  }
}
function setLayerVisibility(instance, layerId2, visible) {
  try {
    raw(instance).setLayoutProperty(layerId2, "visibility", visible ? "visible" : "none");
  } catch {
  }
}
function hasLayer(instance, layerId2) {
  try {
    return raw(instance).getLayer(layerId2) !== void 0;
  } catch {
    return false;
  }
}
function getBounds(instance) {
  const b = raw(instance).getBounds();
  return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
}
function isMapIdle(instance) {
  try {
    return raw(instance).loaded();
  } catch {
    return false;
  }
}
function pendingSources(instance) {
  try {
    const map = raw(instance);
    const style = map.style;
    const reasons = [];
    if (map._styleDirty) reasons.push("styleDirty");
    if (map._sourcesDirty) reasons.push("sourcesDirty");
    if (style?._loaded === false) reasons.push("styleNotLoaded");
    const updating = Object.keys(style?._updatedSources ?? {});
    for (const id of updating) reasons.push(`updating:${id}`);
    if (style?.imageManager?.isLoaded?.() === false) reasons.push("imagesNotLoaded");
    const managers = Object.entries(style?.tileManagers ?? {});
    for (const [id, manager] of managers) if (manager.loaded?.() === false) reasons.push(`source:${id}`);
    return reasons;
  } catch {
    return [];
  }
}
function hasSource(instance, id) {
  try {
    return raw(instance).getSource(id) !== void 0;
  } catch {
    return false;
  }
}
function setFeatureState(instance, sourceId, featureId, state) {
  try {
    raw(instance).setFeatureState({ source: sourceId, id: featureId }, state);
  } catch {
  }
}
function clearFeatureState(instance, sourceId) {
  try {
    raw(instance).removeFeatureState({ source: sourceId });
  } catch {
  }
}
async function createMarker(instance, position, options) {
  const engine = await loadEngine();
  const element = document.createElement("div");
  element.style.position = "absolute";
  element.style.top = "0";
  element.style.left = "0";
  element.style.willChange = "transform";
  const marker = new engine.Marker({ element, anchor: options?.anchor ?? "center" }).setLngLat(lngLat(position)).addTo(raw(instance));
  return {
    element,
    setPosition: (next) => marker.setLngLat(lngLat(next)),
    remove: () => {
      try {
        marker.remove();
      } catch {
      }
    }
  };
}
function projectPoint(instance, position) {
  const point = raw(instance).project(lngLat(position));
  return { x: point.x, y: point.y };
}
function swapStyle(instance, next, carry) {
  const map = raw(instance);
  const sourceIds = carry?.sourceIds ?? [];
  const layerIds = carry?.layerIds ?? [];
  if (sourceIds.length === 0 && layerIds.length === 0) {
    map.setStyle(next, { diff: true });
    return;
  }
  map.setStyle(next, {
    diff: true,
    transformStyle: (previous, incoming) => {
      if (!previous) return incoming;
      const sources = { ...incoming.sources };
      for (const id of sourceIds) {
        const carried = previous.sources?.[id];
        if (carried) sources[id] = carried;
      }
      const keep = new Set(layerIds);
      const carriedLayers = (previous.layers ?? []).filter((l) => keep.has(l.id));
      const layers = [...incoming.layers ?? []];
      const at = layers.findIndex((l) => l.id === carry.beforeLayerId) ;
      if (at === -1) layers.push(...carriedLayers);
      else layers.splice(at, 0, ...carriedLayers);
      return { ...incoming, sources, layers };
    }
  });
}
function stopCamera(instance) {
  try {
    raw(instance).stop();
  } catch {
  }
}
function redraw(instance) {
  try {
    raw(instance).resize();
  } catch {
  }
}
function toRenderedFeature(f) {
  return {
    id: f.id === void 0 ? void 0 : String(f.id),
    properties: f.properties ?? {},
    layerId: f.layer?.id ?? "",
    sourceId: f.source ?? ""
  };
}
function queryAt(instance, point, layerIds) {
  try {
    const found = raw(instance).queryRenderedFeatures([point.x, point.y], layerIds ? { layers: [...layerIds] } : void 0);
    return found.map(toRenderedFeature);
  } catch {
    return [];
  }
}
var HIT_PAD = "absolute left-1/2 top-1/2 size-11 -translate-x-1/2 -translate-y-1/2 -z-1";
var CASING = "ring-2 ring-bg-primary";
var SELECTED = "shadow-lg ring-2 ring-focus-ring";
var DOT_MIN = 8;
var DOT_MAX = 32;
function dotSize(scale) {
  if (scale === void 0) return 12;
  const clamped = Math.min(1, Math.max(0, scale));
  return Math.round(DOT_MIN + (DOT_MAX - DOT_MIN) * Math.sqrt(clamped));
}
function MapMarker({ shape, tone, name, scale, selected, children }) {
  const size = dotSize(scale);
  const inner = (() => {
    switch (shape) {
      case "dot": {
        return /* @__PURE__ */ jsx("span", { className: cn("block rounded-full", FILL[tone], CASING, selected && SELECTED), style: { width: size, height: size }, "aria-hidden": true });
      }
      case "ring": {
        return /* @__PURE__ */ jsx(
          "span",
          {
            className: cn("block rounded-full bg-primary", ACCENT[tone], CASING, selected && SELECTED),
            style: { width: size, height: size, borderWidth: Math.max(3, size / 4), borderStyle: "solid", borderColor: "currentColor" },
            "aria-hidden": true
          }
        );
      }
      case "teardrop": {
        return /* @__PURE__ */ jsx(
          "span",
          {
            className: cn("block rotate-45 rounded-tl-full rounded-tr-full rounded-br-full", FILL[tone], CASING, selected && SELECTED),
            style: { width: size, height: size },
            "aria-hidden": true
          }
        );
      }
      case "icon":
      case "avatar": {
        return /* @__PURE__ */ jsx("span", { className: cn("flex items-center justify-center rounded-full bg-primary p-1 shadow-md", CASING, selected && SELECTED), children });
      }
      case "label": {
        return /* @__PURE__ */ jsx("span", { className: cn("block max-w-40 truncate rounded-full px-2 py-0.5 text-xs font-medium shadow-sm", SOLID[tone], CASING, selected && SELECTED), children: name });
      }
      case "pin": {
        return /* @__PURE__ */ jsx(
          "span",
          {
            className: cn("flex items-center justify-center rounded-full shadow-md", FILL[tone], CASING, selected && SELECTED),
            style: { width: size + 4, height: size + 4 },
            children: /* @__PURE__ */ jsx("span", { className: "size-1.5 rounded-full bg-fg-white/80", "aria-hidden": true })
          }
        );
      }
    }
  })();
  return /* @__PURE__ */ jsxs("span", { className: cn("relative isolate inline-flex items-center justify-center", selected && "z-10", shape === "teardrop" && "-translate-y-1/2"), children: [
    /* @__PURE__ */ jsx("span", { className: HIT_PAD, "aria-hidden": true }),
    inner
  ] });
}
var BUBBLE = [36, 44, 56];
var BUBBLE_FILL = {
  neutral: "bg-utility-neutral-200 text-primary",
  brand: "bg-utility-brand-200 text-primary",
  success: "bg-utility-green-200 text-primary",
  warning: "bg-utility-amber-200 text-primary",
  error: "bg-utility-red-200 text-primary",
  info: "bg-utility-blue-200 text-primary"
};
var BUBBLE_EDGE = "border border-strong";
function ClusterBubble({ count, band, tone, label, onClick }) {
  const size = BUBBLE[band];
  return /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      className: cn(
        "relative flex items-center justify-center rounded-full text-xs font-semibold tabular-nums shadow-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        BUBBLE_FILL[tone],
        BUBBLE_EDGE,
        CASING
      ),
      style: { width: size, height: size },
      "aria-label": label,
      onClick,
      children: [
        /* @__PURE__ */ jsx("span", { className: HIT_PAD, "aria-hidden": true }),
        count
      ]
    }
  );
}
function clusterBand(count, largest) {
  if (largest <= 1) return 0;
  const position = Math.log(count) / Math.log(largest);
  if (position < 0.5) return 0;
  if (position < 0.8) return 1;
  return 2;
}

// src/components/data-map/bins.ts
function quantileAt(sorted, q) {
  if (sorted.length === 0) return 0;
  const position = (sorted.length - 1) * q;
  const low = Math.floor(position);
  const high = Math.ceil(position);
  const a = sorted[low] ?? 0;
  const b = sorted[high] ?? a;
  return a + (b - a) * (position - low);
}
function edgesToBins(rawEdges, requested) {
  const edges = [];
  for (const edge of rawEdges) {
    const last = edges.at(-1);
    if (last === void 0 || edge > last) edges.push(edge);
  }
  if (edges.length <= 1) {
    const only = edges[0] ?? 0;
    return { bins: [{ index: 0, min: only, max: only }], requested, collapsed: requested > 1 };
  }
  const bins = [];
  const lower = edges.slice(0, -1);
  for (const [i, min] of lower.entries()) {
    bins.push({ index: i, min, max: edges[i + 1] ?? min });
  }
  return { bins, requested, collapsed: bins.length < requested };
}
function computeBins(values, strategy = "quantile", count = 6) {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return { bins: [], requested: count, collapsed: false };
  if (Array.isArray(strategy)) {
    const explicit = [...strategy];
    explicit.sort((a, b) => a - b);
    return edgesToBins(explicit, explicit.length - 1);
  }
  const sorted = [...finite];
  sorted.sort((a, b) => a - b);
  if (strategy === "equal") {
    const min = sorted[0] ?? 0;
    const max = sorted.at(-1) ?? min;
    const step = (max - min) / count;
    return edgesToBins(
      Array.from({ length: count + 1 }, (_, i) => min + step * i),
      count
    );
  }
  return edgesToBins(
    Array.from({ length: count + 1 }, (_, i) => quantileAt(sorted, i / count)),
    count
  );
}
function binOf(bins, value) {
  if (bins.length === 0) return void 0;
  const first = bins[0];
  if (first === void 0) return void 0;
  if (value < first.min) return 0;
  for (let i = bins.length - 1; i >= 0; i--) {
    const bin = bins[i];
    if (bin && value >= bin.min) return i;
  }
  return 0;
}
function scaleColor(scale, index, count) {
  if (scale.length === 0) return void 0;
  if (count <= 1) return scale.at(-1);
  const position = Math.round(index / (count - 1) * (scale.length - 1));
  return scale[Math.min(Math.max(position, 0), scale.length - 1)];
}

// src/components/data-map/scale.ts
var ENGINE_BLIND = /\b(var|oklch|oklab|lab|lch|hwb|color-mix|color)\s*\(/;
function warnEngineColor(where, value) {
  const blind = ENGINE_BLIND.exec(value);
  if (blind) {
    devWarn(
      `<DataMap> ${where} is "${value}". MapLibre paints from JSON, not from CSS: it cannot resolve \`${blind[1]}(\u2026)\` and drops the declaration SILENTLY, so the layer would paint its default. Pass a resolved colour \u2014 "#7f56d9", "rgb(127 86 217)", "hsl(258 68% 59%)" or a named colour. (\`token()\` is for the chart family, whose colour is a CSS value.)`
    );
    return;
  }
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) {
    devWarn(`<DataMap> ${where} is "${value}", which is not a CSS colour.`);
  }
}
function checkRamp(where, colors) {
  for (const [i, color] of colors.entries()) warnEngineColor(`${where}[${i}]`, color);
  return colors;
}
function rampColors(ramp, mode) {
  if (ramp === void 0) return MAP_SEQUENTIAL_SCALES[mode].brand;
  if (typeof ramp === "string") return MAP_SEQUENTIAL_SCALES[mode][ramp];
  return checkRamp("scale.ramp", ramp);
}
function divergingColors(ramp, mode) {
  if (ramp === void 0) return MAP_DIVERGING_SCALES[mode]["error-success"];
  if (typeof ramp === "string") return MAP_DIVERGING_SCALES[mode][ramp];
  return checkRamp("scale.ramp", ramp);
}
var CATEGORY_TONES = ["brand", "info", "success", "warning", "error", "neutral"];
function warnCategoryCount(categories) {
  const unspecified = categories.filter((c) => c.color === void 0 && c.tone === void 0).length;
  if (unspecified <= CATEGORY_TONES.length) return;
  devWarn(
    `<DataMap> ${unspecified} categories carry neither \`tone\` nor \`color\`, but the palette has ${CATEGORY_TONES.length} hues \u2014 colours repeat from the ${CATEGORY_TONES.length + 1}th, and two regions painted the same colour cannot be told apart. Give the extra categories an explicit \`tone\` or \`color\`.`
  );
}
function categoryColor(category, index, mode) {
  if (category.color !== void 0) {
    warnEngineColor(`category "${category.value}"`, category.color);
    return category.color;
  }
  const tone = category.tone ?? CATEGORY_TONES[index % CATEGORY_TONES.length];
  return toneFill(tone, mode);
}
function toneFill(tone, mode) {
  return MAP_TONE_COLORS[mode][tone].fill;
}
function toneStroke(tone, mode) {
  return MAP_TONE_COLORS[mode][tone].strong;
}
function toneWash(tone, mode) {
  return MAP_TONE_COLORS[mode][tone].soft;
}
function divergingBins(values, center, stops) {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return { bins: [], requested: stops, collapsed: false };
  let span2 = 0;
  for (const v of finite) span2 = Math.max(span2, Math.abs(v - center));
  if (span2 === 0) return { bins: [{ index: 0, min: center, max: center }], requested: stops, collapsed: stops > 1 };
  const wings = Math.max(1, Math.floor((stops - 1) / 2));
  const step = span2 / (wings + 0.5);
  const edges = [];
  for (let i = wings; i >= 1; i--) edges.push(center - step * (i - 0.5) - step * 0.5);
  edges.push(center - step * 0.5, center + step * 0.5);
  for (let i = 1; i <= wings; i++) edges.push(center + step * 0.5 + step * i);
  const bins = Array.from(edges.slice(0, -1).entries(), ([i, min]) => ({ index: i, min, max: edges[i + 1] ?? min }));
  return { bins, requested: stops, collapsed: false };
}
function resolveScale(scale, data, options) {
  const { mode, hasNoData, noDataStroke } = options;
  const colorByKey = /* @__PURE__ */ new Map();
  const entries = [];
  const noDataEntry = { kind: "no-data", id: "no-data", color: noDataStroke };
  if (scale.kind === "categorical") {
    const colorOf = /* @__PURE__ */ new Map();
    const byValue = /* @__PURE__ */ new Map();
    for (const [i, category] of scale.categories.entries()) {
      byValue.set(category.value, category);
      colorOf.set(category.value, categoryColor(category, i, mode));
    }
    warnCategoryCount(scale.categories);
    const present = /* @__PURE__ */ new Set();
    for (const datum of data) {
      if (!("category" in datum)) continue;
      const category = byValue.get(datum.category);
      if (!category) continue;
      present.add(category.value);
      colorByKey.set(datum.key, colorOf.get(category.value));
    }
    for (const category of scale.categories) {
      if (!present.has(category.value)) continue;
      entries.push({ kind: "category", id: `cat-${category.value}`, color: colorOf.get(category.value), label: category.label });
    }
    if (hasNoData) entries.push(noDataEntry);
    return { colorByKey, entries };
  }
  const values = [];
  for (const datum of data) if ("value" in datum) values.push(datum.value);
  const colors = scale.kind === "diverging" ? divergingColors(scale.ramp, mode) : rampColors(scale.kind === "steps" || scale.kind === "sequential" ? scale.ramp : void 0, mode);
  const bins = scale.kind === "diverging" ? divergingBins(values, scale.center ?? 0, colors.length) : computeBins(values, scale.kind === "steps" ? scale.edges : scale.bins, colors.length);
  for (const datum of data) {
    if (!("value" in datum)) continue;
    const index = binOf(bins.bins, datum.value) ?? 0;
    const color = scaleColor(colors, index, bins.bins.length);
    if (color) colorByKey.set(datum.key, color);
  }
  for (const [i, bin] of bins.bins.entries()) {
    entries.push({
      kind: "range",
      id: `bin-${bin.index}`,
      color: scaleColor(colors, i, bins.bins.length) ?? colors[0] ?? "transparent",
      from: bin.min,
      to: bin.max,
      last: i === bins.bins.length - 1
    });
  }
  if (hasNoData) entries.push(noDataEntry);
  return { colorByKey, entries, bins, rateSuffix: "rate" in scale ? scale.rate?.per ?? void 0 : void 0 };
}
function buildFillExpression(colorByKey, joinProperty) {
  const byColor = /* @__PURE__ */ new Map();
  for (const [key, color] of colorByKey) {
    const keys = byColor.get(color);
    if (keys) keys.push(key);
    else byColor.set(color, [key]);
  }
  if (byColor.size === 0) return "transparent";
  const expression = ["match", ["get", joinProperty]];
  for (const [color, keys] of byColor) expression.push(keys, color);
  expression.push("transparent");
  return expression;
}

// src/components/data-map/paint.ts
var builtData = /* @__PURE__ */ new WeakMap();
function cachedData(projection, build) {
  let data = builtData.get(projection);
  if (!data) {
    data = build();
    builtData.set(projection, data);
  }
  return data;
}
var sourceIdFor = (layerId2) => `jz-data-${layerId2}`;
var layerId = (id, part) => `jz-data-${id}-${part}`;
function clusterSteps(total) {
  return [Math.max(10, Math.round(total * 2e-3)), Math.max(50, Math.round(total * 0.02))];
}
var CLUSTER_RADII = [18, 22, 28];
var CLUSTER_KEYLINE = 3;
var HEAT_RADIUS = {
  tight: [3, 10, 24],
  medium: [5, 18, 40],
  wide: [8, 30, 64]
};
var HEAT_RADIUS_ZOOMS = [4, 10, 15];
function dominantTone(points) {
  const counts = /* @__PURE__ */ new Map();
  for (const point of points) counts.set(point.tone, (counts.get(point.tone) ?? 0) + 1);
  let best = "brand";
  let most = 0;
  for (const [tone, count] of counts) {
    if (count <= most) continue;
    most = count;
    best = tone;
  }
  return best;
}
var LINE_WIDTH = { hairline: 1, sm: 2, md: 3, lg: 5 };
var SIZE_RANGE = { sm: [3, 9], md: [4, 16], lg: [5, 26] };
var opacityOf = (opacity) => MAP_OPACITY[opacity];
var LINE_DASH = {
  line: void 0,
  dot: [0.1, 2],
  dashed: [2, 1.5]
};
var ISOLATED_OPACITY = 0.15;
function fillOpacity(base, isolate) {
  if (!isolate) return base;
  return ["case", ["==", ["feature-state", "selected"], true], base, base * ISOLATED_OPACITY];
}
function planChoropleth(projection, mode, outline, labelFeatures, isolate) {
  const c = MAP_STYLE_COLORS[mode];
  const id = projection.id;
  const source = sourceIdFor(id);
  const fillColor = buildFillExpression(projection.scale?.colorByKey ?? /* @__PURE__ */ new Map(), projection.joinProperty);
  const outlineWidth = { none: 0, hairline: 0.75, strong: 1.5 };
  const layers = [
    {
      id: layerId(id, "fill"),
      type: "fill",
      source,
      paint: { "fill-color": fillColor, "fill-opacity": fillOpacity(opacityOf(projection.opacity) * 0.9, isolate) }
    },
    {
      id: layerId(id, "edge"),
      type: "line",
      source,
      // The caller's own step. It used to be pinned to `hairline` whatever they asked for, so
      // `outline: "strong"` was a value the type accepted and the painter dropped — a tessellation of
      // districts where every edge is meant to read got the same 0.75px as a world map.
      paint: { "line-color": c.dataStroke, "line-width": outlineWidth[outline] }
    },
    {
      /* `no data` is an OUTLINE because there is no fill — the basemap shows through, which is
       * semantically exact. A grey fill was measured at 1.014 against the palest class, i.e. nothing;
       * the dashed emphatic edge measures 2.40. The distinction is categorical, not tonal. */
      id: layerId(id, "nodata"),
      type: "line",
      source,
      paint: {
        "line-color": c.dataNoDataStroke,
        "line-width": 1,
        "line-dasharray": [2, 2],
        "line-opacity": ["case", ["==", ["feature-state", "nodata"], true], 1, 0]
      }
    },
    {
      /* Hover and selection are an EDGE, never a fill change: changing the fill would move the
       * polygon to a different apparent BIN, which is the one thing a choropleth must never do on a
       * pointer move. */
      id: layerId(id, "state"),
      type: "line",
      source,
      paint: {
        "line-color": ["case", ["==", ["feature-state", "selected"], true], c.dataSelectedStroke, c.dataHoverStroke],
        "line-width": ["case", ["==", ["feature-state", "selected"], true], 2.5, ["==", ["feature-state", "hover"], true], 2, 0],
        "line-opacity": ["case", ["any", ["==", ["feature-state", "selected"], true], ["==", ["feature-state", "hover"], true]], 1, 0]
      }
    }
  ];
  const labelled = labelFeatures !== "none" && projection.features !== void 0 && projection.nameByKey.size > 0;
  if (labelled) {
    layers.push({
      id: layerId(id, "label"),
      type: "symbol",
      source,
      ...labelFeatures === "top" && { filter: ["==", ["get", "jz:top"], true] },
      layout: {
        "text-field": ["get", "jz:name"],
        "text-font": [FONT.regular],
        "text-size": ["interpolate", ["linear"], ["zoom"], 4, 10, 9, 12],
        // A region label has nowhere else to go — it either fits inside its polygon or it is dropped,
        // and dropping is correct: a name floating over a neighbour is worse than no name.
        "text-allow-overlap": false,
        "text-optional": true
      },
      paint: {
        "text-color": c.labelRegion,
        "text-halo-color": c.labelHalo,
        "text-halo-width": 1.25,
        "text-halo-blur": 0.5
      }
    });
  }
  return {
    sourceId: source,
    source: {
      type: "geojson",
      // The caller's collection UNCHANGED unless labels were asked for — a copy costs the reference
      // identity `use-map-paint.ts` compares on, which is why it is built only when it is used (and
      // memoised on the projection when it is).
      data: labelled ? cachedData(projection, () => stampLabels(projection)) : projection.features ?? EMPTY_COLLECTION,
      promoteId: projection.joinProperty
    },
    layers,
    interactiveLayerIds: [layerId(id, "fill")]
  };
}
function stampLabels(projection) {
  const features = projection.features?.features ?? [];
  const entries = projection.scale?.entries ?? [];
  const topColor = entries.at(-1)?.color;
  const colorByKey = projection.scale?.colorByKey;
  return {
    type: "FeatureCollection",
    features: features.map((feature) => {
      const key = String(feature.properties?.[projection.joinProperty] ?? "");
      return {
        ...feature,
        properties: {
          ...feature.properties,
          "jz:name": projection.nameByKey.get(key) ?? "",
          "jz:top": topColor !== void 0 && colorByKey?.get(key) === topColor
        }
      };
    })
  };
}
function planAreas(projection, mode, fill, outline, isolate) {
  const id = projection.id;
  const source = sourceIdFor(id);
  const data = cachedData(projection, () => ({
    type: "FeatureCollection",
    // The tone is stamped into a private property rather than expressed as a per-feature `match`:
    // an isochrone collection can be thousands of features and a match arm per feature is an
    // expression MapLibre re-parses on every repaint.
    features: projection.features.features.map((feature, index) => ({
      ...feature,
      properties: { ...feature.properties, "jz:tone": projection.toneByIndex[index] ?? "brand", "jz:name": projection.names[index] ?? "" }
    }))
  }));
  const toneMatch = (step) => {
    const expression = ["match", ["get", "jz:tone"]];
    for (const tone of ["neutral", "brand", "success", "warning", "error", "info"]) {
      expression.push(tone, step === "wash" ? toneWash(tone, mode) : step === "stroke" ? toneStroke(tone, mode) : toneFill(tone, mode));
    }
    expression.push(step === "wash" ? toneWash("brand", mode) : step === "stroke" ? toneStroke("brand", mode) : toneFill("brand", mode));
    return expression;
  };
  const layers = [];
  if (fill !== "none") {
    layers.push({
      id: layerId(id, "fill"),
      type: "fill",
      source,
      paint: {
        "fill-color": toneMatch(fill === "wash" ? "wash" : "fill"),
        // A wash is a layer you look THROUGH — it is usually on top of something. A solid is not.
        "fill-opacity": fillOpacity(opacityOf(projection.opacity) * (fill === "wash" ? 0.55 : 0.85), isolate)
      }
    });
  }
  if (outline !== "none") {
    layers.push({
      id: layerId(id, "edge"),
      type: "line",
      source,
      paint: { "line-color": toneMatch("stroke"), "line-width": outline === "strong" ? 2 : 1, "line-opacity": opacityOf(projection.opacity) }
    });
  }
  return { sourceId: source, source: { type: "geojson", data }, layers, interactiveLayerIds: layers.map((l) => String(l.id)) };
}
function planHeatmap(projection, mode, radius) {
  const id = projection.id;
  const source = sourceIdFor(id);
  const ramp = projection.ramp ?? MAP_HEAT_SCALE[mode];
  if (projection.ramp) for (const [i, stop] of projection.ramp.entries()) warnEngineColor(`heatmap ramp[${i}]`, stop);
  const color = ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(0,0,0,0)"];
  for (const [i, stop] of ramp.entries()) color.push((i + 1) / ramp.length, stop);
  return {
    sourceId: source,
    source: {
      type: "geojson",
      data: cachedData(projection, () => ({
        type: "FeatureCollection",
        features: projection.weights.map((w) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [w.position[0], w.position[1]] },
          properties: { w: w.weight }
        }))
      }))
    },
    layers: [
      {
        id: layerId(id, "heat"),
        type: "heatmap",
        source,
        paint: {
          // The weights arrive NORMALISED to 0..1 (`projection.ts`), which is the domain this
          // interpolation reads — an un-normalised count would clamp every point to the top.
          "heatmap-weight": ["interpolate", ["linear"], ["get", "w"], 0, 0, 1, 1],
          /* Intensity rises with zoom, or a cluster that reads as hot at z5 washes out at z12 — but
           * it must START BELOW 1. At intensity 1 a continental frame is already saturated wherever
           * two points overlap, and the ramp's five stops collapse to its last one. */
          /* Intensity rises with zoom, and it starts LOW. `heatmap-density` is a sum over every point
           * inside the kernel, so a thousand points in one city at continental zoom saturate whatever
           * the weights are — the ramp's five stops collapse to its last one and the surface stops
           * encoding anything. Starting at 0.15 keeps interior structure visible where a surface is
           * legible at all; below that a genuinely sparse dataset would vanish. */
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 0.15, 8, 0.8, 14, 2.2],
          "heatmap-color": color,
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], ...HEAT_RADIUS_ZOOMS.flatMap((zoom, i) => [zoom, HEAT_RADIUS[radius][i]])],
          "heatmap-opacity": opacityOf(projection.opacity)
        }
      }
    ],
    // A density surface has no features, so there is nothing for a click to be ABOUT.
    interactiveLayerIds: []
  };
}
function planLines(projection, mode, texture, arrows) {
  const c = MAP_STYLE_COLORS[mode];
  const id = projection.id;
  const source = sourceIdFor(id);
  const width = LINE_WIDTH[projection.weight];
  const dash = LINE_DASH[texture];
  const toneMatch = ["match", ["get", "jz:tone"]];
  for (const tone of ["neutral", "brand", "success", "warning", "error", "info"]) toneMatch.push(tone, toneFill(tone, mode));
  toneMatch.push(toneFill("brand", mode));
  const layers = [
    {
      /* The casing. A route is drawn over an unknown ground — a pale field, a dark forest, another
       * route — so one stroke has no guaranteed separation from what is beneath it. Same mechanism as
       * a label's halo, and the same role. */
      id: layerId(id, "casing"),
      type: "line",
      source,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.lineCasing, "line-width": width + 2, "line-opacity": opacityOf(projection.opacity) }
    },
    {
      id: layerId(id, "line"),
      type: "line",
      source,
      layout: { "line-cap": dash ? "butt" : "round", "line-join": "round" },
      paint: {
        "line-color": toneMatch,
        "line-width": width,
        "line-opacity": opacityOf(projection.opacity),
        ...dash && { "line-dasharray": dash }
      }
    }
  ];
  if (arrows === "forward") {
    layers.push({
      /* Direction, as repeated glyphs along the line. `symbol-placement: "line"` is the only honest
       * way to say "this route has a direction" without a second geometry — an arrowhead at the end
       * says nothing about a route that loops. */
      id: layerId(id, "arrows"),
      type: "symbol",
      source,
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 90,
        "text-field": "\u25B8",
        "text-font": ["Noto Sans Regular"],
        "text-size": 12 + width,
        "text-keep-upright": false,
        "text-allow-overlap": true
      },
      paint: { "text-color": toneMatch, "text-halo-color": c.lineCasing, "text-halo-width": 1 }
    });
  }
  return {
    sourceId: source,
    source: {
      type: "geojson",
      data: cachedData(projection, () => ({
        type: "FeatureCollection",
        features: projection.lines.map((line) => ({
          type: "Feature",
          id: line.key,
          geometry: { type: "LineString", coordinates: line.path.map((p) => [p[0], p[1]]) },
          properties: { "jz:tone": line.tone, "jz:key": line.key, "jz:name": line.name ?? "" }
        }))
      })),
      promoteId: "jz:key"
    },
    layers,
    interactiveLayerIds: [layerId(id, "line")]
  };
}
function planPointsGl(projection, mode, cluster, isolate) {
  const c = MAP_STYLE_COLORS[mode];
  const id = projection.id;
  const source = sourceIdFor(id);
  const toneMatch = ["match", ["get", "jz:tone"]];
  for (const tone of ["neutral", "brand", "success", "warning", "error", "info"]) toneMatch.push(tone, toneFill(tone, mode));
  toneMatch.push(toneFill("brand", mode));
  const clusterFill = MAP_CLUSTER_FILLS[mode][dominantTone(projection.points)];
  const steps = clusterSteps(projection.points.length);
  const [minRadius, maxRadius] = SIZE_RANGE[projection.sizeRange];
  const radius = projection.magnitudeRange ? (
    // Interpolated on the SQUARE ROOT of the value, not the value: a circle's area is what the eye
    // reads as quantity, and a linear radius makes a value twice as large look four times as big.
    [
      "interpolate",
      ["linear"],
      ["sqrt", ["get", "jz:magnitude"]],
      Math.sqrt(projection.magnitudeRange[0]),
      minRadius,
      Math.sqrt(projection.magnitudeRange[1]),
      maxRadius
    ]
  ) : minRadius + 2;
  const layers = [];
  if (cluster) {
    const band = (values, fallback) => cluster.sizeBy === "none" ? fallback : ["step", ["get", "point_count"], values[0], steps[0], values[1], steps[1], values[2]];
    layers.push(
      {
        /* The KEYLINE — a disc one pixel wider than the bubble PLUS its casing, in the strong edge
         * role, so a hairline shows outside the white ring.
         *
         * A 2px white casing separates a bubble from a pale ground and disappears against a white
         * one, which is every light-theme basemap we ship. This used to be a translucent disc of the
         * band's own colour — a "tone-carrying" second separation — and that reasoning expired when
         * `CLUSTER_BAND_STOPS` became a neutral chrome ladder: there is no tone to carry, and at 25%
         * opacity band 0 (`#f5f5f5`) glowed white on white. `clusterEdge` is the same `border-strong`
         * the DOM bubble wears as `BUBBLE_EDGE`, so both renderers bound the mark with one token, and
         * `gen-map-style.mjs` holds it to `CLUSTER_EDGE_MIN` against the page in both modes. */
        id: layerId(id, "cluster-halo"),
        type: "circle",
        source,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": c.clusterEdge,
          "circle-radius": cluster.sizeBy === "none" ? CLUSTER_RADII[1] + CLUSTER_KEYLINE : [
            "step",
            ["get", "point_count"],
            CLUSTER_RADII[0] + CLUSTER_KEYLINE,
            steps[0],
            CLUSTER_RADII[1] + CLUSTER_KEYLINE,
            steps[1],
            CLUSTER_RADII[2] + CLUSTER_KEYLINE
          ],
          "circle-opacity": opacityOf(projection.opacity)
        }
      },
      {
        id: layerId(id, "cluster"),
        type: "circle",
        source,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": clusterFill.fill,
          "circle-radius": band(CLUSTER_RADII, CLUSTER_RADII[1]),
          // The casing is what makes a bubble read as ON the map rather than IN it, on any ground.
          "circle-stroke-color": c.pointCasing,
          "circle-stroke-width": 2,
          "circle-opacity": opacityOf(projection.opacity)
        }
      },
      {
        id: layerId(id, "cluster-count"),
        type: "symbol",
        source,
        filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-allow-overlap": true },
        paint: { "text-color": clusterFill.text }
      }
    );
  }
  layers.push({
    id: layerId(id, "point"),
    type: "circle",
    source,
    ...cluster && { filter: ["!", ["has", "point_count"]] },
    paint: {
      "circle-color": toneMatch,
      "circle-radius": radius,
      "circle-stroke-color": c.pointCasing,
      // R6: a white casing is what separates ONE from MANY without reading a number.
      "circle-stroke-width": 1.5,
      "circle-opacity": fillOpacity(opacityOf(projection.opacity), isolate)
    }
  });
  return {
    sourceId: source,
    source: {
      type: "geojson",
      data: cachedData(projection, () => ({
        type: "FeatureCollection",
        features: projection.points.map((point) => ({
          type: "Feature",
          id: point.key,
          geometry: { type: "Point", coordinates: [point.position[0], point.position[1]] },
          properties: { "jz:key": point.key, "jz:tone": point.tone, "jz:name": point.name ?? "", "jz:magnitude": point.magnitude ?? 0 }
        }))
      })),
      promoteId: "jz:key",
      /* NATIVE source clustering — supercluster inside MapLibre's own worker. No dependency, no
       * main-thread cost, and it is what gives `getClusterExpansionZoom` a true answer: guessing
       * `zoom + 2` is what makes a cluster expansion land on another cluster. */
      ...cluster && { cluster: true, clusterRadius: cluster.radius, clusterMaxZoom: cluster.maxZoom }
    },
    layers,
    interactiveLayerIds: layers.map((l) => String(l.id)).filter((l) => !l.endsWith("cluster-count"))
  };
}
function planRaster(projection, source) {
  const id = projection.id;
  const sourceId = sourceIdFor(id);
  const spec = source.kind === "image" ? {
    type: "image",
    url: source.url,
    // MapLibre's `ImageSource` takes the four corners CLOCKWISE FROM TOP-LEFT, and a
    // mis-ordered pair renders a mirrored image with no error anywhere — which is why the
    // public type names them instead of taking an array.
    coordinates: [
      [source.corners.topLeft[0], source.corners.topLeft[1]],
      [source.corners.topRight[0], source.corners.topRight[1]],
      [source.corners.bottomRight[0], source.corners.bottomRight[1]],
      [source.corners.bottomLeft[0], source.corners.bottomLeft[1]]
    ]
  } : source.kind === "tilejson" ? { type: "raster", url: source.url, tileSize: 256 } : { type: "raster", tiles: [...source.tiles], tileSize: 256, minzoom: source.minzoom, maxzoom: source.maxzoom };
  return {
    sourceId,
    source: spec,
    layers: [{ id: layerId(id, "raster"), type: "raster", source: sourceId, paint: { "raster-opacity": opacityOf(projection.opacity) } }],
    interactiveLayerIds: []
  };
}
var EMPTY_COLLECTION = { type: "FeatureCollection", features: [] };
function planLayer(projection, spec, mode, domPoints, isolate = false) {
  switch (projection.kind) {
    case "choropleth": {
      return planChoropleth(
        projection,
        mode,
        spec.outline ?? "hairline",
        spec.labelFeatures ?? "none",
        isolate
      );
    }
    case "areas": {
      return planAreas(
        projection,
        mode,
        spec.fill ?? "wash",
        spec.outline ?? "hairline",
        isolate
      );
    }
    case "heatmap": {
      return planHeatmap(projection, mode, spec.radius ?? "medium");
    }
    case "lines": {
      return planLines(
        projection,
        mode,
        spec.texture ?? "line",
        spec.arrows ?? "none"
      );
    }
    case "points": {
      if (domPoints) return void 0;
      const cluster = spec.cluster;
      return planPointsGl(
        projection,
        mode,
        cluster === false || cluster === void 0 ? void 0 : { radius: cluster.radius ?? 48, maxZoom: cluster.maxZoom ?? 14, sizeBy: cluster.sizeBy ?? "count" },
        isolate
      );
    }
    case "raster": {
      return planRaster(projection, spec.source);
    }
  }
}
function DomMarkerLayer(props) {
  const {
    instance,
    ready,
    layerId: layerId2,
    points,
    shape,
    magnitudeRange,
    cluster,
    cameraTick,
    zoom,
    selectedKeys,
    renderMarker,
    clusterLabel,
    formatCount,
    onPick,
    onExpand,
    markerTitle,
    coincident
  } = props;
  const handlesRef = useRef(/* @__PURE__ */ new Map());
  const [mounted, setMounted] = useState([]);
  const signature = `${zoom.toFixed(3)}|${cluster === false ? "none" : `${cluster.radius}:${cluster.maxZoom}`}|${points.map((point) => `${point.key}:${point.position[0]}:${point.position[1]}:${point.tone}:${point.magnitude ?? ""}`).join(",")}`;
  const [fanned, setFanned] = useState(null);
  useEffect(() => setFanned(null), [cameraTick, signature]);
  const place = useCallback(() => {
    if (!instance) return [];
    const placed = points.map((point) => {
      const screen = projectPoint(instance, point.position);
      return { ...point, id: point.key, x: screen.x, y: screen.y };
    });
    if (cluster === false) return placed.map((point) => ({ id: point.id, x: point.x, y: point.y, members: [point] }));
    return clusterPoints(placed, zoom, { radius: cluster.radius, maxZoom: cluster.maxZoom });
  }, [instance, points, cluster, zoom]);
  useEffect(() => {
    if (!instance || !ready) return;
    let cancelled = false;
    const clusters = place();
    const wanted = new Map(clusters.map((c) => [c.id, c]));
    const handles = handlesRef.current;
    for (const [id, handle] of handles) {
      if (wanted.has(id)) continue;
      handle.remove();
      handles.delete(id);
    }
    void (async () => {
      const next = [];
      for (const entry of clusters) {
        const existing = handles.get(entry.id);
        if (existing) {
          const anchor2 = entry.members[0];
          if (anchor2) existing.setPosition(entry.members.length === 1 ? anchor2.position : centroid(entry.members));
          next.push({ id: entry.id, element: existing.element, cluster: entry });
          continue;
        }
        const anchor = entry.members[0];
        if (!anchor) continue;
        const position = entry.members.length === 1 ? anchor.position : centroid(entry.members);
        const handle = await createMarker(instance, position, { anchor: shape === "teardrop" ? "bottom" : "center" });
        if (cancelled) {
          handle.remove();
          return;
        }
        handle.element.removeAttribute("title");
        handles.set(entry.id, handle);
        next.push({ id: entry.id, element: handle.element, cluster: entry });
      }
      if (cancelled) return;
      setMounted((current) => sameMounted(current, next) ? current : next);
    })();
    return () => {
      cancelled = true;
    };
  }, [instance, ready, signature, shape, markerTitle, cameraTick]);
  useEffect(() => {
    const handles = handlesRef.current;
    return () => {
      for (const handle of handles.values()) handle.remove();
      handles.clear();
    };
  }, [layerId2]);
  let largest = 1;
  for (const entry of mounted) largest = Math.max(largest, entry.cluster.members.length);
  return /* @__PURE__ */ jsx(Fragment, { children: mounted.map((entry) => {
    const members = entry.cluster.members;
    const single = members.length === 1 ? members[0] : void 0;
    return createPortal(
      single ? /* @__PURE__ */ jsx(
        "span",
        {
          role: "button",
          tabIndex: 0,
          "aria-label": single.name,
          className: "cursor-pointer outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
          onClick: (event) => {
            event.stopPropagation();
            onPick(single, { x: single.x, y: single.y });
          },
          onKeyDown: (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            onPick(single, { x: single.x, y: single.y });
          },
          children: renderMarker ? renderMarker(single.row) : /* @__PURE__ */ jsx(
            MapMarker,
            {
              shape,
              tone: single.tone,
              name: single.name,
              scale: normalise(single.magnitude, magnitudeRange),
              selected: selectedKeys.has(single.key)
            }
          )
        }
      ) : fanned === entry.id ? /* @__PURE__ */ jsx(Fan, { members, shape, magnitudeRange, selectedKeys, renderMarker, onPick }) : /* @__PURE__ */ jsx(
        ClusterBubble,
        {
          count: formatCount(members.length),
          band: clusterBand(members.length, largest),
          tone: dominantTone(members),
          label: clusterLabel(formatCount(members.length)),
          onClick: () => {
            if (coincident === "spiderfy" && coLocated(members)) setFanned(entry.id);
            else onExpand({ x: entry.cluster.x, y: entry.cluster.y, members });
          }
        }
      ),
      entry.element,
      entry.id
    );
  }) });
}
function coLocated(members) {
  const [first] = members;
  if (!first) return false;
  return members.every((m) => m.position[0] === first.position[0] && m.position[1] === first.position[1]);
}
var FAN_RADIUS = 46;
function Fan({
  members,
  shape,
  magnitudeRange,
  selectedKeys,
  renderMarker,
  onPick
}) {
  const at = (index) => {
    const angle = index / members.length * 2 * Math.PI - Math.PI / 2;
    return { dx: Math.cos(angle) * FAN_RADIUS, dy: Math.sin(angle) * FAN_RADIUS };
  };
  const box = FAN_RADIUS * 2 + 8;
  return /* @__PURE__ */ jsxs("span", { className: "relative block", style: { width: 0, height: 0 }, children: [
    /* @__PURE__ */ jsx("svg", { className: "pointer-events-none absolute text-fg-quaternary", style: { left: -box / 2, top: -box / 2, width: box, height: box }, "aria-hidden": true, children: members.map((member, index) => {
      const { dx, dy } = at(index);
      return /* @__PURE__ */ jsx("line", { x1: box / 2, y1: box / 2, x2: box / 2 + dx, y2: box / 2 + dy, stroke: "currentColor", strokeWidth: 1 }, member.key);
    }) }),
    members.map((member, index) => {
      const { dx, dy } = at(index);
      return /* @__PURE__ */ jsx(
        "span",
        {
          role: "button",
          tabIndex: 0,
          "aria-label": member.name,
          className: "absolute cursor-pointer outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
          style: { left: dx, top: dy, transform: "translate(-50%, -50%)" },
          onClick: (event) => {
            event.stopPropagation();
            onPick(member, { x: member.x + dx, y: member.y + dy });
          },
          onKeyDown: (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            onPick(member, { x: member.x + dx, y: member.y + dy });
          },
          children: renderMarker ? renderMarker(member.row) : /* @__PURE__ */ jsx(
            MapMarker,
            {
              shape,
              tone: member.tone,
              name: member.name,
              scale: normalise(member.magnitude, magnitudeRange),
              selected: selectedKeys.has(member.key)
            }
          )
        },
        member.key
      );
    })
  ] });
}
function sameMounted(a, b) {
  return a.length === b.length && a.every((entry, i) => entry.id === b[i]?.id && entry.element === b[i]?.element);
}
function centroid(members) {
  let lng = 0;
  let lat = 0;
  for (const member of members) {
    lng += member.position[0];
    lat += member.position[1];
  }
  return [lng / members.length, lat / members.length];
}
function normalise(magnitude, range) {
  if (magnitude === void 0 || !range) return void 0;
  const [low, high] = range;
  if (high <= low) return void 0;
  return (magnitude - low) / (high - low);
}
function useCameraTick(instance, handle) {
  const [state, setState] = useState({ tick: 0, zoom: 0 });
  useEffect(() => {
    if (!instance || !handle) return;
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setState((current) => ({ tick: current.tick + 1, zoom: handle.getCamera().zoom })));
    };
    read();
    const unsubscribe = subscribeMove(instance, read);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
    };
  }, [instance, handle]);
  return state;
}
var subscribeMove = (instance, listener) => {
  const off = onMapEvent(instance, "move", listener);
  const offEnd = onMapEvent(instance, "moveend", listener);
  return () => {
    off();
    offEnd();
  };
};

// src/components/data-map/join.ts
function featureKey(feature, property) {
  const raw2 = feature.properties?.[property];
  if (raw2 === void 0 || raw2 === null) return void 0;
  return String(raw2);
}
function renderedFeatureKey(feature, property) {
  const fromProperties = feature.properties[property];
  if (fromProperties !== void 0 && fromProperties !== null) return String(fromProperties);
  return feature.id;
}
function reduce(numbers, how) {
  if (how === "count") return numbers.length;
  if (numbers.length === 0) return 0;
  switch (how) {
    case "sum": {
      return numbers.reduce((a, b) => a + b, 0);
    }
    case "mean": {
      return numbers.reduce((a, b) => a + b, 0) / numbers.length;
    }
    case "min": {
      return Math.min(...numbers);
    }
    case "max": {
      return Math.max(...numbers);
    }
  }
}
function joinRows(features, rows, options) {
  const { joinOn, scale, warnUnmatchedRows = true } = options;
  const byRowKey = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const key = joinOn.row(row);
    const bucket = byRowKey.get(key);
    if (bucket) bucket.push(row);
    else byRowKey.set(key, [row]);
  }
  const seen = /* @__PURE__ */ new Set();
  const duplicateFeatureKeys = [];
  const matched = /* @__PURE__ */ new Set();
  const outcomes = [];
  const byKey = /* @__PURE__ */ new Map();
  let featuresMissingKey = 0;
  let multiRowFeatures = 0;
  const aggregate = scale.kind === "categorical" ? void 0 : scale.aggregate;
  const rate = scale.kind === "categorical" ? void 0 : scale.rate;
  for (const feature of features) {
    const key = featureKey(feature, joinOn.feature);
    if (key === void 0) {
      featuresMissingKey += 1;
      continue;
    }
    if (seen.has(key)) duplicateFeatureKeys.push(key);
    seen.add(key);
    const matchedRows = byRowKey.get(key);
    let measure = { kind: "none" };
    if (matchedRows && matchedRows.length > 0) {
      matched.add(key);
      if (matchedRows.length > 1 && !aggregate && scale.kind !== "categorical") multiRowFeatures += 1;
      if (scale.kind === "categorical") {
        const first = matchedRows[0];
        if (first !== void 0) measure = { kind: "category", category: scale.value(first) };
      } else {
        const numbers = matchedRows.map((row) => scale.value(row)).filter((n) => Number.isFinite(n));
        let value = aggregate ? reduce(numbers, aggregate) : numbers.at(-1) ?? 0;
        if (rate) {
          const denominator = matchedRows.map((row) => rate.denominator(row)).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
          const numerator = aggregate === "count" ? numbers.length : numbers.reduce((a, b) => a + b, 0);
          value = denominator === 0 ? 0 : numerator / denominator * (rate.per ?? 1);
        }
        measure = { kind: "value", value };
      }
    }
    const outcome = { key, rows: matchedRows ?? [], measure };
    outcomes.push(outcome);
    byKey.set(key, outcome);
  }
  const unmatchedRowKeys = [];
  for (const key of byRowKey.keys()) if (!matched.has(key)) unmatchedRowKeys.push(key);
  const diagnostics = {
    unmatchedRowCount: unmatchedRowKeys.length,
    unmatchedRowKeys,
    duplicateFeatureKeys,
    featuresMissingKey,
    hasNoData: outcomes.some((o) => o.measure.kind === "none")
  };
  warnAboutJoin(joinOn.feature, features.length, diagnostics, { warnUnmatchedRows: warnUnmatchedRows && features.length > 0, multiRowFeatures });
  return { outcomes, byKey, diagnostics };
}
function warnAboutJoin(property, featureCount, d, context) {
  if (d.featuresMissingKey > 0) {
    devWarn(
      `<DataMap> ${d.featuresMissingKey} of ${featureCount} features have no "${property}" property, so they can never join and will paint as "no data". Check joinOn.feature against the GeoJSON's own property names.`
    );
  }
  if (d.unmatchedRowCount > 0 && context.warnUnmatchedRows) {
    devWarn(
      `<DataMap> ${d.unmatchedRowCount} row(s) match no feature \u2014 e.g. ${d.unmatchedRowKeys.slice(0, 3).map((k) => JSON.stringify(k)).join(", ")}. Usually a code-vintage mismatch: administrative codes are versioned by year, so pin the year in the geometry filename.`
    );
  }
  if (context.multiRowFeatures > 0) {
    devWarn(
      `<DataMap> ${context.multiRowFeatures} feature(s) matched more than one row and the scale has no \`aggregate\`, so the LAST row wins. Set \`aggregate: "sum" | "mean" | "min" | "max" | "count"\` on the scale, or pre-aggregate before passing rows.`
    );
  }
  if (d.duplicateFeatureKeys.length > 0) {
    devWarn(
      `<DataMap> Duplicate "${property}" value(s) across features \u2014 e.g. ${d.duplicateFeatureKeys.slice(0, 3).map((k) => JSON.stringify(k)).join(", ")}. That property is also the feature id, so hover and selection will light every shape sharing a value.`
    );
  }
}

// src/components/data-map/labels.ts
var MAP_LABELS = {
  /** The map region's accessible name, when the caller gives no `aria-label`. */
  region: "Map",
  /** `aria-roledescription` on the region — a screen reader reads it after the name, so a Thai UI
   *  says "แผนที่" instead of the English word. */
  roleDescription: "map",
  /* ── controls. Ours, and the reason is DESIGN CONSISTENCY rather than reach: one focus ring, one
   *    icon set, one token vocabulary. (`10-corrections.md` C1 retired the old reason — MapLibre's
   *    own control strings ARE reachable through `MapOptions.locale`.) ── */
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  resetView: "Reset view",
  /** Frame everything currently drawn. R5 §A — ~84% of the canvas was empty and there was no way to
   *  say "fill the frame". */
  fitToData: "Fit to data",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  scaleBar: "Scale",
  /** The button that leaves the current level. Distinct from a browser "back". */
  drillUp: "Back to previous level",
  /**
   * The ROOT crumb — the whole dataset, before any drill.
   *
   * Its own key because the root frame has no `parentLabel` by construction (nothing was drilled
   * INTO to reach it), and the trail borrowed `labels.legend` for the fallback — so the first crumb
   * of every drill on every map read the word **"Legend"**.
   */
  drillRoot: "All",
  /** A crumb that is a real destination. `level` is the caller's own word for it. */
  drillTo: (ctx) => `Back to ${ctx.level}`,
  /* ── the layers panel — R3 row 1's "with a toggle" half ── */
  layers: "Layers",
  showLayer: (ctx) => `Show ${ctx.layer}`,
  hideLayer: (ctx) => `Hide ${ctx.layer}`,
  /** The kind's own word, used when a layer has no `label` of its own. */
  kindChoropleth: "Regions",
  kindPoints: "Locations",
  kindHeatmap: "Density",
  kindLines: "Routes",
  kindAreas: "Areas",
  kindRaster: "Imagery",
  /** The popup's own close button. It used to be an `sr-only` "×", so a mouse user had a card and no
   *  visible way to dismiss it. */
  closePopup: "Close",
  /* ── the time axis ── */
  play: "Play",
  pause: "Pause",
  timeFrame: "Time frame",
  /* ── states ── */
  loading: "Loading map data",
  /** Shown when WebGL is unavailable — a permanent state, so it must not offer a retry. */
  unsupported: "This browser cannot display the interactive map. The same data is listed below.",
  loadError: "Could not load map data.",
  retry: "Try again",
  /** No feature joined at all: the geometry loaded and nothing matched. Usually a `joinOn` mismatch,
   *  which is why the wording points at the data rather than at the network. */
  empty: "No data to display for this area.",
  /* ── legend ── */
  legend: "Legend",
  /** The collapse toggle — `legend="collapsed"` only; no other form folds. */
  showLegend: "Show legend",
  hideLegend: "Hide legend",
  /** A section heading in a STACKED legend — with N layers, "Legend" no longer identifies a ramp. */
  legendFor: (ctx) => ctx.layer,
  /**
   * The `no data` swatch.
   *
   * Load-bearing, not decoration: without it a reader has no way to tell an unjoined region from a
   * region whose value is genuinely `0`, which is the classic choropleth lie.
   */
  noData: "No data",
  /** A class whose range is a single value — every feature in it shares one number. */
  binExact: (ctx) => ctx.value,
  /** A class's range. `from`/`to` arrive ALREADY FORMATTED. */
  binRange: (ctx) => `${ctx.from} \u2013 ${ctx.to}`,
  /** The topmost class, which is open-ended. */
  binFrom: (ctx) => `${ctx.from}+`,
  /** The denominator, carried into the legend. R3 row 21: a rate whose base is not stated lies. */
  rateSuffix: (ctx) => `per ${ctx.per}`,
  /** A density surface has no classes, so its legend is a gradient with two ends. */
  heatLow: "Fewer",
  heatHigh: "More",
  /* ── markers ＋ clusters ── */
  /**
   * A cluster bubble's accessible name. `count` arrives ALREADY FORMATTED — see the header.
   */
  clusterOf: (ctx) => `${ctx.count} locations`,
  /** The list that IS the accessible rendering of a point layer. */
  markerList: "Map locations",
  /* ── the text alternative. The replacement coverage for an axe gate that cannot see a canvas. ── */
  /** The whole projection's heading, when it is shown rather than `sr-only`. */
  tableHeading: "Map data",
  /** One section per layer. `kind` is already the localised word from the `kind*` keys above. */
  layerSection: (ctx) => `${ctx.layer} (${ctx.kind})`,
  /** The accessible table's caption. Layer-qualified AND level-qualified: with N layers "Provinces"
   *  no longer identifies which table this is. */
  tableCaption: (ctx) => `${ctx.layer}: data by ${ctx.level}`,
  tableRegionColumn: "Region",
  tableValueColumn: "Value",
  tableCategoryColumn: "Category",
  /** Above the budget, a section summarises instead of enumerating — see `text-alternative.tsx`. */
  summaryOf: (ctx) => `${ctx.layer}: ${ctx.count} items shown.`,
  rangeOf: (ctx) => `Values range from ${ctx.from} to ${ctx.to}.`,
  topN: (ctx) => `Highest ${ctx.n}`,
  showAllRows: (ctx) => `Show all ${ctx.count} rows`,
  /** A layer the reader has switched OFF. Rendered `hidden`, not `sr-only`: it is genuinely not being
   *  shown, and the two spellings mean different things. */
  hiddenLayer: (ctx) => `${ctx.layer} is hidden.`,
  /** Imagery has no data to project, and claiming otherwise is a false green. */
  rasterOnly: (ctx) => `${ctx.layer} is an image overlay and has no listed data.`,
  /** A density surface has no features to enumerate. */
  densityOnly: (ctx) => `${ctx.layer} is a density surface computed from ${ctx.count} points.`,
  /** D2 — the data export the projection makes free, because we hold the rows and nobody else does. */
  copyData: "Copy data",
  copiedData: "Copied",
  /* ── announcements. The canvas is opaque to assistive tech, so these ARE the interaction. ── */
  drilledInto: (ctx) => `Showing ${ctx.count} ${ctx.level} in ${ctx.parent}`,
  drilledUpTo: (ctx) => `Showing ${ctx.count} ${ctx.level}`,
  layerShown: (ctx) => `${ctx.layer} shown`,
  layerHidden: (ctx) => `${ctx.layer} hidden`,
  frameChanged: (ctx) => `Showing ${ctx.frame}`,
  selectionCleared: "Selection cleared",
  /**
   * One layer's clause in the live region's opening description, for a map with NO choropleth —
   * the five kinds the announcement used to return `""` for.
   *
   * Its own key rather than a second use of `summaryOf`: that one is the accessible TABLE's section
   * summary and reads as a caption ("Stores: 400 items shown."), while this is spoken the moment the
   * map appears. Sharing the string made both sentences the same words in two places, which is how
   * a translator gets one of them wrong. `count` arrives ALREADY FORMATTED.
   */
  showingLayer: (ctx) => `${ctx.count} ${ctx.layer}`,
  /* ── the ENGINE's own chrome, patched through `MapOptions.locale` — D4 / correction C1.
   *    These are MapLibre's string ids, spelled as our keys. Anything not listed keeps MapLibre's
   *    English, so this list is the coverage claim: every id the engine can actually reach with our
   *    construction options (a marker, and cooperative gestures) is here. ── */
  /** MapLibre's `Marker.Title` — a DOM marker's `title` attribute. English on every pin today. */
  engineMarkerTitle: "Map marker",
  /** `CooperativeGesturesHandler.WindowsHelpText`. */
  engineGestureCtrl: "Use Ctrl + scroll to zoom the map",
  /** `CooperativeGesturesHandler.MacHelpText`. */
  engineGestureMac: "Use \u2318 + scroll to zoom the map",
  /** `CooperativeGesturesHandler.MobileHelpText`. */
  engineGestureTouch: "Use two fingers to move the map",
  /** `Popup.Close`. We render our own popups, but the engine's is one `addProtocol` away from being
   *  reachable and the string costs nothing to cover. */
  engineClosePopup: "Close popup"
};
function resolveLegend(display) {
  if (display === "none") return null;
  if (typeof display === "string") return { layout: display, collapse: "none" };
  return { layout: display.layout ?? "stacked", collapse: display.collapse ?? "none" };
}
var SWATCH = "size-3 shrink-0 rounded-sm";
function entryText(entry, labels, format) {
  switch (entry.kind) {
    case "no-data": {
      return labels.noData;
    }
    case "category": {
      return entry.label;
    }
    case "range": {
      if (entry.from === entry.to) return labels.binExact({ value: format(entry.from) });
      if (entry.last) return labels.binFrom({ from: format(entry.from) });
      return labels.binRange({ from: format(entry.from), to: format(entry.to) });
    }
  }
}
function NoDataRow({ color, labels }) {
  return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
    /* @__PURE__ */ jsx("span", { className: cn(SWATCH, "border border-dashed bg-transparent"), style: { borderColor: color }, "aria-hidden": true }),
    /* @__PURE__ */ jsx("span", { className: "text-xs text-tertiary", children: labels.noData })
  ] });
}
function CompactRamp({
  ranges,
  labels,
  format
}) {
  const first = ranges[0];
  const last = ranges.at(-1);
  if (!first || !last) return null;
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1", children: [
    /* @__PURE__ */ jsx("div", { className: "flex h-2 w-full overflow-hidden rounded-full", "aria-hidden": true, children: ranges.map((entry) => /* @__PURE__ */ jsx("span", { className: "h-full flex-1", style: { backgroundColor: entry.color } }, entry.id)) }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2 text-2xs text-quaternary tabular-nums", children: [
      /* @__PURE__ */ jsx("span", { children: format(first.from) }),
      /* @__PURE__ */ jsx("span", { children: last.last ? labels.binFrom({ from: format(last.from) }) : format(last.to) })
    ] })
  ] });
}
function Section({ section, labels }) {
  const rate = section.rateSuffix === void 0 || section.rateSuffix === 1 ? void 0 : labels.rateSuffix({ per: section.format(section.rateSuffix) });
  const ranges = section.entries.filter((entry) => entry.kind === "range");
  const noData = section.entries.find((entry) => entry.kind === "no-data");
  const rampable = section.layout === "compact" && ranges.length > 0 && ranges.length === section.entries.length - (noData ? 1 : 0);
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1.5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between gap-2", children: [
      /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-secondary", children: labels.legendFor({ layer: section.label }) }),
      rate ? /* @__PURE__ */ jsx("span", { className: "text-2xs text-quaternary", children: rate }) : null
    ] }),
    rampable ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(CompactRamp, { ranges, labels, format: section.format }),
      noData ? /* @__PURE__ */ jsx(NoDataRow, { color: noData.color, labels }) : null
    ] }) : section.gradient ? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1", children: [
      /* @__PURE__ */ jsx("span", { className: "h-2 w-full rounded-full", style: { backgroundImage: `linear-gradient(to right, ${section.gradient.join(", ")})` }, "aria-hidden": true }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-2xs text-quaternary", children: [
        /* @__PURE__ */ jsx("span", { children: labels.heatLow }),
        /* @__PURE__ */ jsx("span", { children: labels.heatHigh })
      ] })
    ] }) : section.entries.map(
      (entry) => entry.kind === "no-data" ? /* @__PURE__ */ jsx(NoDataRow, { color: entry.color, labels }, entry.id) : /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx("span", { className: SWATCH, style: { backgroundColor: entry.color }, "aria-hidden": true }),
        /* @__PURE__ */ jsx("span", { className: "text-xs text-tertiary tabular-nums", children: entryText(entry, labels, section.format) })
      ] }, entry.id)
    )
  ] });
}
function Legend({ sections, collapse, labels }) {
  const collapsible = collapse !== "none";
  const [open, setOpen] = useState(collapse !== "closed");
  const [lastCollapse, setLastCollapse] = useState(collapse);
  if (lastCollapse !== collapse) {
    setLastCollapse(collapse);
    setOpen(collapse !== "closed");
  }
  const bodyId = useId();
  if (sections.length === 0) return null;
  return /* @__PURE__ */ jsxs(
    Card,
    {
      variant: "outlined",
      shadow: "sm",
      padding: "none",
      role: "group",
      "aria-label": labels.legend,
      className: "pointer-events-auto flex max-h-full min-h-0 max-w-60 min-w-40 flex-col",
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2 px-3 py-2", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-secondary", children: labels.legend }),
          collapsible ? /* @__PURE__ */ jsx(
            ButtonUtility,
            {
              size: "xs",
              variant: "tertiary",
              icon: open ? /* @__PURE__ */ jsx(ChevronUpIcon, {}) : /* @__PURE__ */ jsx(ChevronDownIcon, {}),
              tooltip: open ? labels.hideLegend : labels.showLegend,
              "aria-expanded": open,
              "aria-controls": bodyId,
              onClick: () => setOpen((v) => !v)
            }
          ) : null
        ] }),
        open ? (
          // `min-h-0` for the same reason the card needs it: without it this body will not shrink, so
          // `overflow-y-auto` never engages and the stack pushes past the canvas instead of scrolling.
          // `max-h-72` stays as the ceiling on a TALL map, where the legend should not become a column.
          /* @__PURE__ */ jsx("div", { id: bodyId, className: "flex max-h-72 min-h-0 flex-col gap-3 overflow-y-auto px-3 pb-3", children: sections.map((section) => /* @__PURE__ */ jsx(Section, { section, labels }, section.id)) })
        ) : null
      ]
    }
  );
}
var MAX_WIDTH = 96;
var METRES_PER_PIXEL_Z0 = 156543.0339 / 2;
var NICE = [1, 2, 5];
function niceDistance(budget) {
  if (!Number.isFinite(budget) || budget <= 0) return 1;
  const decade = 10 ** Math.floor(Math.log10(budget));
  let best = decade;
  for (const step of NICE) if (step * decade <= budget) best = step * decade;
  return best;
}
function metresPerPixel(zoom, latitude) {
  const clamped = Math.max(-85, Math.min(85, latitude));
  return METRES_PER_PIXEL_Z0 * Math.cos(clamped * Math.PI / 180) / 2 ** zoom;
}
function ScaleBar({ zoom, latitude, labels }) {
  const locale = useLocaleConfig().locale?.code ?? "en";
  const perPixel = metresPerPixel(zoom, latitude);
  if (!Number.isFinite(perPixel) || perPixel <= 0) return null;
  const metres = niceDistance(perPixel * MAX_WIDTH);
  const width = Math.round(metres / perPixel);
  const value = metres >= 1e3 ? metres / 1e3 : metres;
  const unit = metres >= 1e3 ? "kilometer" : "meter";
  return (
    /* `role="img"` with the name on it: an `aria-label` on a bare `<div>` has no role to attach to
       and most screen readers drop it, so the bar was nameless in practice. `img` is the right role
       for a graphic that conveys one fact — the distance — rather than a structure to navigate. */
    /* @__PURE__ */ jsxs("div", { className: "pointer-events-none flex flex-col items-start gap-0.5", role: "img", "aria-label": labels.scaleBar, children: [
      /* @__PURE__ */ jsx("span", { className: "text-2xs leading-none font-medium text-secondary tabular-nums", children: new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: 0 }).format(value) }),
      /* @__PURE__ */ jsx("div", { className: "h-1.5 border-x-2 border-b-2 border-strong", style: { width } })
    ] })
  );
}
var ROW_BUDGET = 200;
var EXTREMES = 10;
function rowsOf(projection, labels) {
  switch (projection.kind) {
    case "choropleth": {
      const outcomes = projection.join?.outcomes ?? [];
      return outcomes.map((outcome) => {
        const name = projection.nameByKey.get(outcome.key) ?? outcome.key;
        if (outcome.measure.kind === "value")
          return { key: outcome.key, name, text: projection.format(outcome.measure.value), magnitude: outcome.measure.value };
        if (outcome.measure.kind === "category") return { key: outcome.key, name, text: outcome.measure.category };
        return { key: outcome.key, name, text: labels.noData };
      });
    }
    case "points": {
      return projection.points.map((point) => ({
        key: point.key,
        name: point.name ?? point.key,
        text: point.magnitude === void 0 ? `${point.position[1].toFixed(4)}, ${point.position[0].toFixed(4)}` : String(point.magnitude),
        magnitude: point.magnitude
      }));
    }
    case "lines": {
      return projection.lines.map((line) => ({ key: line.key, name: line.name ?? line.key, text: `${line.path.length} points` }));
    }
    case "areas": {
      return projection.features.features.map((feature, index) => ({
        key: String(feature.id ?? index),
        name: projection.names[index] ?? String(index),
        text: projection.toneByIndex[index] ?? ""
      }));
    }
    case "heatmap":
    case "raster": {
      return [];
    }
  }
}
function toClipboardText(label, rows) {
  return [label, ...rows.map((row) => `${row.name}	${row.text}`)].join("\n");
}
function CopyButton({ text, labels }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2e3);
    });
  }, [text]);
  return /* @__PURE__ */ jsx(Button, { size: "sm", variant: "tertiary", onClick: copy, children: copied ? labels.copiedData : labels.copyData });
}
function levelOf(projection) {
  if (projection.kind === "choropleth") return projection.level.label;
  return projection.label;
}
function Table({
  projection,
  rows,
  labels
}) {
  const isChoropleth = projection.kind === "choropleth";
  const level = levelOf(projection);
  const categorical = isChoropleth && projection.scale?.bins === void 0;
  return /* @__PURE__ */ jsxs("table", { className: "w-full border-collapse text-sm", children: [
    /* @__PURE__ */ jsx("caption", { className: "sr-only", children: level === projection.label ? labels.summaryOf({ count: String(rows.length), layer: projection.label }) : labels.tableCaption({ layer: projection.label, level }) }),
    /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
      /* @__PURE__ */ jsx("th", { scope: "col", className: "border-b border-secondary px-2 py-1 text-left font-medium text-secondary", children: labels.tableRegionColumn }),
      /* @__PURE__ */ jsx("th", { scope: "col", className: "border-b border-secondary px-2 py-1 text-right font-medium text-secondary", children: categorical ? labels.tableCategoryColumn : labels.tableValueColumn })
    ] }) }),
    /* @__PURE__ */ jsx("tbody", { children: rows.map((row) => /* @__PURE__ */ jsxs("tr", { children: [
      /* @__PURE__ */ jsx("th", { scope: "row", className: "border-b border-secondary px-2 py-1 text-left font-normal text-primary", children: row.name }),
      /* @__PURE__ */ jsx("td", { className: "border-b border-secondary px-2 py-1 text-right text-secondary tabular-nums", children: row.text })
    ] }, row.key)) })
  ] });
}
function List({ rows, labels }) {
  return /* @__PURE__ */ jsx("ul", { "aria-label": labels.markerList, className: "flex flex-col gap-0.5 text-sm", children: rows.map((row) => /* @__PURE__ */ jsxs("li", { className: "flex items-baseline justify-between gap-3", children: [
    /* @__PURE__ */ jsx("span", { className: "text-primary", children: row.name }),
    /* @__PURE__ */ jsx("span", { className: "text-secondary tabular-nums", children: row.text })
  ] }, row.key)) });
}
function Section2({
  projection,
  labels,
  kindLabel,
  visible
}) {
  const heading = labels.layerSection({ layer: projection.label, kind: kindLabel(projection.kind) });
  if (!projection.visible) {
    return /* @__PURE__ */ jsxs("section", { hidden: true, children: [
      /* @__PURE__ */ jsx("h3", { children: heading }),
      /* @__PURE__ */ jsx("p", { children: labels.hiddenLayer({ layer: projection.label }) })
    ] });
  }
  if (projection.kind === "raster") {
    return /* @__PURE__ */ jsxs("section", { children: [
      /* @__PURE__ */ jsx("h3", { className: cn(visible && "text-sm font-semibold text-secondary"), children: heading }),
      /* @__PURE__ */ jsx("p", { className: cn(visible && "text-sm text-tertiary"), children: labels.rasterOnly({ layer: projection.label }) })
    ] });
  }
  if (projection.kind === "heatmap") {
    return /* @__PURE__ */ jsxs("section", { children: [
      /* @__PURE__ */ jsx("h3", { className: cn(visible && "text-sm font-semibold text-secondary"), children: heading }),
      /* @__PURE__ */ jsx("p", { className: cn(visible && "text-sm text-tertiary"), children: labels.densityOnly({ layer: projection.label, count: String(projection.renderedCount) }) })
    ] });
  }
  const rows = rowsOf(projection, labels);
  const enumerate = rows.length <= ROW_BUDGET;
  const isTable = projection.kind === "choropleth";
  if (enumerate) {
    return /* @__PURE__ */ jsxs("section", { className: cn(visible && "flex flex-col gap-2"), children: [
      /* @__PURE__ */ jsxs("div", { className: cn(visible && "flex items-center justify-between gap-3"), children: [
        /* @__PURE__ */ jsx("h3", { className: cn(visible && "text-sm font-semibold text-secondary"), children: heading }),
        visible ? /* @__PURE__ */ jsx(CopyButton, { text: toClipboardText(projection.label, rows), labels }) : null
      ] }),
      isTable ? /* @__PURE__ */ jsx(Table, { projection, rows, labels }) : /* @__PURE__ */ jsx(List, { rows, labels })
    ] });
  }
  const ranked = [...rows];
  ranked.sort((a, b) => (b.magnitude ?? 0) - (a.magnitude ?? 0));
  const top = ranked.slice(0, EXTREMES);
  const magnitudes = rows.flatMap((row) => row.magnitude === void 0 ? [] : [row.magnitude]);
  const low = magnitudes.length > 0 ? Math.min(...magnitudes) : void 0;
  const high = magnitudes.length > 0 ? Math.max(...magnitudes) : void 0;
  const format = projection.kind === "choropleth" ? projection.format : String;
  return /* @__PURE__ */ jsxs("section", { className: cn(visible && "flex flex-col gap-2"), children: [
    /* @__PURE__ */ jsxs("div", { className: cn(visible && "flex items-center justify-between gap-3"), children: [
      /* @__PURE__ */ jsx("h3", { className: cn(visible && "text-sm font-semibold text-secondary"), children: heading }),
      visible ? /* @__PURE__ */ jsx(CopyButton, { text: toClipboardText(projection.label, rows), labels }) : null
    ] }),
    /* @__PURE__ */ jsxs("p", { className: cn(visible && "text-sm text-tertiary"), children: [
      labels.summaryOf({ count: String(rows.length), layer: projection.label }),
      low !== void 0 && high !== void 0 ? ` ${labels.rangeOf({ from: format(low), to: format(high) })}` : null
    ] }),
    /* @__PURE__ */ jsx("h4", { className: cn(visible && "text-xs font-semibold text-tertiary"), children: labels.topN({ n: String(EXTREMES) }) }),
    /* @__PURE__ */ jsx(List, { rows: top, labels }),
    /* @__PURE__ */ jsxs("details", { children: [
      /* @__PURE__ */ jsx("summary", { className: cn(visible && "cursor-pointer text-sm text-brand-secondary"), children: labels.showAllRows({ count: String(rows.length) }) }),
      isTable ? /* @__PURE__ */ jsx(Table, { projection, rows, labels }) : /* @__PURE__ */ jsx(List, { rows, labels })
    ] })
  ] });
}
function TextAlternative({ id, projections, labels, visible, kindLabel }) {
  return /* @__PURE__ */ jsxs("div", { id, className: visible ? "flex flex-col gap-4 border-t border-secondary px-4 py-4" : "sr-only", children: [
    /* @__PURE__ */ jsx("h2", { className: cn(visible && "text-sm font-semibold text-primary"), children: labels.tableHeading }),
    projections.map((projection) => /* @__PURE__ */ jsx(Section2, { projection, labels, kindLabel, visible }, projection.id))
  ] });
}
function TimeBar({ time, labels, playable, onFrame, onPlaying, onHeight }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => onHeight(node.offsetHeight + 12);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      observer.disconnect();
      onHeight(0);
    };
  }, [onHeight]);
  const current = time.frames.find((frame) => frame.key === time.frame);
  return /* @__PURE__ */ jsx("div", { ref, className: "pointer-events-auto w-full", children: /* @__PURE__ */ jsx(Card, { variant: "outlined", shadow: "sm", padding: "sm", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
    playable ? /* @__PURE__ */ jsx(
      ButtonUtility,
      {
        size: "sm",
        className: "pointer-coarse:p-3",
        icon: time.playing ? /* @__PURE__ */ jsx(PauseIcon, {}) : /* @__PURE__ */ jsx(PlayIcon, {}),
        tooltip: time.playing ? labels.pause : labels.play,
        "aria-pressed": time.playing,
        onClick: () => onPlaying(!time.playing)
      }
    ) : null,
    /* @__PURE__ */ jsx(
      Slider,
      {
        className: "min-w-0 flex-1",
        size: "sm",
        band: "ticks",
        valuePosition: "none",
        "aria-label": labels.timeFrame,
        stops: time.frames.map((frame) => ({ value: frame.key, label: frame.label })),
        value: time.frame,
        onValueChange: (value) => {
          onPlaying(false);
          if (typeof value === "string") onFrame(value);
        }
      }
    ),
    /* @__PURE__ */ jsx("span", { className: "w-24 shrink-0 text-right text-sm text-secondary tabular-nums", children: current?.label ?? "" })
  ] }) }) });
}
var OFFSET = 14;
var FLIP_MARGIN = 220;
function MapTooltip({ x, y, width, height, title, value, body }) {
  const flipX = x > width - FLIP_MARGIN;
  const flipY = y > height - 80;
  return /* @__PURE__ */ jsx(
    "div",
    {
      "data-map-tooltip": "",
      "aria-hidden": "true",
      className: "pointer-events-none absolute z-20 max-w-56",
      style: {
        left: flipX ? void 0 : x + OFFSET,
        right: flipX ? width - x + OFFSET : void 0,
        top: flipY ? void 0 : y + OFFSET,
        bottom: flipY ? height - y + OFFSET : void 0
      },
      children: /* @__PURE__ */ jsx(Card, { variant: "outlined", shadow: "md", padding: "sm", children: body ?? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-0.5", children: [
        /* @__PURE__ */ jsx("span", { className: "text-sm font-medium text-primary", children: title }),
        value === void 0 ? null : /* @__PURE__ */ jsx("span", { className: "text-sm text-secondary tabular-nums", children: value })
      ] }) })
    }
  );
}
function useMapEngine(options) {
  const { container, style, init, reducedMotion = false, interactiveLayerIds, onReady, onError } = options;
  const [status, setStatus] = useState(() => isEngineLoaded() ? "loading" : "loading");
  const [error, setError] = useState(void 0);
  const [instance, setInstance] = useState(void 0);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const reducedMotionRef = useRef(reducedMotion);
  const layersRef = useRef(interactiveLayerIds);
  const initRef = useRef(init);
  const styleRef = useRef(style);
  onReadyRef.current = onReady;
  onErrorRef.current = onError;
  reducedMotionRef.current = reducedMotion;
  layersRef.current = interactiveLayerIds;
  initRef.current = init;
  styleRef.current = style;
  const handleInstanceRef = useRef(void 0);
  useEffect(() => {
    if (!container) return;
    if (!isEngineSupported()) {
      setStatus("unsupported");
      return;
    }
    let cancelled = false;
    let created;
    let unsubscribeLoad;
    let unsubscribeError;
    void (async () => {
      try {
        const engine = await loadEngine();
        if (cancelled) return;
        created = createMap(engine, { ...initRef.current, container, style: styleRef.current });
        handleInstanceRef.current = created;
        setInstance(created);
        unsubscribeLoad = onMapEvent(created, "load", () => {
          if (cancelled) return;
          setStatus("ready");
        });
        unsubscribeError = onMapEvent(created, "error", (event) => {
          if (cancelled) return;
          const reason = event?.error?.message;
          if (reason) devWarn(`<DataMap> engine error: ${reason}`);
          onErrorRef.current?.(reason);
        });
      } catch (error_) {
        if (cancelled) return;
        setError(error_);
        setStatus("error");
        onErrorRef.current?.(error_);
      }
    })();
    return () => {
      cancelled = true;
      unsubscribeLoad?.();
      unsubscribeError?.();
      destroyMap(created);
      created = void 0;
      handleInstanceRef.current = void 0;
      setInstance(void 0);
      setStatus("loading");
    };
  }, [container]);
  const [sizeTick, setSizeTick] = useState(0);
  useEffect(() => {
    if (!container) return;
    const observer = new ResizeObserver(() => {
      const live = handleInstanceRef.current;
      if (live) redraw(live);
      setSizeTick((tick) => tick + 1);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [container]);
  const handleRef = useRef(void 0);
  const setCamera = useCallback((move) => {
    const live = handleInstanceRef.current;
    if (!live) return;
    stopCamera(live);
    moveCamera(live, resolveMove(move, reducedMotionRef.current));
  }, []);
  const fitBoundsCb = useCallback((move) => {
    const live = handleInstanceRef.current;
    if (!live) return;
    stopCamera(live);
    fitBounds(live, resolveFit(move, reducedMotionRef.current));
  }, []);
  const queryAtCb = useCallback((point) => {
    const live = handleInstanceRef.current;
    return live ? queryAt(live, point, layersRef.current) : [];
  }, []);
  if (!handleRef.current) {
    handleRef.current = {
      getCamera: () => {
        const live = handleInstanceRef.current;
        return live ? getCamera(live) : { center: [0, 0], zoom: 0, bearing: 0, pitch: 0 };
      },
      setCamera,
      fitBounds: fitBoundsCb,
      queryAt: queryAtCb,
      redraw: () => {
        const live = handleInstanceRef.current;
        if (live) redraw(live);
      }
    };
  }
  const announcedRef = useRef(false);
  useEffect(() => {
    if (status !== "ready" || announcedRef.current) return;
    announcedRef.current = true;
    const handle = handleRef.current;
    if (handle) onReadyRef.current?.(handle);
  }, [status]);
  useEffect(() => {
    if (status === "loading") announcedRef.current = false;
  }, [status]);
  return { status, error, instance, sizeTick, handle: status === "ready" ? handleRef.current : void 0 };
}
function useMapPaint(options) {
  const { instance, ready, mode, projections, specs, domPointLayers, styleGeneration, isolate = false } = options;
  const appliedRef = useRef(
    /* @__PURE__ */ new Map()
  );
  const resultRef = useRef({ interactiveLayerIds: [], sourceByLayer: /* @__PURE__ */ new Map() });
  useEffect(() => {
    if (!instance || !ready) return;
    const applied = appliedRef.current;
    const specById = new Map(specs.map((spec) => [spec.id, spec]));
    const wanted = /* @__PURE__ */ new Set();
    const interactiveLayerIds = [];
    const sourceByLayer = /* @__PURE__ */ new Map();
    for (const projection of projections) {
      const spec = specById.get(projection.id);
      if (!spec) continue;
      const plan = planLayer(projection, spec, mode, domPointLayers.has(projection.id), isolate);
      if (!plan) continue;
      wanted.add(projection.id);
      sourceByLayer.set(projection.id, plan.sourceId);
      if (projection.visible) interactiveLayerIds.push(...projection.interactive ? plan.interactiveLayerIds : []);
      const previous = applied.get(projection.id);
      const live = previous !== void 0 && previous.generation === styleGeneration && hasSource(instance, plan.sourceId);
      if (live) {
        const signature = planSignature(plan);
        if (previous.signature === signature) {
          if (previous.visible !== projection.visible) {
            for (const layer of plan.layers) setLayerVisibility(instance, String(layer.id), projection.visible);
          }
          applied.set(projection.id, { plan, generation: styleGeneration, signature, visible: projection.visible });
          continue;
        }
        if (plan.source && "data" in plan.source) setSourceData(instance, plan.sourceId, plan.source.data);
        repaint(instance, plan);
      } else {
        if (previous)
          removeSourceAndLayers(
            instance,
            previous.plan.sourceId,
            previous.plan.layers.map((l) => String(l.id))
          );
        addSource(instance, plan.sourceId, plan.source ?? {}, plan.layers, hasLayer(instance, DATA_INSERTION_LAYER_ID) ? DATA_INSERTION_LAYER_ID : void 0);
        applied.set(projection.id, { plan, generation: styleGeneration, signature: planSignature(plan), visible: projection.visible });
      }
      for (const layer of plan.layers) setLayerVisibility(instance, String(layer.id), projection.visible);
      applied.set(projection.id, { plan, generation: styleGeneration, signature: planSignature(plan), visible: projection.visible });
    }
    for (const [id, entry] of applied) {
      if (wanted.has(id)) continue;
      removeSourceAndLayers(
        instance,
        entry.plan.sourceId,
        entry.plan.layers.map((l) => String(l.id))
      );
      applied.delete(id);
    }
    resultRef.current = { interactiveLayerIds, sourceByLayer };
  }, [instance, ready, mode, projections, specs, domPointLayers, styleGeneration, isolate]);
  useEffect(
    () => () => {
      appliedRef.current = /* @__PURE__ */ new Map();
    },
    []
  );
  return resultRef;
}
function planSignature(plan) {
  const data = plan.source && "data" in plan.source ? dataId(plan.source.data) : "-";
  return `${data}|${plan.layers.map((layer) => `${String(layer.id)}:${JSON.stringify(layer.paint ?? {})}:${JSON.stringify(layer.filter ?? null)}`).join("|")}`;
}
var dataIds = /* @__PURE__ */ new WeakMap();
var nextDataId = 0;
function dataId(data) {
  if (!data || typeof data !== "object") return String(data);
  let id = dataIds.get(data);
  if (id === void 0) {
    id = nextDataId++;
    dataIds.set(data, id);
  }
  return `d${id}`;
}
function repaint(instance, plan) {
  for (const layer of plan.layers) {
    const paint = layer.paint;
    if (!paint) continue;
    for (const [property, value] of Object.entries(paint)) setPaint(instance, String(layer.id), property, value);
  }
}
function useThemeMode() {
  const [mode, setMode] = useState("light");
  useEffect(() => {
    const read = () => setMode(document.documentElement.classList.contains("dark") ? "dark" : "light");
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return mode;
}
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = globalThis.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setReduced(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return reduced;
}
function useCoarsePointer() {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const query = globalThis.matchMedia("(pointer: coarse)");
    const read = () => setCoarse(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return coarse;
}
var DEFAULT_CONTROLS = ["zoom", "reset", "fitData", "layers"];
var DOM_POINT_CEILING = 300;
var FRAMED_BY_BOUNDS = "bounds";
function DataMap({
  source = DEFAULT_MAP_SOURCE,
  view,
  legend = "stacked",
  controls = DEFAULT_CONTROLS,
  transport = "bar",
  textAlternative = "sr-only",
  fallback = "text",
  gestures = "cooperative",
  attribution,
  labels: labelOverrides,
  onReady,
  className,
  ...rest
}) {
  const labels = useLabels("map", MAP_LABELS, labelOverrides);
  const locale = useLocaleConfig().locale?.code ?? "en";
  const mode = useThemeMode();
  const reducedMotion = useReducedMotion();
  const coarsePointer = useCoarsePointer();
  const textId = useId();
  const [container, setContainer] = useState(null);
  const containerRef = useCallback((node) => setContainer(node), []);
  const [root, setRoot] = useState(null);
  const rootRef = useCallback((node) => setRoot(node), []);
  const { internal } = view;
  const kindLabels = useMemo(
    () => ({
      choropleth: labels.kindChoropleth,
      points: labels.kindPoints,
      heatmap: labels.kindHeatmap,
      lines: labels.kindLines,
      areas: labels.kindAreas,
      raster: labels.kindRaster
    }),
    [labels.kindChoropleth, labels.kindPoints, labels.kindHeatmap, labels.kindLines, labels.kindAreas, labels.kindRaster]
  );
  useEffect(() => {
    internal.setKindLabels(kindLabels);
  }, [internal, kindLabels]);
  useEffect(() => {
    if (source === DEFAULT_MAP_SOURCE) warnDefaultSource();
  }, [source]);
  const style = useMemo(
    () => buildMapStyle({ mode, source, locale, engineLabels: { markerTitle: labels.engineMarkerTitle } }),
    [mode, source, locale, labels.engineMarkerTitle]
  );
  const cameraOptions = internal.cameraOptions;
  const openingBoundsRef = useRef(void 0);
  const openingSettledRef = useRef(false);
  if (!openingSettledRef.current) {
    const intent = cameraOptions.fit ?? "contain";
    if (intent === "none" || cameraOptions.center !== void 0) {
      openingSettledRef.current = true;
    } else {
      const opening = cameraOptions.bounds ?? internal.dataBounds();
      if (opening) {
        openingBoundsRef.current = opening;
        openingSettledRef.current = true;
      }
    }
  }
  const { status, instance, sizeTick, handle } = useMapEngine({
    container,
    style,
    reducedMotion,
    init: {
      cooperativeGestures: gestures === "cooperative",
      center: cameraOptions.center,
      zoom: cameraOptions.zoom,
      minZoom: cameraOptions.zoomRange?.min,
      maxZoom: cameraOptions.zoomRange?.max,
      bounds: openingBoundsRef.current,
      // The chrome is measured after the first commit, so the legend has no width yet and this is
      // the same minimum `padding` initialises to. The opening fit below refines it — a reframe by
      // the legend's width, rather than a cut out of the ocean.
      fitPadding: chromePadding({}),
      fitMaxZoom: cameraOptions.zoomRange?.max,
      /* D4 / correction C1 — the engine's own chrome, in the app's language. `cooperativeGestures` is
       * live on every map by default, so this is not theoretical: without it a Thai UI showed an
       * English "Use ⌘ + scroll to zoom the map" from inside the one file `i18n:check` cannot see. */
      locale: {
        "Marker.Title": labels.engineMarkerTitle,
        "Popup.Close": labels.engineClosePopup,
        "CooperativeGesturesHandler.WindowsHelpText": labels.engineGestureCtrl,
        "CooperativeGesturesHandler.MacHelpText": labels.engineGestureMac,
        "CooperativeGesturesHandler.MobileHelpText": labels.engineGestureTouch
      }
    },
    onReady
  });
  const ready = status === "ready";
  useEffect(() => {
    internal.setStatus(status);
  }, [internal, status]);
  const projections = internal.projections;
  const resolvedLegend = resolveLegend(legend);
  const legendLayout = resolvedLegend?.layout;
  const legendCollapse = resolvedLegend?.collapse ?? "none";
  const legendRef = useRef(null);
  const [padding2, setPadding] = useState(() => chromePadding({}));
  const timeHeightRef = useRef(0);
  const measureChrome = useCallback(() => {
    const node = legendRef.current;
    setPadding(
      chromePadding({
        ...node && { legendWidth: node.offsetWidth + 24, legendSide: "right" },
        breadcrumbHeight: 56,
        timeHeight: timeHeightRef.current
      })
    );
  }, []);
  useEffect(() => {
    const node = legendRef.current;
    if (!node) return;
    measureChrome();
    const observer = new ResizeObserver(measureChrome);
    observer.observe(node);
    return () => observer.disconnect();
  }, [legendLayout, legendCollapse, measureChrome]);
  const onTimeHeight = useCallback(
    (height) => {
      if (timeHeightRef.current === height) return;
      timeHeightRef.current = height;
      measureChrome();
    },
    [measureChrome]
  );
  const paddingRef = useRef(padding2);
  paddingRef.current = padding2;
  useEffect(() => {
    if (!handle) return;
    internal.attach({ handle, padding: () => paddingRef.current });
    return () => internal.attach(void 0);
  }, [internal, handle]);
  const geoData = useMemo(
    () => source.kind === "geojson" ? [source.land, source.water, source.rivers, source.boundaries, source.borders, source.places] : [],
    [source]
  );
  const styleKey = `${mode}:${locale}:${sourceKey(source)}`;
  const [styleGeneration, setStyleGeneration] = useState(0);
  const appliedRef = useRef({ key: styleKey, data: geoData });
  useEffect(() => {
    if (!instance || !ready) return;
    const applied = appliedRef.current;
    if (applied.key === styleKey && applied.data.length === geoData.length && applied.data.every((d, i) => d === geoData[i])) return;
    appliedRef.current = { key: styleKey, data: geoData };
    swapStyle(instance, style, { sourceIds: [], layerIds: [], beforeLayerId: DATA_INSERTION_LAYER_ID });
    let done = false;
    const off = onMapEvent(instance, "styledata", () => {
      if (done) return;
      done = true;
      setStyleGeneration((generation) => generation + 1);
      off();
    });
    return off;
  }, [instance, ready, styleKey, geoData, style]);
  const domPointLayers = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    for (const spec of internal.layerSpecs) {
      if (spec.kind !== "points") continue;
      if (spec.renderMarker !== void 0 && spec.mode === "gl") warnMarkerForcesDom(spec.id);
      const forced = spec.renderMarker !== void 0 || spec.mode === "dom";
      const resolved = forced || spec.mode !== "gl" && spec.rows.length <= DOM_POINT_CEILING;
      if (resolved) set.add(spec.id);
    }
    return set;
  }, [internal.layerSpecs]);
  const isolate = internal.emphasis === "isolate" && view.selected.length > 0;
  const paint = useMapPaint({ instance, ready, mode, projections, specs: internal.layerSpecs, domPointLayers, styleGeneration, isolate });
  const { tick, zoom } = useCameraTick(instance, handle);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!instance || !ready) return;
    const report = (settled) => {
      internal.reportCamera(getCamera(instance), getBounds(instance), settled);
    };
    report(false);
    const offEnd = onMoveEnd(instance, () => {
      report(true);
      setIdle(true);
    });
    const offStart = onMoveStart(instance, () => setIdle(false));
    return () => {
      offEnd();
      offStart();
    };
  }, [instance, ready, internal]);
  const anyLoading = projections.some((p) => p.kind === "choropleth" && p.loading);
  const dataGeneration = projections.map((p) => `${p.id}:${p.renderedCount}:${p.visible ? 1 : 0}`).join("|");
  useEffect(() => {
    setIdle(false);
  }, [dataGeneration]);
  useEffect(() => {
    if (!instance || !ready) return;
    if (isMapIdle(instance)) setIdle(true);
    const off = onIdle(instance, () => setIdle(true));
    const diagnose = setTimeout(() => {
      if (isMapIdle(instance)) return;
      const reasons = pendingSources(instance);
      if (reasons.length > 0)
        devWarn(
          `<DataMap> has not reported idle after 10s. Blocked on: ${reasons.join(", ")}. "sourcesDirty" means something is re-applying paint every frame; "source:<id>" means that source has not loaded.`
        );
    }, 1e4);
    return () => {
      clearTimeout(diagnose);
      off();
    };
  }, [instance, ready, dataGeneration]);
  const framedLayersRef = useRef(void 0);
  const userMovedRef = useRef(false);
  useEffect(() => {
    if (!instance || !ready) return;
    return onMapEvent(instance, "movestart", (payload) => {
      if (payload && typeof payload === "object" && payload.originalEvent) userMovedRef.current = true;
    });
  }, [instance, ready]);
  useEffect(() => {
    if (!ready || !handle) return;
    if (userMovedRef.current) return;
    const intent = cameraOptions.fit ?? "contain";
    if (intent === "none" || cameraOptions.center !== void 0) return;
    if (cameraOptions.bounds) {
      if (framedLayersRef.current !== void 0) return;
      framedLayersRef.current = FRAMED_BY_BOUNDS;
      handle.fitBounds({
        bounds: cameraOptions.bounds,
        padding: padding2,
        fit: intent,
        maxZoom: cameraOptions.zoomRange?.max,
        // The OPENING frame cuts unless told otherwise — an arc from [0,0] into the data is a
        // 280ms flight over the Atlantic, which is the thing `openingBoundsRef` exists to prevent.
        intro: cameraOptions.intro ?? "instant"
      });
      return;
    }
    const landed = new Set(projections.filter((p) => p.renderedCount > 0).map((p) => p.id));
    if (landed.size === 0) return;
    const framed = framedLayersRef.current === FRAMED_BY_BOUNDS ? void 0 : framedLayersRef.current;
    if (framed && [...landed].every((id) => framed.has(id))) return;
    framedLayersRef.current = framed ? /* @__PURE__ */ new Set([...framed, ...landed]) : landed;
    view.fitTo("data", { intro: cameraOptions.intro ?? "instant", fit: intent });
  }, [ready, handle, instance, cameraOptions, padding2, projections, view, sizeTick]);
  const [popup, setPopup] = useState(void 0);
  const [hovered, setHovered] = useState(void 0);
  const [cursor, setCursor] = useState("grab");
  const [canvasBox, setCanvasBox] = useState({ width: 0, height: 0 });
  const hitAt = useCallback(
    (x, y) => {
      if (!instance) return void 0;
      const [feature] = queryAt(instance, { x, y }, paint.current.interactiveLayerIds);
      if (!feature) return void 0;
      const projection = projections.find((p) => feature.layerId.startsWith(`jz-data-${p.id}-`));
      if (!projection) return void 0;
      const key = projection.kind === "choropleth" ? renderedFeatureKey(feature, projection.joinProperty) : feature.id ?? String(feature.properties["jz:key"] ?? "");
      return key === void 0 ? void 0 : { layerId: projection.id, featureId: key };
    },
    [instance, paint, projections]
  );
  const onPointerMove = useCallback(
    (event) => {
      const box = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const next = hitAt(x, y);
      setCursor(next ? "pointer" : "grab");
      setCanvasBox((current) => current.width === box.width && current.height === box.height ? current : { width: box.width, height: box.height });
      setHovered(() => {
        if (!next) return;
        return { ...next, x, y };
      });
    },
    [hitAt]
  );
  const onPointerLeave = useCallback(() => {
    setHovered(void 0);
    setCursor("grab");
  }, []);
  const previousHoverRef = useRef(void 0);
  const hoveredLayerId = hovered?.layerId;
  const hoveredFeatureId = hovered?.featureId;
  useEffect(() => {
    if (!instance || !ready) return;
    const previous = previousHoverRef.current;
    if (previous) setFeatureState(instance, sourceIdFor(previous.layerId), previous.featureId, { hover: false });
    if (hoveredLayerId !== void 0 && hoveredFeatureId !== void 0) {
      setFeatureState(instance, sourceIdFor(hoveredLayerId), hoveredFeatureId, { hover: true });
    }
    previousHoverRef.current = hoveredLayerId !== void 0 && hoveredFeatureId !== void 0 ? { layerId: hoveredLayerId, featureId: hoveredFeatureId } : void 0;
  }, [instance, ready, hoveredLayerId, hoveredFeatureId]);
  useEffect(() => {
    if (!instance || !ready) return;
    for (const projection of projections) {
      if (projection.kind !== "choropleth" || !projection.join) continue;
      const sourceId = sourceIdFor(projection.id);
      clearFeatureState(instance, sourceId);
      for (const outcome of projection.join.outcomes) {
        if (outcome.measure.kind === "none") setFeatureState(instance, sourceId, outcome.key, { nodata: true });
      }
    }
  }, [instance, ready, projections]);
  const previousSelectionRef = useRef([]);
  useEffect(() => {
    if (!instance || !ready) return;
    for (const ref of previousSelectionRef.current) setFeatureState(instance, sourceIdFor(ref.layerId), ref.featureId, { selected: false });
    for (const ref of view.selected) setFeatureState(instance, sourceIdFor(ref.layerId), ref.featureId, { selected: true });
    previousSelectionRef.current = view.selected;
  }, [instance, ready, view.selected]);
  const onClick = useCallback(
    (event) => {
      const box = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const hit = hitAt(x, y);
      if (!hit) {
        setPopup(void 0);
        view.clearSelection();
        return;
      }
      const projection = projections.find((p) => p.id === hit.layerId);
      if (projection?.kind === "choropleth" && projection.canDrill) {
        view.drillInto(hit);
        setPopup(void 0);
        return;
      }
      view.select(
        internal.selectionMode === "multiple" ? [...view.selected.filter((r) => r.featureId !== hit.featureId || r.layerId !== hit.layerId), hit] : [hit]
      );
      setPopup({ ...hit, x, y });
    },
    [hitAt, projections, view, internal.selectionMode]
  );
  const legendSections = useMemo(() => {
    const sections = [];
    if (!legendLayout) return sections;
    for (const projection of projections) {
      const spec = internal.layerSpecs.find((s) => s.id === projection.id);
      if (!projection.visible || spec?.legend === "none") continue;
      const layout = spec?.legend === "expanded" ? "stacked" : legendLayout;
      if (projection.kind === "choropleth" && projection.scale) {
        sections.push({
          id: projection.id,
          label: projection.label,
          layout,
          entries: projection.scale.entries,
          format: projection.format,
          rateSuffix: projection.scale.rateSuffix
        });
      } else if (projection.kind === "heatmap") {
        sections.push({ id: projection.id, label: projection.label, layout, entries: [], gradient: projection.ramp ?? MAP_HEAT_SCALE[mode], format: String });
      } else {
        const painted = tonesPainted(projection);
        const toneLabels = spec && "toneLabels" in spec ? spec.toneLabels : void 0;
        if (painted.length > 1 && !toneLabels) warnUnkeyedTones(projection.id, painted.length);
        const entries = painted.flatMap((tone) => {
          const label = toneLabels?.[tone];
          if (label === void 0) return [];
          return [{ kind: "category", id: `${projection.id}-${tone}`, color: MAP_TONE_COLORS[mode][tone].fill, label }];
        });
        if (entries.length > 0) sections.push({ id: projection.id, label: projection.label, layout, entries, format: String });
      }
    }
    return sections;
  }, [projections, internal.layerSpecs, mode, legendLayout]);
  const formatNumber = useMemo(() => {
    const nf = new Intl.NumberFormat(locale);
    return (value) => nf.format(value);
  }, [locale]);
  const announcement = useAnnouncement(projections, view, labels, formatNumber);
  const tooltip = useMemo(() => {
    if (!hovered || coarsePointer) return;
    const spec = internal.layerSpecs.find((s) => s.id === hovered.layerId);
    if (spec?.interactive === false) return;
    const described = describeFeature(
      projections.find((p) => p.id === hovered.layerId),
      spec,
      hovered.featureId,
      void 0,
      "tooltip",
      formatNumber
    );
    return described && { ...described, x: hovered.x, y: hovered.y };
  }, [hovered, coarsePointer, internal.layerSpecs, projections, formatNumber]);
  const showText = textAlternative === "visible" || textAlternative === "responsive" && coarsePointer || status === "unsupported" && fallback === "text";
  const staticImage = typeof fallback === "object" ? fallback : void 0;
  const credit = [basemapAttribution(source), attribution].filter(Boolean).join(" \xB7 ");
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: rootRef,
      className: cn(
        // `w-full` because a map has NO INTRINSIC WIDTH. Left to shrink-to-fit — which is what a
        // centring flex parent does to a block child — the container measures 0, MapLibre leaves the
        // canvas at its element default of 300px, and the DOM markers land outside it entirely. Bound
        // the HEIGHT via `className`; the width is the column's.
        "relative isolate w-full overflow-hidden rounded-xl ring-1 ring-secondary ring-inset",
        className
      ),
      ...rest,
      children: [
        /* @__PURE__ */ jsx(
          "div",
          {
            ref: containerRef,
            className: "size-full min-h-64",
            style: { cursor },
            role: "region",
            "aria-label": labels.region,
            "aria-roledescription": labels.roleDescription,
            ...rest["aria-label"] === void 0 ? {} : { "aria-label": rest["aria-label"] },
            "aria-describedby": textAlternative === "none" ? void 0 : textId,
            "aria-busy": anyLoading ? true : void 0,
            "data-map-idle": idle && !anyLoading ? "true" : "false",
            "data-map-status": status,
            onPointerMove,
            onPointerLeave,
            onClick
          }
        ),
        projections.map((projection) => {
          if (projection.kind !== "points" || !projection.visible || !domPointLayers.has(projection.id)) return null;
          const spec = internal.layerSpecs.find((s) => s.id === projection.id);
          if (spec?.kind !== "points") return null;
          const clusterOptions = spec.cluster;
          return /* @__PURE__ */ jsx(
            DomMarkerLayer,
            {
              instance,
              ready,
              layerId: projection.id,
              points: projection.points,
              shape: projection.marker,
              magnitudeRange: projection.magnitudeRange,
              cluster: clusterOptions === false || clusterOptions === void 0 ? false : (
                // A coarse pointer clusters harder: at a 44px target, two pins closer than 44px have
                // overlapping targets, so the radius keys off the POINTER rather than being fixed.
                { radius: clusterOptions.radius ?? (coarsePointer ? 64 : 48), maxZoom: clusterOptions.maxZoom ?? 14 }
              ),
              cameraTick: tick,
              zoom,
              selectedKeys: new Set(view.selected.filter((r) => r.layerId === projection.id).map((r) => r.featureId)),
              renderMarker: spec.renderMarker,
              clusterLabel: (count) => labels.clusterOf({ count }),
              formatCount: (count) => new Intl.NumberFormat(locale).format(count),
              markerTitle: labels.engineMarkerTitle,
              coincident: clusterOptions === false || clusterOptions === void 0 ? "stack" : clusterOptions.coincident ?? "stack",
              onPick: (point, at) => {
                view.select([{ layerId: projection.id, featureId: point.key }]);
                setPopup({ layerId: projection.id, featureId: point.key, x: at.x, y: at.y, point: point.row });
              },
              onExpand: (entry) => {
                if (!instance || !handle) return;
                const target = centroidOf(entry.members.map((m) => m.position));
                moveCamera(instance, {
                  center: target,
                  zoom: Math.min(handle.getCamera().zoom + 2, 18),
                  transition: reducedMotion ? "jump" : "ease",
                  duration: 500
                });
              }
            },
            projection.id
          );
        }),
        /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0 flex min-h-0 flex-col justify-between p-3", children: [
          /* @__PURE__ */ jsx(MapChrome, { view, controls, labels, root, formatNumber }),
          /* @__PURE__ */ jsxs("div", { className: "flex min-h-0 flex-col gap-2", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex min-h-0 items-end justify-between gap-3", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-start gap-1.5", children: [
                controls.includes("scale") ? /* @__PURE__ */ jsx(ScaleBar, { zoom: view.camera.zoom, latitude: view.camera.center[1], labels }) : null,
                credit ? /* @__PURE__ */ jsx("span", { className: "pointer-events-auto rounded-sm bg-primary px-1.5 py-0.5 text-2xs text-quaternary ring-1 ring-secondary ring-inset", children: credit }) : null
              ] }),
              /* @__PURE__ */ jsx("div", { ref: legendRef, className: "ml-auto", children: legendLayout ? /* @__PURE__ */ jsx(Legend, { sections: legendSections, collapse: legendCollapse, labels }) : null })
            ] }),
            transport === "bar" && view.time ? /* @__PURE__ */ jsx(
              TimeBar,
              {
                time: view.time,
                labels,
                playable: internal.playbackEnabled,
                onFrame: view.setFrame,
                onPlaying: view.setPlaying,
                onHeight: onTimeHeight
              }
            ) : null
          ] })
        ] }),
        status === "unsupported" && !staticImage ? /* @__PURE__ */ jsx("div", { className: "absolute inset-x-0 top-0 bg-primary p-4 text-center text-sm text-tertiary", children: labels.unsupported }) : null,
        status === "unsupported" && staticImage ? (
          // Coherent ONLY when the caller supplies the image: generating one would need a rendering
          // service we do not run and would ship the caller's data to it — an operational and privacy
          // commitment disguised as a convenience.
          /* @__PURE__ */ jsx("img", { src: staticImage.image, alt: staticImage.alt, className: "absolute inset-0 size-full object-cover" })
        ) : null,
        ready && anyLoading ? /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-0", "aria-hidden": "true", children: /* @__PURE__ */ jsx(Skeleton, { className: "size-full rounded-none" }) }) : null,
        ready && !anyLoading && projections.length > 0 && projections.every((p) => p.renderedCount === 0) ? /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-0 flex items-center justify-center p-4", children: /* @__PURE__ */ jsx(Card, { variant: "outlined", shadow: "sm", padding: "md", children: /* @__PURE__ */ jsx("span", { className: "text-sm text-tertiary", children: labels.empty }) }) }) : null,
        projections.some((p) => p.kind === "choropleth" && p.error !== void 0) ? /* @__PURE__ */ jsx("div", { className: "pointer-events-auto absolute inset-x-0 bottom-14 mx-auto w-fit", children: /* @__PURE__ */ jsx(Card, { variant: "outlined", shadow: "md", padding: "sm", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsx("span", { className: "text-sm text-error-primary", children: labels.loadError }),
          /* @__PURE__ */ jsx(Button, { size: "sm", variant: "secondary", onClick: () => view.drillUp(), children: labels.retry })
        ] }) }) }) : null,
        /* @__PURE__ */ jsx("div", { "aria-live": "polite", className: "sr-only", children: /* @__PURE__ */ jsx("span", { children: announcement.text }, announcement.seq) }),
        tooltip ? /* @__PURE__ */ jsx(
          MapTooltip,
          {
            x: tooltip.x,
            y: tooltip.y,
            width: canvasBox.width,
            height: canvasBox.height,
            title: tooltip.title,
            value: tooltip.value,
            body: tooltip.body
          }
        ) : null,
        popup ? /* @__PURE__ */ jsx(
          MapPopup,
          {
            popup,
            projections,
            specs: internal.layerSpecs,
            labels,
            formatNumber,
            onClose: () => setPopup(void 0)
          }
        ) : null,
        textAlternative === "none" && !(status === "unsupported" && fallback === "text") ? null : /* @__PURE__ */ jsx(TextAlternative, { id: textId, projections, labels, visible: showText, kindLabel: (kind) => kindLabels[kind] })
      ]
    }
  );
}
function describeFeature(projection, spec, featureId, point, which, formatNumber) {
  if (!projection || !spec) return void 0;
  if (projection.kind === "choropleth" && spec.kind === "choropleth") {
    const outcome = projection.join?.byKey.get(featureId);
    const feature = projection.features?.features.find((f) => String(f.properties?.[projection.joinProperty] ?? "") === featureId);
    const render = which === "tooltip" ? spec.renderTooltip : spec.renderPopup;
    const measure = outcome?.measure;
    return {
      title: projection.nameByKey.get(featureId) ?? featureId,
      // A categorical scale's answer is a WORD, a quantitative one's is a formatted number, and an
      // unjoined feature has neither — which is a real state and must read as absent rather than as
      // zero, the classic choropleth lie.
      value: measure?.kind === "value" ? projection.format(measure.value) : measure?.kind === "category" ? measure.category : void 0,
      // `rows` PLURAL and possibly EMPTY — an unjoined feature must render rather than crash.
      body: feature && render ? render(feature, outcome?.rows ?? []) : void 0
    };
  }
  if (projection.kind === "points" && spec.kind === "points") {
    const found = projection.points.find((p) => p.key === featureId);
    const row = point ?? found?.row;
    const render = which === "tooltip" ? spec.renderTooltip : spec.renderPopup;
    return {
      title: found?.name ?? featureId,
      // Only where the layer actually encodes one: a plain marker has no magnitude, and printing "0"
      // for it would be inventing a measurement.
      value: found?.magnitude === void 0 ? void 0 : formatNumber(found.magnitude),
      body: row === void 0 ? void 0 : render?.(row)
    };
  }
  if (projection.kind === "areas" && spec.kind === "areas") {
    const index = projection.features.features.findIndex((f) => String(f.id ?? "") === featureId);
    const feature = projection.features.features[index];
    return {
      title: projection.names[index] ?? featureId,
      body: feature && which === "popup" ? spec.renderPopup?.(feature) : void 0
    };
  }
  if (projection.kind === "lines" && spec.kind === "lines") {
    const line = projection.lines.find((l) => l.key === featureId);
    return { title: line?.name ?? featureId, body: line && which === "popup" ? spec.renderPopup?.(line.row) : void 0 };
  }
  return void 0;
}
function MapPopup({
  popup,
  projections,
  specs,
  labels,
  formatNumber,
  onClose
}) {
  const described = describeFeature(
    projections.find((p) => p.id === popup.layerId),
    specs.find((s) => s.id === popup.layerId),
    popup.featureId,
    popup.point,
    "popup",
    formatNumber
  );
  if (!described) return null;
  const body = described.body ?? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-0.5 pr-5", children: [
    /* @__PURE__ */ jsx("span", { className: "text-sm font-medium text-primary", children: described.title }),
    described.value === void 0 ? null : /* @__PURE__ */ jsx("span", { className: "text-sm text-secondary tabular-nums", children: described.value })
  ] });
  return /* @__PURE__ */ jsx(
    "div",
    {
      className: "pointer-events-auto absolute z-10 max-w-64",
      style: { left: popup.x, top: popup.y },
      role: "dialog",
      "aria-label": described.title,
      onClick: (event) => event.stopPropagation(),
      children: /* @__PURE__ */ jsxs(Card, { variant: "outlined", shadow: "lg", padding: "sm", children: [
        body,
        /* @__PURE__ */ jsx("div", { className: "absolute top-1 right-1", children: /* @__PURE__ */ jsx(ButtonUtility, { size: "xs", variant: "tertiary", icon: /* @__PURE__ */ jsx(XIcon, {}), tooltip: labels.closePopup, onClick: onClose }) })
      ] })
    }
  );
}
function useAnnouncement(projections, view, labels, format) {
  const previous = useRef(void 0);
  const current = useRef({ text: "", seq: 0 });
  const trail = view.drill.frames;
  const tip = trail.at(-1);
  const snapshot = {
    visible: view.layers.map((layer) => `${layer.id}:${layer.visible ? 1 : 0}`).join(","),
    frame: view.time?.frame,
    selected: view.selected.length,
    depth: trail.length,
    parent: tip?.parentLabel,
    /* The rendered counts, and this one is not an EVENT — it is what stops the opening description
     * freezing. A map's first render happens before its projections have landed, so `describe()` runs
     * against zeros; without this the live region kept "Showing 0 …" for the rest of the session,
     * because nothing the reader did had changed. Verified in the browser, not in jsdom: the mock
     * engine settles synchronously, so every unit test saw the final counts on render one. */
    counts: projections.map((p) => `${p.id}:${p.renderedCount}`).join(",")
  };
  const previousSnapshot = previous.current;
  previous.current = snapshot;
  if (!previousSnapshot) {
    current.current = { text: describe(projections, view, labels, format), seq: 0 };
    return current.current;
  }
  const say = (text) => {
    if (!text || text === current.current.text) {
      if (text) current.current = { text, seq: current.current.seq + 1 };
      return current.current;
    }
    current.current = { text, seq: current.current.seq + 1 };
    return current.current;
  };
  if (snapshot.depth !== previousSnapshot.depth || snapshot.parent !== previousSnapshot.parent) {
    return say(describe(projections, view, labels, format));
  }
  if (snapshot.frame !== previousSnapshot.frame) {
    const frame = view.time?.frames.find((f) => f.key === view.time?.frame);
    if (frame) return say(labels.frameChanged({ frame: frame.label }));
  }
  if (snapshot.visible !== previousSnapshot.visible) {
    const before = new Map(previousSnapshot.visible.split(",").map((pair) => pair.split(":")));
    const changed = view.layers.find((layer) => before.get(layer.id) !== (layer.visible ? "1" : "0"));
    if (changed) return say(changed.visible ? labels.layerShown({ layer: changed.label }) : labels.layerHidden({ layer: changed.label }));
  }
  if (snapshot.selected !== previousSnapshot.selected && snapshot.selected === 0) {
    return say(labels.selectionCleared);
  }
  if (snapshot.counts !== previousSnapshot.counts) {
    const text = describe(projections, view, labels, format);
    if (text !== current.current.text) current.current = { text, seq: current.current.seq };
  }
  return current.current;
}
function describe(projections, view, labels, format) {
  if (projections.some((p) => p.kind === "choropleth" && p.loading)) return labels.loading;
  const trail = view.drill.frames;
  const choropleth = trail.length > 0 ? projections.find((p) => p.kind === "choropleth") : void 0;
  if (choropleth?.kind === "choropleth") {
    const tip = trail.at(-1);
    if (trail.length > 1 && tip?.parentLabel) {
      return labels.drilledInto({ parent: tip.parentLabel, level: choropleth.level.label, count: choropleth.renderedCount });
    }
    return labels.drilledUpTo({ level: choropleth.level.label, count: choropleth.renderedCount });
  }
  const visible = view.layers.filter((layer) => layer.visible);
  if (visible.length === 0) return "";
  return visible.map((layer) => labels.showingLayer({ count: format(layer.renderedCount), layer: layer.label })).join(", ");
}
function tonesPainted(projection) {
  const source = projection.kind === "points" ? projection.points.map((p) => p.tone) : projection.kind === "lines" ? projection.lines.map((l) => l.tone) : projection.kind === "areas" ? projection.toneByIndex : [];
  return [...new Set(source)];
}
var warnedUnkeyed = /* @__PURE__ */ new Set();
var warnedForcedDom = /* @__PURE__ */ new Set();
function warnMarkerForcesDom(layerId2) {
  if (warnedForcedDom.has(layerId2)) return;
  warnedForcedDom.add(layerId2);
  devWarn(
    `<DataMap> layer "${layerId2}" sets \`mode: "gl"\` and also supplies \`renderMarker\`, so it is drawing DOM markers instead. A React node cannot live in a WebGL circle \u2014 drop one of the two, and note the DOM path is right only up to ~300 rendered points.`
  );
}
function warnUnkeyedTones(layerId2, count) {
  if (warnedUnkeyed.has(layerId2)) return;
  warnedUnkeyed.add(layerId2);
  devWarn(
    `<DataMap> layer "${layerId2}" paints ${count} different tones but has no \`toneLabels\`, so its colours appear in no legend. Add \`toneLabels: { error: "Closing", success: "Open" }\` \u2014 only you know what a colour means, and a reader who has to guess is reading a picture rather than the data.`
  );
}
function centroidOf(positions) {
  let lng = 0;
  let lat = 0;
  for (const position of positions) {
    lng += position[0];
    lat += position[1];
  }
  return [lng / positions.length, lat / positions.length];
}
var onMoveStart = (instance, listener) => onMapEvent(instance, "movestart", listener);
var onMoveEnd = (instance, listener) => onMapEvent(instance, "moveend", listener);
var onIdle = (instance, listener) => onMapEvent(instance, "idle", listener);

// src/components/data-map/drill.ts
function initialDrillState(rootLevel) {
  return { stack: [{ level: rootLevel }], generation: 0, status: "idle", settledDepth: 0 };
}
function backTarget(state) {
  const speculative = state.settledDepth < state.stack.length - 1;
  return speculative ? state.settledDepth : state.stack.length - 2;
}
function drillReducer(state, action) {
  switch (action.type) {
    case "drill": {
      const frame = {
        level: action.level,
        parentId: action.parentId,
        parentLabel: action.parentLabel,
        parentBounds: action.parentBounds
      };
      const base = state.stack.slice(0, state.settledDepth + 1);
      const stack = [...base, frame];
      return {
        stack,
        generation: state.generation + 1,
        status: action.cached ? "idle" : "loading",
        data: action.cached ?? state.data,
        error: void 0,
        // A cache hit settles immediately; a miss leaves the tip speculative.
        settledDepth: action.cached ? stack.length - 1 : state.settledDepth
      };
    }
    case "back": {
      const depth = action.to ?? backTarget(state);
      if (depth < 0 || depth >= state.stack.length) return state;
      if (depth === state.settledDepth && depth === state.stack.length - 1) return state;
      const stack = state.stack.slice(0, depth + 1);
      return {
        stack,
        // Bumped on `back` too: a forward request still in flight must not land afterwards.
        generation: state.generation + 1,
        status: action.cached ? "idle" : "loading",
        data: action.cached ?? state.data,
        error: void 0,
        settledDepth: action.cached ? stack.length - 1 : Math.min(state.settledDepth, stack.length - 1)
      };
    }
    case "resolved": {
      if (action.generation !== state.generation) return state;
      return {
        ...state,
        status: "idle",
        data: action.data,
        error: void 0,
        // The tip is no longer speculative: the canvas now paints what the breadcrumb says.
        settledDepth: state.stack.length - 1
      };
    }
    case "failed": {
      if (action.generation !== state.generation) return state;
      return { ...state, status: "error", error: action.error };
    }
  }
}
var settledFrame = (state) => state.stack[state.settledDepth] ?? state.stack.at(-1) ?? state.stack[0];
var tipFrame = (state) => state.stack.at(-1) ?? state.stack[0];
var cacheKey = (level, parentId) => `${level}:${parentId ?? "*"}`;
var _entries;
var LevelCache = class {
  constructor(max = 12) {
    this.max = max;
    __privateAdd(this, _entries, /* @__PURE__ */ new Map());
  }
  get(key) {
    const hit = __privateGet(this, _entries).get(key);
    if (!hit) return void 0;
    __privateGet(this, _entries).delete(key);
    __privateGet(this, _entries).set(key, hit);
    return hit;
  }
  set(key, value) {
    if (__privateGet(this, _entries).has(key)) __privateGet(this, _entries).delete(key);
    __privateGet(this, _entries).set(key, value);
    while (__privateGet(this, _entries).size > this.max) {
      const oldest = __privateGet(this, _entries).keys().next().value;
      if (oldest === void 0) break;
      __privateGet(this, _entries).delete(oldest);
    }
  }
  clear() {
    __privateGet(this, _entries).clear();
  }
  get size() {
    return __privateGet(this, _entries).size;
  }
};
_entries = new WeakMap();
function boundsOf(data) {
  if (data.bbox) return data.bbox;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  let seen = false;
  const take = (lng, lat) => {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    seen = true;
    if (lng < west) west = lng;
    if (lng > east) east = lng;
    if (lat < south) south = lat;
    if (lat > north) north = lat;
  };
  const walk = (node) => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === "number" && typeof node[1] === "number") {
      take(node[0], node[1]);
      return;
    }
    for (const child of node) walk(child);
  };
  for (const feature of data.features) {
    if (feature.bbox) {
      const [w, s, e, n] = feature.bbox;
      take(w, s);
      take(e, n);
      continue;
    }
    const bboxProperty = feature.properties?.bbox;
    if (Array.isArray(bboxProperty) && bboxProperty.length === 4) {
      take(Number(bboxProperty[0]), Number(bboxProperty[1]));
      take(Number(bboxProperty[2]), Number(bboxProperty[3]));
      continue;
    }
    walk(feature.geometry?.coordinates);
  }
  return seen ? [west, south, east, north] : void 0;
}

// src/components/data-map/projection.ts
var defaultFeatureName = (feature) => String(feature.properties?.name ?? "");
function makeFormatter(locale, span2) {
  const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: span2 >= 100 ? 0 : 2 });
  return (value) => formatter.format(value);
}
function projectLayer(layer, context) {
  const override = context.overrides.get(layer.id);
  const base = {
    id: layer.id,
    label: layer.label ?? context.kindLabels[layer.kind],
    visible: override?.visible ?? layer.visible ?? true,
    opacity: override?.opacity ?? layer.opacity ?? "full",
    interactive: layer.interactive ?? layer.kind !== "raster"
  };
  switch (layer.kind) {
    case "choropleth": {
      const drill = context.drill.get(layer.id);
      const features = drill?.features ?? (isLevels(layer.features) ? void 0 : layer.features);
      const level = drill?.level ?? (isLevels(layer.features) ? layer.features.levels[0] : { key: layer.id, label: base.label });
      if (!features) {
        return {
          ...base,
          kind: "choropleth",
          joinProperty: layer.joinOn.feature,
          nameByKey: /* @__PURE__ */ new Map(),
          format: makeFormatter(context.locale, 0),
          level,
          loading: drill?.loading ?? true,
          error: drill?.error,
          canDrill: drill?.canDrill ?? false,
          renderedCount: 0
        };
      }
      const join = joinRows(features.features, filterByFrame(layer.rows, layer.frame, context.frame), {
        joinOn: layer.joinOn,
        scale: layer.scale,
        // With a hierarchy, `rows` is ONE flat set covering every level, so most rows are legitimately
        // unmatched at any moment and the warning would fire on every correct usage.
        warnUnmatchedRows: !isLevels(layer.features)
      });
      const data = [];
      for (const outcome of join.outcomes) {
        if (outcome.measure.kind === "value") data.push({ key: outcome.key, value: outcome.measure.value });
        else if (outcome.measure.kind === "category") data.push({ key: outcome.key, category: outcome.measure.category });
      }
      const scale = resolveScale(layer.scale, data, { mode: context.mode, hasNoData: join.diagnostics.hasNoData, noDataStroke: context.noDataStroke });
      let span2 = 0;
      if (scale.bins && scale.bins.bins.length > 0) {
        const first = scale.bins.bins[0];
        const last = scale.bins.bins.at(-1);
        if (first && last) span2 = last.max - first.min;
      }
      const nameOf = layer.name ?? defaultFeatureName;
      const nameByKey = /* @__PURE__ */ new Map();
      for (const feature of features.features) {
        const key = feature.properties?.[layer.joinOn.feature];
        if (key !== void 0 && key !== null) nameByKey.set(String(key), nameOf(feature));
      }
      return {
        ...base,
        kind: "choropleth",
        features,
        join,
        scale,
        joinProperty: layer.joinOn.feature,
        nameByKey,
        format: layer.scale.kind === "categorical" ? String : layer.scale.formatValue ?? makeFormatter(context.locale, span2),
        level,
        loading: drill?.loading ?? false,
        error: drill?.error,
        canDrill: drill?.canDrill ?? false,
        renderedCount: join.outcomes.length
      };
    }
    case "points": {
      const rows = filterByFrame(layer.rows, layer.frame, context.frame);
      const points = rows.map((row) => ({
        key: layer.key(row),
        position: layer.position(row),
        name: layer.name?.(row),
        tone: toneOf(layer.tone, row),
        magnitude: layer.size?.value(row),
        row
      }));
      let magnitudeRange;
      if (layer.size !== void 0) {
        let min = Infinity;
        let max = -Infinity;
        for (const point of points) {
          if (point.magnitude === void 0 || !Number.isFinite(point.magnitude)) continue;
          min = Math.min(min, point.magnitude);
          max = Math.max(max, point.magnitude);
        }
        magnitudeRange = Number.isFinite(min) && max > min ? [min, max] : void 0;
      }
      if (layer.cluster && "radius" in layer.cluster) warnPositiveInt("<DataMap> points cluster", "radius", layer.cluster.radius);
      return {
        ...base,
        kind: "points",
        points,
        marker: layer.marker ?? "pin",
        sizeRange: layer.size?.range ?? "md",
        magnitudeRange,
        clustered: layer.cluster !== false && layer.cluster !== void 0,
        renderedCount: points.length
      };
    }
    case "heatmap": {
      const rows = filterByFrame(layer.rows, layer.frame, context.frame);
      const raw2 = rows.map((row) => ({ position: layer.position(row), weight: layer.weight?.(row) ?? 1 }));
      let max = 0;
      for (const w of raw2) if (w.weight > max) max = w.weight;
      const weights = max > 0 && max !== 1 ? raw2.map((w) => ({ position: w.position, weight: w.weight / max })) : raw2;
      return { ...base, kind: "heatmap", weights, ramp: layer.ramp, renderedCount: weights.length };
    }
    case "lines": {
      const rows = filterByFrame(layer.rows, layer.frame, context.frame);
      const lines = rows.map((row) => ({
        key: layer.key(row),
        path: layer.path(row),
        name: layer.name?.(row),
        tone: toneOf(layer.tone, row),
        row
      }));
      return { ...base, kind: "lines", lines, weight: layer.weight ?? "md", renderedCount: lines.length };
    }
    case "areas": {
      const nameOf = layer.name ?? defaultFeatureName;
      const toneByIndex = layer.features.features.map((feature) => toneOf(layer.tone, feature));
      const names = layer.features.features.map((feature) => nameOf(feature));
      return { ...base, kind: "areas", features: layer.features, toneByIndex, names, renderedCount: layer.features.features.length };
    }
    case "raster": {
      return { ...base, kind: "raster", renderedCount: 0 };
    }
  }
}
function filterByFrame(rows, of, frame) {
  if (frame === void 0 || of === void 0) return rows;
  return rows.filter((row) => of(row) === frame);
}

// src/components/data-map/use-map-view.ts
var SHORTHAND_BUILDERS = {
  choropleth: choroplethLayer,
  points: pointsLayer,
  heatmap: heatmapLayer,
  lines: linesLayer,
  areas: areasLayer,
  raster: rasterLayer
};
var SHORTHAND_KINDS = Object.keys(SHORTHAND_BUILDERS);
function sameSpec(a, b, depth = 2) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) || Array.isArray(b)) return false;
  const left = a;
  const right = b;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => depth > 1 ? sameSpec(left[key], right[key], depth - 1) : left[key] === right[key]);
}
var UNSTABLE_SPEC_MISSES = 12;
var warnedUnstable = /* @__PURE__ */ new Set();
function warnUnstableSpec(layerId2) {
  if (warnedUnstable.has(layerId2)) return;
  warnedUnstable.add(layerId2);
  devWarn(
    `<DataMap> layer "${layerId2}" has re-projected ${UNSTABLE_SPEC_MISSES} times without its data changing \u2014 its spec is a new object on every render. The usual cause is a function nested inside an inline literal (\`scale: { value: (row) => \u2026 }\`). Wrap the layer, or that accessor, in \`useMemo\`/\`useCallback\`: until then the painter re-uploads every source on every render and the map never reports idle.`
  );
}
var EMPTY_CAMERA = { center: [0, 0], zoom: 1, bearing: 0, pitch: 0 };
var CENTER_EPSILON = 1e-6;
var ZOOM_EPSILON = 1e-3;
var near = (a, b, epsilon) => Math.abs(a - b) < epsilon;
var sameCamera = (a, b) => near(a.center[0], b.center[0], CENTER_EPSILON) && near(a.center[1], b.center[1], CENTER_EPSILON) && near(a.zoom, b.zoom, ZOOM_EPSILON) && near(a.bearing, b.bearing, ZOOM_EPSILON) && near(a.pitch, b.pitch, ZOOM_EPSILON);
var sameBounds = (a, b) => a.every((value, i) => near(value, b[i] ?? value, CENTER_EPSILON));
var EMPTY_BBOX = [-180, -85, 180, 85];
var EMPTY_LAYERS = [];
var FALLBACK_KIND_LABELS = {
  choropleth: "Regions",
  points: "Locations",
  heatmap: "Density",
  lines: "Routes",
  areas: "Areas",
  raster: "Imagery"
};
function useMapView(options) {
  const { camera: cameraOptions, selection, time, onDrill, onSelect, onCameraSettle, onLayerToggle } = options;
  const shorthandKind = SHORTHAND_KINDS.find((kind) => options[kind] !== void 0);
  const shorthandSpec = shorthandKind ? options[shorthandKind] : void 0;
  const declared = "layers" in options ? options.layers : void 0;
  const synthesized = useMemo(
    () => shorthandKind && shorthandSpec ? [SHORTHAND_BUILDERS[shorthandKind](shorthandSpec)] : void 0,
    [shorthandKind, shorthandSpec]
  );
  const layers = declared ?? synthesized ?? EMPTY_LAYERS;
  const mode = useThemeMode();
  const locale = useLocaleConfig().locale?.code ?? "en";
  useEffect(() => {
    const seen = /* @__PURE__ */ new Set();
    for (const layer of layers) {
      if (seen.has(layer.id))
        devWarn(
          `<DataMap> two layers share the id ${JSON.stringify(layer.id)}. Ids must be unique \u2014 one id keys the paint, the legend, the toggle and the accessible section.`
        );
      seen.add(layer.id);
    }
  }, [layers]);
  const [overrides, setOverrides] = useState(() => /* @__PURE__ */ new Map());
  const setLayerVisible = useCallback(
    (layerId2, visible) => {
      setOverrides((current) => {
        const next = new Map(current);
        next.set(layerId2, { ...next.get(layerId2), visible });
        return next;
      });
      onLayerToggle?.(layerId2, visible);
    },
    [onLayerToggle]
  );
  const setLayerOpacity = useCallback((layerId2, opacity) => {
    setOverrides((current) => {
      const next = new Map(current);
      next.set(layerId2, { ...next.get(layerId2), opacity });
      return next;
    });
  }, []);
  const drillable = useMemo(() => layers.filter((layer) => layer.kind === "choropleth" && isLevels(layer.features)), [layers]);
  const [machines, dispatchDrill] = useReducer(drillMachinesReducer, drillable, (initial) => {
    const map = /* @__PURE__ */ new Map();
    for (const layer of initial) {
      if (layer.kind !== "choropleth" || !isLevels(layer.features)) continue;
      map.set(layer.id, { state: initialDrillState(layer.features.levels[0].key), cache: new LevelCache() });
    }
    return map;
  });
  useEffect(() => {
    for (const layer of drillable) {
      if (layer.kind !== "choropleth" || !isLevels(layer.features)) continue;
      if (!machines.has(layer.id)) dispatchDrill({ type: "ensure", layerId: layer.id, rootLevel: layer.features.levels[0].key });
    }
  }, [drillable, machines]);
  const loadRef = useRef(/* @__PURE__ */ new Map());
  useEffect(() => {
    const next = /* @__PURE__ */ new Map();
    for (const layer of layers) if (layer.kind === "choropleth" && isLevels(layer.features)) next.set(layer.id, layer.features.load);
    loadRef.current = next;
  }, [layers]);
  useEffect(() => {
    let cancelled = false;
    for (const [layerId2, machine] of machines) {
      const needsFirstLoad = machine.state.status === "idle" && machine.state.data === void 0;
      if (machine.state.status !== "loading" && !needsFirstLoad) continue;
      const load = loadRef.current.get(layerId2);
      if (!load) continue;
      const frame2 = tipFrame(machine.state);
      const generation = machine.state.generation;
      void (async () => {
        try {
          const data = await load(frame2.level, frame2.parentId);
          if (cancelled) return;
          machine.cache.set(cacheKey(frame2.level, frame2.parentId), data);
          dispatchDrill({ type: "result", layerId: layerId2, action: { type: "resolved", generation, data } });
        } catch (error) {
          if (cancelled) return;
          dispatchDrill({ type: "result", layerId: layerId2, action: { type: "failed", generation, error } });
        }
      })();
    }
    return () => {
      cancelled = true;
    };
  }, [machines]);
  const selectionMode = selection === false || selection === void 0 ? "single" : selection.mode ?? "single";
  const selectionEnabled = selection !== false;
  const emphasis = selection === false || selection === void 0 ? "outline" : selection.emphasis ?? "outline";
  const controlled = selection === false || selection === void 0 ? void 0 : selection.selected;
  const [uncontrolledSelection, setUncontrolledSelection] = useState([]);
  const selected = controlled ?? uncontrolledSelection;
  const select = useCallback(
    (refs) => {
      if (!selectionEnabled) return;
      setUncontrolledSelection(refs);
      onSelect?.(refs);
    },
    [selectionEnabled, onSelect]
  );
  const clearSelection = useCallback(() => select([]), [select]);
  const timeOptions = time === false ? void 0 : time;
  const frames = useMemo(() => timeOptions?.frames ?? [], [timeOptions]);
  const playbackEnabled = frames.length > 0 && timeOptions?.playback !== false;
  const [frame, setFrameState] = useState(() => timeOptions?.defaultFrame ?? timeOptions?.frames?.[0]?.key);
  const [playing, setPlaying] = useState(false);
  const activeFrame = frame !== void 0 && frames.some((f) => f.key === frame) ? frame : frames[0]?.key;
  const setFrame = useCallback((key) => {
    setFrameState(key);
    setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const playback = timeOptions?.playback;
    if (playback === false) return;
    const rawFps = playback && "fps" in playback ? playback.fps : void 0;
    if (rawFps !== void 0) warnPositiveInt("DataMap", "useMapView({ time: { playback: { fps } } })", rawFps);
    const fps = rawFps !== void 0 && Number.isFinite(rawFps) && rawFps > 0 ? rawFps : 2;
    const loop = (playback && "loop" in playback ? playback.loop : void 0) ?? true;
    const timer = setInterval(
      () => {
        setFrameState((current) => {
          const index = frames.findIndex((f) => f.key === current);
          const next = index + 1;
          if (next >= frames.length) {
            if (!loop) {
              setPlaying(false);
              return current;
            }
            return frames[0]?.key;
          }
          return frames[next]?.key;
        });
      },
      1e3 / Math.max(0.1, fps)
    );
    return () => clearInterval(timer);
  }, [playing, frames, timeOptions]);
  const bridgeRef = useRef(void 0);
  const [status, setStatus] = useState("loading");
  const [cameraPosition, setCameraPosition] = useState(EMPTY_CAMERA);
  const [bbox, setBbox] = useState(EMPTY_BBOX);
  const attach = useCallback((bridge) => {
    bridgeRef.current = bridge;
  }, []);
  const onCameraSettleRef = useRef(onCameraSettle);
  onCameraSettleRef.current = onCameraSettle;
  const reportCamera = useCallback((next, nextBbox, settled) => {
    setCameraPosition((current) => sameCamera(current, next) ? current : next);
    setBbox((current) => sameBounds(current, nextBbox) ? current : nextBbox);
    if (settled) onCameraSettleRef.current?.(next, nextBbox);
  }, []);
  const setCamera = useCallback((move) => {
    bridgeRef.current?.handle.setCamera(move);
  }, []);
  const [kindLabels, setKindLabelsState] = useState(FALLBACK_KIND_LABELS);
  const setKindLabels = useCallback((next) => {
    setKindLabelsState((current) => {
      for (const key of Object.keys(next)) if (current[key] !== next[key]) return next;
      return current;
    });
  }, []);
  const drillContext = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const layer of layers) {
      if (layer.kind !== "choropleth" || !isLevels(layer.features)) continue;
      const machine = machines.get(layer.id);
      if (!machine) continue;
      const settled = settledFrame(machine.state);
      const levels = layer.features.levels;
      const index = levels.findIndex((l) => l.key === settled.level);
      map.set(layer.id, {
        features: machine.state.data,
        level: levels[index] ?? levels[0],
        loading: machine.state.status === "loading",
        error: machine.state.status === "error" ? machine.state.error : void 0,
        // A level with no child below it is the bottom, and a click there must do nothing rather than
        // push a frame nothing can load.
        canDrill: index !== -1 && index < levels.length - 1
      });
    }
    return map;
  }, [layers, machines]);
  const projectionCache = useRef(/* @__PURE__ */ new Map());
  const projections = useMemo(() => {
    const context = {
      mode,
      locale,
      kindLabels,
      noDataStroke: MAP_STYLE_COLORS[mode].dataNoDataStroke,
      overrides,
      drill: drillContext,
      frame: activeFrame
    };
    const cache = projectionCache.current;
    const seen = /* @__PURE__ */ new Set();
    const out = layers.map((layer) => {
      seen.add(layer.id);
      const drillEntry = drillContext.get(layer.id);
      const override = overrides.get(layer.id);
      const deps = [
        layer,
        // Named individually rather than relying on `layer` alone, because `layer` is the identity that
        // changes for free while these are the ones that mean something changed.
        "rows" in layer ? layer.rows : void 0,
        "features" in layer ? layer.features : void 0,
        "scale" in layer ? layer.scale : void 0,
        override?.visible,
        override?.opacity,
        drillEntry?.features,
        drillEntry?.loading,
        drillEntry?.level,
        mode,
        locale,
        kindLabels,
        activeFrame
      ];
      const hit = cache.get(layer.id);
      if (hit && hit.deps.length === deps.length && hit.deps.every((value, i) => value === deps[i] || i === 0 && sameSpec(hit.deps[0], deps[0]))) {
        hit.misses = 0;
        return hit.projection;
      }
      const sameData = hit !== void 0 && hit.deps[1] === deps[1] && hit.deps[2] === deps[2] && hit.deps[6] === deps[6];
      const misses = sameData ? (hit?.misses ?? 0) + 1 : 0;
      if (misses >= UNSTABLE_SPEC_MISSES) warnUnstableSpec(layer.id);
      const projection = projectLayer(layer, context);
      cache.set(layer.id, { deps, projection, misses });
      return projection;
    });
    for (const id of cache.keys()) if (!seen.has(id)) cache.delete(id);
    return out;
  }, [layers, mode, locale, kindLabels, overrides, drillContext, activeFrame]);
  const reportedUnmatched = useRef(/* @__PURE__ */ new Map());
  useEffect(() => {
    for (const projection of projections) {
      if (projection.kind !== "choropleth" || !projection.join) continue;
      const layer = layers.find((l) => l.id === projection.id);
      const onUnmatched = layer?.kind === "choropleth" ? layer.onUnmatched : void 0;
      if (!onUnmatched) continue;
      const keys = projection.join.diagnostics.unmatchedRowKeys;
      const signature = keys.join("\0");
      if ((reportedUnmatched.current.get(projection.id) ?? "") === signature) continue;
      reportedUnmatched.current.set(projection.id, signature);
      onUnmatched(keys);
    }
  }, [projections, layers]);
  const lastDrilledRef = useRef(void 0);
  const drillInto = useCallback(
    (ref) => {
      const layer = layers.find((l) => l.id === ref.layerId);
      if (!layer || layer.kind !== "choropleth" || !isLevels(layer.features)) return;
      const machine = machines.get(ref.layerId);
      if (!machine) return;
      const settled = settledFrame(machine.state);
      const levels = layer.features.levels;
      const index = levels.findIndex((l) => l.key === settled.level);
      const child = index === -1 ? void 0 : levels[index + 1];
      if (!child) return;
      const projection = projections.find((p) => p.id === ref.layerId);
      const parentLabel = projection?.kind === "choropleth" ? projection.nameByKey.get(ref.featureId) ?? ref.featureId : ref.featureId;
      const parentBounds = projection?.kind === "choropleth" ? boundsOfFeature(projection.features, layer.joinOn.feature, ref.featureId) : void 0;
      lastDrilledRef.current = ref.layerId;
      dispatchDrill({
        type: "result",
        layerId: ref.layerId,
        action: {
          type: "drill",
          level: child.key,
          parentId: ref.featureId,
          parentLabel,
          parentBounds,
          // A cache HIT arrives inline ⇒ there is never a loading state at all, which is what stops
          // a re-drill into a level you just came from flashing a spinner.
          cached: machine.cache.get(cacheKey(child.key, ref.featureId))
        }
      });
    },
    [layers, machines, projections]
  );
  const drillUp = useCallback(
    (to) => {
      const layerId2 = lastDrilledRef.current ?? machines.keys().next().value;
      if (layerId2 === void 0) return;
      const machine = machines.get(layerId2);
      const layer = layers.find((l) => l.id === layerId2);
      if (!machine || !layer || layer.kind !== "choropleth" || !isLevels(layer.features)) return;
      const depth = to === void 0 ? backTarget(machine.state) : Math.max(0, Math.min(to, machine.state.stack.length - 1));
      if (depth < 0 || depth >= machine.state.stack.length) return;
      if (to !== void 0 && depth === machine.state.stack.length - 1) return;
      const target = machine.state.stack[depth];
      dispatchDrill({
        type: "result",
        layerId: layerId2,
        action: { type: "back", to: depth, cached: target ? machine.cache.get(cacheKey(target.level, target.parentId)) : void 0 }
      });
    },
    [layers, machines]
  );
  const primaryDrill = useMemo(() => {
    const layerId2 = lastDrilledRef.current ?? machines.keys().next().value;
    const machine = layerId2 === void 0 ? void 0 : machines.get(layerId2);
    if (!machine) return { frames: [], level: "", settledDepth: 0, canDrillUp: false, loading: false };
    return {
      frames: machine.state.stack,
      level: settledFrame(machine.state).level,
      settledDepth: machine.state.settledDepth,
      canDrillUp: machine.state.stack.length > 1,
      loading: machine.state.status === "loading"
    };
  }, [machines]);
  const onDrillRef = useRef(onDrill);
  onDrillRef.current = onDrill;
  const reportedRef = useRef("");
  useEffect(() => {
    if (primaryDrill.loading) return;
    const settled = primaryDrill.frames.slice(0, primaryDrill.settledDepth + 1);
    const signature = settled.map((f) => `${f.level}:${f.parentId ?? ""}`).join(">");
    if (signature === reportedRef.current) return;
    reportedRef.current = signature;
    onDrillRef.current?.(settled);
  }, [primaryDrill]);
  const dataBounds = useCallback(() => resolveFitTarget("data", internalRef.current?.projections ?? []), []);
  const fitTo = useCallback((target, options2) => {
    const bridge = bridgeRef.current;
    if (!bridge) return;
    const resolved = "bounds" in (typeof target === "object" ? target : {}) ? target.bounds : resolveFitTarget(target, internalRef.current?.projections ?? []);
    if (!resolved) return;
    bridge.handle.fitBounds({
      bounds: resolved,
      padding: bridge.padding(),
      fit: options2?.fit ?? "contain",
      intro: options2?.intro ?? "fly"
    });
  }, []);
  const pendingResetFit = useRef(false);
  const resetView = useCallback(() => {
    let unwinding = false;
    for (const [layerId2, machine] of machines) {
      if (machine.state.stack.length === 1) continue;
      const root = machine.state.stack[0];
      dispatchDrill({
        type: "result",
        layerId: layerId2,
        action: { type: "back", to: 0, cached: machine.cache.get(cacheKey(root.level, root.parentId)) }
      });
      unwinding = true;
    }
    setOverrides((current) => current.size === 0 ? current : /* @__PURE__ */ new Map());
    const options2 = internalRef.current?.cameraOptions ?? {};
    const intent = options2.fit ?? "contain";
    if (intent === "none" || options2.center !== void 0) {
      if (options2.center !== void 0 || options2.zoom !== void 0) {
        setCamera({ center: options2.center, zoom: options2.zoom, transition: "fly" });
      }
      return;
    }
    const bridge = bridgeRef.current;
    if (options2.bounds && bridge) {
      bridge.handle.fitBounds({
        bounds: options2.bounds,
        padding: bridge.padding(),
        fit: intent,
        maxZoom: options2.zoomRange?.max
      });
      return;
    }
    if (unwinding) pendingResetFit.current = true;
    else fitTo("data", { fit: intent });
  }, [fitTo, machines, setCamera]);
  useEffect(() => {
    if (!pendingResetFit.current) return;
    for (const [, machine] of machines) if (machine.state.status === "loading") return;
    pendingResetFit.current = false;
    const intent = internalRef.current?.cameraOptions.fit ?? "contain";
    fitTo("data", { fit: intent === "none" ? "contain" : intent });
  }, [fitTo, machines]);
  const layerStates = useMemo(
    () => projections.map((p) => ({ id: p.id, label: p.label, kind: p.kind, visible: p.visible, opacity: p.opacity, renderedCount: p.renderedCount })),
    [projections]
  );
  const drillData = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const [layerId2, machine] of machines) map.set(layerId2, machine.state.data);
    return map;
  }, [machines]);
  const internalRef = useRef(void 0);
  internalRef.current ??= {
    projections,
    layerSpecs: layers,
    selectionMode: selectionEnabled ? selectionMode : false,
    emphasis,
    cameraOptions: cameraOptions ?? {},
    playbackEnabled,
    attach,
    setStatus,
    reportCamera,
    setKindLabels,
    drillData,
    dataBounds
  };
  const internal = internalRef.current;
  const mutable = internal;
  mutable.projections = projections;
  mutable.layerSpecs = layers;
  mutable.selectionMode = selectionEnabled ? selectionMode : false;
  mutable.emphasis = emphasis;
  mutable.cameraOptions = cameraOptions ?? {};
  mutable.playbackEnabled = playbackEnabled;
  mutable.drillData = drillData;
  return {
    layers: layerStates,
    camera: cameraPosition,
    bbox,
    selected,
    drill: primaryDrill,
    time: frames.length > 0 && activeFrame !== void 0 ? { frame: activeFrame, frames, playing } : void 0,
    status,
    setLayerVisible,
    setLayerOpacity,
    select,
    clearSelection,
    drillInto,
    drillUp,
    setFrame,
    setPlaying,
    setCamera,
    fitTo,
    resetView,
    internal
  };
}
function drillMachinesReducer(current, action) {
  if (action.type === "ensure") {
    if (current.has(action.layerId)) return current;
    const next2 = new Map(current);
    next2.set(action.layerId, { state: initialDrillState(action.rootLevel), cache: new LevelCache() });
    return next2;
  }
  const machine = current.get(action.layerId);
  if (!machine) return current;
  const state = drillReducer(machine.state, action.action);
  if (state === machine.state) return current;
  const next = new Map(current);
  next.set(action.layerId, { ...machine, state });
  return next;
}
function boundsOfFeature(features, property, key) {
  const feature = features?.features.find((f) => String(f.properties?.[property] ?? "") === key);
  if (!feature) return void 0;
  return boundsOf({ features: [feature] });
}
function resolveFitTarget(target, projections) {
  if (typeof target === "object" && "bounds" in target) return target.bounds;
  const wanted = target === "data" ? projections.filter((p) => p.visible) : "layerId" in target ? projections.filter((p) => p.id === target.layerId) : projections.filter((p) => target.refs.some((ref) => ref.layerId === p.id));
  const box = new BoundsAccumulator();
  for (const projection of wanted) extendBounds(box, projection);
  return box.result();
}
var _west, _south, _east, _north, _seen;
var BoundsAccumulator = class {
  constructor() {
    __privateAdd(this, _west, Infinity);
    __privateAdd(this, _south, Infinity);
    __privateAdd(this, _east, -Infinity);
    __privateAdd(this, _north, -Infinity);
    __privateAdd(this, _seen, false);
  }
  take(lng, lat) {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    __privateSet(this, _seen, true);
    __privateSet(this, _west, Math.min(__privateGet(this, _west), lng));
    __privateSet(this, _east, Math.max(__privateGet(this, _east), lng));
    __privateSet(this, _south, Math.min(__privateGet(this, _south), lat));
    __privateSet(this, _north, Math.max(__privateGet(this, _north), lat));
  }
  takeBox(box) {
    if (!box) return;
    this.take(box[0], box[1]);
    this.take(box[2], box[3]);
  }
  result() {
    return __privateGet(this, _seen) ? [__privateGet(this, _west), __privateGet(this, _south), __privateGet(this, _east), __privateGet(this, _north)] : void 0;
  }
};
_west = new WeakMap();
_south = new WeakMap();
_east = new WeakMap();
_north = new WeakMap();
_seen = new WeakMap();
function extendBounds(box, projection) {
  switch (projection.kind) {
    case "choropleth": {
      if (projection.features) box.takeBox(boundsOf(projection.features));
      return;
    }
    case "areas": {
      box.takeBox(boundsOf(projection.features));
      return;
    }
    case "points": {
      for (const point of projection.points) box.take(point.position[0], point.position[1]);
      return;
    }
    case "heatmap": {
      for (const weight of projection.weights) box.take(weight.position[0], weight.position[1]);
      return;
    }
    case "lines": {
      for (const line of projection.lines) for (const position of line.path) box.take(position[0], position[1]);
      return;
    }
    case "raster": {
      return;
    }
  }
}

export { DEFAULT_MAP_SOURCE, DataMap, areasLayer, choroplethLayer, heatmapLayer, linesLayer, pointsLayer, rasterLayer, useMapView };
//# sourceMappingURL=chunk-7JOW3LEH.js.map
//# sourceMappingURL=chunk-7JOW3LEH.js.map