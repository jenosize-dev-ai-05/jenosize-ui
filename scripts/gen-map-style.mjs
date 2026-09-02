#!/usr/bin/env node
/* The map's colour table, resolved from `src/styles/theme.css`.
 *
 *   pnpm gen:map-style          — regenerate src/components/data-map/style-colors.generated.ts
 *   pnpm map-style:check        — gate it (in FAST; source-only, no build, no browser)
 *
 * ## Why anything here is generated at all
 *
 * Everything else in `src/` is coloured by a Tailwind class over a semantic role. A MapLibre style is
 * a JSON document consumed by WebGL, so it needs a **resolved colour value** — `"#e5e5e5"`, not
 * `bg-secondary` and not `var(--color-border-secondary)`. A `var()` in a paint property does not
 * throw; it simply fails to parse and the layer paints its default, which is the same silent-failure
 * shape `token()` exists to prevent (AGENTS §7).
 *
 * So the values are resolved HERE, at build time, against `theme.css` SOURCE — the option
 * `02-engine-and-style.md` §3 marks preferred. Reading the EMITTED stylesheet at runtime instead
 * would be worse in three ways: `@theme` vars are PRUNED unless `static`, so a role the map uses but
 * no component class uses would not exist (`theme-vars-are-pruned-unless-static`); it needs a DOM
 * read before the style document can be built; and `renderToString` cannot do it at all, which would
 * cost the static fallback.
 *
 * **The limitation that buys, stated plainly:** a consumer who overrides `--color-bg-primary` in
 * their own CSS changes every component EXCEPT the map, whose values were baked at our build. That is
 * a real cost and it is the right trade — the alternative fails silently, and this one is documented.
 *
 * ## What is NOT generated, deliberately
 *
 * The cartography — the layer list, the filters, the zoom curves, the label hierarchy — is
 * hand-maintained in `src/components/data-map/style.ts`. It is design work with a long tail ("that road
 * is too loud at zoom 12") and no natural "done", and none of it can drift from `theme.css`. Only the
 * colour VALUES can, and those are exactly what this file emits and what the gate proves.
 *
 * ## The mapping below IS the design decision
 *
 * **The basemap is deliberately achromatic.** Colour is reserved for DATA: a choropleth's whole job
 * is to say something with hue, and a basemap that also uses hue competes with the one thing the
 * component exists to show. This is why `positron` and `light-gray` — not `liberty` or `bright` — are
 * the standard basemaps under a choropleth.
 *
 * **There are exactly TWO chromatic exceptions: water and vegetation** — the two features a reader
 * identifies BY their colour. Achromatic water does not read as water, it reads as missing land; grey
 * parks read as buildings. Water takes `utility-blue-50`/`-200` and vegetation takes
 * `bg-success-primary`, all declared roles (AGENTS §7 lists the per-hue `utility-*` ramp as semantic)
 * rather than raw ramp stops — `bg-blue-100` would be the forbidden thing.
 *
 * Both are the palest step available on purpose: they have to say "water" and "park" while still
 * losing to a choropleth fill painted on top of them. Everything else — land, buildings, every road
 * class, both boundary ranks and all six label ranks — resolves to a neutral, and `style.test.ts`
 * asserts that channel-by-channel, so a well-meant "let us tint the motorways" fails a gate rather
 * than a review.
 *
 * **Roads differentiate by WIDTH; boundaries differentiate by COLOUR.** `border-strong` — the
 * emphatic edge, and the one role above `border-primary` — belongs to the country boundary, because
 * on a data map an administrative edge must out-read a motorway. Giving a motorway the same weight
 * would put the two in competition at every zoom, and the boundary is the one the reader is using to
 * find their region. So the road ladder is one colour step per class and a real width curve, while
 * the boundary ladder is colour.
 *
 * **One documented deviation from `00-overview.md` §3's proposed mapping:** it suggested
 * `water label → text-brand-secondary`. That is brand purple, which names our BRAND rather than
 * hydrography, and it breaks the achromatic rule for a label nobody navigates by. Water labels take
 * `text-tertiary` and carry the cartographic convention in the FONT instead — italic for
 * hydrography, which is the century-old answer and costs no colour.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import * as prettier from "prettier";

import { ROOT, assertDeclared, makeResolver, ratio, readTheme, toHex } from "./theme-lib.mjs";

const OUT = join(ROOT, "src/components/data-map/style-colors.generated.ts");

/**
 * Cartographic part → house semantic role. The keys are the vocabulary `style.ts` paints with; the
 * values are the only place a role name is written down.
 *
 * Every role goes through `assertDeclared()` below, because a role that `theme.css` no longer
 * declares must FAIL rather than resolve to `null` and emit a style document full of `"#000000"` —
 * the "a gate that matched nothing is broken, not green" rule from `theme-lib.mjs`'s own header.
 */
