/**
 * The projection — **one derived model per layer, computed once, read by everything.**
 *
 * There are four consumers of "what is this layer currently showing": the WebGL painter, the legend
 * stack, the DOM marker layer, and the accessible text alternative. Letting each derive its own is
 * how a legend comes to describe a distribution the map is not painting, and a screen reader is told
 * a number the sighted reader cannot see. So the derivation happens **here, once**, and the four
 * consumers only render.
 *
 * Two properties this module must keep, and both are load-bearing rather than tidy:
 *
 * 1. **It is PURE, and it never touches the engine.** That is what makes the text alternative render
 *    on the server at zero cost (`21-layers-design.md` §3d — the page has real content before any JS
 *    runs, which is D2's second half), and it is what lets a unit test assert the whole model with no
 *    WebGL anywhere.
 * 2. **Nothing screen-space happens here.** DOM clustering is a PIXEL question — two pins 40px apart
 *    at z6 are 400km apart and must merge; the same two at z14 are metres apart and must not — so it
 *    needs a live camera and belongs in the component. This module hands over lng/lat and stops.
 */
import { warnPositiveInt } from "../../lib/dev-warn";

import { joinRows } from "./join";
import { isLevels, toneOf } from "./layers";
import { resolveScale } from "./scale";

import type { LngLatTuple } from "./engine-types";
import type { JoinResult, JoinFeature } from "./join";
import type { MapGeoJson, MapLayer, MapLevel, MapLineWeight, MapMarkerShape, MapOpacity, MapSizeRange } from "./layers";
import type { MapScaleDatum, MapScaleResolution } from "./scale";
import type { MapStyleMode, MapTone } from "./style-colors.generated";

/** One point, ready to place. `row` is carried through so a popup and a marker renderer get the
 *  caller's own object rather than our copy of three of its fields. */
export interface ProjectedPoint<Row = unknown> {
  readonly key: string;
  readonly position: LngLatTuple;
  readonly name?: string;
  readonly tone: MapTone;
  /** `undefined` when the layer has no `size` — the marker draws at its natural step. */
  readonly magnitude?: number;
  readonly row: Row;
}

/** One route, ready to draw. */
export interface ProjectedLine<Row = unknown> {
  readonly key: string;
  readonly path: readonly LngLatTuple[];
  readonly name?: string;
  readonly tone: MapTone;
  readonly row: Row;
}

/** One weighted sample for a density surface. */
export interface ProjectedWeight {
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

export type MapLayerProjection =
  | (ProjectionBase & {
      readonly kind: "choropleth";
      /** `undefined` before the first level has loaded. */
      readonly features?: MapGeoJson;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the union's erasure; see `layers.ts`.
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
    })
  | (ProjectionBase & {
      readonly kind: "points";
      readonly points: readonly ProjectedPoint[];
      readonly marker: MapMarkerShape;
      readonly sizeRange: MapSizeRange;
      /** The measured span of `size.value`, so a bubble's radius is relative to the SET rather than
       *  to an absolute number that means nothing at a different scale. */
      readonly magnitudeRange?: readonly [number, number];
      readonly clustered: boolean;
    })
  | (ProjectionBase & { readonly kind: "heatmap"; readonly weights: readonly ProjectedWeight[]; readonly ramp?: readonly string[] })
  | (ProjectionBase & { readonly kind: "lines"; readonly lines: readonly ProjectedLine[]; readonly weight: MapLineWeight })
  | (ProjectionBase & {
      readonly kind: "areas";
      readonly features: MapGeoJson;
      readonly toneByIndex: readonly MapTone[];
      readonly names: readonly string[];
    })
  | (ProjectionBase & { readonly kind: "raster" });

/** The kind's own word, when a layer brought no `label`. Keyed by `MapLayerKind`, so a new member
 *  cannot be added without one. */
export type MapKindLabels = Readonly<Record<MapLayer["kind"], string>>;

/** What the projection needs from outside itself. All data — no engine, by design. */
export interface ProjectContext {
  readonly mode: MapStyleMode;
  readonly locale: string;
  readonly kindLabels: MapKindLabels;
  readonly noDataStroke: string;
  /** Per-layer live state the hook owns: the toggle and the opacity a caller or a control changed. */
  readonly overrides: ReadonlyMap<string, { readonly visible?: boolean; readonly opacity?: MapOpacity }>;
  /** Per-choropleth drill state, keyed by layer id. */
  readonly drill: ReadonlyMap<
    string,
    { readonly features?: MapGeoJson; readonly level: MapLevel; readonly loading: boolean; readonly error: unknown; readonly canDrill: boolean }
  >;
  /** The active time frame's key, when a `time` axis is configured. */
  readonly frame?: string;
}

/** The default display name for a feature — the `name` property, which every admin dataset carries
 *  and which the basemap's own label expression already prefers. */
const defaultFeatureName = (feature: JoinFeature): string => String(feature.properties?.name ?? "");

/**
 * A number formatter whose precision is derived from the SPAN, not fixed.
 *
 * A quantile break is an INTERPOLATED value and prints its full float otherwise — the legend read
 * `"109,353.167 – 122,289.333"`, three decimals of noise on a currency map. Over a span of 100+ the
 * fractional part cannot matter; under it (a ratio, a rate, a per-capita figure) it is the whole
 * signal, so it is kept.
 */
export function makeFormatter(locale: string, span: number): (value: number) => string {
  const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: span >= 100 ? 0 : 2 });
  return (value: number) => formatter.format(value);
}

