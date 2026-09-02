"use client";

/**
 * `<DataMap>` — **the map you use when the map is part of a product**, not a map you build a product
 * out of.
 *
 * Every other option makes you assemble one. `react-map-gl` gives you `<Source>`, `<Layer>` and a
 * style JSON. deck.gl gives you 33 layer classes. kepler.gl gives you an application to embed. All of
 * them hand you a vendor's cartography, a vendor's English, an inaccessible canvas and an API key.
 *
 * This takes **your rows** and **your geometry** and renders a map that already matches your design
 * system, in both themes, in your language, with a real accessible rendering of the same data beside
 * it — from a package that contains no geometry and needs no key.
 *
 * ## What the component owns, and what it does not
 *
 * It owns the **canvas, the camera and the chrome**. It owns nothing about what is drawn: that all
 * arrives through `view`, a required `useMapView()` instance, because every stateful axis of a map is
 * keyed by layer id and derived from layer data. `<DataMap>` takes **no second data channel** — no
 * `layers`, no `rows`, no `camera` — and `pnpm state:check` holds that line. See `use-map-view.ts`.
 *
 * ## Zero public parts
 *
 * `TIER_A`. There is no `DataMap.Layer`, no `<Source>`, no `paint` object and no `mapStyle` escape.
 * The layer union is a set of TYPES, and a type is not a part a caller can render. The reason is not
 * purity: a parts API only unlocks something if the parts can take arbitrary `paint`, and the
 * generated-style rule means they cannot — so parts would buy ordering-by-JSX and a public surface,
 * for exactly the expressiveness the union already has.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { cn } from "../../lib/cn";
import { devWarn } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { useLocaleConfig } from "../../lib/locale";
import { Button } from "../button/Button";
import { ButtonUtility } from "../button/ButtonUtility";
import { Card } from "../card/Card";
import { XIcon } from "../icons/core";
import { Skeleton } from "../skeleton/Skeleton";

import { chromePadding } from "./camera";
import { MapChrome } from "./controls";
import { DomMarkerLayer, useCameraTick } from "./dom-markers";
import { clearFeatureState, getBounds, getCamera, isMapIdle, moveCamera, onMapEvent, pendingSources, queryAt, setFeatureState, swapStyle } from "./engine";
import { renderedFeatureKey } from "./join";
import { MAP_LABELS } from "./labels";
import { Legend, resolveLegend } from "./legend";
import { ScaleBar } from "./scale-bar";
import { DATA_INSERTION_LAYER_ID, DEFAULT_MAP_SOURCE, basemapAttribution, buildMapStyle, sourceKey, warnDefaultSource } from "./style";
import { MAP_HEAT_SCALE, MAP_TONE_COLORS } from "./style-colors.generated";
import { TextAlternative } from "./text-alternative";
import { TimeBar } from "./time-bar";
import { MapTooltip } from "./tooltip";
import { useMapEngine } from "./use-map-engine";
import { sourceIdFor, useMapPaint } from "./use-map-paint";
import { useCoarsePointer, useReducedMotion, useThemeMode } from "./use-theme-mode";

import type { BoundsTuple, MapHandle } from "./engine-types";
import type { MapLabels } from "./labels";
import type { MapLayer } from "./layers";
import type { MapLegendDisplay, MapLegendLayout, MapLegendSection } from "./legend";
import type { MapLayerProjection } from "./projection";
import type { MapTileSource } from "./style";
import type { MapTone } from "./style-colors.generated";
import type { MapFeatureRef, UseMapViewResult } from "./use-map-view";
import type { LabelReader } from "../../lib/labels";

export type { MapLegendDisplay, MapLegendLayout, MapLegendCollapse, MapLegendOptions } from "./legend";
export type { MapTileSource } from "./style";

/**
 * Which chrome the map draws.
 *
 * A closed set, all ours. MapLibre's own controls stay unmounted — but the REASON is design
 * consistency (one focus ring, one icon set, one token vocabulary), not reach: correction C1 found
 * that `MapOptions.locale` makes the engine's strings perfectly reachable, and we now pass it.
 */
export type MapControl = "zoom" | "reset" | "fitData" | "layers" | "fullscreen" | "scale";

export type MapTextAlternative = "sr-only" | "visible" | "responsive" | "none";

/** What renders when there is no WebGL, and on the server. */
export type MapFallback = "text" | "none" | { readonly image: string; readonly alt: string };

/**
 * **Why `onSelect` is omitted, since `DataMapProps` declares none of its own.**
 *
 * It is a NAME-COLLISION guard, not a leftover. `onSelect` on a `<div>` is the DOM's text-selection
 * event; `onSelect` on this component's state channel — `useMapView({ onSelect })` — is *"a feature
 * was selected"*, which is what anyone writing it here would mean. Leaving the native one spellable
 * lets a caller write `<DataMap onSelect={…}>`, get no error, and never fire: the wrong event, on the
 * wrong object, silently. Omitting it turns that into a compile error that points at the hook.
 */