const PARTS = {
  /* Surfaces */
  background: "bg-primary",
  water: "utility-blue-50",
  waterway: "utility-blue-200",
  greenspace: "bg-success-primary",
  building: "bg-secondary",
  buildingEdge: "border-secondary",
  /** The caller's OWN geometry, when it is the basemap (`source={{ kind: "geojson" }}`) — a plate of
   *  land over the page, with the country boundary as its coastline. Same role as `building`
   *  deliberately: two PARTS may share one role (so do `roadMinor`/`buildingEdge` and
   *  `labelRegion`/`labelPlace`) because the part is the vocabulary `style.ts` paints with and the
   *  role is only its value. Filing a landmass under `building` instead would read as a mistake at
   *  every future edit. */
  land: "bg-secondary",

  /* Lines. One colour step per road class; the HIERARCHY is the width curve in `style.ts`. */
  roadMajor: "border-primary",
  roadMinor: "border-secondary",
  roadPath: "border-tertiary",

  /* Boundaries own the emphatic edge — see the header. */
  boundaryCountry: "border-strong",
  boundaryRegion: "border-primary",

  /* Type. `fg-*` is deliberately absent: every one of these is TEXT, and `text-*` vs `fg-*` are two
   * families that carry the same value in light and DIVERGE in dark (AGENTS §7), so a mis-filed
   * label would look right in one baseline and wrong in the other. */
  labelCountry: "text-primary",
  labelRegion: "text-secondary",
  labelPlace: "text-secondary",
  labelPlaceMinor: "text-tertiary",
  labelRoad: "text-quaternary",
  labelWater: "text-tertiary",

  /** The halo behind every label. `bg-primary` in both modes — white in light, near-black in dark,
   *  which is exactly what a halo has to be: the page, thickened. */
  labelHalo: "bg-primary",

  /* ── the DATA layer's own chrome (the choropleth, not the basemap) ────────── */

  /** Every polygon's edge. Quiet: the FILL is the information, and a strong edge on a tessellation
   *  turns the map into a wireframe. */
  dataStroke: "border-secondary",
  /** Hover. An edge rather than a fill change, because changing the fill would move the polygon to a
   *  different apparent BIN — the one thing a choropleth must never do on a pointer move. */
  dataHoverStroke: "border-strong",
  /** The drilled/selected region. Brand, because this is the one place on the map where the ACTIVE
   *  state is ours to name. */
  dataSelectedStroke: "border-brand",
  /**
   * The `no data` outline — and it is an OUTLINE because there is no fill.
   *
   * `03-drilldown-state.md` §6: "no data" must be distinguishable from a real `0`, and collapsing the
   * two is the classic choropleth lie (it reports zero sales in a district where we simply have no
   * branch). Colour alone cannot carry that here, measured:
   *
   * | candidate fill | vs bin 0, light | vs bin 0, dark |
   * | -------------- | --------------- | -------------- |
   * | `bg-secondary` / `bg-sunken` | 1.03 | 1.23 / 1.44 |
   * | `bg-tertiary`  | **1.014** | 1.04 |
   * | `bg-quaternary`| 1.17 | 1.41 |
   * | **`border-strong` as a dashed EDGE** | **2.40** | **1.87** |
   *
   * At the pale end of any sequential ramp, every grey collides with bin 0 — `bg-tertiary` measured
   * 1.014, which is nothing. A hatch would solve it and needs a sprite `fill-pattern`, which we
   * deliberately do not ship (see `style.ts`).
   *
   * So the distinction is **categorical, not tonal**: an unjoined feature gets **no fill at all** —
   * the basemap shows through, which is semantically exact — plus a dashed outline in the emphatic
   * edge role. Twice the separation of the best grey, and "unfilled" is a state a reader can name.
   * `dashed` is also one of the three textures the house rule vocabulary already owns
   * (`src/lib/rule.ts`), so the legend swatch can draw the same thing in DOM.
   */
  dataNoDataStroke: "border-strong",

  /* ── the DATA layer's own chrome, part 2: the marks a `layers` map draws that a choropleth
   *    never did (`21-layers-design.md` §1.3) ──────────────────────────────────────────────── */

  /**
   * The casing UNDER a route line, and under a WebGL point.
   *
   * A route is drawn over an unknown ground — a pale field, a dark forest, another route — so a
   * single stroke has no guaranteed separation from what is beneath it. The cartographic answer is
   * two strokes: a wider one in the PAGE colour, then the tone on top. Same mechanism as a label's
   * halo, and it takes the same role for the same reason: the page, thickened.
   */
  lineCasing: "bg-primary",
  /** The halo around a WebGL circle in `mode: "gl"`. One role, two marks — see `lineCasing`. */
  pointCasing: "bg-primary",
  /**
   * The KEYLINE outside a cluster bubble's page casing.
   *
   * The casing is `bg-primary`, which is the right answer against a dark ground and no answer at all
   * against a pale one — and with `CLUSTER_BAND_STOPS` now a neutral chrome ladder, band 0 measures
   * **1.09:1** against the page in light. So the fill is not what makes the bubble visible; this is.
   * `border-strong` is the house's emphatic edge, and it is the same role `markers.tsx` gives the DOM
   * bubble as `BUBBLE_EDGE` — one meaning, two renderers, one token.
   */
  clusterEdge: "border-strong",
  /**
   * The count printed inside a cluster bubble.
   *
   * **`text-primary`, and the role choice IS the fix.** This shipped as `fg-white`, on the claim that
   * every cluster fill was a mid-to-deep stop and so always took the on-colour foreground. Because
   * the bubble takes the LAYER's hue, that claim covered six hues in two themes — and failed **22 of
   * those 36 cells**, worst 1.40:1: a white numeral on a near-white bubble.
   *
   * One sentence explains all 22: **`utility-*` stops INVERT between themes and `fg-white` does not.**
   * A stop that is deep in light is pale in dark, so a pairing chosen in one theme is wrong in the
   * other, and nothing catches it — a pixel baseline records what was painted, never whether it could
   * be read.
   *
   * `text-primary` inverts WITH the fill, so one token serves both themes: measured worst case
   * **6.79:1** across all six hues (light 12.3–14.9, dark 6.8–9.9). That is why this is a single role
   * again rather than a per-cell choice — the earlier fix here computed white-or-dark per cell, which
   * worked and was machinery for a problem the right token does not have.
   *
   * A count IS the information — nothing else on the mark says "6.8k" — so `CLUSTER_LABEL_MIN` is
   * WCAG AA for normal text, unqualified, at the 12px the label renders.
   */
  clusterText: "text-primary",
};

