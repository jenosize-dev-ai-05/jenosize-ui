/**
 * A scale, resolved — **the one place a row's value becomes a colour and a legend row at the same
 * time.**
 *
 * The two have to be computed together or they drift, and a drifted legend is worse than none: the
 * map still looks right and the reader is confidently wrong. So this module takes the join outcomes
 * plus a `MapScale` and returns BOTH, from one pass, and neither the painter nor the legend does any
 * colour arithmetic of its own.
 *
 * Four kinds, and each answers a different question a reader has:
 *
 * | kind | the question | the legend |
 * | ---- | ------------ | ---------- |
 * | `sequential` | how much? | a ramp of ranges |
 * | `steps` | which band? | the same, with the caller's own edges |
 * | `diverging` | which way, and how far? | ranges around a pinned midpoint |
 * | `categorical` | which one? | a swatch per value — never a range |
 *
 * **`no data` is not a fifth kind and is not a class.** It is orthogonal: a feature no row matched has
 * no value to place on any scale, so it is painted with **no fill at all** plus a dashed edge, and it
 * gets its own legend row. Collapsing it into the lowest class is the classic choropleth lie — it
 * reports zero sales in a district where we simply have no branch — and at the pale end of any ramp
 * every candidate grey collides with class 0 anyway (measured 1.014 for `bg-tertiary`).
 */
import { devWarn } from "../../lib/dev-warn";

import { binOf, computeBins, scaleColor } from "./bins";
import { MAP_DIVERGING_SCALES, MAP_SEQUENTIAL_SCALES, MAP_TONE_COLORS } from "./style-colors.generated";

import type { Bin, BinResult } from "./bins";
import type { MapCategory, MapDivergingRamp, MapRamp, MapScale } from "./layers";
import type { MapStyleMode, MapTone } from "./style-colors.generated";

/** One row of a legend section. A discriminated shape, because a range and a category are read
 *  differently and only the range kind formats numbers. */
export type MapLegendEntry =
  | { readonly kind: "range"; readonly id: string; readonly color: string; readonly from: number; readonly to: number; readonly last: boolean }
  | { readonly kind: "category"; readonly id: string; readonly color: string; readonly label: string }
  /** The unjoined swatch — an OUTLINE, because the map paints no fill there either. */
  | { readonly kind: "no-data"; readonly id: string; readonly color: string };

export interface MapScaleResolution {
  /** Join key → the resolved hex the polygon is filled with. A key absent from this map is unjoined
   *  and is deliberately left unpainted. */
  readonly colorByKey: ReadonlyMap<string, string>;
  readonly entries: readonly MapLegendEntry[];
  /** What the classes actually came out as — the legend renders `bins.length`, never a fixed six,
   *  because tie de-duplication makes the count dynamic. `undefined` for a categorical scale. */
  readonly bins?: BinResult;
  /** The denominator's own words, when `rate` is in play — `"per 100,000"`. Carried into the legend
   *  and the popup, or the map lies quietly. */
  readonly rateSuffix?: number;
}

/** What one feature contributes: a number, a category key, or nothing. Produced by the join. */
export type MapScaleDatum = { readonly key: string; readonly value: number } | { readonly key: string; readonly category: string };

/**
 * Dev-only: report a colour **the engine cannot read**, which is the one failure nothing else here
 * can catch.
 *
 * The chart family runs the opposite rule and both are right for their engine. A chart's colour
 * lands in `style={{ color }}`, so the browser resolves it and `token("utility-blue-600")` — i.e.
 * `var(--color-utility-blue-600)` — is the RECOMMENDED spelling there. A MapLibre paint property is
 * JSON handed to WebGL: it resolves no custom property, and its parser (verified against
 * `maplibre-gl` 6.4) understands only hex, `rgb()`/`rgba()`, `hsl()`/`hsla()` and the CSS named
 * colours. Everything else is dropped and the layer keeps its default — no throw, no console entry,
 * nothing a gate can see. That silence is the entire reason `style-colors.generated.ts` resolves the
 * house palette to hex at build time, and a caller's own colour deserves the same guard.
 *
 * `CSS.supports` is not sufficient on its own and is not the primary test: `oklch(…)` passes it in
 * every current browser and still paints nothing here.
 */
