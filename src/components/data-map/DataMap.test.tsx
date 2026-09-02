/**
 * `<DataMap>` — the composition, the accessible projection, and the layer toggle.
 *
 * **The caveat that shapes every assertion here:** `axe` audits the CHROME, never the canvas. In
 * jsdom the engine is mocked so there is no canvas to audit at all, and even in a real browser axe
 * passes a labelled `<canvas>` — an element with an `aria-label` and no accessible content is not a
 * violation it can see. So `toHaveNoViolations` is necessary and is nowhere near sufficient, and the
 * assertions that actually carry the accessibility are the ones about the text alternative: one
 * section per layer, a table below the budget, a summary ＋ ten extremes above it, and `hidden` for a
 * layer the reader switched off.
 *
 * That is `21-layers-design.md` §4.3's R5 written as tests: the a11y projection is the path of least
 * resistance to skip, and the gate reports a false green either way.
 */
import { act, render, screen, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { constructed, mapLibreMock, resetMockMaps } from "../../test/mock-map";

import { DataMap } from "./DataMap";
import { areasLayer, choroplethLayer, heatmapLayer, pointsLayer, rasterLayer } from "./layers";
import { metresPerPixel, niceDistance } from "./scale-bar";
import { useMapView } from "./use-map-view";

import type { MapGeoJson } from "./layers";
import type { UseMapViewOptions } from "./use-map-view";

vi.mock("maplibre-gl", () => mapLibreMock());

interface Sale {
  readonly code: string;
  readonly amount: number;
}
interface Branch {
  readonly id: string;
  readonly name: string;
  readonly lng: number;
  readonly lat: number;
}

const PROVINCES: MapGeoJson = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-10", name: "Bangkok" } },
    { type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-50", name: "Chiang Mai" } },
    { type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-83", name: "Phuket" } },
  ],
};

const SALES: readonly Sale[] = [
  { code: "TH-10", amount: 900 },
  { code: "TH-50", amount: 400 },
  // TH-83 is deliberately absent: "no data" is a third outcome, not a zero.
];

const BRANCHES: readonly Branch[] = [
  { id: "b1", name: "Silom", lng: 100.5, lat: 13.7 },
  { id: "b2", name: "Nimman", lng: 98.9, lat: 18.8 },
];

const salesLayer = () =>
  choroplethLayer<Sale>({
    id: "sales",
    label: "Sales",
    features: PROVINCES,
    rows: SALES,
    joinOn: { feature: "adm1", row: (row) => row.code },
    scale: { kind: "sequential", value: (row) => row.amount },
  });

/** The same spec the builder below takes — the shorthand's input is a SPEC, not a built layer. */
const branchLayerSpec = () => ({
  id: "branches",
  label: "Branches",
  rows: BRANCHES,
  key: (row: Branch) => row.id,
  position: (row: Branch): [number, number] => [row.lng, row.lat],
  name: (row: Branch) => row.name,
  cluster: false as const,
});

const branchLayer = () =>
  pointsLayer<Branch>({
    id: "branches",
    label: "Branches",
    rows: BRANCHES,
    key: (row) => row.id,
    position: (row) => [row.lng, row.lat],
    name: (row) => row.name,
    cluster: false,
  });

function Harness({ options, ...props }: { options: UseMapViewOptions } & Omit<React.ComponentProps<typeof DataMap>, "view">) {
  const view = useMapView(options);
  return <DataMap view={view} {...props} />;
}

function stubWebGL({ supported = true } = {}) {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (id: string) {
    if (id === "webgl2" && supported) return { getExtension: () => ({ loseContext: () => {} }) } as unknown as RenderingContext;
    return null;
  } as typeof original;
  return () => {
    HTMLCanvasElement.prototype.getContext = original;
  };
}

let restoreWebGL: () => void;
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetMockMaps();
  restoreWebGL = stubWebGL();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  restoreWebGL();
  warn.mockRestore();
});

const flush = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

/** What the polite live region currently says. Hoisted, because it is read by more than one test. */
const liveText = (container: HTMLElement) => container.querySelector('[aria-live="polite"]')?.textContent?.trim() ?? "";

/**
 * The live region — **the half of this component's accessibility that axe cannot see at all.**
 *
 * A canvas says nothing, so these announcements ARE the interaction for a screen-reader user, and
 * they have no pixels: a pixel baseline cannot show them missing and `toHaveNoViolations` passes an
 * empty `aria-live` div without comment. Both defects below shipped green.
 */
describe("the live region", () => {
  it("describes a map with NO choropleth — five of the six layer kinds used to announce nothing at all", async () => {
    /* The old body opened `projections.find((p) => p.kind === "choropleth")` and returned `""`
     * otherwise, so a points / heatmap / lines / areas / raster map had a permanently empty live
     * region. This is that exact case. */
    const { container } = render(<Harness options={{ layers: [branchLayer()] }} />);
    await flush();
    const said = liveText(container);
    expect(said).not.toBe("");
    expect(said).toContain("Branches");
  });

  it("reports the CHANGE when a layer is toggled — a constant string is announced once and never again", async () => {
    const seen: string[] = [];
    function Probe() {
      const view = useMapView({ layers: [salesLayer(), branchLayer()] });
      seen.push(view.layers.length > 0 ? "ready" : "");
      return (
        <>
          <button type="button" onClick={() => view.setLayerVisible("branches", false)}>
            hide
          </button>
          <DataMap view={view} />
        </>
      );
    }
    const { container } = render(<Probe />);
    await flush();
    await act(async () => {
      screen.getByRole("button", { name: "hide" }).click();
    });
    await flush();
    // `layerHidden` was declared in MAP_LABELS, documented as load-bearing, and read by nothing.
    expect(liveText(container)).toBe("Branches hidden");
  });
});

describe("the drill trail", () => {
  it('names the ROOT crumb with its own word — it used to render the string "Legend"', async () => {
    render(<Harness options={{ layers: [salesLayer()] }} />);
    await flush();
    /* `frame.parentLabel ?? labels.legend` — the root frame has no `parentLabel` by construction, so
     * the fallback fired on the FIRST crumb of every trail on every map. */
    expect(screen.queryByText("Legend", { selector: "nav *" })).toBeNull();
  });
});