export interface DataMapProps extends Omit<React.ComponentPropsWithoutRef<"div">, "onSelect"> {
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

const DEFAULT_CONTROLS: readonly MapControl[] = ["zoom", "reset", "fitData", "layers"];

/** Above this many supplied points, `mode: "auto"` switches a layer from DOM markers to WebGL. Below
 *  it a marker is composable and focusable; above it the main thread stops keeping up with the render
 *  loop and every pan stutters. See `MapPointsMode` for the whole ladder. */
const DOM_POINT_CEILING = 300;

/**
 * The "framed by an explicit bbox" marker for `framedLayersRef`.
 *
 * A UNION MEMBER rather than a magic string inside the set, because the set's other members are the
 * CALLER's own layer ids and nothing can promise a sentinel will not collide with one. It shipped as
 * `"\u0000bounds"` for exactly that reason — and a NUL byte in a `.tsx` makes `file(1)` report the
 * source as `data`, which makes plain `grep` skip the whole file without saying so. A type-level
 * sentinel costs one union member and cannot be typed by a caller at all.
 */
const FRAMED_BY_BOUNDS = "bounds" as const;

export function DataMap({
  source = DEFAULT_MAP_SOURCE,
  view,
  legend = "stacked",
  controls = DEFAULT_CONTROLS,
  transport = "bar",
  textAlternative = "sr-only",
  fallback = "text",
  gestures = "cooperative",
  attribution,
  labels: labelOverrides,
  onReady,
  className,
  ...rest
}: DataMapProps) {
  const labels = useLabels("map", MAP_LABELS, labelOverrides);
  const locale = useLocaleConfig().locale?.code ?? "en";
  const mode = useThemeMode();
  const reducedMotion = useReducedMotion();
  const coarsePointer = useCoarsePointer();
  const textId = useId();

  const [container, setContainer] = useState<HTMLElement | null>(null);
  const containerRef = useCallback((node: HTMLDivElement | null) => setContainer(node), []);
  /* The OUTER element, held as state rather than a ref because the fullscreen control has to render
   * again once it exists — a ref would hand it `null` on the only render that matters. */
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const rootRef = useCallback((node: HTMLDivElement | null) => setRoot(node), []);

  const { internal } = view;

  /* The kind → word table, published INTO the hook: it must stay renderable with no provider at all
   * (the server case, and every unit test), so it holds an English fallback and takes the resolved
   * cascade from here.
   *
   * **Memoised on the six STRINGS, never on `labels`.** `useLabels` returns a fresh reader object per
   * render, so a `[labels]` dependency rebuilds this table every time — which pushes new state into
   * the hook, which re-renders, which rebuilds it again. That loop is not slow, it is INFINITE, and
   * its visible symptom is not a hang: React keeps up, the map keeps repainting, and `data-map-idle`
   * never latches — so the pixel gate times out waiting for a map that is working perfectly. Six
   * primitive deps make the identity stable, which is the whole fix. */
  const kindLabels = useMemo(
    () => ({
      choropleth: labels.kindChoropleth,
      points: labels.kindPoints,
      heatmap: labels.kindHeatmap,
      lines: labels.kindLines,
      areas: labels.kindAreas,
      raster: labels.kindRaster,
    }),
    [labels.kindChoropleth, labels.kindPoints, labels.kindHeatmap, labels.kindLines, labels.kindAreas, labels.kindRaster]
  );
  useEffect(() => {
    internal.setKindLabels(kindLabels);
  }, [internal, kindLabels]);

  useEffect(() => {
    // Decision 5b's third obligation: the default host is free, keyless and has NO SLA, so a build
    // still using it says so once. Recoverable in one prop, which is why a warning is enough.
    if (source === DEFAULT_MAP_SOURCE) warnDefaultSource();
  }, [source]);

  const style = useMemo(
    () => buildMapStyle({ mode, source, locale, engineLabels: { markerTitle: labels.engineMarkerTitle } }),
    [mode, source, locale, labels.engineMarkerTitle]
  );

  const cameraOptions = internal.cameraOptions;

  /* ── the opening frame, part ONE: before the first paint ────────────────────────────────────────
   *
   * `bounds` on the engine constructor is the only thing that reaches the reader's eye before the
   * canvas has painted anything. Without it a fitted map opens at `[0, 0]` zoom 1 and holds a flat
   * sheet of water for as long as the style takes to load — measured at ~280ms on this machine, and
   * the correction after `load` is a hard cut out of the Atlantic rather than into a shape.
   *
   * Captured ONCE, and not with `useMemo`: MapLibre reads the constructor exactly once, so a value
   * that kept recomputing would be a bbox walk over every coordinate of every feature on every data
   * change, for an option nobody reads again. Idempotent, so a StrictMode double render is fine. */
  const openingBoundsRef = useRef<BoundsTuple | undefined>(undefined);
  const openingSettledRef = useRef(false);
  if (!openingSettledRef.current) {
    const intent = cameraOptions.fit ?? "contain";
    if (intent === "none" || cameraOptions.center !== undefined) {
      // A pinned camera is already framed; overriding it with a bbox is the one thing `fit: "none"`
      // exists to prevent.
      openingSettledRef.current = true;
    } else {
      const opening = cameraOptions.bounds ?? internal.dataBounds();
      if (opening) {
        openingBoundsRef.current = opening;
        openingSettledRef.current = true;
      }
    }
  }

  const { status, instance, sizeTick, handle } = useMapEngine({
    container,
    style,
    reducedMotion,
    init: {
      cooperativeGestures: gestures === "cooperative",
      center: cameraOptions.center,
      zoom: cameraOptions.zoom,
      minZoom: cameraOptions.zoomRange?.min,
      maxZoom: cameraOptions.zoomRange?.max,
      bounds: openingBoundsRef.current,
      // The chrome is measured after the first commit, so the legend has no width yet and this is
      // the same minimum `padding` initialises to. The opening fit below refines it — a reframe by
      // the legend's width, rather than a cut out of the ocean.
      fitPadding: chromePadding({}),
      fitMaxZoom: cameraOptions.zoomRange?.max,
      /* D4 / correction C1 — the engine's own chrome, in the app's language. `cooperativeGestures` is
       * live on every map by default, so this is not theoretical: without it a Thai UI showed an
       * English "Use ⌘ + scroll to zoom the map" from inside the one file `i18n:check` cannot see. */
      locale: {
        "Marker.Title": labels.engineMarkerTitle,
        "Popup.Close": labels.engineClosePopup,
        "CooperativeGesturesHandler.WindowsHelpText": labels.engineGestureCtrl,
        "CooperativeGesturesHandler.MacHelpText": labels.engineGestureMac,
        "CooperativeGesturesHandler.MobileHelpText": labels.engineGestureTouch,
      },
    },
    onReady,
  });
  const ready = status === "ready";

  useEffect(() => {
    internal.setStatus(status);
  }, [internal, status]);

  const projections = internal.projections;

  /* ── chrome-aware padding. Measured, not constant: `fitBounds` centres a bbox in the CANVAS and the
   *    legend overlays it, so a drilled province half-hidden under the legend is the component failing
   *    at the one job it took over — and the user's instinct is to pan, which is the tell. ── */
  // Resolved to two STRINGS, not kept as the object: `legend` is commonly written as an inline
  // literal, so a new identity every render would re-run the observer effect and the section memo
  // below for nothing.
  const resolvedLegend = resolveLegend(legend);
  const legendLayout = resolvedLegend?.layout;
  const legendCollapse = resolvedLegend?.collapse ?? "none";

  const legendRef = useRef<HTMLDivElement | null>(null);
  const [padding, setPadding] = useState(() => chromePadding({}));
  /* The time bar's height, kept in a ref and folded into the SAME padding the legend feeds. A ref
   * rather than state because the bar reports it during layout and a second state write there would
   * re-render the whole map to tell one number to one effect. */
  const timeHeightRef = useRef(0);
  const measureChrome = useCallback(() => {
    const node = legendRef.current;
    setPadding(
      chromePadding({
        ...(node && { legendWidth: node.offsetWidth + 24, legendSide: "right" }),
        breadcrumbHeight: 56,
        timeHeight: timeHeightRef.current,
      })
    );
  }, []);
  useEffect(() => {
    const node = legendRef.current;
    if (!node) return;
    measureChrome();
    const observer = new ResizeObserver(measureChrome);
    observer.observe(node);
    return () => observer.disconnect();
  }, [legendLayout, legendCollapse, measureChrome]);

  const onTimeHeight = useCallback(
    (height: number) => {
      if (timeHeightRef.current === height) return;
      timeHeightRef.current = height;
      measureChrome();
    },
    [measureChrome]
  );

  const paddingRef = useRef(padding);
  paddingRef.current = padding;

  /* ── the bridge. Installed once the handle exists; cleared on unmount so a caller holding the view
   *    cannot steer a torn-down engine. ── */
  useEffect(() => {
    if (!handle) return;
    internal.attach({ handle, padding: () => paddingRef.current });
    return () => internal.attach(undefined);
  }, [internal, handle]);

  /* ── the style swap. A theme flip is a NEW style document, and a naive `setStyle` would drop every
   *    data source, its layers and every `feature-state` — the reader flips to dark two levels deep
   *    and lands on an empty basemap.
   *
   *    The gate is the whole style's IDENTITY, not `mode`. Gating on `mode` alone is what made
   *    `source` DEAD AFTER MOUNT once before: a component swapped from one basemap to another — the
   *    exact call a caller makes when their tiles arrive from a `fetch` — kept rendering the document
   *    it booted with, silently. It cannot be the style OBJECT either, because every call site writes
   *    `source` as an inline literal and the basemap would swap on every keystroke in a panel beside
   *    the map. `sourceKey` is the structural answer; the geojson COLLECTIONS are compared by
   *    reference alongside it, because hashing a few hundred kB per render costs more than the swap
   *    it prevents. ── */
  /* EVERY collection, by reference — not `land` alone. A ground assembled from a `fetch` lands its
   * strata one at a time, and `sourceKey` only counts whether each is PRESENT: a `places` collection
   * arriving with the same flag set already in place would never reach the engine. Joined rather than
   * compared as an array so the effect's dependency stays a primitive. */
  const geoData = useMemo(
    () => (source.kind === "geojson" ? [source.land, source.water, source.rivers, source.boundaries, source.borders, source.places] : []),
    [source]
  );
  const styleKey = `${mode}:${locale}:${sourceKey(source)}`;
  const [styleGeneration, setStyleGeneration] = useState(0);
  const appliedRef = useRef<{ key: string; data: readonly unknown[] }>({ key: styleKey, data: geoData });
  useEffect(() => {
    if (!instance || !ready) return;
    const applied = appliedRef.current;
    if (applied.key === styleKey && applied.data.length === geoData.length && applied.data.every((d, i) => d === geoData[i])) return;
    appliedRef.current = { key: styleKey, data: geoData };
    swapStyle(instance, style, { sourceIds: [], layerIds: [], beforeLayerId: DATA_INSERTION_LAYER_ID });

    /* The generation is bumped **after the new style has loaded**, not now, and that ordering is the
     * whole point. `setStyle` is asynchronous: the document is parsed and its sources begin loading
     * after this call returns. Re-adding the data layers immediately puts them into a style that is
     * still loading — MapLibre drops them, `hasSource` then reports false, the reconciler re-adds them
     * next render, and the map is left permanently dirty. `map.loaded()` never returns true, so `idle`
     * never fires and `data-map-idle` never latches: the map paints perfectly and reports that it has
     * not finished. That cost a long debugging pass, and the only visible symptom was a pixel test
     * timing out.
     *
     * `styledata` is the engine saying the new document is in place. One-shot, because a style emits it
     * repeatedly as its own sources arrive. */
    let done = false;
    const off = onMapEvent(instance, "styledata", () => {
      if (done) return;
      done = true;
      setStyleGeneration((generation) => generation + 1);
      off();
    });
    return off;
  }, [instance, ready, styleKey, geoData, style]);

  /* ── which point layers draw in the DOM ─────────────────────────────────────────────────────── */

  const domPointLayers = useMemo(() => {
    const set = new Set<string>();
    for (const spec of internal.layerSpecs) {
      if (spec.kind !== "points") continue;
      // `renderMarker` FORCES dom — a React node cannot live in a WebGL circle, and the type says so
      // by letting the two coexist rather than by a warning discovering it at runtime.
      /* `renderMarker` FORCES dom — a React node cannot live in a WebGL circle. The type "says so"
       * only in prose, so a caller who wrote `mode: "gl"` beside one got DOM markers and no word
       * about it: their explicit choice was silently discarded. AGENTS §4 — a silently absorbed
       * mistake owes a warning. */
      if (spec.renderMarker !== undefined && spec.mode === "gl") warnMarkerForcesDom(spec.id);
      const forced = spec.renderMarker !== undefined || spec.mode === "dom";
      const resolved = forced || (spec.mode !== "gl" && spec.rows.length <= DOM_POINT_CEILING);
      if (resolved) set.add(spec.id);
    }
    return set as ReadonlySet<string>;
  }, [internal.layerSpecs]);

  /* Both halves of the isolate condition. `emphasis: "isolate"` alone is not enough: with nothing
   * selected the expression would dim every feature on the layer, which is a map that looks broken
   * until the reader happens to click something. */
  const isolate = internal.emphasis === "isolate" && view.selected.length > 0;
  const paint = useMapPaint({ instance, ready, mode, projections, specs: internal.layerSpecs, domPointLayers, styleGeneration, isolate });

  /* ── the camera mirror ＋ `data-map-idle` ───────────────────────────────────────────────────── */

  const { tick, zoom } = useCameraTick(instance, handle);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (!instance || !ready) return;
    const report = (settled: boolean) => {
      internal.reportCamera(getCamera(instance), getBounds(instance), settled);
    };
    report(false);
    // `moveend` is the SETTLE. A per-frame viewport callback recomputing a KPI is the single easiest
    // way to make a map feel broken, which is why `onCameraSettle` fires only here.
    const offEnd = onMoveEnd(instance, () => {
      report(true);
      setIdle(true);
    });
    const offStart = onMoveStart(instance, () => setIdle(false));
    return () => {
      offEnd();
      offStart();
    };
  }, [instance, ready, internal]);

  /* `data-map-idle` is the deterministic signal the pixel harness waits on — the mitigation R15
   * prescribed and that never got built, which is why the map page passed the gate by luck rather
   * than by construction. It must flip back to `false` on any camera move or data change, or a waiter
   * latches a stale `true` and shoots mid-repaint. */
  const anyLoading = projections.some((p) => p.kind === "choropleth" && p.loading);
  /* Keyed on the DATA GENERATION rather than on `projections`, whose identity changes every render
   * because the caller writes `layers` inline. A `[projections]` dependency re-subscribes the `idle`
   * listener on every render and drops the flag with it, so it never latches — the map paints and the
   * pixel harness times out. The generation is a cheap structural summary: it moves when the thing
   * that would actually make the map busy again moves. */
  const dataGeneration = projections.map((p) => `${p.id}:${p.renderedCount}:${p.visible ? 1 : 0}`).join("|");
  useEffect(() => {
    setIdle(false);
  }, [dataGeneration]);
  useEffect(() => {
    if (!instance || !ready) return;
    /* ASK, then listen. A map whose data is all static — a floor plan, a raster overlay, any `layers`
     * built from module constants — becomes idle in the same paint pass `load` fires in, so the event
     * can land BEFORE this effect attaches and never come again. The map is finished and reports that
     * it is not, which is a hang with no error: `data-map-idle` stays `"false"` and the pixel harness
     * times out on a story that renders perfectly. */
    if (isMapIdle(instance)) setIdle(true);
    const off = onIdle(instance, () => setIdle(true));

    /* If the map has not reported finishing after a generous window, say WHY. `data-map-idle` is what
     * the pixel harness waits on, so a map that never latches it is a 20-second timeout with no
     * explanation — and `map.loaded()` is one boolean over a chain four deep, so from outside the
     * engine the question is unanswerable. `pendingSources()` names the link that is failing:
     * `sourcesDirty` means something keeps calling `_update()` (we are churning, not waiting), while
     * `source:<id>` means a real source has not finished.
     *
     * A dev-warn rather than a thrown error, and it polices a RUNTIME resource rather than a state the
     * type invented — the one case AGENTS §4 allows. */
    const diagnose = setTimeout(() => {
      if (isMapIdle(instance)) return;
      const reasons = pendingSources(instance);
      if (reasons.length > 0)
        devWarn(
          `<DataMap> has not reported idle after 10s. Blocked on: ${reasons.join(", ")}. "sourcesDirty" means something is re-applying paint every frame; "source:<id>" means that source has not loaded.`
        );
    }, 10_000);

    return () => {
      clearTimeout(diagnose);
      off();
    };
  }, [instance, ready, dataGeneration]);

  /* ── the OPENING FRAME ─────────────────────────────────────────────────────────────────────────
   *
   * A map that renders a perfectly correct choropleth in the middle of the Atlantic is the failure
   * this effect exists to prevent: without it the engine opens at its own default camera (`[0, 0]`,
   * zoom 1) while the data sits at 100°E. R5's headline number — **~84% of every canvas empty** —
   * is the same defect one step milder, which is why `fit` is an intent rather than a boolean.
   *
   * Three things it has to get right:
   *
   * - **`sizeTick`.** A map mounted in a hidden tab, a collapsed drawer, or simply before layout has a
   *   0×0 container, and `fitBounds` into nothing is a no-op. The tick is what makes the fit RETRY when
   *   the box appears — without it the map opens at the default camera and never moves.
   * - **Once the data is IN, not once the first byte of it is.** The old rule — frame on the first
   *   render where anything at all had landed — is what shipped the cropped hero: a page whose
   *   choropleth arrives from a `fetch` and whose points are module constants has, on its very first
   *   render, a bbox of the POINTS ALONE. That is what the map framed, and the latch meant the
   *   provinces arriving 200ms later never moved it. So the frame is re-issued while the set of
   *   layers that have actually rendered something keeps GROWING, and each reframe is instant.
   * - **Then never again.** The moment the reader touches the camera it is theirs: `userMovedRef`
   *   latches on a `movestart` that carries an `originalEvent` (a gesture has one; our own
   *   `fitBounds` does not), and nothing reframes after that. Re-fitting on a poll would yank the
   *   view back mid-pan, which is the single most annoying thing a live map can do (R3 row 16 states
   *   it as a guarantee). A layer arriving is not a poll: it happens once, during load, before there
   *   is anything for the reader to have looked at.
   * - **`camera.center`/`bounds` win.** A caller who pinned a literal camera has already framed it, and
   *   a story with a pinned camera is the only kind a pixel baseline can hold — a fitted camera over a
   *   generated fixture is a FLOAT.
   * - **Static by default.** The fit is issued after `load`, from `[0, 0]` zoom 1 — so animating it
   *   shows the reader the Atlantic on the way out of it rather than a transition between two states
   *   they care about. `camera.intro: "fly"` opts back in; `resolveIntro` is where that is decided. */
  const framedLayersRef = useRef<ReadonlySet<string> | typeof FRAMED_BY_BOUNDS | undefined>(undefined);
  const userMovedRef = useRef(false);

  /* The reader taking the camera. MapLibre attaches the DOM event that caused a move to the payload,
   * and only a gesture has one — every move this component issues comes from `fitBounds`/`easeTo`,
   * which do not. So this distinguishes "the user panned" from "we framed it", which is the one
   * distinction the reframe rule above needs and the one a bare `movestart` cannot make. */
  useEffect(() => {
    if (!instance || !ready) return;
    return onMapEvent(instance, "movestart", (payload) => {
      if (payload && typeof payload === "object" && (payload as { originalEvent?: unknown }).originalEvent) userMovedRef.current = true;
    });
  }, [instance, ready]);

  useEffect(() => {
    if (!ready || !handle) return;
    if (userMovedRef.current) return;
    const intent = cameraOptions.fit ?? "contain";
    if (intent === "none" || cameraOptions.center !== undefined) return;
    if (cameraOptions.bounds) {
      // A literal bbox cannot grow, so this one really is once — the sentinel names it rather than
      // reusing the empty set, which would read as "nothing has landed".
      if (framedLayersRef.current !== undefined) return;
      framedLayersRef.current = FRAMED_BY_BOUNDS;
      handle.fitBounds({
        bounds: cameraOptions.bounds,
        padding,
        fit: intent,
        maxZoom: cameraOptions.zoomRange?.max,
        // The OPENING frame cuts unless told otherwise — an arc from [0,0] into the data is a
        // 280ms flight over the Atlantic, which is the thing `openingBoundsRef` exists to prevent.
        intro: cameraOptions.intro ?? "instant",
      });
      return;
    }
    // Nothing has landed yet — a `load` is a fetch, so this is the ordinary first render rather than
    // an error. `sizeTick` and the data generation both bring us back.
    const landed = new Set(projections.filter((p) => p.renderedCount > 0).map((p) => p.id));
    if (landed.size === 0) return;
    /* `FRAMED_BY_BOUNDS` is not a set of layers, so it contributes nothing to grow FROM — a camera
     * whose `bounds` was removed at runtime is back to "nothing has landed". */
    const framed = framedLayersRef.current === FRAMED_BY_BOUNDS ? undefined : framedLayersRef.current;
    // GROWS, not merely differs. A drill-down or a time frame changes what a layer renders without
    // changing WHICH layers render, and both of those own their own camera answer; re-fitting there
    // would fight the drill's `fitBounds` and pull the frame back on every scrub.
    if (framed && [...landed].every((id) => framed.has(id))) return;
    framedLayersRef.current = framed ? new Set([...framed, ...landed]) : landed;
    // Both of the opening frame's own answers, passed EXPLICITLY: `fitTo` contains and animates by
    // default, because that is what a reader-initiated fit means. This is the caller who meant
    // `cover`, and the one who meant `instant`.
    view.fitTo("data", { intro: cameraOptions.intro ?? "instant", fit: intent });
  }, [ready, handle, instance, cameraOptions, padding, projections, view, sizeTick]);

  /* ── pointer: hover paints through `feature-state`, click selects or drills ─────────────────── */

  const [popup, setPopup] = useState<
    { readonly layerId: string; readonly featureId: string; readonly x: number; readonly y: number; readonly point?: unknown } | undefined
  >(undefined);
  /* The hover carries its POSITION as well as its identity, because the tooltip follows the cursor.
   * One state rather than two so a move never renders a stale name at a fresh point. */
  const [hovered, setHovered] = useState<(MapFeatureRef & { readonly x: number; readonly y: number }) | undefined>(undefined);
  const [cursor, setCursor] = useState<"grab" | "pointer">("grab");
  const [canvasBox, setCanvasBox] = useState({ width: 0, height: 0 });

  const hitAt = useCallback(
    (x: number, y: number): MapFeatureRef | undefined => {
      if (!instance) return undefined;
      // `.current`, at EVENT time. See `MapPaintRef` for the defect a render-time snapshot caused.
      const [feature] = queryAt(instance, { x, y }, paint.current.interactiveLayerIds);
      if (!feature) return undefined;
      const projection = projections.find((p) => feature.layerId.startsWith(`jz-data-${p.id}-`));
      if (!projection) return undefined;
      const key =
        projection.kind === "choropleth" ? renderedFeatureKey(feature, projection.joinProperty) : (feature.id ?? String(feature.properties["jz:key"] ?? ""));
      return key === undefined ? undefined : { layerId: projection.id, featureId: key };
    },
    [instance, paint, projections]
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const box = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const next = hitAt(x, y);
      // #26 — the cheapest visible win in the whole audit: a cursor that says "this is clickable"
      // before the reader tries it.
      setCursor(next ? "pointer" : "grab");
      setCanvasBox((current) => (current.width === box.width && current.height === box.height ? current : { width: box.width, height: box.height }));
      setHovered(() => {
        if (!next) return;
        // The IDENTITY is what re-paints `feature-state`; the position changes every move. Returning
        // the same object while only the point moved would pin the tooltip to where the pointer
        // entered the shape, so the position always updates and the identity check only guards the
        // paint effect below (which depends on the ref's fields, not on this object).
        return { ...next, x, y };
      });
    },
    [hitAt]
  );

  const onPointerLeave = useCallback(() => {
    setHovered(undefined);
    setCursor("grab");
  }, []);

  /* Hover paint through `feature-state`, never by re-serialising the source: `setData` on every
   * pointer move re-parses megabytes and drops to single-digit FPS. */
  const previousHoverRef = useRef<MapFeatureRef | undefined>(undefined);
  const hoveredLayerId = hovered?.layerId;
  const hoveredFeatureId = hovered?.featureId;
  useEffect(() => {
    if (!instance || !ready) return;
    const previous = previousHoverRef.current;
    if (previous) setFeatureState(instance, sourceIdFor(previous.layerId), previous.featureId, { hover: false });
    if (hoveredLayerId !== undefined && hoveredFeatureId !== undefined) {
      setFeatureState(instance, sourceIdFor(hoveredLayerId), hoveredFeatureId, { hover: true });
    }
    previousHoverRef.current =
      hoveredLayerId !== undefined && hoveredFeatureId !== undefined ? { layerId: hoveredLayerId, featureId: hoveredFeatureId } : undefined;
    // The two IDS, never the hover object: it carries a cursor position and so is new on every
    // pointer move, and a `setFeatureState` per move is a paint the engine does not need.
  }, [instance, ready, hoveredLayerId, hoveredFeatureId]);

  /* `no data` feature-state, so the dashed edge knows which polygons are unjoined. Rewritten whenever
   * a choropleth's data changes, and CLEARED first: `promoteId` values are small integers in most
   * admin datasets, so ids overlap between levels and a stale `nodata` paints a random polygon dashed
   * after a drill. */
  useEffect(() => {
    if (!instance || !ready) return;
    for (const projection of projections) {
      if (projection.kind !== "choropleth" || !projection.join) continue;
      const sourceId = sourceIdFor(projection.id);
      clearFeatureState(instance, sourceId);
      for (const outcome of projection.join.outcomes) {
        if (outcome.measure.kind === "none") setFeatureState(instance, sourceId, outcome.key, { nodata: true });
      }
    }
  }, [instance, ready, projections]);

  /* Selection paint, same mechanism. */
  const previousSelectionRef = useRef<readonly MapFeatureRef[]>([]);
  useEffect(() => {
    if (!instance || !ready) return;
    for (const ref of previousSelectionRef.current) setFeatureState(instance, sourceIdFor(ref.layerId), ref.featureId, { selected: false });
    for (const ref of view.selected) setFeatureState(instance, sourceIdFor(ref.layerId), ref.featureId, { selected: true });
    previousSelectionRef.current = view.selected;
  }, [instance, ready, view.selected]);

  const onClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const box = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const hit = hitAt(x, y);
      if (!hit) {
        setPopup(undefined);
        view.clearSelection();
        return;
      }
      const projection = projections.find((p) => p.id === hit.layerId);
      if (projection?.kind === "choropleth" && projection.canDrill) {
        view.drillInto(hit);
        setPopup(undefined);
        return;
      }
      view.select(
        internal.selectionMode === "multiple" ? [...view.selected.filter((r) => r.featureId !== hit.featureId || r.layerId !== hit.layerId), hit] : [hit]
      );
      setPopup({ ...hit, x, y });
    },
    [hitAt, projections, view, internal.selectionMode]
  );

  /* ── the legend stack ───────────────────────────────────────────────────────────────────────── */

  const legendSections = useMemo<readonly MapLegendSection[]>(() => {
    const sections: MapLegendSection[] = [];
    if (!legendLayout) return sections;
    for (const projection of projections) {
      const spec = internal.layerSpecs.find((s) => s.id === projection.id);
      if (!projection.visible || spec?.legend === "none") continue;
      // A layer's own `"expanded"` pins THIS section to the full rows while the rest of the stack
      // rides the compact strip — the more specific statement wins, as everywhere else in the house.
      const layout: MapLegendLayout = spec?.legend === "expanded" ? "stacked" : legendLayout;
      if (projection.kind === "choropleth" && projection.scale) {
        sections.push({
          id: projection.id,
          label: projection.label,
          layout,
          entries: projection.scale.entries,
          format: projection.format,
          rateSuffix: projection.scale.rateSuffix,
        });
      } else if (projection.kind === "heatmap") {
        sections.push({ id: projection.id, label: projection.label, layout, entries: [], gradient: projection.ramp ?? MAP_HEAT_SCALE[mode], format: String });
      } else {
        /* ── A TONE encoding, keyed ────────────────────────────────────────────────────────────
         *
         * Points, lines and areas colour their marks from `tone`, and a `tone` FUNCTION paints as
         * many colours as the caller's data has cases — with, until now, no legend section of any
         * kind. The showcase's own kitchen sink shipped red, amber and green pins beside a legend
         * that described only the choropleth, which is the exact failure `legend.tsx`'s header names.
         *
         * The words are the CALLER's (`toneLabels`) because only they know that red means "closing".
         * Below, the tones actually PAINTED — not every member of the union — so a key never lists a
         * colour that is not on the canvas. */
        const painted = tonesPainted(projection);
        const toneLabels = spec && "toneLabels" in spec ? spec.toneLabels : undefined;
        if (painted.length > 1 && !toneLabels) warnUnkeyedTones(projection.id, painted.length);
        const entries = painted.flatMap((tone) => {
          const label = toneLabels?.[tone];
          if (label === undefined) return [];
          return [{ kind: "category" as const, id: `${projection.id}-${tone}`, color: MAP_TONE_COLORS[mode][tone].fill, label }];
        });
        // A section with nothing to say is not a section — an empty heading is worse than no key.
        if (entries.length > 0) sections.push({ id: projection.id, label: projection.label, layout, entries, format: String });
      }
    }
    return sections;
  }, [projections, internal.layerSpecs, mode, legendLayout]);

  /* ── render ─────────────────────────────────────────────────────────────────────────────────── */

  /** One locale-aware formatter for every kind that carries none of its own — a point's magnitude,
   *  a cluster's count. Memoised because `Intl.NumberFormat` construction is not free and this is
   *  read on every pointer move. */
  const formatNumber = useMemo(() => {
    const nf = new Intl.NumberFormat(locale);
    return (value: number) => nf.format(value);
  }, [locale]);

  /* The live region's content. A hook rather than a call in the JSX, because it DIFFS against the
   * previous render — see `useAnnouncement`. */
  const announcement = useAnnouncement(projections, view, labels, formatNumber);

  const tooltip = useMemo(() => {
    if (!hovered || coarsePointer) return;
    const spec = internal.layerSpecs.find((s) => s.id === hovered.layerId);
    // `interactive: false` says "this layer answers no questions"; a readout on it would contradict
    // the hit test that let it through in the first place.
    if (spec?.interactive === false) return;
    const described = describeFeature(
      projections.find((p) => p.id === hovered.layerId),
      spec,
      hovered.featureId,
      undefined,
      "tooltip",
      formatNumber
    );
    return described && { ...described, x: hovered.x, y: hovered.y };
  }, [hovered, coarsePointer, internal.layerSpecs, projections, formatNumber]);

  const showText = textAlternative === "visible" || (textAlternative === "responsive" && coarsePointer) || (status === "unsupported" && fallback === "text");
  const staticImage = typeof fallback === "object" ? fallback : undefined;

  /* Two credits, one line. The ground's is derived and cannot be waived; the caller's is for their
   * own data and is usually absent. Joined rather than stacked because it is one sentence about
   * provenance, and an empty result means there is nothing to say. */
  const credit = [basemapAttribution(source), attribution].filter(Boolean).join(" · ");

  return (
    <div
      ref={rootRef}
      className={cn(
        // `w-full` because a map has NO INTRINSIC WIDTH. Left to shrink-to-fit — which is what a
        // centring flex parent does to a block child — the container measures 0, MapLibre leaves the
        // canvas at its element default of 300px, and the DOM markers land outside it entirely. Bound
        // the HEIGHT via `className`; the width is the column's.
        "relative isolate w-full overflow-hidden rounded-xl ring-1 ring-secondary ring-inset",
        className
      )}
      {...rest}
    >
      <div
        ref={containerRef}
        className="size-full min-h-64"
        style={{ cursor }}
        // `role="region"`, NOT `role="img"`. An `img` is a single indivisible graphic, so a focusable
        // descendant inside one is a `nested-interactive` violation — which is exactly what axe
        // reported once markers mounted. A region is what this is: a named area of the page that
        // contains content, and `aria-roledescription` supplies the word "map".
        role="region"
        // Written BEFORE the spread, so a caller's own name WINS outright. These three attributes
        // exist only so a caller can say what an element is called; overwriting one is not ownership,
        // it is deleting the single thing the attribute is for (`pnpm spread:check` rule 3).
        aria-label={labels.region}
        aria-roledescription={labels.roleDescription}
        {...(rest["aria-label"] === undefined ? {} : { "aria-label": rest["aria-label"] })}
        // The canvas conveys nothing to AT, so it points at the rendering that does.
        aria-describedby={textAlternative === "none" ? undefined : textId}
        aria-busy={anyLoading ? true : undefined}
        data-map-idle={idle && !anyLoading ? "true" : "false"}
        data-map-status={status}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onClick={onClick}
      />

      {/* DOM markers, one layer at a time. Each portals into an element the engine repositions on its
          own render loop — a `move` listener writing React state cannot match that without stuttering. */}
      {projections.map((projection) => {
        if (projection.kind !== "points" || !projection.visible || !domPointLayers.has(projection.id)) return null;
        const spec = internal.layerSpecs.find((s) => s.id === projection.id);
        if (spec?.kind !== "points") return null;
        const clusterOptions = spec.cluster;
        return (
          <DomMarkerLayer
            key={projection.id}
            instance={instance}
            ready={ready}
            layerId={projection.id}
            points={projection.points}
            shape={projection.marker}
            magnitudeRange={projection.magnitudeRange}
            cluster={
              clusterOptions === false || clusterOptions === undefined
                ? false
                : // A coarse pointer clusters harder: at a 44px target, two pins closer than 44px have
                  // overlapping targets, so the radius keys off the POINTER rather than being fixed.
                  { radius: clusterOptions.radius ?? (coarsePointer ? 64 : 48), maxZoom: clusterOptions.maxZoom ?? 14 }
            }
            cameraTick={tick}
            zoom={zoom}
            selectedKeys={new Set(view.selected.filter((r) => r.layerId === projection.id).map((r) => r.featureId))}
            renderMarker={spec.renderMarker as ((row: unknown) => React.ReactNode) | undefined}
            clusterLabel={(count) => labels.clusterOf({ count })}
            formatCount={(count) => new Intl.NumberFormat(locale).format(count)}
            markerTitle={labels.engineMarkerTitle}
            coincident={clusterOptions === false || clusterOptions === undefined ? "stack" : (clusterOptions.coincident ?? "stack")}
            onPick={(point, at) => {
              view.select([{ layerId: projection.id, featureId: point.key }]);
              setPopup({ layerId: projection.id, featureId: point.key, x: at.x, y: at.y, point: point.row });
            }}
            onExpand={(entry) => {
              if (!instance || !handle) return;
              // Cluster expansion is table stakes, not a feature: it appears in every one of the
              // eleven surveyed galleries. It must also EASE — a jump loses the reader's place, which
              // is the whole point of expanding rather than replacing.
              const target = centroidOf(entry.members.map((m) => m.position));
              moveCamera(instance, {
                center: target,
                zoom: Math.min(handle.getCamera().zoom + 2, 18),
                transition: reducedMotion ? "jump" : "ease",
                duration: 500,
              });
            }}
          />
        );
      })}

      {/* Overlay chrome. `pointer-events-none` on the wrapper so the canvas keeps every gesture that is
          not aimed at a control; each child re-enables its own. */}
      {/* Overlay chrome, and `min-h-0` on both children is what keeps it INSIDE the canvas.
          
          A flex item's default `min-height: auto` refuses to shrink below its content, so a legend
          taller than the space left over does not scroll — it overflows the map and gets clipped by
          the root's `overflow-hidden`. That became reachable the moment a second layer could
          contribute a legend section: on a `h-[26rem]` map the stack ran past the bottom edge and the
          last swatch was cut in half. `min-h-0` restores the shrink, and the legend's own
          `overflow-y-auto` then does what it was always meant to. */}
      <div className="pointer-events-none absolute inset-0 flex min-h-0 flex-col justify-between p-3">
        <MapChrome view={view} controls={controls} labels={labels} root={root} formatNumber={formatNumber} />

        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex min-h-0 items-end justify-between gap-3">
            {/* The basemap half is legally required for OSM/ODbL and has no way to hide it; the caller's
                half is theirs. A `geojson` ground owes NEITHER, and then there is no line at all —
                `ml-auto` on the legend is what keeps it right-aligned once this sibling is gone. */}
            <div className="flex flex-col items-start gap-1.5">
              {controls.includes("scale") ? <ScaleBar zoom={view.camera.zoom} latitude={view.camera.center[1]} labels={labels} /> : null}
              {credit ? (
                <span className="pointer-events-auto rounded-sm bg-primary px-1.5 py-0.5 text-2xs text-quaternary ring-1 ring-secondary ring-inset">
                  {credit}
                </span>
              ) : null}
            </div>
            <div ref={legendRef} className="ml-auto">
              {legendLayout ? <Legend sections={legendSections} collapse={legendCollapse} labels={labels} /> : null}
            </div>
          </div>

          {/* Full width and BELOW the legend, because a scrubber is a track the reader drags along and
              a short one is a worse control than a tall page. */}
          {transport === "bar" && view.time ? (
            <TimeBar
              time={view.time}
              labels={labels}
              playable={internal.playbackEnabled}
              onFrame={view.setFrame}
              onPlaying={view.setPlaying}
              onHeight={onTimeHeight}
            />
          ) : null}
        </div>
      </div>

      {/* States. Each is a distinct answer: `unsupported` is permanent and offers no retry, an error
          does, and loading offers neither. */}
      {status === "unsupported" && !staticImage ? (
        <div className="absolute inset-x-0 top-0 bg-primary p-4 text-center text-sm text-tertiary">{labels.unsupported}</div>
      ) : null}
      {status === "unsupported" && staticImage ? (
        // Coherent ONLY when the caller supplies the image: generating one would need a rendering
        // service we do not run and would ship the caller's data to it — an operational and privacy
        // commitment disguised as a convenience.
        <img src={staticImage.image} alt={staticImage.alt} className="absolute inset-0 size-full object-cover" />
      ) : null}

      {/* LOADING — a skeleton over the canvas while a level is in flight. `labels.loading` already
          went to the live region, so a screen reader was told and a sighted reader was not: a drill
          into a slow level showed the OLD level, unchanged, for as long as the fetch took. */}
      {ready && anyLoading ? (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Skeleton className="size-full rounded-none" />
        </div>
      ) : null}

      {/* EMPTY — the geometry loaded and nothing joined, which is a `joinOn` mismatch far more often
          than an empty dataset. `labels.empty` existed and was rendered nowhere. */}
      {ready && !anyLoading && projections.length > 0 && projections.every((p) => p.renderedCount === 0) ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <Card variant="outlined" shadow="sm" padding="md">
            <span className="text-sm text-tertiary">{labels.empty}</span>
          </Card>
        </div>
      ) : null}

      {projections.some((p) => p.kind === "choropleth" && p.error !== undefined) ? (
        <div className="pointer-events-auto absolute inset-x-0 bottom-14 mx-auto w-fit">
          <Card variant="outlined" shadow="md" padding="sm">
            <div className="flex items-center gap-3">
              <span className="text-sm text-error-primary">{labels.loadError}</span>
              <Button size="sm" variant="secondary" onClick={() => view.drillUp()}>
                {labels.retry}
              </Button>
            </div>
          </Card>
        </div>
      ) : null}

      {/* A live region, because a level change is invisible to a screen reader otherwise: the canvas
          repaints and nothing is announced. `polite`, so it does not interrupt. */}
      <div aria-live="polite" className="sr-only">
        {/* KEYED on a counter so a repeated message is a NEW node: some screen readers do not
            re-read a subtree whose text is unchanged, and "Stores hidden / shown / hidden" is three
            real events with two distinct strings. */}
        <span key={announcement.seq}>{announcement.text}</span>
      </div>

      {/* The hover readout. Never on a coarse pointer: there is no hover on a touch screen, a tap is
          a click, and the click already opens the popup — the richer surface, and not under a finger. */}
      {tooltip ? (
        <MapTooltip
          x={tooltip.x}
          y={tooltip.y}
          width={canvasBox.width}
          height={canvasBox.height}
          title={tooltip.title}
          value={tooltip.value}
          body={tooltip.body}
        />
      ) : null}

      {popup ? (
        <MapPopup
          popup={popup}
          projections={projections}
          specs={internal.layerSpecs}
          labels={labels}
          formatNumber={formatNumber}
          onClose={() => setPopup(undefined)}
        />
      ) : null}

      {/* `textAlternative="none"` suppresses the projection — EXCEPT when there is no WebGL and
          `fallback="text"`, where the projection is the only content the page has. Those two props
          could previously state a contradiction that resolved to nothing: `showText` computed the
          promotion and this guard then refused to render the element, so a caller who had turned the
          projection off got a blank box instead of the fallback they had also asked for. Now the
          more specific statement wins — a fallback is about a map that CANNOT draw, which is a
          narrower situation than "I do not want the table". */}
      {textAlternative === "none" && !(status === "unsupported" && fallback === "text") ? null : (
        <TextAlternative id={textId} projections={projections} labels={labels} visible={showText} kindLabel={(kind) => kindLabels[kind]} />
      )}
    </div>
  );
}

