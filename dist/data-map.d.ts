import * as React$1 from 'react';
import { M as MapLabels } from './labels-CuSlirP_.js';
import { A as AtLeastOne } from './at-least-one-BZ2dsck-.js';
import { R as RuleTexture } from './rule-BqzaIwJy.js';

/**
 * **Our vocabulary for the map.** No engine shape appears here at all — that is the point.
 *
 * Phase 0 locked `onReady` to a NARROW HOUSE HANDLE rather than the raw instance, and this file is
 * what makes that enforceable: there is no path by which `maplibregl.Map` reaches a public type, so
 * the consequences `02-engine-and-style.md` §1 priced for the raw alternative (a third-party name
 * snapshotted into `api-snapshot.md`, a `dist/map.d.ts` non-portable in a way no other entry is, a
 * narrowing that could never be undone) do not apply.
 *
 * ## Why the engine INSTANCE is opaque rather than a mirrored interface
 *
 * The first attempt declared a structural `MapEngineInstance` listing the ~30 methods the adapter
 * calls. Two things were wrong with it, and both matter:
 *
 * 1. **It could not be called.** Parameters typed `never` accept nothing, and typing them loosely
 *    instead runs straight into method-parameter bivariance — a mirror that compiles proves nothing.
 * 2. **It drifts SILENTLY.** Rename a method upstream and a hand-written mirror still type-checks
 *    while the call fails at runtime, which is the failure mode containment is supposed to prevent.
 *
 * So the instance is **opaque** (`MapEngineInstance` below) and **every call into the engine is a
 * function in `engine.ts`**, written against MapLibre's real types. An upstream rename is then a
 * `pnpm typecheck` failure in the one file allowed to name the engine — the guarantee falls out of
 * the structure instead of being asserted on top of it.
 */
/** `[longitude, latitude]`. Ours, deliberately a tuple rather than MapLibre's `LngLatLike` union —
 *  an object/array/instance union is three spellings of one answer at a public boundary. */
type LngLatTuple = readonly [lng: number, lat: number];
/** `[west, south, east, north]` — the same order `03-drilldown-state.md` uses for a captured
 *  `parentBounds`, so a drill frame's bbox needs no conversion to be flown to. */
type BoundsTuple = readonly [west: number, south: number, east: number, north: number];
/** Chrome-aware padding. Not a single number: `fitBounds` must clear the legend and the breadcrumb
 *  independently, and those live on different edges (§8 — a drilled region under the legend is the
 *  component failing at the one job it took over). */
interface PaddingBox {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
}
interface CameraPosition {
    readonly center: LngLatTuple;
    readonly zoom: number;
    readonly bearing: number;
    readonly pitch: number;
}
/** A camera target. Every field optional — a move may set only zoom. */
interface CameraTarget {
    readonly center?: LngLatTuple;
    readonly zoom?: number;
    readonly bearing?: number;
    readonly pitch?: number;
}
/** How a camera change is applied.
 *
 *  `"jump"` is not merely "duration 0": `prefers-reduced-motion` collapses every animated move to
 *  it, and the distinction has to survive that collapse so the reconciler can tell a move it was
 *  ASKED to animate from one it was asked to snap. */
type CameraTransition = "jump" | "ease" | "fly";
/**
 * How the map's OPENING FRAME arrives — the once-per-mount fit, and nothing else.
 *
 * It lives beside `CameraTransition` rather than on the camera options because what it selects is a
 * `duration`/`linear` pair on `FitBoundsMove`, which is declared right below.
 *
 * **Two members, not three.** `"ease"` looks like the obvious middle setting and cannot exist
 * honestly: `fitBounds` conflates `linear` with "duration 0" on the COVER path (`engine.ts`, the
 * `easeTo` at the end of the cover branch reads `duration ?? (linear ? 0 : undefined)`), so a bare
 * `{ linear: true }` would mean *500ms linear* under `fit: "contain"` and *instant* under
 * `fit: "cover"` — one word, two behaviours, decided by an unrelated prop, silently.
 */
type MapIntro = "instant" | "fly";
/**
 * How a fit FRAMES what it is given.
 *
 * Split out of `MapFit` because `"none"` is not a framing — it is an OPENING-frame answer meaning
 * *"do not fit at all, the camera is already where I put it"*. An explicit fit has already been asked
 * to move, so it cannot take that member, and the type says so instead of a runtime guard.
 *
 * Declared HERE rather than beside `MapFit` in `use-map-view.ts` because `FitBoundsMove` below now
 * names it, and this file is the lower layer — the hook imports the engine's types, never the
 * reverse. `use-map-view.ts` re-exports it, so the public name is unchanged.
 */
type MapFitFraming = "contain" | "cover";
interface CameraMove extends CameraTarget {
    readonly transition?: CameraTransition;
    readonly duration?: number;
    readonly padding?: PaddingBox;
}
/**
 * One `fitBounds` move.
 *
 * **`fit` and `intro`, not `cover` and `linear`** — the same two axes the hook's `MapFitOptions`
 * already names, spelled the same way. This shipped as two booleans beside two unions that answered
 * the identical questions, and both are public: a caller reaching `handle.fitBounds` through
 * `onReady` had to learn `{ cover: true, linear: true }` while the same intent through
 * `view.fitTo` is `{ fit: "cover", intro: "instant" }`. AGENTS §4 — mutually exclusive answers are
 * ONE union, and the boolean form cannot name its off state: `cover: false` is "contain" said
 * badly, and `linear: false` is "fly" said badly.
 *
 * Nothing was removed. Both capabilities are still here; there is one way to ask for each.
 */
interface FitBoundsMove {
    readonly bounds: BoundsTuple;
    /**
     * Whether the extent is CONTAINED in the canvas or COVERS it, cropping.
     *
     * `fitBounds` only ever contained. R5 §A measured **~84% of every map canvas as empty** and there
     * was no way to say "fill the frame" — a country is tall and a dashboard panel is wide, so
     * containing Thailand in a 16:9 box spends most of the box on sea. A real cartographic choice
     * rather than a default: containing is right when the point is that two regions are far apart,
     * covering is right when the point is the shape of the data.
     * @default "contain"
     */
    readonly fit?: MapFitFraming;
    readonly padding?: PaddingBox;
    readonly duration?: number;
    readonly maxZoom?: number;
    /** Whether the camera arcs there or cuts. `"instant"` is also what `prefers-reduced-motion`
     *  forces, whatever this says. @default "fly" */
    readonly intro?: MapIntro;
}
/** A rendered feature, as the hit test returns it. Narrower than MapLibre's `MapGeoJSONFeature`:
 *  the drill-down needs an id and properties and nothing else. */
interface RenderedFeature {
    readonly id: string | undefined;
    readonly properties: Readonly<Record<string, unknown>>;
    readonly layerId: string;
    readonly sourceId: string;
}
/**
 * The public escape hatch, Phase-0 decision 3: **a narrow house handle, not `maplibregl.Map`.**
 *
 * Deliberately small. `setPaintProperty`, `addLayer` and `getStyle` are absent, and their absence IS
 * the point — a caller who needs them is past the line this library draws and should use MapLibre
 * directly for that screen. Each widening of this interface is a design decision, not a shrug.
 */
interface MapHandle {
    /** Where the camera is now. */
    getCamera(): CameraPosition;
    /** Move the camera. Honours `prefers-reduced-motion` exactly as the component's own moves do. */
    setCamera(move: CameraMove): void;
    /** Frame a bounding box, with the same legend-aware padding the drill-down uses. */
    fitBounds(move: FitBoundsMove): void;
    /** Hit test at a point in canvas pixels. Empty when nothing is under it. */
    queryAt(point: {
        readonly x: number;
        readonly y: number;
    }): readonly RenderedFeature[];
    /** Force a resize measurement. Needed when the container is animated by something we cannot see
     *  (a drawer opening, a panel resizing) — the one call whose absence is a visible bug. */
    redraw(): void;
}

/**
 * Binning — turning a column of numbers into the classes a choropleth paints.
 *
 * Phase 0 locked **`quantile`** as the default, and it is a measured choice rather than a taste:
 * on a 10-value fixture with six zeros (the shape of real sales-by-district data), equal-interval
 * puts **9 of 10 values in bucket 0** — the flat-colour map — while quantile yields four reachable
 * classes.
 *
 * Two behaviours here are the whole reason this is not four lines of `Math.min`/`Math.max`:
 *
 * 1. **Tie de-duplication.** `quantile` on skewed data produces DUPLICATE edges: if 60% of tambons
 *    have zero sales, the 1st–5th quantile boundaries are all `0`, so a naive implementation renders
 *    five identical `0–0` legend rows and four classes that no feature can ever fall into. Edges are
 *    de-duplicated and **the class count drops accordingly** — which is why `BinResult` reports what
 *    EXISTS separately from what was REQUESTED, and why the legend must render `bins.length`.
 * 2. **All-identical collapses to ONE class**, not to a ramp of one colour repeated and not to a
 *    crash.
 */
/**
 * How the classes are cut.
 *
 * `readonly number[]` is the explicit escape hatch — the hand-authored geometric ladder
 * (`[10, 20, 50, 100, 200, 500, 1000]`) that a real dashboard ships, and which the reference
 * screenshot uses precisely because someone hit the tie problem above.
 *
 * `"jenks"` (natural breaks) is deliberately **absent from v1**. It is the cartographically correct
 * default for skewed money data, and adding a union member later is non-breaking — so it is a
 * follow-up rather than a blocker, and `05-choropleth-api.md`'s open question 1 is answered "not
 * yet, knowingly".
 */
