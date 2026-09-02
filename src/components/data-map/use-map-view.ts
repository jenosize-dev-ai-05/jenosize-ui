"use client";

/**
 * `useMapView()` — **the map's one state owner.**
 *
 * `<DataMap>` takes a `view` and nothing else that is data. That is the `useTable()` / `useForm()`
 * shape (`docs/api-policy.md` § one state owner), applied here because every stateful axis of a map
 * is *keyed by layer id and derived from layer data*: selection, drill position, layer visibility,
 * opacity, camera, time frame. A second channel would mean props that are silently dead and
 * duplicates that can disagree, and a dev-warn is the wrong fix — it polices a state the type
 * invented.
 *
 * The argument that actually settled it is R3 row 1's second half: *"two or more layers on one
 * canvas, **with a toggle and opacity**"*. **A toggle is state.** With `layers` as a prop, the map's
 * own layers control has nothing to write to, so the affordance ships dead unless the caller wires a
 * callback. With `layers` on the hook, `view.setLayerVisible(id, v)` exists for free.
 *
 * And independently: a visibility-gated map must be able to unmount and remount without losing where
 * the reader had panned to. **Only a hook-held camera survives that**, which is the mechanism the
 * WebGL context budget needs.
 *
 * ## What is here and what is NOT
 *
 * Here: the layer array, every override a control can write, the drill machine, the selection, the
 * time frame, the camera mirror, and the **projection** (`projection.ts`) that both the painter and
 * the accessible rendering read.
 *
 * Not here: anything that touches the engine. Those calls go through a **bridge** the component
 * installs on mount (`attach` below) and clears on unmount. Before it is installed — the server
 * render, and the first client render — the imperative methods are inert rather than throwing,
 * because a caller who calls `fitTo()` in an effect that runs before the map has loaded has not made
 * a mistake.
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";

import { devWarn, warnPositiveInt } from "../../lib/dev-warn";
import { useLocaleConfig } from "../../lib/locale";

import { LevelCache, backTarget, boundsOf, cacheKey, drillReducer, initialDrillState, settledFrame, tipFrame } from "./drill";
import { areasLayer, choroplethLayer, heatmapLayer, isLevels, linesLayer, pointsLayer, rasterLayer } from "./layers";
import { projectLayer } from "./projection";
import { MAP_STYLE_COLORS } from "./style-colors.generated";
import { useThemeMode } from "./use-theme-mode";

import type { DrillFrame, DrillState } from "./drill";
import type { BoundsTuple, CameraMove, CameraPosition, LngLatTuple, MapFitFraming, MapHandle, MapIntro, PaddingBox } from "./engine-types";
import type {
  MapAreasLayerSpec,
  MapChoroplethLayerSpec,
  MapGeoJson,
  MapHeatmapLayerSpec,
  MapLayer,
  MapLayerKind,
  MapLevel,
  MapLinesLayerSpec,
  MapOpacity,
  MapPointsLayerSpec,
  MapRasterLayerSpec,
} from "./layers";
import type { MapKindLabels, MapLayerProjection } from "./projection";
import type { MapEngineStatus } from "./use-map-engine";
import type { AtLeastOne } from "../../lib/at-least-one";

/* ── options ─────────────────────────────────────────────────────────────────────────────────── */

/**
 * How the camera opens, and how it frames what it is given.
 *
 * ONE object, not `minZoom`/`maxZoom` at the top level — and not only for tidiness: `state:check`
 * rule 3 compares TOP-LEVEL NAMES between the hook's options and the component's props, so a name
 * that could plausibly live on both is a collision waiting to be introduced.
 */
export interface MapCameraOptions {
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

/** Re-exported from `engine-types`, where `FitBoundsMove` also names it. See its declaration for
 *  why `"none"` is not a member. */
export type { MapFitFraming } from "./engine-types";

export type MapFit = MapFitFraming | "none";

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
export interface MapFitOptions {
  /** How this one move looks. Defaults to `"fly"` because a fit a reader asked for is a move they
   *  need to SEE — the arc is what says how far the view went. The opening frame passes `"instant"`. */
  readonly intro?: MapIntro;
  /** @default "contain" */
  readonly fit?: MapFitFraming;
}

export type { MapIntro } from "./engine-types";

/** A numeric bound pair. Exported as an interface rather than left inline, because `props:check`
 *  cannot descend into an inline object literal — and invisibility is not a licence. */
export interface MapZoomRange {
  readonly min?: number;
  readonly max?: number;
}

export interface MapSelectionOptions {
  /** @default "single" */
  readonly mode?: "single" | "multiple";
  /** CONTROLLED selection — a table row hovering a region, R3 row 3's reverse direction. */
  readonly selected?: readonly MapFeatureRef[];
  /** `"isolate"` dims everything not selected rather than only outlining what is. @default "outline" */
  readonly emphasis?: "outline" | "isolate";
}

export interface MapTimeFrame {
  /** Opaque, and matched by equality against a layer's `frame` accessor. */
  readonly key: string;
  /** Already formatted for display — the map never parses a date. */
  readonly label: string;
}

export interface MapTimeOptions {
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
  readonly playback?: false | AtLeastOne<{ readonly fps?: number; readonly loop?: boolean }>;
}

/**
 * A feature, addressed.
 *
 * **Always layer-qualified.** With N layers a bare feature id is ambiguous — a province code and a
 * branch id can collide, and the failure is silent: the wrong layer lights up.
 */
export interface MapFeatureRef {
  readonly layerId: string;
  readonly featureId: string;
}

/**
 * Everything that is not the layer list — shared by the `layers` form and the one-layer shorthand,
 * so a field can never exist on one and not the other.
 */
export interface UseMapViewBaseOptions {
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

export interface UseMapViewOptions extends UseMapViewBaseOptions {
  /** Ordered back-to-front. A NON-EMPTY tuple — a map with zero layers is not a thing, and the type
   *  says so rather than a runtime guard discovering it. */
  readonly layers: readonly [MapLayer, ...MapLayer[]];
}

/**
 * The **one-layer shorthand** — `useMapView({ choropleth: { … } })`.
 *
 * A map with a single layer is the common case and it paid for the general one twice: a builder call
 * AND a tuple. This spells the same thing with neither, and it is a SHORTHAND rather than a second
 * channel — the implementation calls the very same builder and hands the result to the very same
 * `layers` path, so there is no second code path that could disagree with the first.
 *
 * **Exactly one key, enforced by the TYPE rather than by a warning.** The six live on separate
 * overloads, so `{ choropleth, points }` matches one of them and the other is an excess property; a
 * `layers` beside a shorthand fails the same way. That is what keeps this inside the one-state-owner
 * rule instead of re-opening it — a dev-warn policing a state the type invented is the anti-pattern
 * AGENTS §4 names.
 *
 * **Why six overloads and not one options union.** A generic union target does not infer: the same
 * wall `layers.ts` documents for its six builders. Each overload is a single non-union target, so
 * `(row) => row.baht` types against the caller's own `Row` exactly as `choroplethLayer<Row>()` does.
 * Past one layer the shorthand stops being expressible and `layers` is the form — which is correct,
 * because two layers on one canvas is when the ORDER starts carrying meaning.
 */
type ShorthandSpecs = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the erasure `MapLayer` already uses; a caller never sees it.
  readonly choropleth?: MapChoroplethLayerSpec<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above.
  readonly points?: MapPointsLayerSpec<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above.
  readonly heatmap?: MapHeatmapLayerSpec<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above.
  readonly lines?: MapLinesLayerSpec<any>;
  readonly areas?: MapAreasLayerSpec;
  readonly raster?: MapRasterLayerSpec;
};

/** Kind → its builder. The builders stay the ONE place a spec becomes a layer, so the shorthand
 *  cannot attach a `kind` the general form would have attached differently. */
const SHORTHAND_BUILDERS: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- one erased table over the six generic builders.
  readonly [K in MapLayerKind]: (spec: any) => MapLayer;
} = {
  choropleth: choroplethLayer,
  points: pointsLayer,
  heatmap: heatmapLayer,
  lines: linesLayer,
  areas: areasLayer,
  raster: rasterLayer,
};