/* ── small pieces kept out of the body ───────────────────────────────────────────────────────── */

/**
 * What one feature IS — its name, its formatted value, and whatever the caller chose to add.
 *
 * One function for the hover tooltip and the click popup, because the two must never disagree about
 * what a region is called or what it is worth. Everything is read off the SAME sources the rest of
 * the map reads: `nameByKey` (the breadcrumb and the accessible table), `format` (the legend), and
 * the join outcome. Nothing is invented here.
 */
function describeFeature(
  projection: MapLayerProjection | undefined,
  spec: MapLayer | undefined,
  featureId: string,
  point: unknown,
  which: "tooltip" | "popup",
  /** The locale-aware number formatter, for the kinds that carry no formatter of their own. A
   *  choropleth brings its `scale`'s; a point's magnitude has only this. */
  formatNumber: (value: number) => string
): { title: string; value?: string; body?: React.ReactNode } | undefined {
  if (!projection || !spec) return undefined;

  if (projection.kind === "choropleth" && spec.kind === "choropleth") {
    const outcome = projection.join?.byKey.get(featureId);
    const feature = projection.features?.features.find((f) => String(f.properties?.[projection.joinProperty] ?? "") === featureId);
    const render = which === "tooltip" ? spec.renderTooltip : spec.renderPopup;
    const measure = outcome?.measure;
    return {
      title: projection.nameByKey.get(featureId) ?? featureId,
      // A categorical scale's answer is a WORD, a quantitative one's is a formatted number, and an
      // unjoined feature has neither — which is a real state and must read as absent rather than as
      // zero, the classic choropleth lie.
      value: measure?.kind === "value" ? projection.format(measure.value) : measure?.kind === "category" ? measure.category : undefined,
      // `rows` PLURAL and possibly EMPTY — an unjoined feature must render rather than crash.
      body: feature && render ? render(feature, outcome?.rows ?? []) : undefined,
    };
  }
  if (projection.kind === "points" && spec.kind === "points") {
    const found = projection.points.find((p) => p.key === featureId);
    const row = point ?? found?.row;
    const render = which === "tooltip" ? spec.renderTooltip : spec.renderPopup;
    return {
      title: found?.name ?? featureId,
      // Only where the layer actually encodes one: a plain marker has no magnitude, and printing "0"
      // for it would be inventing a measurement.
      value: found?.magnitude === undefined ? undefined : formatNumber(found.magnitude),
      body: row === undefined ? undefined : render?.(row),
    };
  }
  if (projection.kind === "areas" && spec.kind === "areas") {
    const index = projection.features.features.findIndex((f) => String(f.id ?? "") === featureId);
    const feature = projection.features.features[index];
    return {
      title: projection.names[index] ?? featureId,
      body: feature && which === "popup" ? spec.renderPopup?.(feature) : undefined,
    };
  }
  if (projection.kind === "lines" && spec.kind === "lines") {
    const line = projection.lines.find((l) => l.key === featureId);
    return { title: line?.name ?? featureId, body: line && which === "popup" ? spec.renderPopup?.(line.row) : undefined };
  }
  return undefined;
}

