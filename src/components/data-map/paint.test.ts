/**
 * The painter, asserted with **no engine present at all** — the property `paint.ts` was split for.
 *
 * Every colour a layer emits has to be a resolved hex from the generated table, because a `var()` in
 * a WebGL paint property does not throw: the declaration is dropped and the layer keeps a default, so
 * the mistake ships silently and no gate downstream can see it. That is the assertion this file
 * exists to make, per kind, in both themes.
 */
import { describe, expect, it } from "vitest";

import { areasLayer, choroplethLayer, heatmapLayer, linesLayer, pointsLayer, rasterLayer } from "./layers";
import { CLUSTER_KEYLINE, clusterSteps, planLayer } from "./paint";
import { projectLayer } from "./projection";
import { MAP_CLUSTER_FILLS, MAP_HEAT_SCALE, MAP_STYLE_COLORS, MAP_TONE_COLORS } from "./style-colors.generated";

import type { MapGeoJson, MapLayer } from "./layers";
import type { ProjectContext } from "./projection";

interface Row {
  readonly id: string;
  readonly code: string;
  readonly v: number;
  readonly lng: number;
  readonly lat: number;
}

const ROWS: readonly Row[] = [
  { id: "a", code: "TH-10", v: 10, lng: 100, lat: 13 },
  { id: "b", code: "TH-50", v: 90, lng: 99, lat: 18 },
];

const GEO: MapGeoJson = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-10", name: "Bangkok" } },
    { type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-50", name: "Chiang Mai" } },
  ],
};

const context = (mode: "light" | "dark" = "light"): ProjectContext => ({
  mode,
  locale: "en",
  kindLabels: { choropleth: "Regions", points: "Locations", heatmap: "Density", lines: "Routes", areas: "Areas", raster: "Imagery" },
  noDataStroke: MAP_STYLE_COLORS[mode].dataNoDataStroke,
  overrides: new Map(),
  drill: new Map(),
});

const plan = (layer: MapLayer, mode: "light" | "dark" = "light", domPoints = false) =>
  planLayer(projectLayer(layer, context(mode)), layer as never, mode, domPoints);

/** Every string in a paint object, flattened — a resolved-colour assertion has to reach inside an
 *  expression, because that is where the colours actually are. */
function paintStrings(plan_: { layers: readonly Record<string, unknown>[] } | undefined): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (typeof node === "string") out.push(node);
    else if (Array.isArray(node)) for (const child of node) walk(child);
    else if (node && typeof node === "object") for (const value of Object.values(node)) walk(value);
  };
  const layers = plan_?.layers ?? [];
  for (const layer of layers) walk(layer.paint);
  return out;
}

const isColourish = (value: string) => value.startsWith("#") || value.startsWith("rgb") || value.startsWith("var(");

describe("no `var()` reaches a paint property, in either theme", () => {
  const layers: readonly MapLayer[] = [
    choroplethLayer<Row>({
      id: "c",
      features: GEO,
      rows: ROWS,
      joinOn: { feature: "adm1", row: (r) => r.code },
      scale: { kind: "sequential", value: (r) => r.v },
    }),
    areasLayer({ id: "a", features: GEO, tone: "warning" }),
    linesLayer<Row>({ id: "l", rows: ROWS, key: (r) => r.id, path: (r) => [[r.lng, r.lat]], texture: "dashed", arrows: "forward" }),
    heatmapLayer<Row>({ id: "h", rows: ROWS, position: (r) => [r.lng, r.lat] }),
    pointsLayer<Row>({ id: "p", rows: ROWS, key: (r) => r.id, position: (r) => [r.lng, r.lat], mode: "gl", cluster: { sizeBy: "count" } }),
    rasterLayer({ id: "r", source: { kind: "tilejson", url: "https://x.test/t.json" } }),
  ];

  it.each(["light", "dark"] as const)("%s", (mode) => {
    for (const layer of layers) {
      const values = paintStrings(plan(layer, mode));
      for (const value of values) {
        // A `var()` is valid CSS and invalid here: it fails to parse, the layer paints its default,
        // and nothing anywhere reports it.
        expect(value.startsWith("var(")).toBe(false);
      }
    }
  });

  it("emits at least one real colour per data layer, so the assertion above cannot pass vacuously", () => {
    const dataLayers = layers.slice(0, 5);
    for (const layer of dataLayers) {
      expect(paintStrings(plan(layer)).some((value) => isColourish(value))).toBe(true);
    }
  });
});