const SHORTHAND_KINDS = Object.keys(SHORTHAND_BUILDERS) as readonly MapLayerKind[];

/* ── result ──────────────────────────────────────────────────────────────────────────────────── */

export interface MapLayerState {
  readonly id: string;
  readonly label: string;
  readonly kind: MapLayer["kind"];
  readonly visible: boolean;
  readonly opacity: MapOpacity;
  /** How many features this layer is currently PROJECTING — rendered, not supplied. */
  readonly renderedCount: number;
}

export interface MapDrillState {
  readonly frames: readonly DrillFrame[];
  readonly level: string;
  /** How deep the data has actually SETTLED, versus how deep the stack claims to be. */
  readonly settledDepth: number;
  readonly canDrillUp: boolean;
  readonly loading: boolean;
}

export interface MapTimeState {
  readonly frame: string;
  readonly frames: readonly MapTimeFrame[];
  readonly playing: boolean;
}

/** Where `fitTo` is aimed. A union rather than four methods: they are four spellings of one verb. */
export type MapFitTarget = "data" | { readonly layerId: string } | { readonly bounds: BoundsTuple } | { readonly refs: readonly MapFeatureRef[] };

export interface UseMapViewResult {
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
export interface MapViewBridge {
  readonly handle: MapHandle;
  readonly padding: () => PaddingBox;
}

export interface MapViewInternal {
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
  readonly drillData: ReadonlyMap<string, MapGeoJson | undefined>;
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

/**
 * Whether two layer specs are the same DRAWING instruction.
 *
 * Only the fields that change the paint are compared, and every function-valued one is compared by
 * reference — which is correct for the same reason the whole memo is: a caller who re-creates
 * `position: (b) => …` inline every render has changed nothing, but we cannot know that, so a fresh
 * function counts as a change and the layer re-projects. That is the honest fallback, and it degrades
 * to the previous behaviour rather than to a wrong picture.
 *
 * ## Why it goes TWO levels, and why two is the ceiling
 *
 * It went one, and one was not enough for the shape every worked example is written in:
 *
 * ```tsx
 * useMapView({ choropleth: { features, rows, scale: { kind: "sequential", bins: "quantile", … } } })
 * ```
 *
 * `scale` is a nested literal, so it was a fresh object every render, so `sameSpec` said "different",
 * so the layer re-projected, so the painter re-ran `setSourceData`, so MapLibre never went idle. The
 * component's own header calls that outcome *"a hang with no error anywhere"*. One more level makes
 * `scale`, `cluster`, `size`, `joinOn` and `rate` compare by their CONTENTS.
 *
 * Two is the ceiling and the reason is cost, not taste: `rows` and `features` are the caller's whole
 * dataset, and walking them per render is the O(n) this memo exists to avoid — so an ARRAY is always
 * compared by reference, at any depth.
 *
 * **And it still cannot rescue a nested inline FUNCTION** — `value: (row) => row.baht` inside that
 * same `scale` literal is a new identity every render and may legitimately close over new state.
 * Nothing structural can tell those apart, which is why `warnUnstableSpec` exists: the case a
 * comparison cannot fix, a warning must report.
 */
function sameSpec(a: unknown, b: unknown, depth = 2): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  // An array is the caller's dataset. Reference equality, always — see the header.
  if (Array.isArray(a) || Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => (depth > 1 ? sameSpec(left[key], right[key], depth - 1) : left[key] === right[key]));
}

/**
 * How many consecutive cache MISSES on one layer, with its dataset unchanged, before we say so.
 *
 * Generous on purpose. A miss is not a bug — a drill, a frame change and a theme swap are all real
 * misses — so this must only fire for the pathological case: a spec that is structurally identical
 * every render and never equal, which is an inline function nested inside an inline object. Twelve
 * is past anything a settling map does and well short of a number a reader would wait through.
 */
const UNSTABLE_SPEC_MISSES = 12;

/**
 * The tripwire for the one failure `sameSpec` structurally cannot catch.
 *
 * AGENTS §4: a mistake a component absorbs silently owes a dev-warning, because the alternative is
 * that the caller wonders why. Here the symptom is uniquely bad — the map paints CORRECTLY and never
 * settles, so there is no wrong picture to notice, no error, and no clue except a fan that will not
 * stop. It is also what makes `data-map-idle` never latch, which is how it first showed up: as a
 * pixel harness timing out on a story that looked perfect.
 *
 * Warned ONCE per layer id per session — a message that repeats on every render is a second copy of
 * the same bug.
 */
const warnedUnstable = new Set<string>();

function warnUnstableSpec(layerId: string): void {
  if (warnedUnstable.has(layerId)) return;
  warnedUnstable.add(layerId);
  devWarn(
    `<DataMap> layer "${layerId}" has re-projected ${UNSTABLE_SPEC_MISSES} times without its data changing — its spec is a new object on every render. ` +
      `The usual cause is a function nested inside an inline literal (\`scale: { value: (row) => … }\`). ` +
      `Wrap the layer, or that accessor, in \`useMemo\`/\`useCallback\`: until then the painter re-uploads every source on every render and the map never reports idle.`
  );
}

const EMPTY_CAMERA: CameraPosition = { center: [0, 0], zoom: 1, bearing: 0, pitch: 0 };

/* The epsilons are `camera.ts`'s — see `reportCamera` for why a sub-pixel difference must not cost a
 * render, and for the loop that taught it. */
const CENTER_EPSILON = 1e-6;
const ZOOM_EPSILON = 1e-3;
const near = (a: number, b: number, epsilon: number) => Math.abs(a - b) < epsilon;

const sameCamera = (a: CameraPosition, b: CameraPosition): boolean =>
  near(a.center[0], b.center[0], CENTER_EPSILON) &&
  near(a.center[1], b.center[1], CENTER_EPSILON) &&
  near(a.zoom, b.zoom, ZOOM_EPSILON) &&
  near(a.bearing, b.bearing, ZOOM_EPSILON) &&
  near(a.pitch, b.pitch, ZOOM_EPSILON);

const sameBounds = (a: BoundsTuple, b: BoundsTuple): boolean => a.every((value, i) => near(value, b[i] ?? value, CENTER_EPSILON));
const EMPTY_BBOX: BoundsTuple = [-180, -85, 180, 85];

/** Frozen, so the no-layer fallback is one identity rather than a fresh array per render. Only a
 *  JS caller can reach it — every overload requires a layer. */
const EMPTY_LAYERS: readonly MapLayer[] = [];

/** The kind → word table, resolved by the component from the labels cascade and threaded in. A
 *  default exists so the hook can be unit-tested and server-rendered without a provider. */
const FALLBACK_KIND_LABELS: MapKindLabels = {
  choropleth: "Regions",
  points: "Locations",
  heatmap: "Density",
  lines: "Routes",
  areas: "Areas",
  raster: "Imagery",
};

/**
 * One drill machine per drillable choropleth layer.
 *
 * Keyed by layer id rather than held as one, because two hierarchies on one canvas is a real shape (a
 * sales tree and an org tree over the same country) and a single stack would silently interleave
 * them. The COST is bounded: a layer with static `features` has no machine at all.
 */
interface DrillMachine {
  readonly state: DrillState;
  readonly cache: LevelCache;
}

/** The general form: N layers, ordered back-to-front. */
export function useMapView(options: UseMapViewOptions): UseMapViewResult;
/** One choropleth — see {@link ShorthandSpecs}. */
export function useMapView<Row>(options: UseMapViewBaseOptions & { readonly choropleth: MapChoroplethLayerSpec<Row> }): UseMapViewResult;
/** One points layer. */
export function useMapView<Row>(options: UseMapViewBaseOptions & { readonly points: MapPointsLayerSpec<Row> }): UseMapViewResult;
/** One heatmap. */
export function useMapView<Row>(options: UseMapViewBaseOptions & { readonly heatmap: MapHeatmapLayerSpec<Row> }): UseMapViewResult;
/** One lines layer. */
export function useMapView<Row>(options: UseMapViewBaseOptions & { readonly lines: MapLinesLayerSpec<Row> }): UseMapViewResult;
/** One areas layer. */
export function useMapView(options: UseMapViewBaseOptions & { readonly areas: MapAreasLayerSpec }): UseMapViewResult;
/** One raster overlay. */
export function useMapView(options: UseMapViewBaseOptions & { readonly raster: MapRasterLayerSpec }): UseMapViewResult;

export function useMapView(options: UseMapViewBaseOptions & (ShorthandSpecs | { readonly layers: readonly [MapLayer, ...MapLayer[]] })): UseMapViewResult {
  const { camera: cameraOptions, selection, time, onDrill, onSelect, onCameraSettle, onLayerToggle } = options;

  /*
   * The shorthand collapses into the general form here and nowhere else, so everything below this
   * line sees one shape. Memoised on the SPEC's identity rather than rebuilt per render: a caller who
   * hoists their spec gets a stable array, and one who writes it inline is in exactly the position an
   * inline `layers` literal already puts them — which the projection cache below is built to absorb.
   */
  const shorthandKind = SHORTHAND_KINDS.find((kind) => (options as ShorthandSpecs)[kind] !== undefined);
  const shorthandSpec = shorthandKind ? (options as Record<string, unknown>)[shorthandKind] : undefined;
  const declared = "layers" in options ? options.layers : undefined;
  const synthesized = useMemo(
    () => (shorthandKind && shorthandSpec ? ([SHORTHAND_BUILDERS[shorthandKind](shorthandSpec)] as [MapLayer]) : undefined),
    [shorthandKind, shorthandSpec]
  );
  /* Neither form present is unreachable through the public overloads — a JS caller can still do it,
   * and an empty array here would fail the non-empty tuple invariant every reader below relies on. */
  const layers: readonly [MapLayer, ...MapLayer[]] | readonly MapLayer[] = declared ?? synthesized ?? EMPTY_LAYERS;

  const mode = useThemeMode();
  /* The provider publishes a **date-fns `Locale` object**, not a BCP-47 tag — it exists for weekday
   * names and date formats. The map needs a TAG twice over: `Intl.NumberFormat` takes one, and the
   * style's label expression turns it into an OpenMapTiles `name:<lang>` key. */
  const locale = useLocaleConfig().locale?.code ?? "en";

  /* ── the layer id invariant. One string does five jobs (§ `MapLayerBase.id`), so a duplicate
   *    corrupts the React key, the feature-state scope, the legend section, the a11y section and the
   *    toggle row all at once — and every one of those failures is silent. ── */
  useEffect(() => {
    const seen = new Set<string>();
    for (const layer of layers) {
      if (seen.has(layer.id))
        devWarn(
          `<DataMap> two layers share the id ${JSON.stringify(layer.id)}. Ids must be unique — one id keys the paint, the legend, the toggle and the accessible section.`
        );
      seen.add(layer.id);
    }
  }, [layers]);

  /* ── per-layer overrides: what a control writes ─────────────────────────────────────────────── */

  const [overrides, setOverrides] = useState<ReadonlyMap<string, { visible?: boolean; opacity?: MapOpacity }>>(() => new Map());

  const setLayerVisible = useCallback(
    (layerId: string, visible: boolean) => {
      setOverrides((current) => {
        const next = new Map(current);
        next.set(layerId, { ...next.get(layerId), visible });
        return next;
      });
      onLayerToggle?.(layerId, visible);
    },
    [onLayerToggle]
  );

  const setLayerOpacity = useCallback((layerId: string, opacity: MapOpacity) => {
    setOverrides((current) => {
      const next = new Map(current);
      next.set(layerId, { ...next.get(layerId), opacity });
      return next;
    });
  }, []);

  /* ── the drill machines ─────────────────────────────────────────────────────────────────────── */

  const drillable = useMemo(() => layers.filter((layer) => layer.kind === "choropleth" && isLevels(layer.features)), [layers]);

  const [machines, dispatchDrill] = useReducer(drillMachinesReducer, drillable, (initial) => {
    const map = new Map<string, DrillMachine>();
    for (const layer of initial) {
      if (layer.kind !== "choropleth" || !isLevels(layer.features)) continue;
      map.set(layer.id, { state: initialDrillState(layer.features.levels[0].key), cache: new LevelCache() });
    }
    return map as ReadonlyMap<string, DrillMachine>;
  });

  /* A machine per drillable layer, added when a layer appears. Removal is deliberately NOT done: a
   * layer that flickers out and back — the ordinary result of a caller re-deriving `layers` inside a
   * conditional — would otherwise lose its whole drill position and its cache. */
  useEffect(() => {
    for (const layer of drillable) {
      if (layer.kind !== "choropleth" || !isLevels(layer.features)) continue;
      if (!machines.has(layer.id)) dispatchDrill({ type: "ensure", layerId: layer.id, rootLevel: layer.features.levels[0].key });
    }
  }, [drillable, machines]);

  /* ── loading. The one effect that fetches, and every ordering invariant lives in `drill.ts`. ── */

  const loadRef = useRef(new Map<string, (level: string, parentId?: string) => Promise<MapGeoJson>>());
  useEffect(() => {
    const next = new Map<string, (level: string, parentId?: string) => Promise<MapGeoJson>>();
    for (const layer of layers) if (layer.kind === "choropleth" && isLevels(layer.features)) next.set(layer.id, layer.features.load);
    loadRef.current = next;
  }, [layers]);

  useEffect(() => {
    let cancelled = false;
    for (const [layerId, machine] of machines) {
      /* `"loading"` is a drill in flight; the second clause is the FIRST level, and it is not a
       * nicety — `initialDrillState` starts at `"idle"` with no data, so a `status === "loading"`
       * test alone never fetches the root. The symptom was a hierarchy map that painted its basemap,
       * reported idle, rendered no legend and no accessible rows, and swallowed every click: there
       * was nothing to hit-test against. Nothing errored, because nothing was ever asked for.
       *
       * It cannot loop: a success sets `data`, and a failure sets `"error"` — neither matches again. */
      const needsFirstLoad = machine.state.status === "idle" && machine.state.data === undefined;
      if (machine.state.status !== "loading" && !needsFirstLoad) continue;
      const load = loadRef.current.get(layerId);
      if (!load) continue;
      const frame = tipFrame(machine.state);
      const generation = machine.state.generation;
      void (async () => {
        try {
          const data = await load(frame.level, frame.parentId);
          if (cancelled) return;
          machine.cache.set(cacheKey(frame.level, frame.parentId), data);
          // The generation check happens INSIDE the reducer, at apply time — `AbortController` alone
          // cannot hold it, because an abort is best-effort and a response already sitting in a
          // resolved microtask still runs its `.then`.
          dispatchDrill({ type: "result", layerId, action: { type: "resolved", generation, data } });
        } catch (error) {
          if (cancelled) return;
          dispatchDrill({ type: "result", layerId, action: { type: "failed", generation, error } });
        }
      })();
    }
    return () => {
      cancelled = true;
    };
  }, [machines]);

  /* ── selection ──────────────────────────────────────────────────────────────────────────────── */

  const selectionMode = selection === false || selection === undefined ? ("single" as const) : (selection.mode ?? "single");
  const selectionEnabled = selection !== false;
  const emphasis = selection === false || selection === undefined ? ("outline" as const) : (selection.emphasis ?? "outline");
  const controlled = selection === false || selection === undefined ? undefined : selection.selected;

  const [uncontrolledSelection, setUncontrolledSelection] = useState<readonly MapFeatureRef[]>([]);
  const selected = controlled ?? uncontrolledSelection;

  const select = useCallback(
    (refs: readonly MapFeatureRef[]) => {
      if (!selectionEnabled) return;
      // Uncontrolled state is written even when a `selected` prop is present, so that a caller who
      // stops controlling mid-session does not snap back to whatever was selected before they
      // started. Same shape as every other controlled/uncontrolled pair in the library.
      setUncontrolledSelection(refs);
      onSelect?.(refs);
    },
    [selectionEnabled, onSelect]
  );

  const clearSelection = useCallback(() => select([]), [select]);

  /* ── time ───────────────────────────────────────────────────────────────────────────────────── */

  const timeOptions = time === false ? undefined : time;
  const frames = useMemo(() => timeOptions?.frames ?? [], [timeOptions]);
  /** Frames exist AND the caller has not switched the transport off. Published on the internal seam
   *  so the time bar can drop its play button without re-deriving the option shape. */
  const playbackEnabled = frames.length > 0 && timeOptions?.playback !== false;
  const [frame, setFrameState] = useState<string | undefined>(() => timeOptions?.defaultFrame ?? timeOptions?.frames?.[0]?.key);
  const [playing, setPlaying] = useState(false);

  /* A frame that no longer exists — the caller changed the series — falls back to the first rather
   * than filtering every layer down to nothing, which reads as a broken map rather than a stale one. */
  const activeFrame = frame !== undefined && frames.some((f) => f.key === frame) ? frame : frames[0]?.key;

  const setFrame = useCallback((key: string) => {
    setFrameState(key);
    // A scrub is a deliberate act, so it stops playback rather than fighting it. The alternative —
    // the head running away from the thumb the reader is dragging — is the classic scrubber defect.
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const playback = timeOptions?.playback;
    if (playback === false) return;
    const rawFps = playback && "fps" in playback ? playback.fps : undefined;
    // A clamp would HIDE the mistake; the warning reports it and then the clamp keeps the map alive.
    if (rawFps !== undefined) warnPositiveInt("DataMap", "useMapView({ time: { playback: { fps } } })", rawFps);
    const fps = rawFps !== undefined && Number.isFinite(rawFps) && rawFps > 0 ? rawFps : 2;
    const loop = (playback && "loop" in playback ? playback.loop : undefined) ?? true;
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
      1000 / Math.max(0.1, fps)
    );
    return () => clearInterval(timer);
  }, [playing, frames, timeOptions]);

