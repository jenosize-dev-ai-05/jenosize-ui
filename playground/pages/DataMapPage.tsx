import * as React from "react";

import {
  Avatar,
  Badge,
  Button,
  Card,
  DataMap,
  Table,
  areasLayer,
  choroplethLayer,
  heatmapLayer,
  linesLayer,
  pointsLayer,
  rasterLayer,
  useMapView,
  useTable,
} from "../../src";
import { ClusterBubble, MapMarker } from "../../src/components/data-map/markers";
/* The catalogue is a subpath in the shipped package; from inside the repo the playground reaches it
 * the same way the library's own chrome does. */
import { MAP_DIVERGING_SCALES, MAP_HEAT_SCALE, MAP_SEQUENTIAL_SCALES, MAP_TONE_COLORS } from "../../src/components/data-map/style-colors.generated";
import { StoreIcon } from "../../src/components/icons/core";
import { cn } from "../../src/lib/cn";
import { withBase } from "../base";
import { type Ground, type GroundExtract, groundSource, loadGround } from "../fixtures/ground";
import { censusRows, deliveryZones, fleetTraces, monthFrames, monthlySales, thaiStores, warehouseBins, warehouseCorners } from "../fixtures/map-demo";
import {
  TH_ALL_CODES,
  TH_DISTRICT_CODES,
  TH_DRILL_LEVELS,
  TH_PROVINCE_CODES,
  TH_REGION_CODES,
  TH_SUBDISTRICT_CODES,
  loadAllProvinces,
  loadThailandLevel,
  thaiSales,
} from "../fixtures/thailand";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { MapStage } from "../ui/MapStage";
import { PageHeader } from "../ui/PageHeader";
import { StaticMap } from "../ui/StaticMap";
import { StoryPlayground } from "../ui/StoryPlayground";
import { useResolvedMode } from "../ui/useThemeTokens";

import type {
  MapControl,
  MapGeoJson,
  MapLegendDisplay,
  MapLegendCollapse,
  MapLegendLayout,
  MapMarkerShape,
  MapOpacity,
  MapTextAlternative,
  MapTileSource,
  MapTone,
} from "../../src";
import type { CensusRow, Store, Trace } from "../fixtures/map-demo";
import type { ThaiSalesRow } from "../fixtures/thailand";

/* ─────────────────────────────────────────────────────────────────────────────
 * Shared demo wiring.
 *
 * **Every map on this page is deterministic and offline.** The geometry is the committed collection
 * under `playground/public/geo`; every row is generated from a seeded hash in
 * `playground/fixtures/map-demo.ts`. Nothing reaches a third party, which is what lets `pnpm dev`
 * work on a plane and what stops the 130 pixel baselines depending on somebody's tile server.
 *
 * The one exception is the "Choosing a ground" block, which loads live OpenFreeMap tiles on a press
 * and is therefore outside the gate. It sits SECOND on the page rather than last: the deterministic
 * fixture is what keeps the baselines stable, and it also hid the component's default ground from
 * anyone who read the page top to bottom.
 *
 * **Every story below the collapse is wrapped in `<MapStage>`.** That is a demo device, not a library
 * feature (see `playground/ui/MapStage.tsx`): a browser holds ~16 WebGL contexts and this page would
 * otherwise want fourteen. It never appears in a shown snippet, which is why each wrapped story
 * hand-authors its `code=`.
 * ───────────────────────────────────────────────────────────────────────────── */

/**
 * Geometry, fetched once for the whole page.
 *
 * `"provinces"` concatenates the six per-region files into one 77-feature collection — the fixture is
 * split per PARENT because that is what a drill-down's `load(level, parentId)` asks for, and a story
 * that wants a whole country at once has to join them, which is what a caller shipping a
 * single-level map does anyway.
 *
 * Held in a hook rather than a module const because it is a `fetch`, and the page must paint first.
 */
const GEO_CACHE = new Map<string, Promise<MapGeoJson>>();

/** One fetch per level for the whole page, shared. `loadAllProvinces` is six requests, and the ground
 *  below now wants the province plate in EVERY story — eleven of them, each mounting and unmounting on
 *  scroll. Caching the PROMISE rather than the result is what makes a story that mounts mid-flight
 *  join the request already in the air instead of starting a seventh. The drill's own `load` is
 *  deliberately uncached (see the fixture's header); this is the page's basemap, which is a different
 *  thing and is fetched once. */
function sharedGeo(what: "regions" | "provinces"): Promise<MapGeoJson> {
  const hit = GEO_CACHE.get(what);
  if (hit) return hit;
  const promise = what === "regions" ? loadThailandLevel("region") : loadAllProvinces();
  GEO_CACHE.set(what, promise);
  return promise;
}

function useThaiGeo(what: "regions" | "provinces"): MapGeoJson | undefined {
  const [geo, setGeo] = React.useState<MapGeoJson | undefined>(undefined);
  React.useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const data = await sharedGeo(what);
        if (live) setGeo(data);
      } catch {
        // A failed fixture leaves the stories showing their posters, which is a legible degradation
        // rather than a crash — and the poster is drawn from the same fixture, so there is nothing
        // to draw either way.
      }
    })();
    return () => {
      live = false;
    };
  }, [what]);
  return geo;
}

/**
 * The ground every story draws on — a real cartographic plate, cut from Natural Earth.
 *
 * **What this replaces, and why it was the page's biggest defect.** `MapTileSource`'s `geojson`
 * member takes six strata (land · water · rivers · boundaries · borders · places) and this page used
 * to pass two: one Thai landmass and one province outline. So thirteen of fourteen maps rendered a
 * silhouette floating on a flat blue rectangle — no neighbours, no coast, no lakes, no place names,
 * nothing to orient against. That is not a small country on a big canvas; it is the absence of a
 * basemap, and `_research/R5-visual-audit.md` §A measured it as ~84% empty canvas.
 *
 * The two strata that used to be "deliberately absent" both now ship, and the reasons they were
 * absent are both retired:
 *
 * - **`water`/`rivers`** — the Thai fixture is administrative geometry with no hydrography in it, and
 *   inventing some would have been a lie. Natural Earth HAS it, so nothing is invented.
 * - **`places`** — labels were the one thing that could not stay offline, because MapLibre fetches
 *   its SDF atlases from `GLYPHS_URL`. `pnpm gen:map-fonts` now vendors twelve ranges under
 *   `playground/public/fonts/`, and `MapTileSource.glyphs` points every story at them — so the page
 *   has labels AND makes no third-party request, which the pixel gate depends on.
 *
 * The extract is per FRAME rather than per story: a Thailand story and a Bangkok story want the same
 * neighbours at different zooms, and cutting one collection twice would ship it twice.
 */
function useGround(extract: GroundExtract) {
  const [ground, setGround] = React.useState<Ground | undefined>(undefined);
  React.useEffect(() => {
    let live = true;
    void loadGround(extract).then(
      (data) => {
        if (live) setGround(data);
      },
      () => {
        // A failed fixture leaves the story on its empty plate — a legible degradation rather than a
        // crash, and the poster beside it is drawn from the same data either way.
      }
    );
    return () => {
      live = false;
    };
  }, [extract]);
  return ground;
}

/**
 * A story's `source`, plus the control that switches it to live vector tiles.
 *
 * **Both grounds, on every story.** The offline plate is the default and is what the pixel gate sees;
 * `live` swaps in OpenFreeMap's vector tiles — real roads, landcover and POI-free labels — which is
 * the thing a reader actually wants to check before adopting the component. It used to exist once, on
 * one block, behind a button; now it is one segmented control per story, because "does my design
 * system's cartography work over real tiles" is a question about every story, not about one.
 *
 * The glyph atlas stays LOCAL in both modes: the tiles are the only thing that reaches the network,
 * so the text is byte-identical across the switch and a theme flip cannot diverge between them.
 */
const LOCAL_GLYPHS = withBase("/fonts/{fontstack}/{range}.pbf");

function useStoryGround(extract: GroundExtract, options: { readonly graticule?: "none" | "coarse" | "fine" } = {}) {
  const ground = useGround(extract);
  const [mode, setMode] = React.useState<"offline" | "live">("offline");
  const source = React.useMemo<MapTileSource>(
    () =>
      mode === "live"
        ? { kind: "tilejson", url: "https://tiles.openfreemap.org/planet", glyphs: LOCAL_GLYPHS }
        : { ...groundSource(ground, options), glyphs: LOCAL_GLYPHS },
    // `options` is written inline at every call site, so it is a new object per render and cannot be
    // a dependency — the graticule is the only field and it is a string.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ground, mode, options.graticule]
  );
  const control = (
    <SegmentedControl
      aria-label="Ground"
      value={mode}
      onChange={setMode}
      options={[
        { value: "offline" as const, label: "Vector plate" },
        { value: "live" as const, label: "Live tiles" },
      ]}
    />
  );
  return { source, control };
}

/**
 * A story's map plus its ground switch, laid out the same way every time.
 *
 * The control sits BELOW the canvas rather than inside the overlay chrome: it is a property of the
 * demo, not of the component, and putting a page control inside the map's own chrome would teach the
 * wrong thing about where `source` lives.
 */
function StoryGround({ control, children }: { control: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-2">
      {children}
      <div className="flex items-center justify-end">{control}</div>
    </div>
  );
}

/**
 * Thailand's bounding box, as a PINNED camera.
 *
 * A literal bbox rather than a literal center/zoom: a pinned zoom is a promise about the canvas's
 * aspect ratio that no story can keep — `zoom: 4.6` framed the country at one stage size and cut its
 * southern clusters off at another, which is what shipped. A bbox is just as deterministic (which is
 * what the pixel gate needs) and is framed by construction.
 */
const TH_BOUNDS = [97.3, 5.6, 105.7, 20.5] as const;

const PROVINCE_SALES = thaiSales(TH_PROVINCE_CODES);
const ALL_SALES = thaiSales(TH_ALL_CODES);
const STORES = thaiStores(12_000);
const CENSUS = censusRows(TH_PROVINCE_CODES);
const FRAMES = monthFrames(36);
const MONTHLY = monthlySales(TH_PROVINCE_CODES, FRAMES);
const TRACES = fleetTraces();
const ZONES = deliveryZones();
const BINS = warehouseBins();

const thb = new Intl.NumberFormat("en-US", { style: "currency", currency: "THB", maximumFractionDigits: 0, notation: "compact" });

/**
 * A poster's CLASSES, cut from the SAME rows the map bins — so the still and the canvas cannot
 * disagree about which province is dark. Five classes by quantile, exactly as the default does.
 *
 * Bands, not colours: which class a value falls in is a fact about the data and does not change with
 * the theme, while the ink does. `StaticMap` resolves the ink off its own element, which is what makes
 * a poster correct inside `ExampleBlock`'s dark preview as well as under the app's own toggle. It
 * returned resolved LIGHT colours before, and since `captureBeyondViewport` does not scroll, that put
 * light-mode ink in twelve of the thirteen maps of the page's dark baseline.
 */
function posterBands(rows: readonly { readonly code: string; readonly baht: number }[], classes = 5): ReadonlyMap<string, number> {
  /* Sorted by insertion rather than `Array#sort`: `toSorted` is past this project's `lib` target, and
   * `.sort()` on a mapped copy still trips `unicorn/no-array-sort`. Five classes over 77 rows — the
   * cost is not worth an escape hatch. */
  const values: number[] = [];
  for (const row of rows) {
    let i = values.length;
    while (i > 0 && (values[i - 1] ?? 0) > row.baht) i--;
    values.splice(i, 0, row.baht);
  }
  const edges = Array.from({ length: classes + 1 }, (_, i) => values[Math.min(values.length - 1, Math.floor((values.length - 1) * (i / classes)))] ?? 0);
  const bandOf = (value: number): number => {
    for (let i = classes - 1; i >= 0; i--) if (value >= (edges[i] ?? 0)) return i;
    return 0;
  };
  return new Map(rows.map((row) => [row.code, bandOf(row.baht)]));
}