describe("accessibility", () => {
  it("has no axe violations", async () => {
    const { container } = render(<Harness options={{ layers: [salesLayer(), branchLayer()] }} />);
    await flush();
    // Necessary, and nowhere near sufficient — see this file's header.
    expect(await axe(container)).toHaveNoViolations();
  });

  it("names the region and gives it the word 'map', without claiming to be an IMAGE", () => {
    // `role="img"` would make every focusable marker inside it a `nested-interactive` violation,
    // which is exactly what axe reported the first time markers mounted.
    render(<Harness options={{ layers: [salesLayer()] }} />);
    const region = screen.getByRole("region", { name: "Map" });
    expect(region.getAttribute("aria-roledescription")).toBe("map");
  });

  it("lets a CALLER's own aria-label win outright", () => {
    // Those three attributes exist ONLY so a caller can say what an element is called, so overwriting
    // one is not ownership — it is deleting the single thing the attribute is for.
    render(<Harness options={{ layers: [salesLayer()] }} aria-label="ยอดขายรายจังหวัด" />);
    expect(screen.getByRole("region", { name: "ยอดขายรายจังหวัด" })).toBeTruthy();
  });
});

describe("the text alternative — one section per layer", () => {
  it("enumerates a choropleth as a real table, with 'no data' distinguishable from a zero", () => {
    render(<Harness options={{ layers: [salesLayer()] }} textAlternative="visible" />);
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Phuket" })).toBeTruthy();
    // The classic choropleth lie, refused: Phuket has NO row, and it must not read as 0.
    expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
  });

  it("renders one section per layer, in layer order", () => {
    render(<Harness options={{ layers: [salesLayer(), branchLayer()] }} textAlternative="visible" />);
    const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(["Sales (Regions)", "Branches (Locations)"]);
  });

  it("hides a toggled-off layer with `hidden`, not `sr-only`", () => {
    // The two spellings mean different things: the layer is genuinely NOT being shown, and telling a
    // screen-reader user about data the sighted reader switched off is a different map.
    render(<Harness options={{ layers: [salesLayer(), { ...branchLayer(), visible: false }] }} textAlternative="visible" />);
    const hidden = screen.getByRole("heading", { level: 3, name: "Branches (Locations)", hidden: true });
    expect(hidden.closest("section")?.hasAttribute("hidden")).toBe(true);
  });

  it("says a RASTER layer has no data rather than projecting one", () => {
    // Claiming otherwise is the false green this whole module exists to prevent.
    render(
      <Harness
        options={{ layers: [rasterLayer({ id: "plan", label: "Floor plan", source: { kind: "tilejson", url: "https://x.test/t.json" } }), salesLayer()] }}
        textAlternative="visible"
      />
    );
    expect(screen.getByText(/Floor plan is an image overlay/)).toBeTruthy();
  });

  it("summarises a density surface, because it has no features to enumerate", () => {
    render(
      <Harness
        options={{ layers: [heatmapLayer<Branch>({ id: "heat", label: "Orders", rows: BRANCHES, position: (row) => [row.lng, row.lat] })] }}
        textAlternative="visible"
      />
    );
    expect(screen.getByText(/Orders is a density surface computed from 2 points/)).toBeTruthy();
  });

  it("SUMMARISES rather than enumerating past the row budget, and keeps the full set reachable", () => {
    // 50,000 points × ~4 nodes is ~200,000 nodes — not an accessible table, a hostile one. The
    // extremes answer the question a sighted reader answers by looking; "rows 1–50,000 in id order"
    // answers nothing.
    const many: Branch[] = Array.from({ length: 400 }, (_, i) => ({ id: `p${i}`, name: `Point ${i}`, lng: 100 + i / 1000, lat: 13 + i / 1000 }));
    render(
      <Harness
        options={{
          layers: [
            pointsLayer<Branch>({
              id: "many",
              label: "Stores",
              rows: many,
              key: (r) => r.id,
              position: (r) => [r.lng, r.lat],
              name: (r) => r.name,
              cluster: false,
            }),
          ],
        }}
        textAlternative="visible"
      />
    );
    expect(screen.getByText(/Stores: 400 items shown/)).toBeTruthy();
    expect(screen.getByText("Highest 10")).toBeTruthy();
    // `<details>` works with NO JavaScript, which is what makes the server render real content.
    expect(screen.getByText("Show all 400 rows").closest("details")).toBeTruthy();
  });
});

describe("layer state", () => {
  it("reports the RENDERED count per layer, not the supplied one", async () => {
    // 15,000 clustered points render ~60 bubbles, and telling a reader "15,000" beside a map showing
    // 60 marks is a lie with a number in it.
    let captured: readonly { id: string; renderedCount: number }[] = [];
    function Probe() {
      const view = useMapView({ layers: [salesLayer(), branchLayer()] });
      captured = view.layers;
      return <DataMap view={view} />;
    }
    render(<Probe />);
    await flush();
    expect(captured.map((l) => [l.id, l.renderedCount])).toEqual([
      ["sales", 3],
      ["branches", 2],
    ]);
  });

  it("warns when two layers share an id — one string does five jobs", async () => {
    render(<Harness options={{ layers: [salesLayer(), { ...branchLayer(), id: "sales" }] }} />);
    await flush();
    expect(warn.mock.calls.flat().join(" ")).toContain("share the id");
  });
});

/* The shorthand is only legitimate while it is a SPELLING rather than a second channel: it must
 * produce the identical layer through the identical builder, and it must not rebuild that layer on
 * every render (the projection cache keys on the caller's data identities, and a fresh spec object
 * defeats it — the documented cause of a map that paints correctly and never reports idle). */
function ShorthandWithCamera() {
  const view = useMapView({ points: branchLayerSpec(), camera: { zoom: 7 } });
  return <DataMap view={view} />;
}

