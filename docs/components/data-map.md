# DataMap

**The map you use when the map is part of a product** — not a map you build a product out of.

Every other option makes you assemble one. `react-map-gl` gives you `<Source>`, `<Layer>` and a style
JSON. deck.gl gives you 33 layer classes. kepler.gl gives you an application to embed. All of them
hand you a vendor's cartography, a vendor's English, an inaccessible canvas and an API key.

`DataMap` takes **your rows** and **your geometry** and renders a map that already matches your design
system, in both themes, in your language, with a real accessible rendering of the same data beside it
— from a package that contains **no geometry** and needs **no key**.

Six things it does that no alternative does:

1. Its basemap is **generated from your `@theme` tokens** — light and dark, no style JSON to maintain.
2. **Every string it speaks** comes from your labels cascade — its chrome, the engine's, and the
   basemap's own place names.
3. It renders a **real DOM projection of the same data**, so it is readable by a screen reader, a
   search index, and a server.
4. It **walks a hierarchy** — administrative, organisational, or a warehouse floor — with
   cancellation, caching and settled state handled.
5. It **composes N layers from one flat data prop** — no parts, no children, no paint objects.
6. It needs **no account, no key, no vendor**.

> Replaces `ChoroplethMap` and `PinMap`, which are removed. Their whole surface is now one
> `choropleth` layer and one `points` layer.

## Anatomy

```
┌─ region (role="region", aria-roledescription="map") ──────────────┐
│  ┌─ canvas (WebGL, one context) ────────────────────────────────┐ │
│  │  layer 0 … layer N-1, back to front, under the basemap's     │ │
│  │  own labels                                                  │ │
│  └──────────────────────────────────────────────────────────────┘ │
│  breadcrumb (drill trail)                     layers · zoom · fit │
│  attribution                              legend stack (per layer)│
└───────────────────────────────────────────────────────────────────┘
   text alternative — one <section> per layer (sr-only by default)
```

**Zero public parts** (`TIER_A`). There is no `DataMap.Layer`, no `<Source>`, no `paint` object and
no `mapStyle` escape. The layer union is a set of TYPES, and a type is not a part a caller can render.
The reason is not purity: a parts API only unlocks something if the parts can take arbitrary `paint`,
and the generated-style rule means they cannot — so parts would buy ordering-by-JSX and a public
surface, for exactly the expressiveness the union already has.

## Usage

**The whole thing, five lines.** `source` is optional and defaults to a real basemap, `camera` fits
your data, and a one-layer map takes the shorthand rather than the `layers` array:

```tsx
import { DataMap, useMapView } from "jenosize-ui";

const view = useMapView({
  points: { id: "stores", label: "Stores", rows, key: (row) => row.id, position: (row) => [row.lng, row.lat] },
});

<DataMap view={view} className="h-96" />;
```

That is the honest floor, and it is worth stating first: the fuller example below is what a real
dashboard looks like, not what the API costs to start. Two things it does NOT need — a tile provider
and an API key — and one it does: **a height.** `className` is where it goes, because the width is the
column's and a container with no height renders a 0px canvas.

