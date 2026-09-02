import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * Every user-facing string the map authors that the caller never passes in.
 *
 * AGENTS §4: the library never owns the words. Each default here is the exact English it would
 * otherwise have been hard-coded as, reachable through the same two composing layers as everything
 * else — an app-wide `<JenosizeUIProvider labels={{ map: {…} }}>` and a per-instance `labels` prop,
 * which wins because it is the more specific statement.
 *
 * **Per-instance CONTENT is not a label and stays a prop.** A layer's `label`, a `MapLevel.label`
 * (จังหวัด / อำเภอ / ตำบล), a `MapCategory.label` and `renderPopup`'s output are the caller's own
 * words and win outright. What lives here is the chrome: the region's name, the controls, the states,
 * the legend's own words, and the announcements a screen-reader user needs because the canvas says
 * nothing.
 *
 * **A ctx carries already-FORMATTED strings** — `count: string`, never `count: number`. The component
 * owns locale and number formatting; the label only reorders words, because a `{token}` grammar
 * cannot express a plural and `Intl.PluralRules` belongs to the app.
 *
 * ## D4 — the engine's own strings are in here too
 *
 * `10-corrections.md` C1 found the hole: MapLibre ships `MapOptions.locale`, a patch table of 26
 * namespaced UI strings, and we never passed it — so `Marker.Title` and the cooperative-gesture help
 * text rendered **English from inside the contained engine adapter, where `pnpm i18n:check` cannot
 * see**. A Thai app showed a Thai UI with an English "Map marker" on every pin. The `engineLocale`
 * group below is what closes it; `style.ts` threads it into the constructor.
 */