describe("the one-layer shorthand", () => {
  const SPEC = {
    id: "sales",
    label: "Sales",
    features: PROVINCES,
    rows: SALES,
    joinOn: { feature: "adm1", row: (row: Sale) => row.code },
    scale: { kind: "sequential" as const, value: (row: Sale) => row.amount },
  };

  it("renders the same layer `layers: [choroplethLayer(spec)]` does", async () => {
    let captured: readonly { id: string; kind: string; renderedCount: number }[] = [];
    function Probe() {
      const view = useMapView({ choropleth: SPEC });
      captured = view.layers;
      return <DataMap view={view} />;
    }
    render(<Probe />);
    await flush();
    expect(captured.map((l) => [l.id, l.kind, l.renderedCount])).toEqual([["sales", "choropleth", 3]]);
  });

  it("keeps ONE layer identity across re-renders when the spec is stable", async () => {
    const seen: unknown[] = [];
    function Probe() {
      const view = useMapView({ choropleth: SPEC });
      seen.push(view.internal.projections[0]);
      return <DataMap view={view} />;
    }
    const { rerender } = render(<Probe />);
    await flush();
    rerender(<Probe />);
    await flush();
    expect(new Set(seen).size).toBe(1);
  });

  it("carries the base options through — a shorthand is not a reduced hook", async () => {
    render(<ShorthandWithCamera />);
    await flush();
    expect(constructed.at(-1)?.options.zoom).toBe(7);
  });
});

describe("the composition", () => {
  it("draws a choropleth and an areas layer on ONE canvas", async () => {
    // The 29-of-38 row. Today you could not put a branch pin on top of a sales region at all.
    render(
      <Harness
        options={{
          layers: [salesLayer(), areasLayer({ id: "zones", label: "Delivery zones", features: PROVINCES }), branchLayer()],
        }}
        textAlternative="visible"
      />
    );
    await flush();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Sales (Regions)",
      "Delivery zones (Areas)",
      "Branches (Locations)",
    ]);
  });
});

describe("`onUnmatched`", () => {
  /**
   * The regression: `onUnmatched` used to be called by `joinRows`, which runs inside `useMapView`'s
   * projection memo — during RENDER. The documented usage is `onUnmatched: setUnmatched`, the keys
   * are a fresh array every join, so the setState never converged and React threw "Too many
   * re-renders" as soon as the story scrolled into view. Every layer here is written the way a caller
   * writes one — inline object literals — because that is what missed the projection cache on every
   * render and turned one report into an unbounded chain.
   */
  function UnmatchedHarness({ rows, onRender }: { rows: readonly Sale[]; onRender?: () => void }) {
    const [unmatched, setUnmatched] = React.useState<readonly string[]>([]);
    onRender?.();
    const view = useMapView({
      layers: [
        choroplethLayer<Sale>({
          id: "sales",
          label: "Sales",
          features: PROVINCES,
          rows,
          joinOn: { feature: "adm1", row: (row) => row.code },
          scale: { kind: "sequential", value: (row) => row.amount },
          onUnmatched: setUnmatched,
        }),
      ],
    });
    return (
      <>
        <DataMap view={view} aria-label="Sales" />
        <p data-testid="unmatched">{unmatched.join(", ") || "none"}</p>
      </>
    );
  }

  const WITH_TYPO: readonly Sale[] = [...SALES, { code: "Buriram", amount: 4 }, { code: "Buri Ram", amount: 4 }];

  it("reports the keys ONCE and settles, instead of re-rendering forever", async () => {
    const renders = vi.fn();
    render(<UnmatchedHarness rows={WITH_TYPO} onRender={renders} />);
    await flush();
    expect(screen.getByTestId("unmatched")).toHaveTextContent("Buriram, Buri Ram");
    // The point of the count: the old code did not merely re-report, it never stopped. A settled
    // component is a handful of renders, not fifty.
    expect(renders.mock.calls.length).toBeLessThan(10);
  });

  it("does not re-fire while the SET is unchanged, though the array is rebuilt every projection", async () => {
    const onUnmatched = vi.fn();
    const view = () => (
      <Harness
        aria-label="Sales"
        options={{
          layers: [
            choroplethLayer<Sale>({
              id: "sales",
              label: "Sales",
              features: PROVINCES,
              rows: WITH_TYPO,
              joinOn: { feature: "adm1", row: (row) => row.code },
              scale: { kind: "sequential", value: (row) => row.amount },
              onUnmatched,
            }),
          ],
        }}
      />
    );
    const { rerender } = render(view());
    await flush();
    rerender(view());
    await flush();
    expect(onUnmatched).toHaveBeenCalledTimes(1);
    expect(onUnmatched).toHaveBeenCalledWith(["Buriram", "Buri Ram"]);
  });

  it("tells a caller who FIXED their keys — an empty set is a change too", async () => {
    const { rerender } = render(<UnmatchedHarness rows={WITH_TYPO} />);
    await flush();
    expect(screen.getByTestId("unmatched")).toHaveTextContent("Buriram, Buri Ram");
    rerender(<UnmatchedHarness rows={SALES} />);
    await flush();
    // The old render-time call was gated on a non-empty list, so a corrected dataset left the caller
    // showing stale keys forever.
    expect(screen.getByTestId("unmatched")).toHaveTextContent("none");
  });

  it("stays silent when nothing is unmatched — that is not news", async () => {
    const onUnmatched = vi.fn();
    render(
      <Harness
        aria-label="Sales"
        options={{
          layers: [
            choroplethLayer<Sale>({
              id: "sales",
              label: "Sales",
              features: PROVINCES,
              rows: SALES,
              joinOn: { feature: "adm1", row: (row) => row.code },
              scale: { kind: "sequential", value: (row) => row.amount },
              onUnmatched,
            }),
          ],
        }}
      />
    );
    await flush();
    expect(onUnmatched).not.toHaveBeenCalled();
  });
});