const ENGINE_BLIND = /\b(var|oklch|oklab|lab|lch|hwb|color-mix|color)\s*\(/;

export function warnEngineColor(where: string, value: string): void {
  const blind = ENGINE_BLIND.exec(value);
  if (blind) {
    devWarn(
      `<DataMap> ${where} is "${value}". MapLibre paints from JSON, not from CSS: it cannot resolve ` +
        `\`${blind[1]}(…)\` and drops the declaration SILENTLY, so the layer would paint its default. ` +
        `Pass a resolved colour — "#7f56d9", "rgb(127 86 217)", "hsl(258 68% 59%)" or a named colour. ` +
        `(\`token()\` is for the chart family, whose colour is a CSS value.)`
    );
    return;
  }
  /* `CSS` is absent in Node and its `supports` is not guaranteed in jsdom, so probe both. A missing
     probe means no warning, never a false one — the same posture `palette.ts` takes. */
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) {
    devWarn(`<DataMap> ${where} is "${value}", which is not a CSS colour.`);
  }
}

/** Every entry of a caller-supplied ramp, checked once where the ramp is resolved. */
function checkRamp(where: string, colors: readonly string[]): readonly string[] {
  for (const [i, color] of colors.entries()) warnEngineColor(`${where}[${i}]`, color);
  return colors;
}

/** Resolve a `MapRamp` — a house tone name, or the caller's own open list. */
export function rampColors(ramp: MapRamp | undefined, mode: MapStyleMode): readonly string[] {
  if (ramp === undefined) return MAP_SEQUENTIAL_SCALES[mode].brand;
  if (typeof ramp === "string") return MAP_SEQUENTIAL_SCALES[mode][ramp];
  return checkRamp("scale.ramp", ramp);
}

/** Resolve a `MapDivergingRamp`. */
export function divergingColors(ramp: MapDivergingRamp | undefined, mode: MapStyleMode): readonly string[] {
  if (ramp === undefined) return MAP_DIVERGING_SCALES[mode]["error-success"];
  if (typeof ramp === "string") return MAP_DIVERGING_SCALES[mode][ramp];
  return checkRamp("scale.ramp", ramp);
}

/**
 * The order a category with **neither** `tone` nor `color` takes its colour from.
 *
 * The `palette` half of the chart's contract (`ChartSeries.color` overrides `palette[i]`), expressed
 * with what already exists: six distinct hues, each already paired for both themes by
 * `MAP_TONE_COLORS`. No new table and no new token — a categorical ramp that lived in `theme.css`
 * unread is exactly what `chart/palette.ts` deleted, and we do not re-litigate it.
 *
 * `brand` leads because a one-category map should look like the rest of the library; `neutral` is
 * last because a grey category beside coloured ones reads as "other", which is only true by then.
 */
const CATEGORY_TONES: readonly MapTone[] = ["brand", "info", "success", "warning", "error", "neutral"];

/**
 * Dev-only: past the palette's length an unspecified category repeats a colour, and two categories
 * painted the same are not distinguishable on any map.
 *
 * Keyed on the categories that ASKED for a palette colour — a caller who named a `tone` or a `color`
 * for every one of twelve categories has done nothing wrong and must not be warned. Same rule the
 * chart's length warning follows, counted against the same thing.
 */
