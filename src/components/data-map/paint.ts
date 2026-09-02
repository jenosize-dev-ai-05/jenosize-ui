/**
 * The painter — **projection → engine**, and the only module that decides what a `kind` looks like
 * in WebGL.
 *
 * It is a set of pure builders plus one reconciler. The builders take a projection and return the
 * source spec and layer specs for it; the reconciler adds what is new, updates what moved, and
 * removes what is gone. Splitting it that way is what lets `paint.test.ts` assert the whole paint of
 * every layer kind with no engine present at all — the same property `drill.ts` has and for the same
 * reason.
 *
 * ## The three rules a builder must keep
 *
 * 1. **Every colour is a resolved hex from `style-colors.generated.ts`.** A `var()` in a paint
 *    property does not throw: the declaration is dropped and the layer keeps an inherited or default
 *    colour, so the mistake ships silently. That is the whole reason the colour table is generated.
 * 2. **Z-order is the ARRAY's order, back-to-front, and it is realised by insertion point.**
 *    `addLayer(spec, before)` inserts immediately before `before`, so adding in array order against a
 *    fixed seam yields exactly the array's order. The seam (`DATA_INSERTION_LAYER_ID`) is what keeps
 *    every data layer UNDER the basemap's labels — a fill appended at the end of the document paints
 *    over every place name, which is the single most common choropleth defect.
 * 3. **An update is an update, never a remove-and-re-add.** Re-adding drops a frame (a visible white
 *    flash on every drill), and it discards `feature-state` as a side effect rather than as a
 *    decision.
 */
import { FONT } from "./glyphs";
import { MAP_OPACITY } from "./layers";
import { buildFillExpression, toneFill, toneStroke, toneWash, warnEngineColor } from "./scale";
import { MAP_CLUSTER_FILLS, MAP_HEAT_SCALE, MAP_STYLE_COLORS } from "./style-colors.generated";

import type { MapOpacity, MapRasterSource } from "./layers";
import type { MapLayerProjection, ProjectedPoint } from "./projection";
import type { MapStyleMode, MapTone } from "./style-colors.generated";

/**
 * The built FeatureCollection for a projection, **memoised on the projection's identity**.
 *
 * Only the choropleth hands the engine the caller's own collection unchanged; every other kind
 * ASSEMBLES one — points stamp `jz:tone`/`jz:magnitude` into properties, heat maps rows to weighted
 * points, lines to LineStrings, areas to a tone-stamped copy. Assembling it inside the builder means
 * a **new object every call**, and `use-map-paint.ts` compares a source's `data` by REFERENCE
 * (serialising it would be O(rows) per render). So the signature differed every render, the
 * reconciler called `setSourceData` every render, and MapLibre was left perpetually dirty:
 * `map.loaded()` never returns true, `idle` never fires, `data-map-idle` never latches. The map
 * paints perfectly and reports that it has not finished — which is what left two stories out of the
 * pixel gate with a 25-second timeout and no error.
 *
 * A `WeakMap` on the projection is exactly the right key: `use-map-view.ts` already caches
 * projections against the caller's own `rows`/`features` identities, so a stable projection is the
 * precise definition of "the data has not changed", and an entry dies with the projection it
 * describes.
 */
const builtData = new WeakMap<object, Record<string, unknown>>();
function cachedData(projection: object, build: () => Record<string, unknown>): Record<string, unknown> {
  let data = builtData.get(projection);
  if (!data) {
    data = build();
    builtData.set(projection, data);
  }
  return data;
}

/** One layer's engine footprint: a source id, its spec, and the layers that read it. */
export interface PaintPlan {
  readonly sourceId: string;
  /** `undefined` for a DOM-marker points layer, which draws no WebGL at all. */
  readonly source?: Record<string, unknown>;
  readonly layers: readonly Record<string, unknown>[];
  /** Which of those layers are hit-testable — what the click and hover scope is built from. */
  readonly interactiveLayerIds: readonly string[];
}

/** Engine ids are namespaced so a caller's layer id can never collide with the basemap's. */
export const sourceIdFor = (layerId: string): string => `jz-data-${layerId}`;
const layerId = (id: string, part: string): string => `jz-data-${id}-${part}`;