/**
 * Tone → hue, for every mark whose colour the CALLER names (`tone: SemanticColor`).
 *
 * The six semantic tones are the library's own closed union (`src/lib/color.ts`); the per-hue
 * `utility-<hue>-<stop>` family is what they resolve to as a VALUE. Two things this mapping must get
 * right, and both are recorded because neither is guessable:
 *
 * 1. **`utility-*` ships six hues — `amber`, `blue`, `brand`, `green`, `neutral`, `red` — and no
 *    others.** `utility-success` / `utility-warning` / `utility-error` do NOT exist; the semantic
 *    tone names map onto the *hue* names here, which is the only place that translation is written
 *    down. A class naming a hue that does not exist paints nothing and no gate can see it, so this
 *    table goes through `assertDeclared()` like everything else.
 * 2. **Three stops per tone, not one.** A `fill` alone cannot draw an area: an `areas` layer needs a
 *    wash the reader can see a basemap through (`soft`), a solid for a pin or a line (`fill`), and an
 *    edge that out-reads its own fill (`strong`). One stop would force the other two to be computed
 *    at runtime by lightening a hex, which is exactly the hand-rolled colour maths the token layer
 *    exists to refuse.
 */
const TONE_HUES = {
  neutral: "neutral",
  brand: "brand",
  success: "green",
  warning: "amber",
  error: "red",
  info: "blue",
};

/** The three stops each tone resolves to. See `TONE_HUES` for why there are three. */
const TONE_STOPS = { soft: 100, fill: 500, strong: 700 };

/**
 * The diverging ramps — `21-layers-design.md`'s `MapDivergingRamp`, three named pairs.
 *
 * A diverging scale is **two sequential ramps meeting at a neutral midpoint**, and the midpoint is
 * the whole point: it says "this is where the change is zero". Painting a delta on a *sequential*
 * ramp is the defect this member exists to fix — `-40%` and `+40%` land in adjacent classes and the
 * map reads as if nothing happened.
 *
 * Seven stops (3 · 1 · 3) rather than six, because a diverging ramp with an even class count has no
 * class AT the midpoint and the reader has to infer where zero sits.
 *
 * The midpoint is `bg-secondary`, not white: at the centre of a diverging scale the colour must read
 * as "measured and neutral" rather than as a hole in the data, and an unfilled polygon is already
 * spoken for — it means `no data` (see `dataNoDataStroke`).
 */
const DIVERGING = {
  "error-success": ["red", "green"],
  "error-brand": ["red", "brand"],
  "warning-brand": ["amber", "brand"],
};

/** The two wings of a diverging ramp, low→mid. Mirrored for the high wing. */
const DIVERGING_STOPS = [700, 500, 300];

/**
 * The heat ramp — the one place the achromatic-basemap rule's mirror image applies.
 *
 * A heatmap is a **density surface**, not a set of classes: there is no legend swatch a reader
 * matches a polygon to, so the single-hue discipline that makes a choropleth readable buys nothing
 * here, and a multi-hue ramp is what makes a density gradient legible at all (a single hue at 40%
 * and at 60% opacity is two shades of the same thing).
 *
 * So this is a real cool→warm sequence, assembled ENTIRELY from declared `utility-*` roles rather
 * than from a hard-coded viridis: blue → brand → amber → red. `heatmap-color` interpolates from
 * fully transparent at density 0, which the style builds — this table is stops 1..5.
 */
const HEAT_STOPS = [
  ["blue", 200],
  ["blue", 500],
  ["brand", 500],
  ["amber", 500],
  ["red", 600],
];