type BinStrategy = "quantile" | "equal" | readonly number[];
interface Bin {
    readonly index: number;
    /** Inclusive. */
    readonly min: number;
    /** Inclusive on the LAST bin, exclusive otherwise — so a value equal to an interior edge lands in
     *  the HIGHER bin and no value is unassignable. */
    readonly max: number;
}
interface BinResult {
    /** What EXISTS. The legend renders these, never a fixed count. */
    readonly bins: readonly Bin[];
    /** What was ASKED for. Kept so the collapse is reportable rather than invisible. */
    readonly requested: number;
    /** True when tie de-duplication reduced the count. */
    readonly collapsed: boolean;
}

/**
 * The drill-down state machine — the component's reason to exist.
 *
 * The caller writes one function (`load`) and does **not** write: the level/parent stack, the fetch
 * cache, request **cancellation and ordering**, source/layer churn per level, parent-bbox `fitBounds`
 * with legend-aware padding, the re-join + re-bin + legend repaint, `feature-state` hover/selected
 * **and clearing it on level change**, the breadcrumb trail, a cache-aware loading state that does
 * not flash, or the announcement on level change. That is the ~400 lines every dashboard
 * reimplements and gets 80% right.
 *
 * Everything in this file is **pure or self-contained**: the reducer is a function, the cache is a
 * class with no React in it. `use-drill.ts` binds it to the engine. That split is not tidiness — it
 * is what let the Phase 1 spike prove the ordering invariants (`clearFeatureState` is the last thing
 * the engine hears before new data lands) with **no engine present at all**.
 */

/**
 * One feature of a level's geometry.
 *
 * Declared with the GeoJSON fields it actually has rather than only the one we READ. The first draft
 * named just `properties`, which made `LevelData` an exact type that **rejected a real
 * FeatureCollection literal** — `type` and `geometry` were "unknown properties". A caller's `load`
 * returns GeoJSON, so the type has to accept GeoJSON.
 *
 * `geometry` stays `unknown` on purpose: the drill-down never inspects a coordinate — it hands the
 * whole collection to the engine — and mirroring the geometry union here would be a second GeoJSON
 * type to keep in step for no benefit.
 */
interface LevelFeature {
    readonly type?: "Feature";
    readonly id?: string | number;
    readonly geometry?: unknown;
    readonly properties?: Readonly<Record<string, unknown>> | null;
    readonly bbox?: BoundsTuple;
}
/** A GeoJSON FeatureCollection, as far as the machine needs to care. */
interface LevelData {
    readonly type: "FeatureCollection";
    readonly features: readonly LevelFeature[];
    /** `[west, south, east, north]`, when the source supplies one. */
    readonly bbox?: BoundsTuple;
}
interface DrillFrame {
    /** A `levels[i].key`. */
    readonly level: string;
    /** The feature drilled INTO to reach this frame. `undefined` at the root. */
    readonly parentId?: string;
    /**
     * The breadcrumb label — captured **at drill time**, not looked up later.
     *
     * This is the non-obvious part. Once the component has swapped to the child level, the parent's
     * FeatureCollection may have been evicted from a bounded cache, so nothing can answer "what was
     * this province called" retroactively. Record the fact when you have it.
     */
    readonly parentLabel?: string;
    /** The parent's bbox, captured for the same reason: it is what `back` restores. */
    readonly parentBounds?: BoundsTuple;
}

/** A GeoJSON feature, as far as the join needs to care. */
interface JoinFeature {
    readonly id?: string | number;
    readonly properties?: Readonly<Record<string, unknown>> | null;
}
/**
 * What a feature measures.
 *
 * A three-member union rather than an optional `value`, because "no data" is a real answer that the
 * paint, the legend and the accessible table each render differently — and an `undefined` cannot be
 * told apart from a field somebody forgot to set.
 */
type JoinMeasure = {
    readonly kind: "value";
    readonly value: number;
} | {
    readonly kind: "category";
    readonly category: string;
} | {
    readonly kind: "none";
};
interface JoinOutcome<Row> {
    readonly key: string;
    /** Every row that matched this feature, in `rows` order. Empty iff the measure is `none`. */
    readonly rows: readonly Row[];
    readonly measure: JoinMeasure;
}
interface JoinDiagnostics {
    /** Rows whose key matches no feature — usually a code-vintage mismatch. Tambon codes change with
     *  the year, and this is the single most common TH data defect. */
    readonly unmatchedRowCount: number;
    /** All of them, so `onUnmatched` can name every one; the WARNING prints only the first few.
     *
     *  **This is a VALUE, not a callback, and that is the fix for a hard crash.** `joinRows` is called
     *  from `useMapView`'s projection memo — i.e. during render — so a callback invoked from here is a
     *  side effect in the render phase. The documented usage is `onUnmatched: setUnmatched`, and the
     *  keys are a fresh array every join, so that setState never converged: React counted the renders
     *  and threw *"Too many re-renders"*. The join reports; the hook's effect fires. */
    readonly unmatchedRowKeys: readonly string[];
    /** Duplicate feature keys: `promoteId` makes them the feature ID too, so hover lights two shapes
     *  at once. */
    readonly duplicateFeatureKeys: readonly string[];
    /** Features missing the join property entirely — they can never join, and the property name is
     *  usually just misspelled. */
    readonly featuresMissingKey: number;
    /** True when at least one feature is unjoined ⇒ the legend owes a `no data` swatch. */
    readonly hasNoData: boolean;
}
interface JoinResult<Row> {
    /** One entry per feature, in feature order. */
    readonly outcomes: readonly JoinOutcome<Row>[];
    readonly byKey: ReadonlyMap<string, JoinOutcome<Row>>;
    readonly diagnostics: JoinDiagnostics;
}

/** A cartographic part of the basemap. Closed, because `style.ts` paints exactly these. */
type MapStylePart = "background" | "water" | "waterway" | "greenspace" | "building" | "buildingEdge" | "land" | "roadMajor" | "roadMinor" | "roadPath" | "boundaryCountry" | "boundaryRegion" | "labelCountry" | "labelRegion" | "labelPlace" | "labelPlaceMinor" | "labelRoad" | "labelWater" | "labelHalo" | "dataStroke" | "dataHoverStroke" | "dataSelectedStroke" | "dataNoDataStroke" | "lineCasing" | "pointCasing" | "clusterEdge" | "clusterText";
/** Which theme a style document was generated for. */
type MapStyleMode = "light" | "dark";
/** The library's semantic tone union, re-declared here rather than imported: this module is
 *  GENERATED and is imported by `style.ts`, which the SERVER build compiles — a runtime import of
 *  `src/lib/color.ts` (a table of Tailwind class strings) would drag the whole colour system into a
 *  map-only chunk for one type. Structurally identical to `SemanticColor` by construction, and
 *  `style.test.ts` asserts the two never diverge. */
type MapTone = "neutral" | "brand" | "success" | "warning" | "error" | "info";
/** The three diverging ramps, seven stops each (3 · midpoint · 3). A delta painted on a
 *  SEQUENTIAL ramp is unreadable — this is the member that fixes it. */
type MapDivergingRampName = "error-success" | "error-brand" | "warning-brand";

/**
 * The layer union — **what to draw, as data**, and the six functions that build a member of it.
 *
 * `20-architecture-fork.md` framed the whole design question precisely:
 *
 * > How do you express "N layers of caller data on one camera" as DATA plus BOUNDED props, with
 * > zero public parts and no raw style surface?
 *
 * Every reference answers it with children — `<Source id><Layer type paint/></Source>` — and that
 * shape is illegal here twice over. `TIER_A` / `pnpm compound:check` fails a flat component that
 * ships any public part; and `paint={{ "fill-color": "#7c3aed" }}` is a raw-colour escape hatch the
 * generated-style rule exists to refuse (a `var()` in a WebGL paint property fails **silently**,
 * which is why `style-colors.generated.ts` resolves to hex at build time).
 *
 * So a layer is a **closed spec with bounded props**, and the union is discriminated by `kind`.
 *
 * ## Two rules the union has to keep, or it stops being an abstraction
 *
 * 1. **A member is named for what the READER sees, never for a MapLibre layer type.** `heatmap`, not
 *    `type: "heatmap"`; `points`, not `circle` ＋ `symbol`. That is what lets `points` switch from DOM
 *    markers to a WebGL `circle` layer by row count with no breaking change, and what would let
 *    `heatmap` become a hex grid later.
 * 2. **The union stays SMALL — six, in the 6–8 range `_research/R1-gallery-inventory.md` recommends.**
 *    deck.gl's 33 layers reduce to ~8 primitives, and a new MapLibre layer type is not automatically a
 *    new member. Anything that fails the "a reader would name this" test belongs *inside* an existing
 *    member as a bounded prop.
 *
 * ## Why the six builders, and not plain object literals
 *
 * Every member is generic in the caller's OWN row type, and this is the one place TypeScript will not
 * help: **a heterogeneous array literal does not instantiate a generic union per element.** Measured,
 * four ways, before this file existed —
 *
 * | shape | `position: (b) => …` infers `b`? |
 * | ----- | -------------------------------- |
 * | `layers: { [K in keyof T]: PointsLayer<T[K]> }` (one generic interface) | **yes** |
 * | the same mapped tuple over a generic UNION | no — `implicit any` |
 * | `const` type parameter on the mapped tuple | no |
 * | a second mapped tuple inferring the `kind` too, resolved through a conditional | no |
 *
 * Inference into a union target is the wall, and it is not a version quirk we can wait out. So the
 * canonical form is **one builder per kind**, whose single call site instantiates cleanly:
 *
 * ```ts
 * const view = useMapView({
 *   layers: [
 *     choroplethLayer({ id: "sales", rows, joinOn: …, scale: { kind: "sequential", value: (r) => r.salesTY } }),
 *     pointsLayer({ id: "branches", rows: branches, key: (b) => b.id, position: (b) => [b.lng, b.lat] }),
 *   ],
 * });
 * ```
 *
 * They are **plain function exports, never a lowercase namespace object** (`layer.choropleth`). The
 * compound gate's scan is PascalCase-only, so a lowercase namespace would pass it — and a rule that
 * does not fire is not permission (`21-layers-design.md` §2.1).
 *
 * `any` appears exactly once, in `MapLayer`'s erasure, and never reaches a caller: a builder's return
 * type is `MapPointsLayer<Branch>`, and only the array's element type is widened.
 */