/**
 * The count bands a cluster bubble steps through — **relative to the data, not absolute.**
 *
 * A fixed `[10, 50]` is the defect the benchmark does not have: the reference example's thresholds
 * (100 / 750) were chosen for ITS thousand earthquakes, and any fixed pair is wrong for every other
 * dataset. Over 12,000 stores, `[10, 50]` puts every visible bubble in the top band — three sizes
 * that never vary, which is a ladder with one rung. Over 40 markers it puts them all in the bottom.
 *
 * So the bands are cut at 0.2% and 2% of the layer's own point count, floored at the fixed pair so a
 * small layer behaves exactly as before. 12,000 points ⇒ 24 / 240; 400 ⇒ 10 / 50.
 */
export function clusterSteps(total: number): readonly [number, number] {
  return [Math.max(10, Math.round(total * 0.002)), Math.max(50, Math.round(total * 0.02))];
}

/** The floor pair, kept as a named export because `paint.test.ts` and the DOM marker ladder both
 *  read it, and because it is what a layer with no meaningful count still uses. */
export const CLUSTER_STEPS = clusterSteps(0);

/**
 * The three cluster radii, in CSS pixels.
 *
 * R6's ladder, and `25-mobile-and-touch.md`'s floor applies to the TARGET rather than to these: the
 * mark keeps its geometry (visual weight has to encode count) and a transparent hit area is inflated
 * to 44px underneath it. A 9px dot that is tappable is the standard separation of mark from target;
 * a 44px dot is a blob.
 */
export const CLUSTER_RADII = [18, 22, 28] as const;

/**
 * How far the KEYLINE disc extends past a bubble's own radius, in CSS pixels.
 *
 * **3, not 5, and the arithmetic is the reason.** The casing is a 2px `circle-stroke` on the bubble,
 * which MapLibre draws OUTWARD — so the white ring occupies `r → r + 2` and anything at `r + 2` or
 * less is hidden beneath it. `r + 3` leaves exactly one pixel of `clusterEdge` showing outside the
 * casing, which is a keyline; the 5 it replaced was sized for a translucent glow that no longer
 * exists, and at full opacity it would read as a fat grey ring instead of an edge.
 */
export const CLUSTER_KEYLINE = 3;

/**
 * The heat kernel's width, in CSS pixels, at three zooms — because a fixed pixel radius means a
 * different GEOGRAPHIC radius at every level, and that is the whole difficulty of a density surface.
 *
 * Three stops rather than two, and the low end is much tighter than it was. The shipped ladder
 * interpolated between `radius × 0.5` at z0 and `radius × 1.6` at z12, so `medium` was an 11px kernel
 * at z0 — where 11px is roughly a thousand kilometres. Every point in a country merged into one blob,
 * which no amount of ramp work can fix: at continental zoom a density surface has to be nearly
 * point-sized or it is painting a shape the data does not have. The high end is roomier for the
 * opposite reason — at z15 a city block is hundreds of pixels and a tight kernel is confetti.
 */
const HEAT_RADIUS: Record<"tight" | "medium" | "wide", readonly [number, number, number]> = {
  tight: [3, 10, 24],
  medium: [5, 18, 40],
  wide: [8, 30, 64],
};

/** The zooms `HEAT_RADIUS`'s three stops are measured at: continental, metropolitan, street. */
const HEAT_RADIUS_ZOOMS = [4, 10, 15] as const;

/**
 * The layer's own hue, for a mark that is about MANY rows at once and so cannot use any single row's.
 *
 * The mode of the per-row tones rather than the first: a layer whose points are mostly `success` with
 * three `error` outliers is a green layer, and a cluster of it should not be red because row zero
 * happened to be.
 */
/** Exported so the DOM renderer picks the SAME hue: a layer that crosses the ~300-point threshold
 *  must not change colour, and two copies of this loop is how it would. */
export function dominantTone(points: readonly ProjectedPoint[]): MapTone {
  const counts = new Map<MapTone, number>();
  for (const point of points) counts.set(point.tone, (counts.get(point.tone) ?? 0) + 1);
  let best: MapTone = "brand";
  let most = 0;
  for (const [tone, count] of counts) {
    if (count <= most) continue;
    most = count;
    best = tone;
  }
  return best;
}