function warnCategoryCount(categories: readonly MapCategory[]): void {
  const unspecified = categories.filter((c) => c.color === undefined && c.tone === undefined).length;
  if (unspecified <= CATEGORY_TONES.length) return;
  devWarn(
    `<DataMap> ${unspecified} categories carry neither \`tone\` nor \`color\`, but the palette has ` +
      `${CATEGORY_TONES.length} hues — colours repeat from the ${CATEGORY_TONES.length + 1}th, and two regions painted ` +
      `the same colour cannot be told apart. Give the extra categories an explicit \`tone\` or \`color\`.`
  );
}

/**
 * A category's fill — `color` wins, then `tone`, then the palette by position.
 *
 * ONE function, called by both the paint and the legend, so a swatch and the shape it names cannot
 * disagree. That is the same reason `resolveScale` returns both from one pass.
 */
export function categoryColor(category: MapCategory, index: number, mode: MapStyleMode): string {
  if (category.color !== undefined) {
    warnEngineColor(`category "${category.value}"`, category.color);
    return category.color;
  }
  const tone = category.tone ?? CATEGORY_TONES[index % CATEGORY_TONES.length]!;
  return toneFill(tone, mode);
}

/** A tone, as the fill value a WebGL paint property needs. */
export function toneFill(tone: MapTone, mode: MapStyleMode): string {
  return MAP_TONE_COLORS[mode][tone].fill;
}

/** A tone's edge — deliberately a different stop from its fill, so an outlined shape reads as one
 *  thing with an edge rather than as two shapes. */
export function toneStroke(tone: MapTone, mode: MapStyleMode): string {
  return MAP_TONE_COLORS[mode][tone].strong;
}

/** A tone's wash — pale enough that a basemap reads through it. */
export function toneWash(tone: MapTone, mode: MapStyleMode): string {
  return MAP_TONE_COLORS[mode][tone].soft;
}

/**
 * Diverging edges, **symmetric about the centre**.
 *
 * The symmetry is the whole point and it is easy to lose: cut a diverging scale by quantile and the
 * two wings get different widths, so the same magnitude of change paints darker on the busier side
 * and the map says something the data did not. So the span is `max(|min − centre|, |max − centre|)`
 * and both wings step by thirds of it.
 *
 * Seven classes for a seven-stop ramp: three below, one straddling the centre, three above. An even
 * class count would leave no class AT the midpoint, and the reader would have to infer where zero is.
 */
export function divergingBins(values: readonly number[], center: number, stops: number): BinResult {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return { bins: [], requested: stops, collapsed: false };

  let span = 0;
  for (const v of finite) span = Math.max(span, Math.abs(v - center));
  // Every value sits exactly on the centre ⇒ ONE class. Not a ramp of one colour repeated.
  if (span === 0) return { bins: [{ index: 0, min: center, max: center }], requested: stops, collapsed: stops > 1 };

  // `stops` is odd by construction (a diverging ramp has a midpoint); `wings` is how many classes sit
  // on each side of the middle one.
  const wings = Math.max(1, Math.floor((stops - 1) / 2));
  const step = span / (wings + 0.5);
  const edges: number[] = [];
  for (let i = wings; i >= 1; i--) edges.push(center - step * (i - 0.5) - step * 0.5);
  edges.push(center - step * 0.5, center + step * 0.5);
  for (let i = 1; i <= wings; i++) edges.push(center + step * 0.5 + step * i);

  const bins: Bin[] = Array.from(edges.slice(0, -1).entries(), ([i, min]) => ({ index: i, min, max: edges[i + 1] ?? min }));
  return { bins, requested: stops, collapsed: false };
}

/**
 * The whole resolution, in one pass over the data.
 *
 * `hasNoData` is passed in rather than derived here because the JOIN knows it and this module only
 * sees the features that produced a datum — deriving it from an absence would be a second answer to
 * a question already answered, and the two could disagree.
 */
