/**
 * The layer union — **what to draw, as data**, and the six functions that build a member of it.
 *
 * `20-architecture-fork.md` framed the whole design question precisely:
 *
 * > How do you express "N layers of caller data on one camera" as DATA plus BOUNDED props, with
 * > zero public parts and no raw style surface?
 *
 * Every reference answers it with children — `<Source id><Layer type paint/></Source>` — and that
 * shape is illegal here twice over. `TIER_A` / `pnpm compound:check` fails a flat component that
 * ships any public part; and `paint={{ "fill-color": "#7c3aed" }}` is a raw-colour escape hatch the
 * generated-style rule exists to refuse (a `var()` in a WebGL paint property fails **silently**,
 * which is why `style-colors.generated.ts` resolves to hex at build time).
 *
 * So a layer is a **closed spec with bounded props**, and the union is discriminated by `kind`.
 *
 * ## Two rules the union has to keep, or it stops being an abstraction
 *
 * 1. **A member is named for what the READER sees, never for a MapLibre layer type.** `heatmap`, not
 *    `type: "heatmap"`; `points`, not `circle` ＋ `symbol`. That is what lets `points` switch from DOM
 *    markers to a WebGL `circle` layer by row count with no breaking change, and what would let
 *    `heatmap` become a hex grid later.
 * 2. **The union stays SMALL — six, in the 6–8 range `_research/R1-gallery-inventory.md` recommends.**
 *    deck.gl's 33 layers reduce to ~8 primitives, and a new MapLibre layer type is not automatically a
 *    new member. Anything that fails the "a reader would name this" test belongs *inside* an existing
 *    member as a bounded prop.
 *
 * ## Why the six builders, and not plain object literals
 *
 * Every member is generic in the caller's OWN row type, and this is the one place TypeScript will not
 * help: **a heterogeneous array literal does not instantiate a generic union per element.** Measured,
 * four ways, before this file existed —
 *
 * | shape | `position: (b) => …` infers `b`? |
 * | ----- | -------------------------------- |
 * | `layers: { [K in keyof T]: PointsLayer<T[K]> }` (one generic interface) | **yes** |
 * | the same mapped tuple over a generic UNION | no — `implicit any` |
 * | `const` type parameter on the mapped tuple | no |
 * | a second mapped tuple inferring the `kind` too, resolved through a conditional | no |
 *
 * Inference into a union target is the wall, and it is not a version quirk we can wait out. So the
 * canonical form is **one builder per kind**, whose single call site instantiates cleanly:
 *
 * ```ts
 * const view = useMapView({
 *   layers: [
 *     choroplethLayer({ id: "sales", rows, joinOn: …, scale: { kind: "sequential", value: (r) => r.salesTY } }),
 *     pointsLayer({ id: "branches", rows: branches, key: (b) => b.id, position: (b) => [b.lng, b.lat] }),
 *   ],
 * });
 * ```
 *
 * They are **plain function exports, never a lowercase namespace object** (`layer.choropleth`). The
 * compound gate's scan is PascalCase-only, so a lowercase namespace would pass it — and a rule that
 * does not fire is not permission (`21-layers-design.md` §2.1).
 *
 * `any` appears exactly once, in `MapLayer`'s erasure, and never reaches a caller: a builder's return
 * type is `MapPointsLayer<Branch>`, and only the array's element type is widened.
 */
import type { BinStrategy } from "./bins";
import type { LevelData } from "./drill";
import type { LngLatTuple } from "./engine-types";
import type { JoinFeature } from "./join";
import type { MapDivergingRampName, MapTone } from "./style-colors.generated";
import type { AtLeastOne } from "../../lib/at-least-one";
import type { RuleTexture } from "../../lib/rule";

/** The GeoJSON any layer draws — the same shape a drill-down `load` resolves to, so one collection
 *  serves both and there is no second geometry type to keep in step. */
export type MapGeoJson = LevelData;

/** The six things a `<DataMap>` can draw. Named for what a reader sees — see this file's header. */
export type MapLayerKind = "choropleth" | "points" | "heatmap" | "lines" | "areas" | "raster";

/**
 * A layer's opacity — **four steps, not a `0..1` number.**
 *
 * AGENTS §4: a prop must not be looser than the thing it describes. A layer's opacity is a design
 * decision with a ladder ("underneath", "washed", "solid"), not a continuous knob, and the union is
 * also what keeps `props:check` clean without an `OPEN_BY_DESIGN` entry for a number that has no
 * honest reason to be open.
 */