  /* ── the engine bridge ──────────────────────────────────────────────────────────────────────── */

  const bridgeRef = useRef<MapViewBridge | undefined>(undefined);
  const [status, setStatus] = useState<MapEngineStatus>("loading");
  const [cameraPosition, setCameraPosition] = useState<CameraPosition>(EMPTY_CAMERA);
  const [bbox, setBbox] = useState<BoundsTuple>(EMPTY_BBOX);

  const attach = useCallback((bridge: MapViewBridge | undefined) => {
    bridgeRef.current = bridge;
  }, []);

  const onCameraSettleRef = useRef(onCameraSettle);
  onCameraSettleRef.current = onCameraSettle;

  /**
   * Publish where the camera is, and **bail when it has not moved.**
   *
   * The bail is not an optimisation, it is the loop guard. `getCamera()` builds a NEW object every
   * call, so an unguarded `setCameraPosition` is always a state change — and an effect that reports
   * once on mount therefore re-renders, which re-runs the effect, which reports again. React caught it
   * as "Maximum update depth exceeded", but the symptom on the page was subtler and worse: the map
   * painted fine and `data-map-idle` never latched, so the pixel harness timed out waiting for a map
   * that was working.
   *
   * The epsilons are `camera.ts`'s, for its reasons: `1e-6` degrees is ~11cm, well under a pixel at
   * any zoom this component supports, and zoom is a log scale so `1e-3` of a level is likewise
   * sub-pixel. A difference smaller than that cannot be seen and must not cost a render.
   */
  const reportCamera = useCallback((next: CameraPosition, nextBbox: BoundsTuple, settled: boolean) => {
    setCameraPosition((current) => (sameCamera(current, next) ? current : next));
    setBbox((current) => (sameBounds(current, nextBbox) ? current : nextBbox));
    // Fired on SETTLE only. A per-frame viewport callback recomputing a KPI row is the single easiest
    // way to make a map feel broken, and it is the one thing R1 found every analyst product avoiding.
    if (settled) onCameraSettleRef.current?.(next, nextBbox);
  }, []);

