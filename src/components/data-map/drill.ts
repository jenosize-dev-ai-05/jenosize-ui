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
import type { BoundsTuple } from "./engine-types";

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
export interface LevelFeature {
  readonly type?: "Feature";
  readonly id?: string | number;
  readonly geometry?: unknown;
  readonly properties?: Readonly<Record<string, unknown>> | null;
  readonly bbox?: BoundsTuple;
}

/** A GeoJSON FeatureCollection, as far as the machine needs to care. */
export interface LevelData {
  readonly type: "FeatureCollection";
  readonly features: readonly LevelFeature[];
  /** `[west, south, east, north]`, when the source supplies one. */
  readonly bbox?: BoundsTuple;
}

export interface DrillFrame {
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

export interface DrillState {
  /** Root frame always present ⇒ a non-empty tuple. */
  readonly stack: readonly [DrillFrame, ...DrillFrame[]];
  /** Monotonic. Every async result carries the generation it was requested under. */
  readonly generation: number;
  readonly status: "idle" | "loading" | "error";
  readonly error?: unknown;
  /** The geometry currently PAINTED, or undefined before the first load. */
  readonly data?: LevelData;
  /**
   * Index into `stack` of the deepest frame whose data has actually been APPLIED.
   *
   * The tip of the stack is **speculative** while `status === "loading"`: the breadcrumb has moved
   * and the canvas has not. Anything reasoning about "the level the user is looking at" — which is
   * every drill click and every hit test — must read THIS, not `stack.at(-1)`.
   *
   * Found by the Phase 1 spike, and it is not a nicety: without it, clicking province A and then
   * province B before A's districts land drills **two levels down** instead of to a sibling, because
   * the child level was derived from the frame the first click had already pushed. The generation
   * counter — the part a careful caller would also write — does not fix it, because the wrong LEVEL
   * was chosen at click time, before any response existed.
   */
  readonly settledDepth: number;
}

export type DrillAction =
  | {
      readonly type: "drill";
      readonly level: string;
      readonly parentId: string;
      readonly parentLabel: string;
      readonly parentBounds?: BoundsTuple;
      /** A cache HIT arrives inline ⇒ never a loading state at all. */
      readonly cached?: LevelData;
    }
  | { readonly type: "back"; readonly to?: number; readonly cached?: LevelData }
  | { readonly type: "resolved"; readonly generation: number; readonly data: LevelData }
  | { readonly type: "failed"; readonly generation: number; readonly error: unknown };

export function initialDrillState(rootLevel: string): DrillState {
  return { stack: [{ level: rootLevel }], generation: 0, status: "idle", settledDepth: 0 };
}

/**
 * Where a bare `back()` lands.
 *
 * If the tip is SPECULATIVE (a drill still in flight), back **cancels that drill** and returns to the
 * settled frame — not one level below it. Otherwise cancelling an in-flight drill over-shoots toward
 * the root, which reads as "back skipped a level".
 */
export function backTarget(state: DrillState): number {
  const speculative = state.settledDepth < state.stack.length - 1;
  return speculative ? state.settledDepth : state.stack.length - 2;
}

/**
 * **Pure.** The generation check lives here, at APPLY time.
 *
 * `AbortController` alone cannot hold this invariant: abort is best-effort, so if A's response had
 * already arrived and is sitting in a resolved microtask, the abort does nothing and A's `.then` still
 * runs — *after* B's, because B was faster. The map would show B in the breadcrumb and A's districts
 * on the canvas, joined against B's rows, so the choropleth is coloured with values that belong to
 * neither.
 */
export function drillReducer(state: DrillState, action: DrillAction): DrillState {
  switch (action.type) {
    case "drill": {
      const frame: DrillFrame = {
        level: action.level,
        parentId: action.parentId,
        parentLabel: action.parentLabel,
        parentBounds: action.parentBounds,
      };
      // Truncate to the SETTLED frame first: a drill issued while another is in flight is a click on
      // a SIBLING (the canvas never changed), so it REPLACES the speculative tip rather than nesting
      // under it. See `settledDepth`.
      const base = state.stack.slice(0, state.settledDepth + 1) as [DrillFrame, ...DrillFrame[]];
      const stack: readonly [DrillFrame, ...DrillFrame[]] = [...base, frame];
      return {
        stack,
        generation: state.generation + 1,
        status: action.cached ? "idle" : "loading",
        data: action.cached ?? state.data,
        error: undefined,
        // A cache hit settles immediately; a miss leaves the tip speculative.
        settledDepth: action.cached ? stack.length - 1 : state.settledDepth,
      };
    }

    case "back": {
      const depth = action.to ?? backTarget(state);
      if (depth < 0 || depth >= state.stack.length) return state;
      if (depth === state.settledDepth && depth === state.stack.length - 1) return state; // already there
      const stack = state.stack.slice(0, depth + 1) as unknown as readonly [DrillFrame, ...DrillFrame[]];
      return {
        stack,
        // Bumped on `back` too: a forward request still in flight must not land afterwards.
        generation: state.generation + 1,
        status: action.cached ? "idle" : "loading",
        data: action.cached ?? state.data,
        error: undefined,
        settledDepth: action.cached ? stack.length - 1 : Math.min(state.settledDepth, stack.length - 1),
      };
    }

    case "resolved": {
      // Stale ⇒ discarded SILENTLY. Returning the SAME object matters: React bails out of the
      // re-render entirely, so a discarded response costs nothing.
      if (action.generation !== state.generation) return state;
      return {
        ...state,
        status: "idle",
        data: action.data,
        error: undefined,
        // The tip is no longer speculative: the canvas now paints what the breadcrumb says.
        settledDepth: state.stack.length - 1,
      };
    }

    case "failed": {
      // A stale ERROR is discarded too. Surfacing it would show "failed to load Nakhon Sawan" while
      // the user is looking at Chiang Mai.
      if (action.generation !== state.generation) return state;
      return { ...state, status: "error", error: action.error };
    }
  }
}

/** The frame the CANVAS paints — what every hit test and drill click reads. */
export const settledFrame = (state: DrillState): DrillFrame => state.stack[state.settledDepth] ?? state.stack.at(-1) ?? state.stack[0];

/** The frame the BREADCRUMB shows. May be speculative while loading. */
export const tipFrame = (state: DrillState): DrillFrame => state.stack.at(-1) ?? state.stack[0];

/** The drill path, root-first — the ids, not the levels. What `onDrill` reports. */
export const drillPath = (state: DrillState): readonly string[] => state.stack.flatMap((f) => (f.parentId === undefined ? [] : [f.parentId]));

export type CacheKey = `${string}:${string}`;

export const cacheKey = (level: string, parentId?: string): CacheKey => `${level}:${parentId ?? "*"}`;

/**
 * Bounded LRU.
 *
 * A tambon FeatureCollection is megabytes; a user drilling through 30 provinces must not hold all 30.
 * The bound is exactly why `parentLabel`/`parentBounds` live in the FRAME — eviction must not break
 * `back`.
 *
 * **Keyed on level AND parent.** Keying on level alone is a real bug: two provinces' district sets are
 * both `"district"`.
 *
 * **A failure is never cached.** A cached rejection makes the level permanently broken until remount.
 */
export class LevelCache {
  readonly #entries = new Map<CacheKey, LevelData>();

