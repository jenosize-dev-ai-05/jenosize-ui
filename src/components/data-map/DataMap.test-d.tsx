/* Type-level probes for `<DataMap>` ＋ `useMapView`. Checked by `pnpm typecheck`, not run by vitest
 * (the `include` glob is `*.test.{ts,tsx}`, which this deliberately does not match).
 *
 * Every `@ts-expect-error` here MUST error. If a guarantee regresses, the unused-directive check
 * turns the silent loss into a build failure — that is the whole point of the file.
 *
 * It holds three lines no gate can:
 *
 * 1. **`state:check` compares TOP-LEVEL NAMES only.** Its own stated blind spot is a state prop
 *    nested one level down, so the "no second data channel" guarantee is proved here.
 * 2. **`AtLeastOne` makes `{}` a type error**, because an empty object is a second spelling of the
 *    default and a switch must travel with its settings.
 * 3. **The six builders infer `Row` from `rows`** — the whole reason they exist, since a
 *    heterogeneous array literal does not instantiate a generic union per element.
 */
import * as React from "react";

import { DataMap } from "./DataMap";
import { areasLayer, choroplethLayer, heatmapLayer, linesLayer, pointsLayer, rasterLayer } from "./layers";
import { useMapView } from "./use-map-view";

import type { MapChoroplethLayerSpec, MapGeoJson, MapPointsLayerSpec } from "./layers";

interface Sale {
  readonly provinceCode: string;
  readonly salesTY: number;
  readonly population: number;
  readonly party: "a" | "b";
}
interface Branch {
  readonly branchId: string;
  readonly lng: number;
  readonly lat: number;
  readonly revenue: number;
}

declare const sales: readonly Sale[];
declare const branches: readonly Branch[];
declare const geo: MapGeoJson;

/* ── 1 · the builders infer `Row`, with no annotation at the call site ───────────────────────── */

export const choropleth = choroplethLayer({
  id: "sales",
  features: geo,
  rows: sales,
  // `row` is `Sale` here — inferred from the sibling `rows`, which is what the builder buys.
  joinOn: { feature: "adm1_pcode", row: (row) => row.provinceCode },
  scale: { kind: "sequential", value: (row) => row.salesTY, aggregate: "sum" },
});

export const points = pointsLayer({
  id: "branches",
  rows: branches,
  key: (row) => row.branchId,
  position: (row) => [row.lng, row.lat],
  size: { value: (row) => row.revenue, range: "md" },
});

export const lines = linesLayer({
  id: "routes",
  rows: branches,
  key: (row) => row.branchId,
  path: (row) => [[row.lng, row.lat]],
});

export const heat = heatmapLayer({ id: "heat", rows: branches, position: (row) => [row.lng, row.lat], weight: (row) => row.revenue });
export const areas = areasLayer({ id: "zones", features: geo });
export const raster = rasterLayer({ id: "plan", source: { kind: "tilejson", url: "https://x.test/t.json" } });

export function builderProbes() {
  /* A `@ts-expect-error` suppresses the NEXT LINE only, and prettier expands a long call across
   * several — so every directive here sits immediately above the property that must fail, not above
   * the call. Getting that wrong is how a probe passes for the wrong reason. */
  choroplethLayer({
    id: "x",
    features: geo,
    rows: sales,
    // @ts-expect-error - a field that is not on `Sale` still errors INSIDE the builder.
    joinOn: { feature: "a", row: (row) => row.nope },
    scale: { kind: "sequential", value: (row) => row.salesTY },
  });

  choroplethLayer({
    id: "x",
    features: geo,
    rows: sales,
    joinOn: { feature: "a", row: (r) => r.provinceCode },
    // @ts-expect-error - a SEQUENTIAL value must be a number; a string belongs to `categorical`.
    scale: { kind: "sequential", value: (row) => row.party },
  });

  choroplethLayer({
    id: "x",
    features: geo,
    rows: sales,
    joinOn: { feature: "a", row: (r) => r.provinceCode },
    // @ts-expect-error - `categorical` has no `aggregate`: there is nothing to add up, so the type
    // does not offer a prop that would be silently dead.
    scale: { kind: "categorical", value: (r) => r.party, categories: [], aggregate: "sum" },
  });

  // @ts-expect-error - opacity is a four-step ladder, not a 0..1 number.
  pointsLayer({ id: "z", rows: branches, key: (r) => r.branchId, position: (r) => [r.lng, r.lat], opacity: 0.5 });

  // @ts-expect-error - a caller never names a colour: `tone` is the library's own closed union.
  areasLayer({ id: "z", features: geo, tone: "#7c3aed" });

  // @ts-expect-error - there is no `paint` escape hatch, and there never will be while the style is
  // generated: a `var()` in a WebGL paint property fails silently.
  areasLayer({ id: "z", features: geo, paint: { "fill-color": "red" } });

  // @ts-expect-error - same rule as `camera: {}`, one level in: a cluster switch with no settings.
  pointsLayer({ id: "y", rows: branches, key: (r) => r.branchId, position: (r) => [r.lng, r.lat], cluster: {} });
}

