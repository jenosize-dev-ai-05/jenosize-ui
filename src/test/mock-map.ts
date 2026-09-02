/**
 * The ONE `MockMap` — `08-tests.md` layer 2.
 *
 * jsdom has no WebGL, so the engine must be mocked; and the pixel gate cannot see a canvas, so the
 * only thing left to assert is **the calls**. That makes this fixture a contract rather than a
 * detail: every imperative invariant the component owes (`removeLayer` before `removeSource`,
 * `removeFeatureState` on every level change, `remove()` exactly once per unmount, legend-aware
 * padding on `fitBounds`) is proved by reading `calls` below. One mock, shared — a second one drifts
 * and then two suites disagree about what the engine does.
 *
 * It implements the real `maplibregl.Map` surface the adapter touches, so it is installed with
 * `vi.mock("maplibre-gl")` and reaches the component through the ordinary `loadEngine()` path.
 *
 * Lives in `src/test/` beside `carousel-size.ts` and `chart-size.ts` — the repo's existing home for
 * a shared test helper — rather than the `__fixtures__/` directory `08-tests.md` guessed at, which
 * `unicorn/filename-case` refuses anyway.
 */

export interface MockCall {
  readonly name: string;
  readonly args: readonly unknown[];
}

export class MockMap {
  #center = { lng: 0, lat: 0 };
  #zoom = 1;
  #bearing = 0;
  #pitch = 0;
  #styleLoaded = false;
  readonly #sources = new Set<string>();
  readonly #layers = new Set<string>();

  /** Every call, in order. Order is the assertion for half the invariants here. */
  readonly calls: MockCall[] = [];
  readonly listeners = new Map<string, Set<(payload?: unknown) => void>>();

  /** How many times this instance was removed. `> 1` is a leak the cleanup should have made
   *  impossible; `0` after unmount is the StrictMode orphan. */
  removeCount = 0;

  /** The committed style document — what `transformStyle` returned, not what was passed in. */
  style: unknown = undefined;

  /** Projected positions the next `project()` will return, keyed `"lng,lat"`. Set from a test to
   *  drive clustering, which is a PIXEL-space question and therefore unanswerable without one. */
  projections: Record<string, { x: number; y: number }> = {};

  /** What `getBounds()` reports — `[west, south, east, north]`. */
  bounds: [number, number, number, number] = [-180, -85, 180, 85];
  /** What `getClusterExpansionZoom` resolves to, per cluster id. */
  clusterExpansionZoom: Record<number, number> = {};
  /** What `getClusterLeaves` resolves to. */
  clusterLeaves: { id?: string | number; properties?: Record<string, unknown> | null }[] = [];
  /** What the next `queryRenderedFeatures` returns. Set it from a test to simulate a click. */
  hits: { id?: string | number; properties?: Record<string, unknown>; layer?: { id: string }; source?: string }[] = [];
  /** `source → featureId → key → value`. Mirrors the engine closely enough that "is anything still
   *  lit after a level change" is answerable. */
  readonly featureState = new Map<string, Map<string, Record<string, unknown>>>();

  constructor(readonly options: Record<string, unknown>) {
    this.#record("constructor", options);
    const center = options.center as [number, number] | undefined;
    if (center) this.#center = { lng: center[0], lat: center[1] };
    this.#zoom = (options.zoom as number | undefined) ?? 1;
    // The engine commits the constructor's style, so the FIRST swap has a `previous` to carry from.
    // CLONED, because `addLayer` mutates it and `buildMapStyle()`'s result is shared between
    // assertions in a test file — a mock that mutated the caller's object would leak state between
    // tests in the most confusing possible way.
    this.style = structuredClone(options.style ?? { sources: {}, layers: [] });
    const initial = this.style as { sources?: Record<string, unknown>; layers?: { id: string }[] };
    const initialSources = Object.keys(initial?.sources ?? {});
    const initialLayers = initial?.layers ?? [];
    for (const id of initialSources) this.#sources.add(id);
    for (const layer of initialLayers) this.#layers.add(layer.id);
  }