  const setCamera = useCallback((move: CameraMove) => {
    bridgeRef.current?.handle.setCamera(move);
  }, []);

  /* ── projection ─────────────────────────────────────────────────────────────────────────────── */

  const [kindLabels, setKindLabelsState] = useState<MapKindLabels>(FALLBACK_KIND_LABELS);

  /* Guarded by VALUE, not by identity. The component memoises its table on six strings, so this
   * should never fire twice with the same words — and if a future caller passes a fresh object per
   * render anyway, this is what stops it becoming a re-render loop rather than a bug report. */
  const setKindLabels = useCallback((next: MapKindLabels) => {
    setKindLabelsState((current) => {
      for (const key of Object.keys(next) as (keyof MapKindLabels)[]) if (current[key] !== next[key]) return next;
      return current;
    });
  }, []);

  const drillContext = useMemo(() => {
    const map = new Map<string, { features?: MapGeoJson; level: MapLevel; loading: boolean; error: unknown; canDrill: boolean }>();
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
        error: machine.state.status === "error" ? machine.state.error : undefined,
        // A level with no child below it is the bottom, and a click there must do nothing rather than
        // push a frame nothing can load.
        canDrill: index !== -1 && index < levels.length - 1,
      });
    }
    return map as ReadonlyMap<string, { features?: MapGeoJson; level: MapLevel; loading: boolean; error: unknown; canDrill: boolean }>;
  }, [layers, machines]);

  /**
   * The projections, **memoised per layer against the caller's own data identities.**
   *
   * This is the most load-bearing memo in the component, and the reason is a chain rather than a
   * micro-optimisation. A caller writes `layers` as an inline array literal — every worked example in
   * the docs does, and there is no way to ask them not to — so `layers` is a new array on every
   * render, and a naive `useMemo([layers])` recomputes every projection every time. Everything
   * downstream then re-runs on every render:
   *
   * - the **painter** calls `setSourceData` ＋ `setPaint` for every layer, so MapLibre is perpetually
   *   dirty, `map.loaded()` never returns true, `idle` never fires, and `data-map-idle` never latches.
   *   The map paints correctly and reports that it has not finished — a hang with no error anywhere,
   *   and the reason the pixel harness timed out on a story that looked perfect.
   * - the **DOM marker layer** re-places every marker every render.
   * - the legend and the text alternative rebuild every render.
   *
   * So the dependency set is **what the CALLER controls** — their `rows` array, their `features`, their
   * `scale` object — plus the state we own. Those are stable whenever the caller's data is stable,
   * which is the same contract `useTable` already asks of `rows`/`columns`. Comparing the whole layer
   * OBJECT would not work (it is new every render); comparing its contents would cost an O(n) walk of
   * every row on every render, which is what this avoids.
   */
  const projectionCache = useRef(new Map<string, { deps: readonly unknown[]; projection: MapLayerProjection; misses: number }>());
  const projections = useMemo(() => {
    const context = {
      mode,
      locale,
      kindLabels,
      noDataStroke: MAP_STYLE_COLORS[mode].dataNoDataStroke,
      overrides,
      drill: drillContext,
      frame: activeFrame,
    };
    const cache = projectionCache.current;
    const seen = new Set<string>();
    const out = layers.map((layer) => {
      seen.add(layer.id);
      const drillEntry = drillContext.get(layer.id);
      const override = overrides.get(layer.id);
      const deps: readonly unknown[] = [
        layer,
        // Named individually rather than relying on `layer` alone, because `layer` is the identity that
        // changes for free while these are the ones that mean something changed.
        "rows" in layer ? layer.rows : undefined,
        "features" in layer ? layer.features : undefined,
        "scale" in layer ? layer.scale : undefined,
        override?.visible,
        override?.opacity,
        drillEntry?.features,
        drillEntry?.loading,
        drillEntry?.level,
        mode,
        locale,
        kindLabels,
        activeFrame,
      ];
      const hit = cache.get(layer.id);
      // `layer` itself is in `deps` and is new every render, so a hit requires every OTHER entry to
      // match AND the spec to be EQUIVALENT — reference-equal when the caller memoises, structurally
      // equal two levels deep otherwise, and the else branch handles what neither can reach.
      if (hit && hit.deps.length === deps.length && hit.deps.every((value, i) => value === deps[i] || (i === 0 && sameSpec(hit.deps[0], deps[0])))) {
        hit.misses = 0;
        return hit.projection;
      }
      /* A miss whose DATASET is unchanged is the pathological one: the spec is a new object every
       * render and nothing structural can prove it equivalent. Counted rather than warned on sight,
       * because a drill, a frame change and a theme swap are all legitimate misses. */
      const sameData = hit !== undefined && hit.deps[1] === deps[1] && hit.deps[2] === deps[2] && hit.deps[6] === deps[6];
      const misses = sameData ? (hit?.misses ?? 0) + 1 : 0;
      if (misses >= UNSTABLE_SPEC_MISSES) warnUnstableSpec(layer.id);
      const projection = projectLayer(layer, context);
      cache.set(layer.id, { deps, projection, misses });
      return projection;
    });
    for (const id of cache.keys()) if (!seen.has(id)) cache.delete(id);
    return out;
  }, [layers, mode, locale, kindLabels, overrides, drillContext, activeFrame]);

  /**
   * `onUnmatched`, reported from an EFFECT — never from the join that computes it.
   *
   * The join runs inside the projection memo above, i.e. **during render**, so calling the caller's
   * callback from there is a render-phase side effect. The documented usage is the obvious one —
   * `onUnmatched: setUnmatched` — and the keys are a fresh array every join, so the setState never
   * converged and React threw *"Too many re-renders"* the moment the story scrolled into view. It
   * needed no interaction and no bad data: an inline `scale` object is enough to miss the projection
   * cache on every render, which is what turned one report into an unbounded chain.
   *
   * So the callback fires after commit, and only when the SET changes — compared as a signature
   * rather than by identity, because the array is rebuilt every projection. Two consequences worth
   * stating: a caller who fixes their keys is told (`[]`), which the old render-time call never did
   * since it was gated on a non-empty list; and an initial empty set is silent, because "nothing was
   * unmatched" is not news.
   */
  const reportedUnmatched = useRef(new Map<string, string>());
  useEffect(() => {
    for (const projection of projections) {
      if (projection.kind !== "choropleth" || !projection.join) continue;
      const layer = layers.find((l) => l.id === projection.id);
      const onUnmatched = layer?.kind === "choropleth" ? layer.onUnmatched : undefined;
      if (!onUnmatched) continue;
      const keys = projection.join.diagnostics.unmatchedRowKeys;
      const signature = keys.join("\u{0000}");
      if ((reportedUnmatched.current.get(projection.id) ?? "") === signature) continue;
      reportedUnmatched.current.set(projection.id, signature);
      onUnmatched(keys);
    }
  }, [projections, layers]);

  /* ── drill actions ──────────────────────────────────────────────────────────────────────────── */

  const lastDrilledRef = useRef<string | undefined>(undefined);

  const drillInto = useCallback(
    (ref: MapFeatureRef) => {
      const layer = layers.find((l) => l.id === ref.layerId);
      if (!layer || layer.kind !== "choropleth" || !isLevels(layer.features)) return;
      const machine = machines.get(ref.layerId);
      if (!machine) return;

      const settled = settledFrame(machine.state);
      const levels = layer.features.levels;
      const index = levels.findIndex((l) => l.key === settled.level);
      const child = index === -1 ? undefined : levels[index + 1];
      if (!child) return;

      const projection = projections.find((p) => p.id === ref.layerId);
      const parentLabel = projection?.kind === "choropleth" ? (projection.nameByKey.get(ref.featureId) ?? ref.featureId) : ref.featureId;
      const parentBounds = projection?.kind === "choropleth" ? boundsOfFeature(projection.features, layer.joinOn.feature, ref.featureId) : undefined;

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
          cached: machine.cache.get(cacheKey(child.key, ref.featureId)),
        },
      });
    },
    [layers, machines, projections]
  );

  const drillUp = useCallback(
    (to?: number) => {
      const layerId = lastDrilledRef.current ?? machines.keys().next().value;
      if (layerId === undefined) return;
      const machine = machines.get(layerId);
      const layer = layers.find((l) => l.id === layerId);
      if (!machine || !layer || layer.kind !== "choropleth" || !isLevels(layer.features)) return;
      /* `to` is a DEPTH, not a count — the breadcrumb knows which crumb was clicked, not how many
       * levels that is from here, and a count would go wrong the moment a speculative frame is on the
       * stack. Clamped rather than rejected: a stale crumb from a trail that has since shortened
       * should land at the root, not throw. */
      const depth = to === undefined ? backTarget(machine.state) : Math.max(0, Math.min(to, machine.state.stack.length - 1));
      if (depth < 0 || depth >= machine.state.stack.length) return;
      // Already there — a crumb for the level you are on is inert, and re-dispatching would refetch.
      if (to !== undefined && depth === machine.state.stack.length - 1) return;
      const target = machine.state.stack[depth];
      dispatchDrill({
        type: "result",
        layerId,
        action: { type: "back", to: depth, cached: target ? machine.cache.get(cacheKey(target.level, target.parentId)) : undefined },
      });
    },
    [layers, machines]
  );

  /* ── `onDrill`, reported on SETTLE ──────────────────────────────────────────────────────────── */

  const primaryDrill = useMemo(() => {
    const layerId = lastDrilledRef.current ?? machines.keys().next().value;
    const machine = layerId === undefined ? undefined : machines.get(layerId);
    if (!machine) return { frames: [] as readonly DrillFrame[], level: "", settledDepth: 0, canDrillUp: false, loading: false };
    return {
      frames: machine.state.stack,
      level: settledFrame(machine.state).level,
      settledDepth: machine.state.settledDepth,
      canDrillUp: machine.state.stack.length > 1,
      loading: machine.state.status === "loading",
    };
  }, [machines]);

  const onDrillRef = useRef(onDrill);
  onDrillRef.current = onDrill;
  const reportedRef = useRef<string>("");
  useEffect(() => {
    if (primaryDrill.loading) return;
    const settled = primaryDrill.frames.slice(0, primaryDrill.settledDepth + 1);
    const signature = settled.map((f) => `${f.level}:${f.parentId ?? ""}`).join(">");
    if (signature === reportedRef.current) return;
    reportedRef.current = signature;
    onDrillRef.current?.(settled);
  }, [primaryDrill]);

  /* ── `fitTo` ────────────────────────────────────────────────────────────────────────────────── */

  const dataBounds = useCallback(() => resolveFitTarget("data", internalRef.current?.projections ?? []), []);

  const fitTo = useCallback((target: MapFitTarget, options?: MapFitOptions) => {
    const bridge = bridgeRef.current;
    if (!bridge) return;
    const resolved =
      "bounds" in (typeof target === "object" ? target : {})
        ? (target as { bounds: BoundsTuple }).bounds
        : resolveFitTarget(target, internalRef.current?.projections ?? []);
    if (!resolved) return;
    /* **Neither `camera.fit` nor `camera.intro` is read here.** Both are the OPENING frame's, and a
     * fit is not an opening: reading `fit` made the crosshair CROP under `cover` (25 of 90 markers
     * off-frame), and reading `intro` would kill the arc that tells the reader the view moved. The
     * two callers who genuinely mean "the way it opened" — the opening frame and `resetView` — say so
     * by passing it. */
    bridge.handle.fitBounds({
      bounds: resolved,
      padding: bridge.padding(),
      fit: options?.fit ?? "contain",
      intro: options?.intro ?? "fly",
    });
  }, []);

  /* ── `resetView` ─────────────────────────────────────────────────────────────────────── */

  /**
   * Put the map back how it opened — which is **not** what `fitTo("data")` does, and the difference
   * is the whole reason both buttons exist.
   *
   * `fitTo("data")` answers *"show me everything currently drawn"*: it frames the CURRENT extent, at
   * the CURRENT drill level, with the CURRENT layer toggles. `resetView` answers *"put it back"* —
   * the drill trail unwinds to its root, every layer override is dropped, and the camera returns to
   * the OPENING frame, which for a caller who pinned `camera.center`/`camera.bounds` or asked for
   * `fit: "none"` is a literal camera no data fit can reproduce.
   *
   * They shipped as the same call, so the two coincided for exactly ONE configuration — a fitted map
   * sitting at its root level with no toggle touched — and on every other one the reset button was a
   * second crosshair wearing a different icon. Nothing could catch it: two controls calling one
   * method is not a type error, and no pixel baseline presses a button.
   *
   * **Deliberately NOT reset.** The selection: it is a cross-filter the PAGE owns — `onSelect` has
   * already moved a dashboard and `selection.selected` may be controlled, so clearing it here would
   * fight the caller rather than serve them. The time frame: a scrub is a question about the DATA,
   * not about the framing, and `reset` is a camera control.
   *
   * **The fit is DEFERRED past the unwind, not issued beside it.** Both happen in one event handler,
   * where `internal.projections` still holds the level being left — so an immediate `fitTo("data")`
   * frames the district the reader just asked to leave, and a root level that needs a fetch has no
   * geometry to frame at all yet. The flag is cleared by the effect below, once every machine has
   * settled.
   */
  const pendingResetFit = useRef(false);
  const resetView = useCallback(() => {
    let unwinding = false;
    for (const [layerId, machine] of machines) {
      // Already at the root AND settled there ⇒ nothing to unwind. Reading `stack.length` alone would
      // miss a drill still in flight, whose tip is speculative (`settledDepth`).
      if (machine.state.stack.length === 1) continue;
      const root = machine.state.stack[0];
      dispatchDrill({
        type: "result",
        layerId,
        action: { type: "back", to: 0, cached: machine.cache.get(cacheKey(root.level, root.parentId)) },
      });
      unwinding = true;
    }
    // Visibility AND opacity, because both are what a control WROTE over the layer spec; dropping the
    // whole override map is the only spelling that cannot drift from the spec's own defaults.
    setOverrides((current) => (current.size === 0 ? current : new Map()));

    const options = internalRef.current?.cameraOptions ?? {};
    const intent = options.fit ?? "contain";
    /* The opening frame's own decision tree, read in `<DataMap>`'s order: a pinned camera wins, then a
     * pinned bbox, then the data. The MOTION is the reader's, not the intro's — `camera.intro` names
     * how the map OPENS, and reading it here would silently make the reset button a jump cut on every
     * statically-opening map, which is all of them by default. */
    if (intent === "none" || options.center !== undefined) {
      // `fit: "none"` with no pinned camera opens whereever the engine defaults to, and there is no
      // frame to restore — the unwind above is the whole of this reset.
      if (options.center !== undefined || options.zoom !== undefined) {
        setCamera({ center: options.center, zoom: options.zoom, transition: "fly" });
      }
      return;
    }
    const bridge = bridgeRef.current;
    if (options.bounds && bridge) {
      bridge.handle.fitBounds({
        bounds: options.bounds,
        padding: bridge.padding(),
        fit: intent,
        maxZoom: options.zoomRange?.max,
      });
      return;
    }
    // `intent` is the OPENING framing, and reset is the one control that means it — so unlike the
    // crosshair beside it, this fit passes it on.
    if (unwinding) pendingResetFit.current = true;
    else fitTo("data", { fit: intent });
  }, [fitTo, machines, setCamera]);

  /* The deferred half of `resetView`. Guarded by the ref rather than by its own state, so the
   * ordinary render — every render, since `machines` is compared by identity — costs one boolean
   * read. `"error"` counts as settled: a level that failed to load will not arrive later, and leaving
   * the camera pinned to the level the reader asked to leave is the worse of the two answers. */
  useEffect(() => {
    if (!pendingResetFit.current) return;
    for (const [, machine] of machines) if (machine.state.status === "loading") return;
    pendingResetFit.current = false;
    const intent = internalRef.current?.cameraOptions.fit ?? "contain";
    fitTo("data", { fit: intent === "none" ? "contain" : intent });
  }, [fitTo, machines]);

  /* ── the result ─────────────────────────────────────────────────────────────────────────────── */

  const layerStates = useMemo<readonly MapLayerState[]>(
    () => projections.map((p) => ({ id: p.id, label: p.label, kind: p.kind, visible: p.visible, opacity: p.opacity, renderedCount: p.renderedCount })),
    [projections]
  );

  const drillData = useMemo(() => {
    const map = new Map<string, MapGeoJson | undefined>();
    for (const [layerId, machine] of machines) map.set(layerId, machine.state.data);
    return map as ReadonlyMap<string, MapGeoJson | undefined>;
  }, [machines]);

  /**
   * **A STABLE identity, mutated in place.**
   *
   * Every field except the callbacks changes on most renders — `projections` is derived from a
   * `layers` array the caller writes inline, so it is a new object every time. A `useMemo` would
   * therefore hand out a new `internal` on every render, and every effect in `<DataMap>` that depends
   * on it — installing the bridge, subscribing to the camera — would tear down and re-subscribe on
   * every render. Combined with the camera report above, that was an infinite loop.
   *
   * So the object is created ONCE and its fields are assigned during render. That is safe here for a
   * specific reason rather than by luck: nothing READS these fields during render — they are read by
   * effects and by event handlers, i.e. after commit — so there is no torn state a concurrent render
   * could observe. `useRef` + assignment is the same pattern the callback refs above use, and it is
   * what `use-map-engine.ts` already does with `onReady`.
   */
  const internalRef = useRef<MapViewInternal | undefined>(undefined);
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
    dataBounds,
  };
  const internal = internalRef.current;
  const mutable = internal as {
    -readonly [K in keyof MapViewInternal]: MapViewInternal[K];
  };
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
    time: frames.length > 0 && activeFrame !== undefined ? { frame: activeFrame, frames, playing } : undefined,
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
    internal,
  };
}