/** The choropleth edge's painted width — the one number `outline` chooses. */
const edgeWidth = (l: MapLayer) => ((plan(l)?.layers.find((x) => x.id === "jz-data-c-edge")?.paint as Record<string, number>) ?? {})["line-width"];

/** A choropleth whose only varying axis is `labelFeatures`. */
const labelled = (labelFeatures: "none" | "all" | "top") => choroplethWith({ labelFeatures });

/** A choropleth over `GEO`, varying only the axis under test. */
const choroplethWith = (extra: Record<string, unknown>) =>
  choroplethLayer<Row>({
    id: "c",
    features: GEO,
    rows: ROWS,
    joinOn: { feature: "adm1", row: (r) => r.code },
    scale: { kind: "sequential", value: (r) => r.v },
    ...extra,
  });

describe("choropleth", () => {
  const layer = choroplethLayer<Row>({
    id: "c",
    features: GEO,
    rows: ROWS,
    joinOn: { feature: "adm1", row: (r) => r.code },
    scale: { kind: "sequential", value: (r) => r.v },
  });

  it("promotes the join property to the feature id — `feature-state` needs an ID, not a property", () => {
    expect(plan(layer)?.source?.promoteId).toBe("adm1");
  });

  it("scopes the hit test to the FILL, so a click never lands on the hover edge", () => {
    expect(plan(layer)?.interactiveLayerIds).toEqual(["jz-data-c-fill"]);
  });

  it("draws `no data` as a DASHED EDGE with no fill, never as a grey", () => {
    // At the pale end of any ramp every candidate grey collides with class 0 — `bg-tertiary`
    // measured 1.014 against it, i.e. nothing. The dashed emphatic edge measures 2.40.
    const nodata = plan(layer)?.layers.find((l) => l.id === "jz-data-c-nodata");
    expect((nodata?.paint as Record<string, unknown>)["line-dasharray"]).toEqual([2, 2]);
    expect((nodata?.paint as Record<string, unknown>)["line-color"]).toBe(MAP_STYLE_COLORS.light.dataNoDataStroke);
  });

  it('honours `outline: "strong"` — the painter used to pin every edge to hairline', () => {
    const strong = choroplethLayer<Row>({
      id: "c",
      features: GEO,
      rows: ROWS,
      joinOn: { feature: "adm1", row: (r) => r.code },
      scale: { kind: "sequential", value: (r) => r.v },
      outline: "strong",
    });
    expect(edgeWidth(strong)).toBe(1.5);
    expect(edgeWidth(layer)).toBe(0.75);
  });

  it("draws region NAMES when asked, and only the top class under `top`", () => {
    // R5 §B.4 — "the reader cannot name a single region without hovering". Labelling all 77 provinces
    // is a wall the collision engine thins arbitrarily; the top class says what the story is about.
    const build = labelled;
    expect(plan(build("none"))?.layers.some((l) => l.id === "jz-data-c-label")).toBe(false);

    const all = plan(build("all"))?.layers.find((l) => l.id === "jz-data-c-label");
    expect(all?.type).toBe("symbol");
    expect(all?.filter).toBeUndefined();

    const top = plan(build("top"))?.layers.find((l) => l.id === "jz-data-c-label");
    expect(top?.filter).toEqual(["==", ["get", "jz:top"], true]);

    // The name and the flag ride the FEATURES, so the label and the fill cannot disagree about which
    // region is which or about what "top" means.
    const features = (plan(build("top"))?.source?.data as { features: { properties: Record<string, unknown> }[] }).features;
    expect(features.map((f) => f.properties["jz:name"])).toEqual(["Bangkok", "Chiang Mai"]);
    // Row `b` carries the higher value, so Chiang Mai is the top class and Bangkok is not.
    expect(features.map((f) => f.properties["jz:top"])).toEqual([false, true]);
  });

  it("changes state through an EDGE, never through the fill", () => {
    // Changing the fill on hover would move the polygon to a different apparent BIN, which is the one
    // thing a choropleth must never do on a pointer move.
    const state = plan(layer)?.layers.find((l) => l.id === "jz-data-c-state");
    expect(state?.type).toBe("line");
  });
});