function MapPopup({
  popup,
  projections,
  specs,
  labels,
  formatNumber,
  onClose,
}: {
  readonly popup: { readonly layerId: string; readonly featureId: string; readonly x: number; readonly y: number; readonly point?: unknown };
  readonly projections: readonly MapLayerProjection[];
  readonly specs: readonly MapLayer[];
  readonly labels: LabelReader<typeof MAP_LABELS>;
  readonly formatNumber: (value: number) => string;
  readonly onClose: () => void;
}) {
  const described = describeFeature(
    projections.find((p) => p.id === popup.layerId),
    specs.find((s) => s.id === popup.layerId),
    popup.featureId,
    popup.point,
    "popup",
    formatNumber
  );
  if (!described) return null;

  /* It used to render NOTHING unless the caller wrote a `renderPopup` — so a click on a region of a
   * perfectly configured map opened nothing at all, and the reader learned that clicking does not
   * work. The derived body is the floor: the name and the value are always available, because they
   * are the same two things the legend and the accessible table already have. */
  const body = described.body ?? (
    <div className="flex flex-col gap-0.5 pr-5">
      <span className="text-sm font-medium text-primary">{described.title}</span>
      {described.value === undefined ? null : <span className="text-sm text-secondary tabular-nums">{described.value}</span>}
    </div>
  );

  return (
    <div
      className="pointer-events-auto absolute z-10 max-w-64"
      style={{ left: popup.x, top: popup.y }}
      role="dialog"
      aria-label={described.title}
      onClick={(event) => event.stopPropagation()}
    >
      <Card variant="outlined" shadow="lg" padding="sm">
        {body}
        {/* An explicit close, because on touch a tap-outside is also a PAN START and dismissing by
            accident is worse than an extra control — and VISIBLE, because it used to be `sr-only`,
            which left a mouse user with a card and no way to shut it. */}
        <div className="absolute top-1 right-1">
          <ButtonUtility size="xs" variant="tertiary" icon={<XIcon />} tooltip={labels.closePopup} onClick={onClose} />
        </div>
      </Card>
    </div>
  );
}

