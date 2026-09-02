/* The map subpath — `import { DataMap, useMapView, pointsLayer } from "jenosize-ui/data-map"`.
 *
 * ONE entry, because the whole component is one graph: the hook, the six layer builders, the engine
 * adapter, the generated style and the labels table all reach each other. Splitting `useMapView` from
 * `<DataMap>` would put them in a shared chunk that both entries import anyway — two subpaths, one
 * bundle, and a second name to keep in step for nothing.
 *
 * `maplibre-gl` is externalised by pattern in `tsup.config.ts`, so nothing here inlines the ~1 MB
 * engine; `pnpm treeshake:check` proves a `jenosize-ui/button` import does not reach it. */
export { DataMap } from "../components/data-map/DataMap";
export type { DataMapProps, MapControl, MapFallback, MapTextAlternative } from "../components/data-map/DataMap";

export { useMapView } from "../components/data-map/use-map-view";
export type {
  UseMapViewOptions,
  UseMapViewResult,
  MapCameraOptions,
  MapZoomRange,
  MapFit,
  MapFitFraming,
  MapFitOptions,
  MapIntro,
  MapSelectionOptions,
  MapTimeOptions,
  MapTimeFrame,
  MapTimeState,
  MapFeatureRef,
  MapLayerState,
  MapDrillState,
  MapFitTarget,
} from "../components/data-map/use-map-view";

/* The six builders. Plain function exports, never a lowercase namespace object — `compound:check`'s
 * scan is PascalCase-only, so a namespace would pass a rule that was never asked the question. */
export { areasLayer, choroplethLayer, heatmapLayer, linesLayer, pointsLayer, rasterLayer } from "../components/data-map/layers";
export type {
  MapLayer,
  MapLayerKind,
  MapLayerBase,
  MapOpacity,
  MapLayerLegend,
  MapScale,
  MapQuantitativeValue,
  MapRamp,
  MapDivergingRamp,
  MapCategory,
  MapAggregate,
  MapLevel,
  MapLevels,
  MapOutline,
  MapFeatureLabels,
  MapMarkerShape,
  MapSizeRange,
  MapPointsMode,
  MapClusterOptions,
  MapHeatRadius,
  MapLineWeight,
  MapAreaFill,
  MapImageCorners,
  MapRasterSource,
  MapGeoJson,
  MapChoroplethLayerSpec,
  MapPointsLayerSpec,
  MapHeatmapLayerSpec,
  MapLinesLayerSpec,
  MapAreasLayerSpec,
  MapRasterLayerSpec,
} from "../components/data-map/layers";

export { DEFAULT_MAP_SOURCE } from "../components/data-map/style";
export type { MapTileSource } from "../components/data-map/style";
export type { MapLegendDisplay, MapLegendCollapse, MapLegendLayout, MapLegendOptions } from "../components/data-map/legend";
export type {
  MapHandle,
  LngLatTuple,
  BoundsTuple,
  PaddingBox,
  CameraMove,
  CameraPosition,
  RenderedFeature,
  /* `FitBoundsMove` shipped from the ROOT barrel only, under a comment claiming this list matched it
   * — so a subpath consumer could call `handle.fitBounds` and had no way to name its argument.
   * `barrel-parity.test.ts` now proves the claim instead of asserting it. */
  FitBoundsMove,
} from "../components/data-map/engine-types";
/** Named by `UseMapViewResult.status`, and previously exported from neither barrel — a public field
 *  whose type a consumer could not write down. */
export type { MapEngineStatus } from "../components/data-map/use-map-engine";
/** Named by `UseMapViewResult.internal`, and by `UseMapViewOptions`'s six one-layer overloads. Both
 *  are reachable from a public signature, so both must be nameable — and exporting
 *  `UseMapViewBaseOptions` is also what lets `pnpm state:check` see the seven options that were
 *  hiding behind it. */
export type { MapViewInternal, UseMapViewBaseOptions } from "../components/data-map/use-map-view";
export type { MapStyleMode, MapStylePart, MapTone, MapDivergingRampName } from "../components/data-map/style-colors.generated";
export type { MapLabels } from "../components/data-map/labels";
export type { LevelData, LevelFeature, DrillFrame } from "../components/data-map/drill";
export type { JoinFeature } from "../components/data-map/join";
export type { BinStrategy } from "../components/data-map/bins";