export type MapOpacity = "full" | "strong" | "medium" | "faint";

/** The ladder, resolved. One table, so a fill and its own outline cannot disagree. */
export const MAP_OPACITY: Record<MapOpacity, number> = { full: 1, strong: 0.8, medium: 0.6, faint: 0.35 };

/**
 * What THIS layer's section does inside the stack. `"none"` names the off state rather than leaving
 * it unspellable — the `legend: "none"` precedent, one level down.
 *
 * - **`"auto"`** — take the map's own `legend` form.
 * - **`"expanded"`** — render the full labelled rows even where the map asked for `"compact"` /
 *   `"collapsed"`. The primary layer's key stays fully readable while five secondary layers ride the
 *   ramp strip. The more specific statement wins, exactly like a per-item `render` over the
 *   provider's `link`.
 * - **`"none"`** — this layer contributes no section.
 *
 * `"expanded"` shipped as a member that did NOTHING: the component only ever tested for `"none"`, so
 * it and `"auto"` were two spellings of one behaviour — the defect the closed-set rule exists to stop
 * (AGENTS §4: a member owns every behaviour derived from it).
 */
export type MapLayerLegend = "auto" | "expanded" | "none";

/** What every layer has, whatever it draws. */
export interface MapLayerBase {
  /**
   * Stable identity. **One string, five jobs:** the React key, the `feature-state` scope, the legend
   * section id, the text-alternative section id, and the layer-toggle row id. Reusing an id across
   * two layers is the one mistake that corrupts all five at once, so it is dev-warned.
   */
  readonly id: string;
  /**
   * The layer's name in the legend, the toggle and the text alternative.
   *
   * CONTENT, so it is a prop and never a label (AGENTS §4) — `ChoroplethLevel.label` is the exact
   * precedent. Falls back to the kind's own word from the labels cascade.
   */
  readonly label?: string;
  /**
   * **INITIAL** visibility only. The live value is `view.layers[i].visible`, because a toggle is
   * state and state has one owner (`pnpm state:check`).
   * @default true
   */
  readonly visible?: boolean;
  /** @default "full" */
  readonly opacity?: MapOpacity;
  /**
   * Hit-testable.
   *
   * The commonest N-layer defect is a backdrop that swallows clicks meant for the layer above it, so
   * this is a real prop rather than an implementation detail. Defaults to `true` for a data layer and
   * `false` for `raster`, which is imagery and has nothing to say.
   */
  readonly interactive?: boolean;
  /** @default "auto" */
  readonly legend?: MapLayerLegend;
}

/* ── colour, without a colour ─────────────────────────────────────────────────────────────────
 *
 * Three vocabularies, and no raw value anywhere on a required path. A caller names a HOUSE RAMP or a
 * HOUSE TONE; the resolution to hex happens through `style-colors.generated.ts`, because a Tailwind
 * class cannot reach a WebGL paint property and `token()` is the supported spelling for a house
 * colour used as a VALUE.
 *
 * The `readonly string[]` arm is the existing chart-palette precedent — a genuinely open colour list,
 * already allowlisted, and `token("brand-600")` is how a house colour is spelled into it. */

/** A sequential ramp: a house tone, or your own ordered list, palest first. */
export type MapRamp = MapTone | readonly string[];

/** A diverging ramp: one of the three named pairs, or your own odd-length list with the midpoint in
 *  the middle. */
export type MapDivergingRamp = MapDivergingRampName | readonly string[];

/**
 * One category of a categorical fill.
 *
 * `tone` is the library's own closed union and is what makes categorical legal under §7 — six hues,
 * already paired for both themes, and nothing to typo. It is the answer for a status, a state, a
 * pass/fail.
 *
 * `color` is the escape hatch for the case `tone` genuinely cannot express: a category whose colour
 * is a FACT rather than a design choice — a party's own colour, a brand's, a standard's AQI band. It
 * mirrors `ChartSeries.color` / `ChartDatum.color`, which override the chart `palette` the same way,
 * and it WINS over `tone` when both are set.
 *
 * **One rule differs from the chart's, and it is the engine's, not a preference:** a chart's colour
 * lands in a `style` and the browser resolves it, so `token("utility-blue-600")` works there. A
 * MapLibre paint property is JSON handed to WebGL — it resolves no custom property and understands
 * no modern colour function, so `var(…)`, `token(…)`, `oklch()`, `hwb()` and `color-mix()` all fail
 * SILENTLY (the declaration is dropped and the layer keeps its default). Pass a **resolved** colour:
 * a hex, `rgb()`, `hsl()`, or a CSS named colour. `dev-warn` reports the rest.
 */