/**
 * What the live region says — **the CHANGE, and for every layer kind.**
 *
 * Two defects this replaces, and both were invisible because a live region has no pixels:
 *
 * 1. **It required a choropleth.** The old body opened `projections.find((p) => p.kind ===
 *    "choropleth")` and returned `""` otherwise — so a points, heatmap, lines, areas or raster map
 *    had a permanently EMPTY live region. Five of the six kinds this component ships announced
 *    nothing, ever.
 * 2. **It described a state rather than reporting a change.** At the root level it always returned
 *    `drilledUpTo(...)` — a constant string, which an `aria-live` region announces once and then
 *    never again. Meanwhile `layerShown`, `layerHidden`, `frameChanged` and `selectionCleared` were
 *    declared in `MAP_LABELS`, documented as *"the announcements a screen-reader user needs because
 *    the canvas says nothing"*, and read by nothing. A scan of the folder found six dead keys.
 *
 * So this is a `useRef` diff against the previous render rather than a projection of the current
 * one. The ORDER is a priority, not a coincidence: a drill replaces the whole dataset, a frame
 * change replaces its values, a visibility toggle changes one layer, and a selection change is the
 * smallest of the four — so the biggest change wins when two land in one commit.
 *
 * The `key` on the wrapper is what makes a REPEATED message announce again: React reuses the text
 * node when only its content changes back to a value it held before, and some screen readers do not
 * re-read an unchanged subtree. A monotonic counter forces a genuine replacement.
 */