/** The line ladder, in CSS pixels at mid zoom. */
const LINE_WIDTH: Record<"hairline" | "sm" | "md" | "lg", number> = { hairline: 1, sm: 2, md: 3, lg: 5 };

/** The graduated-symbol ladder — the radius a `size` maps ONTO, per range. The floor is never 0: a
 *  point with the smallest value still exists and still has to be findable. */
const SIZE_RANGE: Record<"sm" | "md" | "lg", readonly [number, number]> = { sm: [3, 9], md: [4, 16], lg: [5, 26] };

const opacityOf = (opacity: MapOpacity): number => MAP_OPACITY[opacity];

/**
 * A dash pattern per house rule texture.
 *
 * The house `RuleTexture` names transfer; the MECHANISM does not — `src/lib/rule.ts` paints a pinned
 * gradient that cannot follow a corner, and a route is all corners. `line-dasharray` is in units of
 * the line's own width, so these read the same at every weight.
 */
const LINE_DASH: Record<"line" | "dot" | "dashed", readonly number[] | undefined> = {
  line: undefined,
  dot: [0.1, 2],
  dashed: [2, 1.5],
};

/* ── the builders ────────────────────────────────────────────────────────────────────────────── */

/**
 * `emphasis: "isolate"` — the selection treatment that DIMS everything else.
 *
 * The outline treatment says *"this one"*; isolate says *"only this one"*, which is what a
 * cross-filter needs: when a click drives a table beside the map, the regions that are no longer in
 * the filter have to recede or the map still reads as if they were. It was a declared, documented
 * member of `MapSelectionOptions` that no paint property read — accepted, stored, published, and
 * invisible.
 *
 * Expressed as an expression rather than a second layer because it must not exist when nothing is
 * selected: `["case", <anything selected>, …]` cannot ask that question, so the CALLER's selection
 * state decides whether the expression is emitted at all and the per-feature `case` only chooses
 * between full and dimmed. A layer with no selection paints exactly what it always did.
 */
const ISOLATED_OPACITY = 0.15;
function fillOpacity(base: number, isolate: boolean): unknown {
  if (!isolate) return base;
  return ["case", ["==", ["feature-state", "selected"], true], base, base * ISOLATED_OPACITY];
}

/** A choropleth: the fill, the quiet edge, the hover/selected/no-data edge, and optional labels. */
function planChoropleth(
  projection: Extract<MapLayerProjection, { kind: "choropleth" }>,
  mode: MapStyleMode,
  outline: "none" | "hairline" | "strong",
  labelFeatures: "none" | "all" | "top",
  isolate: boolean
): PaintPlan {
  const c = MAP_STYLE_COLORS[mode];
  const id = projection.id;
  const source = sourceIdFor(id);
  const fillColor = buildFillExpression(projection.scale?.colorByKey ?? new Map(), projection.joinProperty);
  const outlineWidth = { none: 0, hairline: 0.75, strong: 1.5 };

  const layers: Record<string, unknown>[] = [
    {
      id: layerId(id, "fill"),
      type: "fill",
      source,
      paint: { "fill-color": fillColor, "fill-opacity": fillOpacity(opacityOf(projection.opacity) * 0.9, isolate) },
    },
    {
      id: layerId(id, "edge"),
      type: "line",
      source,
      // The caller's own step. It used to be pinned to `hairline` whatever they asked for, so
      // `outline: "strong"` was a value the type accepted and the painter dropped — a tessellation of
      // districts where every edge is meant to read got the same 0.75px as a world map.
      paint: { "line-color": c.dataStroke, "line-width": outlineWidth[outline] },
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
        "line-opacity": ["case", ["==", ["feature-state", "nodata"], true], 1, 0],
      },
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
        "line-opacity": ["case", ["any", ["==", ["feature-state", "selected"], true], ["==", ["feature-state", "hover"], true]], 1, 0],
      },
    },
  ];

  /* Region names, drawn ON the map — R5 §B.4's *"the reader cannot name a single region without
   * hovering"*, which is the difference between a thematic map and a coloured shape.
   *
   * `"top"` is the one a real thematic map uses at country zoom: labelling all 77 provinces is a wall
   * of text the collision engine then thins arbitrarily, while labelling the top class says *which*
   * regions the story is about and leaves the rest to the fill. The class is read off the resolved
   * scale rather than recomputed, so the label and the colour can never disagree about what "top" is.
   */
  const labelled = labelFeatures !== "none" && projection.features !== undefined && projection.nameByKey.size > 0;
  if (labelled) {
    layers.push({
      id: layerId(id, "label"),
      type: "symbol",
      source,
      ...(labelFeatures === "top" && { filter: ["==", ["get", "jz:top"], true] }),
      layout: {
        "text-field": ["get", "jz:name"],
        "text-font": [FONT.regular],
        "text-size": ["interpolate", ["linear"], ["zoom"], 4, 10, 9, 12],
        // A region label has nowhere else to go — it either fits inside its polygon or it is dropped,
        // and dropping is correct: a name floating over a neighbour is worse than no name.
        "text-allow-overlap": false,
        "text-optional": true,
      },
      paint: {
        "text-color": c.labelRegion,
        "text-halo-color": c.labelHalo,
        "text-halo-width": 1.25,
        "text-halo-blur": 0.5,
      },
    });
  }

  return {
    sourceId: source,
    source: {
      type: "geojson",
      // The caller's collection UNCHANGED unless labels were asked for — a copy costs the reference
      // identity `use-map-paint.ts` compares on, which is why it is built only when it is used (and
      // memoised on the projection when it is).
      data: labelled ? cachedData(projection, () => stampLabels(projection)) : (projection.features ?? EMPTY_COLLECTION),
      promoteId: projection.joinProperty,
    },
    layers,
    interactiveLayerIds: [layerId(id, "fill")],
  };
}