  #record(name: string, ...args: unknown[]) {
    this.calls.push({ name, args });
  }

  /** `this.style`, guaranteed to have `sources` and `layers` to mutate. */
  #styleDoc(): { sources: Record<string, unknown>; layers: { id: string }[] } {
    const doc = (this.style ?? {}) as { sources?: Record<string, unknown>; layers?: { id: string }[] };
    doc.sources ??= {};
    doc.layers ??= [];
    this.style = doc;
    return doc as { sources: Record<string, unknown>; layers: { id: string }[] };
  }

  #apply(options: Record<string, unknown>) {
    const center = options.center as [number, number] | undefined;
    if (center) this.#center = { lng: center[0], lat: center[1] };
    if (typeof options.zoom === "number") this.#zoom = options.zoom;
    if (typeof options.bearing === "number") this.#bearing = options.bearing;
    if (typeof options.pitch === "number") this.#pitch = options.pitch;
  }

  /** Names of calls, for a terse order assertion. */
  names(filter?: (name: string) => boolean): string[] {
    return this.calls.map((c) => c.name).filter((n) => filter?.(n) ?? true);
  }

  callsTo(name: string): MockCall[] {
    return this.calls.filter((c) => c.name === name);
  }

  // ── lifecycle ──────────────────────────────────────────────────────────────
  remove() {
    this.#record("remove");
    this.removeCount += 1;
    this.listeners.clear();
  }
  resize() {
    this.#record("resize");
  }
  stop() {
    this.#record("stop");
  }
  getContainer(): HTMLElement {
    return this.options.container as HTMLElement;
  }
  getCanvas(): HTMLCanvasElement {
    return document.createElement("canvas");
  }

  // ── events ────────────────────────────────────────────────────────────────
  on(type: string, listener: (payload?: unknown) => void) {
    this.#record("on", type);
    (this.listeners.get(type) ?? this.listeners.set(type, new Set()).get(type)!).add(listener);
    return this;
  }
  off(type: string, listener: (payload?: unknown) => void) {
    this.#record("off", type);
    this.listeners.get(type)?.delete(listener);
    return this;
  }
  once(type: string, listener: (payload?: unknown) => void) {
    return this.on(type, listener);
  }

  /**
   * Drive the engine from a test. `emit("load")` is how a mount reaches `status: "ready"`.
   *
   * The PAYLOAD is forwarded because the real engine forwards one, and at least one behaviour turns
   * on reading it: a camera move started by a gesture carries `originalEvent` and one the component
   * issued itself does not, which is how `<DataMap>` knows to stop reframing.
   */
  emit(type: string, payload?: unknown) {
    if (type === "load") this.#styleLoaded = true;
    // A snapshot, because a listener may unsubscribe during dispatch — which is exactly what the
    // adapter's own cleanup does.
    const snapshot = [...(this.listeners.get(type) ?? [])];
    for (const listener of snapshot) listener(payload);
  }

  // ── camera ────────────────────────────────────────────────────────────────
  jumpTo(options: Record<string, unknown>) {
    this.#record("jumpTo", options);
    this.#apply(options);
    return this;
  }
  easeTo(options: Record<string, unknown>) {
    this.#record("easeTo", options);
    this.#apply(options);
    return this;
  }
  flyTo(options: Record<string, unknown>) {
    this.#record("flyTo", options);
    this.#apply(options);
    return this;
  }
  fitBounds(bounds: unknown, options?: Record<string, unknown>) {
    this.#record("fitBounds", bounds, options);
    return this;
  }
  /**
   * The engine's COVER path computes the contain camera first and then adds the aspect mismatch to
   * its zoom, so without this the whole branch threw and was swallowed by the adapter's catch — the
   * cover fit silently did nothing in every unit test, and reported success.
   *
   * A fixed answer, not a projection: the adapter's arithmetic is what the tests are measuring, so
   * the input to it has to be a constant.
   */
  cameraForBounds(bounds: unknown, options?: Record<string, unknown>) {
    this.#record("cameraForBounds", bounds, options);
    return { center: { lng: 100, lat: 13 }, zoom: 6 };
  }
  getCenter() {
    return this.#center;
  }
  getZoom() {
    return this.#zoom;
  }
  getBearing() {
    return this.#bearing;
  }
  getPitch() {
    return this.#pitch;
  }

  // ── style / sources / layers ───────────────────────────────────────────────
  /**
   * Models `02-engine-and-style.md` §5 — "`setStyle` resets the world" — faithfully enough that a
   * test which SHOULD fail does.
   *
   * Three behaviours of the real engine are reproduced, and each one is the reason a naive mock
   * would let a broken theme flip pass:
   *
   * 1. **`transformStyle` runs before commit** and its RETURN is what gets applied. A mock that
   *    ignored it would make the carry look like it worked when nothing was carried.
   * 2. **Without `diff`, everything is rebuilt** — sources, layers and every `feature-state`.
   * 3. **With `diff: true`, a source whose spec is UNCHANGED is not recreated**, so its
   *    feature-state survives. A source that is absent from the committed document is removed, and
   *    its state goes with it. This is the distinction that makes `transformStyle` and `diff`
   *    separately load-bearing, so the mock has to hold it.
   */
  setStyle(style: unknown, options?: { diff?: boolean; transformStyle?: (previous: unknown, next: unknown) => unknown }) {
    this.#record("setStyle", style, options);

    const previous = this.style;
    const committed = (options?.transformStyle ? options.transformStyle(previous, style) : style) as {
      sources?: Record<string, unknown>;
      layers?: { id: string }[];
    };

    const previousSources = (previous as { sources?: Record<string, unknown> } | undefined)?.sources ?? {};
    const nextSources = committed.sources ?? {};

    if (options?.diff) {
      // Drop state only for sources the committed document no longer has, or whose spec changed.
      // Reference/JSON equality mirrors the engine closely enough for this purpose.
      // Collected first, deleted after: mutating a Map while iterating its keys is the kind of
      // thing that works until it does not.
      const dropped: string[] = [];
      for (const [source] of this.featureState) {
        const before = previousSources[source];
        const after = nextSources[source];
        const unchanged = after !== undefined && (after === before || JSON.stringify(after) === JSON.stringify(before));
        if (!unchanged) dropped.push(source);
      }
      for (const source of dropped) this.featureState.delete(source);
    } else {
      this.featureState.clear();
    }

    this.#sources.clear();
    const committedSources = Object.keys(nextSources);
    for (const id of committedSources) this.#sources.add(id);
    this.#layers.clear();
    const committedLayers = committed.layers ?? [];
    for (const layer of committedLayers) this.#layers.add(layer.id);

    this.style = committed;
    return this;
  }
  isStyleLoaded() {
    return this.#styleLoaded;
  }
  /* `addSource` / `addLayer` / their removals all mutate `this.style` as well as the id sets.
   *
   * That is not bookkeeping — it is the behaviour the real engine has and the reason a style swap can
   * carry anything at all: `map.addLayer` MUTATES the live style document, so `getStyle()` (and
   * therefore `transformStyle`'s `previous`) contains imperatively-added sources and layers. A mock
   * that tracked them only in a private Set made the survival test fail with the carry looking
   * empty — the mock was wrong, not the code. */
  addSource(id: string, source: unknown) {
    this.#record("addSource", id, source);
    this.#sources.add(id);
    this.#styleDoc().sources[id] = source;
    return this;
  }
  removeSource(id: string) {
    this.#record("removeSource", id);
    delete this.#styleDoc().sources[id];
    // The real engine THROWS if a layer still references the source. That throw order is invariant
    // 4 in `03-drilldown-state.md` §1, so the mock reproduces it — otherwise the test that exists
    // to catch a wrong teardown order passes.
    for (const layer of this.#layers) {
      if (layer.startsWith(`${id}:`)) {
        throw new Error(`Source "${id}" cannot be removed while layer "${layer}" is using it.`);
      }
    }
    this.#sources.delete(id);
    return this;
  }
  getSource(id: string) {
    return this.#sources.has(id)
      ? {
          id,
          setData: (data: unknown) => this.#record("setData", id, data),
          // Native clustering's two async readers. They exist on the mock so a test can prove the
          // adapter swallows an ABSENT one — a source with no clustering has neither, and the
          // adapter's `?.` is what stops that being a crash on every non-clustered click.
          getClusterExpansionZoom: (clusterId: number) => Promise.resolve(this.clusterExpansionZoom[clusterId] ?? 0),
          getClusterLeaves: () => Promise.resolve(this.clusterLeaves),
        }
      : undefined;
  }
  addLayer(layer: { id: string }, before?: string) {
    this.#record("addLayer", layer, before);
    this.#layers.add(layer.id);
    const doc = this.#styleDoc();
    const at = before ? doc.layers.findIndex((l) => l.id === before) : -1;
    if (at === -1) doc.layers.push(layer);
    else doc.layers.splice(at, 0, layer);
    return this;
  }
  removeLayer(id: string) {
    this.#record("removeLayer", id);
    this.#layers.delete(id);
    const doc = this.#styleDoc();
    doc.layers = doc.layers.filter((l) => l.id !== id);
    return this;
  }
  getLayer(id: string) {
    return this.#layers.has(id) ? { id } : undefined;
  }
  /* Records AND mutates the layer's paint in the style document, so a test can read back what a
   * layer is currently painting rather than only that a call happened. The throw is the real
   * engine's: `setPaintProperty` on an absent layer raises, and `engine.setPaint` swallows exactly
   * that case — a mock that returned quietly would let a wrong-order call pass. */
  /** The layout counterpart, and the one `setLayerVisibility` uses. Same throw-on-absent contract as
   *  `setPaintProperty` — the adapter swallows exactly that case, and a mock that returned quietly
   *  would let a wrong-order call pass. */
  setLayoutProperty(layerId: string, property: string, value: unknown) {
    this.#record("setLayoutProperty", layerId, property, value);
    if (!this.#layers.has(layerId)) throw new Error(`The layer '${layerId}' does not exist in the map's style.`);
    const layer = this.#styleDoc().layers.find((l) => l.id === layerId) as { layout?: Record<string, unknown> } | undefined;
    if (layer) layer.layout = { ...layer.layout, [property]: value };
    return this;
  }
  setFilter(layerId: string, filter: unknown) {
    this.#record("setFilter", layerId, filter);
    if (!this.#layers.has(layerId)) throw new Error(`The layer '${layerId}' does not exist in the map's style.`);
    const layer = this.#styleDoc().layers.find((l) => l.id === layerId) as { filter?: unknown } | undefined;
    if (layer) layer.filter = filter;
    return this;
  }
  /** `[west, south, east, north]`, as the four accessors the adapter reads. The default is the whole
   *  world, which is what an unmoved camera actually sees. */
  getBounds() {
    return {
      getWest: () => this.bounds[0],
      getSouth: () => this.bounds[1],
      getEast: () => this.bounds[2],
      getNorth: () => this.bounds[3],
    };
  }
  setPaintProperty(layerId: string, property: string, value: unknown) {
    this.#record("setPaintProperty", layerId, property, value);
    if (!this.#layers.has(layerId)) throw new Error(`The layer '${layerId}' does not exist in the map's style.`);
    const layer = this.#styleDoc().layers.find((l) => l.id === layerId) as { paint?: Record<string, unknown> } | undefined;
    if (layer) layer.paint = { ...layer.paint, [property]: value };
    return this;
  }

  // ── feature-state ─────────────────────────────────────────────────────────
  setFeatureState(target: { source: string; id: string | number }, state: Record<string, unknown>) {
    this.#record("setFeatureState", target, state);
    const bySource = this.featureState.get(target.source) ?? new Map<string, Record<string, unknown>>();
    this.featureState.set(target.source, bySource);
    bySource.set(String(target.id), { ...bySource.get(String(target.id)), ...state });
    return this;
  }
  removeFeatureState(target: { source: string; id?: string | number }, key?: string) {
    this.#record("removeFeatureState", target, key);
    if (target.id === undefined) {
      this.featureState.delete(target.source);
      return this;
    }
    const bySource = this.featureState.get(target.source);
    if (!bySource) return this;
    if (key === undefined) bySource.delete(String(target.id));
    else delete bySource.get(String(target.id))?.[key];
    return this;
  }

  /** Everything currently lit, flattened — "is any polygon still hovered" in one expression. */
  litFeatures(): string[] {
    const out: string[] = [];
    for (const [source, bySource] of this.featureState) {
      for (const [id, state] of bySource) {
        for (const [key, value] of Object.entries(state)) {
          if (value === true) out.push(`${source}/${id}.${key}`);
        }
      }
    }
    // Insertion order, NOT sorted: `Map` iteration is specified as insertion order, so this is
    // already deterministic — and `Array#sort` is banned by lint while `toSorted` is outside this
    // tsconfig's `lib`, which makes "sort it to be safe" a dead end rather than a choice.
    return out;
  }

  // ── hit test ──────────────────────────────────────────────────────────────
  /** Returns whatever `hits` holds — set that from a test to simulate a click. */
  queryRenderedFeatures(geometry?: unknown, options?: unknown) {
    this.#record("queryRenderedFeatures", geometry, options);
    return this.hits;
  }
  project(lngLat?: [number, number]) {
    const key = lngLat ? `${lngLat[0]},${lngLat[1]}` : "";
    // Falls back to a deterministic spread rather than {0,0}: every marker at the origin would put
    // every point in one cluster cell and make a clustering test pass for the wrong reason.
    return this.projections[key] ?? { x: (lngLat?.[0] ?? 0) * 10, y: (lngLat?.[1] ?? 0) * 10 };
  }
  unproject() {
    return { lng: 0, lat: 0 };
  }
}

/**
 * A `maplibregl.Marker` stand-in.
 *
 * `<Map>` draws pins as real DOM, portalled into an element the engine positions — so the mock has to
 * hand back a real element or every marker assertion is untestable.
 */
export class MockMarker {
  position: [number, number] = [0, 0];
  removed = false;
  element: HTMLElement;

  constructor(readonly options: { element?: HTMLElement; anchor?: string } = {}) {
    this.element = options.element ?? document.createElement("div");
    mounted.push(this);
  }

  setLngLat(position: [number, number]) {
    this.position = position;
    return this;
  }
  addTo(map: MockMap) {
    map.calls.push({ name: "markerAdded", args: [this.position] });
    // ATTACHES the element, as the real engine does. Without this the element stays detached, and a
    // React portal into it renders nothing a query can find — the marker exists and is invisible to
    // every assertion, which reads as "the component is broken" rather than "the mock is".
    map.getContainer()?.append(this.element);
    return this;
  }
  remove() {
    this.removed = true;
    this.element.remove();
    return this;
  }
}

/** Every marker the current test mounted. */
export const mounted: MockMarker[] = [];

/** Every map the current test constructed, newest last. A StrictMode double-mount produces two. */
export const constructed: MockMap[] = [];

/** Install as `vi.mock("maplibre-gl", () => mapLibreMock())`. */
export function mapLibreMock() {
  return {
    Map: class extends MockMap {
      constructor(options: Record<string, unknown>) {
        super(options);
        constructed.push(this);
      }
    },
    Marker: MockMarker,
  };
}

export function resetMockMaps(): void {
  constructed.length = 0;
  mounted.length = 0;
}