describe("the hierarchy", () => {
  const LEVELS = [
    { key: "region", label: "Region" },
    { key: "province", label: "Province" },
  ] as const;

  const REGIONS: MapGeoJson = {
    type: "FeatureCollection",
    features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-N", name: "North" } }],
  };
  const PROVINCES_OF_NORTH: MapGeoJson = {
    type: "FeatureCollection",
    features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-50", name: "Chiang Mai" } }],
  };

  const hierarchyLayer = (load: (level: string, parentId?: string) => Promise<MapGeoJson>) =>
    choroplethLayer<Sale>({
      id: "sales",
      label: "Sales",
      features: { levels: LEVELS, load },
      rows: [
        { code: "TH-N", amount: 900 },
        { code: "TH-50", amount: 400 },
      ],
      joinOn: { feature: "adm1", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.amount },
    });

  it("FETCHES THE ROOT LEVEL, without being drilled into first", async () => {
    /* The whole moat was dead on this: `initialDrillState` starts at `"idle"`, so a load effect gated
     * on `status === "loading"` never asked for the first level. The map painted its basemap, reported
     * idle, rendered no legend and no rows, and swallowed every click — with nothing in the console,
     * because nothing was ever requested. */
    const load = vi.fn(async () => REGIONS);
    render(<Harness options={{ layers: [hierarchyLayer(load)] }} textAlternative="visible" />);
    await flush();
    expect(load).toHaveBeenCalledWith("region", undefined);
    expect(screen.getByRole("rowheader", { name: "North" })).toBeTruthy();
  });

  it("asks for the CHILD level with the clicked feature's id, and reports the settled trail", async () => {
    const load = vi.fn(async (level: string) => (level === "region" ? REGIONS : PROVINCES_OF_NORTH));
    const onDrill = vi.fn();
    let api: ReturnType<typeof useMapView> | undefined;
    function Probe() {
      const view = useMapView({ layers: [hierarchyLayer(load)], onDrill });
      api = view;
      return <DataMap view={view} textAlternative="visible" />;
    }
    render(<Probe />);
    await flush();

    await act(async () => {
      api?.drillInto({ layerId: "sales", featureId: "TH-N" });
    });
    await flush();

    expect(load).toHaveBeenCalledWith("province", "TH-N");
    // The label was captured AT CLICK TIME — the parent's collection may be evicted from the bounded
    // cache by the time the crumb renders, so nothing can look it up retroactively.
    expect(onDrill.mock.calls.at(-1)?.[0].at(-1)).toMatchObject({ level: "province", parentId: "TH-N", parentLabel: "North" });
    expect(screen.getByRole("rowheader", { name: "Chiang Mai" })).toBeTruthy();
  });

  it("does not drill past the deepest level", async () => {
    const load = vi.fn(async (level: string) => (level === "region" ? REGIONS : PROVINCES_OF_NORTH));
    let api: ReturnType<typeof useMapView> | undefined;
    function Probe() {
      const view = useMapView({ layers: [hierarchyLayer(load)] });
      api = view;
      return <DataMap view={view} />;
    }
    render(<Probe />);
    await flush();
    await act(async () => api?.drillInto({ layerId: "sales", featureId: "TH-N" }));
    await flush();
    // At the bottom a click must do NOTHING, rather than push a frame nothing can load.
    await act(async () => api?.drillInto({ layerId: "sales", featureId: "TH-50" }));
    await flush();
    expect(load.mock.calls.map((call) => call[0])).toEqual(["region", "province"]);
  });
});

/**
 * The OPENING FRAME — the once-per-mount fit, and the first tests in this file to reach
 * `status: "ready"` at all (nothing here drove `emit("load")` before, so the effect had no coverage).
 *
 * The container has to be sized BEFORE the load, not after: `fitBounds` refuses a 0×0 box and the
 * effect latches `framedRef` either way, so a late size means the fit never happens and every
 * assertion below reads an empty call list.
 */
/** jsdom reports 0×0 for everything, and `fitBounds` refuses a box it cannot measure. */
function sizeStage(map: (typeof constructed)[number]) {
  Object.defineProperties(map.getContainer(), {
    clientWidth: { value: 800, configurable: true },
    clientHeight: { value: 400, configurable: true },
  });
}

/** Mount, give the stage a box, and only THEN load — the effect latches `framedRef` whether or not
 *  the fit reached the engine, so a late size means it never happens at all. */
async function openFrame(options: UseMapViewOptions) {
  render(<Harness options={options} />);
  await flush();
  const map = constructed[0]!;
  sizeStage(map);
  await act(async () => map.emit("load"));
  await flush();
  return map;
}

describe("attribution", () => {
  const EMPTY_LAND = { type: "FeatureCollection", features: [] } as const;

  it("credits OSM while the ground is TILES, which no prop can turn off", () => {
    render(<Harness options={{ layers: [salesLayer()] }} />);
    expect(screen.getByText("© OpenStreetMap contributors")).toBeInTheDocument();
  });

  it("says NOTHING over the caller's own GeoJSON — the old default credited OSM for geometry it never touched", () => {
    render(<Harness options={{ layers: [salesLayer()] }} source={{ kind: "geojson", land: EMPTY_LAND }} />);
    expect(screen.queryByText(/OpenStreetMap/)).not.toBeInTheDocument();
  });

  it("prints the caller's own line, and joins it to the basemap's rather than replacing it", () => {
    render(<Harness options={{ layers: [salesLayer()] }} source={{ kind: "geojson", land: EMPTY_LAND }} attribution="© Jenosize" />);
    expect(screen.getByText("© Jenosize")).toBeInTheDocument();

    render(<Harness options={{ layers: [salesLayer()] }} attribution="© Jenosize" />);
    expect(screen.getByText("© OpenStreetMap contributors · © Jenosize")).toBeInTheDocument();
  });
});