interface Announcement {
  readonly text: string;
  readonly seq: number;
}

function useAnnouncement(
  projections: readonly MapLayerProjection[],
  view: UseMapViewResult,
  labels: LabelReader<typeof MAP_LABELS>,
  format: (value: number) => string
): Announcement {
  const previous = useRef<
    { visible: string; frame: string | undefined; selected: number; depth: number; parent: string | undefined; counts: string } | undefined
  >(undefined);
  const current = useRef<Announcement>({ text: "", seq: 0 });

  const trail = view.drill.frames;
  const tip = trail.at(-1);
  const snapshot = {
    visible: view.layers.map((layer) => `${layer.id}:${layer.visible ? 1 : 0}`).join(","),
    frame: view.time?.frame,
    selected: view.selected.length,
    depth: trail.length,
    parent: tip?.parentLabel,
    /* The rendered counts, and this one is not an EVENT — it is what stops the opening description
     * freezing. A map's first render happens before its projections have landed, so `describe()` runs
     * against zeros; without this the live region kept "Showing 0 …" for the rest of the session,
     * because nothing the reader did had changed. Verified in the browser, not in jsdom: the mock
     * engine settles synchronously, so every unit test saw the final counts on render one. */
    counts: projections.map((p) => `${p.id}:${p.renderedCount}`).join(","),
  };

  const previousSnapshot = previous.current;
  previous.current = snapshot;

  /* The FIRST render describes rather than reports — there is no previous state to diff, and a
   * reader arriving at the map still needs to know what is on it. Every kind can answer this,
   * which is the half the old body could not. */
  if (!previousSnapshot) {
    current.current = { text: describe(projections, view, labels, format), seq: 0 };
    return current.current;
  }

  const say = (text: string) => {
    if (!text || text === current.current.text) {
      // Same words twice in a row still needs a new node — see the header.
      if (text) current.current = { text, seq: current.current.seq + 1 };
      return current.current;
    }
    current.current = { text, seq: current.current.seq + 1 };
    return current.current;
  };

  if (snapshot.depth !== previousSnapshot.depth || snapshot.parent !== previousSnapshot.parent) {
    return say(describe(projections, view, labels, format));
  }
  if (snapshot.frame !== previousSnapshot.frame) {
    const frame = view.time?.frames.find((f) => f.key === view.time?.frame);
    if (frame) return say(labels.frameChanged({ frame: frame.label }));
  }
  if (snapshot.visible !== previousSnapshot.visible) {
    const before = new Map(previousSnapshot.visible.split(",").map((pair) => pair.split(":") as [string, string]));
    const changed = view.layers.find((layer) => before.get(layer.id) !== (layer.visible ? "1" : "0"));
    if (changed) return say(changed.visible ? labels.layerShown({ layer: changed.label }) : labels.layerHidden({ layer: changed.label }));
  }
  if (snapshot.selected !== previousSnapshot.selected && snapshot.selected === 0) {
    return say(labels.selectionCleared);
  }
  /* Counts changed and nothing else did — the data settling, or arriving late. Re-DESCRIBE rather
   * than report: nobody performed an action, so there is no change to name. It does not bump `seq`,
   * because re-announcing "Showing 77 provinces" every time a tile loads is noise; the text simply
   * becomes correct for whoever reads it next. */
  if (snapshot.counts !== previousSnapshot.counts) {
    const text = describe(projections, view, labels, format);
    if (text !== current.current.text) current.current = { text, seq: current.current.seq };
  }
  return current.current;
}