/** Project one layer. See the module header for the two properties this must keep. */

// halves of one decision in six files and make the shared preamble a parameter object.
export function projectLayer(layer: MapLayer, context: ProjectContext): MapLayerProjection {
  const override = context.overrides.get(layer.id);
  const base = {
    id: layer.id,
    label: layer.label ?? context.kindLabels[layer.kind],
    visible: override?.visible ?? layer.visible ?? true,
    opacity: override?.opacity ?? layer.opacity ?? "full",
    interactive: layer.interactive ?? layer.kind !== "raster",
  };

  switch (layer.kind) {
    case "choropleth": {
      const drill = context.drill.get(layer.id);
      const features = drill?.features ?? (isLevels(layer.features) ? undefined : layer.features);
      const level = drill?.level ?? (isLevels(layer.features) ? layer.features.levels[0] : { key: layer.id, label: base.label });

      if (!features) {
        return {
          ...base,
          kind: "choropleth",
          joinProperty: layer.joinOn.feature,
          nameByKey: new Map(),
          format: makeFormatter(context.locale, 0),
          level,
          loading: drill?.loading ?? true,
          error: drill?.error,
          canDrill: drill?.canDrill ?? false,
          renderedCount: 0,
        };
      }

      const join = joinRows(features.features, filterByFrame(layer.rows, layer.frame, context.frame), {
        joinOn: layer.joinOn,
        scale: layer.scale,
        // With a hierarchy, `rows` is ONE flat set covering every level, so most rows are legitimately
        // unmatched at any moment and the warning would fire on every correct usage.
        warnUnmatchedRows: !isLevels(layer.features),
      });

      const data: MapScaleDatum[] = [];
      for (const outcome of join.outcomes) {
        if (outcome.measure.kind === "value") data.push({ key: outcome.key, value: outcome.measure.value });
        else if (outcome.measure.kind === "category") data.push({ key: outcome.key, category: outcome.measure.category });
      }

      const scale = resolveScale(layer.scale, data, { mode: context.mode, hasNoData: join.diagnostics.hasNoData, noDataStroke: context.noDataStroke });

      let span = 0;
      if (scale.bins && scale.bins.bins.length > 0) {
        const first = scale.bins.bins[0];
        const last = scale.bins.bins.at(-1);
        if (first && last) span = last.max - first.min;
      }
      const nameOf = layer.name ?? defaultFeatureName;
      const nameByKey = new Map<string, string>();
      for (const feature of features.features) {
        const key = feature.properties?.[layer.joinOn.feature];
        if (key !== undefined && key !== null) nameByKey.set(String(key), nameOf(feature));
      }

      return {
        ...base,
        kind: "choropleth",
        features,
        join,
        scale,
        joinProperty: layer.joinOn.feature,
        nameByKey,
        format: layer.scale.kind === "categorical" ? String : (layer.scale.formatValue ?? makeFormatter(context.locale, span)),
        level,
        loading: drill?.loading ?? false,
        error: drill?.error,
        canDrill: drill?.canDrill ?? false,
        renderedCount: join.outcomes.length,
      };
    }

    case "points": {
      const rows = filterByFrame(layer.rows, layer.frame, context.frame);
      const points: ProjectedPoint[] = rows.map((row) => ({
        key: layer.key(row),
        position: layer.position(row),
        name: layer.name?.(row),
        tone: toneOf(layer.tone, row),
        magnitude: layer.size?.value(row),
        row,
      }));

      let magnitudeRange: readonly [number, number] | undefined;
      if (layer.size !== undefined) {
        let min = Infinity;
        let max = -Infinity;
        for (const point of points) {
          if (point.magnitude === undefined || !Number.isFinite(point.magnitude)) continue;
          min = Math.min(min, point.magnitude);
          max = Math.max(max, point.magnitude);
        }
        // A single value, or none: there is no span to scale against, so the marker draws at its own
        // natural step rather than at the ramp's floor (which would be the smallest possible dot for
        // a map where every point is equal).
        magnitudeRange = Number.isFinite(min) && max > min ? [min, max] : undefined;
      }

      /* The one open scalar on the whole layer surface, and it owes this warning rather than a clamp:
       * a `radius` of 0 makes the grid one cell per point, so the engine produces "clusters" of one
       * and reports nothing. A clamp would hide the mistake; the warning names it. */
      if (layer.cluster && "radius" in layer.cluster) warnPositiveInt("<DataMap> points cluster", "radius", layer.cluster.radius);

      return {
        ...base,
        kind: "points",
        points,
        marker: layer.marker ?? "pin",
        sizeRange: layer.size?.range ?? "md",
        magnitudeRange,
        clustered: layer.cluster !== false && layer.cluster !== undefined,
        renderedCount: points.length,
      };
    }

    case "heatmap": {
      const rows = filterByFrame(layer.rows, layer.frame, context.frame);
      const raw = rows.map((row) => ({ position: layer.position(row), weight: layer.weight?.(row) ?? 1 }));
      /* NORMALISED to 0..1, and this is not a nicety — `heatmap-weight` is interpolated over the
       * literal domain `[0, 1]`, so a caller weighting by a real quantity (orders, population, a
       * pickup count) hands the engine values in the hundreds and every one of them clamps to the
       * top. The surface then saturates at the ramp's hot end wherever there is any data at all,
       * which is the "three red blobs over a whole country" the showcase shipped: a density map that
       * has stopped encoding density. Dividing by the maximum keeps the RELATIVE weights exactly and
       * puts them in the range the paint property actually reads. */
      let max = 0;
      for (const w of raw) if (w.weight > max) max = w.weight;
      const weights = max > 0 && max !== 1 ? raw.map((w) => ({ position: w.position, weight: w.weight / max })) : raw;
      return { ...base, kind: "heatmap", weights, ramp: layer.ramp, renderedCount: weights.length };
    }

    case "lines": {
      const rows = filterByFrame(layer.rows, layer.frame, context.frame);
      const lines: ProjectedLine[] = rows.map((row) => ({
        key: layer.key(row),
        path: layer.path(row),
        name: layer.name?.(row),
        tone: toneOf(layer.tone, row),
        row,
      }));
      return { ...base, kind: "lines", lines, weight: layer.weight ?? "md", renderedCount: lines.length };
    }

    case "areas": {
      const nameOf = layer.name ?? defaultFeatureName;
      const toneByIndex = layer.features.features.map((feature) => toneOf(layer.tone, feature));
      const names = layer.features.features.map((feature) => nameOf(feature));
      return { ...base, kind: "areas", features: layer.features, toneByIndex, names, renderedCount: layer.features.features.length };
    }

    case "raster": {
      // An image has no data to project, and claiming otherwise is the false green this whole module
      // exists to avoid — see `text-alternative.tsx`.
      return { ...base, kind: "raster", renderedCount: 0 };
    }
  }
}

/**
 * The time axis, applied.
 *
 * A frame key is opaque and is matched by equality — the map never parses a date, because formatting
 * owns locale, zone and era and those belong to the app (AGENTS §4). A layer with no `frame`
 * accessor is shown in every frame, which is what makes a static layer legal beside an animated one.
 */
function filterByFrame<Row>(rows: readonly Row[], of: ((row: Row) => string) | undefined, frame: string | undefined): readonly Row[] {
  if (frame === undefined || of === undefined) return rows;
  return rows.filter((row) => of(row) === frame);
}