const SALES_POSTER = posterBands(PROVINCE_SALES);

const HELLO_CODE = `import { DataMap, useMapView } from "jenosize-ui";

// Your rows. The package ships no geometry and needs no key.
const rows = [
  { id: "s1", name: "Silom", lng: 100.534, lat: 13.728 },
  { id: "s2", name: "Nimman", lng: 98.967, lat: 18.796 },
];

const view = useMapView({
  points: { id: "stores", label: "Stores", rows, key: (row) => row.id, position: (row) => [row.lng, row.lat] },
});

<DataMap view={view} className="h-96" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * 0 · the kitchen sink
 * ═══════════════════════════════════════════════════════════════════════════ */

const MARKER_SHAPES: readonly MapMarkerShape[] = ["pin", "dot", "ring", "teardrop", "label"];
const OPACITIES: readonly MapOpacity[] = ["full", "strong", "medium", "faint"];

/** The kitchen sink's choropleth, per scale kind. A function with a switch rather than a nested
 *  ternary — three quite different layers, and the ternary chain hid which fields each one has. */
function kitchenChoropleth(kind: "sequential" | "diverging" | "categorical", geo: MapGeoJson | undefined, opacity: MapOpacity) {
  switch (kind) {
    case "categorical": {
      return choroplethLayer<CensusRow>({
        id: "regions",
        label: "Winner",
        features: geo ?? EMPTY,
        rows: CENSUS,
        joinOn: { feature: "code", row: (row) => row.code },
        opacity,
        scale: {
          kind: "categorical",
          value: (row) => row.winner,
          categories: [
            { value: "green", label: "Green", tone: "success" },
            { value: "blue", label: "Blue", tone: "info" },
            { value: "orange", label: "Orange", tone: "warning" },
          ],
        },
      });
    }
    case "diverging": {
      return choroplethLayer<CensusRow>({
        id: "regions",
        label: "Year-on-year change",
        features: geo ?? EMPTY,
        rows: CENSUS,
        joinOn: { feature: "code", row: (row) => row.code },
        opacity,
        scale: { kind: "diverging", value: (row) => row.changePct, center: 0, ramp: "error-success", formatValue: (v) => `${v.toFixed(0)}%` },
      });
    }
    case "sequential": {
      return choroplethLayer<ThaiSalesRow>({
        id: "regions",
        label: "Sales by province",
        features: geo ?? EMPTY,
        rows: PROVINCE_SALES,
        joinOn: { feature: "code", row: (row) => row.code },
        opacity,
        scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile", formatValue: (v) => thb.format(v) },
      });
    }
  }
}

function KitchenSink({ geo }: { geo: MapGeoJson | undefined }) {
  const [showPoints, setShowPoints] = React.useState(true);
  const [marker, setMarker] = React.useState<MapMarkerShape>("pin");
  const [opacity, setOpacity] = React.useState<MapOpacity>("full");
  const [legendLayout, setLegendLayout] = React.useState<MapLegendLayout | "none">("stacked");
  const [legendCollapse, setLegendCollapse] = React.useState<MapLegendCollapse>("none");
  // ONE value feeds both the preview and the shown code, so the two cannot drift (AGENTS §9 rule b).
  const legend = legendValue(legendLayout, legendCollapse);
  const [scaleKind, setScaleKind] = React.useState<"sequential" | "diverging" | "categorical">("sequential");
  /* The remaining `<DataMap>` props, so the kitchen sink is actually one. It had a control for two of
   * eleven — `legend` and, indirectly, `source` — which meant "every axis on a knob" was a claim about
   * the LAYERS rather than about the component. */
  const [chrome, setChrome] = React.useState<readonly MapControl[]>(["zoom", "reset", "fitData", "layers"]);
  const [transport, setTransport] = React.useState<"bar" | "none">("bar");
  const [textAlternative, setTextAlternative] = React.useState<MapTextAlternative>("sr-only");
  const [gestures, setGestures] = React.useState<"cooperative" | "direct">("cooperative");
  const [attribution, setAttribution] = React.useState("");
  const { source, control: groundControl } = useStoryGround("southeast-asia");

  const layers = React.useMemo(() => {
    const choropleth = kitchenChoropleth(scaleKind, geo, opacity);

    const points = pointsLayer<Store>({
      id: "stores",
      label: "Stores",
      rows: STORES.slice(0, 120),
      key: (row) => row.storeId,
      position: (row) => [row.lng, row.lat],
      name: (row) => row.name,
      marker,
      tone: (row) => (row.status === "closing" ? "error" : row.status === "refit" ? "warning" : "success"),
      toneLabels: { error: "Closing", warning: "Refit", success: "Open" },
      cluster: { radius: 56 },
      renderPopup: (row) => <PopupBody title={row.name} value={thb.format(row.revenue)} />,
    });

    return showPoints ? ([choropleth, points] as const) : ([choropleth] as const);
  }, [geo, marker, opacity, scaleKind, showPoints]);

  const view = useMapView({ layers: layers as unknown as [(typeof layers)[0], ...(typeof layers)[number][]], camera: { fit: "contain" } });

  return (
    <StoryGround control={groundControl}>
      <StoryPlayground
        title="Playground"
        description="Every axis on a knob: the scale kind, a second layer, the marker vocabulary, per-layer opacity and the legend stack. This is the one map on the page that mounts eagerly."
        layout="stack"
        bareStage
        preview={
          <DataMap
            view={view}
            source={source}
            legend={legend}
            controls={chrome}
            transport={transport}
            textAlternative={textAlternative}
            gestures={gestures}
            attribution={attribution || undefined}
            className="h-[26rem]"
            aria-label="Sales by province, with the store network on top"
          />
        }
        controls={
          <>
            <Field label="Scale">
              <SegmentedControl
                value={scaleKind}
                onChange={setScaleKind}
                options={[
                  { value: "sequential", label: "Sequential" },
                  { value: "diverging", label: "Diverging" },
                  { value: "categorical", label: "Categorical" },
                ]}
              />
            </Field>
            <ControlToggle label="Second layer (stores)" checked={showPoints} onChange={setShowPoints} />
            <ControlSelect label="Marker" value={marker} onChange={setMarker} options={MARKER_SHAPES.map((value) => ({ value, label: value }))} />
            <ControlSelect label="Region opacity" value={opacity} onChange={setOpacity} options={OPACITIES.map((value) => ({ value, label: value }))} />
            <ControlSelect
              label="Legend layout"
              value={legendLayout}
              onChange={setLegendLayout}
              hint="stacked = a row per class · compact = one ramp strip, two ends"
              options={[
                { value: "stacked", label: "stacked" },
                { value: "compact", label: "compact" },
                { value: "none", label: "none" },
              ]}
            />
            <ControlSelect
              label="Chrome"
              value={chrome.join(",")}
              onChange={(next) => setChrome(next.split(",").filter(Boolean) as MapControl[])}
              hint="Which controls mount. `scale` draws a distance bar; `fullscreen` presents the map's ROOT, so the legend travels with it."
              options={[
                { value: "zoom,reset,fitData,layers", label: "zoom · reset · fit · layers" },
                { value: "zoom,fitData,scale,fullscreen", label: "zoom · fit · scale · fullscreen" },
                { value: "zoom", label: "zoom only" },
                { value: "", label: "none" },
              ]}
            />
            <ControlSelect
              label="Text alternative"
              value={textAlternative}
              onChange={setTextAlternative}
              hint="The DOM projection of every layer. `responsive` is sr-only on a mouse and visible below the breakpoint."
              options={[
                { value: "sr-only", label: "sr-only" },
                { value: "visible", label: "visible" },
                { value: "responsive", label: "responsive" },
                { value: "none", label: "none" },
              ]}
            />
            <ControlSelect
              label="Gestures"
              value={gestures}
              onChange={setGestures}
              hint="`cooperative` leaves the page scroll alone unless ⌘/Ctrl is held. `direct` takes every gesture."
              options={[
                { value: "cooperative", label: "cooperative" },
                { value: "direct", label: "direct" },
              ]}
            />
            <ControlSelect
              label="Transport"
              value={transport}
              onChange={setTransport}
              hint="Only draws when `useMapView({ time })` is configured — this map has no frames, so it shows nothing either way."
              options={[
                { value: "bar", label: "bar" },
                { value: "none", label: "none" },
              ]}
            />
            <ControlToggle
              label="Credit your own data"
              checked={attribution !== ""}
              // `attribution` is YOUR credit line. The basemap's own is separate and cannot be turned
              // off — a tile ground always prints OSM/ODbL, because that one is legally required.
              onChange={(on) => setAttribution(on ? "Sales data © Jenosize" : "")}
            />
            <ControlSelect
              label="Legend collapse"
              value={legendCollapse}
              onChange={setLegendCollapse}
              disabled={legendLayout === "none"}
              hint={legendLayout === "none" ? "There is no legend to collapse." : "A separate axis: any layout can carry a toggle."}
              options={[
                { value: "none", label: "none" },
                { value: "open", label: "open" },
                { value: "closed", label: "closed" },
              ]}
            />
          </>
        }
        footer={
          <CodeBlock code={kitchenSinkCode({ showPoints, marker, opacity, legend, scaleKind, chrome, transport, textAlternative, gestures, attribution })} />
        }
      />
    </StoryGround>
  );
}

const EMPTY: MapGeoJson = { type: "FeatureCollection", features: [] };
/**
 * **Where the data comes from — the line every snippet on this page used to leave out.**
 *
 * `features` is the caller's GeoJSON and `rows` are the caller's own domain objects: this package
 * ships NEITHER and fetches nothing, so a snippet that opens with a bare `provinces` teaches the
 * reader that geometry arrives from somewhere the library knows about. It does not. AGENTS §9 rule
 * (a) says a shown snippet may reference only symbols the reader can see; a page-local const the
 * reader cannot see is exactly the case it names.
 *
 * Shared where the shape is shared and bespoke where it is not: a 12,000-row network is honestly a
 * `fetch`, a two-row join is honestly a literal, and pretending either is the other is a different
 * lie.
 */
const GEO_IMPORT = `
// The geometry is YOURS — this package ships none. Any GeoJSON FeatureCollection works.
import provinces from "./geo/th-provinces.json";   // 77 features, each with \`properties.code\`

`;

/** 12,000 points is a fetch, not a literal — writing it as one would misstate the whole story. */
const STORE_FETCH = (fields: string) => `
// Your rows, from your API. The library never fetches for you.
const stores = await (await fetch("/api/stores")).json();   // 12,000 × ${fields}

`;

/**
 * **Every sample row in this page's snippets is SERIALIZED FROM THE FIXTURE THE PREVIEW RENDERS.**
 *
 * AGENTS §9 rule (b): shown code must be built from the SAME config the preview draws from, so the
 * two cannot drift. Hand-written sample rows drift the moment anyone looks, and this page proved it
 * three ways at once — it shipped `{ storeId: "s1", name: "Silom", … }` beside a preview drawing
 * `Store 00001` at a seeded coordinate; it showed a `rows` literal holding only `code`/`baht`
 * beside a `scale` reading `row.winner`, a field that literal does not have; and its route snippet
 * declared `status: "on-time"`, a member the `Trace` union has never had, so the `tone` map printed
 * directly beneath it could not have fired on any row. `snippet:check` cannot see any of that: it
 * proves rule (a) — that a snippet names no symbol the reader cannot see — and a wrong literal is
 * a symbol the reader CAN see. Serialising is the only thing that holds rule (b).
 *
 * What is elided, and why the result is still faithful: a snippet takes the FIRST few rows and
 * closes the array with a `// …N more` tail (a 120-row literal is not something a reader wants),
 * and coordinates print at four decimals — ~11 m, a coordinate's ordinary display precision and
 * finer than a pixel on any camera this page opens. Everything that carries MEANING is the real
 * value: the ids, the names, the codes, and above all the status members the `tone` and `scale`
 * callbacks beside them key on.
 */