export function resolveScale<Row>(
  scale: MapScale<Row>,
  data: readonly MapScaleDatum[],
  options: { readonly mode: MapStyleMode; readonly hasNoData: boolean; readonly noDataStroke: string }
): MapScaleResolution {
  const { mode, hasNoData, noDataStroke } = options;
  const colorByKey = new Map<string, string>();
  const entries: MapLegendEntry[] = [];

  const noDataEntry: MapLegendEntry = { kind: "no-data", id: "no-data", color: noDataStroke };

  if (scale.kind === "categorical") {
    /* The colour is resolved ONCE per category, by POSITION — `categoryColor` falls back to the
     * palette and a palette is only stable if the index is the category's own place in the list,
     * never its place among the ones that happened to survive the join. */
    const colorOf = new Map<string, string>();
    const byValue = new Map<string, MapCategory>();
    for (const [i, category] of scale.categories.entries()) {
      byValue.set(category.value, category);
      colorOf.set(category.value, categoryColor(category, i, mode));
    }
    warnCategoryCount(scale.categories);

    // Only the categories that are actually PRESENT get a legend row — the same discipline the bins
    // follow. A legend key nobody can find on the map is a key the reader spends time hunting for.
    const present = new Set<string>();
    for (const datum of data) {
      if (!("category" in datum)) continue;
      const category = byValue.get(datum.category);
      if (!category) continue;
      present.add(category.value);
      colorByKey.set(datum.key, colorOf.get(category.value)!);
    }
    for (const category of scale.categories) {
      if (!present.has(category.value)) continue;
      entries.push({ kind: "category", id: `cat-${category.value}`, color: colorOf.get(category.value)!, label: category.label });
    }
    if (hasNoData) entries.push(noDataEntry);
    return { colorByKey, entries };
  }

  const values: number[] = [];
  for (const datum of data) if ("value" in datum) values.push(datum.value);

  const colors =
    scale.kind === "diverging"
      ? divergingColors(scale.ramp, mode)
      : rampColors(scale.kind === "steps" || scale.kind === "sequential" ? scale.ramp : undefined, mode);

  const bins =
    scale.kind === "diverging"
      ? divergingBins(values, scale.center ?? 0, colors.length)
      : computeBins(values, scale.kind === "steps" ? scale.edges : scale.bins, colors.length);

  for (const datum of data) {
    if (!("value" in datum)) continue;
    const index = binOf(bins.bins, datum.value) ?? 0;
    const color = scaleColor(colors, index, bins.bins.length);
    if (color) colorByKey.set(datum.key, color);
  }

  for (const [i, bin] of bins.bins.entries()) {
    entries.push({
      kind: "range",
      id: `bin-${bin.index}`,
      color: scaleColor(colors, i, bins.bins.length) ?? colors[0] ?? "transparent",
      from: bin.min,
      to: bin.max,
      last: i === bins.bins.length - 1,
    });
  }
  if (hasNoData) entries.push(noDataEntry);

  return { colorByKey, entries, bins, rateSuffix: "rate" in scale ? (scale.rate?.per ?? undefined) : undefined };
}

/**
 * `colorByKey` → a MapLibre `match` expression, **grouped by colour**.
 *
 * One branch per FEATURE would be an expression with thousands of arms at a tambon level, which
 * MapLibre parses on every repaint. Grouping by colour makes it one arm per class — five, not 8,378 —
 * and the fallback is `"transparent"`, which is exactly what an unjoined feature must paint.
 */
export function buildFillExpression(colorByKey: ReadonlyMap<string, string>, joinProperty: string): unknown {
  const byColor = new Map<string, string[]>();
  for (const [key, color] of colorByKey) {
    const keys = byColor.get(color);
    if (keys) keys.push(key);
    else byColor.set(color, [key]);
  }

  // No arms at all ⇒ a `match` with none is invalid, and MapLibre reports that through the `error`
  // event and nowhere else. A plain constant is the honest answer for "nothing joined".
  if (byColor.size === 0) return "transparent";

  const expression: unknown[] = ["match", ["get", joinProperty]];
  for (const [color, keys] of byColor) expression.push(keys, color);
  expression.push("transparent");
  return expression;
}