export interface MapCategory {
  /** The caller's own category key, as `value` returns it. */
  readonly value: string;
  /** What the legend prints. CONTENT, so it is a prop, not a label. */
  readonly label: string;
  /** The house tone. Ignored when `color` is set. */
  readonly tone?: MapTone;
  /** A resolved CSS colour — hex / `rgb()` / `hsl()` / a named colour. Wins over `tone`. */
  readonly color?: string;
}

/** How many rows collapse into one feature. R3 row 18 — and it fixes a real Thai defect: postal-code
 *  rows against tambon polygons means a feature owns several rows, and today the join dev-warns on
 *  the duplicate and silently keeps the last one. */
export type MapAggregate = "sum" | "mean" | "min" | "max" | "count";

/**
 * The half of a scale that turns a ROW into a NUMBER.
 *
 * Shared by the three quantitative scale kinds and absent from `categorical`, which is the point: a
 * categorical map has no `aggregate` and no `rate` to be silently dead, because the type does not
 * offer them. The alternative — one flat spec with a dev-warn policing the combination — is the
 * anti-pattern AGENTS §4 names by name.
 */
export interface MapQuantitativeValue<Row> {
  /** The number being painted. A function, matching `Table`'s `cell`: data → value. */
  readonly value: (row: Row) => number;
  /** How several rows on one feature combine. Without it the LAST row wins and the join warns. */
  readonly aggregate?: MapAggregate;
  /**
   * Rate normalisation — R3 row 21.
   *
   * A choropleth of raw counts is the #1 cartographic anti-pattern: it draws a population map every
   * time. `rate` divides by a denominator the caller supplies and carries **the denominator into the
   * legend and the popup**, because a rate whose base is not stated lies quietly — 60% on-time out of
   * 5 and 99% out of 5,000 must not land in look-alike adjacent bins with nothing to tell them apart.
   */
  readonly rate?: {
    /** The multiplier the rate is quoted in. @default 1 */
    readonly per?: 1 | 100 | 1000 | 100_000;
    readonly denominator: (row: Row) => number;
  };
  /** How a value becomes text, in the legend and the accessible table. The component owns FORMATTING
   *  because it owns locale; the caller owns the currency and the unit. */
  readonly formatValue?: (value: number) => string;
}

/**
 * **How a row becomes a colour** — the accessor and the ramp, in one object.
 *
 * The accessor lives here rather than beside `rows` for one reason that is worth the extra nesting:
 * a categorical map's accessor returns a **string** and a sequential map's returns a **number**, and
 * with one top-level `value` prop either the type is loose (`number | string`) or one of the two
 * modes ships a prop that means nothing. Putting it in the discriminated member makes both illegal
 * states unrepresentable and costs one word at the call site.
 */
export type MapScale<Row> =
  /** The default. Classes cut from the distribution — see `bins.ts` for why `quantile` is the
   *  default and what tie de-duplication does to the class count. */
  | ({ readonly kind: "sequential"; readonly ramp?: MapRamp; readonly bins?: BinStrategy } & MapQuantitativeValue<Row>)
  /**
   * R3 row 20. A delta on a sequential ramp is simply unreadable: `-40%` and `+40%` land in adjacent
   * classes and the map reads as if nothing happened. The midpoint is pinned, so "no change" has a
   * colour of its own.
   */
  | ({ readonly kind: "diverging"; readonly ramp?: MapDivergingRamp; readonly center?: number; readonly bins?: BinStrategy } & MapQuantitativeValue<Row>)
  /** A hand-authored ladder — the geometric one a real dashboard ships (`[10, 50, 100, 500]`). */
  | ({ readonly kind: "steps"; readonly edges: readonly number[]; readonly ramp?: MapRamp } & MapQuantitativeValue<Row>)
  /** R3 row 4 — winning party, AQI band, site status, sold/open/reserved. A `match`, not a ramp, and
   *  the legend renders a swatch per value rather than a range. */
  | { readonly kind: "categorical"; readonly value: (row: Row) => string; readonly categories: readonly MapCategory[] };

/* ── the six members ─────────────────────────────────────────────────────────────────────────── */

/** A level in a hierarchy. **Names only, never geometry** — see `MapLevels`. */
export interface MapLevel {
  /** The key `load` is called with. */
  readonly key: string;
  /** The caller's own word for this level ("จังหวัด", "Floor", "Aisle"). CONTENT, so it is a prop. */
  readonly label: string;
}

