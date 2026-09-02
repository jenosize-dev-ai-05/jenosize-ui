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
export type LngLatTuple = readonly [lng: number, lat: number];

/** `[west, south, east, north]` — the same order `03-drilldown-state.md` uses for a captured
 *  `parentBounds`, so a drill frame's bbox needs no conversion to be flown to. */
export type BoundsTuple = readonly [west: number, south: number, east: number, north: number];

/** Chrome-aware padding. Not a single number: `fitBounds` must clear the legend and the breadcrumb
 *  independently, and those live on different edges (§8 — a drilled region under the legend is the
 *  component failing at the one job it took over). */
export interface PaddingBox {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface CameraPosition {
  readonly center: LngLatTuple;
  readonly zoom: number;
  readonly bearing: number;
  readonly pitch: number;
}

/** A camera target. Every field optional — a move may set only zoom. */
export interface CameraTarget {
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
export type CameraTransition = "jump" | "ease" | "fly";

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
export type MapIntro = "instant" | "fly";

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
export type MapFitFraming = "contain" | "cover";

export interface CameraMove extends CameraTarget {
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
export interface FitBoundsMove {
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

/** What `createMap` needs. `style` is a full generated style document (Phase 3), typed `unknown`
 *  on purpose: this file must not grow a mirror of the ~100-property style spec, and the generator
 *  owns that shape. */
export interface MapInit {
  readonly container: HTMLElement;
  readonly style: unknown;
  readonly center?: LngLatTuple;
  readonly zoom?: number;
  readonly bearing?: number;
  readonly pitch?: number;
  readonly minZoom?: number;
  readonly maxZoom?: number;
  readonly maxBounds?: BoundsTuple;
  /**
   * The OPENING frame, computed by MapLibre BEFORE the first paint.
   *
   * Distinct from `maxBounds`, which is a fence the reader cannot pan past; this is where the camera
   * starts. It exists because there was no way to say it: a fitted map had to open at `center`/`zoom`
   * — `[0, 0]` zoom 1, the middle of the Atlantic — and be corrected by a `fitBounds` after `load`,
   * so the first ~280ms of every fitted map was a flat sheet of ocean-coloured water. MapLibre's own
   * constructor takes `bounds` and lets it override `center`/`zoom`, and we simply never passed it.
   */
  readonly bounds?: BoundsTuple;
  /** Padding for `bounds`. Chrome is measured AFTER the first commit, so what reaches the constructor
   *  is the minimum; the opening fit refines it once the legend has a width. */
  readonly fitPadding?: PaddingBox;
  readonly fitMaxZoom?: number;
  /** Defaults to `true` — a map inside a scrolling dashboard must not eat the wheel. */
  readonly cooperativeGestures?: boolean;
  readonly fadeDuration?: number;
  /**
   * MapLibre's own UI strings, patched — **D4 / correction C1**.
   *
   * The engine ships `MapOptions.locale`, a table of 26 namespaced string ids, and we never passed
   * it. So a marker's `title` and the cooperative-gesture help text rendered ENGLISH from inside the
   * one file `pnpm i18n:check` cannot see. Keys are MapLibre's own ids (`"Marker.Title"`); the values
   * come from `MAP_LABELS`, so they ride the same cascade as every other string.
   */
  readonly locale?: Readonly<Record<string, string>>;
}

/** A rendered feature, as the hit test returns it. Narrower than MapLibre's `MapGeoJSONFeature`:
 *  the drill-down needs an id and properties and nothing else. */
export interface RenderedFeature {
  readonly id: string | undefined;
  readonly properties: Readonly<Record<string, unknown>>;
  readonly layerId: string;
  readonly sourceId: string;
}

/** The events the adapter subscribes to — a closed union rather than MapLibre's ~40, because an
 *  event we do not handle is not part of our contract. */
export type MapEventName = "load" | "idle" | "error" | "move" | "movestart" | "moveend" | "styledata" | "sourcedata" | "dataloading";

/** A pointer event, in our vocabulary. */
export interface MapPointerEvent {
  readonly lngLat: LngLatTuple;
  readonly point: { readonly x: number; readonly y: number };
  readonly features: readonly RenderedFeature[];
}

/**
 * **Opaque.** The live engine instance. Only `engine.ts` may unwrap it; everything else in the
 * component passes it back to an `engine.ts` function.
 *
 * The marker is a **string-keyed** property, never a `unique symbol` — tsup inlines a non-exported
 * type per entry, and two `unique symbol` declarations are two distinct types, which is how a brand
 * makes the library's own prescribed call fail to type-check for consumers while every in-repo gate
 * stays green (see `brand-must-be-structural-not-unique-symbol`). This one never crosses the public
 * boundary, but the rule is cheap to keep and the failure it prevents is silent.
 */
export interface MapEngineInstance {
  readonly "~jenosize.map.engine": unknown;
}

/** Unsubscribe. Returned by every `on*` in `engine.ts` so an effect's cleanup is symmetrical and
 *  cannot drift from its subscription — the shape `src/lib/` uses everywhere else. */
export type Unsubscribe = () => void;

/**
 * The public escape hatch, Phase-0 decision 3: **a narrow house handle, not `maplibregl.Map`.**
 *
 * Deliberately small. `setPaintProperty`, `addLayer` and `getStyle` are absent, and their absence IS
 * the point — a caller who needs them is past the line this library draws and should use MapLibre
 * directly for that screen. Each widening of this interface is a design decision, not a shrug.
 */
export interface MapHandle {
  /** Where the camera is now. */
  getCamera(): CameraPosition;
  /** Move the camera. Honours `prefers-reduced-motion` exactly as the component's own moves do. */
  setCamera(move: CameraMove): void;
  /** Frame a bounding box, with the same legend-aware padding the drill-down uses. */
  fitBounds(move: FitBoundsMove): void;
  /** Hit test at a point in canvas pixels. Empty when nothing is under it. */
  queryAt(point: { readonly x: number; readonly y: number }): readonly RenderedFeature[];
  /** Force a resize measurement. Needed when the container is animated by something we cannot see
   *  (a drawer opening, a panel resizing) — the one call whose absence is a visible bug. */
  redraw(): void;
}
