"use client";

/**
 * The reconciler — the one effect that touches the engine's sources and layers.
 *
 * `paint.ts` decides what a layer LOOKS like; this decides when to add it, when to update it in
 * place, and when to take it away. The split matters because the second half is where the silent
 * failures live, and there are exactly four:
 *
 * 1. **Adding data without repainting.** A choropleth's `fill-color` is a `match` over THIS level's
 *    join keys. Set new data with the old expression and every feature misses every arm and takes the
 *    transparent fallback — the country view paints and every level below it is blank, with the join
 *    succeeding, the legend recomputing, and the borders still drawing. Silent, and it reads as "the
 *    child level has no data".
 * 2. **Remove-and-re-add instead of update.** Drops a frame (a white flash on every drill) and
 *    discards `feature-state` as a side effect rather than as a decision.
 * 3. **Trusting a ref over the engine.** A style swap or a StrictMode cleanup removes the source while
 *    the ref still says "applied", and the update path then writes to nothing.
 * 4. **Insertion order.** `addLayer(spec, before)` puts a layer immediately before `before`, so
 *    adding in array order against one fixed seam realises the array's back-to-front z-order — and
 *    keeps every data layer under the basemap's own labels.
 */
import { useEffect, useRef } from "react";

import { addSource, hasLayer, hasSource, removeSourceAndLayers, setLayerVisibility, setPaint, setSourceData } from "./engine";
import { planLayer } from "./paint";
import { DATA_INSERTION_LAYER_ID } from "./style";

import type { MapEngineInstance } from "./engine-types";
import type { MapLayer } from "./layers";
import type { PaintPlan } from "./paint";
import type { MapLayerProjection } from "./projection";
import type { MapStyleMode } from "./style-colors.generated";

export interface UseMapPaintOptions {
  readonly instance: MapEngineInstance | undefined;
  readonly ready: boolean;
  readonly mode: MapStyleMode;
  readonly projections: readonly MapLayerProjection[];
  readonly specs: readonly MapLayer[];
  /** Layer ids whose points draw as DOM markers, so the painter skips them entirely. */
  readonly domPointLayers: ReadonlySet<string>;
  /** Bumped by a style swap, so the reconciler knows its ref is stale even though nothing else moved. */
  readonly styleGeneration: number;
  /** `selection.emphasis: "isolate"` AND a live selection — the dim-everything-else treatment. Both
   *  halves, because the expression must not be emitted when nothing is selected: it would dim the
   *  whole layer. @default false */
  readonly isolate?: boolean;
}

export interface UseMapPaintResult {
  /** Every hit-testable layer id, in paint order. Scoping the hit test is what stops a click landing
   *  on a basemap road name and the drill-down trying to descend into it. */
  readonly interactiveLayerIds: readonly string[];
  /** Layer id → the engine source it reads, for `feature-state` writes. */
  readonly sourceByLayer: ReadonlyMap<string, string>;
}

/**
 * The result, **read at EVENT time rather than at render time.**
 *
 * This is a returned REF on purpose, and it fixed a defect that made every polygon dead: the layer
 * ids are computed by the effect below, so a value destructured during render is the PREVIOUS pass's
 * answer — `[]` on the first render. A pointer handler that closed over that snapshot scoped its hit
 * test to no layers forever unless something else happened to re-render the component, and MapLibre
 * with an empty `layers` array matches nothing. Click, hover, popup, selection and the whole
 * drill-down were silently inert; only DOM markers worked, because their handlers are direct.
 *
 * A handler must ask "what is hit-testable NOW", so it gets the box rather than the contents.
 */
export type MapPaintRef = { readonly current: UseMapPaintResult };