/**
 * The drilling wire — **D3 in `70-differentiators.md`, and the component's moat.**
 *
 * Nothing in it is administrative. It walks *any* tree of named regions whose children are fetched on
 * demand: warehouse → zone → aisle → bay, mall → floor → unit, sales territory → district → rep. The
 * levels are strings the caller chose and `load` is a function the caller wrote; the state machine —
 * the stack, the `(level, parentId)` cache, cancellation **with ordering**, `settledDepth` so a
 * speculative tip never reports, `feature-state` cleared per level, legend-aware `fitBounds`, and a
 * breadcrumb whose label is captured at click time because the parent may be evicted by then — is
 * ours.
 *
 * The WIRE is here; the POSITION is on the hook (decision 7). That split is the `useTree` precedent
 * exactly: the hook owns expansion and never mutates `nodes`.
 */
export interface MapLevels {
  /** Outermost first. A NON-EMPTY tuple — a hierarchy with zero levels is not a thing, and the type
   *  says so rather than a runtime guard discovering it. */
  readonly levels: readonly [MapLevel, ...MapLevel[]];
  /** `parentId` is undefined at the outermost level. */
  readonly load: (level: string, parentId?: string) => Promise<MapGeoJson>;
}

/** Where a polygon layer's edge sits on the weight ladder. */
export type MapOutline = "none" | "hairline" | "strong";

/** R5 §B.4 — "the reader cannot name a single region without hovering". `"top"` labels only the
 *  features whose value is in the top class, which is what a real thematic map does at country zoom. */
export type MapFeatureLabels = "none" | "all" | "top";

export interface MapChoroplethLayerSpec<Row> extends MapLayerBase {
  /** A static collection, OR the drilling wire. */
  readonly features: MapGeoJson | MapLevels;
  /** The caller's own domain objects — not `Option`s, no `value`/`label`, exactly like `<Table rows>`. */
  readonly rows: readonly Row[];
  /**
   * The join.
   *
   * `feature` does **double duty**: it is the GeoJSON property to match on AND — through the source's
   * `promoteId` — the feature id that hover and selection address. It must be present and unique per
   * level; both failures are silent, so both get a dev-warning.
   */
  readonly joinOn: { readonly feature: string; readonly row: (row: Row) => string };
  /** How a row becomes a colour. Required, because it carries the value accessor. */
  readonly scale: MapScale<Row>;
  readonly outline?: MapOutline;
  /** @default "none" */
  readonly labelFeatures?: MapFeatureLabels;
  /**
   * The HOVER readout's body. Optional in the strongest sense: with no `renderTooltip` at all the map
   * still names the region and prints its formatted value, derived from the same `name` and `scale`
   * the legend and the accessible table read — so the two can never disagree. This is for the caller
   * who wants more than a name and a number.
   */
  readonly renderTooltip?: (feature: JoinFeature, rows: readonly Row[]) => React.ReactNode;
  /** The display name for a region — the breadcrumb, the accessible table, the popup's title.
   *  @default the feature's `name` property */
  readonly name?: (feature: JoinFeature) => string;
  /**
   * Popup body for a clicked region.
   *
   * `rows` PLURAL, because `aggregate` means a feature may own several — and it is **empty** for an
   * unjoined feature, a real state that must render rather than crash. The `Table.cell` category:
   * data → node, never structure.
   */
  readonly renderPopup?: (feature: JoinFeature, rows: readonly Row[]) => React.ReactNode;
  /**
   * R3 row 22 — which rows matched nothing.
   *
   * `"Buriram"` vs `"Buri Ram"` silently drops one province of 77 and paints it "No data", and a
   * silent wrong answer is a craft defect as much as a correctness one. Reported, never absorbed.
   *
   * **Called from an effect, after commit, and only when the SET changes** — including when it
   * changes to `[]`, so a caller who fixed their keys is told. `setUnmatched` is therefore the
   * intended usage and is safe: the join itself runs during render, so calling this from there made
   * that exact call an unbounded render loop ("Too many re-renders").
   */
  readonly onUnmatched?: (keys: readonly string[]) => void;
  /**
   * Which time frame a row belongs to — R3 row 6, the time axis.
   *
   * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
   * the caller's rows are their own domain objects and the library must not reserve a field name in
   * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
   * date**, because formatting owns locale, zone and era and those belong to the app.
   *
   * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
   * legal beside an animated one.
   */
  readonly frame?: (row: Row) => string;
}