/**
 * The map's own description — what is on it, right now, for whichever kinds are on it.
 *
 * A choropleth answers with its LEVEL because that is what a drill changes; every other kind answers
 * with its own rendered count, which is the honest number (15,000 clustered points render ~60
 * bubbles, and telling a reader 15,000 is a lie with a number in it).
 */
function describe(
  projections: readonly MapLayerProjection[],
  view: UseMapViewResult,
  labels: LabelReader<typeof MAP_LABELS>,
  format: (value: number) => string
): string {
  // `loading` belongs to the choropleth arm only — a drill is the one thing that fetches.
  if (projections.some((p) => p.kind === "choropleth" && p.loading)) return labels.loading;

  /* The DRILL sentence, but only for a layer that can actually drill. `level.label` falls back to
   * the LAYER's label when there are no `levels`, so a plain choropleth announced "Showing 77 Sales
   * by province" — the layer's name used as a level word, which reads as a grammar bug. A map with no
   * hierarchy has no level to name, so it takes the same summary every other kind takes. */
  const trail = view.drill.frames;
  const choropleth = trail.length > 0 ? projections.find((p) => p.kind === "choropleth") : undefined;
  if (choropleth?.kind === "choropleth") {
    const tip = trail.at(-1);
    if (trail.length > 1 && tip?.parentLabel) {
      return labels.drilledInto({ parent: tip.parentLabel, level: choropleth.level.label, count: choropleth.renderedCount });
    }
    return labels.drilledUpTo({ level: choropleth.level.label, count: choropleth.renderedCount });
  }

  /* No drillable choropleth — including the five kinds that used to fall off the end and return `""`.
   * One clause per VISIBLE layer, because with a hidden layer in the list the sentence would describe
   * a map nobody sees. */
  const visible = view.layers.filter((layer) => layer.visible);
  if (visible.length === 0) return "";
  return visible.map((layer) => labels.showingLayer({ count: format(layer.renderedCount), layer: layer.label })).join(", ");
}