/** The name and top-class flag a label layer reads, stamped into each feature's properties. Private
 *  keys, because they must not collide with anything in the caller's own data. */
function stampLabels(projection: Extract<MapLayerProjection, { kind: "choropleth" }>): Record<string, unknown> {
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
          "jz:top": topColor !== undefined && colorByKey?.get(key) === topColor,
        },
      };
    }),
  };
}

/** Arbitrary polygons. A `match` over the FEATURE INDEX rather than a property, because an `areas`
 *  collection has no join key we own — the caller's `tone` function is indexed by feature order. */
function planAreas(
  projection: Extract<MapLayerProjection, { kind: "areas" }>,
  mode: MapStyleMode,
  fill: "solid" | "wash" | "none",
  outline: "none" | "hairline" | "strong",
  isolate: boolean
): PaintPlan {
  const id = projection.id;
  const source = sourceIdFor(id);
  const data = cachedData(projection, () => ({
    type: "FeatureCollection" as const,
    // The tone is stamped into a private property rather than expressed as a per-feature `match`:
    // an isochrone collection can be thousands of features and a match arm per feature is an
    // expression MapLibre re-parses on every repaint.
    features: projection.features.features.map((feature, index) => ({
      ...feature,
      properties: { ...feature.properties, "jz:tone": projection.toneByIndex[index] ?? "brand", "jz:name": projection.names[index] ?? "" },
    })),
  }));

  const toneMatch = (step: "fill" | "wash" | "stroke"): unknown => {
    const expression: unknown[] = ["match", ["get", "jz:tone"]];
    for (const tone of ["neutral", "brand", "success", "warning", "error", "info"] as const) {
      expression.push(tone, step === "wash" ? toneWash(tone, mode) : step === "stroke" ? toneStroke(tone, mode) : toneFill(tone, mode));
    }
    expression.push(step === "wash" ? toneWash("brand", mode) : step === "stroke" ? toneStroke("brand", mode) : toneFill("brand", mode));
    return expression;
  };

  const layers: Record<string, unknown>[] = [];
  if (fill !== "none") {
    layers.push({
      id: layerId(id, "fill"),
      type: "fill",
      source,
      paint: {
        "fill-color": toneMatch(fill === "wash" ? "wash" : "fill"),
        // A wash is a layer you look THROUGH — it is usually on top of something. A solid is not.
        "fill-opacity": fillOpacity(opacityOf(projection.opacity) * (fill === "wash" ? 0.55 : 0.85), isolate),
      },
    });
  }
  if (outline !== "none") {
    layers.push({
      id: layerId(id, "edge"),
      type: "line",
      source,
      paint: { "line-color": toneMatch("stroke"), "line-width": outline === "strong" ? 2 : 1, "line-opacity": opacityOf(projection.opacity) },
    });
  }

  return { sourceId: source, source: { type: "geojson", data }, layers, interactiveLayerIds: layers.map((l) => String(l.id)) };
}