/** The pin vocabulary — R5 §C.3 measured the whole shipped set as "one shape, and it is a text pill". */
export type MapMarkerShape = "dot" | "ring" | "pin" | "teardrop" | "label" | "icon" | "avatar";

/** How big a graduated symbol gets. Ours, so it is a ladder rather than a pixel number. */
export type MapSizeRange = "sm" | "md" | "lg";

/**
 * Which rendering a `points` layer uses.
 *
 * `"auto"` resolves by count and is almost always right. The two named modes exist because the trade
 * is real and a caller sometimes has to choose it (`21-layers-design.md` §3c):
 *
 * | mode | right from | right to | why it stops |
 * | ---- | ---------- | -------- | ------------ |
 * | `dom` | 1 | ~300 rendered | each marker is a positioned React node repositioned per frame; past a few hundred every pan stutters. The ONLY mode where a marker is composable and focusable |
 * | `gl` | ~300 | ~100 000 | no DOM node ⇒ no focus and no React content; the popup becomes a hit test ＋ our own portal |
 *
 * A `renderMarker` **forces** `dom`, and the type says so by making the two props coexist rather than
 * by a warning discovering it at runtime.
 */
export type MapPointsMode = "auto" | "dom" | "gl";

export interface MapClusterOptions {
  /**
   * The merge distance in CSS pixels.
   *
   * OPEN by design (`props:check` → `OPEN_BY_DESIGN`): it is a screen measure whose whole positive
   * range is meaningful, so no union can describe it. The engine ABSORBS a bad one — a radius of 0
   * produces one cluster per point and reports nothing — so it owes the dev-warn a clamp would hide.
   * @default 48 on a fine pointer, 64 on a coarse one
   */
  readonly radius?: number;
  /** Above this zoom nothing clusters. @default 14 */
  readonly maxZoom?: number;
  /**
   * R5 §C.1–C.2: today a cluster of 3 and a cluster of 300 render identically, which is the single
   * most-cited visual defect and is literally the benchmark's look.
   * @default "count"
   */
  readonly sizeBy?: "none" | "count";
  /**
   * What happens to pins that sit on the SAME point once zooming can separate them no further.
   *
   * `"stack"` leaves them piled, so the ones underneath are permanently unreachable — R5 §C.8.
   * `"spiderfy"` fans them onto a short radius with leader lines, which is the standard answer and
   * the only one that makes every pin clickable.
   *
   * A union rather than `spiderfy?: boolean`, for the reason `sizeBy` beside it already follows: the
   * off state is a real behaviour (they stack) and deserves a name, rather than being the unspellable
   * absence of the other one.
   * @default "stack"
   */
  readonly coincident?: "stack" | "spiderfy";
}

export interface MapPointsLayerSpec<Row> extends MapLayerBase {
  readonly rows: readonly Row[];
  /**
   * Stable identity, and it is what makes **live diffing** possible (R3 row 16): a 15-minute outage
   * poll or a 1-second GPS tick re-passes `rows`, and the layer moves / adds / removes by key with no
   * remount and no camera jump. Without it every poll is a rebuild, and a rebuild mid-pan is what
   * makes a live map unusable.
   */
  readonly key: (row: Row) => string;
  readonly position: (row: Row) => LngLatTuple;
  /**
   * What this point is CALLED — the pin's own text, its accessible name, and its row in the text
   * alternative.
   *
   * Spelled `name` rather than `label` across all four data layers that have named things, because
   * `MapLayerBase.label` is the LAYER's name and two meanings of one word on one object is how a
   * caller writes the wrong one. One concept, one word: `name` is the datum, `label` is the layer.
   */
  readonly name?: (row: Row) => string;
  /** @default "pin" */
  readonly marker?: MapMarkerShape;
  /** R3 row 8 — graduated symbols. A circle per case count, a bubble by customers-affected. */
  readonly size?: { readonly value: (row: Row) => number; readonly range?: MapSizeRange };
  readonly tone?: MapTone | ((row: Row) => MapTone);
  /**
   * The caller's own word for each tone this layer paints — **what turns a colour encoding into a
   * readable one.**
   *
   * A `tone` FUNCTION is expressive and, on its own, unkeyable: `tone: (row) => row.status ===
   * "closing" ? "error" : "success"` puts red and green marks on the canvas, and the map has no way
   * to know that red means "closing". It shipped that way — the showcase's own kitchen sink painted
   * three tones with no key at all — and `legend.tsx`'s header names exactly that failure: a colour
   * whose meaning the reader has to guess is a picture of a distribution rather than a reading of
   * one.
   *
   * So the words come from the only place that has them. `Partial`, and keyed by the closed
   * `MapTone` union rather than by `string`, so a typo is a compile error and a tone you never paint
   * costs nothing. Supply it and the layer gets a legend section; omit it while painting more than
   * one tone and `dev-warn` says so, because a silent unkeyed encoding is the thing to avoid, not
   * the omission.
   *
   * A single fixed `tone` needs no entry: one colour that never varies encodes nothing, so there is
   * nothing to key.
   */
  readonly toneLabels?: Partial<Record<MapTone, string>>;
  /** A node the caller composes. Its presence FORCES `mode: "dom"` — see `MapPointsMode`. */
  readonly renderMarker?: (row: Row) => React.ReactNode;
  readonly renderPopup?: (row: Row) => React.ReactNode;
  /** The HOVER readout's body. With none, the map still names the point from `name` and prints its
   *  `size` magnitude — see `MapChoroplethLayerSpec.renderTooltip`. */
  readonly renderTooltip?: (row: Row) => React.ReactNode;
  /**
   * Which time frame a row belongs to — R3 row 6, the time axis.
   *
   * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
   * the caller's rows are their own domain objects and the library must not reserve a field name in
   * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
   * date**, because formatting owns locale, zone and era and those belong to the app.
   *
   * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
   * legal beside an animated one.
   */
  readonly frame?: (row: Row) => string;
  /** A switch travels with its settings: `AtLeastOne` makes `{}` a type error, because an empty
   *  object is a second spelling of the default. */
  readonly cluster?: false | AtLeastOne<MapClusterOptions>;
  /** @default "auto" */
  readonly mode?: MapPointsMode;
}