/* ── 1b · the one-layer shorthand infers the same `Row`, and stays exactly one layer ──────────── */

/*
 * A shorthand is only legitimate while it CANNOT become a second channel. Three things prove that
 * here, and none of them is a runtime warning: the accessor still types against the caller's own row,
 * two shorthands together are rejected, and a `layers` beside one is rejected. `state:check` can see
 * none of this — it compares top-level names between a component and a hook, not overloads.
 */
export function ShorthandProbes() {
  // Infers `Row = Sale` from `rows`, exactly as `choroplethLayer<Sale>()` does — an overload is a
  // single non-union target, which is the whole reason this is six overloads and not one union.
  useMapView({
    choropleth: {
      id: "sales",
      features: geo,
      rows: sales,
      joinOn: { feature: "code", row: (r) => r.provinceCode },
      scale: { kind: "sequential", value: (r) => r.salesTY },
    },
    camera: { fit: "cover" },
  });

  useMapView({ points: { id: "b", rows: branches, key: (r) => r.branchId, position: (r) => [r.lng, r.lat] } });
  useMapView({ raster: { id: "plan", source: { kind: "tilejson", url: "/x.json" } } });

  useMapView({
    choropleth: {
      id: "sales",
      features: geo,
      rows: sales,
      joinOn: { feature: "code", row: (r) => r.provinceCode },
      // @ts-expect-error - a typo in the accessor is still a compile error through the shorthand.
      scale: { kind: "sequential", value: (r) => r.salesTz },
    },
  });

  /* Hoisted and pre-typed so the two rejections below fit on ONE line: overload resolution reports
   * "no overload matches" at the first key the surviving overload cannot take, and a
   * `@ts-expect-error` only covers the line it precedes. */
  const choro: MapChoroplethLayerSpec<Sale> = {
    id: "a",
    features: geo,
    rows: sales,
    joinOn: { feature: "code", row: (r) => r.provinceCode },
    scale: { kind: "sequential", value: (r) => r.salesTY },
  };
  const points: MapPointsLayerSpec<Branch> = { id: "b", rows: branches, key: (r) => r.branchId, position: (r) => [r.lng, r.lat] };

  // @ts-expect-error - two shorthands are two layers, and two layers is the `layers` form: ORDER starts carrying meaning there.
  useMapView({ choropleth: choro, points });

  // @ts-expect-error - `layers` beside a shorthand is the one-state-owner failure in miniature: two spellings of one thing, able to disagree.
  useMapView({ layers: [areasLayer({ id: "a", features: geo })], choropleth: choro });
}

/* ── 2 · the switches travel with their settings, and 3 · ONE state owner ───────────────────── */

export function StateOwnerProbes() {
  const view = useMapView({
    layers: [choropleth, points, lines, heat, areas, raster],
    camera: { fit: "cover" },
    selection: { mode: "single", emphasis: "isolate" },
  });

  // @ts-expect-error - `{}` is a second spelling of the default, and `AtLeastOne` refuses it.
  useMapView({ layers: [choropleth], camera: {} });

  // @ts-expect-error - a map with ZERO layers is not a thing, and the tuple says so.
  useMapView({ layers: [] });

  /* Probed as PROPS OBJECTS rather than as JSX: a `@ts-expect-error` in a JSX comment suppresses the
   * element's error, not the attribute's, so two of these passed for the wrong reason when written
   * that way — the guarantee looked held and was not being checked at all. */
  type Props = React.ComponentProps<typeof DataMap>;

  // @ts-expect-error - `layers` lives on the hook. A second channel means props that are silently
  // dead and duplicates that can disagree.
  const withLayers: Props = { view, layers: [points] };
  // @ts-expect-error - so does `camera`.
  const withCamera: Props = { view, camera: { zoom: 6 } };
  // @ts-expect-error - and `selection`, which `state:check`'s top-level-name rule DOES cover but its
  // nested blind spot does not.
  const withSelection: Props = { view, selection: { mode: "single" } };
  // @ts-expect-error - `view` is REQUIRED. An optional instance is a second owner.
  const withoutView: Props = { legend: "none" };

  /* ── the legend's two axes ─────────────────────────────────────────────────────────────────── */

  // Both axes together — the combination a single union could not express, since a layout and a collapse
  // are independent questions.
  const bothAxes: Props = { view, legend: { layout: "stacked", collapse: "closed" } };
  // Either one alone.
  const collapseOnly: Props = { view, legend: { collapse: "open" } };
  // @ts-expect-error - `{}` is a second spelling of the default, and `AtLeastOne` refuses it.
  const empty: Props = { view, legend: {} };
  // @ts-expect-error - the collapse is not a layout: `"collapsed"` was a member wearing two jobs and is gone.
  const oldMember: Props = { view, legend: "collapsed" };
  // @ts-expect-error - and a collapse value outside the closed set stays a compile error.
  const badCollapse: Props = { view, legend: { collapse: "half" } };

  return (
    <>
      <DataMap view={view} legend="stacked" />
      <span hidden>{[withLayers, withCamera, withSelection, withoutView, bothAxes, collapseOnly, empty, oldMember, badCollapse].length}</span>
    </>
  );
}