describe("points", () => {
  it("scales a bubble by the SQUARE ROOT of its value — area is what the eye reads", () => {
    // A linear radius makes a value twice as large look four times as big.
    const layer = pointsLayer<Row>({ id: "p", rows: ROWS, key: (r) => r.id, position: (r) => [r.lng, r.lat], mode: "gl", size: { value: (r) => r.v } });
    const circle = plan(layer)?.layers.find((l) => l.id === "jz-data-p-point");
    expect(JSON.stringify((circle?.paint as Record<string, unknown>)["circle-radius"])).toContain("sqrt");
  });

  it("uses NATIVE source clustering, so supercluster runs in MapLibre's own worker", () => {
    const layer = pointsLayer<Row>({ id: "p", rows: ROWS, key: (r) => r.id, position: (r) => [r.lng, r.lat], mode: "gl", cluster: { radius: 60 } });
    expect(plan(layer)?.source?.cluster).toBe(true);
    expect(plan(layer)?.source?.clusterRadius).toBe(60);
  });

  it("fills a cluster from the LAYER'S OWN hue, so a bubble is findable on a choropleth", () => {
    // It used to step through the choropleth's default ramp, on the reasoning that a big cluster and a
    // deep region should read alike. On the shipped page that was backwards: a purple bubble on a
    // purple choropleth is a bubble nobody can find, and the two encode different quantities.
    const layer = pointsLayer<Row>({ id: "p", rows: ROWS, key: (r) => r.id, position: (r) => [r.lng, r.lat], mode: "gl", cluster: { sizeBy: "count" } });
    const bubble = plan(layer)?.layers.find((l) => l.id === "jz-data-p-cluster");
    const paint = bubble?.paint as Record<string, unknown>;
    expect(paint["circle-color"]).toBe(MAP_CLUSTER_FILLS.light.brand.fill);

    /* ONE fill, not a step expression, and the count is carried by the RADIUS instead. Stepping the
     * tint was measured impossible: only stops 50–300 clear 4.5:1 for every hue in both themes, and
     * that pale window is exactly where amber and green bunch, so no three-stop ladder is both
     * readable and separable. If `circle-color` ever becomes an expression again, the contrast floors
     * in `gen-map-style.mjs` are what have to justify it. */
    expect(JSON.stringify(paint["circle-radius"])).toContain("step");

    // The label travels WITH the fill, because `text-primary` inverts and `fg-white` — which shipped
    // here — does not. That mismatch measured 1.40:1 at its worst.
    const count = plan(layer)?.layers.find((l) => l.id === "jz-data-p-cluster-count");
    expect((count?.paint as Record<string, unknown>)["text-color"]).toBe(MAP_CLUSTER_FILLS.light.brand.text);

    // …and the hue follows the layer's dominant `tone`, which is what lets a story put amber clusters
    // over a purple choropleth without a new prop.
    const amber = pointsLayer<Row>({
      id: "p",
      rows: ROWS,
      key: (r) => r.id,
      position: (r) => [r.lng, r.lat],
      tone: () => "warning",
      mode: "gl",
      cluster: { sizeBy: "count" },
    });
    const warm = plan(amber)?.layers.find((l) => l.id === "jz-data-p-cluster")?.paint as Record<string, unknown>;
    expect(warm["circle-color"]).toBe(MAP_CLUSTER_FILLS.light.warning.fill);
    expect(warm["circle-color"]).not.toBe(MAP_CLUSTER_FILLS.light.brand.fill);
  });

  it("cuts the count bands RELATIVE to the layer, or a big dataset is one band with three sizes", () => {
    // The benchmark's own 100/750 were chosen for its thousand earthquakes. Any fixed pair is wrong
    // for every other dataset: over 12,000 points `[10, 50]` puts every visible bubble in the top band.
    expect(clusterSteps(12_000)).toEqual([24, 240]);
    // …and a small layer keeps the floor, so nothing changes for the case that already worked.
    expect(clusterSteps(400)).toEqual([10, 50]);
    expect(clusterSteps(0)).toEqual([10, 50]);
  });

  it("bounds every bubble with an opaque KEYLINE — a white casing vanishes on a white ground, and so does band 0's fill", () => {
    const layer = pointsLayer<Row>({ id: "p", rows: ROWS, key: (r) => r.id, position: (r) => [r.lng, r.lat], mode: "gl", cluster: { sizeBy: "count" } });
    const layers = plan(layer)?.layers ?? [];
    const keyline = layers.findIndex((l) => l.id === "jz-data-p-cluster-halo");
    expect(keyline).toBeGreaterThanOrEqual(0);
    // UNDER the bubble: it is an edge showing past the casing, not a disc over the count.
    expect(keyline).toBeLessThan(layers.findIndex((l) => l.id === "jz-data-p-cluster"));

    /* OPAQUE, and in the strong EDGE role rather than the band's own colour.
     *
     * This was a translucent disc of the band tint, which worked only while the bands were deep
     * brand stops. They are a neutral chrome ladder now (see `CLUSTER_BAND_STOPS`), so band 0 is
     * PALER than the page — a 25%-opacity glow of `#f5f5f5` on a light basemap is nothing at all,
     * and the mark would have had no boundary in the one theme where it needs one most. */
    const paint = layers[keyline]?.paint as Record<string, unknown>;
    expect(paint["circle-opacity"]).toBe(1);
    expect(paint["circle-color"]).toBe(MAP_STYLE_COLORS.light.clusterEdge);

    /* One pixel outside the casing, which MapLibre draws OUTWARD from the radius. At `+2` or less
     * the keyline is entirely beneath the 2px casing and the layer is dead weight. */
    const casing = (layers.find((l) => l.id === "jz-data-p-cluster")?.paint as Record<string, number>)["circle-stroke-width"] ?? 0;
    expect(CLUSTER_KEYLINE).toBeGreaterThan(casing);
  });

  it("normalises heat weights, or a real quantity clamps every point to the ramp's hot end", () => {
    // `heatmap-weight` interpolates over the literal domain [0, 1]. Un-normalised counts in the
    // hundreds all clamp to 1, the surface saturates wherever there is any data, and the density map
    // has stopped encoding density — the three red blobs the showcase shipped.
    const layer = heatmapLayer<Row>({ id: "h", rows: ROWS, position: (r) => [r.lng, r.lat], weight: (r) => r.v });
    const features = (plan(layer)?.source?.data as { features: { properties: { w: number } }[] }).features;
    expect(features.map((f) => f.properties.w)).toEqual([10 / 90, 1]);
  });

  it("interpolates the heat RADIUS across three zooms, tight at continental scale", () => {
    // A fixed pixel radius is a different geographic radius at every level. At z4 a wide kernel is
    // a thousand kilometres, which merges a whole country into one shape.
    const layer = heatmapLayer<Row>({ id: "h", rows: ROWS, position: (r) => [r.lng, r.lat], radius: "medium" });
    const paint = plan(layer)?.layers[0]?.paint as Record<string, unknown>;
    expect(paint["heatmap-radius"]).toEqual(["interpolate", ["linear"], ["zoom"], 4, 5, 10, 18, 15, 40]);
  });

  it("dims the unselected under `isolate`, and ONLY when something is selected", () => {
    const layer = choroplethLayer<Row>({
      id: "c",
      features: GEO,
      rows: ROWS,
      joinOn: { feature: "adm1", row: (r) => r.code },
      scale: { kind: "sequential", value: (r) => r.v },
    });
    const opacity = (isolate: boolean) =>
      (planLayer(projectLayer(layer, context()), layer as never, "light", false, isolate)?.layers[0]?.paint as Record<string, unknown>)["fill-opacity"];
    // Nothing selected ⇒ the plain number it always was. Emitting the expression here would dim the
    // whole layer, which is a map that looks broken until the reader happens to click something.
    expect(typeof opacity(false)).toBe("number");
    expect(JSON.stringify(opacity(true))).toContain('["feature-state","selected"]');
  });

  it("draws NOTHING in WebGL when the layer is in DOM mode", () => {
    const layer = pointsLayer<Row>({ id: "p", rows: ROWS, key: (r) => r.id, position: (r) => [r.lng, r.lat] });
    expect(plan(layer, "light", true)).toBeUndefined();
  });
});