/** How wide a heat kernel is. Ours, so it is a union — not MapLibre's pixel number, which is
 *  zoom-relative and means nothing at the call site. */
export type MapHeatRadius = "tight" | "medium" | "wide";

/**
 * R3 row 9. Order density over Bangkok, complaint density, hotel supply.
 *
 * **No `renderPopup`, and the absence is the design**: a density surface has no features, so there is
 * nothing for a popup to be about. Its text alternative is a summary for the same reason.
 */
export interface MapHeatmapLayerSpec<Row> extends MapLayerBase {
  readonly rows: readonly Row[];
  readonly position: (row: Row) => LngLatTuple;
  readonly weight?: (row: Row) => number;
  /** @default "medium" */
  readonly radius?: MapHeatRadius;
  /** @default the house heat ramp — multi-hue, because a density gradient has no swatch to match. */
  readonly ramp?: readonly string[];
  /**
   * Which time frame a row belongs to — R3 row 6, the time axis.
   *
   * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
   * the caller's rows are their own domain objects and the library must not reserve a field name in
   * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
   * date**, because formatting owns locale, zone and era and those belong to the app.
   *
   * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
   * legal beside an animated one.
   */
  readonly frame?: (row: Row) => string;
}

/** How heavy a route is drawn. */
export type MapLineWeight = "hairline" | "sm" | "md" | "lg";

/**
 * R3 row 14. Breadcrumb tracks, O-D arcs, BTS/MRT lines, fibre routes.
 */