/** The GeoJSON any layer draws — the same shape a drill-down `load` resolves to, so one collection
 *  serves both and there is no second geometry type to keep in step. */
type MapGeoJson$1 = LevelData;
/** The six things a `<DataMap>` can draw. Named for what a reader sees — see this file's header. */
type MapLayerKind = "choropleth" | "points" | "heatmap" | "lines" | "areas" | "raster";
/**
 * A layer's opacity — **four steps, not a `0..1` number.**
 *
 * AGENTS §4: a prop must not be looser than the thing it describes. A layer's opacity is a design
 * decision with a ladder ("underneath", "washed", "solid"), not a continuous knob, and the union is
 * also what keeps `props:check` clean without an `OPEN_BY_DESIGN` entry for a number that has no
 * honest reason to be open.
 */
type MapOpacity = "full" | "strong" | "medium" | "faint";
/**
 * What THIS layer's section does inside the stack. `"none"` names the off state rather than leaving
 * it unspellable — the `legend: "none"` precedent, one level down.
 *
 * - **`"auto"`** — take the map's own `legend` form.
 * - **`"expanded"`** — render the full labelled rows even where the map asked for `"compact"` /
 *   `"collapsed"`. The primary layer's key stays fully readable while five secondary layers ride the
 *   ramp strip. The more specific statement wins, exactly like a per-item `render` over the
 *   provider's `link`.
 * - **`"none"`** — this layer contributes no section.
 *
 * `"expanded"` shipped as a member that did NOTHING: the component only ever tested for `"none"`, so
 * it and `"auto"` were two spellings of one behaviour — the defect the closed-set rule exists to stop
 * (AGENTS §4: a member owns every behaviour derived from it).
 */
type MapLayerLegend = "auto" | "expanded" | "none";
/** What every layer has, whatever it draws. */
interface MapLayerBase {
    /**
     * Stable identity. **One string, five jobs:** the React key, the `feature-state` scope, the legend
     * section id, the text-alternative section id, and the layer-toggle row id. Reusing an id across
     * two layers is the one mistake that corrupts all five at once, so it is dev-warned.
     */
    readonly id: string;
    /**
     * The layer's name in the legend, the toggle and the text alternative.
     *
     * CONTENT, so it is a prop and never a label (AGENTS §4) — `ChoroplethLevel.label` is the exact
     * precedent. Falls back to the kind's own word from the labels cascade.
     */
    readonly label?: string;
    /**
     * **INITIAL** visibility only. The live value is `view.layers[i].visible`, because a toggle is
     * state and state has one owner (`pnpm state:check`).
     * @default true
     */
    readonly visible?: boolean;
    /** @default "full" */
    readonly opacity?: MapOpacity;
    /**
     * Hit-testable.
     *
     * The commonest N-layer defect is a backdrop that swallows clicks meant for the layer above it, so
     * this is a real prop rather than an implementation detail. Defaults to `true` for a data layer and
     * `false` for `raster`, which is imagery and has nothing to say.
     */
    readonly interactive?: boolean;
    /** @default "auto" */
    readonly legend?: MapLayerLegend;
}
/** A sequential ramp: a house tone, or your own ordered list, palest first. */
type MapRamp = MapTone | readonly string[];
/** A diverging ramp: one of the three named pairs, or your own odd-length list with the midpoint in
 *  the middle. */
type MapDivergingRamp = MapDivergingRampName | readonly string[];
/**
 * One category of a categorical fill.
 *
 * `tone` is the library's own closed union and is what makes categorical legal under §7 — six hues,
 * already paired for both themes, and nothing to typo. It is the answer for a status, a state, a
 * pass/fail.
 *
 * `color` is the escape hatch for the case `tone` genuinely cannot express: a category whose colour
 * is a FACT rather than a design choice — a party's own colour, a brand's, a standard's AQI band. It
 * mirrors `ChartSeries.color` / `ChartDatum.color`, which override the chart `palette` the same way,
 * and it WINS over `tone` when both are set.
 *
 * **One rule differs from the chart's, and it is the engine's, not a preference:** a chart's colour
 * lands in a `style` and the browser resolves it, so `token("utility-blue-600")` works there. A
 * MapLibre paint property is JSON handed to WebGL — it resolves no custom property and understands
 * no modern colour function, so `var(…)`, `token(…)`, `oklch()`, `hwb()` and `color-mix()` all fail
 * SILENTLY (the declaration is dropped and the layer keeps its default). Pass a **resolved** colour:
 * a hex, `rgb()`, `hsl()`, or a CSS named colour. `dev-warn` reports the rest.
 */
interface MapCategory {
    /** The caller's own category key, as `value` returns it. */
    readonly value: string;
    /** What the legend prints. CONTENT, so it is a prop, not a label. */
    readonly label: string;
    /** The house tone. Ignored when `color` is set. */
    readonly tone?: MapTone;
    /** A resolved CSS colour — hex / `rgb()` / `hsl()` / a named colour. Wins over `tone`. */
    readonly color?: string;
}
/** How many rows collapse into one feature. R3 row 18 — and it fixes a real Thai defect: postal-code
 *  rows against tambon polygons means a feature owns several rows, and today the join dev-warns on
 *  the duplicate and silently keeps the last one. */
type MapAggregate = "sum" | "mean" | "min" | "max" | "count";
/**
 * The half of a scale that turns a ROW into a NUMBER.
 *
 * Shared by the three quantitative scale kinds and absent from `categorical`, which is the point: a
 * categorical map has no `aggregate` and no `rate` to be silently dead, because the type does not
 * offer them. The alternative — one flat spec with a dev-warn policing the combination — is the
 * anti-pattern AGENTS §4 names by name.
 */
interface MapQuantitativeValue<Row> {
    /** The number being painted. A function, matching `Table`'s `cell`: data → value. */
    readonly value: (row: Row) => number;
    /** How several rows on one feature combine. Without it the LAST row wins and the join warns. */
    readonly aggregate?: MapAggregate;
    /**
     * Rate normalisation — R3 row 21.
     *
     * A choropleth of raw counts is the #1 cartographic anti-pattern: it draws a population map every
     * time. `rate` divides by a denominator the caller supplies and carries **the denominator into the
     * legend and the popup**, because a rate whose base is not stated lies quietly — 60% on-time out of
     * 5 and 99% out of 5,000 must not land in look-alike adjacent bins with nothing to tell them apart.
     */
    readonly rate?: {
        /** The multiplier the rate is quoted in. @default 1 */
        readonly per?: 1 | 100 | 1000 | 100_000;
        readonly denominator: (row: Row) => number;
    };
    /** How a value becomes text, in the legend and the accessible table. The component owns FORMATTING
     *  because it owns locale; the caller owns the currency and the unit. */
    readonly formatValue?: (value: number) => string;
}
/**
 * **How a row becomes a colour** — the accessor and the ramp, in one object.
 *
 * The accessor lives here rather than beside `rows` for one reason that is worth the extra nesting:
 * a categorical map's accessor returns a **string** and a sequential map's returns a **number**, and
 * with one top-level `value` prop either the type is loose (`number | string`) or one of the two
 * modes ships a prop that means nothing. Putting it in the discriminated member makes both illegal
 * states unrepresentable and costs one word at the call site.
 */
type MapScale<Row> = 
/** The default. Classes cut from the distribution — see `bins.ts` for why `quantile` is the
 *  default and what tie de-duplication does to the class count. */
({
    readonly kind: "sequential";
    readonly ramp?: MapRamp;
    readonly bins?: BinStrategy;
} & MapQuantitativeValue<Row>)
/**
 * R3 row 20. A delta on a sequential ramp is simply unreadable: `-40%` and `+40%` land in adjacent
 * classes and the map reads as if nothing happened. The midpoint is pinned, so "no change" has a
 * colour of its own.
 */
 | ({
    readonly kind: "diverging";
    readonly ramp?: MapDivergingRamp;
    readonly center?: number;
    readonly bins?: BinStrategy;
} & MapQuantitativeValue<Row>)
/** A hand-authored ladder — the geometric one a real dashboard ships (`[10, 50, 100, 500]`). */
 | ({
    readonly kind: "steps";
    readonly edges: readonly number[];
    readonly ramp?: MapRamp;
} & MapQuantitativeValue<Row>)
/** R3 row 4 — winning party, AQI band, site status, sold/open/reserved. A `match`, not a ramp, and
 *  the legend renders a swatch per value rather than a range. */
 | {
    readonly kind: "categorical";
    readonly value: (row: Row) => string;
    readonly categories: readonly MapCategory[];
};
/** A level in a hierarchy. **Names only, never geometry** — see `MapLevels`. */
interface MapLevel {
    /** The key `load` is called with. */
    readonly key: string;
    /** The caller's own word for this level ("จังหวัด", "Floor", "Aisle"). CONTENT, so it is a prop. */
    readonly label: string;
}
/**
 * The drilling wire — **D3 in `70-differentiators.md`, and the component's moat.**
 *
 * Nothing in it is administrative. It walks *any* tree of named regions whose children are fetched on
 * demand: warehouse → zone → aisle → bay, mall → floor → unit, sales territory → district → rep. The
 * levels are strings the caller chose and `load` is a function the caller wrote; the state machine —
 * the stack, the `(level, parentId)` cache, cancellation **with ordering**, `settledDepth` so a
 * speculative tip never reports, `feature-state` cleared per level, legend-aware `fitBounds`, and a
 * breadcrumb whose label is captured at click time because the parent may be evicted by then — is
 * ours.
 *
 * The WIRE is here; the POSITION is on the hook (decision 7). That split is the `useTree` precedent
 * exactly: the hook owns expansion and never mutates `nodes`.
 */