/* ── the machines reducer ────────────────────────────────────────────────────────────────────── */

type DrillMachinesAction =
  | { readonly type: "ensure"; readonly layerId: string; readonly rootLevel: string }
  | { readonly type: "result"; readonly layerId: string; readonly action: Parameters<typeof drillReducer>[1] };

function drillMachinesReducer(current: ReadonlyMap<string, DrillMachine>, action: DrillMachinesAction): ReadonlyMap<string, DrillMachine> {
  if (action.type === "ensure") {
    if (current.has(action.layerId)) return current;
    const next = new Map(current);
    next.set(action.layerId, { state: initialDrillState(action.rootLevel), cache: new LevelCache() });
    return next;
  }
  const machine = current.get(action.layerId);
  if (!machine) return current;
  const state = drillReducer(machine.state, action.action);
  // Identity preserved on a no-op, so a discarded stale response costs no re-render at all — the
  // property `drill.ts`'s reducer was written to have, carried through this outer layer.
  if (state === machine.state) return current;
  const next = new Map(current);
  next.set(action.layerId, { ...machine, state });
  return next;
}

/* ── small helpers ───────────────────────────────────────────────────────────────────────────── */

/** The bbox of ONE feature, for the drill's `fitBounds`. Walks only the clicked polygon rather than
 *  the collection, which is what keeps a click on a tambon cheap at a 8,000-feature level. */