export interface MapLinesLayerSpec<Row> extends MapLayerBase {
  readonly rows: readonly Row[];
  readonly key: (row: Row) => string;
  readonly path: (row: Row) => readonly LngLatTuple[];
  /** What this route is CALLED — see `MapPointsLayerSpec.name`. */
  readonly name?: (row: Row) => string;
  readonly tone?: MapTone | ((row: Row) => MapTone);
  /**
   * The caller's own word for each tone this layer paints — **what turns a colour encoding into a
   * readable one.**
   *
   * A `tone` FUNCTION is expressive and, on its own, unkeyable: `tone: (row) => row.status ===
   * "closing" ? "error" : "success"` puts red and green marks on the canvas, and the map has no way
   * to know that red means "closing". It shipped that way — the showcase's own kitchen sink painted
   * three tones with no key at all — and `legend.tsx`'s header names exactly that failure: a colour
   * whose meaning the reader has to guess is a picture of a distribution rather than a reading of
   * one.
   *
   * So the words come from the only place that has them. `Partial`, and keyed by the closed
   * `MapTone` union rather than by `string`, so a typo is a compile error and a tone you never paint
   * costs nothing. Supply it and the layer gets a legend section; omit it while painting more than
   * one tone and `dev-warn` says so, because a silent unkeyed encoding is the thing to avoid, not
   * the omission.
   *
   * A single fixed `tone` needs no entry: one colour that never varies encodes nothing, so there is
   * nothing to key.
   */
  readonly toneLabels?: Partial<Record<MapTone, string>>;
  /** @default "md" */
  readonly weight?: MapLineWeight;
  /**
   * The house rule vocabulary, reused **by name** (`src/lib/rule.ts` — `line` · `dashed` · `dot`), so
   * a route's texture and a `<Separator>`'s are one word.
   *
   * **Not the same PAINT**, and the difference is worth knowing: the rule system's texture is a
   * `background-image` gradient with pinned geometry, which cannot follow a corner; a MapLibre
   * `line-dasharray` can. The names transfer; the mechanism does not.
   */
  readonly texture?: RuleTexture;
  /**
   * Direction, as repeated glyphs along the line.
   *
   * A union beside `texture` and `curve`, which are the spec's two other decoration axes and both
   * name their off state; `arrows` was the odd one out, and one object with three axes spelled two
   * ways is how a caller writes `arrows: "none"` and gets a type error. `"forward"` follows the
   * path's own point order, which is the only direction the library can know.
   * @default "none"
   */
  readonly arrows?: "none" | "forward";
  /** An arc rather than a great circle, for origin–destination flows. Computed by us. */
  readonly curve?: "none" | "arc";
  readonly renderPopup?: (row: Row) => React.ReactNode;
  /**
   * Which time frame a row belongs to — R3 row 6, the time axis.
   *
   * An accessor rather than a magic `row.frame` property, for the same reason every other axis is one:
   * the caller's rows are their own domain objects and the library must not reserve a field name in
   * them. The key is opaque and is matched against `MapTimeFrame.key` — **the map never parses a
   * date**, because formatting owns locale, zone and era and those belong to the app.
   *
   * A row with no frame accessor at all is shown in EVERY frame, which is what makes a static layer
   * legal beside an animated one.
   */
  readonly frame?: (row: Row) => string;
}

/** How a polygon layer is filled. `"wash"` is see-through by design: an `areas` layer is usually ON
 *  something. */
export type MapAreaFill = "solid" | "wash" | "none";

/**
 * R3 row 2 — **24 of 38 cards**, and the second-largest gap the shipped component had.
 *
 * Arbitrary caller GeoJSON that is NOT a level in a hierarchy and carries NO value to bin: isochrone
 * MultiPolygons with islands, hand-drawn delivery zones, affected-area polygons, franchise
 * territories, catchment buffers.
 */
export interface MapAreasLayerSpec extends MapLayerBase {
  readonly features: MapGeoJson;
  readonly tone?: MapTone | ((feature: JoinFeature) => MapTone);
  /**
   * The caller's own word for each tone this layer paints — **what turns a colour encoding into a
   * readable one.**
   *
   * A `tone` FUNCTION is expressive and, on its own, unkeyable: `tone: (row) => row.status ===
   * "closing" ? "error" : "success"` puts red and green marks on the canvas, and the map has no way
   * to know that red means "closing". It shipped that way — the showcase's own kitchen sink painted
   * three tones with no key at all — and `legend.tsx`'s header names exactly that failure: a colour
   * whose meaning the reader has to guess is a picture of a distribution rather than a reading of
   * one.
   *
   * So the words come from the only place that has them. `Partial`, and keyed by the closed
   * `MapTone` union rather than by `string`, so a typo is a compile error and a tone you never paint
   * costs nothing. Supply it and the layer gets a legend section; omit it while painting more than
   * one tone and `dev-warn` says so, because a silent unkeyed encoding is the thing to avoid, not
   * the omission.
   *
   * A single fixed `tone` needs no entry: one colour that never varies encodes nothing, so there is
   * nothing to key.
   */
  readonly toneLabels?: Partial<Record<MapTone, string>>;
  /** @default "wash" */
  readonly fill?: MapAreaFill;
  /** @default "hairline" */
  readonly outline?: MapOutline;
  readonly name?: (feature: JoinFeature) => string;
  readonly renderPopup?: (feature: JoinFeature) => React.ReactNode;
}

/** MapLibre's `ImageSource` takes exactly four corners, clockwise from top-left. Named rather than a
 *  positional array, because a mis-ordered corner renders a mirrored image and nothing errors. */
export interface MapImageCorners {
  readonly topLeft: LngLatTuple;
  readonly topRight: LngLatTuple;
  readonly bottomRight: LngLatTuple;
  readonly bottomLeft: LngLatTuple;
}