interface MapLevels {
    /** Outermost first. A NON-EMPTY tuple — a hierarchy with zero levels is not a thing, and the type
     *  says so rather than a runtime guard discovering it. */
    readonly levels: readonly [MapLevel, ...MapLevel[]];
    /** `parentId` is undefined at the outermost level. */
    readonly load: (level: string, parentId?: string) => Promise<MapGeoJson$1>;
}
/** Where a polygon layer's edge sits on the weight ladder. */
type MapOutline = "none" | "hairline" | "strong";
/** R5 §B.4 — "the reader cannot name a single region without hovering". `"top"` labels only the
 *  features whose value is in the top class, which is what a real thematic map does at country zoom. */
type MapFeatureLabels = "none" | "all" | "top";
interface MapChoroplethLayerSpec<Row> extends MapLayerBase {
    /** A static collection, OR the drilling wire. */
    readonly features: MapGeoJson$1 | MapLevels;
    /** The caller's own domain objects — not `Option`s, no `value`/`label`, exactly like `<Table rows>`. */
    readonly rows: readonly Row[];
    /**
     * The join.
     *
     * `feature` does **double duty**: it is the GeoJSON property to match on AND — through the source's
     * `promoteId` — the feature id that hover and selection address. It must be present and unique per
     * level; both failures are silent, so both get a dev-warning.
     */
    readonly joinOn: {
        readonly feature: string;
        readonly row: (row: Row) => string;
    };
    /** How a row becomes a colour. Required, because it carries the value accessor. */
    readonly scale: MapScale<Row>;
    readonly outline?: MapOutline;
    /** @default "none" */
    readonly labelFeatures?: MapFeatureLabels;
    /**
     * The HOVER readout's body. Optional in the strongest sense: with no `renderTooltip` at all the map
     * still names the region and prints its formatted value, derived from the same `name` and `scale`
     * the legend and the accessible table read — so the two can never disagree. This is for the caller
     * who wants more than a name and a number.
     */
    readonly renderTooltip?: (feature: JoinFeature, rows: readonly Row[]) => React.ReactNode;
    /** The display name for a region — the breadcrumb, the accessible table, the popup's title.
     *  @default the feature's `name` property */
    readonly name?: (feature: JoinFeature) => string;
    /**
     * Popup body for a clicked region.
     *
     * `rows` PLURAL, because `aggregate` means a feature may own several — and it is **empty** for an
     * unjoined feature, a real state that must render rather than crash. The `Table.cell` category:
     * data → node, never structure.
     */
    readonly renderPopup?: (feature: JoinFeature, rows: readonly Row[]) => React.ReactNode;
    /**
     * R3 row 22 — which rows matched nothing.
     *
     * `"Buriram"` vs `"Buri Ram"` silently drops one province of 77 and paints it "No data", and a
     * silent wrong answer is a craft defect as much as a correctness one. Reported, never absorbed.
     *
     * **Called from an effect, after commit, and only when the SET changes** — including when it
     * changes to `[]`, so a caller who fixed their keys is told. `setUnmatched` is therefore the
     * intended usage and is safe: the join itself runs during render, so calling this from there made
     * that exact call an unbounded render loop ("Too many re-renders").
     */
    readonly onUnmatched?: (keys: readonly string[]) => void;
    /**
     * Which time frame a row belongs to — R3 row 6, the time axis.
     *
     * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
     * the caller's rows are their own domain objects and the library must not reserve a field name in
     * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
     * date**, because formatting owns locale, zone and era and those belong to the app.
     *
     * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
     * legal beside an animated one.
     */
    readonly frame?: (row: Row) => string;
}
/** The pin vocabulary — R5 §C.3 measured the whole shipped set as "one shape, and it is a text pill". */
type MapMarkerShape = "dot" | "ring" | "pin" | "teardrop" | "label" | "icon" | "avatar";
/** How big a graduated symbol gets. Ours, so it is a ladder rather than a pixel number. */
type MapSizeRange = "sm" | "md" | "lg";
/**
 * Which rendering a `points` layer uses.
 *
 * `"auto"` resolves by count and is almost always right. The two named modes exist because the trade
 * is real and a caller sometimes has to choose it (`21-layers-design.md` §3c):
 *
 * | mode | right from | right to | why it stops |
 * | ---- | ---------- | -------- | ------------ |
 * | `dom` | 1 | ~300 rendered | each marker is a positioned React node repositioned per frame; past a few hundred every pan stutters. The ONLY mode where a marker is composable and focusable |
 * | `gl` | ~300 | ~100 000 | no DOM node ⇒ no focus and no React content; the popup becomes a hit test ＋ our own portal |
 *
 * A `renderMarker` **forces** `dom`, and the type says so by making the two props coexist rather than
 * by a warning discovering it at runtime.
 */
type MapPointsMode = "auto" | "dom" | "gl";
interface MapClusterOptions {
    /**
     * The merge distance in CSS pixels.
     *
     * OPEN by design (`props:check` → `OPEN_BY_DESIGN`): it is a screen measure whose whole positive
     * range is meaningful, so no union can describe it. The engine ABSORBS a bad one — a radius of 0
     * produces one cluster per point and reports nothing — so it owes the dev-warn a clamp would hide.
     * @default 48 on a fine pointer, 64 on a coarse one
     */
    readonly radius?: number;
    /** Above this zoom nothing clusters. @default 14 */
    readonly maxZoom?: number;
    /**
     * R5 §C.1–C.2: today a cluster of 3 and a cluster of 300 render identically, which is the single
     * most-cited visual defect and is literally the benchmark's look.
     * @default "count"
     */
    readonly sizeBy?: "none" | "count";
    /**
     * What happens to pins that sit on the SAME point once zooming can separate them no further.
     *
     * `"stack"` leaves them piled, so the ones underneath are permanently unreachable — R5 §C.8.
     * `"spiderfy"` fans them onto a short radius with leader lines, which is the standard answer and
     * the only one that makes every pin clickable.
     *
     * A union rather than `spiderfy?: boolean`, for the reason `sizeBy` beside it already follows: the
     * off state is a real behaviour (they stack) and deserves a name, rather than being the unspellable
     * absence of the other one.
     * @default "stack"
     */
    readonly coincident?: "stack" | "spiderfy";
}
interface MapPointsLayerSpec<Row> extends MapLayerBase {
    readonly rows: readonly Row[];
    /**
     * Stable identity, and it is what makes **live diffing** possible (R3 row 16): a 15-minute outage
     * poll or a 1-second GPS tick re-passes `rows`, and the layer moves / adds / removes by key with no
     * remount and no camera jump. Without it every poll is a rebuild, and a rebuild mid-pan is what
     * makes a live map unusable.
     */
    readonly key: (row: Row) => string;
    readonly position: (row: Row) => LngLatTuple;
    /**
     * What this point is CALLED — the pin's own text, its accessible name, and its row in the text
     * alternative.
     *
     * Spelled `name` rather than `label` across all four data layers that have named things, because
     * `MapLayerBase.label` is the LAYER's name and two meanings of one word on one object is how a
     * caller writes the wrong one. One concept, one word: `name` is the datum, `label` is the layer.
     */
    readonly name?: (row: Row) => string;
    /** @default "pin" */
    readonly marker?: MapMarkerShape;
    /** R3 row 8 — graduated symbols. A circle per case count, a bubble by customers-affected. */
    readonly size?: {
        readonly value: (row: Row) => number;
        readonly range?: MapSizeRange;
    };
    readonly tone?: MapTone | ((row: Row) => MapTone);
    /**
     * The caller's own word for each tone this layer paints — **what turns a colour encoding into a
     * readable one.**
     *
     * A `tone` FUNCTION is expressive and, on its own, unkeyable: `tone: (row) => row.status ===
     * "closing" ? "error" : "success"` puts red and green marks on the canvas, and the map has no way
     * to know that red means "closing". It shipped that way — the showcase's own kitchen sink painted
     * three tones with no key at all — and `legend.tsx`'s header names exactly that failure: a colour
     * whose meaning the reader has to guess is a picture of a distribution rather than a reading of
     * one.
     *
     * So the words come from the only place that has them. `Partial`, and keyed by the closed
     * `MapTone` union rather than by `string`, so a typo is a compile error and a tone you never paint
     * costs nothing. Supply it and the layer gets a legend section; omit it while painting more than
     * one tone and `dev-warn` says so, because a silent unkeyed encoding is the thing to avoid, not
     * the omission.
     *
     * A single fixed `tone` needs no entry: one colour that never varies encodes nothing, so there is
     * nothing to key.
     */
    readonly toneLabels?: Partial<Record<MapTone, string>>;
    /** A node the caller composes. Its presence FORCES `mode: "dom"` — see `MapPointsMode`. */
    readonly renderMarker?: (row: Row) => React.ReactNode;
    readonly renderPopup?: (row: Row) => React.ReactNode;
    /** The HOVER readout's body. With none, the map still names the point from `name` and prints its
     *  `size` magnitude — see `MapChoroplethLayerSpec.renderTooltip`. */
    readonly renderTooltip?: (row: Row) => React.ReactNode;
    /**
     * Which time frame a row belongs to — R3 row 6, the time axis.
     *
     * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
     * the caller's rows are their own domain objects and the library must not reserve a field name in
     * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
     * date**, because formatting owns locale, zone and era and those belong to the app.
     *
     * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
     * legal beside an animated one.
     */
    readonly frame?: (row: Row) => string;
    /** A switch travels with its settings: `AtLeastOne` makes `{}` a type error, because an empty
     *  object is a second spelling of the default. */
    readonly cluster?: false | AtLeastOne<MapClusterOptions>;
    /** @default "auto" */
    readonly mode?: MapPointsMode;
}
/** How wide a heat kernel is. Ours, so it is a union — not MapLibre's pixel number, which is
 *  zoom-relative and means nothing at the call site. */
