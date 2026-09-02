/**
 * The imperative plumbing — `08-tests.md` layer 2.
 *
 * jsdom has no WebGL and the pixel gate cannot see a canvas, so the only thing left to assert is
 * **the calls**. `MockMap` reproduces the two engine behaviours that decide whether these tests can
 * fail at all: `removeSource` THROWS while a layer still references it, and `addLayer` mutates the
 * live style document.
 */
import { describe, expect, it, vi } from "vitest";

import { constructed, mapLibreMock, resetMockMaps } from "../../test/mock-map";

import {
  addSource,
  clearFeatureState,
  createMap,
  destroyMap,
  fitBounds,
  hasSource,
  loadEngine,
  queryAt,
  removeSourceAndLayers,
  setFeatureState,
  setSourceData,
} from "./engine";

import type { MapEngineInstance } from "./engine-types";

vi.mock("maplibre-gl", () => mapLibreMock());

const SOURCE = "jz-drill";
const LAYERS = ["jz-drill-fill", "jz-drill-line"] as const;

async function fresh(): Promise<MapEngineInstance> {
  resetMockMaps();
  const engine = await loadEngine();
  return createMap(engine, {
    container: document.createElement("div"),
    style: { version: 8, sources: {}, layers: [{ id: "seam" }] },
  });
}

/** jsdom reports 0×0 for every element, and `fitBounds` refuses a container it cannot measure — so a
 *  camera test that skips this asserts nothing. Scoped to the one node on purpose: patching
 *  `HTMLElement.prototype` would leak into every other suite in the run. */
function sized(instance: MapEngineInstance, width = 800, height = 400): MapEngineInstance {
  Object.defineProperties(constructed.at(-1)!.getContainer(), {
    clientWidth: { value: width, configurable: true },
    clientHeight: { value: height, configurable: true },
  });
  return instance;
}

const BOX = [99, 12, 102, 15] as const;