function boundsOfFeature(features: MapGeoJson | undefined, property: string, key: string): BoundsTuple | undefined {
  const feature = features?.features.find((f) => String(f.properties?.[property] ?? "") === key);
  if (!feature) return undefined;
  return boundsOf({ type: "FeatureCollection", features: [feature] });
}

function resolveFitTarget(target: MapFitTarget, projections: readonly MapLayerProjection[]): BoundsTuple | undefined {
  if (typeof target === "object" && "bounds" in target) return target.bounds;
  const wanted =
    target === "data"
      ? projections.filter((p) => p.visible)
      : "layerId" in target
        ? projections.filter((p) => p.id === target.layerId)
        : projections.filter((p) => target.refs.some((ref) => ref.layerId === p.id));

  const box = new BoundsAccumulator();
  for (const projection of wanted) extendBounds(box, projection);
  return box.result();
}

/**
 * A growing bbox.
 *
 * A tiny class rather than four `let`s threaded through a switch: the per-kind extension below is a
 * six-way switch, and a switch that `break`s inside a `for` loop is what the lint rule objects to —
 * for a good reason, since the `break` reads as leaving the loop.
 */
class BoundsAccumulator {
  #west = Infinity;
  #south = Infinity;
  #east = -Infinity;
  #north = -Infinity;
  #seen = false;

  take(lng: number, lat: number): void {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    this.#seen = true;
    this.#west = Math.min(this.#west, lng);
    this.#east = Math.max(this.#east, lng);
    this.#south = Math.min(this.#south, lat);
    this.#north = Math.max(this.#north, lat);
  }

  takeBox(box: BoundsTuple | undefined): void {
    if (!box) return;
    this.take(box[0], box[1]);
    this.take(box[2], box[3]);
  }

  result(): BoundsTuple | undefined {
    return this.#seen ? [this.#west, this.#south, this.#east, this.#north] : undefined;
  }
}

/** One layer's contribution to a fit. `raster` contributes nothing on purpose: an `image` source's
 *  corners live on the SPEC rather than the projection, and a tiled raster has no extent at all. */
function extendBounds(box: BoundsAccumulator, projection: MapLayerProjection): void {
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