export function useMapPaint(options: UseMapPaintOptions): MapPaintRef {
  const { instance, ready, mode, projections, specs, domPointLayers, styleGeneration, isolate = false } = options;

  /** What is currently ON the engine — the layer ids we added, per data layer. */
  const appliedRef = useRef(
    new Map<string, { readonly plan: PaintPlan; readonly generation: number; readonly signature: string; readonly visible: boolean }>()
  );
  const resultRef = useRef<UseMapPaintResult>({ interactiveLayerIds: [], sourceByLayer: new Map() });

  useEffect(() => {
    if (!instance || !ready) return;

    const applied = appliedRef.current;
    const specById = new Map(specs.map((spec) => [spec.id, spec]));
    const wanted = new Set<string>();
    const interactiveLayerIds: string[] = [];
    const sourceByLayer = new Map<string, string>();

    for (const projection of projections) {
      const spec = specById.get(projection.id);
      if (!spec) continue;
      const plan = planLayer(projection, spec as never, mode, domPointLayers.has(projection.id), isolate);
      if (!plan) continue;
      wanted.add(projection.id);
      sourceByLayer.set(projection.id, plan.sourceId);
      if (projection.visible) interactiveLayerIds.push(...(projection.interactive ? plan.interactiveLayerIds : []));

      const previous = applied.get(projection.id);
      // Ask the ENGINE, not just the ref — see failure 3 in the header.
      const live = previous !== undefined && previous.generation === styleGeneration && hasSource(instance, plan.sourceId);

      if (live) {
        /* Nothing changed ⇒ touch nothing. The guard is not an optimisation: every `setSourceData` and
         * every `setPaintProperty` marks the map dirty, and a map that is marked dirty on every render
         * never becomes idle — `map.loaded()` stays false, `idle` never fires, and `data-map-idle`
         * never latches. The map paints correctly and reports that it has not finished, which is a
         * hang with no error anywhere and cost a long debugging pass.
         *
         * A LAYER signature rather than a data one: the plan's paint objects and the source's data
         * reference are what an update would write, and comparing them is O(layers) rather than
         * O(rows). */
        const signature = planSignature(plan);
        if (previous.signature === signature) {
          /* Visibility too, and only when it CHANGED. `setLayoutProperty` marks the style dirty even
           * when the value it writes is the value already there — so an unconditional write on every
           * pass is `_sourcesDirty` set forever, `map.loaded()` false forever, and a map that paints
           * correctly while reporting it has not finished. That was the last of four instances of the
           * same failure in this component, and the only one whose write looked harmless. */
          if (previous.visible !== projection.visible) {
            for (const layer of plan.layers) setLayerVisibility(instance, String(layer.id), projection.visible);
          }
          applied.set(projection.id, { plan, generation: styleGeneration, signature, visible: projection.visible });
          continue;
        }
        if (plan.source && "data" in plan.source) setSourceData(instance, plan.sourceId, plan.source.data);
        // ...and REPAINT. See failure 1: new data with the old expression paints nothing.
        repaint(instance, plan);
      } else {
        // A partial application — the source survived a swap but the layers did not, or vice versa —
        // is cleaned before re-adding, so `addSource` never throws on an id that already exists.
        if (previous)
          removeSourceAndLayers(
            instance,
            previous.plan.sourceId,
            previous.plan.layers.map((l) => String(l.id))
          );
        addSource(instance, plan.sourceId, plan.source ?? {}, plan.layers, hasLayer(instance, DATA_INSERTION_LAYER_ID) ? DATA_INSERTION_LAYER_ID : undefined);
        applied.set(projection.id, { plan, generation: styleGeneration, signature: planSignature(plan), visible: projection.visible });
      }

      // `layout.visibility`, never removal: a removed layer loses its feature-state, its paint and
      // its z-position, so toggling off and on again would not be the identity operation a reader
      // assumes it is. Written here unconditionally because this branch has just (re-)added the
      // layers, so there is no previous value to compare against.
      for (const layer of plan.layers) setLayerVisibility(instance, String(layer.id), projection.visible);

      applied.set(projection.id, { plan, generation: styleGeneration, signature: planSignature(plan), visible: projection.visible });
    }

    for (const [id, entry] of applied) {
      if (wanted.has(id)) continue;
      removeSourceAndLayers(
        instance,
        entry.plan.sourceId,
        entry.plan.layers.map((l) => String(l.id))
      );
      applied.delete(id);
    }

    resultRef.current = { interactiveLayerIds, sourceByLayer };
  }, [instance, ready, mode, projections, specs, domPointLayers, styleGeneration, isolate]);

  /* Cleared on unmount so a remount does not believe layers exist on an engine that was torn down.
   * The engine itself is gone by then, so nothing is removed — only the bookkeeping. */
  useEffect(
    () => () => {
      appliedRef.current = new Map();
    },
    []
  );

  /* The REF, not its contents — see `MapPaintRef`. Kept out of state deliberately: this changes on
   * every data update and only the pointer handlers read it, so putting it in state would re-render
   * the whole component to tell nobody. */
  return resultRef;
}

/** The source id a layer's `feature-state` writes go to. Exported so a pointer handler does not have
 *  to hold the map the reconciler built. */

export { sourceIdFor } from "./paint";

/**
 * What an update would actually WRITE, as a string.
 *
 * The source's `data` is compared by REFERENCE (its identity is what `setSourceData` would push) while
 * the paint objects are serialised, because those are small, literal, and the thing that changes when a
 * scale is re-binned. Serialising the data would be O(rows) on every render — the cost this exists to
 * avoid.
 */
function planSignature(plan: PaintPlan): string {
  const data = plan.source && "data" in plan.source ? dataId(plan.source.data) : "-";
  return `${data}|${plan.layers.map((layer) => `${String(layer.id)}:${JSON.stringify(layer.paint ?? {})}:${JSON.stringify(layer.filter ?? null)}`).join("|")}`;
}

/** A stable id per data OBJECT, so a reference comparison survives being put in a string. A WeakMap
 *  rather than a counter on the object, because the object is the caller's. */
const dataIds = new WeakMap<object, number>();
let nextDataId = 0;
function dataId(data: unknown): string {
  if (!data || typeof data !== "object") return String(data);
  let id = dataIds.get(data);
  if (id === undefined) {
    id = nextDataId++;
    dataIds.set(data, id);
  }
  return `d${id}`;
}

/**
 * Re-apply every paint property a plan declares.
 *
 * Split out of the effect because it is the fix for the header's failure 1, and that failure deserves
 * a name: a choropleth's `fill-color` is a `match` over THIS level's join keys, so new data with the
 * old expression means every feature misses every arm and takes the transparent fallback.
 */
function repaint(instance: MapEngineInstance, plan: PaintPlan): void {
  for (const layer of plan.layers) {
    const paint = layer.paint as Record<string, unknown> | undefined;
    if (!paint) continue;
    for (const [property, value] of Object.entries(paint)) setPaint(instance, String(layer.id), property as never, value);
  }
}