/**
 * The default sequential scale — six stops of `utility-brand-*`.
 *
 * **Why `utility-*` and not the `brand-*` ramp:** AGENTS §7 bans raw ramp stops in
 * `src/components/**`, and the per-hue `utility-<hue>-<stop>` family IS a declared semantic role. So
 * the default satisfies the ban while `scale` stays an OPEN `readonly string[]` for the caller — the
 * `chart-palette-is-an-open-colour-list` precedent. Minting eight new `@theme` roles per hue would be
 * a token layer nobody else would ever reuse.
 *
 * **Why these five stops.** TWO floors have to hold at once, and the shipped six-stop ramp held only
 * one of them. Adjacent classes must be separable from EACH OTHER, and the palest class must be
 * separable from THE PAGE — a class that reads as unpainted is not a class, it is a hole, and the map
 * already spends "unpainted" on `no data` (see `dataNoDataStroke`). The second floor is what
 * `_research/R5-visual-audit.md` §B.2 measured as a defect and what the previous ramp failed:
 *
 * | stops | n | min adjacent | palest vs `bg-primary` |
 * | ----- | - | ------------ | ---------------------- |
 * | 50,100,200,…,700 | 8 | 1.075 | 1.075 |
 * | 50,300,400,500,600,700 *(shipped)* | 6 | 1.335 | **1.075** ← the defect |
 * | 200,300,400,500,600,700 | 6 | 1.263 | 1.345 |
 * | 200,400,500,600,700 | 5 | 1.335 | 1.345 |
 * | **300,400,500,600,700** | **5** | **1.335** | **1.699** |
 *
 * Exhaustive over every 5-, 6- and 7-stop subset ending at `700`, scored on `min(adjacent, floor)`,
 * worse of the two themes. `[300…700]` wins outright: it keeps the best adjacent separation any
 * subset achieves AND buys **58% more separation from the page** than the ramp it replaces.
 *
 * The cost, stated: **five classes rather than six.** Cartographic convention is 5–7 and ColorBrewer
 * and Datawrapper both default to 5, so this is inside the convention rather than a concession — and
 * a sixth class nobody can see was never a sixth class.
 *
 * **The ramp INVERTS per theme, for free.** `utility-brand-300 → -700` is strictly DESCENDING in
 * luminance in light and strictly ASCENDING in dark, so low values are pale on a white page and deep
 * on a black one. That is what a dark-mode choropleth needs and it falls out of the token layer
 * rather than being a second table.
 *
 * The stops are hard-coded rather than re-searched at generation time on purpose: the choice is a
 * DESIGN decision made once with the numbers above, and a generator that silently reshuffled the ramp
 * after a theme retune would change every map's colours with no one deciding. The two floor
 * assertions below are what turn a retune into a failed gate instead.
 */
const DATA_SCALE_STOPS = [300, 400, 500, 600, 700];

/**
 * Which stop of the layer's own hue a cluster bubble is filled with — **ONE stop, not a ladder, and
 * the reason is a measurement rather than a preference.**
 *
 * The bubble used to step through three stops so that tint and diameter encoded the count
 * redundantly. Across the six hues a cluster can actually take, in both themes, **no three-stop
 * combination exists that is both readable and separable**:
 *
 * | ladder | worst label contrast | worst adjacency |
 * | ------ | -------------------- | --------------- |
 * | 400/600/700 (shipped) | **1.40** ✗ | 1.63 ✓ |
 * | any triple from 300–700 | ✗ | — |
 * | 100/200/300 | 4.95 ✓ | **1.00** ✗ |
 * | 50/100/200 | 7.09 ✓ | **1.04** ✗ |
 *
 * Only stops 50–300 clear 4.5 for every hue (400 drops to 3.20, 700 to 1.40), and that pale window is
 * exactly where `amber` and `green` are bunched — the generator already says so about the alternate
 * data ramps. Deep enough to separate is too dark to label; pale enough to label is too flat to
 * separate.
 *
 * So the tint stops encoding the COUNT and encodes IDENTITY: which layer this cluster belongs to,
 * which is the more useful thing to say on a map with two point layers, and the count is already
 * carried twice over — printed on the bubble and in its diameter (`CLUSTER_RADII`).
 *
 * `200` rather than `300`: 7.09 worst-case label contrast against 4.95, and the bubble does not
 * depend on its fill to be visible — `clusterEdge` bounds it (see `CLUSTER_EDGE_MIN`).
 */
const CLUSTER_BAND_STOP = 200;

/** The floor for a cluster's own count against its own bubble. **`TEXT`, not a status threshold:**
 *  the number IS the information — nothing else on the mark says "15" — so WCAG 2.1 AA §1.4.3 for
 *  normal text applies unqualified, at the 12px/600 the bubble actually renders. */
const CLUSTER_LABEL_MIN = 4.5;

/**
 * The floor for the cluster KEYLINE against the page. Set at 2.0; `border-strong` measures **2.58
 * light / 2.53 dark**. This edge is the only thing bounding a band-0 bubble, whose fill is
 * deliberately paler than the page (1.09:1) so the tint ladder has somewhere to start.
 *
 * It does converge with the DARKEST band's own fill — `border-strong` and `utility-neutral-400` are
 * both `#a1a1a1` in light — and that is fine rather than a defect: band 2 clears the page at 2.58 on
 * its fill alone, so the band that loses its keyline is exactly the band that does not need one.
 */
const CLUSTER_EDGE_MIN = 2.0;

/** Below this, two adjacent bins are not separable and the scale is broken. Set under the measured
 *  1.335 so ordinary theme noise does not trip it, and well above the 1.075 the naive ramp scores. */
const MIN_ADJACENT_CONTRAST = 1.25;

/** Below this, the palest class is indistinguishable from an unpainted polygon — which the map
 *  already spends on `no data`. Set under the measured 1.699 and above the 1.345 of every runner-up,
 *  so the winning subset is the only one that passes. */
const MIN_PAGE_CONTRAST = 1.5;

