/**
 * **The only file in `src/` allowed to name `maplibre-gl`.**
 *
 * The same posture `src/components/carousel/engine.ts` holds with Embla,
 * `src/components/rich-text-editor/engine.ts` with Tiptap, `src/components/chart/primitives.ts`
 * with recharts, `src/components/date-picker/day-picker.tsx` with react-day-picker and
 * `src/components/table/use-table.ts` with TanStack: a real dependency does the behaviour, and none
 * of its vocabulary reaches a public type, a prop, a doc example or a playground snippet. Enforced
 * by `pnpm engine:check`, which carries two canaries for this row — the dynamic import below, and
 * the CSS side-effect import that is the easiest leak to add by accident.
 *
 * ## Containment is worth more here than anywhere else in the library
 *
 * MapLibre GL JS **6.4.1** (the plan guessed v5 — verified at install) measures **~1.0 MB minified**
 * as published: `dist/maplibre-gl.mjs` 554 kB ＋ `dist/maplibre-gl-shared.mjs` 471 kB. That is four
 * times the ~230 kB `00-overview.md` decision 3 estimated, and more than three times ProseMirror,
 * whose accidental inlining `tsup.config.ts` already tells a story about. It is also **ESM-only**
 * (no `main`, only `exports.import`). So `maplibre-gl` is in tsup's `external` **by pattern**, added
 * in the same commit as the dependency.
 *
 * ## Every engine call is a function HERE. That is the containment, not a mirror of it.
 *
 * The first draft declared a structural `MapEngineInstance` listing the methods the component calls,
 * and cast the real instance to it. That is worse than useless: a hand-written mirror still compiles
 * after an upstream rename, so it converts a build error into a runtime one. Instead the instance is
 * **opaque** outside this file, and each call below is written against MapLibre's REAL types — so an
 * upstream rename is a `pnpm typecheck` failure, here, where the header explains the engine.
 *
 * ## The engine is loaded DYNAMICALLY, and that is not a bundle optimisation
 *
 * A `"use client"` component still renders on the server in Next.js — the first pass runs in Node.
 * So the engine may not be a static import: it is `await import("maplibre-gl")` **inside an effect**,
 * the module is never evaluated during `renderToString`, and the server render is the static
 * fallback rather than a crash.
 *
 * Measured, because `02-engine-and-style.md` §2.3 said verify rather than assume: a bare
 * `await import("maplibre-gl")` in plain Node **does not throw** (85 exports, `Map` is a function),
 * so module scope is DOM-free in v6. `new Map()` is a different matter and needs a real container.
 * The dynamic import therefore buys something narrower than "the module explodes on the server": it
 * keeps ~1 MB out of the server bundle, and keeps that measurement from being a thing anyone has to
 * re-verify on every upgrade.
 *
 * ## What we deliberately do NOT take, so nobody "restores" it
 *
 * - **`maplibre-gl/dist/maplibre-gl.css`** — 81 kB, and every rule in it styles chrome we do not
 *   mount. Our zoom/compass/fullscreen controls are `Button`/`ButtonUtility` ＋ catalogue icons, the
 *   popup is a `<Card>` in a `<Popover>`, the attribution is ours. MapLibre's `NavigationControl`
 *   hard-codes English `aria-label`s — an unreachable string a caller cannot translate, which is
 *   exactly what `pnpm i18n:check` exists to catch.
 * - **`maplibreLogo`** — opt-in upstream, left off. OSM/ODbL attribution is legally required and is
 *   ours to render; MapLibre's logo is not required at all.
 * - **`NavigationControl` / `GeolocateControl` / `FullscreenControl` / `ScaleControl` /
 *   `AttributionControl`** — see above. The attribution TEXT ships; the WIDGET does not.
 * - **`maplibre-gl-rtl-text`** — it does not help Thai. Thai is LTR; that plugin is for
 *   Arabic/Hebrew, and reaching for it is a plausible wrong turn (`02-engine-and-style.md` §4.3).
 */
import type {
  BoundsTuple,
  CameraMove,
  CameraPosition,
  FitBoundsMove,
  LngLatTuple,
  MapEngineInstance,
  MapEventName,
  MapInit,
  PaddingBox,
  RenderedFeature,
  Unsubscribe,
} from "./engine-types";
import type { LngLatBoundsLike, MapOptions, Map as MapLibreMap, Marker as MapLibreMarker, MarkerOptions, StyleSpecification } from "maplibre-gl";

/** The module, as this file uses it. Only `Map` is named — every control MapLibre exports stays
 *  unreachable from here, which is the mechanical half of "we build the chrome". */
/* eslint-disable @typescript-eslint/naming-convention -- `Map` is upstream's export name and a
 * constructor; renaming it here would mean this file no longer says what it wraps. */