/** A density surface. */
function planHeatmap(projection: Extract<MapLayerProjection, { kind: "heatmap" }>, mode: MapStyleMode, radius: "tight" | "medium" | "wide"): PaintPlan {
  const id = projection.id;
  const source = sourceIdFor(id);
  const ramp = projection.ramp ?? MAP_HEAT_SCALE[mode];
  /* The same guard the choropleth ramps get in `scale.ts`, at the other place a caller's own colour
   * list reaches the engine — a heat ramp built from `token()` would paint nothing and say nothing. */
  if (projection.ramp) for (const [i, stop] of projection.ramp.entries()) warnEngineColor(`heatmap ramp[${i}]`, stop);

  /* `heatmap-color` interpolates over DENSITY, and stop 0 must be fully transparent: a density of
   * zero has to show the ground, or the whole canvas takes the ramp's low end and the map becomes a
   * coloured rectangle. That is why the generated table is stops 1..5 and this builds stop 0. */
  const color: unknown[] = ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(0,0,0,0)"];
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
          properties: { w: w.weight },
        })),
      })),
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
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], ...HEAT_RADIUS_ZOOMS.flatMap((zoom, i) => [zoom, HEAT_RADIUS[radius][i]!])],
          "heatmap-opacity": opacityOf(projection.opacity),
        },
      },
    ],
    // A density surface has no features, so there is nothing for a click to be ABOUT.
    interactiveLayerIds: [],
  };
}

/** Routes. Two strokes, always: a casing in the page colour, then the tone on top. */
function planLines(
  projection: Extract<MapLayerProjection, { kind: "lines" }>,
  mode: MapStyleMode,
  texture: "line" | "dot" | "dashed",
  arrows: "none" | "forward"
): PaintPlan {
  const c = MAP_STYLE_COLORS[mode];
  const id = projection.id;
  const source = sourceIdFor(id);
  const width = LINE_WIDTH[projection.weight];
  const dash = LINE_DASH[texture];

  const toneMatch: unknown[] = ["match", ["get", "jz:tone"]];
  for (const tone of ["neutral", "brand", "success", "warning", "error", "info"] as const) toneMatch.push(tone, toneFill(tone, mode));
  toneMatch.push(toneFill("brand", mode));

  const layers: Record<string, unknown>[] = [
    {
      /* The casing. A route is drawn over an unknown ground — a pale field, a dark forest, another
       * route — so one stroke has no guaranteed separation from what is beneath it. Same mechanism as
       * a label's halo, and the same role. */
      id: layerId(id, "casing"),
      type: "line",
      source,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.lineCasing, "line-width": width + 2, "line-opacity": opacityOf(projection.opacity) },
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
        ...(dash && { "line-dasharray": dash }),
      },
    },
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
        "text-field": "▸",
        "text-font": ["Noto Sans Regular"],
        "text-size": 12 + width,
        "text-keep-upright": false,
        "text-allow-overlap": true,
      },
      paint: { "text-color": toneMatch, "text-halo-color": c.lineCasing, "text-halo-width": 1 },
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
          properties: { "jz:tone": line.tone, "jz:key": line.key, "jz:name": line.name ?? "" },
        })),
      })),
      promoteId: "jz:key",
    },
    layers,
    interactiveLayerIds: [layerId(id, "line")],
  };
}