/**
 * The same two floors, for the FIVE alternate hues a caller may pick with `scale.ramp`.
 *
 * Softer, and the reason is measured rather than lenient: the same exhaustive search run per hue
 * says **amber's best possible 5-stop adjacency is 1.190** and green's is 1.246 — no subset of the
 * eight available stops reaches 1.25, because those two ramps are bunched at their pale ends in a way
 * the brand ramp is not. A gate set where the data cannot reach it is a gate that gets deleted, so it
 * is set where the worst hue actually lands, and the number that matters — the DEFAULT scale, which
 * is what a choropleth paints unless someone says otherwise — keeps the strict pair above.
 *
 * `[300, 400, 500, 600, 700]` is the winning subset for four of the six hues and within 0.05 of the
 * winner for the other two, so ONE stop set serves all six and the ramps stay visibly related.
 */
const MIN_ALT_ADJACENT_CONTRAST = 1.15;
const MIN_ALT_PAGE_CONTRAST = 1.35;

const MODES = ["light", "dark"];

function build() {
  const theme = readTheme();
  const { resolve } = makeResolver(theme);

  // Fail loudly on a retired role rather than emitting a document of black.
  assertDeclared(Object.values(PARTS), "map style roles");

  const scaleRoles = DATA_SCALE_STOPS.map((stop) => `utility-brand-${stop}`);
  assertDeclared(scaleRoles, "map data scale");

  /* The cluster fill reaches one stop per hue, and that stop is NOT in the data scale — it is paler
   * than any of them, for the reason `CLUSTER_BAND_STOP` records. So it needs its own assertion: a
   * `utility-<hue>-200` that does not exist resolves to nothing and paints a black bubble. */
  assertDeclared(
    Object.values(TONE_HUES).map((hue) => `utility-${hue}-${CLUSTER_BAND_STOP}`),
    "map cluster fills"
  );

  /* Every hue named by a tone, a diverging wing or the heat ramp. Asserted together, because the
   * failure they share is the one no gate downstream can see: `utility-success` looks like a role
   * and does not exist, so a class or a value naming it resolves to nothing and the mark paints
   * DEFAULT — a black fill, or no fill at all, with no error anywhere. */
  const toneRoles = Object.values(TONE_HUES).flatMap((hue) => Object.values(TONE_STOPS).map((stop) => `utility-${hue}-${stop}`));
  const divergingRoles = Object.values(DIVERGING).flatMap(([low, high]) =>
    DIVERGING_STOPS.flatMap((stop) => [`utility-${low}-${stop}`, `utility-${high}-${stop}`])
  );
  const heatRoles = HEAT_STOPS.map(([hue, stop]) => `utility-${hue}-${stop}`);
  assertDeclared([...toneRoles, ...divergingRoles, ...heatRoles, "bg-secondary"], "map mark colours");

  const table = {};
  const scale = {};
  const sequential = {};
  const tones = {};
  const diverging = {};
  const heat = {};
  const clusterLadder = {};
  for (const mode of MODES) {
    table[mode] = {};
    for (const [part, role] of Object.entries(PARTS)) {
      const rgb = resolve(role, mode);
      if (!rgb) {
        console.error(`✖ map style: could not resolve --color-${role} in ${mode}`);
        process.exit(1);
      }
      table[mode][part] = toHex(rgb);
    }

    const ramp = scaleRoles.map((role) => resolve(role, mode));
    scale[mode] = ramp.map((rgb) => toHex(rgb));

    /* Two properties of a sequential scale that must hold, asserted rather than assumed — a ramp
     * that lost either would still LOOK like a scale and would be unreadable as one. */
    for (const [i, rgb] of ramp.entries()) {
      if (i === 0) continue;
      const adjacent = ratio(rgb, ramp[i - 1]);
      if (adjacent < MIN_ADJACENT_CONTRAST) {
        console.error(
          `✖ map data scale: ${scaleRoles[i - 1]} → ${scaleRoles[i]} in ${mode} measures ${adjacent.toFixed(3)}, ` +
            `below the ${MIN_ADJACENT_CONTRAST} floor — two bins a reader cannot separate.`
        );
        console.error("  Re-run the subset search in this file's header and pick new stops.");
        process.exit(1);
      }
    }

    // Strictly monotonic in luminance, in EITHER direction: descending in light, ascending in dark.
    // A non-monotonic ramp means a higher value can paint lighter than a lower one.
    const luminances = ramp.map((rgb) => 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b));
    const descending = luminances.every((l, i) => i === 0 || l < luminances[i - 1]);
    const ascending = luminances.every((l, i) => i === 0 || l > luminances[i - 1]);
    if (!descending && !ascending) {
      console.error(`✖ map data scale: not monotonic in ${mode} — a higher bin would paint lighter than a lower one.`);
      process.exit(1);
    }

    /* The second floor, and the one the shipped ramp failed. See the header table: at 1.075 the
     * palest class is the page, so a reader cannot tell "lowest bin" from "not painted" — and the
     * map already spends "not painted" on `no data`. */
    const pageContrast = ratio(ramp[0], resolve("bg-primary", mode));
    if (pageContrast < MIN_PAGE_CONTRAST) {
      console.error(
        `✖ map data scale: ${scaleRoles[0]} against bg-primary in ${mode} measures ${pageContrast.toFixed(3)}, ` +
          `below the ${MIN_PAGE_CONTRAST} floor — the lowest class would read as an UNPAINTED polygon, which the map already spends on "no data".`
      );
      process.exit(1);
    }

    /* ── the mark colours ────────────────────────────────────────────────────── */

    tones[mode] = {};
    for (const [tone, hue] of Object.entries(TONE_HUES)) {
      tones[mode][tone] = Object.fromEntries(Object.entries(TONE_STOPS).map(([step, stop]) => [step, toHex(resolve(`utility-${hue}-${stop}`, mode))]));
    }

    diverging[mode] = {};
    for (const [name, [low, high]] of Object.entries(DIVERGING)) {
      diverging[mode][name] = [
        ...DIVERGING_STOPS.map((stop) => toHex(resolve(`utility-${low}-${stop}`, mode))),
        toHex(resolve("bg-secondary", mode)),
        // Mirrored, so the two wings are the same distance from the midpoint. A ramp whose halves
        // step differently makes the same magnitude of change look bigger on one side.
        ...[...DIVERGING_STOPS].reverse().map((stop) => toHex(resolve(`utility-${high}-${stop}`, mode))),
      ];
    }

    heat[mode] = HEAT_STOPS.map(([hue, stop]) => toHex(resolve(`utility-${hue}-${stop}`, mode)));

    /* ── the cluster fill: one per hue, per mode, held to the label floor ──────────────────────────
     *
     * Asserted rather than assumed, per hue and per mode, because the pairing that broke did so in
     * exactly one theme and for only some hues — `amber` and `green` are the tight pair here, and a
     * single spot-check on `brand` would have passed. */
    clusterLadder[mode] = {};
    const clusterLabel = resolve(PARTS.clusterText, mode);
    for (const [tone, hue] of Object.entries(TONE_HUES)) {
      const rgb = resolve(`utility-${hue}-${CLUSTER_BAND_STOP}`, mode);
      const label = ratio(rgb, clusterLabel);
      if (label < CLUSTER_LABEL_MIN) {
        console.error(
          `✖ map cluster fill for tone "${tone}" (utility-${hue}-${CLUSTER_BAND_STOP}) in ${mode}: its count measures ` +
            `${label.toFixed(2)}:1 against \`${PARTS.clusterText}\`, below the ${CLUSTER_LABEL_MIN} floor. A count IS the ` +
            `information on the mark, so pick a different stop rather than lowering the floor — and check every hue, ` +
            `not just brand: amber and green are the tight pair.`
        );
        process.exit(1);
      }
      clusterLadder[mode][tone] = { fill: toHex(rgb), text: toHex(clusterLabel) };
    }

    /* The bubble is visible because of its EDGE, not its fill — band 0 is deliberately paler than
     * the page it sits on. That makes the keyline load-bearing, so it is measured rather than
     * assumed; `CLUSTER_EDGE_MIN` is what stops a future retune quietly erasing the mark. */
    const edge = ratio(resolve(PARTS.clusterEdge, mode), resolve("bg-primary", mode));
    if (edge < CLUSTER_EDGE_MIN) {
      console.error(
        `✖ map cluster keyline in ${mode}: \`${PARTS.clusterEdge}\` measures ${edge.toFixed(2)}:1 against the page, ` +
          `below the ${CLUSTER_EDGE_MIN} floor — and the palest band is BELOW the page, so nothing else bounds the mark.`
      );
      process.exit(1);
    }

    /* The alternate sequential ramps — one per semantic tone, the SAME stop set, so `ramp: "error"`
     * is visibly the same ladder in a different hue rather than a second design. Floored on the
     * softer pair; see `MIN_ALT_ADJACENT_CONTRAST` for why the numbers differ. */
    sequential[mode] = {};
    for (const [tone, hue] of Object.entries(TONE_HUES)) {
      const ramp = DATA_SCALE_STOPS.map((stop) => resolve(`utility-${hue}-${stop}`, mode));
      sequential[mode][tone] = ramp.map((rgb) => toHex(rgb));
      if (tone === "brand") continue; // already held to the strict pair above
      for (const [i, rgb] of ramp.entries()) {
        if (i === 0) continue;
        const adjacent = ratio(rgb, ramp[i - 1]);
        if (adjacent < MIN_ALT_ADJACENT_CONTRAST) {
          console.error(
            `✖ map ${tone} scale: stop ${DATA_SCALE_STOPS[i - 1]} → ${DATA_SCALE_STOPS[i]} in ${mode} measures ${adjacent.toFixed(3)}, ` +
              `below the ${MIN_ALT_ADJACENT_CONTRAST} floor — two bins a reader cannot separate.`
          );
          process.exit(1);
        }
      }
      const pageContrast = ratio(ramp[0], resolve("bg-primary", mode));
      if (pageContrast < MIN_ALT_PAGE_CONTRAST) {
        console.error(
          `✖ map ${tone} scale: its palest stop against bg-primary in ${mode} measures ${pageContrast.toFixed(3)}, ` +
            `below the ${MIN_ALT_PAGE_CONTRAST} floor — the lowest class would read as an UNPAINTED polygon.`
        );
        process.exit(1);
      }
    }
  }
  return { table, scale, sequential, tones, diverging, heat, clusterLadder };
}