const withLayers = (instance: MapEngineInstance) =>
  addSource(
    instance,
    SOURCE,
    { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    LAYERS.map((id) => ({ id, type: "fill", source: SOURCE })),
    "seam"
  );

describe("source + layer lifecycle", () => {
  it("adds the source before its layers", async () => {
    const instance = await fresh();
    withLayers(instance);
    const order = constructed[0]!.names((n) => n === "addSource" || n === "addLayer");
    expect(order).toEqual(["addSource", "addLayer", "addLayer"]);
    destroyMap(instance);
  });

  it("inserts layers at the data seam, not at the end", async () => {
    // A layer appended to the document paints OVER every label — the province names vanish under
    // the data. The seam is what keeps the fill below them.
    const instance = await fresh();
    withLayers(instance);
    const addLayerCalls = constructed[0]!.callsTo("addLayer");
    for (const call of addLayerCalls) {
      expect(call.args[1]).toBe("seam");
    }
    destroyMap(instance);
  });

  it("passes NO `before` when the seam does not exist, instead of throwing", async () => {
    // MapLibre throws on an unknown `before` id, and a throw at the moment new data lands is worse
    // than losing the stacking order.
    const instance = await fresh();
    addSource(instance, SOURCE, { type: "geojson" }, [{ id: LAYERS[0], type: "fill", source: SOURCE }], "no-such-layer");
    expect(constructed[0]!.callsTo("addLayer")[0]!.args[1]).toBeUndefined();
    destroyMap(instance);
  });

  it("removes LAYERS before the SOURCE — invariant 4", async () => {
    // The other order throws: `Source "x" cannot be removed while layer "y" is using it`. The mock
    // reproduces that throw, so a test written against the wrong order fails rather than passes.
    const instance = await fresh();
    withLayers(instance);
    expect(() => removeSourceAndLayers(instance, SOURCE, [...LAYERS])).not.toThrow();

    const order = constructed[0]!.names((n) => n === "removeLayer" || n === "removeSource");
    expect(order).toEqual(["removeLayer", "removeLayer", "removeSource"]);
    expect(hasSource(instance, SOURCE)).toBe(false);
    destroyMap(instance);
  });

  it("is safe to remove twice", async () => {
    // Runs on every level change, and a style swap may already have taken the layers.
    const instance = await fresh();
    withLayers(instance);
    removeSourceAndLayers(instance, SOURCE, [...LAYERS]);
    expect(() => removeSourceAndLayers(instance, SOURCE, [...LAYERS])).not.toThrow();
    destroyMap(instance);
  });

  it("updates data in place rather than re-adding the source", async () => {
    // Remove-and-re-add drops a frame — a visible white flash on every drill — and discards
    // feature-state as a side effect, which must be a deliberate call instead.
    const instance = await fresh();
    withLayers(instance);
    setSourceData(instance, SOURCE, { type: "FeatureCollection", features: [{ id: "A" }] });

    const map = constructed[0]!;
    expect(map.callsTo("setData")).toHaveLength(1);
    expect(map.callsTo("removeSource")).toHaveLength(0);
    expect(map.callsTo("addSource")).toHaveLength(1);
    destroyMap(instance);
  });

  it("ignores a data update for a source that is not there", async () => {
    const instance = await fresh();
    expect(() => setSourceData(instance, "absent", {})).not.toThrow();
    destroyMap(instance);
  });
});

describe("feature-state", () => {
  it("lights one feature and clears the whole source", async () => {
    const instance = await fresh();
    withLayers(instance);
    const map = constructed[0]!;

    setFeatureState(instance, SOURCE, "D11", { hover: true });
    setFeatureState(instance, SOURCE, "D12", { selected: true });
    expect(map.litFeatures()).toEqual([`${SOURCE}/D11.hover`, `${SOURCE}/D12.selected`]);

    // Invariant 7 — the whole source, no id. Clearing per-id would leave whatever the previous
    // level lit under an id the new level happens to reuse, and `promoteId` values are small
    // integers in most admin datasets, so "ids happen to overlap" is almost always.
    clearFeatureState(instance, SOURCE);
    expect(map.litFeatures()).toEqual([]);
    expect(map.callsTo("removeFeatureState")[0]!.args[0]).toEqual({ source: SOURCE });
    destroyMap(instance);
  });

  it("does not throw for a feature the current tiles do not contain", async () => {
    // A pointer move landing between a level change and its data is the ordinary case.
    const instance = await fresh();
    expect(() => setFeatureState(instance, "absent", "X", { hover: true })).not.toThrow();
    destroyMap(instance);
  });
});

describe("the hit test", () => {
  it("scopes the query to the interactive layers", async () => {
    // Unscoped, a click also hits basemap labels and the drill-down would try to descend into a
    // road name.
    const instance = await fresh();
    queryAt(instance, { x: 10, y: 20 }, [...LAYERS]);
    const call = constructed[0]!.callsTo("queryRenderedFeatures")[0]!;
    expect(call.args[0]).toEqual([10, 20]);
    expect(call.args[1]).toEqual({ layers: [...LAYERS] });
    destroyMap(instance);
  });

  it("narrows features to our own vocabulary, stringifying the id", async () => {
    // `generateId: true` assigns positional NUMBERS; `promoteId` gives admin code strings. One type
    // downstream, so a join key never has to be coerced at the call site.
    const instance = await fresh();
    constructed[0]!.hits = [{ id: 42, properties: { code: "D11" }, layer: { id: LAYERS[0] }, source: SOURCE }];
    expect(queryAt(instance, { x: 0, y: 0 })).toEqual([{ id: "42", properties: { code: "D11" }, layerId: LAYERS[0], sourceId: SOURCE }]);
    destroyMap(instance);
  });

  it("returns an empty hit rather than throwing on an unknown layer", async () => {
    const instance = await fresh();
    destroyMap(instance);
    expect(queryAt(instance, { x: 0, y: 0 })).toEqual([]);
  });
});

describe("fitBounds", () => {
  it("refuses a container it cannot measure, and SAYS so rather than reporting a fit", async () => {
    // The opening frame retries on `sizeTick` because of this: a map in a hidden tab has no box, and
    // a silent `true` here is what would leave it parked at the default camera forever.
    const instance = await fresh();
    expect(fitBounds(instance, { bounds: BOX })).toBe(false);
    expect(constructed[0]!.callsTo("fitBounds")).toHaveLength(0);
    destroyMap(instance);
  });

  it("carries an instant intro through as duration 0 AND linear", async () => {
    const instance = sized(await fresh());
    expect(fitBounds(instance, { bounds: BOX, intro: "instant" })).toBe(true);
    const [call] = constructed[0]!.callsTo("fitBounds");
    expect(call!.args[1]).toMatchObject({ duration: 0, linear: true });
    destroyMap(instance);
  });

  it("leaves an animated fit's duration to the engine rather than sending an explicit undefined", async () => {
    const instance = sized(await fresh());
    fitBounds(instance, { bounds: BOX });
    const options = constructed[0]!.callsTo("fitBounds")[0]!.args[1] as Record<string, unknown>;
    expect("duration" in options).toBe(false);
    expect("linear" in options).toBe(false);
    destroyMap(instance);
  });

  it("lands instantly on the COVER path too — which goes through easeTo, not fitBounds", async () => {
    const instance = sized(await fresh());
    expect(fitBounds(instance, { bounds: BOX, fit: "cover", intro: "instant" })).toBe(true);
    const map = constructed[0]!;
    expect(map.callsTo("fitBounds")).toHaveLength(0);
    expect(map.callsTo("easeTo")[0]!.args[0]).toMatchObject({ duration: 0 });
    destroyMap(instance);
  });

  it("means the SAME thing on both paths — the inconsistency that kept `MapIntro` to two members is gone", async () => {
    /* This was the canary for exactly the opposite fact. While `FitBoundsMove` spoke MapLibre's
     * vocabulary, a bare `{ linear: true }` was instant under `fit: "cover"` (the cover branch reads
     * `duration ?? (linear ? 0 : undefined)`) and a 500ms LINEAR animation under `fit: "contain"` —
     * one option, two behaviours, decided by an unrelated prop, silently. That is why the public
     * union could never grow an honest `"ease"` member.
     *
     * `intro` is resolved once in the adapter now, so "instant" is instant on both paths. The
     * union still ships two members — a third is a design decision, not a workaround — but the
     * obstacle this test used to guard is no longer there. */
    const cover = sized(await fresh());
    fitBounds(cover, { bounds: BOX, fit: "cover", intro: "instant" });
    expect(constructed[0]!.callsTo("easeTo")[0]!.args[0]).toMatchObject({ duration: 0 });
    destroyMap(cover);

    const contain = sized(await fresh());
    fitBounds(contain, { bounds: BOX, intro: "instant" });
    const options = constructed[0]!.callsTo("fitBounds")[0]!.args[1] as Record<string, unknown>;
    expect(options).toMatchObject({ linear: true, duration: 0 });
    destroyMap(contain);
  });
});

describe("createMap", () => {
  it("hands the opening bbox to the CONSTRUCTOR, which is the only moment before the first paint", async () => {
    resetMockMaps();
    const engine = await loadEngine();
    const instance = createMap(engine, {
      container: document.createElement("div"),
      style: { version: 8, sources: {}, layers: [] },
      bounds: BOX,
      fitPadding: { top: 24, right: 24, bottom: 24, left: 24 },
      fitMaxZoom: 12,
    });
    const { options } = constructed[0]!;
    expect(options.bounds).toBeDefined();
    expect(options.fitBoundsOptions).toMatchObject({ maxZoom: 12, padding: { top: 24, right: 24, bottom: 24, left: 24 } });
    destroyMap(instance);
  });

  it("omits both when there is no bbox, rather than sending an undefined MapLibre would read as NaN", async () => {
    const instance = await fresh();
    const { options } = constructed[0]!;
    expect("bounds" in options).toBe(false);
    expect("fitBoundsOptions" in options).toBe(false);
    destroyMap(instance);
  });
});