export const MAP_LABELS = {
  /** The map region's accessible name, when the caller gives no `aria-label`. */
  region: "Map",
  /** `aria-roledescription` on the region — a screen reader reads it after the name, so a Thai UI
   *  says "แผนที่" instead of the English word. */
  roleDescription: "map",

  /* ── controls. Ours, and the reason is DESIGN CONSISTENCY rather than reach: one focus ring, one
   *    icon set, one token vocabulary. (`10-corrections.md` C1 retired the old reason — MapLibre's
   *    own control strings ARE reachable through `MapOptions.locale`.) ── */
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  resetView: "Reset view",
  /** Frame everything currently drawn. R5 §A — ~84% of the canvas was empty and there was no way to
   *  say "fill the frame". */
  fitToData: "Fit to data",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  scaleBar: "Scale",
  /** The button that leaves the current level. Distinct from a browser "back". */
  drillUp: "Back to previous level",
  /**
   * The ROOT crumb — the whole dataset, before any drill.
   *
   * Its own key because the root frame has no `parentLabel` by construction (nothing was drilled
   * INTO to reach it), and the trail borrowed `labels.legend` for the fallback — so the first crumb
   * of every drill on every map read the word **"Legend"**.
   */
  drillRoot: "All",
  /** A crumb that is a real destination. `level` is the caller's own word for it. */
  drillTo: (ctx: { level: string }) => `Back to ${ctx.level}`,

  /* ── the layers panel — R3 row 1's "with a toggle" half ── */
  layers: "Layers",
  showLayer: (ctx: { layer: string }) => `Show ${ctx.layer}`,
  hideLayer: (ctx: { layer: string }) => `Hide ${ctx.layer}`,
  /** The kind's own word, used when a layer has no `label` of its own. */
  kindChoropleth: "Regions",
  kindPoints: "Locations",
  kindHeatmap: "Density",
  kindLines: "Routes",
  kindAreas: "Areas",
  kindRaster: "Imagery",

  /** The popup's own close button. It used to be an `sr-only` "×", so a mouse user had a card and no
   *  visible way to dismiss it. */
  closePopup: "Close",

  /* ── the time axis ── */
  play: "Play",
  pause: "Pause",
  timeFrame: "Time frame",

  /* ── states ── */
  loading: "Loading map data",
  /** Shown when WebGL is unavailable — a permanent state, so it must not offer a retry. */
  unsupported: "This browser cannot display the interactive map. The same data is listed below.",
  loadError: "Could not load map data.",
  retry: "Try again",
  /** No feature joined at all: the geometry loaded and nothing matched. Usually a `joinOn` mismatch,
   *  which is why the wording points at the data rather than at the network. */
  empty: "No data to display for this area.",

  /* ── legend ── */
  legend: "Legend",
  /** The collapse toggle — `legend="collapsed"` only; no other form folds. */
  showLegend: "Show legend",
  hideLegend: "Hide legend",
  /** A section heading in a STACKED legend — with N layers, "Legend" no longer identifies a ramp. */
  legendFor: (ctx: { layer: string }) => ctx.layer,
  /**
   * The `no data` swatch.
   *
   * Load-bearing, not decoration: without it a reader has no way to tell an unjoined region from a
   * region whose value is genuinely `0`, which is the classic choropleth lie.
   */
  noData: "No data",
  /** A class whose range is a single value — every feature in it shares one number. */
  binExact: (ctx: { value: string }) => ctx.value,
  /** A class's range. `from`/`to` arrive ALREADY FORMATTED. */
  binRange: (ctx: { from: string; to: string }) => `${ctx.from} – ${ctx.to}`,
  /** The topmost class, which is open-ended. */
  binFrom: (ctx: { from: string }) => `${ctx.from}+`,
  /** The denominator, carried into the legend. R3 row 21: a rate whose base is not stated lies. */
  rateSuffix: (ctx: { per: string }) => `per ${ctx.per}`,
  /** A density surface has no classes, so its legend is a gradient with two ends. */
  heatLow: "Fewer",
  heatHigh: "More",

  /* ── markers ＋ clusters ── */
  /**
   * A cluster bubble's accessible name. `count` arrives ALREADY FORMATTED — see the header.
   */
  clusterOf: (ctx: { count: string }) => `${ctx.count} locations`,
  /** The list that IS the accessible rendering of a point layer. */
  markerList: "Map locations",

  /* ── the text alternative. The replacement coverage for an axe gate that cannot see a canvas. ── */
  /** The whole projection's heading, when it is shown rather than `sr-only`. */
  tableHeading: "Map data",
  /** One section per layer. `kind` is already the localised word from the `kind*` keys above. */
  layerSection: (ctx: { layer: string; kind: string }) => `${ctx.layer} (${ctx.kind})`,
  /** The accessible table's caption. Layer-qualified AND level-qualified: with N layers "Provinces"
   *  no longer identifies which table this is. */
  tableCaption: (ctx: { layer: string; level: string }) => `${ctx.layer}: data by ${ctx.level}`,
  tableRegionColumn: "Region",
  tableValueColumn: "Value",
  tableCategoryColumn: "Category",
  /** Above the budget, a section summarises instead of enumerating — see `text-alternative.tsx`. */
  summaryOf: (ctx: { count: string; layer: string }) => `${ctx.layer}: ${ctx.count} items shown.`,
  rangeOf: (ctx: { from: string; to: string }) => `Values range from ${ctx.from} to ${ctx.to}.`,
  topN: (ctx: { n: string }) => `Highest ${ctx.n}`,
  showAllRows: (ctx: { count: string }) => `Show all ${ctx.count} rows`,
  /** A layer the reader has switched OFF. Rendered `hidden`, not `sr-only`: it is genuinely not being
   *  shown, and the two spellings mean different things. */
  hiddenLayer: (ctx: { layer: string }) => `${ctx.layer} is hidden.`,
  /** Imagery has no data to project, and claiming otherwise is a false green. */
  rasterOnly: (ctx: { layer: string }) => `${ctx.layer} is an image overlay and has no listed data.`,
  /** A density surface has no features to enumerate. */
  densityOnly: (ctx: { layer: string; count: string }) => `${ctx.layer} is a density surface computed from ${ctx.count} points.`,
  /** D2 — the data export the projection makes free, because we hold the rows and nobody else does. */
  copyData: "Copy data",
  copiedData: "Copied",

  /* ── announcements. The canvas is opaque to assistive tech, so these ARE the interaction. ── */
  drilledInto: (ctx: { parent: string; level: string; count: number }) => `Showing ${ctx.count} ${ctx.level} in ${ctx.parent}`,
  drilledUpTo: (ctx: { level: string; count: number }) => `Showing ${ctx.count} ${ctx.level}`,
  layerShown: (ctx: { layer: string }) => `${ctx.layer} shown`,
  layerHidden: (ctx: { layer: string }) => `${ctx.layer} hidden`,
  frameChanged: (ctx: { frame: string }) => `Showing ${ctx.frame}`,
  selectionCleared: "Selection cleared",
  /**
   * One layer's clause in the live region's opening description, for a map with NO choropleth —
   * the five kinds the announcement used to return `""` for.
   *
   * Its own key rather than a second use of `summaryOf`: that one is the accessible TABLE's section
   * summary and reads as a caption ("Stores: 400 items shown."), while this is spoken the moment the
   * map appears. Sharing the string made both sentences the same words in two places, which is how
   * a translator gets one of them wrong. `count` arrives ALREADY FORMATTED.
   */
  showingLayer: (ctx: { layer: string; count: string }) => `${ctx.count} ${ctx.layer}`,

  /* ── the ENGINE's own chrome, patched through `MapOptions.locale` — D4 / correction C1.
   *    These are MapLibre's string ids, spelled as our keys. Anything not listed keeps MapLibre's
   *    English, so this list is the coverage claim: every id the engine can actually reach with our
   *    construction options (a marker, and cooperative gestures) is here. ── */
  /** MapLibre's `Marker.Title` — a DOM marker's `title` attribute. English on every pin today. */
  engineMarkerTitle: "Map marker",
  /** `CooperativeGesturesHandler.WindowsHelpText`. */
  engineGestureCtrl: "Use Ctrl + scroll to zoom the map",
  /** `CooperativeGesturesHandler.MacHelpText`. */
  engineGestureMac: "Use ⌘ + scroll to zoom the map",
  /** `CooperativeGesturesHandler.MobileHelpText`. */
  engineGestureTouch: "Use two fingers to move the map",
  /** `Popup.Close`. We render our own popups, but the engine's is one `addProtocol` away from being
   *  reachable and the string costs nothing to cover. */
  engineClosePopup: "Close popup",
} satisfies LabelTable;

export type MapLabels = LabelOverrides<typeof MAP_LABELS>;