describe("lines", () => {
  const layer = linesLayer<Row>({ id: "l", rows: ROWS, key: (r) => r.id, path: (r) => [[r.lng, r.lat]], tone: "success" });

  it("always draws a CASING under the stroke", () => {
    // A route is drawn over an unknown ground, so one stroke has no guaranteed separation from what
    // is beneath it. Same mechanism as a label's halo, and the same role.
    const casing = plan(layer)?.layers[0];
    expect(casing?.id).toBe("jz-data-l-casing");
    expect((casing?.paint as Record<string, unknown>)["line-color"]).toBe(MAP_STYLE_COLORS.light.lineCasing);
  });

  it("resolves a tone through the generated table", () => {
    const stroke = plan(layer)?.layers.find((l) => l.id === "jz-data-l-line");
    expect(JSON.stringify((stroke?.paint as Record<string, unknown>)["line-color"])).toContain(MAP_TONE_COLORS.light.success.fill);
  });

  it("carries the house rule vocabulary by NAME, on MapLibre's own mechanism", () => {
    const dashed = linesLayer<Row>({ id: "l", rows: ROWS, key: (r) => r.id, path: (r) => [[r.lng, r.lat]], texture: "dot" });
    const stroke = plan(dashed)?.layers.find((l) => l.id === "jz-data-l-line");
    expect((stroke?.paint as Record<string, unknown>)["line-dasharray"]).toEqual([0.1, 2]);
  });
});