describe("the opening frame", () => {
  const BOX = [99, 12, 102, 15] as const;
  // The choropleth fixture's polygons carry EMPTY rings, so a fit-to-data over it resolves no bounds
  // and returns before touching the engine. Anything asserting the data path uses the point layer.

  it("opens STATIC — the fit runs after load, so an arc would animate away from the Atlantic", async () => {
    const map = await openFrame({ layers: [branchLayer()], camera: { fit: "contain" } });
    const [call] = map.callsTo("fitBounds");
    expect(call!.args[1]).toMatchObject({ duration: 0, linear: true });
  });

  it("still flies when a caller asks it to", async () => {
    const map = await openFrame({ layers: [branchLayer()], camera: { fit: "contain", intro: "fly" } });
    const options = map.callsTo("fitBounds")[0]!.args[1] as Record<string, unknown>;
    expect("duration" in options).toBe(false);
    expect("linear" in options).toBe(false);
  });

  it("frames a PINNED bounds the same way — both opening branches, or the two diverge", async () => {
    const map = await openFrame({ layers: [salesLayer()], camera: { bounds: BOX, fit: "contain" } });
    expect(map.callsTo("fitBounds")[0]!.args[1]).toMatchObject({ duration: 0, linear: true });
  });

  it('does not fit AT ALL under `fit: "none"`', async () => {
    // A pinned literal camera is already framed, and a story with one is the only kind a pixel
    // baseline can hold. The intro must not reintroduce a move here.
    const map = await openFrame({ layers: [salesLayer()], camera: { center: [100.5, 13.7], zoom: 6, fit: "none" } });
    expect(map.callsTo("fitBounds")).toHaveLength(0);
    expect(map.callsTo("easeTo")).toHaveLength(0);
  });

  it("frames the CONSTRUCTOR, so the first painted frame is the map rather than the open sea", async () => {
    // The engine opens at `[0, 0]` zoom 1 unless told otherwise, and the correction cannot happen
    // before `load`. Measured in the browser: ~280ms of flat water, then a cut. `bounds` on the
    // constructor is the only channel early enough, and MapLibre lets it override center/zoom.
    render(<Harness options={{ layers: [branchLayer()], camera: { fit: "contain" } }} />);
    await flush();
    // The two branch fixtures, as a bbox. `center` stays the engine's `[0, 0]` fallback on purpose —
    // MapLibre documents `bounds` as overriding it, so there is nothing to clear.
    expect(constructed[0]!.options.bounds).toEqual([
      [98.9, 13.7],
      [100.5, 18.8],
    ]);
  });

  it('does NOT frame the constructor when the caller pinned a camera — that is what `fit: "none"` is for', async () => {
    render(<Harness options={{ layers: [branchLayer()], camera: { center: [100.5, 13.7], zoom: 6, fit: "none" } }} />);
    await flush();
    expect(constructed[0]!.options.bounds).toBeUndefined();
  });

  /* The hero's crop, as a regression. A page whose choropleth arrives from a `fetch` and whose points
   * are module constants renders ONCE with the points alone — and the old latch framed that and never
   * moved again, so the map opened on a bbox that was never the data's. */
  const HAT_YAI: readonly Branch[] = [{ id: "s1", name: "Hat Yai", lng: 100.47, lat: 7 }];
  const southLayer = () =>
    pointsLayer<Branch>({
      id: "south",
      label: "South",
      rows: HAT_YAI,
      key: (row) => row.id,
      position: (row) => [row.lng, row.lat],
      name: (row) => row.name,
      cluster: false,
    });

  it("REFRAMES when a second layer lands, so a late `fetch` is not framed out of the map", async () => {
    const { rerender } = render(<Harness options={{ layers: [branchLayer()], camera: { fit: "contain" } }} />);
    await flush();
    const map = constructed[0]!;
    sizeStage(map);
    await act(async () => map.emit("load"));
    await flush();
    expect(map.callsTo("fitBounds")[0]!.args[0]).toEqual([
      [98.9, 13.7],
      [100.5, 18.8],
    ]);

    rerender(<Harness options={{ layers: [branchLayer(), southLayer()], camera: { fit: "contain" } }} />);
    await flush();
    // The UNION, not the newcomer alone — and instant, because this is still the opening frame.
    const second = map.callsTo("fitBounds")[1]!;
    expect(second.args[0]).toEqual([
      [98.9, 7],
      [100.5, 18.8],
    ]);
    expect(second.args[1]).toMatchObject({ duration: 0, linear: true });
  });

  it("stops reframing the moment the READER touches the camera — a gesture carries an originalEvent", async () => {
    const { rerender } = render(<Harness options={{ layers: [branchLayer()], camera: { fit: "contain" } }} />);
    await flush();
    const map = constructed[0]!;
    sizeStage(map);
    await act(async () => map.emit("load"));
    await flush();
    expect(map.callsTo("fitBounds")).toHaveLength(1);

    await act(async () => map.emit("movestart", { originalEvent: new MouseEvent("mousedown") }));
    rerender(<Harness options={{ layers: [branchLayer(), southLayer()], camera: { fit: "contain" } }} />);
    await flush();
    expect(map.callsTo("fitBounds")).toHaveLength(1);
  });

  it("does NOT reframe when the same layers merely change what they draw — that is a drill or a scrub", async () => {
    const { rerender } = render(<Harness options={{ layers: [branchLayer()], camera: { fit: "contain" } }} />);
    await flush();
    const map = constructed[0]!;
    sizeStage(map);
    await act(async () => map.emit("load"));
    await flush();
    expect(map.callsTo("fitBounds")).toHaveLength(1);

    // Same id, different rows — which is exactly what a time frame does. The set of layers that have
    // rendered something has not GROWN, so the camera stays where it is.
    rerender(
      <Harness
        options={{
          layers: [
            pointsLayer<Branch>({
              id: "branches",
              label: "Branches",
              rows: HAT_YAI,
              key: (row) => row.id,
              position: (row) => [row.lng, row.lat],
              name: (row) => row.name,
              cluster: false,
            }),
          ],
          camera: { fit: "contain" },
        }}
      />
    );
    await flush();
    expect(map.callsTo("fitBounds")).toHaveLength(1);
  });

  it("leaves a READER-initiated fit animated, which is why the intro does not live inside fitTo", async () => {
    // What the crosshair and reset controls call. There the arc is doing real work — it says how far
    // the view moved — so `fitTo`'s default stays "fly" even when the map opened instantly.
    let api: ReturnType<typeof useMapView> | undefined;
    function Probe() {
      const view = useMapView({ layers: [branchLayer()], camera: { fit: "contain" } });
      api = view;
      return <DataMap view={view} />;
    }
    render(<Probe />);
    await flush();
    const map = constructed[0]!;
    sizeStage(map);
    await act(async () => map.emit("load"));
    await flush();
    expect(map.callsTo("fitBounds")[0]!.args[1]).toMatchObject({ duration: 0, linear: true });

    await act(async () => api?.fitTo("data"));
    const second = map.callsTo("fitBounds")[1]!.args[1] as Record<string, unknown>;
    expect("duration" in second).toBe(false);
    expect("linear" in second).toBe(false);
  });
});

/** Mount, size the stage and reach `ready`, handing back a LIVE api reader and the mock map. `api` is
 *  a function because the hook hands back a new result object per render and a captured one goes
 *  stale the moment the assertion is worth making. */