type MapHeatRadius = "tight" | "medium" | "wide";
/**
 * R3 row 9. Order density over Bangkok, complaint density, hotel supply.
 *
 * **No `renderPopup`, and the absence is the design**: a density surface has no features, so there is
 * nothing for a popup to be about. Its text alternative is a summary for the same reason.
 */
interface MapHeatmapLayerSpec<Row> extends MapLayerBase {
    readonly rows: readonly Row[];
    readonly position: (row: Row) => LngLatTuple;
    readonly weight?: (row: Row) => number;
    /** @default "medium" */
    readonly radius?: MapHeatRadius;
    /** @default the house heat ramp — multi-hue, because a density gradient has no swatch to match. */
    readonly ramp?: readonly string[];
    /**
     * Which time frame a row belongs to — R3 row 6, the time axis.
     *
     * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
     * the caller's rows are their own domain objects and the library must not reserve a field name in
     * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
     * date**, because formatting owns locale, zone and era and those belong to the app.
     *
     * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
     * legal beside an animated one.
     */
    readonly frame?: (row: Row) => string;
}
/** How heavy a route is drawn. */
type MapLineWeight = "hairline" | "sm" | "md" | "lg";
/**
 * R3 row 14. Breadcrumb tracks, O-D arcs, BTS/MRT lines, fibre routes.
 */
interface MapLinesLayerSpec<Row> extends MapLayerBase {
    readonly rows: readonly Row[];
    readonly key: (row: Row) => string;
    readonly path: (row: Row) => readonly LngLatTuple[];
    /** What this route is CALLED — see `MapPointsLayerSpec.name`. */
    readonly name?: (row: Row) => string;
    readonly tone?: MapTone | ((row: Row) => MapTone);
    /**
     * The caller's own word for each tone this layer paints — **what turns a colour encoding into a
     * readable one.**
     *
     * A `tone` FUNCTION is expressive and, on its own, unkeyable: `tone: (row) => row.status ===
     * "closing" ? "error" : "success"` puts red and green marks on the canvas, and the map has no way
     * to know that red means "closing". It shipped that way — the showcase's own kitchen sink painted
     * three tones with no key at all — and `legend.tsx`'s header names exactly that failure: a colour
     * whose meaning the reader has to guess is a picture of a distribution rather than a reading of
     * one.
     *
     * So the words come from the only place that has them. `Partial`, and keyed by the closed
     * `MapTone` union rather than by `string`, so a typo is a compile error and a tone you never paint
     * costs nothing. Supply it and the layer gets a legend section; omit it while painting more than
     * one tone and `dev-warn` says so, because a silent unkeyed encoding is the thing to avoid, not
     * the omission.
     *
     * A single fixed `tone` needs no entry: one colour that never varies encodes nothing, so there is
     * nothing to key.
     */
    readonly toneLabels?: Partial<Record<MapTone, string>>;
    /** @default "md" */
    readonly weight?: MapLineWeight;
    /**
     * The house rule vocabulary, reused **by name** (`src/lib/rule.ts` — `line` · `dashed` · `dot`), so
     * a route's texture and a `<Separator>`'s are one word.
     *
     * **Not the same PAINT**, and the difference is worth knowing: the rule system's texture is a
     * `background-image` gradient with pinned geometry, which cannot follow a corner; a MapLibre
     * `line-dasharray` can. The names transfer; the mechanism does not.
     */
    readonly texture?: RuleTexture;
    /**
     * Direction, as repeated glyphs along the line.
     *
     * A union beside `texture` and `curve`, which are the spec's two other decoration axes and both
     * name their off state; `arrows` was the odd one out, and one object with three axes spelled two
     * ways is how a caller writes `arrows: "none"` and gets a type error. `"forward"` follows the
     * path's own point order, which is the only direction the library can know.
     * @default "none"
     */
    readonly arrows?: "none" | "forward";
    /** An arc rather than a great circle, for origin–destination flows. Computed by us. */
    readonly curve?: "none" | "arc";
    readonly renderPopup?: (row: Row) => React.ReactNode;
    /**
     * Which time frame a row belongs to — R3 row 6, the time axis.
     *
     * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
     * the caller's rows are their own domain objects and the library must not reserve a field name in
     * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
     * date**, because formatting owns locale, zone and era and those belong to the app.
     *
     * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
     * legal beside an animated one.
     */
    readonly frame?: (row: Row) => string;
}
/** How a polygon layer is filled. `"wash"` is see-through by design: an `areas` layer is usually ON
 *  something. */
type MapAreaFill = "solid" | "wash" | "none";
/**
 * R3 row 2 — **24 of 38 cards**, and the second-largest gap the shipped component had.
 *
 * Arbitrary caller GeoJSON that is NOT a level in a hierarchy and carries NO value to bin: isochrone
 * MultiPolygons with islands, hand-drawn delivery zones, affected-area polygons, franchise
 * territories, catchment buffers.
 */
interface MapAreasLayerSpec extends MapLayerBase {
    readonly features: MapGeoJson$1;
    readonly tone?: MapTone | ((feature: JoinFeature) => MapTone);
    /**
     * The caller's own word for each tone this layer paints — **what turns a colour encoding into a
     * readable one.**
     *
     * A `tone` FUNCTION is expressive and, on its own, unkeyable: `tone: (row) => row.status ===
     * "closing" ? "error" : "success"` puts red and green marks on the canvas, and the map has no way
     * to know that red means "closing". It shipped that way — the showcase's own kitchen sink painted
     * three tones with no key at all — and `legend.tsx`'s header names exactly that failure: a colour
     * whose meaning the reader has to guess is a picture of a distribution rather than a reading of
     * one.
     *
     * So the words come from the only place that has them. `Partial`, and keyed by the closed
     * `MapTone` union rather than by `string`, so a typo is a compile error and a tone you never paint
     * costs nothing. Supply it and the layer gets a legend section; omit it while painting more than
     * one tone and `dev-warn` says so, because a silent unkeyed encoding is the thing to avoid, not
     * the omission.
     *
     * A single fixed `tone` needs no entry: one colour that never varies encodes nothing, so there is
     * nothing to key.
     */
    readonly toneLabels?: Partial<Record<MapTone, string>>;
    /** @default "wash" */
    readonly fill?: MapAreaFill;
    /** @default "hairline" */
    readonly outline?: MapOutline;
    readonly name?: (feature: JoinFeature) => string;
    readonly renderPopup?: (feature: JoinFeature) => React.ReactNode;
}
/** MapLibre's `ImageSource` takes exactly four corners, clockwise from top-left. Named rather than a
 *  positional array, because a mis-ordered corner renders a mirrored image and nothing errors. */
interface MapImageCorners {
    readonly topLeft: LngLatTuple;
    readonly topRight: LngLatTuple;
    readonly bottomRight: LngLatTuple;
    readonly bottomLeft: LngLatTuple;
}
type MapRasterSource = {
    readonly kind: "tilejson";
    readonly url: string;
} | {
    readonly kind: "tiles";
    readonly tiles: readonly string[];
    readonly minzoom?: number;
    readonly maxzoom?: number;
} | {
    readonly kind: "image";
    readonly url: string;
    readonly corners: MapImageCorners;
};
/**
 * R3 row 15, and card 8.7 — **the warehouse floor plan**.
 *
 * Flood extent, NDVI, satellite for landmark-finding — and the story that reframes the whole
 * component, because a floor plan proves the coordinate space does not have to be geography.
 */
interface MapRasterLayerSpec extends MapLayerBase {
    readonly source: MapRasterSource;
    /** A raster overlay carries its own credit, printed beside the basemap's. */
    readonly attribution?: string;
}
type MapChoroplethLayer<Row> = MapChoroplethLayerSpec<Row> & {
    readonly kind: "choropleth";
};
type MapPointsLayer<Row> = MapPointsLayerSpec<Row> & {
    readonly kind: "points";
};
type MapHeatmapLayer<Row> = MapHeatmapLayerSpec<Row> & {
    readonly kind: "heatmap";
};
type MapLinesLayer<Row> = MapLinesLayerSpec<Row> & {
    readonly kind: "lines";
};
type MapAreasLayer = MapAreasLayerSpec & {
    readonly kind: "areas";
};
type MapRasterLayer = MapRasterLayerSpec & {
    readonly kind: "raster";
};
/**
 * One layer, erased.
 *
 * The `any`s are the union's erasure and nothing more — a builder returns `MapPointsLayer<Branch>`,
 * and only the ARRAY's element type is widened to this. No caller ever sees `any` for a row.
 */