interface EngineModule {
  readonly Map: new (options: MapOptions) => MapLibreMap;
  readonly Marker: new (options: MarkerOptions) => MapLibreMarker;
}
/* eslint-enable @typescript-eslint/naming-convention */

/** The two casts that define the boundary, both in this file and nowhere else. */
const wrap = (map: MapLibreMap): MapEngineInstance => map as unknown as MapEngineInstance;
const raw = (instance: MapEngineInstance): MapLibreMap => instance as unknown as MapLibreMap;

/** One in-flight promise, shared. `import()` already dedupes at the module-registry level; this
 *  dedupes the *await*, so two map components mounting in the same tick share one load and a second mount
 *  can skip its loading state entirely rather than flashing a spinner for nothing. */
let enginePromise: Promise<EngineModule> | undefined;

/** Loads the engine. Safe to call from an effect; never call it during render. */
export async function loadEngine(): Promise<EngineModule> {
  // Assigned as a PROMISE rather than awaited here, so two concurrent callers share one load
  // instead of racing to start a second `import()`. The `async` IIFE keeps `unicorn/prefer-await`
  // satisfied without giving up that sharing.
  enginePromise ??= (async () => {
    const m = await import("maplibre-gl");
    return { Map: m.Map, Marker: m.Marker } as EngineModule;
  })();
  return enginePromise;
}

/** True once the engine module has been loaded in this document, so a second mount can skip the
 *  loading state. A flash that conveys nothing is worse than no flash. */
export function isEngineLoaded(): boolean {
  return enginePromise !== undefined;
}

/**
 * Is there a usable renderer? **MapLibre v5 dropped WebGL 1**, so this probes `webgl2`
 * specifically — and it is not a formality: a locked-down browser, a headless container, a VM with
 * no GPU, or a tab whose context was discarded (§2.2 — browsers cap live WebGL contexts, commonly
 * around 16) all land here. `false` means render the static fallback, never an empty box.
 *
 * v6 exports **no `supported()`** — the old `maplibregl.supported()` is gone, so a call to it would
 * have been `undefined` and this check would have silently answered "yes, always".
 */
export function isEngineSupported(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    // Release it immediately: a probe that holds a context counts against the browser's cap, so a
    // page with a few probes and a few maps could lose a real map to its own feature detection.
    const lose = gl?.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

/**
 * Drop keys whose value is `undefined`.
 *
 * **Not tidiness — a landmine.** In MapLibre v6, passing an option explicitly as `undefined` is NOT
 * the same as omitting it: `map.fitBounds(b, { maxZoom: undefined })` does arithmetic on that
 * `undefined`, produces `NaN`, and **throws** `Invalid LngLat object: (NaN, NaN)`, which in React
 * takes the whole component down to an error boundary. Isolated by bisecting the option bag against
 * a live instance — the same call without the key works and lands the camera correctly.
 *
 * Every option object built from optional props therefore goes through here. The shape
 * `{ zoom: props.zoom }` is exactly how an optional prop becomes an explicit `undefined`, so this is
 * the common case rather than the exotic one.
 */
function defined<T extends Record<string, unknown>>(options: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined) out[key] = value;
  }
  return out as Partial<T>;
}

const lngLat = (t: LngLatTuple): [number, number] => [t[0], t[1]];
const bounds = (b: BoundsTuple): LngLatBoundsLike => [
  [b[0], b[1]],
  [b[2], b[3]],
];
const padding = (p: PaddingBox | undefined) => (p ? { top: p.top, right: p.right, bottom: p.bottom, left: p.left } : undefined);

/**
 * Constructs a map. **Call from an effect, never from render or `useMemo`.**
 *
 * React 19 StrictMode mounts, unmounts and re-mounts in dev. A `new Map()` without a matching
 * `destroyMap()` in the cleanup leaves an orphaned WebGL context AND a second canvas stacked on the
 * first — the symptom is that the playground looks fine, one map is dead, and pointer events go to
 * whichever is on top. Invisible to jsdom, so no unit test can catch it; `destroyMap` is
 * idempotent for the same reason.
 */
export function createMap(engine: EngineModule, init: MapInit): MapEngineInstance {
  // Lifted out of the options literal: the framing pair is only ever set together, and inlining it
  // buried a `defined(padding(...))` three calls deep inside the `new Map({...})` argument.
  const framing = init.bounds ? defined({ padding: padding(init.fitPadding), maxZoom: init.fitMaxZoom }) : undefined;
  const map = new engine.Map(
    defined({
      container: init.container,
      style: init.style as StyleSpecification,
      center: init.center ? lngLat(init.center) : [0, 0],
      zoom: init.zoom ?? 1,
      bearing: init.bearing ?? 0,
      pitch: init.pitch ?? 0,
      minZoom: init.minZoom,
      maxZoom: init.maxZoom,
      maxBounds: init.maxBounds ? bounds(init.maxBounds) : undefined,
      // MapLibre lets `bounds` override `center`/`zoom`, and it resolves BEFORE the first paint —
      // which is the whole point: nothing else can put the opening frame in front of the reader
      // rather than behind a post-`load` correction.
      bounds: init.bounds ? bounds(init.bounds) : undefined,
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
      locale: init.locale as Record<string, string> | undefined,
    }) as MapOptions
  );
  return wrap(map);
}