async function mountReady(options: UseMapViewOptions) {
  let live: ReturnType<typeof useMapView> | undefined;
  function Probe() {
    const view = useMapView(options);
    live = view;
    return <DataMap view={view} textAlternative="visible" />;
  }
  render(<Probe />);
  await flush();
  const map = constructed[0]!;
  sizeStage(map);
  await act(async () => map.emit("load"));
  await flush();
  return { api: () => live!, map };
}

/**
 * `reset` and `fitData` are two different questions — and they shipped as one call.
 *
 * The crosshair asks *"show me everything currently drawn"*; the reset button asks *"put it back"*.
 * Both were wired to `view.fitTo("data")`, so they coincided for exactly ONE configuration — a fitted
 * map sitting at its root level with no toggle touched — and everywhere else the reset control was a
 * duplicate wearing a different icon. Nothing existing could catch it: two controls calling one
 * method is not a type error, and no pixel baseline presses a button. These three tests are the
 * proof, one per thing `resetView` restores that a data fit cannot.
 */
describe("reset is not fit", () => {
  const HIERARCHY = [
    { key: "region", label: "Region" },
    { key: "province", label: "Province" },
  ] as const;
  /* Real `bbox`es, because `boundsOf` reads one when it is there and the polygons in this file carry
   * EMPTY rings — which is what makes the fit assertions below deterministic rather than absent. */
  const ROOT_BOX = [95, 5, 105, 20] as const;
  const CHILD_BOX = [98, 17, 100, 20] as const;
  const REGIONS: MapGeoJson = {
    type: "FeatureCollection",
    bbox: [...ROOT_BOX],
    features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-N", name: "North" } }],
  };
  const PROVINCES_OF_NORTH: MapGeoJson = {
    type: "FeatureCollection",
    bbox: [...CHILD_BOX],
    features: [{ type: "Feature", geometry: { type: "Polygon", coordinates: [] }, properties: { adm1: "TH-50", name: "Chiang Mai" } }],
  };
  const hierarchyLayer = () =>
    choroplethLayer<Sale>({
      id: "sales",
      label: "Sales",
      features: {
        levels: HIERARCHY,
        load: async (level: string) => (level === "region" ? REGIONS : PROVINCES_OF_NORTH),
      },
      rows: [
        { code: "TH-N", amount: 900 },
        { code: "TH-50", amount: 400 },
      ],
      joinOn: { feature: "adm1", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.amount },
    });

  it("returns a PINNED camera to where the map opened, where a data fit would move it elsewhere", async () => {
    // The sharpest case: under `fit: "none"` the opening frame is a literal camera, and no bbox fit
    // can reproduce it. Reset flies back to it; the crosshair fits the branches instead.
    const { api, map } = await mountReady({ layers: [branchLayer()], camera: { center: [100.5, 13.7], zoom: 6, fit: "none" } });

    await act(async () => api().resetView());
    expect(map.callsTo("flyTo").at(-1)!.args[0]).toMatchObject({ center: [100.5, 13.7], zoom: 6 });
    expect(map.callsTo("fitBounds")).toHaveLength(0);

    await act(async () => api().fitTo("data"));
    expect(map.callsTo("fitBounds")).toHaveLength(1);
  });

  it("unwinds the drill trail and frames the ROOT — not the level the reader asked to leave", async () => {
    const { api, map } = await mountReady({ layers: [hierarchyLayer()] });
    await act(async () => api().drillInto({ layerId: "sales", featureId: "TH-N" }));
    await flush();
    expect(api().drill.frames).toHaveLength(2);

    const before = map.callsTo("fitBounds").length;
    await act(async () => api().resetView());
    await flush();

    expect(api().drill.frames).toHaveLength(1);
    expect(screen.getByRole("rowheader", { name: "North" })).toBeTruthy();
    /* The deferral, stated as the only thing a reader can see: both halves run in one handler, where
     * `internal.projections` still holds the province — so a fit issued BESIDE the unwind rather than
     * after it frames `CHILD_BOX`, and this is the assertion that fails. */
    const fit = map.callsTo("fitBounds").slice(before).at(-1);
    expect(fit!.args[0]).toEqual([
      [ROOT_BOX[0], ROOT_BOX[1]],
      [ROOT_BOX[2], ROOT_BOX[3]],
    ]);
  });

  it('CONTAINS even when the map opened with `fit: "cover"` — a fit that crops is not a fit', async () => {
    /* The defect this pins, measured in the browser on the hero story: under `camera.fit: "cover"`
     * the crosshair inherited the opening frame's intent, so pressing *fit to data* left **25 of 90
     * markers entirely outside the frame**. `cover` fills the canvas and CROPS — a correct answer for
     * how a hero OPENS, and the wrong answer for a control whose name promises the whole extent.
     *
     * The two paths are distinguishable in the engine, which is what makes this assertable: contain is
     * `map.fitBounds`, cover is `cameraForBounds` ＋ a computed `easeTo` (MapLibre has no cover mode). */
    const { api, map } = await mountReady({ layers: [branchLayer()], camera: { fit: "cover" } });
    expect(map.callsTo("cameraForBounds")).toHaveLength(1); // the opening frame DID cover
    expect(map.callsTo("fitBounds")).toHaveLength(0);

    await act(async () => api().fitTo("data"));
    expect(map.callsTo("fitBounds")).toHaveLength(1); // …and the crosshair contains
    expect(map.callsTo("cameraForBounds")).toHaveLength(1); // no second cover
  });

  it("restores the COVER framing on reset — the intent travels to the control that means it", async () => {
    // The other half of the split: `cover` is not gone, it belongs to the two moves that genuinely
    // mean "the way it opened". Reset is one of them; the crosshair above is not.
    const { api, map } = await mountReady({ layers: [branchLayer()], camera: { fit: "cover" } });
    await act(async () => api().resetView());
    expect(map.callsTo("cameraForBounds")).toHaveLength(2);
    expect(map.callsTo("fitBounds")).toHaveLength(0);
  });

  it("drops the layer overrides a control wrote — visibility a data fit would silently keep", async () => {
    const { api } = await mountReady({ layers: [salesLayer(), branchLayer()] });
    await act(async () => api().setLayerVisible("branches", false));
    expect(api().layers.find((layer) => layer.id === "branches")!.visible).toBe(false);

    await act(async () => api().resetView());
    expect(api().layers.find((layer) => layer.id === "branches")!.visible).toBe(true);
  });
});