  constructor(readonly max = 12) {}

  get(key: CacheKey): LevelData | undefined {
    const hit = this.#entries.get(key);
    if (!hit) return undefined;
    // Re-insert ⇒ most-recently-used.
    this.#entries.delete(key);
    this.#entries.set(key, hit);
    return hit;
  }

  set(key: CacheKey, value: LevelData): void {
    if (this.#entries.has(key)) this.#entries.delete(key);
    this.#entries.set(key, value);
    while (this.#entries.size > this.max) {
      const oldest = this.#entries.keys().next().value;
      if (oldest === undefined) break;
      this.#entries.delete(oldest);
    }
  }

  clear(): void {
    this.#entries.clear();
  }

  get size(): number {
    return this.#entries.size;
  }
}

/**
 * The bounding box around a level's geometry — what the camera is fitted to.
 *
 * **This is not optional polish.** Without it the map opens wherever the engine's default camera is
 * (`[0, 0]`, zoom 1) while the data sits at, say, 100°E — so the component renders a perfectly
 * correct choropleth that nobody can see. Found by looking at the playground page rather than by any
 * test, because every assertion about paint passes with the camera pointed at the Atlantic.
 *
 * Three sources, cheapest first:
 *
 * 1. the collection's own `bbox`, if the exporter wrote one (most do not — it is optional in the
 *    GeoJSON spec)
 * 2. the union of the FEATURES' `bbox`es, if they carry them — a bbox per feature is common and
 *    costs one pass over N features rather than over N×points
 * 3. a full walk of the coordinates
 *
 * The walk is bounded work done ONCE per level load, not per frame — a level with 500k points is a
 * few milliseconds, and the alternative is a map pointed at the wrong hemisphere.
 */
export function boundsOf(data: LevelData): BoundsTuple | undefined {
  if (data.bbox) return data.bbox;

  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  let seen = false;

  const take = (lng: number, lat: number) => {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    seen = true;
    if (lng < west) west = lng;
    if (lng > east) east = lng;
    if (lat < south) south = lat;
    if (lat > north) north = lat;
  };

  /** Positions nest to an unknown depth across Point / LineString / Polygon / MultiPolygon, so the
   *  walk keys on "is this a pair of numbers" rather than on the geometry type — one function
   *  instead of a switch that would have to grow a case per type. */
  const walk = (node: unknown) => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === "number" && typeof node[1] === "number") {
      take(node[0], node[1]);
      return;
    }
    for (const child of node) walk(child);
  };

  for (const feature of data.features) {
    if (feature.bbox) {
      const [w, s, e, n] = feature.bbox;
      take(w, s);
      take(e, n);
      continue;
    }
    const bboxProperty = feature.properties?.bbox;
    if (Array.isArray(bboxProperty) && bboxProperty.length === 4) {
      take(Number(bboxProperty[0]), Number(bboxProperty[1]));
      take(Number(bboxProperty[2]), Number(bboxProperty[3]));
      continue;
    }
    walk((feature.geometry as { coordinates?: unknown } | undefined)?.coordinates);
  }

  return seen ? [west, south, east, north] : undefined;
}