type MapLayer = MapChoroplethLayer<any> | MapPointsLayer<any> | MapHeatmapLayer<any> | MapLinesLayer<any> | MapAreasLayer | MapRasterLayer;
/** A choropleth — polygons coloured by a value, with the drill-down when `features` is a hierarchy. */
declare function choroplethLayer<Row>(spec: MapChoroplethLayerSpec<Row>): MapChoroplethLayer<Row>;
/** Points — pins, dots, graduated bubbles, clusters. */
declare function pointsLayer<Row>(spec: MapPointsLayerSpec<Row>): MapPointsLayer<Row>;
/** A density surface. */
declare function heatmapLayer<Row>(spec: MapHeatmapLayerSpec<Row>): MapHeatmapLayer<Row>;
/** Routes, tracks, flows. */
declare function linesLayer<Row>(spec: MapLinesLayerSpec<Row>): MapLinesLayer<Row>;
/** Arbitrary polygons that are not a level and carry no value. Non-generic — it takes features, not
 *  rows — and ships anyway, so a reader never has to remember which four of the six need a builder. */
declare function areasLayer(spec: MapAreasLayerSpec): MapAreasLayer;
/** Imagery, or a floor plan. Non-generic, for the reason `areasLayer` gives. */
declare function rasterLayer(spec: MapRasterLayerSpec): MapRasterLayer;

/** One row of a legend section. A discriminated shape, because a range and a category are read
 *  differently and only the range kind formats numbers. */
type MapLegendEntry = {
    readonly kind: "range";
    readonly id: string;
    readonly color: string;
    readonly from: number;
    readonly to: number;
    readonly last: boolean;
} | {
    readonly kind: "category";
    readonly id: string;
    readonly color: string;
    readonly label: string;
}
/** The unjoined swatch — an OUTLINE, because the map paints no fill there either. */
 | {
    readonly kind: "no-data";
    readonly id: string;
    readonly color: string;
};
interface MapScaleResolution {
    /** Join key → the resolved hex the polygon is filled with. A key absent from this map is unjoined
     *  and is deliberately left unpainted. */
    readonly colorByKey: ReadonlyMap<string, string>;
    readonly entries: readonly MapLegendEntry[];
    /** What the classes actually came out as — the legend renders `bins.length`, never a fixed six,
     *  because tie de-duplication makes the count dynamic. `undefined` for a categorical scale. */
    readonly bins?: BinResult;
    /** The denominator's own words, when `rate` is in play — `"per 100,000"`. Carried into the legend
     *  and the popup, or the map lies quietly. */
    readonly rateSuffix?: number;
}

/** The LAYOUT a section draws in — one labelled row per class, or one ramp strip with two ends. */
type MapLegendLayout = "stacked" | "compact";
/** The COLLAPSE, an axis of its OWN: whether the key has a toggle, and whether it starts collapsed.
 *  `"none"` names the off state rather than leaving it unspellable, and it is the default — a key
 *  that cannot be read at rest is R5 §F1's largest measured visual defect. */
type MapLegendCollapse = "none" | "open" | "closed";
/** Both axes, when a caller needs to set them together. `AtLeastOne` in the prop makes `{}` a type
 *  error, because an empty object is a second spelling of the default (`useTable`'s `paginate`). */
interface MapLegendOptions {
    /** @default "stacked" */
    readonly layout?: MapLegendLayout;
    /** @default "none" */
    readonly collapse?: MapLegendCollapse;
}
/** How the whole stack renders. A bare layout is the common case; `"none"` is no legend at all. */
type MapLegendDisplay = MapLegendLayout | "none" | AtLeastOne<MapLegendOptions>;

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
type MapTileSource = MapSourceBase & 
/** A TileJSON endpoint — what every hosted provider gives you. */
({
    readonly kind: "tilejson";
    readonly url: string;
}
/** Explicit tile URL templates, for a self-hosted build with no TileJSON in front of it. */
 | {
    readonly kind: "tiles";
    readonly tiles: readonly string[];
    readonly minzoom?: number;
    readonly maxzoom?: number;
}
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
});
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
declare const DEFAULT_MAP_SOURCE: MapTileSource;
/** The GeoJSON a `geojson` basemap draws — the same shape a drill-down `load` resolves to, so one
 *  collection serves both and there is no second geometry type to keep in step. */
type MapGeoJson = LevelData;

/** One point, ready to place. `row` is carried through so a popup and a marker renderer get the
 *  caller's own object rather than our copy of three of its fields. */
interface ProjectedPoint<Row = unknown> {
    readonly key: string;
    readonly position: LngLatTuple;
    readonly name?: string;
    readonly tone: MapTone;
    /** `undefined` when the layer has no `size` — the marker draws at its natural step. */
    readonly magnitude?: number;
    readonly row: Row;
}
/** One route, ready to draw. */
interface ProjectedLine<Row = unknown> {
    readonly key: string;
    readonly path: readonly LngLatTuple[];
    readonly name?: string;
    readonly tone: MapTone;
    readonly row: Row;
}
/** One weighted sample for a density surface. */
interface ProjectedWeight {
    readonly position: LngLatTuple;
    readonly weight: number;
}
/** What every projection carries, whatever it draws. */
interface ProjectionBase {
    readonly id: string;
    /** Already resolved: the layer's own `label`, or the kind's word from the labels cascade. */
    readonly label: string;
    readonly visible: boolean;
    readonly opacity: MapOpacity;
    readonly interactive: boolean;
    /** How many features this layer is currently PROJECTING. Rendered, not supplied — 15,000 clustered
     *  points render ~60 bubbles — which is why the scale dev-warn and the a11y budget both read it. */
    readonly renderedCount: number;
}
type MapLayerProjection = (ProjectionBase & {
    readonly kind: "choropleth";
    /** `undefined` before the first level has loaded. */
    readonly features?: MapGeoJson$1;
    readonly join?: JoinResult<any>;
    readonly scale?: MapScaleResolution;
    readonly joinProperty: string;
    /** Feature key → display name. Built from the level currently PAINTED, so the popup, the
     *  breadcrumb and the accessible table cannot disagree about what a region is called. */
    readonly nameByKey: ReadonlyMap<string, string>;
    readonly format: (value: number) => string;
    /** The level currently painted — its `label` is what the table's caption says. */
    readonly level: MapLevel;
    readonly loading: boolean;
    readonly error: unknown;
    readonly canDrill: boolean;
}) | (ProjectionBase & {
    readonly kind: "points";
    readonly points: readonly ProjectedPoint[];
    readonly marker: MapMarkerShape;
    readonly sizeRange: MapSizeRange;
    /** The measured span of `size.value`, so a bubble's radius is relative to the SET rather than
     *  to an absolute number that means nothing at a different scale. */
    readonly magnitudeRange?: readonly [number, number];
    readonly clustered: boolean;
}) | (ProjectionBase & {
    readonly kind: "heatmap";
    readonly weights: readonly ProjectedWeight[];
    readonly ramp?: readonly string[];
}) | (ProjectionBase & {
    readonly kind: "lines";
    readonly lines: readonly ProjectedLine[];
    readonly weight: MapLineWeight;
}) | (ProjectionBase & {
    readonly kind: "areas";
    readonly features: MapGeoJson$1;
    readonly toneByIndex: readonly MapTone[];
    readonly names: readonly string[];
}) | (ProjectionBase & {
    readonly kind: "raster";
});
/** The kind's own word, when a layer brought no `label`. Keyed by `MapLayerKind`, so a new member
 *  cannot be added without one. */
type MapKindLabels = Readonly<Record<MapLayer["kind"], string>>;

/** Why there is no map. A named union rather than a `boolean` pair, because the three answers are
 *  mutually exclusive and each one renders differently — `unsupported` is a permanent state with a
 *  static fallback, `error` offers a retry, `loading` offers neither. */
type MapEngineStatus = "loading" | "ready" | "unsupported" | "error";

/**
 * How the camera opens, and how it frames what it is given.
 *
 * ONE object, not `minZoom`/`maxZoom` at the top level — and not only for tidiness: `state:check`
 * rule 3 compares TOP-LEVEL NAMES between the hook's options and the component's props, so a name
 * that could plausibly live on both is a collision waiting to be introduced.
 */
interface MapCameraOptions {
    readonly center?: LngLatTuple;
    readonly zoom?: number;
    readonly bounds?: BoundsTuple;
    readonly zoomRange?: MapZoomRange;
    /**
     * The framing intent — R5 §A, where **~84% of every map canvas was measured as empty** and there
     * was no way to say "fill the frame".
     *
     * `"contain"` fits the whole extent inside the canvas with the chrome cleared (today's only
     * behaviour). `"cover"` fills the canvas and crops — right for a hero, wrong for a map whose job is
     * to show that two regions are far apart. `"none"` leaves the camera exactly where `center`/`zoom`
     * put it, which is what a story with a pinned literal camera needs.
     * @default "contain"
     */
    readonly fit?: MapFit;
    /**
     * How the OPENING FRAME arrives — the once-per-mount fit, and nothing else.
     *
     * `"instant"` (the default) paints the map already framed. `"fly"` restores the animated open.
     *
     * **The default is static because the animation has nothing true to show.** The engine cannot open
     * at a bbox — `MapInit` takes only `center`/`zoom` — so a fitted map opens at `[0, 0]` zoom 1 and is
     * corrected by a `fitBounds` issued after `load`. An arc there does not transition between two
     * states the reader cares about; it displays the empty Atlantic on the way out of it. Reduced
     * motion has always taken this path (`resolveFit`); this gives it a name and makes it the default.
     *
     * Only the opening move. A reader pressing "fit to data" or "reset" still gets an animation — there
     * the motion is doing real work, because it says how far the view moved. Under `fit: "cover"` the
     * animated open is one eased zoom rather than a flyTo curve, since cover is computed rather than
     * delegated.
     * @default "instant"
     */
    readonly intro?: MapIntro;
}