/** sRGB → linear, for the luminance monotonicity check. Local rather than imported: `theme-lib`'s
 *  `luminance()` takes an rgb object and is the same maths, but re-deriving one channel here keeps
 *  the assertion readable beside the thing it asserts. */
const lin = (c) => {
  const s = c / 255;
  return s <= 0.039_28 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

function emit({ table, scale, sequential, tones, diverging, heat, clusterLadder }) {
  const parts = Object.keys(PARTS);
  const lines = [
    "/* GENERATED by scripts/gen-map-style.mjs from src/styles/theme.css — do NOT edit by hand.",
    " * Run `pnpm gen:map-style` to regenerate; `pnpm map-style:check` gates it.",
    " *",
    " * A MapLibre style is JSON consumed by WebGL, so it needs a RESOLVED colour — a `var()` in a",
    " * paint property does not throw, it silently fails to parse and the layer paints its default.",
    " * The cartography itself (layers, filters, zoom curves) is hand-maintained in `./style.ts`;",
    " * only these values can drift from `theme.css`, which is why only these are generated.",
    " *",
    " * The part → role mapping, and the reasoning behind it (why the basemap is achromatic, why",
    " * water is the one exception, why boundaries own `border-strong` and roads own the width",
    ` * curve), lives in the generator's header. ${parts.length} parts × ${MODES.length} modes.`,
    " */",
    "",
    "/** A cartographic part of the basemap. Closed, because `style.ts` paints exactly these. */",
    `export type MapStylePart =${parts.map((p) => `\n  | "${p}"`).join("")};`,
    "",
    "/** Which theme a style document was generated for. */",
    'export type MapStyleMode = "light" | "dark";',
    "",
    "/** Resolved hex per part, per mode. */",
    "export const MAP_STYLE_COLORS: Record<MapStyleMode, Record<MapStylePart, string>> = {",
  ];
  for (const mode of MODES) {
    lines.push(`  ${mode}: {`);
    for (const part of parts) lines.push(`    ${part}: "${table[mode][part]}",`);
    lines.push("  },");
  }
  lines.push("};", "");
  lines.push(
    "/**",
    " * The default sequential scale for a choropleth fill, per mode. An OPEN list at the API",
    " * (`MapScale`'s `ramp`) — this is only the default.",
    " *",
    ` * ${DATA_SCALE_STOPS.length} stops of \`utility-brand-*\` (${DATA_SCALE_STOPS.join(", ")}), chosen by exhaustive search to maximise BOTH`,
    " * the minimum adjacent contrast and the palest class's separation from the page, in both themes;",
    " * the generator asserts both floors and the monotonicity, so a theme retune that broke any of the",
    " * three fails `pnpm map-style:check`. It INVERTS per mode — pale→deep in light, deep→bright in",
    " * dark — which falls out of the token layer rather than being a second table.",
    " */",
    "export const MAP_DATA_SCALE: Record<MapStyleMode, readonly string[]> = {"
  );
  for (const mode of MODES) lines.push(`  ${mode}: ${JSON.stringify(scale[mode])},`);
  lines.push("};", "");

  lines.push(
    "/**",
    ' * The same ladder in every semantic hue — what `scale.ramp: "error"` resolves to.',
    " *",
    " * `MAP_DATA_SCALE` above is this table's `brand` row; it keeps its own name because it is the",
    " * DEFAULT and is held to a stricter contrast pair than the alternates (see the generator).",
    " * One stop set across all six, so the ramps read as one design in six hues.",
    " */",
    "export const MAP_SEQUENTIAL_SCALES: Record<MapStyleMode, Record<MapTone, readonly string[]>> = {"
  );
  for (const mode of MODES) {
    lines.push(`  ${mode}: {`);
    for (const tone of Object.keys(TONE_HUES)) lines.push(`    ${tone}: ${JSON.stringify(sequential[mode][tone])},`);
    lines.push("  },");
  }
  lines.push("};", "");

  lines.push(
    "/**",
    " * A cluster bubble's fill, per HUE per mode, with the label colour its own fill can be read against.",
    " *",
    " * The hue is the LAYER's: `paint.ts` picks it from the dominant `tone` of the layer's points, so a",
    ' * `tone: () => "warning"` layer gets amber clusters over a purple choropleth. That also settles what',
    " * a cluster is NOT — it is not a stop of the choropleth's ramp, because a count of marks and a value",
    " * per region are different quantities, and one ramp across both teaches a reader that a pin's colour",
    " * means what a polygon's colour means.",
    " *",
    " * **ONE fill, not a three-step ladder.** A single `fg-white` shipped here and failed 22 of the 36",
    " * hue × band × mode cells it covered — worst 1.40:1 — because `utility-*` inverts between themes and",
    " * white does not. Re-tuning it exhaustively also showed no three-stop ladder is both readable and",
    " * separable across six hues in two themes (see the generator's `CLUSTER_BAND_STOP`), so the tint now",
    " * encodes IDENTITY and the diameter encodes the count.",
    " *",
    ` * \`text\` is \`text-primary\`, which INVERTS with the fill — one token, both themes, worst case 6.79:1.`,
    ` * Every cell is held to ${CLUSTER_LABEL_MIN}:1: WCAG AA for normal text, because the count IS the information.`,
    " */",
    "export interface MapClusterFill {",
    "  readonly fill: string;",
    "  readonly text: string;",
    "}",
    "",
    "export const MAP_CLUSTER_FILLS: Record<MapStyleMode, Record<MapTone, MapClusterFill>> = {"
  );
  for (const mode of MODES) {
    lines.push(`  ${mode}: {`);
    for (const tone of Object.keys(TONE_HUES)) lines.push(`    ${tone}: ${JSON.stringify(clusterLadder[mode][tone])},`);
    lines.push("  },");
  }
  lines.push("};", "");

  lines.push(
    "/** The library's six semantic tones, as VALUES — what a caller's `tone: SemanticColor` resolves to.",
    " *  `soft` is a wash you can see a basemap through, `fill` a solid mark, `strong` an edge that",
    " *  out-reads its own fill. See the generator's `TONE_HUES` for the tone→hue translation, which is",
    " *  the one place it is written down. */",
    'export type MapToneStep = "soft" | "fill" | "strong";',
    "",
    "export const MAP_TONE_COLORS: Record<MapStyleMode, Record<MapTone, Record<MapToneStep, string>>> = {"
  );
  for (const mode of MODES) {
    lines.push(`  ${mode}: {`);
    for (const tone of Object.keys(TONE_HUES)) {
      const steps = Object.keys(TONE_STOPS).map((step) => `${step}: "${tones[mode][tone][step]}"`);
      lines.push(`    ${tone}: { ${steps.join(", ")} },`);
    }
    lines.push("  },");
  }
  lines.push("};", "");

  lines.push(
    "/** The library's semantic tone union, re-declared here rather than imported: this module is",
    " *  GENERATED and is imported by `style.ts`, which the SERVER build compiles — a runtime import of",
    " *  `src/lib/color.ts` (a table of Tailwind class strings) would drag the whole colour system into a",
    " *  map-only chunk for one type. Structurally identical to `SemanticColor` by construction, and",
    " *  `style.test.ts` asserts the two never diverge. */",
    `export type MapTone =${Object.keys(TONE_HUES)
      .map((t) => `\n  | "${t}"`)
      .join("")};`,
    "",
    "/** The three diverging ramps, seven stops each (3 · midpoint · 3). A delta painted on a",
    " *  SEQUENTIAL ramp is unreadable — this is the member that fixes it. */",
    `export type MapDivergingRampName =${Object.keys(DIVERGING)
      .map((n) => `\n  | "${n}"`)
      .join("")};`,
    "",
    "export const MAP_DIVERGING_SCALES: Record<MapStyleMode, Record<MapDivergingRampName, readonly string[]>> = {"
  );
  for (const mode of MODES) {
    lines.push(`  ${mode}: {`);
    for (const name of Object.keys(DIVERGING)) lines.push(`    "${name}": ${JSON.stringify(diverging[mode][name])},`);
    lines.push("  },");
  }
  lines.push("};", "");

  lines.push(
    "/** The heat ramp — stops 1..5 of `heatmap-color`. Stop 0 is fully transparent and is built by",
    " *  `style.ts`, because a density of zero must show the ground rather than the ramp's low end.",
    " *  Multi-hue on purpose: a density surface has no swatch to match, so the single-hue discipline",
    " *  that makes a choropleth readable buys nothing and costs legibility. */",
    "export const MAP_HEAT_SCALE: Record<MapStyleMode, readonly string[]> = {"
  );
  for (const mode of MODES) lines.push(`  ${mode}: ${JSON.stringify(heat[mode])},`);
  lines.push("};", "");

  return lines.join("\n");
}

/* Format with the repo's own prettier config BEFORE comparing or writing — the rule
 * `gen-map-fixture.mjs` and `gen-icons.mjs` already follow, and this generator was the one that
 * missed it. Without it the two gates CONTRADICT each other and neither is wrong: `JSON.stringify`
 * emits `["#a","#b"]` for the data scale while prettier wants `["#a", "#b"]`, so `format:check`
 * reports a freshly generated file as hand-edited, and `pnpm format` then makes `map-style:check`
 * report the same file as stale against theme.css. Formatting here is the only state both accept. */
const prettierConfig = await prettier.resolveConfig(join(ROOT, "package.json"));
const next = await prettier.format(emit(build()), { ...prettierConfig, filepath: OUT });
const check = process.argv.includes("--check");

if (check) {
  let current = "";
  try {
    current = readFileSync(OUT, "utf8");
  } catch {
    console.error("✖ src/components/data-map/style-colors.generated.ts is missing. Run `pnpm gen:map-style`.");
    process.exit(1);
  }
  if (current !== next) {
    console.error("✖ map style colours are out of date with src/styles/theme.css.");
    console.error("  Run `pnpm gen:map-style` and commit the result.");
    process.exit(1);
  }
  console.log(
    `✓ map style colours OK — ${Object.keys(PARTS).length} parts × ${MODES.length} modes ＋ a ${DATA_SCALE_STOPS.length}-stop data scale, fresh against theme.css`
  );
} else {
  writeFileSync(OUT, next);
  console.log(
    `✓ wrote src/components/data-map/style-colors.generated.ts — ${Object.keys(PARTS).length} parts × ${MODES.length} modes ＋ a ${DATA_SCALE_STOPS.length}-stop data scale`
  );
}