export type MapRasterSource =
  | { readonly kind: "tilejson"; readonly url: string }
  | { readonly kind: "tiles"; readonly tiles: readonly string[]; readonly minzoom?: number; readonly maxzoom?: number }
  | { readonly kind: "image"; readonly url: string; readonly corners: MapImageCorners };

/**
 * R3 row 15, and card 8.7 — **the warehouse floor plan**.
 *
 * Flood extent, NDVI, satellite for landmark-finding — and the story that reframes the whole
 * component, because a floor plan proves the coordinate space does not have to be geography.
 */
export interface MapRasterLayerSpec extends MapLayerBase {
  readonly source: MapRasterSource;
  /** A raster overlay carries its own credit, printed beside the basemap's. */
  readonly attribution?: string;
}

/* ── the union ───────────────────────────────────────────────────────────────────────────────── */

export type MapChoroplethLayer<Row> = MapChoroplethLayerSpec<Row> & { readonly kind: "choropleth" };
export type MapPointsLayer<Row> = MapPointsLayerSpec<Row> & { readonly kind: "points" };
export type MapHeatmapLayer<Row> = MapHeatmapLayerSpec<Row> & { readonly kind: "heatmap" };
export type MapLinesLayer<Row> = MapLinesLayerSpec<Row> & { readonly kind: "lines" };
export type MapAreasLayer = MapAreasLayerSpec & { readonly kind: "areas" };
export type MapRasterLayer = MapRasterLayerSpec & { readonly kind: "raster" };

/**
 * One layer, erased.
 *
 * The `any`s are the union's erasure and nothing more — a builder returns `MapPointsLayer<Branch>`,
 * and only the ARRAY's element type is widened to this. No caller ever sees `any` for a row.
 */
export type MapLayer =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see the doc comment above.
  | MapChoroplethLayer<any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see the doc comment above.
  | MapPointsLayer<any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see the doc comment above.
  | MapHeatmapLayer<any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see the doc comment above.
  | MapLinesLayer<any>
  | MapAreasLayer
  | MapRasterLayer;

/* ── the six builders ────────────────────────────────────────────────────────────────────────── */

/** A choropleth — polygons coloured by a value, with the drill-down when `features` is a hierarchy. */
export function choroplethLayer<Row>(spec: MapChoroplethLayerSpec<Row>): MapChoroplethLayer<Row> {
  return { ...spec, kind: "choropleth" };
}

/** Points — pins, dots, graduated bubbles, clusters. */
export function pointsLayer<Row>(spec: MapPointsLayerSpec<Row>): MapPointsLayer<Row> {
  return { ...spec, kind: "points" };
}

/** A density surface. */
export function heatmapLayer<Row>(spec: MapHeatmapLayerSpec<Row>): MapHeatmapLayer<Row> {
  return { ...spec, kind: "heatmap" };
}

/** Routes, tracks, flows. */
export function linesLayer<Row>(spec: MapLinesLayerSpec<Row>): MapLinesLayer<Row> {
  return { ...spec, kind: "lines" };
}

/** Arbitrary polygons that are not a level and carry no value. Non-generic — it takes features, not
 *  rows — and ships anyway, so a reader never has to remember which four of the six need a builder. */
export function areasLayer(spec: MapAreasLayerSpec): MapAreasLayer {
  return { ...spec, kind: "areas" };
}

/** Imagery, or a floor plan. Non-generic, for the reason `areasLayer` gives. */
export function rasterLayer(spec: MapRasterLayerSpec): MapRasterLayer {
  return { ...spec, kind: "raster" };
}

/* ── small shared readers ────────────────────────────────────────────────────────────────────── */

/** Whether a choropleth's `features` is the drilling wire rather than a static collection. */
export function isLevels(features: MapGeoJson | MapLevels): features is MapLevels {
  return "levels" in features;
}

/** A layer's default interactivity: everything is hit-testable except imagery, which has nothing to
 *  say and would otherwise swallow clicks aimed at the data drawn on it. */
export function isInteractive(layer: MapLayer): boolean {
  return layer.interactive ?? layer.kind !== "raster";
}

/** Resolve a `tone` that may be a function of the datum. One reader, so the six call sites cannot
 *  each invent a different fallback. */
export function toneOf<T>(tone: MapTone | ((datum: T) => MapTone) | undefined, datum: T, fallback: MapTone = "brand"): MapTone {
  if (tone === undefined) return fallback;
  return typeof tone === "function" ? tone(datum) : tone;
}