describe("heatmap", () => {
  const layer = heatmapLayer<Row>({ id: "h", rows: ROWS, position: (r) => [r.lng, r.lat] });

  it("starts fully TRANSPARENT at density zero, or the whole canvas takes the ramp's low end", () => {
    const heat = plan(layer)?.layers[0];
    const color = (heat?.paint as Record<string, unknown>)["heatmap-color"] as unknown[];
    expect(color[3]).toBe(0);
    expect(color[4]).toBe("rgba(0,0,0,0)");
  });

  it("uses the multi-hue house heat ramp", () => {
    const color = JSON.stringify((plan(layer)?.layers[0]?.paint as Record<string, unknown>)["heatmap-color"]);
    for (const stop of MAP_HEAT_SCALE.light) expect(color).toContain(stop);
  });

  it("is NOT hit-testable — a density surface has no features for a popup to be about", () => {
    expect(plan(layer)?.interactiveLayerIds).toEqual([]);
  });
});

describe("raster", () => {
  it("passes an image's four corners CLOCKWISE FROM TOP-LEFT", () => {
    // A mis-ordered pair renders a mirrored image with no error anywhere, which is why the public
    // type names the corners instead of taking an array.
    const layer = rasterLayer({
      id: "r",
      source: { kind: "image", url: "/plan.png", corners: { topLeft: [0, 1], topRight: [1, 1], bottomRight: [1, 0], bottomLeft: [0, 0] } },
    });
    expect(plan(layer)?.source?.coordinates).toEqual([
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ]);
  });

  it("is not hit-testable by default — imagery must not swallow clicks aimed at the data on it", () => {
    const layer = rasterLayer({ id: "r", source: { kind: "tilejson", url: "https://x.test/t.json" } });
    expect(plan(layer)?.interactiveLayerIds).toEqual([]);
  });
});

describe("areas", () => {
  it("stamps the tone into a property rather than emitting a match arm per feature", () => {
    // An isochrone collection can be thousands of features, and MapLibre re-parses an expression on
    // every repaint.
    const layer = areasLayer({ id: "a", features: GEO, tone: (feature) => (feature.properties?.adm1 === "TH-10" ? "error" : "success") });
    const data = plan(layer)?.source?.data as { features: { properties: Record<string, unknown> }[] };
    expect(data.features.map((f) => f.properties["jz:tone"])).toEqual(["error", "success"]);
  });

  it("draws a WASH by default — an areas layer is usually ON something", () => {
    const fill = plan(areasLayer({ id: "a", features: GEO }))?.layers.find((l) => l.id === "jz-data-a-fill");
    expect(JSON.stringify((fill?.paint as Record<string, unknown>)["fill-color"])).toContain(MAP_TONE_COLORS.light.brand.soft);
  });
});
