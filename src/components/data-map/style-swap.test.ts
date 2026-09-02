/**
 * `setStyle` survival — `02-engine-and-style.md` §5, the phase's hardest invariant.
 *
 * A theme flip is a NEW style document, not a class. The plan's test obligation is exact: **a theme
 * flip with a drill-down two levels deep and a hovered polygon must keep all three** — level, data
 * and feature-state. It calls that a browser test because jsdom has no engine; it is written here
 * instead because `MockMap` models the three behaviours that decide the outcome (`transformStyle`
 * runs before commit, no-`diff` rebuilds everything, `diff` preserves an unchanged source's state),
 * so the assertions can genuinely FAIL. The browser spec in Phase 7 then confirms it against the
 * real engine rather than discovering it.
 */
import { describe, expect, it, vi } from "vitest";

import { constructed, mapLibreMock, resetMockMaps } from "../../test/mock-map";

import { addSource, createMap, destroyMap, loadEngine, setFeatureState, swapStyle } from "./engine";
import { DATA_INSERTION_LAYER_ID, buildMapStyle } from "./style";

import type { MapEngineInstance } from "./engine-types";

vi.mock("maplibre-gl", () => mapLibreMock());

const DATA_SOURCE = "jz-drill-district";
const DATA_LAYERS = ["jz-drill-fill", "jz-drill-line"] as const;

const styleFor = (mode: "light" | "dark") => buildMapStyle({ mode, source: { kind: "tilejson", url: "https://example.test/planet" } });

/** A map two levels deep, with district polygons added and one of them hovered. */
async function drilledTwoLevelsDeepWithHover(): Promise<MapEngineInstance> {
  resetMockMaps();
  const engine = await loadEngine();
  const instance = createMap(engine, { container: document.createElement("div"), style: styleFor("light") });

  addSource(
    instance,
    DATA_SOURCE,
    { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    [
      { id: DATA_LAYERS[0], type: "fill", source: DATA_SOURCE, paint: { "fill-color": "#000" } },
      { id: DATA_LAYERS[1], type: "line", source: DATA_SOURCE, paint: { "line-color": "#000" } },
    ],
    DATA_INSERTION_LAYER_ID
  );

  setFeatureState(instance, DATA_SOURCE, "D11", { hover: true });
  return instance;
}

describe("a theme flip two levels deep with a hovered polygon", () => {
  it("keeps the data source, its layers AND the feature-state", async () => {
    const instance = await drilledTwoLevelsDeepWithHover();
    const map = constructed[0]!;
    expect(map.litFeatures()).toEqual([`${DATA_SOURCE}/D11.hover`]);

    swapStyle(instance, styleFor("dark"), {
      sourceIds: [DATA_SOURCE],
      layerIds: [...DATA_LAYERS],
      beforeLayerId: DATA_INSERTION_LAYER_ID,
    });

    // 1. the data source survived
    expect(map.getSource(DATA_SOURCE)).toBeDefined();
    // 2. both of its layers survived
    for (const id of DATA_LAYERS) expect(map.getLayer(id), `layer ${id}`).toBeDefined();
    // 3. and the hover is still lit — the one `transformStyle` alone cannot save, because
    //    feature-state is not part of a style document at all.
    expect(map.litFeatures()).toEqual([`${DATA_SOURCE}/D11.hover`]);

    destroyMap(instance);
  });

  it("actually repaints the basemap in the new theme", async () => {
    // The swap has to change something, or "survival" is just "nothing happened".
    const instance = await drilledTwoLevelsDeepWithHover();
    const map = constructed[0]!;
    swapStyle(instance, styleFor("dark"), {
      sourceIds: [DATA_SOURCE],
      layerIds: [...DATA_LAYERS],
      beforeLayerId: DATA_INSERTION_LAYER_ID,
    });

    const committed = map.style as { layers: { id: string; paint?: Record<string, unknown> }[] };
    const background = committed.layers.find((l) => l.id === "background")!;
    expect(background.paint?.["background-color"]).toBe("#0a0a0a");
    destroyMap(instance);
  });

  it("keeps the carried layers BELOW the basemap's labels", async () => {
    // Otherwise a theme flip silently re-stacks the map: the data lands on top and every province
    // name disappears under it.
    const instance = await drilledTwoLevelsDeepWithHover();
    const map = constructed[0]!;
    swapStyle(instance, styleFor("dark"), {
      sourceIds: [DATA_SOURCE],
      layerIds: [...DATA_LAYERS],
      beforeLayerId: DATA_INSERTION_LAYER_ID,
    });

    const ids = (map.style as { layers: { id: string }[] }).layers.map((l) => l.id);
    const firstLabel = ids.findIndex((id) => id.startsWith("label-"));
    for (const layer of DATA_LAYERS) {
      expect(ids.indexOf(layer), `${layer} must sit below the labels`).toBeLessThan(firstLabel);
    }
    // And in their original relative order.
    expect(ids.indexOf(DATA_LAYERS[0])).toBeLessThan(ids.indexOf(DATA_LAYERS[1]));
    destroyMap(instance);
  });
});

describe("the two mechanisms are separately load-bearing", () => {
  it("loses EVERYTHING without transformStyle — the naive swap", async () => {
    // This is the defect the plan describes: flip to dark two levels deep and land back on an empty
    // basemap. Asserted so the fix cannot be quietly reverted to a bare `setStyle`.
    const instance = await drilledTwoLevelsDeepWithHover();
    const map = constructed[0]!;

    swapStyle(instance, styleFor("dark")); // no carry
    expect(map.getSource(DATA_SOURCE)).toBeUndefined();
    expect(map.getLayer(DATA_LAYERS[0])).toBeUndefined();
    expect(map.litFeatures()).toEqual([]);

    destroyMap(instance);
  });

  it("loses the feature-state without `diff`, even WITH the carry", async () => {
    // The half that is easy to get wrong, because the polygons come back and it looks fixed —
    // the hover is what is missing, and only while the pointer happens to be over a shape.
    const instance = await drilledTwoLevelsDeepWithHover();
    const map = constructed[0]!;
    const dark = styleFor("dark");

    // Hand-rolled, with `diff` deliberately omitted — the shape `swapStyle` avoids.
    (map as unknown as { setStyle: (s: unknown, o: unknown) => void }).setStyle(dark, {
      transformStyle: (previous: unknown, incoming: unknown) => {
        const p = previous as { sources: Record<string, unknown>; layers: { id: string }[] };
        const n = incoming as { sources: Record<string, unknown>; layers: { id: string }[] };
        return {
          ...n,
          sources: { ...n.sources, [DATA_SOURCE]: p.sources[DATA_SOURCE] },
          layers: [...n.layers, ...p.layers.filter((l) => (DATA_LAYERS as readonly string[]).includes(l.id))],
        };
      },
    });

    // The geometry came back…
    expect(map.getSource(DATA_SOURCE)).toBeDefined();
    // …and the hover did not. That asymmetry is why `diff: true` is not an optimisation.
    expect(map.litFeatures()).toEqual([]);

    destroyMap(instance);
  });
});