/** The distinct tones a projection actually PAINTED, in first-seen order — so a key lists what is on
 *  the canvas rather than every member of the union. */
function tonesPainted(projection: MapLayerProjection): readonly MapTone[] {
  const source: readonly MapTone[] =
    projection.kind === "points"
      ? projection.points.map((p) => p.tone)
      : projection.kind === "lines"
        ? projection.lines.map((l) => l.tone)
        : projection.kind === "areas"
          ? projection.toneByIndex
          : [];
  return [...new Set(source)];
}

/**
 * A layer painting several tones with no `toneLabels`.
 *
 * AGENTS §4: a mistake absorbed silently owes a warning. This one is absorbed perfectly — the map
 * looks *better* for having three colours on it, and only a reader trying to use it discovers that
 * nothing says what they mean. Once per layer id.
 */
const warnedUnkeyed = new Set<string>();

/** `renderMarker` beside `mode: "gl"` — two statements about the renderer, only one of which can win. */
const warnedForcedDom = new Set<string>();

function warnMarkerForcesDom(layerId: string): void {
  if (warnedForcedDom.has(layerId)) return;
  warnedForcedDom.add(layerId);
  devWarn(
    `<DataMap> layer "${layerId}" sets \`mode: "gl"\` and also supplies \`renderMarker\`, so it is drawing DOM markers instead. ` +
      `A React node cannot live in a WebGL circle — drop one of the two, and note the DOM path is right only up to ~300 rendered points.`
  );
}

function warnUnkeyedTones(layerId: string, count: number): void {
  if (warnedUnkeyed.has(layerId)) return;
  warnedUnkeyed.add(layerId);
  devWarn(
    `<DataMap> layer "${layerId}" paints ${count} different tones but has no \`toneLabels\`, so its colours appear in no legend. ` +
      `Add \`toneLabels: { error: "Closing", success: "Open" }\` — only you know what a colour means, and a reader who has to guess is reading a picture rather than the data.`
  );
}

function centroidOf(positions: readonly (readonly [number, number])[]): readonly [number, number] {
  let lng = 0;
  let lat = 0;
  for (const position of positions) {
    lng += position[0];
    lat += position[1];
  }
  return [lng / positions.length, lat / positions.length];
}

/* Subscriptions, named so the effect above reads as three lines rather than three closures. */
const onMoveStart = (instance: Parameters<typeof onMapEvent>[0], listener: () => void) => onMapEvent(instance, "movestart", listener);
const onMoveEnd = (instance: Parameters<typeof onMapEvent>[0], listener: () => void) => onMapEvent(instance, "moveend", listener);
const onIdle = (instance: Parameters<typeof onMapEvent>[0], listener: () => void) => onMapEvent(instance, "idle", listener);