/** Every written class boundary in the key. A swatch is `aria-hidden` and carries no text, so this
 *  counts what a reader can actually READ — which is the whole difference between the two forms. */
const classLabels = () => [...screen.getByRole("group", { name: "Legend" }).querySelectorAll("span")].filter((span) => /\d/.test(span.textContent ?? ""));

/**
 * The legend's two questions, which shipped as one member.
 *
 * `legend="compact"` rendered the identical column and merely started it collapsed — so the union said
 * LAYOUT and did VISIBILITY, and a caller who wanted a smaller key on a small map got a hidden one.
 * These assertions pin the split: a layout is what a section draws, a collapse is what the shell does, and
 * each member of the union now has a behaviour no other member has (AGENTS §4).
 */
describe("the legend — layout and collapse are two questions", () => {
  const SPREAD: MapGeoJson = {
    type: "FeatureCollection",
    features: ["TH-10", "TH-20", "TH-30", "TH-40", "TH-50", "TH-60", "TH-83"].map((adm1) => ({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [] },
      properties: { adm1, name: adm1 },
    })),
  };
  // Six values, so the classes cannot collapse to two and "one row per class" is measurably more
  // than "two ends". TH-83 is again absent — the `no data` swatch rides both forms.
  const SPREAD_ROWS: readonly Sale[] = [100, 200, 300, 400, 500, 600].map((amount, i) => ({ code: SPREAD.features[i]!.properties!["adm1"] as string, amount }));

  const spreadLayer = (legend?: "auto" | "expanded" | "none") =>
    choroplethLayer<Sale>({
      id: "spread",
      label: "Spread",
      features: SPREAD,
      rows: SPREAD_ROWS,
      joinOn: { feature: "adm1", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.amount },
      ...(legend && { legend }),
    });

  it("draws one labelled row per class when `stacked`", () => {
    render(<Harness options={{ layers: [spreadLayer()] }} legend="stacked" />);
    expect(classLabels().length).toBeGreaterThan(2);
    expect(screen.getByRole("group", { name: "Legend" }).textContent).toContain("No data");
  });

  it("COMPACTS to a ramp strip with two ends — it does not merely hide the same column", () => {
    render(<Harness options={{ layers: [spreadLayer()] }} legend="compact" />);
    // Two, whatever the class count: the strip carries the classes, the text carries only the bounds.
    expect(classLabels()).toHaveLength(2);
    // Still READABLE at rest, which is the defect the old `compact` shipped. And `no data` survives
    // the compaction, because an unjoined region is not a class you can put at the end of a ramp.
    expect(screen.queryByRole("button", { name: /legend/i })).toBeNull();
    expect(screen.getByRole("group", { name: "Legend" }).textContent).toContain("No data");
  });

  it('renders NO toggle at `collapse: "none"`, whatever the layout', () => {
    // A control that cannot act is a control that lies, and collapsing is opt-in for the same reason
    // the default is `stacked`: R5 §F1's defect is a key that cannot be read at rest.
    for (const legend of ["stacked", "compact"] as const) {
      const { unmount } = render(<Harness options={{ layers: [spreadLayer()] }} legend={legend} />);
      expect(screen.queryByRole("button", { name: /legend/i })).toBeNull();
      unmount();
    }
  });

  it('COLLAPSES a `collapse: "closed"` legend behind a real keyboard-reachable button', async () => {
    render(<Harness options={{ layers: [spreadLayer()] }} legend={{ layout: "compact", collapse: "closed" }} />);
    const toggle = screen.getByRole("button", { name: "Show legend" });
    expect(classLabels()).toHaveLength(0);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      toggle.click();
    });
    // Opens into the layout it was GIVEN — the collapse does not pick a layout.
    expect(classLabels()).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Hide legend" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("SPELLS `stacked` + a collapse — the combination one union could not express", async () => {
    // The whole reason `collapsed` stopped being a member: it forced the compact layout on anyone
    // who wanted the key out of the way, and a layout and a collapse are independent questions.
    render(<Harness options={{ layers: [spreadLayer()] }} legend={{ layout: "stacked", collapse: "closed" }} />);
    expect(classLabels()).toHaveLength(0);

    await act(async () => {
      screen.getByRole("button", { name: "Show legend" }).click();
    });
    // The FULL column, not the strip — more than the two ends a compact section would write.
    expect(classLabels().length).toBeGreaterThan(2);
  });

  it('starts OPEN at `collapse: "open"`, and still offers the toggle', async () => {
    // The third answer the boolean spelling cannot give: collapsible, but readable to begin with.
    render(<Harness options={{ layers: [spreadLayer()] }} legend={{ layout: "compact", collapse: "open" }} />);
    expect(classLabels()).toHaveLength(2);

    const toggle = screen.getByRole("button", { name: "Hide legend" });
    await act(async () => {
      toggle.click();
    });
    expect(classLabels()).toHaveLength(0);
  });

  it('lets a layer\'s own `legend: "expanded"` keep its full rows inside a compact stack', () => {
    // The member that shipped doing NOTHING: the component only ever tested for `\"none\"`, so
    // `\"expanded\"` and `\"auto\"` were two spellings of one behaviour.
    const { rerender } = render(<Harness options={{ layers: [spreadLayer()] }} legend="compact" />);
    const compact = classLabels().length;

    rerender(<Harness options={{ layers: [spreadLayer("expanded")] }} legend="compact" />);
    expect(classLabels().length).toBeGreaterThan(compact);
  });

  it("RESETS the collapse when the setting changes, instead of holding a decision about the old one", async () => {
    // Caught in the browser, not by a test: switching the playground's control to a collapsed legend
    // left the key OPEN with a chevron pointing up, because the collapse's initial state had been decided
    // at mount and a prop change never reached it.
    const { rerender } = render(<Harness options={{ layers: [spreadLayer()] }} legend="stacked" />);
    expect(classLabels().length).toBeGreaterThan(2);

    rerender(<Harness options={{ layers: [spreadLayer()] }} legend={{ collapse: "closed" }} />);
    expect(classLabels()).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Show legend" })).toBeTruthy();

    // And back the other way: a legend that cannot collapse is never left collapsed.
    rerender(<Harness options={{ layers: [spreadLayer()] }} legend="compact" />);
    expect(classLabels()).toHaveLength(2);
  });

  it("renders no legend at all at `none`, and none for a layer that opted out", () => {
    const { rerender } = render(<Harness options={{ layers: [spreadLayer()] }} legend="none" />);
    expect(screen.queryByRole("group", { name: "Legend" })).toBeNull();

    rerender(<Harness options={{ layers: [spreadLayer("none")] }} legend="stacked" />);
    expect(screen.queryByRole("group", { name: "Legend" })).toBeNull();
  });
});