/** Points, in WebGL — the mode that carries six figures. */
function planPointsGl(
  projection: Extract<MapLayerProjection, { kind: "points" }>,
  mode: MapStyleMode,
  cluster: { radius: number; maxZoom: number; sizeBy: "none" | "count" } | undefined,
  isolate: boolean
): PaintPlan {
  const c = MAP_STYLE_COLORS[mode];
  const id = projection.id;
  const source = sourceIdFor(id);

  const toneMatch: unknown[] = ["match", ["get", "jz:tone"]];
  for (const tone of ["neutral", "brand", "success", "warning", "error", "info"] as const) toneMatch.push(tone, toneFill(tone, mode));
  toneMatch.push(toneFill("brand", mode));

  /**
   * The cluster bubble's fill and its label, in the LAYER'S OWN HUE.
   *
   * They used to be three stops of the choropleth's default ramp, on the reasoning that "a cluster of
   * 300 and a deep region should read as the same amount of a lot". Measured on the shipped page that
   * is exactly backwards: a purple bubble on a purple choropleth is a bubble the reader cannot find,
   * and the two encode DIFFERENT quantities — one is a count of marks, the other is a value per
   * region.
   *
   * Deriving the hue from the layer's own points rather than adding a prop: a points layer already
   * says what colour it is, per row, through `tone`. The dominant tone is that answer at layer scale,
   * so `tone: () => "warning"` gives amber clusters over a purple choropleth and nothing new was
   * invented.
   *
   * **ONE fill rather than three stops, and the label travels WITH it.** Stepping the tint by count
   * was measured impossible: only stops 50–300 are readable for every hue in both themes, and those
   * are exactly where `amber` and `green` are bunched, so no triple is both readable and separable.
   * The count is still encoded twice — printed on the bubble, and in `CLUSTER_RADII`. See
   * `gen-map-style.mjs`'s `CLUSTER_BAND_STOP` for the table.
   */
  const clusterFill = MAP_CLUSTER_FILLS[mode][dominantTone(projection.points)];
  const steps = clusterSteps(projection.points.length);

  const [minRadius, maxRadius] = SIZE_RANGE[projection.sizeRange];
  const radius: unknown = projection.magnitudeRange
    ? // Interpolated on the SQUARE ROOT of the value, not the value: a circle's area is what the eye
      // reads as quantity, and a linear radius makes a value twice as large look four times as big.
      [
        "interpolate",
        ["linear"],
        ["sqrt", ["get", "jz:magnitude"]],
        Math.sqrt(projection.magnitudeRange[0]),
        minRadius,
        Math.sqrt(projection.magnitudeRange[1]),
        maxRadius,
      ]
    : minRadius + 2;

  const layers: Record<string, unknown>[] = [];

  if (cluster) {
    const band = (values: readonly [unknown, unknown, unknown], fallback: unknown) =>
      cluster.sizeBy === "none" ? fallback : ["step", ["get", "point_count"], values[0], steps[0], values[1], steps[1], values[2]];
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
          "circle-radius":
            cluster.sizeBy === "none"
              ? CLUSTER_RADII[1] + CLUSTER_KEYLINE
              : [
                  "step",
                  ["get", "point_count"],
                  CLUSTER_RADII[0] + CLUSTER_KEYLINE,
                  steps[0],
                  CLUSTER_RADII[1] + CLUSTER_KEYLINE,
                  steps[1],
                  CLUSTER_RADII[2] + CLUSTER_KEYLINE,
                ],
          "circle-opacity": opacityOf(projection.opacity),
        },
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
          "circle-opacity": opacityOf(projection.opacity),
        },
      },
      {
        id: layerId(id, "cluster-count"),
        type: "symbol",
        source,
        filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-allow-overlap": true },
        paint: { "text-color": clusterFill.text },
      }
    );
  }

  layers.push({
    id: layerId(id, "point"),
    type: "circle",
    source,
    ...(cluster && { filter: ["!", ["has", "point_count"]] }),
    paint: {
      "circle-color": toneMatch,
      "circle-radius": radius,
      "circle-stroke-color": c.pointCasing,
      // R6: a white casing is what separates ONE from MANY without reading a number.
      "circle-stroke-width": 1.5,
      "circle-opacity": fillOpacity(opacityOf(projection.opacity), isolate),
    },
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
          properties: { "jz:key": point.key, "jz:tone": point.tone, "jz:name": point.name ?? "", "jz:magnitude": point.magnitude ?? 0 },
        })),
      })),
      promoteId: "jz:key",
      /* NATIVE source clustering — supercluster inside MapLibre's own worker. No dependency, no
       * main-thread cost, and it is what gives `getClusterExpansionZoom` a true answer: guessing
       * `zoom + 2` is what makes a cluster expansion land on another cluster. */
      ...(cluster && { cluster: true, clusterRadius: cluster.radius, clusterMaxZoom: cluster.maxZoom }),
    },
    layers,
    interactiveLayerIds: layers.map((l) => String(l.id)).filter((l) => !l.endsWith("cluster-count")),
  };
}