type MapFit = MapFitFraming | "none";
/**
 * One fit's options.
 *
 * **`fit` defaults to `"contain"`, and does NOT inherit `camera.fit`.** That is the whole meaning of
 * the word: a control called *fit to data* that returns a CROPPED view is not fitting, and under
 * `camera: { fit: "cover" }` it measurably was not — 25 of 90 markers finished entirely outside the
 * frame on the hero story. `"cover"` is the OPENING frame's intent, and `resetView` is what restores
 * it; the reader keeps a control that means "show me everything" and one that means "put it back",
 * and each does what its name says. _(This REVERSES "the framing intent travels with the fit": the
 * intent does travel — to the opening frame and to `resetView`, which pass it explicitly.)_
 */
interface MapFitOptions {
    /** How this one move looks. Defaults to `"fly"` because a fit a reader asked for is a move they
     *  need to SEE — the arc is what says how far the view went. The opening frame passes `"instant"`. */
    readonly intro?: MapIntro;
    /** @default "contain" */
    readonly fit?: MapFitFraming;
}

/** A numeric bound pair. Exported as an interface rather than left inline, because `props:check`
 *  cannot descend into an inline object literal — and invisibility is not a licence. */
interface MapZoomRange {
    readonly min?: number;
    readonly max?: number;
}
interface MapSelectionOptions {
    /** @default "single" */
    readonly mode?: "single" | "multiple";
    /** CONTROLLED selection — a table row hovering a region, R3 row 3's reverse direction. */
    readonly selected?: readonly MapFeatureRef[];
    /** `"isolate"` dims everything not selected rather than only outlining what is. @default "outline" */
    readonly emphasis?: "outline" | "isolate";
}
interface MapTimeFrame {
    /** Opaque, and matched by equality against a layer's `frame` accessor. */
    readonly key: string;
    /** Already formatted for display — the map never parses a date. */
    readonly label: string;
}
interface MapTimeOptions {
    readonly frames: readonly MapTimeFrame[];
    readonly defaultFrame?: string;
    /**
     * A switch travels with its settings.
     *
     * `fps` is genuinely OPEN — frames advance on a wall-clock interval and any positive rate is
     * meaningful, so no union could express it. It is therefore one of the values `props:check` cannot
     * reject, and the house rule (AGENTS §4) is that such a prop owes a dev-mode warning wherever a bad
     * value would otherwise be absorbed: `setInterval(…, 1000 / 0)` is `Infinity`, which never fires,
     * so the map simply stops advancing and reports nothing at all.
     */
    readonly playback?: false | AtLeastOne<{
        readonly fps?: number;
        readonly loop?: boolean;
    }>;
}
/**
 * A feature, addressed.
 *
 * **Always layer-qualified.** With N layers a bare feature id is ambiguous — a province code and a
 * branch id can collide, and the failure is silent: the wrong layer lights up.
 */
interface MapFeatureRef {
    readonly layerId: string;
    readonly featureId: string;
}
/**
 * Everything that is not the layer list — shared by the `layers` form and the one-layer shorthand,
 * so a field can never exist on one and not the other.
 */
interface UseMapViewBaseOptions {
    readonly camera?: AtLeastOne<MapCameraOptions>;
    readonly selection?: false | AtLeastOne<MapSelectionOptions>;
    readonly time?: false | AtLeastOne<MapTimeOptions>;
    /**
     * Reported after the drill **settles**, so a caller mirroring into a URL never records a
     * speculative frame. The tip of the stack moves at click time and the canvas moves when the data
     * lands; those are different moments and only the second one is true.
     */
    readonly onDrill?: (frames: readonly DrillFrame[]) => void;
    /** R3 row 3 — cross-filter OUT to the page, 19 of 38 cards. The highest value-per-line on the list:
     *  it is what makes the map a MEMBER of the dashboard rather than a picture of one. */
    readonly onSelect?: (refs: readonly MapFeatureRef[]) => void;
    /** Viewport cross-filter. Fired on SETTLE, never per frame — a per-frame callback recomputing a KPI
     *  is the single easiest way to make a map feel broken. */
    readonly onCameraSettle?: (camera: CameraPosition, bbox: BoundsTuple) => void;
    readonly onLayerToggle?: (layerId: string, visible: boolean) => void;
}
interface UseMapViewOptions extends UseMapViewBaseOptions {
    /** Ordered back-to-front. A NON-EMPTY tuple — a map with zero layers is not a thing, and the type
     *  says so rather than a runtime guard discovering it. */
    readonly layers: readonly [MapLayer, ...MapLayer[]];
}
interface MapLayerState {
    readonly id: string;
    readonly label: string;
    readonly kind: MapLayer["kind"];
    readonly visible: boolean;
    readonly opacity: MapOpacity;
    /** How many features this layer is currently PROJECTING — rendered, not supplied. */
    readonly renderedCount: number;
}
interface MapDrillState {
    readonly frames: readonly DrillFrame[];
    readonly level: string;
    /** How deep the data has actually SETTLED, versus how deep the stack claims to be. */
    readonly settledDepth: number;
    readonly canDrillUp: boolean;
    readonly loading: boolean;
}
interface MapTimeState {
    readonly frame: string;
    readonly frames: readonly MapTimeFrame[];
    readonly playing: boolean;
}
/** Where `fitTo` is aimed. A union rather than four methods: they are four spellings of one verb. */
type MapFitTarget = "data" | {
    readonly layerId: string;
} | {
    readonly bounds: BoundsTuple;
} | {
    readonly refs: readonly MapFeatureRef[];
};
interface UseMapViewResult {
    /**
     * Live per-layer state — **objects, not a `readonly string[]` of ids.**
     *
     * That is a deliberate typing choice rather than an accident: a bare string array is an open type
     * `props:check` would make us allowlist, and the object carries what a caller actually wants
     * anyway. The gate pushed the design somewhere better.
     */
    readonly layers: readonly MapLayerState[];
    readonly camera: CameraPosition;
    readonly bbox: BoundsTuple;
    readonly selected: readonly MapFeatureRef[];
    readonly drill: MapDrillState;
    readonly time?: MapTimeState;
    readonly status: MapEngineStatus;
    setLayerVisible(layerId: string, visible: boolean): void;
    setLayerOpacity(layerId: string, opacity: MapOpacity): void;
    select(refs: readonly MapFeatureRef[]): void;
    clearSelection(): void;
    drillInto(ref: MapFeatureRef): void;
    /**
     * Leave the current level.
     *
     * With no argument: up ONE, which is what the back button means. With a `to`, jump straight to
     * that DEPTH — `0` is the root — which is what makes the breadcrumb a navigation control rather
     * than a label. It shipped as one-level-only, so a four-level trail took three clicks to get home
     * and every crumb but the last was an inert `<span>`; a trail you cannot click is a picture of
     * where you are, not a way back.
     */
    drillUp(to?: number): void;
    setFrame(key: string): void;
    setPlaying(playing: boolean): void;
    setCamera(move: CameraMove): void;
    /** Frames a target. **CONTAINS by default** — `camera.fit: "cover"` is the opening frame's intent
     *  and does not travel here; `resetView` restores it. See `MapFitOptions`. */
    fitTo(target: MapFitTarget, options?: MapFitOptions): void;
    /**
     * Put the map back how it opened: drill trail to its root, layer overrides dropped, camera to the
     * OPENING frame. **Not** `fitTo("data")`, which frames whatever is drawn right now — see the
     * implementation for the one configuration in which the two coincide.
     */
    resetView(): void;
    /**
     * **Internal.** The seam `<DataMap>` uses to install the engine and to publish what it computes.
     *
     * Not part of the contract and not documented as one — a caller who reaches for it is past the line
     * the library draws. It is a property rather than a second return value because `state:check`
     * requires the hook to hand back ONE instance, and an instance that needs unpacking is two.
     */
    readonly internal: MapViewInternal;
}
/** What the component installs. See `UseMapViewResult.internal`. */
interface MapViewBridge {
    readonly handle: MapHandle;
    readonly padding: () => PaddingBox;
}
interface MapViewInternal {
    readonly projections: readonly MapLayerProjection[];
    readonly layerSpecs: readonly MapLayer[];
    readonly selectionMode: "single" | "multiple" | false;
    readonly emphasis: "outline" | "isolate";
    readonly cameraOptions: MapCameraOptions;
    /** Whether the time axis can be PLAYED, as opposed to only scrubbed — `playback: false` leaves the
     *  frames and drops the transport, and a play button that cannot play is worse than none. */
    readonly playbackEnabled: boolean;
    attach(bridge: MapViewBridge | undefined): void;
    setStatus(status: MapEngineStatus): void;
    /** The kind → word table, published by the component once the labels cascade has resolved. The
     *  hook keeps an English fallback so it stays renderable with no provider at all — which is the
     *  server case, and the case every unit test runs in. */
    setKindLabels(labels: MapKindLabels): void;
    reportCamera(camera: CameraPosition, bbox: BoundsTuple, settled: boolean): void;
    /** The drill's geometry, keyed by layer id — what the painter feeds to the engine. */
    readonly drillData: ReadonlyMap<string, MapGeoJson$1 | undefined>;
    /**
     * The bbox of every VISIBLE layer, or `undefined` while nothing has landed.
     *
     * The same answer `fitTo("data")` computes, exposed so `<DataMap>` can hand it to the ENGINE
     * CONSTRUCTOR — which is the only moment early enough to stop a fitted map painting the Atlantic
     * first. A method rather than a field because the walk is over every coordinate of every feature,
     * and the component asks once.
     */
    dataBounds(): BoundsTuple | undefined;
}
/** The general form: N layers, ordered back-to-front. */
declare function useMapView(options: UseMapViewOptions): UseMapViewResult;
/** One choropleth — see {@link ShorthandSpecs}. */
declare function useMapView<Row>(options: UseMapViewBaseOptions & {
    readonly choropleth: MapChoroplethLayerSpec<Row>;
}): UseMapViewResult;
/** One points layer. */
declare function useMapView<Row>(options: UseMapViewBaseOptions & {
    readonly points: MapPointsLayerSpec<Row>;
}): UseMapViewResult;
/** One heatmap. */
declare function useMapView<Row>(options: UseMapViewBaseOptions & {
    readonly heatmap: MapHeatmapLayerSpec<Row>;
}): UseMapViewResult;
/** One lines layer. */
declare function useMapView<Row>(options: UseMapViewBaseOptions & {
    readonly lines: MapLinesLayerSpec<Row>;
}): UseMapViewResult;
/** One areas layer. */
declare function useMapView(options: UseMapViewBaseOptions & {
    readonly areas: MapAreasLayerSpec;
}): UseMapViewResult;
/** One raster overlay. */
declare function useMapView(options: UseMapViewBaseOptions & {
    readonly raster: MapRasterLayerSpec;
}): UseMapViewResult;