/**
 * The chrome that was DECLARED and never drawn.
 *
 * Four capabilities shipped as type members, label strings and documentation rows with no rendering
 * behind them: `fullscreen`, `scale`, the time transport, and the popup's own close button. A member
 * of a union nothing reads is not a smaller feature, it is a claim the component does not keep — and
 * none of them could fail a gate, because a type checks and a label is just a string.
 */
describe("the chrome that was declared and never drawn", () => {
  it("draws a full-screen control that presents the ROOT, so the legend goes with it", async () => {
    const request = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true });
    HTMLElement.prototype.requestFullscreen = request;

    render(<Harness options={{ layers: [branchLayer()] }} controls={["fullscreen"]} />);
    await flush();
    const button = screen.getByRole("button", { name: "Full screen" });
    await act(async () => button.click());

    // The ROOT, not the canvas: the legend, the breadcrumb, the popup and the time bar are all its
    // children, and presenting the canvas alone would blank every one of them.
    const root = document.querySelector("[class*='rounded-xl']");
    expect(request.mock.instances[0]).toBe(root);
  });

  it("draws a scale bar whose distance is a ROUND number, and reads it off the latitude", async () => {
    render(<Harness options={{ layers: [branchLayer()] }} controls={["scale"]} />);
    await flush();
    // A bar reading "1.37 km" is a bar nobody can lay against anything: the DISTANCE is picked from
    // the 1/2/5 ladder and the pixel width follows from it.
    expect(niceDistance(1370)).toBe(1000);
    expect(niceDistance(4900)).toBe(2000);
    // …and Mercator's cosine is the whole reason it cannot be a constant: the same zoom covers far
    // less ground near the pole, so a bar that ignored latitude would read ~40% long in Scandinavia.
    expect(metresPerPixel(4, 60)).toBeLessThan(metresPerPixel(4, 0));
    expect(screen.getByLabelText("Scale")).toBeInTheDocument();
  });

  it("draws the time transport itself — every caller used to hand-build one", async () => {
    const frames = [
      { key: "2023-01", label: "Jan 2023" },
      { key: "2023-02", label: "Feb 2023" },
    ];
    render(<Harness options={{ layers: [branchLayer()], time: { frames } }} />);
    await flush();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Time frame" })).toBeInTheDocument();
    expect(screen.getByText("Jan 2023")).toBeInTheDocument();
  });

  it("drops the play button when playback is off — a control that cannot play is worse than none", async () => {
    const frames = [{ key: "a", label: "A" }];
    render(<Harness options={{ layers: [branchLayer()], time: { frames, playback: false } }} />);
    await flush();
    expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
    expect(screen.getByRole("slider", { name: "Time frame" })).toBeInTheDocument();
  });

  it('draws no transport at all without `time`, and none under `time="none"`', async () => {
    render(<Harness options={{ layers: [branchLayer()] }} />);
    await flush();
    expect(screen.queryByRole("slider", { name: "Time frame" })).toBeNull();

    render(<Harness options={{ layers: [branchLayer()], time: { frames: [{ key: "a", label: "A" }] } }} transport="none" />);
    await flush();
    expect(screen.queryByRole("slider", { name: "Time frame" })).toBeNull();
  });
});

/**
 * The readout — the single most-shipped piece of chrome in every surveyed gallery, and the one this
 * component did not have. Hovering changed an outline and the cursor; the name and the value were
 * reachable only by clicking, and only if the caller had written a `renderPopup`.
 */
/** Point at Bangkok. The mock returns whatever `hits` holds, which is how a hit test is simulated
 *  with no engine present. */
async function hover(map: (typeof constructed)[number], id = "jz-data-sales-fill") {
  map.hits = [{ id: "TH-10", properties: { adm1: "TH-10" }, layer: { id } }];
  const canvas = document.querySelector("[role='region']")!;
  await act(async () => {
    canvas.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 40, clientY: 30 }));
  });
}

describe("naming what the reader is pointing at", () => {
  it("names the region and prints its formatted value, with no `renderTooltip` anywhere", async () => {
    render(<Harness options={{ layers: [salesLayer()] }} />);
    await flush();
    const map = constructed[0]!;
    await act(async () => map.emit("load"));
    await hover(map);

    const tip = document.querySelector("[data-map-tooltip]")!;
    // Both halves derived from the SAME sources the rest of the map reads — `nameByKey` (which the
    // breadcrumb and the accessible table use) and the scale's own formatter (which the legend uses),
    // so the tooltip cannot disagree with the map it is describing.
    expect(tip).toHaveTextContent("Bangkok");
    expect(tip).toHaveTextContent("900");
  });

  it("opens a popup with a VISIBLE close, where the default body used to be nothing at all", async () => {
    render(<Harness options={{ layers: [salesLayer()] }} />);
    await flush();
    const map = constructed[0]!;
    await act(async () => map.emit("load"));
    map.hits = [{ id: "TH-10", properties: { adm1: "TH-10" }, layer: { id: "jz-data-sales-fill" } }];
    const canvas = document.querySelector("[role='region']")!;
    await act(async () => {
      canvas.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 40, clientY: 30 }));
    });

    const dialog = screen.getByRole("dialog", { name: "Bangkok" });
    expect(dialog).toHaveTextContent("900");
    // It used to be an `sr-only` "×": a sighted mouse user had a card and no way to shut it.
    expect(within(dialog).getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