/** Tears a map down. **Idempotent** — StrictMode's double cleanup must not throw, and neither must
 *  a cleanup that races a failed load. */
export function destroyMap(instance: MapEngineInstance | undefined): void {
  if (!instance) return;
  const map = raw(instance);
  try {
    map.remove();
  } catch {
    // Already removed, or the context was lost from under us. Nothing to recover and nothing to say.
  }
}

/** Subscribe. Returns the unsubscribe, so an effect's cleanup cannot drift from its subscription. */
export function onMapEvent(instance: MapEngineInstance, event: MapEventName, listener: (payload?: unknown) => void): Unsubscribe {
  const map = raw(instance);
  map.on(event, listener as never);
  return () => {
    try {
      map.off(event, listener);
    } catch {
      // The map is gone; the listener went with it.
    }
  };
}

export function isStyleLoaded(instance: MapEngineInstance): boolean {
  try {
    // `=== true` rather than a bare return: v6 types this `boolean | void`, and `void` here means
    // "no style has been set yet", which is a NO for every caller's purpose.
    return raw(instance).isStyleLoaded() === true;
  } catch {
    return false;
  }
}

export function getCamera(instance: MapEngineInstance): CameraPosition {
  const map = raw(instance);
  const c = map.getCenter();
  return { center: [c.lng, c.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
}

/**
 * Apply a camera move. `transition` decides which engine call is used, and the caller is expected to
 * have already collapsed it to `"jump"` when `prefers-reduced-motion` is set — that collapse belongs
 * to the component (which can read the media query and re-render) rather than to this file.
 */
export function moveCamera(instance: MapEngineInstance, move: CameraMove): void {
  const map = raw(instance);
  const target = defined({
    center: move.center ? lngLat(move.center) : undefined,
    zoom: move.zoom,
    bearing: move.bearing,
    pitch: move.pitch,
    padding: padding(move.padding),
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

/**
 * Frame a bounding box.
 *
 * **Two guards, and both are load-bearing rather than defensive noise.**
 *
 * MapLibre computes the camera from `(width - padding.left - padding.right)`. When that goes to zero
 * or negative it produces `Invalid LngLat object: (NaN, NaN)` and **throws**, taking the whole
 * component down to an error boundary. Both inputs can legitimately be degenerate:
 *
 * - **The container can be 0×0** — a map inside a hidden tab panel, a collapsed drawer, or one that
 *   simply has not been laid out on the frame the data lands. Observed on the playground page, where
 *   nine maps mount at once and the ones inside a closed `<ExampleBlock>` preview have no box.
 * - **The bbox can be degenerate** — a level with a single point feature has zero width and height.
 *
 * So: skip entirely when there is no room, and shrink the padding to fit rather than refusing.
 *
 * **Returns whether it actually fitted**, which is not a nicety: a map whose container is 0×0 on the
 * frame its data lands would otherwise be marked "framed" and never move again — the whole map
 * renders correctly at the engine's default camera in the Atlantic. The caller retries on the next
 * resize, and only then records it as framed.
 */
export function fitBounds(instance: MapEngineInstance, move: FitBoundsMove): boolean {
  if (move.bounds.some((n) => !Number.isFinite(n))) return false;

  const map = raw(instance);
  const container = map.getContainer();
  const width = container?.clientWidth ?? 0;
  const height = container?.clientHeight ?? 0;
  // Nothing to fit into. Not an error — the map simply is not on screen yet.
  if (width <= 0 || height <= 0) return false;

  const requested = move.padding;
  let fitted = requested;
  if (requested) {
    // Halve-and-clamp rather than drop: a narrow container should still clear what chrome it can.
    const horizontal = requested.left + requested.right;
    const vertical = requested.top + requested.bottom;
    const scaleX = horizontal > 0 ? Math.min(1, (width * 0.8) / horizontal) : 1;
    const scaleY = vertical > 0 ? Math.min(1, (height * 0.8) / vertical) : 1;
    fitted = {
      top: Math.floor(requested.top * scaleY),
      right: Math.floor(requested.right * scaleX),
      bottom: Math.floor(requested.bottom * scaleY),
      left: Math.floor(requested.left * scaleX),
    };
  }

  try {
    /* `linear` + `duration: 0` is how MapLibre spells "do not animate"; `intro` is what WE call the
     * axis. The translation happens HERE, at the adapter, which is this file's whole job — it used to
     * happen at every call site via a `resolveIntro()` helper that spread engine option names into a
     * public type, which is how `linear` became part of the public API in the first place. */
    const instant = move.intro === "instant";
    const linear = instant ? true : undefined;
    const duration = move.duration ?? (instant ? 0 : undefined);
    if (move.fit !== "cover") {
      map.fitBounds(bounds(move.bounds), defined({ padding: padding(fitted), duration, maxZoom: move.maxZoom, linear }));
      return true;
    }

    /* COVER, in one animation rather than a fit followed by a zoom.
     *
     * MapLibre has no cover mode, and "fitBounds then zoom in" is two animations the reader watches
     * fight each other. So the contain camera is COMPUTED (`cameraForBounds`) and the aspect mismatch
     * is added to its zoom before a single move is issued.
     *
     * The delta is exact rather than a fudge factor: contain scales by `min(w/xs, h/ys)` and cover by
     * `max(…)`, so the zoom difference is `|log2((w·ys)/(h·xs))|` — the log of the aspect ratio
     * between the canvas and the data, in MERCATOR units (which is why `y` goes through the
     * projection rather than being a latitude difference; a degree of latitude is not a constant
     * distance on the plane). */
    const camera = map.cameraForBounds(bounds(move.bounds), defined({ padding: padding(fitted), maxZoom: move.maxZoom }));
    if (!camera || camera.zoom === undefined) {
      map.fitBounds(bounds(move.bounds), defined({ padding: padding(fitted), duration, maxZoom: move.maxZoom, linear }));
      return true;
    }
    const [west, south, east, north] = move.bounds;
    const mercatorY = (lat: number) => {
      const clamped = Math.max(-85.05, Math.min(85.05, lat));
      const sin = Math.sin((clamped * Math.PI) / 180);
      return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
    };
    const spanX = Math.abs(east - west) / 360;
    const spanY = Math.abs(mercatorY(north) - mercatorY(south));
    const usableWidth = Math.max(1, width - (fitted?.left ?? 0) - (fitted?.right ?? 0));
    const usableHeight = Math.max(1, height - (fitted?.top ?? 0) - (fitted?.bottom ?? 0));
    const delta = spanX > 0 && spanY > 0 ? Math.abs(Math.log2((usableWidth * spanY) / (usableHeight * spanX))) : 0;
    // Capped: a degenerate bbox (one point, a single-province level) makes the ratio explode, and a
    // 12-level jump reads as a bug rather than as framing.
    const zoom = Math.min((move.maxZoom ?? 24) + 4, camera.zoom + Math.min(delta, 3));
    map.easeTo(defined({ center: camera.center, zoom, duration }));
    return true;
  } catch {
    // A degenerate bbox (one point feature) can still defeat the arithmetic. A map that did not move
    // is a far better outcome than a component that unmounted into an error boundary.
    return false;
  }
}

/* ── sources, layers and feature-state ─────────────────────────────────────────
 *
 * The drill-down's whole imperative surface. Four rules live here rather than at the call site,
 * because each one is a defect class that a hand-rolled version gets wrong
 * (`03-drilldown-state.md` §1):
 *
 * - a source and its layers are added and removed as ONE unit, in the order the engine demands
 * - `removeSource` before `removeLayer` THROWS — so removal is always layers-first
 * - updating data is `setData` on the existing source, never remove-and-re-add, which drops a frame
 * - hover/selected paint goes through `feature-state`, never through re-serialising the source
 */

/**
 * Add a source and its layers together.
 *
 * `beforeLayerId` is the data seam (`DATA_INSERTION_LAYER_ID`): a layer appended to the end of the
 * document paints **over every label**, which is the single most common choropleth defect — the
 * province names vanish under the data.
 */
export function addSource(instance: MapEngineInstance, id: string, spec: unknown, layers: readonly unknown[] = [], beforeLayerId?: string): void {
  const map = raw(instance);
  map.addSource(id, spec as Parameters<MapLibreMap["addSource"]>[1]);
  for (const layer of layers) {
    // `before` is passed only when the seam actually exists: MapLibre THROWS on an unknown id, and a
    // throw at the moment new data lands is worse than losing the stacking order.
    const before = beforeLayerId && map.getLayer(beforeLayerId) ? beforeLayerId : undefined;
    map.addLayer(layer as Parameters<MapLibreMap["addLayer"]>[0], before);
  }
}

/**
 * Remove a source and its layers. **Layers first — always.**
 *
 * `removeSource` while a layer still references it throws
 * (`Source "x" cannot be removed while layer "y" is using it`), and the level-change path runs this
 * on every drill. `MockMap` reproduces that throw on purpose, so a test written against the wrong
 * order fails instead of passing.
 */
export function removeSourceAndLayers(instance: MapEngineInstance, id: string, layerIds: readonly string[]): void {
  const map = raw(instance);
  for (const layerId of layerIds) {
    try {
      if (map.getLayer(layerId)) map.removeLayer(layerId);
    } catch {
      // Already gone — a style swap may have taken it.
    }
  }
  try {
    if (map.getSource(id)) map.removeSource(id);
  } catch {
    // Same.
  }
}

/**
 * Replace a source's data in place.
 *
 * Remove-and-re-add would drop a frame (a visible white flash on every drill) and would also discard
 * `feature-state`. `setData` keeps the source object, which is what a level change wants: the
 * feature-state clearing is a SEPARATE, deliberate call, not a side effect of loading data.
 */
export function setSourceData(instance: MapEngineInstance, id: string, data: unknown): void {
  const source = raw(instance).getSource(id) as { setData?: (d: unknown) => void } | undefined;
  source?.setData?.(data);
}

/** The paint keys this module is allowed to set, spelled as a union rather than `string`: §4 says a
 *  prop must not be looser than the thing it describes, and MapLibre's own signature is stricter than
 *  `string` anyway. Widen it when a second layer needs a second key. */
type PaintPropertyName = Parameters<MapLibreMap["setPaintProperty"]>[1];

/**
 * Update one paint property of a layer that already exists.
 *
 * Internal only — `MapHandle` still does not expose `setPaintProperty`, and that stays a decision.
 * This exists because a level change updates the source IN PLACE (see above), and the choropleth's
 * `fill-color` is a `match` expression listing THIS level's join keys: without re-setting it, the
 * layer keeps painting the previous level's keys and every feature falls through to the transparent
 * fallback. Adding the data without the paint is a map that renders nothing and reports nothing.
 */
export function setPaint(instance: MapEngineInstance, layerId: string, property: PaintPropertyName, value: unknown): void {
  try {
    raw(instance).setPaintProperty(layerId, property, value as Parameters<MapLibreMap["setPaintProperty"]>[2]);
  } catch {
    // Thrown when the layer is not there yet — a data update racing the first `addSource`. The
    // caller's next run adds the layer WITH this paint, so there is nothing to recover.
  }
}

/**
 * Show or hide a layer.
 *
 * `layout.visibility`, NOT removal: a removed layer loses its `feature-state`, its paint expressions
 * and its position in the z-order, so toggling one off and on again is not the identity operation a
 * reader assumes it is. It is also what makes `view.setLayerVisible()` free rather than a rebuild.
 */
export function setLayerVisibility(instance: MapEngineInstance, layerId: string, visible: boolean): void {
  try {
    raw(instance).setLayoutProperty(layerId, "visibility", visible ? "visible" : "none");
  } catch {
    // The layer has not been added yet — an effect ordering race, not an error. The add path applies
    // the visibility itself.
  }
}

/** Whether a layer exists. Needed because every update path has to distinguish "add" from "update",
 *  and the REF that tracks it can be stale after a style swap or a StrictMode cleanup. */
export function hasLayer(instance: MapEngineInstance, layerId: string): boolean {
  try {
    return raw(instance).getLayer(layerId) !== undefined;
  } catch {
    return false;
  }
}

/**
 * Filter a layer down to the features an expression accepts.
 *
 * One adapter, two jobs: a time frame (`["==", ["get", "frame"], "2026-08"]`) and an attribute
 * filter. It is `setFilter` rather than a new source because filtering does not re-parse the data —
 * which is the whole reason a time slider can run at 60fps over a collection it would take a second
 * to re-serialise.
 */
export function setLayerFilter(instance: MapEngineInstance, layerId: string, filter: unknown): void {
  try {
    raw(instance).setFilter(layerId, filter as never);
  } catch {
    // As `setPaint`: the layer is not there yet, and the add path carries the filter.
  }
}

/** The camera's current bounds, `[west, south, east, north]` — what a viewport cross-filter reads. */
export function getBounds(instance: MapEngineInstance): BoundsTuple {
  const b = raw(instance).getBounds();
  return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
}

/**
 * Everything rendered inside a box, rather than under a point.
 *
 * The viewport cross-filter (R3 row 3, 19/38 cards) is this call on `moveend`, and it is the reason
 * "Stores in view: N" is one line rather than a spatial index. Passing NO box would query the whole
 * canvas, which is the same thing and is what an empty `box` means here.
 */
export function queryInBox(
  instance: MapEngineInstance,
  layerIds: readonly string[],
  box?: readonly [number, number, number, number]
): readonly RenderedFeature[] {
  try {
    const geometry = box
      ? ([
          [box[0], box[1]],
          [box[2], box[3]],
        ] as Parameters<MapLibreMap["queryRenderedFeatures"]>[0])
      : undefined;
    const found = raw(instance).queryRenderedFeatures(geometry, { layers: [...layerIds] });
    return found.map((feature) => toRenderedFeature(feature));
  } catch {
    // A layer id that is not on the style yet. An empty result is the honest answer.
    return [];
  }
}

/** Where a canvas point lands in the world. The inverse of `projectPoint`, and what a drawn shape
 *  and a long-press both need. */
export function unprojectPoint(instance: MapEngineInstance, point: { readonly x: number; readonly y: number }): LngLatTuple {
  const lngLat_ = raw(instance).unproject([point.x, point.y]);
  return [lngLat_.lng, lngLat_.lat];
}

/** The zoom at which a native cluster breaks apart. MapLibre computes it inside the same worker that
 *  built the cluster, so this is the only honest answer — guessing `zoom + 2` is what makes a cluster
 *  expansion land on another cluster. */
export async function clusterExpansionZoom(instance: MapEngineInstance, sourceId: string, clusterId: number): Promise<number | undefined> {
  try {
    const source = raw(instance).getSource(sourceId) as { getClusterExpansionZoom?: (id: number) => Promise<number> } | undefined;
    return await source?.getClusterExpansionZoom?.(clusterId);
  } catch {
    return undefined;
  }
}

/** The leaves of a native cluster — what a spiderfy and a cluster popup both list. */
export async function clusterLeaves(instance: MapEngineInstance, sourceId: string, clusterId: number, limit = 100): Promise<readonly RenderedFeature[]> {
  try {
    const source = raw(instance).getSource(sourceId) as
      | { getClusterLeaves?: (id: number, limit: number, offset: number) => Promise<{ id?: string | number; properties?: Record<string, unknown> | null }[]> }
      | undefined;
    const leaves = await source?.getClusterLeaves?.(clusterId, limit, 0);
    return (leaves ?? []).map((feature) => toRenderedFeature(feature));
  } catch {
    return [];
  }
}

/**
 * Whether the engine is idle **right now**, rather than waiting to be told.
 *
 * The `idle` EVENT is not enough on its own, and the failure is specific: a map whose data is all
 * static — a floor plan, a raster overlay, any `layers` array built from module constants — becomes
 * idle during the same paint pass that `load` fires in, i.e. possibly BEFORE a listener attached in an
 * effect. Nothing subsequently makes it dirty, so the event never comes again and a waiter for it
 * waits forever. The map is finished and reports that it is not.
 *
 * `map.loaded()` is the engine's own answer to the same question — the style is loaded, no transition
 * is in flight, and every requested tile has arrived — so seeding from it closes the race in the one
 * direction the event cannot.
 */
export function isMapIdle(instance: MapEngineInstance): boolean {
  try {
    return raw(instance).loaded();
  } catch {
    // Torn down between the check and the call. "Not idle" is the safe answer: a waiter times out
    // rather than shooting a canvas that is gone.
    return false;
  }
}

/**
 * **Which source is stopping the map from being idle** — a dev-only diagnostic, and it earns its place
 * because the question is otherwise unanswerable from outside the engine.
 *
 * `map.loaded()` is one boolean over a chain four deep: the style must be loaded, no source may be
 * mid-update, every tile manager must be loaded, and each of those needs its source loaded, its
 * `_updated` flag set and every in-view tile in `loaded` or `errored`. When it returns false there is
 * no way to ask WHY, so a map that paints correctly and never reports finishing is a dead end — which
 * is exactly the state a `raster`/`image` layer left one story in.
 *
 * Returns the ids of the tile managers that are not loaded, so a `dev-warn` can name them.
 */
export function pendingSources(instance: MapEngineInstance): readonly string[] {
  try {
    const map = raw(instance) as unknown as {
      _styleDirty?: boolean;
      _sourcesDirty?: boolean;
      style?: {
        _loaded?: boolean;
        _updatedSources?: Record<string, unknown>;
        imageManager?: { isLoaded?: () => boolean };
        tileManagers?: Record<string, { loaded?: () => boolean }>;
      };
    };
    const style = map.style;
    const reasons: string[] = [];
    // Named in the order `Map.loaded()` reads them, so the first one listed is the first thing to look
    // at. `_styleDirty`/`_sourcesDirty` mean SOMETHING CALLED `_update()` — i.e. we are churning, not
    // waiting.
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

export function hasSource(instance: MapEngineInstance, id: string): boolean {
  try {
    return raw(instance).getSource(id) !== undefined;
  } catch {
    return false;
  }
}

/**
 * Set hover/selected paint on one feature.
 *
 * This is why `promoteId` matters: `feature-state` needs a feature **id**, and an id in `properties`
 * does not count. Re-serialising the source instead re-parses megabytes per pointer move and drops to
 * single-digit FPS — the entire reason `feature-state` exists.
 */
export function setFeatureState(instance: MapEngineInstance, sourceId: string, featureId: string, state: Record<string, unknown>): void {
  try {
    raw(instance).setFeatureState({ source: sourceId, id: featureId }, state);
  } catch {
    // The source is not loaded yet, or the id is not in this tile. A pointer move that lands between
    // a level change and its data is the ordinary case, not an error.
  }
}

/**
 * Clear **all** feature-state for a source. Invariant 7, and `03-drilldown-state.md` calls it "the
 * single most likely thing to be forgotten".
 *
 * It only shows up when ids happen to overlap between levels — i.e. almost always, since `promoteId`
 * values are small integers in most admin datasets — and the symptom is a random polygon rendering
 * hovered after a drill.
 */
export function clearFeatureState(instance: MapEngineInstance, sourceId: string): void {
  try {
    raw(instance).removeFeatureState({ source: sourceId });
  } catch {
    // Nothing to clear.
  }
}

/* ── DOM markers ───────────────────────────────────────────────────────────────
 *
 * `<PinMap>` draws pins as real DOM elements, not as a WebGL symbol layer, and that is an API decision
 * rather than an implementation one. A symbol layer scales to hundreds of thousands of points and can
 * hold only a sprite image; a DOM marker tops out in the hundreds and can hold **any React node** and
 * **be focused**. Composition and focusability are the two things this library adds, and both die in a
 * symbol layer — so DOM markers it is, with a dev-warned cap.
 *
 * `maplibregl.Marker` is used rather than hand-positioned absolute divs: it repositions on the
 * engine's own render loop, which a `move` listener writing React state cannot match without
 * stuttering. Note it is NOT a "control" — the ban in this file's header is on MapLibre's chrome
 * (Navigation/Geolocate/Fullscreen/Attribution), whose hard-coded English labels a caller cannot
 * reach. A marker has no copy of its own; ours is whatever React renders into it.
 */

/** A mounted marker. Opaque, like the map itself. */
export interface MarkerHandle {
  readonly element: HTMLElement;
  setPosition(position: LngLatTuple): void;
  remove(): void;
}

export async function createMarker(
  instance: MapEngineInstance,
  position: LngLatTuple,
  options?: { readonly anchor?: "center" | "bottom" }
): Promise<MarkerHandle> {
  // Through `loadEngine()`, NOT a second `import("maplibre-gl")` of its own. Two reasons, and the
  // second is the one that bit: a bare dynamic import here re-imports per marker instead of reusing
  // the deduped promise, and it is a SECOND import site — which under vitest resolved to the REAL
  // engine for some calls and the mock for others in the same run, failing with
  // `getCanvasContainer is not a function` on whichever one lost. One loader, one module shape,
  // declared once in `EngineModule`.
  const engine = await loadEngine();
  /* The element is OURS, and React portals into it — which is what lets a marker be an `<Avatar>`, a
   * `<Badge>` or anything else the caller composes.
   *
   * **These four declarations are `.maplibregl-marker`, re-expressed.** We ship none of MapLibre's
   * stylesheet (81 kB, and every rule in it styles chrome we do not mount) — and this is the ONE
   * place that decision has a consequence. Without them the element is a block in flow that stretches
   * to the container's width, so `translate(-50%, -50%)` — which the engine writes on every frame —
   * centres a 904 px box and throws the pin most of a map-width to the left. It looks exactly like
   * "markers do not render", because the visible content ends up outside the canvas.
   *
   * Inline rather than a Tailwind class: the element is created imperatively, outside any component's
   * `className`, and a class here would be invisible to Tailwind's source scan anyway. */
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
        // The map went first.
      }
    },
  };
}

/** Where a coordinate lands on the canvas, in CSS pixels. Clustering is a PIXEL-distance question —
 *  two pins 40 px apart at z6 are 400 km apart and must still merge — so it cannot be answered in
 *  degrees. */
export function projectPoint(instance: MapEngineInstance, position: LngLatTuple): { x: number; y: number } {
  const point = raw(instance).project(lngLat(position));
  return { x: point.x, y: point.y };
}

/**
 * Swap the style document — a theme flip — **carrying the drill-down's own sources and layers
 * across**. `02-engine-and-style.md` §5: "`setStyle` resets the world."
 *
 * A theme change is a NEW style document, not a class. A naive `setStyle(next)` tears down every
 * source and layer, so everything the drill-down added is gone: the level's GeoJSON, its fill and
 * line layers, and every `feature-state` with them. The user flips to dark two levels deep and lands
 * back at an empty basemap.
 *
 * Two mechanisms, and **both** are load-bearing:
 *
 * 1. **`transformStyle`** runs after the next document is parsed and before it is committed, and it
 *    returns the document that actually gets applied. So the carried sources are re-inserted into the
 *    NEW document — they were never removed, from the engine's point of view.
 * 2. **`diff: true`** makes the engine apply a delta rather than rebuilding. This is what preserves
 *    **`feature-state`**, which `transformStyle` cannot: feature-state is not part of a style
 *    document at all, so nothing can put it back declaratively. A carried source whose spec is
 *    unchanged is not recreated, and its state rides along untouched.
 *
 * Getting only #1 keeps the polygons and loses the hover; getting only #2 keeps nothing, because the
 * new document does not mention the data source and a diff removes what is absent.
 *
 * `beforeLayerId` is where carried layers land — the data seam (`DATA_INSERTION_LAYER_ID`), so the
 * basemap's labels stay above the data across the swap as well. Relative order among carried layers
 * is preserved.
 */
export function swapStyle(
  instance: MapEngineInstance,
  next: unknown,
  carry?: {
    readonly sourceIds?: readonly string[];
    readonly layerIds?: readonly string[];
    readonly beforeLayerId?: string;
  }
): void {
  const map = raw(instance);
  const sourceIds = carry?.sourceIds ?? [];
  const layerIds = carry?.layerIds ?? [];

  if (sourceIds.length === 0 && layerIds.length === 0) {
    map.setStyle(next as StyleSpecification, { diff: true });
    return;
  }

  map.setStyle(next as StyleSpecification, {
    diff: true,
    transformStyle: (previous, incoming) => {
      // No previous document means a first load, so there is nothing to carry.
      if (!previous) return incoming;

      const sources = { ...incoming.sources };
      for (const id of sourceIds) {
        const carried = previous.sources?.[id];
        // Copied by REFERENCE on purpose: `diff: true` compares specs, and an identical object is
        // trivially identical — which is what keeps the source from being recreated and takes its
        // feature-state with it.
        if (carried) sources[id] = carried;
      }

      const keep = new Set(layerIds);
      const carriedLayers = (previous.layers ?? []).filter((l) => keep.has(l.id));
      const layers = [...(incoming.layers ?? [])];
      const at = carry?.beforeLayerId ? layers.findIndex((l) => l.id === carry.beforeLayerId) : -1;
      // A missing seam appends rather than throwing: losing the stacking order is bad, losing the
      // data entirely is worse.
      if (at === -1) layers.push(...carriedLayers);
      else layers.splice(at, 0, ...carriedLayers);

      return { ...incoming, sources, layers };
    },
  });
}

/** Cancel any camera animation in flight. Needed before a new one is issued from a different
 *  source, or the two ease functions fight and the map stutters. */
export function stopCamera(instance: MapEngineInstance): void {
  try {
    raw(instance).stop();
  } catch {
    // Nothing in flight.
  }
}

/** Re-measure the container. The one call whose absence is a visible bug: a map inside a drawer or a
 *  resizable panel is laid out at the wrong size until something tells it to look again. */
export function redraw(instance: MapEngineInstance): void {
  try {
    raw(instance).resize();
  } catch {
    // Removed mid-animation frame.
  }
}

/** Narrow a MapLibre feature to ours. The id may be a number upstream (`generateId: true` assigns
 *  positional integers); we stringify because `promoteId` is what the drill-down uses and its values
 *  are admin codes. */
function toRenderedFeature(f: {
  id?: string | number;
  properties?: Record<string, unknown> | null;
  layer?: { id?: string };
  source?: string;
}): RenderedFeature {
  return {
    id: f.id === undefined ? undefined : String(f.id),
    properties: f.properties ?? {},
    layerId: f.layer?.id ?? "",
    sourceId: f.source ?? "",
  };
}

/** Hit test at a canvas point. `layerIds` scopes it — without that, a click also hits basemap
 *  labels and the drill-down would try to descend into a road name. */
export function queryAt(
  instance: MapEngineInstance,
  point: { readonly x: number; readonly y: number },
  layerIds?: readonly string[]
): readonly RenderedFeature[] {
  try {
    const found = raw(instance).queryRenderedFeatures([point.x, point.y], layerIds ? { layers: [...layerIds] } : undefined);
    return found.map(toRenderedFeature);
  } catch {
    // Thrown when a named layer does not exist yet — a click that lands between a level change and
    // its layers being added. An empty hit is the correct answer, not a crash.
    return [];
  }
}

export type { MapEngineInstance } from "./engine-types";