/**
 * Which chrome the map draws.
 *
 * A closed set, all ours. MapLibre's own controls stay unmounted — but the REASON is design
 * consistency (one focus ring, one icon set, one token vocabulary), not reach: correction C1 found
 * that `MapOptions.locale` makes the engine's strings perfectly reachable, and we now pass it.
 */
type MapControl = "zoom" | "reset" | "fitData" | "layers" | "fullscreen" | "scale";
type MapTextAlternative = "sr-only" | "visible" | "responsive" | "none";
/** What renders when there is no WebGL, and on the server. */
type MapFallback = "text" | "none" | {
    readonly image: string;
    readonly alt: string;
};
/**
 * **Why `onSelect` is omitted, since `DataMapProps` declares none of its own.**
 *
 * It is a NAME-COLLISION guard, not a leftover. `onSelect` on a `<div>` is the DOM's text-selection
 * event; `onSelect` on this component's state channel — `useMapView({ onSelect })` — is *"a feature
 * was selected"*, which is what anyone writing it here would mean. Leaving the native one spellable
 * lets a caller write `<DataMap onSelect={…}>`, get no error, and never fire: the wrong event, on the
 * wrong object, silently. Omitting it turns that into a compile error that points at the hook.
 */
interface DataMapProps extends Omit<React.ComponentPropsWithoutRef<"div">, "onSelect"> {
    /**
     * The BASEMAP.
     *
     * **Optional, with a real default** — decision 5b: *"it's a map component, I want to see a map ALL
     * the time."* A caller who has not yet chosen a tile provider still gets a map. The default is
     * OpenFreeMap: keyless, accountless, free — and **donation-funded with no SLA**, so set this before
     * you ship anything load-bearing. `docs/components/data-map.md` carries the provider ladder.
     */
    source?: MapTileSource;
    /** The one state channel. REQUIRED — an optional instance is a second owner. */
    view: UseMapViewResult;
    /**
     * How the legend stack renders — **two independent axes travelling as one prop**, the way
     * `useTable`'s `paginate` carries a switch and its settings.
     *
     * The LAYOUT (`layout`):
     * - **`"stacked"`** — one labelled row per class. The full key, and the default.
     * - **`"compact"`** — the same classes as a contiguous ramp strip with its two ends labelled: three
     *   lines per section instead of `1 + N`, still readable at rest. A no-op on a CATEGORICAL section,
     *   whose classes have no order for two end labels to describe.
     *
     * The FOLD (`collapse`), which is a different question and so does NOT live in the same union:
     * - **`"none"`** (default) — no toggle. R5 §F1 measured a key that cannot be read at rest as the
     *   single highest-value visual defect on the shipped page, so collapsing is opt-in.
     * - **`"open"`** / **`"closed"`** — a toggle, starting open or collapsed.
     *
     * A bare string is the shorthand for that layout with no collapse; `"none"` is no legend at all.
     *
     * ```tsx
     * <DataMap legend="compact" />                              // small map, key still readable
     * <DataMap legend={{ layout: "stacked", collapse: "closed" }} />   // the full key, out of the way
     * ```
     * @default "stacked"
     */
    legend?: MapLegendDisplay;
    /** @default ["zoom", "reset", "fitData", "layers"] */
    controls?: readonly MapControl[];
    /**
     * The time axis's own chrome — play/pause ＋ a scrubber, drawn only when `useMapView({ time })` is
     * configured. `"none"` for a page that draws its own transport beside the map.
     *
     * **Called `transport`, not `time`, and the rename is the point.** `useMapView({ time })` is the
     * DATA — the frames, which key belongs to which row, whether it plays. This is the WIDGET that
     * drives it. Both were spelled `time`, so `time="none"` and `time: false` were two different
     * questions wearing one word, and `pnpm state:check`'s "a prop must not shadow a hook option" rule
     * could not see the collision (it reads `UseMapViewOptions`, whose snapshot body is only
     * `{ layers }` — the other seven options live on an unexported base interface).
     * @default "bar"
     */
    transport?: "bar" | "none";
    /**
     * The DOM projection of every layer.
     *
     * `"responsive"` is `sr-only` on a fine pointer and `visible` below the breakpoint — because on a
     * 390px screen a choropleth of 77 provinces is *pixels*, not information, and we are the only map
     * that holds the rows to offer instead.
     * @default "sr-only"
     */
    textAlternative?: MapTextAlternative;
    /** @default "text" */
    fallback?: MapFallback;
    /**
     * How the map takes wheel and touch gestures.
     *
     * `"cooperative"` — a wheel scrolls the PAGE unless ⌘/Ctrl is held, and a one-finger drag pans the
     * page rather than the map; the engine shows its own help text when someone tries. `"direct"` —
     * the map takes every gesture, which is right when it is the whole viewport and wrong the moment
     * it is a panel someone has to scroll past.
     *
     * A union rather than the `cooperativeGestures?: boolean` it shipped as: `false` is not "off", it
     * is a second real mode, and the `OverflowMode` precedent (AGENTS §4) says the off state gets a
     * name. Sibling axes on this component — `legend`, `transport`, `textAlternative`, `fallback` —
     * all name theirs.
     * @default "cooperative"
     */
    gestures?: "cooperative" | "direct";
    /**
     * The caller's own credit line, printed beside the basemap's — for the DATA, which is always
     * theirs. Defaults to nothing, because the library has no idea who to credit for it.
     *
     * The basemap's own credit is NOT this prop and cannot be turned off: a `tilejson`/`tiles` ground
     * always prints OSM/ODbL, and `basemapAttribution` is where that is decided. Previously this prop
     * DEFAULTED to the OSM line, which meant a map drawing the caller's own GeoJSON — no tiles, no
     * network — credited OpenStreetMap for geometry it had never touched.
     */
    attribution?: string;
    /** Per-instance copy overrides; wins over the app-wide `<JenosizeUIProvider labels>`. */
    labels?: MapLabels;
    /** The narrow house handle — camera, fit, hit test, redraw. Deliberately NOT the MapLibre instance. */
    onReady?: (handle: MapHandle) => void;
}
declare function DataMap({ source, view, legend, controls, transport, textAlternative, fallback, gestures, attribution, labels: labelOverrides, onReady, className, ...rest }: DataMapProps): React$1.JSX.Element;

export { type BinStrategy, type BoundsTuple, type CameraMove, type CameraPosition, DEFAULT_MAP_SOURCE, DataMap, type DataMapProps, type DrillFrame, type FitBoundsMove, type JoinFeature, type LevelData, type LevelFeature, type LngLatTuple, type MapAggregate, type MapAreaFill, type MapAreasLayerSpec, type MapCameraOptions, type MapCategory, type MapChoroplethLayerSpec, type MapClusterOptions, type MapControl, type MapDivergingRamp, type MapDivergingRampName, type MapDrillState, type MapEngineStatus, type MapFallback, type MapFeatureLabels, type MapFeatureRef, type MapFit, type MapFitFraming, type MapFitOptions, type MapFitTarget, type MapGeoJson$1 as MapGeoJson, type MapHandle, type MapHeatRadius, type MapHeatmapLayerSpec, type MapImageCorners, type MapIntro, MapLabels, type MapLayer, type MapLayerBase, type MapLayerKind, type MapLayerLegend, type MapLayerState, type MapLegendCollapse, type MapLegendDisplay, type MapLegendLayout, type MapLegendOptions, type MapLevel, type MapLevels, type MapLineWeight, type MapLinesLayerSpec, type MapMarkerShape, type MapOpacity, type MapOutline, type MapPointsLayerSpec, type MapPointsMode, type MapQuantitativeValue, type MapRamp, type MapRasterLayerSpec, type MapRasterSource, type MapScale, type MapSelectionOptions, type MapSizeRange, type MapStyleMode, type MapStylePart, type MapTextAlternative, type MapTileSource, type MapTimeFrame, type MapTimeOptions, type MapTimeState, type MapTone, type MapViewInternal, type MapZoomRange, type PaddingBox, type RenderedFeature, type UseMapViewBaseOptions, type UseMapViewOptions, type UseMapViewResult, areasLayer, choroplethLayer, heatmapLayer, linesLayer, pointsLayer, rasterLayer, useMapView };