const COUNT_FMT = new Intl.NumberFormat("en-US");

/** `8_400_000` — the numeric-separator grouping the hand-written literals used, kept so the
 *  serialized ones read identically. */
function big(value: number): string {
  return String(Math.round(value)).replaceAll(/\B(?=(\d{3})+$)/g, "_");
}

/** Four decimals ≈ 11 m. See the note above. */
function deg(value: number): string {
  return String(Number(value.toFixed(4)));
}

/** A member of a serialized array literal: the object source, plus the trailing note some snippets
 *  hang off it. `note` is a separate field rather than part of `value` because the comma goes
 *  BETWEEN them — appended to the whole string it lands inside the comment, where it is not a
 *  separator at all and the next line is silently a syntax error. */
interface LiteralMember {
  readonly value: string;
  readonly note?: string;
}

/** An array literal from already-rendered members, plus the `// …N more` tail whenever the preview
 *  draws more rows than the snippet lists. */
function arrayLiteral(name: string, members: readonly LiteralMember[], total: number): string {
  const tail = total > members.length ? `\n  // …${COUNT_FMT.format(total - members.length)} more` : "";
  const body = members.map((member) => `  ${member.value},${member.note ? `   // ${member.note}` : ""}`).join("\n");
  return `const ${name} = [\n${body}${tail}\n];`;
}

const salesLiteral = (name: string, rows: readonly ThaiSalesRow[], take = 2) =>
  arrayLiteral(
    name,
    rows.slice(0, take).map((row) => ({ value: `{ code: "${row.code}", baht: ${big(row.baht)} }` })),
    rows.length
  );

const censusLiteral = (name: string, take = 2) =>
  arrayLiteral(
    name,
    CENSUS.slice(0, take).map((row) => ({
      value: `{ code: "${row.code}", cases: ${big(row.cases)}, population: ${big(row.population)}, winner: "${row.winner}", changePct: ${row.changePct} }`,
    })),
    CENSUS.length
  );

/** `full` is what a points layer with `size`/`tone` reads; `position` is the subset the crossfilter
 *  story actually touches — a snippet must not invent fields its own callbacks never open. */
const storesLiteral = (total: number, fields: "full" | "position" = "full", take = 2) =>
  arrayLiteral(
    "stores",
    STORES.slice(0, take).map((row) => ({
      value:
        fields === "full"
          ? `{ storeId: "${row.storeId}", name: "${row.name}", lng: ${deg(row.lng)}, lat: ${deg(row.lat)}, revenue: ${big(row.revenue)}, status: "${row.status}" }`
          : `{ storeId: "${row.storeId}", name: "${row.name}", lng: ${deg(row.lng)}, lat: ${deg(row.lat)} }`,
    })),
    total
  );

/** The drill snippet's whole claim is that ONE flat list spans every level, so it takes a real code
 *  from each of the four rather than the first three of a list that happens to be all regions. */
const drillSalesLiteral = () => {
  const byCode = new Map(ALL_SALES.map((row) => [row.code, row]));
  const members: LiteralMember[] = [];
  for (const [i, codes] of [TH_REGION_CODES, TH_PROVINCE_CODES, TH_DISTRICT_CODES, TH_SUBDISTRICT_CODES].entries()) {
    const row = byCode.get(codes[0] ?? "");
    if (row) members.push({ value: `{ code: "${row.code}", baht: ${big(row.baht)} }`, note: TH_DRILL_LEVELS[i]?.key });
  }
  return arrayLiteral("sales", members, ALL_SALES.length);
};

const monthlyLiteral = (take = 3) =>
  arrayLiteral(
    "monthly",
    MONTHLY.slice(0, take).map((row) => ({ value: `{ code: "${row.code}", month: "${row.month}", baht: ${big(row.baht)} }` })),
    MONTHLY.length
  );

/** A trace's `path` is 25 positions, so the literal shows three and says so — the `key`-diffing
 *  point the snippet is making is about the ROW, not about how long its path is. */
const tracesLiteral = (take = 2, steps = 3) =>
  arrayLiteral(
    "traces",
    TRACES.slice(0, take).map((row) => {
      const path = row.path
        .slice(0, steps)
        .map(([lng, lat]) => `[${deg(lng)}, ${deg(lat)}]`)
        .join(", ");
      return {
        value: `{ vehicleId: "${row.vehicleId}", driver: "${row.driver}", status: "${row.status}",\n    path: [${path}] }`,
        note: `…${row.path.length - steps} more positions`,
      };
    }),
    TRACES.length
  );

/** The prop, built from the two axes. A bare layout where there is no collapse — the shorthand is what a
 *  caller writes, so it is what the shown code must say. */
function legendValue(layout: MapLegendLayout | "none", collapse: MapLegendCollapse): MapLegendDisplay {
  if (layout === "none") return "none";
  return collapse === "none" ? layout : { layout, collapse };
}

/** The same value, as source. Serialized from the resolved prop, never from the controls. */
function legendExpr(legend: MapLegendDisplay): string {
  return typeof legend === "string" ? `"${legend}"` : `{{ layout: "${legend.layout ?? "stacked"}", collapse: "${legend.collapse ?? "none"}" }}`;
}

function kitchenSinkCode(state: {
  showPoints: boolean;
  marker: MapMarkerShape;
  opacity: MapOpacity;
  legend: MapLegendDisplay;
  scaleKind: string;
  chrome: readonly MapControl[];
  transport: "bar" | "none";
  textAlternative: MapTextAlternative;
  gestures: "cooperative" | "direct";
  attribution: string;
}): string {
  // The choropleth swaps its ROWS with its scale kind — `winner`/`changePct` live on the census
  // fixture and `baht` on the sales one — so the literal has to swap with it. A snippet showing
  // `{ code, baht }` above a `value: (row) => row.winner` is reading a field it just declared away.
  const census = state.scaleKind !== "sequential";
  const rowsLiteral = census ? censusLiteral("rows") : salesLiteral("rows", PROVINCE_SALES);
  const label = state.scaleKind === "categorical" ? "Winner" : state.scaleKind === "diverging" ? "Year-on-year change" : "Sales by province";
  const scale =
    state.scaleKind === "categorical"
      ? `scale: {
        kind: "categorical",
        value: (row) => row.winner,
        categories: [
          { value: "green", label: "Green", tone: "success" },
          { value: "blue", label: "Blue", tone: "info" },
          { value: "orange", label: "Orange", tone: "warning" },
        ],
      },`
      : state.scaleKind === "diverging"
        ? `scale: { kind: "diverging", value: (row) => row.changePct, center: 0, ramp: "error-success", formatValue: (v) => \`\${v.toFixed(0)}%\` },`
        : `scale: {
        kind: "sequential",
        value: (row) => row.baht,
        bins: "quantile",
        // The break labels are YOURS to word — the map never guesses a currency.
        formatValue: (v) => new Intl.NumberFormat("en-US", { style: "currency", currency: "THB", notation: "compact" }).format(v),
      },`;

  const points = state.showPoints
    ? `,
    pointsLayer({
      id: "stores",
      label: "Stores",
      rows: stores,
      key: (row) => row.storeId,
      position: (row) => [row.lng, row.lat],
      name: (row) => row.name,
      marker: "${state.marker}",
      tone: (row) => (row.status === "closing" ? "error" : row.status === "refit" ? "warning" : "success"),
      toneLabels: { error: "Closing", warning: "Refit", success: "Open" },
      cluster: { radius: 56 },
      renderPopup: (row) => <span>{row.name}</span>,
    })`
    : "";

  return `// One statement for the STATE, one for the view. \`layers\` lives on the hook because a
// visibility toggle is state, and state has one owner.
${GEO_IMPORT}${rowsLiteral}
${state.showPoints ? `${storesLiteral(120)}\n` : ""}
const view = useMapView({
  layers: [
    choroplethLayer({
      id: "regions",
      label: "${label}",
      features: provinces,${state.opacity === "full" ? "" : `\n      opacity: "${state.opacity}",`}
      rows,
      joinOn: { feature: "code", row: (row) => row.code },
      ${scale}
    })${points},
  ],
  camera: { fit: "contain" },
});

// The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
<DataMap
  view={view}
  // The GROUND is a prop, and this page's toggle switches it — see “Choosing a ground”.
  source={source}
  legend=${legendExpr(state.legend)}
  controls={${JSON.stringify(state.chrome)}}${state.transport === "bar" ? "" : `\n  transport="${state.transport}"`}${
    state.textAlternative === "sr-only" ? "" : `\n  textAlternative="${state.textAlternative}"`
  }${state.gestures === "cooperative" ? "" : `\n  gestures="${state.gestures}"`}${state.attribution === "" ? "" : `\n  attribution="${state.attribution}"`}
  className="h-[26rem]"
/>;`;
}

function PopupBody({ title, value, hint }: { title: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-sm font-semibold text-primary">{title}</span>
      <span className="text-sm text-secondary tabular-nums">{value}</span>
      {hint ? <span className="text-xs text-tertiary">{hint}</span> : null}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════════════════════
 * S0 · the hierarchy — D3, and the thing no competitor has
 * ═══════════════════════════════════════════════════════════════════════════ */

function DrillStory() {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const [trail, setTrail] = React.useState<readonly string[]>([]);

  const view = useMapView({
    choropleth: {
      id: "sales",
      label: "ยอดขาย",
      // THE WIRE. `levels` are names the caller chose and `load` is a function the caller wrote;
      // everything hard about calling it is ours.
      features: { levels: TH_DRILL_LEVELS, load: loadThailandLevel },
      // ONE flat set covering EVERY level — 8,378 codes. The join takes what the current level
      // needs and the unmatched-row warning is suppressed for a hierarchy, because at any level
      // most rows legitimately belong to a different one.
      rows: ALL_SALES,
      joinOn: { feature: "code", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile", formatValue: (v) => thb.format(v) },
      renderPopup: (feature, rows) => (
        <PopupBody title={String(feature.properties?.name ?? "")} value={thb.format(rows[0]?.baht ?? 0)} hint="Click to go deeper" />
      ),
    },
    camera: { fit: "contain" },
    // Reported after the drill SETTLES, so a caller mirroring into a URL never records a speculative
    // frame — the breadcrumb moves at click time, the canvas moves when the data lands, and only the
    // second one is true.
    onDrill: (frames) => setTrail(frames.map((frame) => frame.parentLabel ?? "ภาค")),
  });

  return (
    <StoryGround control={groundControl}>
      <div className="flex flex-col gap-3">
        <DataMap
          view={view}
          source={source}
          legend="stacked"
          controls={["zoom", "fitData"]}
          className="h-[30rem]"
          aria-label="Sales, drilled by administrative level"
        />
        <Card variant="outlined" padding="sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-secondary">onDrill (settled):</span>
            {trail.length === 0 ? (
              <span className="text-sm text-tertiary">the root level</span>
            ) : (
              trail.map((name, i) => (
                <Badge key={`${name}-${i}`} color="brand" size="sm">
                  {name}
                </Badge>
              ))
            )}
          </div>
        </Card>
      </div>
    </StoryGround>
  );
}

const DRILL_CODE = `// The caller writes ONE function. They do NOT write: the level/parent stack, the fetch
// cache keyed on (level, parentId), request cancellation WITH ORDERING, \`settledDepth\` so a
// speculative tip never reports, feature-state cleared per level, legend-aware fitBounds,
// the re-join → re-bin → legend repaint, a breadcrumb whose label is captured AT CLICK TIME
// (the parent's collection may be evicted by then), or a cache-aware loading state that does
// not flash.
//
// And NOTHING in it is administrative. It walks any tree of named regions whose children are
// fetched on demand: warehouse → zone → aisle → bay, mall → floor → unit, sales territory →
// district → rep. \`levels\` are names you chose; \`load\` is a function you wrote.
// ONE flat set of your rows, covering every level of the tree — the geometry arrives from
// \`load\` below, so this is the only thing you supply up front.
${drillSalesLiteral()}

const view = useMapView({
  choropleth: {
    id: "sales",
    label: "ยอดขาย",
    features: {
      levels: [
        { key: "region", label: "ภาค" },
        { key: "province", label: "จังหวัด" },
        { key: "district", label: "อำเภอ" },
        { key: "subdistrict", label: "ตำบล" },
      ],
      load: async (level, parentId) =>
        (await fetch(\`/geo/\${level}\${parentId ? \`/\${parentId}\` : ""}.json\`)).json(),
    },
    // ONE flat set covering every level. The join takes what the current level needs.
    rows: sales,
    joinOn: { feature: "code", row: (row) => row.code },
    scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile" },
  },
  camera: { fit: "contain" },
  // Fired after the drill SETTLES — the breadcrumb moves at click time and the canvas moves
  // when the data lands. Only the second one is true, so only the second one is reported.
  onDrill: (frames) => setTrail(frames.map((f) => f.parentLabel)),
});

// The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
<DataMap view={view} source={source} legend="stacked" controls={["zoom", "fitData"]} className="h-[30rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S1 · the hero
 * ═══════════════════════════════════════════════════════════════════════════ */

function HeroStory({ geo }: { geo: MapGeoJson | undefined }) {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const view = useMapView({
    layers: [
      choroplethLayer<ThaiSalesRow>({
        id: "sales",
        label: "ยอดขายรายจังหวัด",
        features: geo ?? EMPTY,
        rows: PROVINCE_SALES,
        joinOn: { feature: "code", row: (row) => row.code },
        scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile", formatValue: (v) => thb.format(v) },
        renderPopup: (feature, rows) => (
          <PopupBody title={String(feature.properties?.name ?? "")} value={thb.format(rows[0]?.baht ?? 0)} hint={`${rows.length} row(s)`} />
        ),
      }),
      pointsLayer<Store>({
        id: "branches",
        label: "Branches",
        rows: STORES.slice(0, 60),
        key: (row) => row.storeId,
        position: (row) => [row.lng, row.lat],
        name: (row) => row.name,
        marker: "pin",
        size: { value: (row) => row.revenue, range: "sm" },
        tone: (row) => (row.status === "closing" ? "error" : "success"),
        toneLabels: { error: "Closing", success: "Open" },
        cluster: false,
        renderPopup: (row) => <PopupBody title={row.name} value={thb.format(row.revenue)} />,
      }),
    ],
    camera: { fit: "contain" },
  });

  return (
    <StoryGround control={groundControl}>
      <DataMap
        view={view}
        source={source}
        legend="stacked"
        controls={["zoom", "reset", "fitData", "layers"]}
        className="h-[30rem]"
        aria-label="Sales by province with every branch on top"
      />
    </StoryGround>
  );
}

const HERO_CODE = `// The 29-of-38 row and the 24-of-38 row, in ONE frame: a choropleth and a points layer
// on one camera, one legend stack, and a per-layer toggle in the chrome.
${GEO_IMPORT}${salesLiteral("rows", PROVINCE_SALES)}
${storesLiteral(60)}

const view = useMapView({
  layers: [
    choroplethLayer({
      id: "sales",
      label: "ยอดขายรายจังหวัด",
      features: provinces,
      rows,
      joinOn: { feature: "code", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile" },
      renderPopup: (feature, rows) => <span>{String(feature.properties?.name)}: {rows.length} row(s)</span>,
    }),
    pointsLayer({
      id: "branches",
      label: "Branches",
      rows: stores,
      key: (row) => row.storeId,
      position: (row) => [row.lng, row.lat],
      name: (row) => row.name,
      marker: "pin",
      // Sized by value — the graduated-symbol row. Radius interpolates on the SQUARE ROOT,
      // because a circle's AREA is what the eye reads as quantity.
      size: { value: (row) => row.revenue, range: "sm" },
      tone: (row) => (row.status === "closing" ? "error" : "success"),
      toneLabels: { error: "Closing", success: "Open" },
      cluster: false,
    }),
  ],
  camera: { fit: "contain" },
});

// The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
<DataMap view={view} source={source} legend="stacked" controls={["zoom", "reset", "fitData", "layers"]} className="h-[30rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S2 · twelve thousand stores
 * ═══════════════════════════════════════════════════════════════════════════ */

function ScaleStory() {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const view = useMapView({
    points: {
      id: "network",
      label: "Stores",
      rows: STORES,
      key: (row) => row.storeId,
      position: (row) => [row.lng, row.lat],
      name: (row) => row.name,
      // Forced, so the story is honestly about the WebGL path rather than about `auto` picking it.
      mode: "gl",
      cluster: { sizeBy: "count", maxZoom: 12 },
      tone: (row) => (row.status === "closing" ? "error" : "brand"),
      toneLabels: { error: "Closing", brand: "Active" },
    },
    // A pinned literal, never a fit: a generated fixture with a fitted camera is a FLOAT, and it
    // would drift the pixel baseline on every run.
    camera: { bounds: TH_BOUNDS, fit: "contain" },
  });
  return (
    <StoryGround control={groundControl}>
      {/* The one story that mounts `scale` and `fullscreen`. Both were in `MapControl`, in the labels,
          in the docs and wired in `DataMap.tsx` — and on no map anywhere, so in no pixel baseline: a
          control nothing renders is a control nothing can prove. A distance bar earns its place here
          in particular, since the claim is 12,000 stores across a country. */}
      <DataMap
        view={view}
        source={source}
        legend="none"
        controls={["zoom", "fitData", "scale", "fullscreen"]}
        className="h-[30rem]"
        aria-label="Twelve thousand stores, clustered"
      />
    </StoryGround>
  );
}

const SCALE_CODE = `// 12,000 points. \`mode: "gl"\` draws them as a WebGL circle layer and \`cluster\` runs
    // MapLibre's OWN supercluster in its worker — no dependency, no main-thread cost, and
    // \`getClusterExpansionZoom\` gives a true answer instead of a guessed \`zoom + 2\`.
    ${STORE_FETCH("{ storeId, name, lng, lat, status }")}const view = useMapView({
      points: {
        id: "network",
        label: "Stores",
        rows: stores,                       // 12,000 of them
        key: (row) => row.storeId,
        position: (row) => [row.lng, row.lat],
        name: (row) => row.name,
        mode: "gl",
        // Three SIZES; the tint is the layer's own tone, so a bubble is findable on a choropleth.
        // A cluster of 3 and one of 300 must not render identically — the diameter is what says so.
        cluster: { sizeBy: "count", maxZoom: 12 },
        tone: (row) => (row.status === "closing" ? "error" : "brand"),
        toneLabels: { error: "Closing", brand: "Active" },
      },
      camera: { bounds: [97.3, 5.6, 105.7, 20.5], fit: "contain" },
    });

    // \`scale\` draws a distance bar; \`fullscreen\` presents the map's ROOT, so the legend and the
    // breadcrumb travel with it.
    // The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
    <DataMap view={view} source={source} legend="none" controls={["zoom", "fitData", "scale", "fullscreen"]} className="h-[30rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S3 · thirty-six months
 * ═══════════════════════════════════════════════════════════════════════════ */

function TimeStory({ geo }: { geo: MapGeoJson | undefined }) {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const view = useMapView({
    choropleth: {
      id: "monthly",
      label: "Sales by month",
      features: geo ?? EMPTY,
      rows: MONTHLY,
      joinOn: { feature: "code", row: (row) => row.code },
      frame: (row) => row.month,
      scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile", formatValue: (v) => thb.format(v) },
    },
    time: { frames: FRAMES, playback: { fps: 3 } },
    camera: { fit: "contain" },
  });

  return (
    <StoryGround control={groundControl}>
      <DataMap view={view} source={source} legend="stacked" controls={["zoom", "fitData"]} className="h-[26rem]" aria-label="Sales by province, by month" />
    </StoryGround>
  );
}

const TIME_CODE = `// The single most common time-choropleth bug is RE-BINNING per frame, which makes every
    // month look identical and the colours mean nothing. The bins here are computed over the
    // rows the frame selects — pass the whole series and a fixed \`edges\` ladder to hold them
    // constant across frames.
    ${GEO_IMPORT}// One row per province PER MONTH, in one flat list — \`frame\` selects, it does not group.
    ${monthlyLiteral()}

    const view = useMapView({
      choropleth: {
        id: "monthly",
        label: "Sales by month",
        features: provinces,
        rows: monthly,                     // 36 months × 77 provinces
        joinOn: { feature: "code", row: (row) => row.code },
        // The time axis. An ACCESSOR, never a magic \`row.frame\` property — the caller's rows are
        // their own objects and the library must not reserve a field name in them.
        frame: (row) => row.month,
        scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile" },
      },
      // Already-formatted labels ＋ an opaque key. The map never parses a date: formatting owns
      // locale, zone and era, and those belong to the app.
      time: {
        frames: [
          { key: "2023-01", label: "Jan 2023" },
          { key: "2023-02", label: "Feb 2023" },
        ],
        playback: { fps: 3 },
      },
    });

    // \`view.time\` carries the frame, the list and whether it is playing.
    // The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
    <DataMap view={view} source={source} legend="stacked" className="h-[26rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S4 · where the orders are
 * ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Bangkok and its ring, not the whole country.
 *
 * A density surface answers *"where, within this place, is it concentrated"* — so the frame has to be
 * a PLACE. Over all of Thailand, 12,000 points in six city seeds is six saturated blobs, and that is
 * not a tuning failure: at national zoom a kernel wide enough to see is a hundred kilometres across,
 * so the surface genuinely has no interior structure left to show. Every gallery that ships one frames
 * a metro — Uber pickups over New York, cycle hires over London — for exactly this reason.
 */
const BKK_BOUNDS = [99.3, 12.4, 102.2, 15.1] as const;

function HeatStory() {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const view = useMapView({
    heatmap: {
      id: "orders",
      label: "Orders",
      rows: STORES,
      position: (row) => [row.lng, row.lat],
      weight: (row) => row.orders,
      // Medium at this frame: wide smears the core into its own ring, tight breaks the surface into
      // confetti. The kernel has to be a fraction of the FEATURE you are trying to see, and the
      // feature here is a metropolitan region.
      radius: "medium",
    },
    camera: { bounds: BKK_BOUNDS, fit: "contain" },
  });
  return (
    <StoryGround control={groundControl}>
      <DataMap view={view} source={source} legend="stacked" controls={["zoom", "fitData"]} className="h-[28rem]" aria-label="Order density" />
    </StoryGround>
  );
}

const HEAT_CODE = `// A density surface, and the absence of \`renderPopup\` is the design: a heatmap has no
    // features, so there is nothing for a popup to be ABOUT — and its text alternative is a
    // summary for exactly the same reason.
    ${STORE_FETCH("{ storeId, lng, lat, orders }")}const view = useMapView({
      heatmap: {
        id: "orders",
        label: "Orders",
        rows: stores,
        position: (row) => [row.lng, row.lat],
        weight: (row) => row.orders,
        // Ours, so it is a union — not MapLibre's pixel number, which is zoom-relative and
        // means nothing at a call site.
        radius: "medium",
      },
      camera: { bounds: [97.3, 5.6, 105.7, 20.5], fit: "contain" },
    });

    // The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
    <DataMap view={view} source={source} legend="stacked" className="h-[28rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S5 · zones, and everything inside them
 * ═══════════════════════════════════════════════════════════════════════════ */

function CrossFilterStory() {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const [inView, setInView] = React.useState<readonly Store[]>([]);

  const view = useMapView({
    layers: [
      areasLayer({
        id: "zones",
        label: "Delivery zones",
        features: ZONES,
        fill: "wash",
        tone: (feature) => (feature.properties?.sla === "same-day" ? "success" : "warning"),
        name: (feature) => String(feature.properties?.name ?? ""),
        renderPopup: (feature) => <PopupBody title={String(feature.properties?.name ?? "")} value={String(feature.properties?.sla ?? "")} />,
      }),
      pointsLayer<Store>({
        id: "stores",
        label: "Stores",
        rows: STORES.slice(0, 260),
        key: (row) => row.storeId,
        position: (row) => [row.lng, row.lat],
        name: (row) => row.name,
        marker: "dot",
        cluster: false,
      }),
    ],
    camera: { fit: "contain" },
    // The 19-of-38 row: the map becomes a MEMBER of the dashboard rather than a picture of one.
    // Fired on SETTLE, never per frame.
    onCameraSettle: (_camera, bbox) => {
      setInView(STORES.slice(0, 260).filter((store) => store.lng >= bbox[0] && store.lng <= bbox[2] && store.lat >= bbox[1] && store.lat <= bbox[3]));
    },
  });

  const table = useTable({
    rows: inView.slice(0, 8),
    getRowId: (row: Store) => row.storeId,
    columns: [
      { key: "name", header: "Store" },
      { key: "revenue", header: "Revenue", align: "end", cell: (row: Store) => thb.format(row.revenue) },
    ],
  });

  return (
    <StoryGround control={groundControl}>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <DataMap
          view={view}
          source={source}
          legend="stacked"
          controls={["zoom", "fitData", "layers"]}
          className="h-[26rem]"
          aria-label="Delivery zones and stores"
        />
        <Card variant="outlined" padding="sm" className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-primary">Stores in view</span>
            <Badge color="brand" size="sm">
              {inView.length}
            </Badge>
          </div>
          <Table table={table} />
        </Card>
      </div>
    </StoryGround>
  );
}

const CROSSFILTER_CODE = `// Pan the map and the KPI and the table beside it recompute. \`onCameraSettle\` fires on
    // the SETTLE, never per frame — a per-frame callback recomputing a KPI is the single
    // easiest way to make a map feel broken.
    // Your own GeoJSON — arbitrary polygons, not an administrative level.
    import zones from "./geo/delivery-zones.json";   // properties: { name, sla }

    ${storesLiteral(260, "position")}

    const [inView, setInView] = React.useState([]);

    const view = useMapView({
      layers: [
        areasLayer({
          id: "zones",
          label: "Delivery zones",
          features: zones,                    // arbitrary caller GeoJSON — NOT a level in a hierarchy
          fill: "wash",
          tone: (feature) => (feature.properties?.sla === "same-day" ? "success" : "warning"),
          name: (feature) => feature.properties?.name,
        }),
        pointsLayer({
          id: "stores",
          label: "Stores",
          rows: stores,
          key: (row) => row.storeId,
          position: (row) => [row.lng, row.lat],
          name: (row) => row.name,
          marker: "dot",
          cluster: false,
        }),
      ],
      camera: { fit: "contain" },
      onCameraSettle: (camera, [west, south, east, north]) => {
        setInView(stores.filter((s) => s.lng >= west && s.lng <= east && s.lat >= south && s.lat <= north));
      },
    });

    // The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
    <DataMap view={view} source={source} legend="stacked" controls={["zoom", "fitData", "layers"]} className="h-[26rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S6 · the route it took
 * ═══════════════════════════════════════════════════════════════════════════ */

function RouteStory() {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const view = useMapView({
    layers: [
      linesLayer<Trace>({
        id: "routes",
        label: "Routes",
        rows: TRACES,
        key: (row) => row.vehicleId,
        path: (row) => row.path,
        name: (row) => row.driver,
        tone: (row) => (row.status === "late" ? "error" : row.status === "stopped" ? "warning" : "brand"),
        toneLabels: { error: "Late", warning: "Stopped", brand: "On time" },
        weight: "md",
        arrows: "forward",
        renderPopup: (row) => <PopupBody title={row.driver} value={row.status} />,
      }),
      pointsLayer<Trace>({
        id: "vehicles",
        label: "Vehicles",
        rows: TRACES,
        key: (row) => row.vehicleId,
        // The head of each trace — the live position a poll would move.
        position: (row) => row.path.at(-1) ?? [100, 13],
        name: (row) => row.driver,
        marker: "teardrop",
        tone: (row) => (row.status === "late" ? "error" : "brand"),
        toneLabels: { error: "Late", brand: "On time" },
        cluster: false,
      }),
    ],
    camera: { fit: "contain" },
  });
  return (
    <StoryGround control={groundControl}>
      <DataMap view={view} source={source} legend="none" controls={["zoom", "fitData", "layers"]} className="h-[28rem]" aria-label="Fleet routes" />
    </StoryGround>
  );
}

const ROUTE_CODE = `// Two members and one guarantee. \`lines\` draws a casing under every stroke — a route is
    // drawn over an unknown ground, so a single stroke has no guaranteed separation from what
    // is beneath it. And a \`key\` is what makes LIVE diffing possible: re-pass \`rows\` on a poll
    // and markers MOVE by key rather than remounting, so nothing flickers and the camera is
    // never touched.
    // A path is a list of positions on your row — re-pass this array on a poll and the markers
    // MOVE by \`key\` instead of remounting.
    ${tracesLiteral()}

    const view = useMapView({
      layers: [
        linesLayer({
          id: "routes",
          label: "Routes",
          rows: traces,
          key: (row) => row.vehicleId,
          path: (row) => row.path,
          name: (row) => row.driver,
          tone: (row) => (row.status === "late" ? "error" : "brand"),
          toneLabels: { error: "Late", brand: "On time" },
          weight: "md",
          arrows: "forward",
        }),
        pointsLayer({
          id: "vehicles",
          label: "Vehicles",
          rows: traces,
          key: (row) => row.vehicleId,
          position: (row) => row.path.at(-1),
          name: (row) => row.driver,
          marker: "teardrop",
          cluster: false,
        }),
      ],
      camera: { fit: "contain" },
    });

    // The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
    <DataMap view={view} source={source} legend="none" controls={["zoom", "fitData", "layers"]} className="h-[28rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S6b · selection, both directions
 * ═══════════════════════════════════════════════════════════════════════════ */

/**
 * The story `onSelect` never had, despite `docs/components/data-map.md` calling it *"the highest
 * value-per-line on the whole API"*.
 *
 * Selection is the only surface on this component that runs BOTH WAYS, and each direction fixes a
 * different half of the same problem:
 *
 * - **out** — click a region, and the page filters. That is the direction a map usually offers.
 * - **in** — `selection.selected` is CONTROLLED, so hovering a table row lights the region up. That is
 *   the direction almost nothing offers, and it is what turns a map beside a table into one instrument
 *   instead of two.
 *
 * `emphasis: "isolate"` is the other half of the demo: outlining what is selected is enough when one
 * region is picked out of five, and useless when it is one out of seventy-seven. Dimming everything
 * else is what makes a selection findable on a dense choropleth.
 */
function SelectionStory() {
  const geo = useThaiGeo("provinces");
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const [hovered, setHovered] = React.useState<string | undefined>(undefined);
  const [picked, setPicked] = React.useState<readonly string[]>([]);
  const [emphasis, setEmphasis] = React.useState<"outline" | "isolate">("isolate");

  const top = React.useMemo(() => {
    const rows = [...PROVINCE_SALES];
    rows.sort((a, b) => b.baht - a.baht);
    return rows.slice(0, 6);
  }, []);

  /* IN: whatever the table is pointing at. A hover beats a click, so the reader can sweep the rows and
   * watch the map follow — which is the whole point of the controlled direction. */
  const selected = React.useMemo(() => (hovered === undefined ? picked : [hovered]).map((code) => ({ layerId: "sales", featureId: code })), [hovered, picked]);

  const view = useMapView({
    choropleth: {
      id: "sales",
      label: "Sales by province",
      features: geo ?? EMPTY,
      rows: PROVINCE_SALES,
      joinOn: { feature: "code", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile", formatValue: (v) => thb.format(v) },
    },
    camera: { bounds: TH_BOUNDS, fit: "contain" },
    selection: { mode: "multiple", selected, emphasis },
    // OUT: the map hands back what the reader clicked, in the caller's own vocabulary.
    onSelect: (refs) => setPicked(refs.map((ref) => ref.featureId)),
  });

  /* Names come from the GEOMETRY, not a second table: the map already joins on `code`, so reading
   * `properties.name` off the same features is the one answer that cannot disagree with the canvas. */
  const nameByCode = React.useMemo(() => {
    const out = new Map<string, string>();
    const features = geo?.features ?? [];
    for (const feature of features) {
      const code = String(feature.properties?.["code"] ?? "");
      if (code) out.set(code, String(feature.properties?.["name"] ?? code));
    }
    return out;
  }, [geo]);
  const name = (code: string) => nameByCode.get(code) ?? code;

  return (
    <StoryGround control={groundControl}>
      <div className="flex flex-col gap-3 lg:flex-row">
        <MapStage
          className="h-[26rem] flex-1"
          // The poster is the SAME projection the canvas paints, from the same rows — see `StaticMap`.
          poster={
            <StaticMap className="size-full" label="Sales by province, selectable" features={geo ?? EMPTY} joinProperty="code" bandByKey={SALES_POSTER} />
          }
        >
          <DataMap view={view} source={source} legend="compact" controls={["zoom", "fitData"]} className="h-full" aria-label="Sales by province, selectable" />
        </MapStage>

        <Card variant="outlined" padding="sm" className="w-full lg:w-72">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-secondary">Top provinces</span>
              <SegmentedControl
                aria-label="Emphasis"
                value={emphasis}
                onChange={setEmphasis}
                options={[
                  { value: "isolate" as const, label: "isolate" },
                  { value: "outline" as const, label: "outline" },
                ]}
              />
            </div>
            <ul className="flex flex-col">
              {top.map((row) => {
                const on = picked.includes(row.code);
                return (
                  <li key={row.code}>
                    <button
                      type="button"
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-sm outline-focus-ring focus-visible:outline-2",
                        on ? "bg-selected text-primary" : "text-secondary hover:bg-ghost-hover"
                      )}
                      // The controlled direction, driven by a POINTER: sweep the list, watch the map.
                      onMouseEnter={() => setHovered(row.code)}
                      onMouseLeave={() => setHovered(undefined)}
                      onFocus={() => setHovered(row.code)}
                      onBlur={() => setHovered(undefined)}
                      onClick={() => setPicked((current) => (current.includes(row.code) ? current.filter((c) => c !== row.code) : [...current, row.code]))}
                    >
                      <span className="truncate">{name(row.code)}</span>
                      <span className="shrink-0 text-xs text-quaternary tabular-nums">{thb.format(row.baht)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <span className="text-xs text-tertiary">
              {picked.length === 0 ? "Click a province on the map, or a row here." : `${picked.length} selected — ${picked.map(name).join(", ")}`}
            </span>
          </div>
        </Card>
      </div>
    </StoryGround>
  );
}

const SELECTION_CODE = `// Selection runs BOTH ways, and that is the whole feature.
    //   out · \`onSelect\` hands back what the reader clicked, in your own vocabulary
    //   in  · \`selection.selected\` is CONTROLLED, so a table row can light up a region
    const [hovered, setHovered] = useState();
    const [picked, setPicked] = useState([]);

    const view = useMapView({
      choropleth: {
        id: "sales",
        label: "Sales by province",
        features: provinces,
        rows,
        joinOn: { feature: "code", row: (row) => row.code },
        scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile" },
      },
      selection: {
        mode: "multiple",
        // A hover beats a click, so the reader can sweep the rows and watch the map follow.
        selected: (hovered ? [hovered] : picked).map((code) => ({ layerId: "sales", featureId: code })),
        // "outline" is enough for one region out of five. For one out of 77, DIM the rest.
        emphasis: "isolate",
      },
      onSelect: (refs) => setPicked(refs.map((ref) => ref.featureId)),
    });

    // The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
    <DataMap view={view} source={source} legend="compact" controls={["zoom", "fitData"]} className="h-full" />;

    // …and the other side is an ordinary list. Nothing map-shaped about it.
    <li onMouseEnter={() => setHovered(row.code)} onMouseLeave={() => setHovered(undefined)}>
      {row.name}
    </li>;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * S7 · not a map
 * ═══════════════════════════════════════════════════════════════════════════ */

const CORNERS = warehouseCorners();

function FloorPlanStory() {
  const view = useMapView({
    layers: [
      rasterLayer({
        id: "plan",
        label: "Level 1 floor plan",
        interactive: false,
        source: { kind: "image", url: withBase("/map/warehouse-l1.png"), corners: CORNERS },
      }),
      heatmapLayer({
        id: "picks",
        label: "Pick density",
        rows: BINS,
        position: (row) => [row.lng, row.lat],
        weight: (row) => row.picks,
        radius: "tight",
        opacity: "medium",
      }),
      pointsLayer({
        id: "bins",
        label: "Bins",
        rows: BINS,
        key: (row) => row.binId,
        position: (row) => [row.lng, row.lat],
        name: (row) => row.binId,
        marker: "dot",
        tone: (row) => (row.fill === "full" ? "error" : row.fill === "part" ? "warning" : "success"),
        toneLabels: { error: "Full", warning: "Part full", success: "Empty" },
        cluster: false,
        renderPopup: (row) => <PopupBody title={row.binId} value={`${row.picks} picks`} hint={row.aisle} />,
      }),
    ],
    camera: {
      bounds: [CORNERS.bottomLeft[0], CORNERS.bottomLeft[1], CORNERS.topRight[0], CORNERS.topRight[1]],
      fit: "contain",
      zoomRange: { min: 13, max: 21 },
    },
  });
  return (
    <DataMap
      view={view}
      // `ground: "page"` — the surround has no meaning on a warehouse floor, and a blue field
      // would invent one. There is no ground switch here either: a warehouse has no vector tiles to
      // switch to, and offering the control would be offering a dead one.
      source={{ kind: "geojson", land: EMPTY, ground: "page" }}
      legend="stacked"
      controls={["zoom", "fitData", "layers"]}
      className="h-[30rem]"
      aria-label="Warehouse floor plan with pick density and bins"
    />
  );
}

const FLOORPLAN_CODE = `// It is a CANVAS, not a country. The same pins, the same popup, the same legend, the same
// chrome — over an image with four corners instead of a basemap.
//
// The honest caveat: MapLibre is Mercator-only, so a floor plan is mapped into a small
// lat/lng box. Across a 0.008° tall box at 13.74°N the north–south scale varies by 0.0034%
// — under 0.04px on a 1,000px image. What matters is the ASPECT: a Δlng × Δlat box renders
// with its height stretched by 1 / cos(lat), so compute the corners, never guess them.
// Your rows again — a warehouse bin is not a place on Earth, and the library does not care.
const bins = [
  { binId: "A-01-3", lng: 100.5012, lat: 13.7461, picks: 184, fill: "full" },
  { binId: "A-02-1", lng: 100.5034, lat: 13.7458, picks: 42, fill: "ok" },
];

// The plate the pins sit on — four corners you compute, and the outline you drew.
import outline from "./geo/warehouse-outline.json";

const corners = {
  topLeft: [100.499, 13.7495], topRight: [100.511, 13.7495],
  bottomRight: [100.511, 13.7425], bottomLeft: [100.499, 13.7425],
};

const view = useMapView({
  layers: [
    rasterLayer({ id: "plan", label: "Level 1 floor plan", interactive: false,
      source: { kind: "image", url: "/map/warehouse-l1.png", corners } }),
    heatmapLayer({ id: "picks", label: "Pick density", rows: bins,
      position: (row) => [row.lng, row.lat], weight: (row) => row.picks, radius: "tight", opacity: "medium" }),
    pointsLayer({ id: "bins", label: "Bins", rows: bins, key: (row) => row.binId,
      position: (row) => [row.lng, row.lat], name: (row) => row.binId, marker: "dot",
      tone: (row) => (row.fill === "full" ? "error" : "success"), toneLabels: { error: "Full", success: "Empty" }, cluster: false }),
  ],
  camera: { bounds: [100.499, 13.7425, 100.511, 13.7495], fit: "contain", zoomRange: { min: 13, max: 21 } },
});

// \`ground: "page"\` — the surround has no meaning here, and a blue field would invent one.
<DataMap view={view} source={{ kind: "geojson", land: outline, ground: "page" }} legend="stacked" className="h-[30rem]" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * behavioural tier
 * ═══════════════════════════════════════════════════════════════════════════ */

function PerCapitaStory({ geo }: { geo: MapGeoJson | undefined }) {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const raw = useMapView({
    choropleth: {
      id: "raw",
      label: "Cases (raw)",
      features: geo ?? EMPTY,
      rows: CENSUS,
      joinOn: { feature: "code", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.cases, bins: "quantile", ramp: "error" },
    },
    camera: { fit: "contain" },
  });
  const rate = useMapView({
    choropleth: {
      id: "rate",
      label: "Cases per 100,000",
      features: geo ?? EMPTY,
      rows: CENSUS,
      joinOn: { feature: "code", row: (row) => row.code },
      scale: {
        kind: "sequential",
        value: (row) => row.cases,
        rate: { per: 100_000, denominator: (row) => row.population },
        bins: "quantile",
        ramp: "error",
        formatValue: (v) => v.toFixed(0),
      },
    },
    camera: { fit: "contain" },
  });
  return (
    <StoryGround control={groundControl}>
      <div className="grid gap-3 sm:grid-cols-2">
        <DataMap view={raw} source={source} legend="stacked" controls={["zoom"]} className="h-72" aria-label="Cases, painted raw" />
        <DataMap view={rate} source={source} legend="stacked" controls={["zoom"]} className="h-72" aria-label="Cases per 100,000" />
      </div>
    </StoryGround>
  );
}

const PERCAPITA_CODE = `// The same data, painted twice. A choropleth of RAW COUNTS draws a population map every
// time — it is the #1 cartographic anti-pattern, and the only way to show it is side by
// side. \`rate\` divides by a denominator you supply AND carries that denominator into the
// legend and the popup, because a rate whose base is not stated lies quietly.
${GEO_IMPORT}${censusLiteral("census")}

const raw = useMapView({
  choropleth: {
    id: "raw", label: "Cases (raw)", features: provinces, rows: census,
    joinOn: { feature: "code", row: (row) => row.code },
    scale: { kind: "sequential", value: (row) => row.cases, ramp: "error" },
  },
});

const rate = useMapView({
  choropleth: {
    id: "rate", label: "Cases per 100,000", features: provinces, rows: census,
    joinOn: { feature: "code", row: (row) => row.code },
    scale: {
      kind: "sequential",
      value: (row) => row.cases,
      rate: { per: 100_000, denominator: (row) => row.population },
      ramp: "error",
    },
  },
});

<DataMap view={raw} legend="stacked" className="h-72" />
<DataMap view={rate} legend="stacked" className="h-72" />;`;

function UnmatchedStory({ geo }: { geo: MapGeoJson | undefined }) {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const [unmatched, setUnmatched] = React.useState<readonly string[]>([]);
  const view = useMapView({
    choropleth: {
      id: "sales",
      label: "Sales",
      features: geo ?? EMPTY,
      rows: React.useMemo(
        () => [...PROVINCE_SALES.slice(0, 40), { code: "Buriram", baht: 4_000_000, kg: 100 }, { code: "Buri Ram", baht: 4_000_000, kg: 100 }],
        []
      ),
      joinOn: { feature: "code", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.baht, formatValue: (v) => thb.format(v) },
      onUnmatched: setUnmatched,
    },
    camera: { fit: "contain" },
  });
  return (
    <StoryGround control={groundControl}>
      <div className="flex flex-col gap-3">
        <DataMap view={view} source={source} legend="stacked" controls={["zoom"]} className="h-72" aria-label="Sales, with unmatched rows reported" />
        <Card variant="outlined" padding="sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-secondary">Rows that matched no feature:</span>
            {unmatched.length === 0 ? (
              <span className="text-sm text-tertiary">none</span>
            ) : (
              unmatched.slice(0, 6).map((key) => (
                <Badge key={key} color="warning" size="sm">
                  {key}
                </Badge>
              ))
            )}
          </div>
        </Card>
      </div>
    </StoryGround>
  );
}

const UNMATCHED_CODE = `// \`"Buriram"\` vs \`"Buri Ram"\` silently drops one province of 77 and paints it "No data".
// A silent wrong answer is a craft defect as much as a correctness one, so the keys are
// REPORTED rather than absorbed.
${GEO_IMPORT}${salesLiteral("rows", PROVINCE_SALES.slice(0, 40))}

const [unmatched, setUnmatched] = React.useState([]);

const view = useMapView({
  choropleth: {
    id: "sales",
    label: "Sales",
    features: provinces,
    rows: [
      ...rows,                                // the 40 that join
      { code: "Buriram", baht: 4_000_000 },   // ← matches nothing
      { code: "Buri Ram", baht: 4_000_000 },  // ← nor this
    ],
    joinOn: { feature: "code", row: (row) => row.code },
    scale: { kind: "sequential", value: (row) => row.baht },
    onUnmatched: setUnmatched,
  },
});

// The GROUND is a prop, and this page's toggle above switches it — see “Choosing a ground”.
<DataMap view={view} source={source} legend="stacked" className="h-72" />;`;

function ScreenReaderStory({ geo }: { geo: MapGeoJson | undefined }) {
  const { source, control: groundControl } = useStoryGround("southeast-asia");
  const view = useMapView({
    layers: [
      choroplethLayer<ThaiSalesRow>({
        id: "regions",
        label: "Regions",
        features: geo ?? EMPTY,
        rows: ALL_SALES,
        joinOn: { feature: "code", row: (row) => row.code },
        scale: { kind: "sequential", value: (row) => row.baht, formatValue: (v) => thb.format(v) },
      }),
      pointsLayer<Store>({
        id: "many",
        label: "Stores",
        rows: STORES.slice(0, 900),
        key: (row) => row.storeId,
        position: (row) => [row.lng, row.lat],
        name: (row) => row.name,
        size: { value: (row) => row.revenue },
        cluster: { radius: 48 },
      }),
      rasterLayer({ id: "plan", label: "An image overlay", source: { kind: "image", url: withBase("/map/warehouse-l1.png"), corners: CORNERS } }),
    ],
    camera: { fit: "contain" },
  });
  return (
    <StoryGround control={groundControl}>
      <DataMap
        view={view}
        source={source}
        legend="stacked"
        textAlternative="visible"
        controls={["zoom", "layers"]}
        className="h-72"
        aria-label="Three layers, projected as text"
      />
    </StoryGround>
  );
}

const SCREENREADER_CODE = `// A WebGL canvas is opaque to assistive tech, and axe passes a labelled <canvas> — an
// element with an aria-label and no accessible content is not a violation it can see. So
// this is not extra polish: it is the ONLY rendering of the data that exists for a screen
// reader, a search index, or a server.
//
// The projection decides by BUDGET, not by kind:
//   ≤ 200 rows  → enumerate (a semantic <table> for a choropleth, a <ul> otherwise)
//   > 200 rows  → summarise ＋ the ten extremes ＋ a <details> that mounts the rest
//   heatmap     → always summarise (a density surface has no features)
//   raster      → label only (an image has no data, and claiming otherwise is a false green)
//   hidden      → \`hidden\`, not \`sr-only\` — the layer is genuinely not being shown
<DataMap view={view} textAlternative="visible" legend="stacked" className="h-72" />;

// \`"responsive"\` is sr-only on a mouse and visible on a phone: at 390px a choropleth of 77
// provinces is PIXELS, not information, and we are the only map that holds the rows.
<DataMap view={view} textAlternative="responsive" />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * reference
 * ═══════════════════════════════════════════════════════════════════════════ */

const MARKER_REFERENCE_CODE = `// \`marker\` picks the shape; \`tone\` picks the colour; \`size\` graduates it. Selection is
// driven by the hook, so there is no \`selected\` prop on a layer — the mark reads it.
const view = useMapView({
  points: {
    id: "stores",
    label: "Stores",
    rows: stores,
    key: (row) => row.storeId,
    position: (row) => [row.lng, row.lat],
    name: (row) => row.name,

    // "pin" | "dot" | "ring" | "teardrop" | "label" | "icon" | "avatar"
    marker: "pin",

    // A closed union, never a colour. \`toneLabels\` is what puts it in the legend.
    tone: (row) => (row.status === "closing" ? "error" : "success"),
    toneLabels: { error: "Closing", success: "Open" },

    // Graduated symbols. The radius interpolates on the SQUARE ROOT, because a circle's
    // AREA is what the eye reads as quantity.
    size: { value: (row) => row.revenue, range: "md" },
  },
  // \`icon\` and \`avatar\` are the two shapes whose content YOU compose.
  selection: { mode: "single" },
});

<DataMap view={view} />;`;

const CLUSTER_REFERENCE_CODE = `// Clustering is a points-layer option, and its hue comes from the layer's own \`tone\` —
// there is no cluster colour prop, because a second one could disagree with the pins.
pointsLayer({
  id: "stores",
  label: "Stores",
  rows: stores,
  key: (row) => row.storeId,
  position: (row) => [row.lng, row.lat],
  tone: () => "warning",           // ⇒ amber bubbles over a purple choropleth
  cluster: {
    radius: 56,                    // merge distance, in CSS pixels
    maxZoom: 14,                   // above this, nothing clusters
    sizeBy: "count",               // "none" draws one diameter for every cluster
    coincident: "spiderfy",        // pins on the SAME coordinate fan out, since
  },                               // zooming can never separate those
});`;

const SCALE_REFERENCE_CODE = `// Every ramp below is reachable from \`scale\`; none of them is a colour you pass in.
choroplethLayer({
  id: "sales",
  features: provinces,
  rows,
  joinOn: { feature: "code", row: (row) => row.code },
  scale: {
    kind: "sequential",            // one hue, pale → deep
    value: (row) => row.baht,
    bins: "quantile",              // "equal" | "quantile" | [1e5, 5e5, 1e6]
    ramp: "brand",                 // any MapTone
  },
});

// A DELTA needs a midpoint, or -40% and +40% land in adjacent classes and the map
// reads as if nothing happened.
scale: { kind: "diverging", value: (row) => row.change, center: 0, ramp: "error-success" };

// A RATE states its denominator, or it lies quietly.
scale: { kind: "sequential", value: (row) => row.cases, rate: { by: (row) => row.population, per: 100_000 } };

// A NOMINAL set is categorical — no order, so no ramp.
scale: { kind: "categorical", value: (row) => row.region, categories: [{ value: "north", label: "North", tone: "brand" }] };`;

/* ═════════════════════════════════════════════════════════════════════════════
 * R · the reference appendix
 *
 * Built out of the REAL marks and the GENERATED tables, never a second drawing.
 * The old appendix hand-rolled its own swatches with inline styles, and every way that could drift, it
 * had: it claimed seven shapes and rendered five, it showed no states at all, and its ink was pinned
 * to `MAP_TONE_COLORS.light` so the dark baseline recorded light-mode colours. A reference that is a
 * copy of the thing is a reference that documents a thing which no longer exists.
 *
 * Costs no WebGL context: a marker is a DOM node and a ramp is an array of resolved strings.
 * ═══════════════════════════════════════════════════════════════════════════ */

/** The six tones, as an ARRAY — `MapTone` is a type, and a reference has to iterate. Ordered as
 *  `src/lib/color.ts` orders them, so this page and the Badge page read the same way. */
const SEMANTIC_TONES: readonly MapTone[] = ["neutral", "brand", "success", "warning", "error", "info"];

/** Every shape in the union, so a member added to `MapMarkerShape` shows up here rather than being
 *  quietly absent — which is exactly what happened to `icon` and `avatar`. */
const ALL_MARKER_SHAPES: readonly MapMarkerShape[] = ["pin", "dot", "ring", "teardrop", "label", "icon", "avatar"];

/** A cell with enough room for the mark's 44px hit pad, so nothing clips and every row lines up. */
const MARK_CELL = "flex size-12 items-center justify-center";

function MarkerReference() {
  return (
    <div className="flex flex-col gap-4">
      {(["resting", "selected"] as const).map((state) => (
        <div key={state} className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-secondary">{state}</span>
          <div className="flex flex-wrap items-start gap-4">
            {ALL_MARKER_SHAPES.map((shape) => (
              <div key={shape} className="flex flex-col items-center gap-1.5">
                <div className={MARK_CELL}>
                  <MapMarker shape={shape} tone="brand" name="Silom" selected={state === "selected"}>
                    {/* `icon` and `avatar` are the two shapes whose content the CALLER composes — which
                        is why they were the two the old hand-rolled row could not show. */}
                    {shape === "icon" ? <StoreIcon className="size-3.5 text-fg-brand-secondary" /> : null}
                    {shape === "avatar" ? <Avatar size="xxs" name="Silom Lane" /> : null}
                  </MapMarker>
                </div>
                <span className="text-2xs text-quaternary">{shape}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-secondary">graduated — one shape, `size` scaled</span>
        <div className="flex flex-wrap items-end gap-4">
          {[0, 0.25, 0.5, 0.75, 1].map((scale) => (
            <div key={scale} className="flex flex-col items-center gap-1.5">
              <div className={MARK_CELL}>
                <MapMarker shape="pin" tone="brand" scale={scale} />
              </div>
              <span className="text-2xs text-quaternary tabular-nums">{scale}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The cluster bubble at all three sizes, in all six tones — the hue a bubble takes is the layer's
 *  dominant `tone`, so this is the whole surface a reader can actually get. */
function ClusterReference() {
  return (
    <div className="flex flex-col gap-2">
      {SEMANTIC_TONES.map((tone) => (
        <div key={tone} className="flex items-center gap-4">
          <span className="w-16 shrink-0 text-2xs text-quaternary">{tone}</span>
          {([0, 1, 2] as const).map((band) => (
            <ClusterBubble key={band} count={["8", "64", "1.2k"][band] ?? ""} band={band} tone={tone} label={`${tone} cluster`} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** One ramp as a strip of its own stops, labelled. The strips come STRAIGHT from the generated tables,
 *  so a retune of `theme.css` re-renders this page rather than dating it. */
function Ramp({ name, stops }: { name: string; stops: readonly string[] }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-2xs text-quaternary">{name}</span>
      <div className="flex h-3 flex-1 overflow-hidden rounded-full">
        {stops.map((stop, i) => (
          <span key={`${name}-${i}`} className="h-full flex-1" style={{ backgroundColor: stop }} />
        ))}
      </div>
    </div>
  );
}

function ScaleReference() {
  /* The generated tables are indexed by MODE, and the mode is read off this element rather than off
   * `<html>` — `ExampleBlock`'s dark preview puts `.dark` on a wrapper, so a global lookup would show
   * light ramps inside a dark block. Same reason `StaticMap` resolves its own ink. */
  const ref = React.useRef<HTMLDivElement | null>(null);
  const mode = useResolvedMode(ref);
  return (
    <div ref={ref} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-secondary">sequential — `scale.ramp: MapTone`</span>
        {SEMANTIC_TONES.map((tone) => (
          <Ramp key={tone} name={tone} stops={MAP_SEQUENTIAL_SCALES[mode][tone]} />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-secondary">diverging — `scale.ramp: MapDivergingRamp`</span>
        {(["error-success", "error-brand", "warning-brand"] as const).map((name) => (
          <Ramp key={name} name={name} stops={MAP_DIVERGING_SCALES[mode][name]} />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-secondary">density — `heatmapLayer.ramp`</span>
        <Ramp name="heat" stops={MAP_HEAT_SCALE[mode]} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-secondary">tones — what a `tone` resolves to</span>
        {SEMANTIC_TONES.map((tone) => (
          <div key={tone} className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-2xs text-quaternary">{tone}</span>
            {(["soft", "fill", "strong"] as const).map((step) => (
              <div key={step} className="flex items-center gap-1.5">
                <span className="size-3 rounded-sm ring-1 ring-secondary ring-inset" style={{ backgroundColor: MAP_TONE_COLORS[mode][tone][step] }} />
                <span className="text-2xs text-quaternary">{step}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function LiveTilesBlock() {
  const [live, setLive] = React.useState(false);
  const view = useMapView({
    points: {
      id: "s",
      label: "Stores",
      rows: STORES.slice(0, 40),
      key: (r) => r.storeId,
      position: (r) => [r.lng, r.lat],
      name: (r) => r.name,
      cluster: false,
    },
    camera: { center: [100.52, 13.75], zoom: 10, fit: "none" },
  });
  return (
    <div className="flex flex-col gap-3">
      <Card variant="outlined" padding="sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* Releasable, because this map is NOT inside a `<MapStage>` — nothing unmounts it on
              scroll, so without this it holds one of the ~4 WebGL contexts the page can afford for
              as long as the tab is open. */}
          <Button size="sm" variant="secondary" onClick={() => setLive(!live)}>
            {live ? "Unload live tiles" : "Load live tiles"}
          </Button>
          <span className="text-sm text-tertiary">
            Click-to-load on purpose: this is the one block on the page that reaches a third party, so it stays out of the pixel baselines and out of an offline{" "}
            <code className="text-xs">pnpm dev</code>.
          </span>
        </div>
      </Card>
      {live ? <DataMap view={view} className="h-80" aria-label="Live OpenStreetMap tiles" /> : null}
    </div>
  );
}

const SOURCE_CODE = `// \`source\` is OPTIONAL and defaults to OpenFreeMap — keyless, accountless, free, and with
// NO SLA. Set it before you ship anything load-bearing; the ladder is in the docs.
<DataMap view={view} />                                            // the default

<DataMap view={view} source={{ kind: "tilejson", url: "https://tiles.example.com/planet" }} />

<DataMap view={view} source={{ kind: "tiles", tiles: ["https://…/{z}/{x}/{y}.pbf"] }} />

// Your own GeoJSON as the ground — four strata, no tiles, no network, no key.
<DataMap
  view={view}
  source={{ kind: "geojson", land, water, boundaries, places, ground: "water" }}
/>;`;

const LABELS_CODE = `// App-wide — the cascade every component in the library already rides.
<JenosizeUIProvider
  labels={{
    map: {
      region: "แผนที่",
      roleDescription: "แผนที่",
      zoomIn: "ขยาย",
      zoomOut: "ย่อ",
      fitToData: "พอดีกับข้อมูล",
      layers: "ชั้นข้อมูล",
      legend: "คำอธิบาย",
      noData: "ไม่มีข้อมูล",
      // A ctx carries ALREADY-FORMATTED strings — \`count: string\`, never a number. A {token}
      // grammar cannot express a plural, and Intl.PluralRules belongs to your app.
      clusterOf: ({ count }) => \`\${count} สาขา\`,
      showAllRows: ({ count }) => \`แสดงทั้งหมด \${count} แถว\`,
      // MapLibre's OWN strings, patched through MapOptions.locale.
      engineGestureMac: "ใช้ ⌘ + เลื่อน เพื่อซูมแผนที่",
      engineGestureTouch: "ใช้สองนิ้วเพื่อเลื่อนแผนที่",
    },
  }}
>
  {children}
</JenosizeUIProvider>;

// Per instance — the more specific statement, so it wins.
<DataMap view={view} labels={{ noData: "ยังไม่เปิดสาขา" }} />;`;

/* ═════════════════════════════════════════════════════════════════════════════
 * the page
 * ═══════════════════════════════════════════════════════════════════════════ */

export function DataMapPage() {
  const geo = useThaiGeo("provinces");
  // The land plate is the six REGION outlines: fewer, cleaner edges than 77 provinces, and it is a
  // COASTLINE rather than a second copy of the data layer.
  const land = useThaiGeo("regions");
  const regionGeo = land;

  const poster = (label: string, points = false) => (
    <StaticMap
      className="size-full"
      label={label}
      features={geo ?? EMPTY}
      joinProperty="code"
      bandByKey={SALES_POSTER}
      // A TONE, not a resolved hex: the poster looks the colour up per theme off its own element, so
      // this is right in dark and inside `ExampleBlock`'s dark preview without the call site knowing.
      points={points ? STORES.slice(0, 90).map((store) => ({ position: [store.lng, store.lat] as const, tone: "success" as const })) : undefined}
    />
  );

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="DataMap"
        description={
          <>
            The map you use when the map is part of a product. Your rows and your geometry, rendered with your design system's tokens in both themes, in your
            language, with a real accessible rendering of the same data beside it — from a package that contains no geometry and needs no key. Six layer kinds
            compose on one canvas, one camera and one legend stack.
          </>
        }
        importLine={`import { DataMap, useMapView, choroplethLayer, pointsLayer } from "jenosize-ui";`}
      />

      {/* The FLOOR, before the kitchen sink. A reader's first contact used to be an eleven-field
          two-builder call, which reads as the price of entry rather than as a full dashboard. This
          block has no preview on purpose: the point is the line count, and a map would draw the eye
          away from it. */}
      {/* A `Category` heading plus a bare `CodeBlock`, deliberately with no preview. A live 5-line map
          would have to pass `source` to render offline in the pixel gate — which is the one prop the
          claim is that you do NOT need — so the preview would contradict the block. The point here is
          the line count, and it stands on its own. */}
      <Category
        title="The whole thing, five lines"
        divider="bottom"
        description={
          <>
            <code>source</code> is optional and defaults to a real basemap. <code>camera</code> fits your data. A one-layer map takes the shorthand instead of
            the <code>layers</code> array. Two things this does NOT need — a tile provider and an API key — and one it does: a HEIGHT, because the width is the
            column&rsquo;s and a container with no height renders a 0px canvas.
          </>
        }
      />
      <CodeBlock code={HELLO_CODE} />

      {/* Eager: the ONE live context the `fullPage` baseline sees, because that capture does not
          scroll and no observer ever fires for it. It is the TOPMOST map for exactly that reason. */}
      <MapStage className="w-full" eager poster={poster("Sales by province, with the store network")}>
        <KitchenSink geo={geo} />
      </MapStage>

      {/* Second on the page, not buried in the appendix. Every other map here draws the caller's own
          GeoJSON so the pixel baselines stay deterministic and `pnpm dev` works offline — which is
          correct, and which also meant a reader could scroll the whole page without ever seeing the
          component's DEFAULT ground. This is the block that answers "does it do real maps". */}
      <ExampleBlock title="Choosing a ground" description="Three source kinds, and a default that needs no decision." code={SOURCE_CODE}>
        <LiveTilesBlock />
      </ExampleBlock>

      <Category title="Stories" description="What the component is FOR, in the order someone would meet it." />

      <ExampleBlock
        title="Sales by province — and every branch on top of it"
        description="Two layers on one camera, one legend stack, one hover, and a per-layer toggle in the chrome. Turn the branches off and it is a sales map; turn them on and it is a white-space analysis — high sales, no branch."
        code={HERO_CODE}
        hero
      >
        <MapStage className="w-full" poster={poster("Sales by province, with branches", true)}>
          <HeroStory geo={geo} />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Four levels deep, and back"
        description="Click a region to walk into it — ภาค → จังหวัด → อำเภอ → ตำบล, 8,378 areas across 1,012 files, none of it downloaded until you ask. The caller wrote one `load` function; the stack, the cache, the cancellation-with-ordering and the settled-state reporting are the component's. Nothing in it is administrative: it walks any tree of named regions."
        code={DRILL_CODE}
      >
        <MapStage className="w-full" poster={poster("Sales, drilled by level")}>
          <DrillStory />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Twelve thousand stores"
        description="The WebGL path, past the 500-marker ceiling the old component published without measuring. Native source clustering runs supercluster inside MapLibre's own worker — no dependency and no main-thread cost — and the bubbles are sized AND tinted by count, on the choropleth's own ramp."
        code={SCALE_CODE}
      >
        <MapStage className="w-full" poster={poster("Twelve thousand stores, clustered")}>
          <ScaleStory />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Thirty-six months, pressed play"
        description="A frame accessor per layer and an opaque key per frame — the map never parses a date. Starts paused at frame 0, because motion in a demo begins at a gesture."
        code={TIME_CODE}
      >
        <MapStage className="w-full" poster={poster("Sales by month")}>
          <TimeStory geo={geo} />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Where the orders are"
        description="A density surface — a native MapLibre layer type the old component never exposed. Its legend is a gradient with two ends rather than a bin ramp, because a density has no classes to match a swatch to."
        code={HEAT_CODE}
      >
        <MapStage className="w-full" poster={poster("Order density")}>
          <HeatStory />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Zones, and everything inside them"
        description="Arbitrary caller GeoJSON that is not a level in any hierarchy, plus the viewport cross-filter. Pan the map and the count and the table recompute — this is the story that changes what the component IS."
        code={CROSSFILTER_CODE}
      >
        <MapStage className="w-full" poster={poster("Delivery zones and stores", true)}>
          <CrossFilterStory />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Click the map, or sweep the table"
        description="Selection is the only surface here that runs BOTH ways. Out: click a region and the page filters. In: `selection.selected` is CONTROLLED, so hovering a table row lights the region up — which is the direction almost nothing offers, and what turns a map beside a table into one instrument instead of two. Try `isolate` against `outline`: outlining what is selected is enough for one region out of five and useless for one out of seventy-seven."
        code={SELECTION_CODE}
      >
        <SelectionStory />
      </ExampleBlock>

      <ExampleBlock
        title="The route it took, and the fleet still driving it"
        description="Routes with a casing, a texture from the house rule vocabulary, and direction arrows — plus a marker per vehicle. A key is what makes a live poll MOVE a marker instead of remounting it."
        code={ROUTE_CODE}
      >
        <MapStage className="w-full" poster={poster("Fleet routes")}>
          <RouteStory />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Not a map: a warehouse floor plan"
        description="The same pins, the same popup, the same legend, the same chrome — over an image with four corners instead of a basemap. The hierarchy machine has never been administrative; neither is the coordinate space."
        code={FLOORPLAN_CODE}
      >
        <MapStage
          className="w-full"
          poster={
            <Card variant="outlined" padding="lg" className="grid h-[30rem] place-items-center text-sm text-tertiary">
              Warehouse floor plan
            </Card>
          }
        >
          <FloorPlanStory />
        </MapStage>
      </ExampleBlock>

      <Category title="Behaviour" description="The correctness stories — smaller blocks, and the ones a variant grid can never show." />

      <ExampleBlock
        title="Per 100,000, not per province"
        description="The same data painted twice. A choropleth of raw counts draws a population map every time; the denominator rides into the legend or the map lies quietly."
        code={PERCAPITA_CODE}
      >
        <MapStage className="w-full" poster={poster("Cases, raw and per capita")}>
          <PerCapitaStory geo={geo} />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="Which rows matched nothing"
        description={'A code-vintage mismatch silently drops a province and paints it "No data". Reported, never absorbed.'}
        code={UNMATCHED_CODE}
      >
        <MapStage className="w-full" poster={poster("Sales, with unmatched rows")}>
          <UnmatchedStory geo={geo} />
        </MapStage>
      </ExampleBlock>

      <ExampleBlock
        title="What a screen reader gets, with three layers"
        description="One section per layer: a table below the budget, a summary plus ten extremes above it, a sentence for the density surface, and a label-only line for the image. The projection is a pure function of the layers, so it renders on the server too."
        code={SCREENREADER_CODE}
      >
        <MapStage className="w-full" poster={poster("Three layers, projected as text")}>
          <ScreenReaderStory geo={regionGeo} />
        </MapStage>
      </ExampleBlock>

      <Category title="Reference" description="Every axis, in both themes." />

      <ExampleBlock
        title="The marker vocabulary"
        description="All seven shapes, resting and selected, plus the graduated ladder — drawn with the component's own <MapMarker>, not a copy of it. Selection is a z-LIFT (a shadow step, a ring, a higher z-index) and never a growth: growing a mark moves its anchor, so the thing you clicked appears to jump away from the point it marks."
        code={MARKER_REFERENCE_CODE}
      >
        <MarkerReference />
      </ExampleBlock>

      <ExampleBlock
        title="Cluster bubbles"
        description="Three diameters × six tones. The DIAMETER encodes the count; the tone is the layer's own, so a bubble is findable on a choropleth. The tint deliberately does not step with the count — no three-stop ladder is both readable and separable across six hues in two themes, and the count is already printed on the mark."
        code={CLUSTER_REFERENCE_CODE}
      >
        <ClusterReference />
      </ExampleBlock>

      <ExampleBlock
        title="Every scale, every ramp"
        description="What `scale.ramp` and `tone` actually resolve to, straight from the generated tables — so a retune of theme.css re-renders this block rather than dating it. Six sequential hues on one stop set, three diverging pairs around a neutral midpoint, the density ramp, and the three steps a tone carries."
        code={SCALE_REFERENCE_CODE}
      >
        <ScaleReference />
      </ExampleBlock>

      <LabelsBlock
        note={
          <>
            The map authors its own chrome (<code className="text-xs">Zoom in</code>, <code className="text-xs">Layers</code>,{" "}
            <code className="text-xs">Fit to data</code>), the legend&rsquo;s words (<code className="text-xs">Legend</code>,{" "}
            <code className="text-xs">No data</code>, the range grammar), the accessible projection&rsquo;s sentences (
            <code className="text-xs">Show all 12,480 rows</code>, <code className="text-xs">Highest 10</code>) and the live-region announcements a
            screen-reader user needs because the canvas says nothing. It also patches <strong>MapLibre&rsquo;s own</strong> UI strings through the same cascade
            — the cooperative-gesture overlay used to render English inside a Thai app, from the one file <code className="text-xs">pnpm i18n:check</code>{" "}
            cannot see.
          </>
        }
        code={LABELS_CODE}
      />
    </div>
  );
}