/** Imagery, or a floor plan. */
function planRaster(projection: Extract<MapLayerProjection, { kind: "raster" }>, source: MapRasterSource): PaintPlan {
  const id = projection.id;
  const sourceId = sourceIdFor(id);
  const spec =
    source.kind === "image"
      ? {
          type: "image",
          url: source.url,
          // MapLibre's `ImageSource` takes the four corners CLOCKWISE FROM TOP-LEFT, and a
          // mis-ordered pair renders a mirrored image with no error anywhere — which is why the
          // public type names them instead of taking an array.
          coordinates: [
            [source.corners.topLeft[0], source.corners.topLeft[1]],
            [source.corners.topRight[0], source.corners.topRight[1]],
            [source.corners.bottomRight[0], source.corners.bottomRight[1]],
            [source.corners.bottomLeft[0], source.corners.bottomLeft[1]],
          ],
        }
      : source.kind === "tilejson"
        ? { type: "raster", url: source.url, tileSize: 256 }
        : { type: "raster", tiles: [...source.tiles], tileSize: 256, minzoom: source.minzoom, maxzoom: source.maxzoom };

  return {
    sourceId,
    source: spec as Record<string, unknown>,
    layers: [{ id: layerId(id, "raster"), type: "raster", source: sourceId, paint: { "raster-opacity": opacityOf(projection.opacity) } }],
    interactiveLayerIds: [],
  };
}

const EMPTY_COLLECTION = { type: "FeatureCollection", features: [] };

/**
 * The one entry point: a projection ＋ its spec → a plan, or `undefined` when the layer draws no
 * WebGL at all (a DOM-marker points layer).
 *
 * The SPEC is passed alongside the projection because a handful of paint decisions are pure
 * configuration the projection has no reason to carry — `fill`, `outline`, `texture`, `arrows`, the
 * cluster options. Copying them into the projection would make it a second home for values nobody
 * derives, which is the shape that drifts.
 */
export function planLayer(
  projection: MapLayerProjection,
  spec: {
    readonly kind: string;
    readonly fill?: unknown;
    readonly outline?: unknown;
    readonly texture?: unknown;
    readonly arrows?: unknown;
    readonly radius?: unknown;
    readonly cluster?: unknown;
    readonly labelFeatures?: unknown;
    readonly source?: unknown;
    readonly mode?: unknown;
  },
  mode: MapStyleMode,
  domPoints: boolean,
  /** True only when `selection.emphasis: "isolate"` is configured AND something is actually selected —
   *  see `fillOpacity`. A layer with no selection paints exactly what it always did. */
  isolate = false
): PaintPlan | undefined {
  switch (projection.kind) {
    case "choropleth": {
      return planChoropleth(
        projection,
        mode,
        (spec.outline as "none" | "hairline" | "strong" | undefined) ?? "hairline",
        (spec.labelFeatures as "none" | "all" | "top" | undefined) ?? "none",
        isolate
      );
    }
    case "areas": {
      return planAreas(
        projection,
        mode,
        (spec.fill as "solid" | "wash" | "none" | undefined) ?? "wash",
        (spec.outline as "none" | "hairline" | "strong" | undefined) ?? "hairline",
        isolate
      );
    }
    case "heatmap": {
      return planHeatmap(projection, mode, (spec.radius as "tight" | "medium" | "wide" | undefined) ?? "medium");
    }
    case "lines": {
      return planLines(
        projection,
        mode,
        (spec.texture as "line" | "dot" | "dashed" | undefined) ?? "line",
        (spec.arrows as "none" | "forward" | undefined) ?? "none"
      );
    }
    case "points": {
      if (domPoints) return undefined;
      const cluster = spec.cluster as false | { radius?: number; maxZoom?: number; sizeBy?: "none" | "count" } | undefined;
      return planPointsGl(
        projection,
        mode,
        cluster === false || cluster === undefined
          ? undefined
          : { radius: cluster.radius ?? 48, maxZoom: cluster.maxZoom ?? 14, sizeBy: cluster.sizeBy ?? "count" },
        isolate
      );
    }
    case "raster": {
      return planRaster(projection, spec.source as MapRasterSource);
    }
  }
}