Then two statements: one for the state, one for the view. A single-layer map spells the first one
shorter — see [the one-layer shorthand](#the-one-layer-shorthand).

```tsx
import { DataMap, choroplethLayer, pointsLayer, useMapView } from "jenosize-ui";

const view = useMapView({
  layers: [
    choroplethLayer({
      id: "sales",
      label: "Sales by province",
      features: provinces, // your GeoJSON, or { levels, load } to drill
      rows: [
        { code: "TH-10", baht: 8_400_000 },
        { code: "TH-50", baht: 3_100_000 },
      ],
      joinOn: { feature: "pro_code", row: (row) => row.code },
      scale: { kind: "sequential", value: (row) => row.baht, bins: "quantile" },
      renderPopup: (feature, rows) => <SalesCard name={feature.properties?.name} rows={rows} />,
    }),
    pointsLayer({
      id: "branches",
      label: "Branches",
      rows: [{ id: "b1", name: "Silom", lng: 100.53, lat: 13.72, revenue: 2_400_000 }],
      key: (row) => row.id,
      position: (row) => [row.lng, row.lat],
      name: (row) => row.name,
      size: { value: (row) => row.revenue, range: "md" },
    }),
  ],
  camera: { fit: "cover" },
  onSelect: ([ref]) => setDashboardFilter(ref),
});

<DataMap view={view} legend="stacked" controls={["zoom", "reset", "fitData", "layers"]} className="h-[32rem]" />;
```

**`layers` lives on the hook, not on the component**, and that is not an aesthetic choice: R3's most
requested feature is _"two or more layers on one canvas, with a toggle and opacity"_. **A toggle is
state.** With `layers` as a prop the built-in layers control has nothing to write to, so it either
ships dead or forces every caller to wire a callback. `view.setLayerVisible(id, v)` exists because the
state has an owner. Independently: a visibility-gated map must be able to unmount and remount without
losing where the reader had panned to, and only a hook-held camera survives that.

**Why builders and not plain object literals.** Every layer member is generic in your own row type,
and TypeScript will not infer that through a heterogeneous array of a generic union — measured four
ways (a mapped tuple, a `const` type parameter, a two-parameter mapped tuple resolved through a
conditional, and the plain union), and only the non-union case works. So each kind gets one builder
whose single call site instantiates cleanly, and `position: (b) => …` infers `b` from the sibling
`rows` with no annotation.

### Choosing a tile source

`source` is **optional**. `<DataMap view={view} />` renders a real map, because a component whose
default rendering is "not a map" has the wrong default.

| Stage                                 | Use                                                      | Why                                                                               |
| ------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Prototype / internal                  | **the default** (OpenFreeMap, `kind: "tilejson"`)        | keyless, accountless, free. **No SLA** — it is donation-funded. Do not ship on it |
| Production, low traffic               | MapTiler / Stadia free tier                              | an SLA and a key; a known bill                                                    |
| Production, anything load-bearing     | **self-hosted PMTiles** (Protomaps, `planetiler`)        | one file on S3/R2, no per-request cost, no vendor                                 |
| A single-country data map, or offline | **`kind: "geojson"`** — your own land ＋ water ＋ places | often genuinely better: the polygons ARE the map, and it works on a plane         |

A build still on the default emits one `dev-warn` per session naming this section. Overriding it is
one prop.

### MapTileSource — the `source` prop's whole shape

Three arms. Everything below was reachable and undocumented: the showcase's own floor-plan snippet
taught `ground: "page"` from a table that did not exist.

Shared by all three:

| Field    | Type     | Notes                                                                                                                                                                                                                              |
| -------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `glyphs` | `string` | A `{fontstack}/{range}.pbf` URL template for the SDF text atlas. MapLibre **fetches its text**, so a map that draws labels has a network dependency unless you vendor an atlas and point this at it — which is what this repo does |

`{ kind: "tilejson", url }` — a vector tile service.

| Field | Type     | Notes                 |
| ----- | -------- | --------------------- |
| `url` | `string` | The TileJSON endpoint |

`{ kind: "tiles", tiles }` — raw tile URLs, when there is no TileJSON.

| Field     | Type                | Notes                                          |
| --------- | ------------------- | ---------------------------------------------- |
| `tiles`   | `readonly string[]` | `{z}/{x}/{y}` templates                        |
| `minzoom` | `number`            | Below this the service has nothing             |
| `maxzoom` | `number`            | Above this the engine overzooms the last level |

`{ kind: "geojson", land, … }` — **your own geometry as the ground.** No tiles, no network, no
attribution owed, and often genuinely better for a single-country data map.

| Field       | Type                               | Notes                                                                                                                   |
| ----------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `land`      | `MapGeoJson`                       | The landmass. The only required member                                                                                  |
| `water`     | `MapGeoJson`                       | Lakes and sea polygons                                                                                                  |
| `rivers`    | `MapGeoJson`                       | Drawn as lines, not fills                                                                                               |
| `borders`   | `MapGeoJson`                       | Administrative boundaries                                                                                               |
| `places`    | `MapGeoJson`                       | Point features with a `name` and a `rank`; the rank drives a per-zoom thinning ladder                                   |
| `graticule` | `"none" \| "coarse" \| "fine"`     | Lat/long grid. @default `"none"`                                                                                        |
| `outline`   | `"none" \| "hairline" \| "strong"` | The coastline stroke around `land` — the SAME union the layer builders take. @default `"hairline"`                      |
| `ground`    | `"water" \| "page"`                | What sits behind `land`. `"page"` is what makes a floor plan or a schematic not look like an island. @default `"water"` |

### MapLevels — the drill wire

A `choroplethLayer`'s `features` takes either a `MapGeoJson` or this, and this is what makes the layer
drillable.

| Field    | Type                                                        | Notes                                                                                                |
| -------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `levels` | `readonly MapLevel[]`                                       | Coarsest first. `levels[0]` is what loads on mount                                                   |
| `load`   | `(level: string, parentId?: string) => Promise<MapGeoJson>` | Your fetch. `parentId` is the feature that was drilled INTO, in your own `joinOn.feature` vocabulary |

`MapLevel` is `{ key: string; label: string }` — `key` is yours and opaque (`"province"`,
`"tambon"`); `label` is the word the breadcrumb and the announcements use.

`DrillFrame`, handed to `onDrill`, is `{ level: string; parentId?: string; parentLabel?: string }`.
`parentLabel` is captured **at drill time** rather than looked up later: once the child level is
showing, the parent's collection may already have been evicted from the bounded cache, so nothing can
answer "what was this province called" retroactively.

### MapHandle — what `onReady` hands you

The narrow house handle, deliberately **not** the MapLibre instance. Four of its five methods have a
reactive twin on `view`; reach for this only when you genuinely need the imperative form.

| Method            | Signature                                       | The reactive twin |
| ----------------- | ----------------------------------------------- | ----------------- |
| `getCamera()`     | `() => CameraPosition`                          | `view.camera`     |
| `setCamera(move)` | `(move: CameraMove) => void`                    | `view.setCamera`  |
| `fitBounds(move)` | `(move: FitBoundsMove) => void`                 | `view.fitTo`      |
| `queryAt(point)`  | `(point: {x, y}) => readonly RenderedFeature[]` | —                 |
| `redraw()`        | `() => void`                                    | —                 |

`FitBoundsMove` takes `fit` and `intro` — the SAME two unions `MapFitOptions` uses. It took `cover`
and `linear` booleans, which said the identical thing in a second vocabulary.

## Props

`DataMap` renders the canvas, the camera and the chrome. Everything a reader can point at arrives
through `view`. It takes **no second data channel** — no `layers`, no `rows`, no `camera` — and
`pnpm state:check` plus `DataMap.test-d.tsx` hold that line.

| Prop              | Type                                                         | Default                                  | Notes                                                                                                                                                                                                                                                                                          |
| ----------------- | ------------------------------------------------------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `view`            | `UseMapViewResult`                                           | —                                        | **Required.** The one state channel. An optional instance would be a second owner                                                                                                                                                                                                              |
| `source`          | `MapTileSource`                                              | OpenFreeMap TileJSON                     | The ground. See _Choosing a tile source_ — the default has no SLA                                                                                                                                                                                                                              |
| `legend`          | `"stacked" \| "compact" \| "none" \| { layout?, collapse? }` | `"stacked"`                              | **Two independent axes in one prop.** `layout`: `"stacked"` = a labelled row per class · `"compact"` = one ramp strip with its two ends labelled. `collapse`: `"none"` (no toggle) · `"open"` · `"closed"`. A bare string is that layout with no collapse; `{}` is a type error (`AtLeastOne`) |
| `controls`        | `readonly MapControl[]`                                      | `["zoom", "reset", "fitData", "layers"]` | `"zoom" \| "reset" \| "fitData" \| "layers" \| "fullscreen" \| "scale"`. Ours, for design consistency — see _Fixed by design_                                                                                                                                                                  |
| `transport`       | `"bar" \| "none"`                                            | `"bar"`                                  | The time axis's own chrome — play/pause ＋ a scrubber, drawn only when `useMapView({ time })` is configured. `"none"` for a page that builds its own transport                                                                                                                                 |
| `textAlternative` | `"sr-only" \| "visible" \| "responsive" \| "none"`           | `"sr-only"`                              | `"responsive"` is `sr-only` on a mouse and visible on a coarse pointer                                                                                                                                                                                                                         |
| `fallback`        | `"text" \| "none" \| { image, alt }`                         | `"text"`                                 | What renders with no WebGL. A static image is coherent only when YOU supply it                                                                                                                                                                                                                 |
| `gestures`        | `"cooperative" \| "direct"`                                  | `"cooperative"`                          | `"cooperative"` — a wheel scrolls the PAGE unless ⌘/Ctrl is held; `"direct"` — the map takes every gesture. A union, not a boolean: `false` is a second real mode, not an off switch                                                                                                           |
| `attribution`     | `string`                                                     | —                                        | YOUR credit line, for your data. The GROUND's is derived from `source` and is not this prop: a `tilejson`/`tiles` ground always prints OSM/ODbL, a `geojson` one prints nothing. This used to default to the OSM line, so a map drawing the caller's own GeoJSON credited OpenStreetMap for it |
| `labels`          | `MapLabels`                                                  | —                                        | Per-instance copy overrides; wins over `<JenosizeUIProvider labels>`                                                                                                                                                                                                                           |
| `onReady`         | `(handle: MapHandle) => void`                                | —                                        | The narrow house handle — camera, fit, hit test, redraw. Deliberately NOT the MapLibre instance                                                                                                                                                                                                |

> **Why the collapse is not a fourth member of the layout union.** It shipped as one: `legend="compact"`
> rendered the identical column and merely started it collapsed, so a caller who wanted a smaller key on
> a small map got a hidden one. Renaming that member to `"collapsed"` fixed the lie and kept the real
> defect — a layout and a collapse are INDEPENDENT questions, so members of one union can only express a
> subset of the cross product, and **`stacked` + collapsed was unspellable**. The two axes travel as one
> object the way `useTable`'s `paginate` carries a switch and its settings (AGENTS §11).
>
> ```tsx
> <DataMap view={view} legend="compact" />                             // small map, key still readable
> <DataMap view={view} legend={{ layout: "stacked", collapse: "closed" }} />  // the full key, out of the way
> ```

`className` is layout/spacing only and is merged via `cn()`. **Bound the height there** — a map has no
intrinsic size, and a container with no height renders a 0px canvas.

### useMapView(options)

| Prop             | Type                                                  | Notes                                                                                                                                                                 |
| ---------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layers`         | `readonly [MapLayer, ...MapLayer[]]`                  | The layer list, ordered back-to-front. A NON-EMPTY tuple: a map with zero layers is not a thing, and the type says so. Required unless a one-layer shorthand is given |
| `choropleth`     | `MapChoroplethLayerSpec<Row>`                         | **One-layer shorthand** — the spec, un-built and un-wrapped. See below; one of the six replaces `layers`                                                              |
| `points`         | `MapPointsLayerSpec<Row>`                             | One-layer shorthand                                                                                                                                                   |
| `heatmap`        | `MapHeatmapLayerSpec<Row>`                            | One-layer shorthand                                                                                                                                                   |
| `lines`          | `MapLinesLayerSpec<Row>`                              | One-layer shorthand                                                                                                                                                   |
| `areas`          | `MapAreasLayerSpec`                                   | One-layer shorthand                                                                                                                                                   |
| `raster`         | `MapRasterLayerSpec`                                  | One-layer shorthand                                                                                                                                                   |
| `camera`         | `AtLeastOne<MapCameraOptions>`                        | Seed, bounds and framing intent. `{}` is a type error — an empty object is a second spelling of the default                                                           |
| `selection`      | `false \| AtLeastOne<MapSelectionOptions>`            | `false` turns selection off entirely                                                                                                                                  |
| `time`           | `false \| AtLeastOne<MapTimeOptions>`                 | The time axis. The hook holds WHICH frame                                                                                                                             |
| `onDrill`        | `(frames: readonly DrillFrame[]) => void`             | Fired after the drill **settles**, so a caller mirroring into a URL never records a speculative frame                                                                 |
| `onSelect`       | `(refs: readonly MapFeatureRef[]) => void`            | Cross-filter OUT to the page. The highest value-per-line on the whole API                                                                                             |
| `onCameraSettle` | `(camera: CameraPosition, bbox: BoundsTuple) => void` | Viewport cross-filter. Fired on SETTLE, never per frame                                                                                                               |
| `onLayerToggle`  | `(layerId: string, visible: boolean) => void`         | Mirrors what the layers control writes                                                                                                                                |

#### The one-layer shorthand

A map with a single layer paid for the general form twice — a builder call **and** a tuple:

```tsx
// the general form, and the only form once there are two layers
const view = useMapView({ layers: [choroplethLayer({ features, rows, joinOn, scale })] });

// the shorthand — the same layer, the same builder, one nesting level less
const view = useMapView({ choropleth: { features, rows, joinOn, scale } });
```

Everything else on the hook is unchanged: `camera`, `selection`, `time` and every callback sit beside
a shorthand exactly as they sit beside `layers`.

**It is a spelling, not a second channel, and the type is what makes that true.** The six live on
separate overloads, so `{ choropleth, points }` and `{ layers, choropleth }` are both compile errors —
there is no state in which two sources of layers could disagree, and therefore nothing for a dev-warn
to police (a warning for a state the type invented is the AGENTS §4 anti-pattern). Internally the
shorthand calls the very same builder and joins the very same `layers` path one line later, so no
second code path exists to drift.

**Why six overloads rather than one options union.** A generic union target does not infer — the same
wall the six builders exist for. Each overload is a single non-union target, so `(row) => row.baht`
types against your own `Row` here exactly as it does inside `choroplethLayer<Row>()`.

**Two layers is `layers`, deliberately.** At two the ORDER starts carrying meaning (back-to-front is
what keeps a fill under its pins), and an object's keys are the wrong place to state an order.

### useMapViewResult — what the hook returns

| Prop              | Type                                                      | Notes                                                                                                                                      |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `layers`          | `readonly MapLayerState[]`                                | Live per-layer state — **objects, not ids**: a bare string array is an open type, and the object carries what you want anyway              |
| `camera`          | `CameraPosition`                                          | Where the camera is now                                                                                                                    |
| `bbox`            | `BoundsTuple`                                             | `[west, south, east, north]` currently in view                                                                                             |
| `selected`        | `readonly MapFeatureRef[]`                                | Always layer-qualified — with N layers a bare feature id is ambiguous                                                                      |
| `drill`           | `MapDrillState`                                           | `frames`, `level`, `settledDepth`, `canDrillUp`, `loading`                                                                                 |
| `time`            | `MapTimeState \| undefined`                               | Present only when `time` is configured                                                                                                     |
| `status`          | `"loading" \| "ready" \| "unsupported" \| "error"`        | `unsupported` is permanent and offers no retry                                                                                             |
| `setLayerVisible` | `(layerId, visible) => void`                              | What the layers control writes                                                                                                             |
| `setLayerOpacity` | `(layerId, opacity) => void`                              | Four steps, not a number                                                                                                                   |
| `select`          | `(refs) => void`                                          | Also fires `onSelect`                                                                                                                      |
| `clearSelection`  | `() => void`                                              | —                                                                                                                                          |
| `drillInto`       | `(ref) => void`                                           | No-op at the deepest level, rather than pushing a frame nothing can load                                                                   |
| `drillUp`         | `() => void`                                              | Cancels a speculative drill rather than over-shooting past it                                                                              |
| `setFrame`        | `(key) => void`                                           | Stops playback: a scrub is a deliberate act                                                                                                |
| `setPlaying`      | `(playing) => void`                                       | —                                                                                                                                          |
| `setCamera`       | `(move: CameraMove) => void`                              | Honours `prefers-reduced-motion`                                                                                                           |
| `fitTo`           | `(target: MapFitTarget, options?: MapFitOptions) => void` | `"data"` · `{ layerId }` · `{ bounds }` · `{ refs }`. **CONTAINS** and animates by default; `camera.fit`/`camera.intro` do NOT travel here |
| `resetView`       | `() => void`                                              | Puts it BACK: drill trail to its root, layer overrides dropped, camera to the OPENING frame. Not a data fit — see _reset is not fit_       |
| `internal`        | `MapViewInternal`                                         | **Not part of the contract.** The seam `<DataMap>` uses to install the engine; reaching for it is past the line we draw                    |

### MapCameraOptions

| Prop        | Type                             | Notes                                                                                                                                                                                        |
| ----------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `center`    | `LngLatTuple`                    | —                                                                                                                                                                                            |
| `zoom`      | `number`                         | MapLibre's continuous 0–24 scale; a bad value is dev-warned rather than silently clamped                                                                                                     |
| `bounds`    | `BoundsTuple`                    | Frame a box instead of naming a centre                                                                                                                                                       |
| `zoomRange` | `MapZoomRange`                   | `{ min, max }`. One object, because `state:check` compares top-level names                                                                                                                   |
| `fit`       | `"contain" \| "cover" \| "none"` | The OPENING frame's framing, restored by `resetView` — **not** inherited by `fitTo`. `"cover"` fills the canvas and crops; `"none"` leaves the camera where you put it. @default `"contain"` |
| `intro`     | `"instant" \| "fly"`             | How the OPENING frame arrives, and only that one. @default `"instant"`                                                                                                                       |

### MapFitOptions — one fit's options

| Prop    | Type                   | Notes                                                                                                                          |
| ------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `intro` | `"instant" \| "fly"`   | How this ONE move looks. @default `"fly"` — a fit a reader asked for is a move they need to see                                |
| `fit`   | `"contain" \| "cover"` | @default `"contain"`. Does NOT inherit `camera.fit` — see _`reset` is not `fit to data`_. `"none"` is not a member: a fit fits |

### MapSelectionOptions

| Prop       | Type                       | Notes                                                          |
| ---------- | -------------------------- | -------------------------------------------------------------- |
| `mode`     | `"single" \| "multiple"`   | @default `"single"`                                            |
| `selected` | `readonly MapFeatureRef[]` | CONTROLLED selection — a table row hovering a region           |
| `emphasis` | `"outline" \| "isolate"`   | `"isolate"` dims everything not selected. @default `"outline"` |

### MapTimeOptions

| Prop           | Type                                 | Notes                                                                        |
| -------------- | ------------------------------------ | ---------------------------------------------------------------------------- |
| `frames`       | `readonly MapTimeFrame[]`            | `{ key, label }` — **already-formatted** labels. The map never parses a date |
| `defaultFrame` | `string`                             | @default the first frame                                                     |
| `playback`     | `false \| AtLeastOne<{ fps, loop }>` | @default `fps: 2`, `loop: true`                                              |

### MapLayerBase — shared by all six builders

| Prop          | Type                                        | Notes                                                                                                                           |
| ------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `string`                                    | **One string, five jobs**: React key, `feature-state` scope, legend section, a11y section, toggle row. Must be unique           |
| `label`       | `string`                                    | CONTENT, so it is a prop and never a label. Falls back to the kind's own word from the cascade                                  |
| `visible`     | `boolean`                                   | **INITIAL** visibility only — the live value is `view.layers[i].visible`. @default `true`                                       |
| `opacity`     | `"full" \| "strong" \| "medium" \| "faint"` | Four steps, not a `0..1` number: a layer's opacity is a ladder, not a knob. @default `"full"`                                   |
| `interactive` | `boolean`                                   | Hit-testable. @default `true`, and `false` for `raster` — imagery must not swallow clicks aimed at the data drawn on it         |
| `legend`      | `"auto" \| "expanded" \| "none"`            | @default `"auto"`. `"expanded"` pins THIS section to the full labelled rows while the rest of the stack rides the compact strip |

### choroplethLayer()

Polygons coloured by a value, with the drill-down when `features` is a hierarchy.

| Prop            | Type                                           | Notes                                                                                                                                                                                            |
| --------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `features`      | `MapGeoJson \| MapLevels`                      | A static collection, or `{ levels, load }` — the drilling wire. **Nothing in it is administrative**                                                                                              |
| `rows`          | `readonly Row[]`                               | Your own domain objects. Not `Option`s, no `value`/`label`                                                                                                                                       |
| `joinOn`        | `{ feature: string; row: (row) => string }`    | `feature` does double duty: the join key AND, through `promoteId`, the feature id hover and selection address                                                                                    |
| `scale`         | `MapScale<Row>`                                | **Required** — it carries the value accessor. See _Scales_                                                                                                                                       |
| `outline`       | `"none" \| "hairline" \| "strong"`             | @default `"hairline"`                                                                                                                                                                            |
| `labelFeatures` | `"none" \| "all" \| "top"`                     | `"top"` labels only the top class, which is what a real thematic map does at country zoom. @default `"none"`                                                                                     |
| `name`          | `(feature: JoinFeature) => string`             | The region's display name — breadcrumb, accessible table, popup title. @default the `name` property                                                                                              |
| `renderPopup`   | `(feature, rows: readonly Row[]) => ReactNode` | `rows` is PLURAL (a feature may own several) and **empty for an unjoined feature** — a real state that must render                                                                               |
| `renderTooltip` | `(feature, rows: readonly Row[]) => ReactNode` | The HOVER readout's body. Optional in the strongest sense: with none, the map already names the region and prints its formatted value, derived from the same `name` and `scale` the legend reads |
| `onUnmatched`   | `(keys: readonly string[]) => void`            | Which rows matched nothing (`"Buriram"` vs `"Buri Ram"`). Fires from an effect, on CHANGE — `[]` included                                                                                        |
| `frame`         | `(row: Row) => string`                         | The time axis. An accessor, so the library reserves no field name in your rows                                                                                                                   |

### pointsLayer()

| Prop            | Type                                                                      | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `rows`          | `readonly Row[]`                                                          | —                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `key`           | `(row: Row) => string`                                                    | Stable identity, and what makes **live diffing** work: re-pass `rows` and markers MOVE rather than remount                                                                                                                                                                                                                                                                                                                                 |
| `position`      | `(row: Row) => LngLatTuple`                                               | —                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `name`          | `(row: Row) => string`                                                    | What this point is CALLED — the pin's text and its accessible name                                                                                                                                                                                                                                                                                                                                                                         |
| `marker`        | `"dot" \| "ring" \| "pin" \| "teardrop" \| "label" \| "icon" \| "avatar"` | @default `"pin"`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `size`          | `{ value: (row) => number; range?: "sm" \| "md" \| "lg" }`                | Graduated symbols. Radius interpolates on the SQUARE ROOT — a circle's AREA is what the eye reads                                                                                                                                                                                                                                                                                                                                          |
| `tone`          | `MapTone \| ((row) => MapTone)`                                           | The library's own closed colour union. You never name a colour                                                                                                                                                                                                                                                                                                                                                                             |
| `toneLabels`    | `Partial<Record<MapTone, string>>`                                        | **Your word for each tone you paint** — what makes a colour encoding readable. A `tone` function paints as many colours as your data has cases and the map cannot know that red means "closing", so without this the marks appear in NO legend; supply it and the layer gets its own key. Dev-warns when a layer paints more than one tone without it. A single fixed `tone` needs no entry — one colour that never varies encodes nothing |
| `renderMarker`  | `(row: Row) => ReactNode`                                                 | A node you compose. Its presence **forces** `mode: "dom"`                                                                                                                                                                                                                                                                                                                                                                                  |
| `renderPopup`   | `(row: Row) => ReactNode`                                                 | —                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `renderTooltip` | `(row: Row) => ReactNode`                                                 | The HOVER readout's body. With none, the map names the point from `name` and prints its `size` magnitude                                                                                                                                                                                                                                                                                                                                   |
| `cluster`       | `false \| AtLeastOne<MapClusterOptions>`                                  | `{}` is a type error — a switch travels with its settings                                                                                                                                                                                                                                                                                                                                                                                  |
| `mode`          | `"auto" \| "dom" \| "gl"`                                                 | @default `"auto"` — DOM below ~300 rows, WebGL above. See _Scale_                                                                                                                                                                                                                                                                                                                                                                          |
| `frame`         | `(row: Row) => string`                                                    | The time axis                                                                                                                                                                                                                                                                                                                                                                                                                              |

### MapClusterOptions

| Prop         | Type                    | Notes                                                                                                                                                                                                                                        |
| ------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `radius`     | `number`                | The merge distance in CSS pixels — a screen measure whose whole positive range is meaningful. @default 48, 64 on touch                                                                                                                       |
| `maxZoom`    | `number`                | Above this, nothing clusters. @default 14                                                                                                                                                                                                    |
| `sizeBy`     | `"none" \| "count"`     | Three sizes AND three tints by count. @default `"count"` — a cluster of 3 and of 300 must not render identically                                                                                                                             |
| `coincident` | `"stack" \| "spiderfy"` | What happens to pins on the SAME coordinate, which zooming can never separate. `"stack"` leaves them piled and the ones underneath permanently unreachable; `"spiderfy"` fans them onto a short radius with leader lines. @default `"stack"` |

### heatmapLayer()

A density surface. **No `renderPopup`, and the absence is the design**: a heatmap has no features, so
there is nothing for a popup to be about — and its text alternative is a summary for the same reason.

| Prop       | Type                            | Notes                                                                                       |
| ---------- | ------------------------------- | ------------------------------------------------------------------------------------------- |
| `rows`     | `readonly Row[]`                | —                                                                                           |
| `position` | `(row: Row) => LngLatTuple`     | —                                                                                           |
| `weight`   | `(row: Row) => number`          | @default 1 per row                                                                          |
| `radius`   | `"tight" \| "medium" \| "wide"` | Ours, not MapLibre's pixel number, which is zoom-relative. @default `"medium"`              |
| `ramp`     | `readonly string[]`             | @default the house heat ramp — multi-hue, because a density gradient has no swatch to match |
| `frame`    | `(row: Row) => string`          | The time axis                                                                               |

### linesLayer()

| Prop          | Type                                   | Notes                                                                                                                                                                        |
| ------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`        | `readonly Row[]`                       | —                                                                                                                                                                            |
| `key`         | `(row: Row) => string`                 | —                                                                                                                                                                            |
| `path`        | `(row: Row) => readonly LngLatTuple[]` | —                                                                                                                                                                            |
| `name`        | `(row: Row) => string`                 | —                                                                                                                                                                            |
| `tone`        | `MapTone \| ((row) => MapTone)`        | —                                                                                                                                                                            |
| `toneLabels`  | `Partial<Record<MapTone, string>>`     | Your word for each tone this layer paints — see `pointsLayer`. Without it a multi-tone layer appears in no legend                                                            |
| `weight`      | `"hairline" \| "sm" \| "md" \| "lg"`   | @default `"md"`                                                                                                                                                              |
| `texture`     | `"line" \| "dot" \| "dashed"`          | The house rule vocabulary reused **by name**. Not the same paint — a gradient cannot follow a corner, a dash can                                                             |
| `arrows`      | `"none" \| "forward"`                  | Direction, as repeated glyphs along the line. A union beside `texture` and `curve`, the spec's other two decoration axes, which both name their off state. @default `"none"` |
| `curve`       | `"none" \| "arc"`                      | An arc for origin–destination flows                                                                                                                                          |
| `renderPopup` | `(row: Row) => ReactNode`              | —                                                                                                                                                                            |
| `frame`       | `(row: Row) => string`                 | The time axis                                                                                                                                                                |

### areasLayer()

Arbitrary polygons that are **not** a level in a hierarchy and carry **no** value to bin: isochrones,
hand-drawn delivery zones, affected areas, franchise territories, catchment buffers.

| Prop          | Type                                             | Notes                                                         |
| ------------- | ------------------------------------------------ | ------------------------------------------------------------- |
| `features`    | `MapGeoJson`                                     | —                                                             |
| `tone`        | `MapTone \| ((feature: JoinFeature) => MapTone)` | —                                                             |
| `toneLabels`  | `Partial<Record<MapTone, string>>`               | Your word for each tone this layer paints — see `pointsLayer` |
| `fill`        | `"solid" \| "wash" \| "none"`                    | @default `"wash"` — an areas layer is usually ON something    |
| `outline`     | `"none" \| "hairline" \| "strong"`               | @default `"hairline"`                                         |
| `name`        | `(feature: JoinFeature) => string`               | @default the `name` property                                  |
| `renderPopup` | `(feature: JoinFeature) => ReactNode`            | —                                                             |

### rasterLayer()

| Prop          | Type              | Notes                                                                            |
| ------------- | ----------------- | -------------------------------------------------------------------------------- |
| `source`      | `MapRasterSource` | `{ kind: "tilejson" }` · `{ kind: "tiles" }` · `{ kind: "image", url, corners }` |
| `attribution` | `string`          | A raster overlay carries its own credit, printed beside the basemap's            |

## Variants

### Scales — how a row becomes a colour

The accessor lives **inside** the scale, because a categorical map's accessor returns a string and a
sequential map's returns a number. One top-level `value` would be either loose (`number | string`) or
dead in one of the two modes; this makes both illegal states unrepresentable.

| `kind`        | Answers                 | Extra fields                                    | Legend                          |
| ------------- | ----------------------- | ----------------------------------------------- | ------------------------------- |
| `sequential`  | how much?               | `ramp`, `bins`                                  | a ramp of ranges                |
| `steps`       | which band?             | `edges`, `ramp`                                 | the same, with your own edges   |
| `diverging`   | which way, and how far? | `center`, `ramp`, `bins`                        | ranges around a pinned midpoint |
| `categorical` | which one?              | `categories: { value, label, tone?, color? }[]` | a swatch per value              |

The three quantitative kinds also take `aggregate` (`sum` · `mean` · `min` · `max` · `count` — for a
feature that owns several rows), `rate` (`{ per, denominator }` — and the denominator rides into the
legend, or the map lies quietly) and `formatValue`.

#### A category's colour — `color` › `tone` › the palette

The chart family's contract (`ChartSeries.color` overrides `palette[i]`), on the map's engine:

| A category says | It paints                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| nothing         | the palette by POSITION — `brand` · `info` · `success` · `warning` · `error` · `neutral`, then repeats |
| `tone`          | that house tone, already paired for both themes                                                        |
| `color`         | that colour verbatim; it wins over `tone`                                                              |

The index is the category's place in the **declared** list, never among the ones that survived the
join — otherwise a category matching nothing would silently re-colour every category after it. Past
six unspecified categories the palette repeats and `dev-warn` says so; a caller who named a colour
for every one of twelve has done nothing wrong and is not warned.

**`color` takes a RESOLVED colour, and this is the one rule that inverts against the chart family.**
A chart's colour lands in `style={{ color }}` and the browser resolves it, so `token("utility-blue-600")`
is the recommended spelling there. A MapLibre paint property is JSON handed to WebGL: it resolves no
custom property, and its parser (verified against `maplibre-gl` 6.4) understands only hex,
`rgb()`/`rgba()`, `hsl()`/`hsla()` and the CSS named colours. `var()`, `token()`, `oklch()`, `hwb()`
and `color-mix()` are all dropped **silently** — the layer keeps its default, nothing throws and no
gate can see it, which is the whole reason the house palette is generated to hex. So those are
dev-warned, at both places a caller's colour reaches the engine: a `category.color` and a
`scale.ramp` / heatmap `ramp` entry. `CSS.supports` cannot carry that check on its own —
`oklch(…)` passes it in every current browser and still paints nothing here.

**A choropleth of raw counts draws a population map every time.** That is the #1 cartographic
anti-pattern; `rate` is the fix, and a delta belongs on `diverging`, never on a sequential ramp.

### Sizes

`DataMap` has no `size`. A map's size is its container's, and `className` is where you say it.

## States

Three, and conflating them is what produces a bad fallback.

| State           | What renders                                                                                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **server**      | the sized container, the named region, and **the full text alternative** — the projection is a pure function of the layers, so the page has real content before any JS runs |
| **no WebGL2**   | permanent, so no retry is offered. The text alternative is promoted to **visible** with one sentence saying why                                                             |
| **level error** | a card with a retry, because a failed fetch genuinely can succeed on a second try                                                                                           |

Per-layer: `loading` never flashes on a cache hit, and a toggled-off layer is `hidden` in the text
alternative — **not** `sr-only`. The two spellings mean different things.

## Tokens used

Everything is generated into `src/components/data-map/style-colors.generated.ts` by
`pnpm gen:map-style`, from `src/styles/theme.css`, and gated by `pnpm map-style:check`. A MapLibre
style is JSON consumed by WebGL, so it needs a **resolved** colour: `var()` in a paint property does
not throw, it silently fails to parse and the layer paints its default.

- **26 basemap parts** — `bg-primary` (background, label halo, line/point casing), `utility-blue-50`
  (water), `bg-secondary` (land, buildings), `border-strong` (country boundary, `no data` edge),
  `border-primary` / `border-secondary` / `border-tertiary` (the road ladder), six `text-*` label
  ranks, `border-brand` (selected).
- **The data scale** — 5 stops of `utility-brand-{300…700}`, chosen by exhaustive search over every
  5-, 6- and 7-stop subset to maximise **both** the minimum adjacent contrast (1.335) **and** the
  palest class's separation from the page (1.699). The previous six-stop ramp scored 1.075 on the
  second, i.e. its lowest class was indistinguishable from an unpainted polygon.
- **The same ladder in all six semantic hues** (`MAP_SEQUENTIAL_SCALES`), three diverging pairs, a
  five-stop multi-hue heat ramp, three cluster bands (stops of the data scale, so a cluster of 300 and
  a deep region read as the same amount of a lot), and three steps per tone (`soft` · `fill` ·
  `strong`).

The limitation that buys, stated plainly: a consumer who overrides `--color-bg-primary` in their own
CSS changes every component **except** the map, whose values were baked at our build. The alternative
fails silently; this one is documented.

## Accessibility

**A WebGL canvas is opaque to assistive tech, and `axe` passes a labelled `<canvas>`.** So the axe
assertion in `DataMap.test.tsx` is necessary and nowhere near sufficient, and the text alternative is
not polish — it is the only rendering of the data that exists for a screen reader, a search index or a
server.

- `role="region"` ＋ `aria-roledescription="map"`, **never** `role="img"`: an `img` is a single
  indivisible graphic, so a focusable marker inside one is a `nested-interactive` violation.
- Your own `aria-label` **wins outright**. Those three attributes exist only so a caller can say what
  an element is called.
- **One `<section>` per layer**, then a decision by **budget, not by kind**: ≤ 200 rows enumerate (a
  semantic `<table>` for a choropleth, a `<ul>` otherwise); above it, a summary carrying the count and
  the range, the **ten extremes**, and a `<details>` that mounts the rest on demand. `<details>` works
  with no JavaScript, which is what makes the server render real content.
- A heatmap always summarises (no features to enumerate); a raster says it has no data (claiming
  otherwise is a false green); a hidden layer is `hidden`.
- **DOM markers are real tab stops** — that is the whole reason `mode: "dom"` exists as a mode. A
  WebGL circle cannot be one, and `"auto"` makes that trade on the reader's behalf only once the count
  makes focus impractical anyway.
- A live region announces every level change, layer toggle and frame change, because the canvas
  repaints and says nothing.
- Every control clears **44 px on a coarse pointer** (`pointer-coarse:p-3`), and every mark carries a
  transparent 44 px hit pad under its own geometry — the standard separation of mark from target, and
  the only way a 9 px dot is both correct and tappable.
- `prefers-reduced-motion` collapses every camera animation to a jump, and a `fitBounds` to `linear`
  — the arc is precisely what reduced motion objects to.
- The map **opens static**, which is `camera.intro`'s `"instant"` default and the same code path
  reduced motion has always taken. `intro: "fly"` opts back in, and reduced motion still overrides it.
- **The opening frame is computed before the first paint, not after `load`.** A fitted map used to
  open at the engine's own `[0, 0]` zoom 1 — the middle of the Atlantic — and be corrected once the
  style had loaded, so the canvas held a flat sheet of water for ~280ms and then cut to the map. The
  bbox now reaches MapLibre's constructor, which resolves it before anything paints; the fit after
  `load` remains as the refinement for chrome that is only measurable once it has rendered, and for
  data that arrives from a `load` function later.

## `reset` is not `fit to data`

Two camera controls, two different questions — they are not spellings of one verb, and they shipped as
one call (both wired to `fitTo("data")`) until it was found.

| Control               | Asks                         | Does                                                                                                                         |
| --------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `fitData` (crosshair) | _"show me everything drawn"_ | Frames the CURRENT extent — current drill level, current layer toggles — and always **contains**. `view.fitTo("data")`       |
| `reset` (maximize)    | _"put it back"_              | Drill trail to its root ＋ layer overrides dropped ＋ camera to the OPENING frame, `camera.fit` included. `view.resetView()` |

The two coincide for exactly ONE configuration — a `fit: "contain"` map sitting at its root level with
no toggle touched — which is why the duplication survived: on the default demo they look identical. On
every other configuration they diverge, and the sharpest case is `camera: { center, zoom, fit: "none" }`,
where the opening frame is a **literal camera no bbox fit can reproduce**.

Two details `resetView` gets right that a hand-rolled reset would not:

- **The fit is deferred past the unwind.** Both halves run in one event handler, where the projections
  still hold the level being left — so a fit issued beside the unwind frames the district the reader
  just asked to leave, and a root level needing a fetch has no geometry to frame yet. The fit waits
  until every drill machine has settled.
- **The motion is the reader's, not the intro's.** `camera.intro` names how the map OPENS; reading it
  here would make reset a jump cut on every statically-opening map, which is all of them by default.
- **The FRAMING, on the other hand, is the opening frame's — and reset is the only control that
  inherits it.** `fitTo` contains, always: a control called _fit to data_ that returns a cropped view
  is not fitting, and under `camera: { fit: "cover" }` it measurably was not — **25 of 90 markers
  finished entirely outside the frame** on the hero story, because the crosshair was reading
  `camera.fit`. `cover` is a right answer for how a hero OPENS and a wrong one for a control whose
  name promises the whole extent, so the intent now travels by being PASSED (`fitTo("data", { fit })`,
  from the opening frame and from `resetView`) rather than by being read. The reader keeps one control
  that means _show me everything_ and one that means _put it back_, and each does what its name
  says.

Deliberately **not** reset: the **selection** (a cross-filter the page owns — `onSelect` has already
moved a dashboard, and `selection.selected` may be controlled) and the **time frame** (a scrub is a
question about the data, not about the framing).

## Fixed by design (what we deliberately do NOT expose)

- **No `paint` / `layout` / `filter` / `beforeId` / `sourceLayer`, and no `mapStyle`.** The generated
  style IS the product: it is what makes one basemap match your tokens in both themes with no JSON to
  maintain. A raw paint hatch would reopen every colour decision at every call site.
- **No public parts.** See _Anatomy_.
- **MapLibre's own controls are not mounted** — `NavigationControl`, `GeolocateControl`,
  `FullscreenControl`, `ScaleControl`, `AttributionControl`. The reason is **design consistency**: one
  focus ring, one icon set, one token vocabulary — so the CAPABILITY is not refused, only the vendor's
  widget: `controls: ["fullscreen"]` and `controls: ["scale"]` are ours and are drawn by
  `src/components/data-map/controls.tsx` and `scale-bar.tsx`. _(It is **not** that MapLibre's strings
  are unreachable — it ships `MapOptions.locale`, a table of 26 namespaced ids, and we now pass it,
  which is what fixed a Thai app rendering an English cooperative-gesture overlay.)_
- **No bundled geometry.** Zero bytes, and that is what makes the hierarchy walk universal rather than
  working for exactly one country. It is also why the package is small.
- **No image export**, and `preserveDrawingBuffer` stays `false`. It must be decided at construction,
  so every map would pay for a feature used rarely. Deferred, not rejected — a per-map opt-in that
  fails loudly rather than producing a blank PNG is the version worth revisiting.
- **No 3D** — no `fill-extrusion`, terrain, hillshade, globe, `pitch` or `bearing` beyond the camera's
  own. Zero of 38 surveyed business use-cases needed it.
- **No non-Mercator projection.** A consequence: a floor plan is mapped into a small lat/lng box. The
  distortion is negligible (0.0034% across a 0.008° box at 13.74 °N — under 0.04 px on a 1,000 px
  image), but the **aspect** is not: a `Δlng × Δlat` box renders with its height stretched by
  `1 / cos(lat)`, so compute the corners from the image's aspect rather than guessing them.

## Scale — where each strategy stops being the right answer

| Strategy                   | Right from | Right to      | Why it stops                                                                                                                                            |
| -------------------------- | ---------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **DOM markers** (`dom`)    | 1          | ~300 rendered | Each is a positioned React node repositioned per frame; past a few hundred every pan stutters. The ONLY mode where a marker is composable and focusable |
| **WebGL circles** (`gl`)   | ~300       | ~100 000      | No DOM node ⇒ no focus and no React content. The wall is the payload: ~100k points is 10–20 MB of JSON                                                  |
| **Native clustering**      | ~2 000     | ~100 000      | Supercluster inside MapLibre's own worker — no dependency, no main-thread cost, and a true `getClusterExpansionZoom`                                    |
| **Vector tiles / PMTiles** | ~100 000   | —             | Below that, a tile pipeline is a build-and-host commitment that buys nothing                                                                            |

The **rendered** count is what matters, not the supplied one: 15,000 clustered points render ~60
bubbles. `view.layers[i].renderedCount` is that number, and it is what the layers panel prints.

## Known limits

- **A browser holds ~16 WebGL contexts** (Safari fewer). Past the cap the oldest is **silently
  discarded** — the canvas goes blank with no error. A page with many maps must mount them on
  visibility; the showcase does exactly that, and holds ≤ 4 live at a time.
- **Map labels are Noto Sans** (from a hosted SDF atlas) while the app's Latin type is Inter. The
  mismatch is Latin-only: `--font-sans` already falls through to Noto Sans Thai, so Thai map labels
  match a `<Table>` beside them exactly. Thai coverage is verified by decoding the atlas — 87/87
  codepoints and 15/15 combining marks.
- The glyph atlas is a runtime dependency on a free, keyless host with **no SLA**, same caveat as the
  default `source`.

## Do / Don't

- **Do** bound the height in `className`. A map has no intrinsic size, and a 0px container renders a
  0px canvas with no error.
- **Do** give every layer a stable `id` and every points layer a real `key`. One is five jobs; the
  other is what makes a live poll move a marker instead of rebuilding it.
- **Do** set `source` before you ship. The default has no SLA.
- **Don't** paint raw counts. Use `rate`, or you have drawn a population map.
- **Don't** re-bin per frame in a time series. Pass the whole series, or hold `edges` constant.
- **Don't** treat `"no data"` as zero. It is a third outcome and the component keeps all three
  distinguishable in paint, in the legend and in the table.
- **Don't** reach for `view.internal`. It is the engine seam, not an API.
