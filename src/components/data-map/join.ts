/**
 * The join — `features` × `rows` — and the distinction that makes a choropleth honest.
 *
 * **`0` is not "no data".** Three outcomes, and all three must be distinguishable in paint, in the
 * legend AND in the text alternative:
 *
 * | case | paint | legend | text alternative |
 * | ---- | ----- | ------ | ---------------- |
 * | joined, value in a class | the class colour | counted | the value |
 * | joined, value `0` | **class 0's colour** | counted | `0` |
 * | **no matching row** | **no fill ＋ a dashed edge** | its own swatch | "no data" |
 *
 * Collapsing the third into the second is the classic choropleth lie: it reports zero sales in a
 * district where we simply have no branch. Why the third is an EDGE rather than a grey fill is
 * measured in `scripts/gen-map-style.mjs` — at the pale end of any sequential ramp every grey
 * collides with class 0 (`bg-tertiary` measured **1.014** against it, which is nothing).
 *
 * ## What changed when the map grew layers
 *
 * Two things, and both were silent defects rather than new features.
 *
 * 1. **A feature may own SEVERAL rows.** Postal-code rows against tambon polygons is the ordinary
 *    Thai case, and the previous join dev-warned on the duplicate and kept the LAST one — a number
 *    that is nobody's total. `rows` is plural now and `aggregate` says how they combine.
 * 2. **A measure may be a CATEGORY.** "Winning party" has no number, so the outcome carries a
 *    `measure` union rather than a `value`, and a categorical map is not a quantitative map with a
 *    string wedged into it.
 */
import { devWarn } from "../../lib/dev-warn";

import type { RenderedFeature } from "./engine-types";
import type { MapAggregate, MapScale } from "./layers";

/** A GeoJSON feature, as far as the join needs to care. */
export interface JoinFeature {
  readonly id?: string | number;
  readonly properties?: Readonly<Record<string, unknown>> | null;
}

/**
 * What a feature measures.
 *
 * A three-member union rather than an optional `value`, because "no data" is a real answer that the
 * paint, the legend and the accessible table each render differently — and an `undefined` cannot be
 * told apart from a field somebody forgot to set.
 */
export type JoinMeasure =
  { readonly kind: "value"; readonly value: number } | { readonly kind: "category"; readonly category: string } | { readonly kind: "none" };

export interface JoinOutcome<Row> {
  readonly key: string;
  /** Every row that matched this feature, in `rows` order. Empty iff the measure is `none`. */
  readonly rows: readonly Row[];
  readonly measure: JoinMeasure;
}

export interface JoinDiagnostics {
  /** Rows whose key matches no feature — usually a code-vintage mismatch. Tambon codes change with
   *  the year, and this is the single most common TH data defect. */
  readonly unmatchedRowCount: number;
  /** All of them, so `onUnmatched` can name every one; the WARNING prints only the first few.
   *
   *  **This is a VALUE, not a callback, and that is the fix for a hard crash.** `joinRows` is called
   *  from `useMapView`'s projection memo — i.e. during render — so a callback invoked from here is a
   *  side effect in the render phase. The documented usage is `onUnmatched: setUnmatched`, and the
   *  keys are a fresh array every join, so that setState never converged: React counted the renders
   *  and threw *"Too many re-renders"*. The join reports; the hook's effect fires. */
  readonly unmatchedRowKeys: readonly string[];
  /** Duplicate feature keys: `promoteId` makes them the feature ID too, so hover lights two shapes
   *  at once. */
  readonly duplicateFeatureKeys: readonly string[];
  /** Features missing the join property entirely — they can never join, and the property name is
   *  usually just misspelled. */
  readonly featuresMissingKey: number;
  /** True when at least one feature is unjoined ⇒ the legend owes a `no data` swatch. */
  readonly hasNoData: boolean;
}

export interface JoinResult<Row> {
  /** One entry per feature, in feature order. */
  readonly outcomes: readonly JoinOutcome<Row>[];
  readonly byKey: ReadonlyMap<string, JoinOutcome<Row>>;
  readonly diagnostics: JoinDiagnostics;
}

/**
 * Read a feature's join key.
 *
 * `joinOn.feature` does **double duty**: it is the join key AND — through the source's `promoteId` —
 * the MapLibre feature id that `feature-state` addresses. Both failures of that property are silent
 * (an absent one paints as "no data" forever, a non-unique one makes hover light two shapes), which
 * is why both get a dev-warn below.
 */
export function featureKey(feature: JoinFeature, property: string): string | undefined {
  const raw = feature.properties?.[property];
  if (raw === undefined || raw === null) return undefined;
  // Stringified because `promoteId` values are admin codes in some datasets and integers in others,
  // and one type downstream means a join key is never coerced at a call site.
  return String(raw);
}

/** The same read, for a feature that came back from the engine's hit test. */
export function renderedFeatureKey(feature: RenderedFeature, property: string): string | undefined {
  const fromProperties = feature.properties[property];
  if (fromProperties !== undefined && fromProperties !== null) return String(fromProperties);
  // `promoteId` means the engine's own `id` IS the join key, so a feature whose properties were
  // trimmed by the tiler still resolves.
  return feature.id;
}

/**
 * Combine several rows' numbers into one.
 *
 * `count` deliberately ignores the accessor: it answers "how many rows landed here", which is a
 * question about the JOIN rather than about the values, and it is the reducer a caller reaches for
 * when the rows are incidents rather than amounts.
 */
function reduce(numbers: readonly number[], how: MapAggregate): number {
  if (how === "count") return numbers.length;
  if (numbers.length === 0) return 0;
  switch (how) {
    case "sum": {
      return numbers.reduce((a, b) => a + b, 0);
    }
    case "mean": {
      return numbers.reduce((a, b) => a + b, 0) / numbers.length;
    }
    case "min": {
      return Math.min(...numbers);
    }
    case "max": {
      return Math.max(...numbers);
    }
  }
}

export interface JoinOptions<Row> {
  readonly joinOn: { readonly feature: string; readonly row: (row: Row) => string };
  readonly scale: MapScale<Row>;
  /**
   * Whether unmatched ROWS are worth warning about.
   *
   * **False for a drill-down, and that is not a cop-out.** `rows` is ONE flat set covering every
   * level, so at any given level most rows belong to a different one — a two-level map of six regions
   * and 77 provinces has 77 "unmatched" rows while showing the regions. Warning there fires on every
   * correct multi-level usage, and a warning that cries wolf is worse than none: the next real one
   * gets ignored.
   *
   * The caller's `onUnmatched` is NOT gated on this — the gate is about a console message nobody
   * asked for. It is also not called from here: `joinRows` runs inside a render-phase memo, so it
   * reports the keys in `diagnostics` and `useMapView` fires the callback from an effect. See the
   * note on `unmatchedRowKeys`.
   */
  readonly warnUnmatchedRows?: boolean;
}

export function joinRows<Row>(features: readonly JoinFeature[], rows: readonly Row[], options: JoinOptions<Row>): JoinResult<Row> {
  const { joinOn, scale, warnUnmatchedRows = true } = options;

  /* Rows are bucketed, not overwritten. The previous implementation kept the LAST row per key and
   * warned about the rest, which meant the commonest Thai shape — several postal-code rows per
   * tambon — silently painted one row's number as if it were the area's. */
  const byRowKey = new Map<string, Row[]>();
  for (const row of rows) {
    const key = joinOn.row(row);
    const bucket = byRowKey.get(key);
    if (bucket) bucket.push(row);
    else byRowKey.set(key, [row]);
  }

  const seen = new Set<string>();
  const duplicateFeatureKeys: string[] = [];
  const matched = new Set<string>();
  const outcomes: JoinOutcome<Row>[] = [];
  const byKey = new Map<string, JoinOutcome<Row>>();
  let featuresMissingKey = 0;
  let multiRowFeatures = 0;

  const aggregate = scale.kind === "categorical" ? undefined : scale.aggregate;
  const rate = scale.kind === "categorical" ? undefined : scale.rate;

  for (const feature of features) {
    const key = featureKey(feature, joinOn.feature);
    if (key === undefined) {
      featuresMissingKey += 1;
      continue;
    }
    if (seen.has(key)) duplicateFeatureKeys.push(key);
    seen.add(key);

    const matchedRows = byRowKey.get(key);
    let measure: JoinMeasure = { kind: "none" };

    if (matchedRows && matchedRows.length > 0) {
      matched.add(key);
      if (matchedRows.length > 1 && !aggregate && scale.kind !== "categorical") multiRowFeatures += 1;

      if (scale.kind === "categorical") {
        // The FIRST row wins, and it is stated rather than silent: a category is not a quantity, so
        // there is nothing to add up, and "the last one you happened to pass" is the answer nobody
        // would choose. A caller with genuinely conflicting categories has a data question, not a
        // rendering one.
        const first = matchedRows[0];
        if (first !== undefined) measure = { kind: "category", category: scale.value(first) };
      } else {
        const numbers = matchedRows.map((row) => scale.value(row)).filter((n) => Number.isFinite(n));
        let value = aggregate ? reduce(numbers, aggregate) : (numbers.at(-1) ?? 0);
        if (rate) {
          /* Rate normalisation, and the denominator is summed even when the numerator is not: a rate
           * over several rows is (Σ numerator ÷ Σ denominator), never the mean of the ratios. Averaging
           * ratios is Simpson's paradox with a colour ramp on top — a district of one tiny outlet at
           * 100% would outrank one of forty at 95%. */
          const denominator = matchedRows.map((row) => rate.denominator(row)).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
          const numerator = aggregate === "count" ? numbers.length : numbers.reduce((a, b) => a + b, 0);
          value = denominator === 0 ? 0 : (numerator / denominator) * (rate.per ?? 1);
        }
        measure = { kind: "value", value };
      }
    }

    const outcome: JoinOutcome<Row> = { key, rows: matchedRows ?? [], measure };
    outcomes.push(outcome);
    byKey.set(key, outcome);
  }

  const unmatchedRowKeys: string[] = [];
  for (const key of byRowKey.keys()) if (!matched.has(key)) unmatchedRowKeys.push(key);

  const diagnostics: JoinDiagnostics = {
    unmatchedRowCount: unmatchedRowKeys.length,
    unmatchedRowKeys,
    duplicateFeatureKeys,
    featuresMissingKey,
    hasNoData: outcomes.some((o) => o.measure.kind === "none"),
  };

  /* An EMPTY collection means the geometry has not arrived yet, not that the keys are wrong — a
   * caller's `load` is a `fetch` and the component must paint before it lands. Warning there fires on
   * every correct first render, and a warning that cries wolf is worse than none: the next real one
   * gets ignored. (The caller's `onUnmatched` is not gated on this either — it is asking about the
   * DATA, not about the console — but it fires from `useMapView`'s effect, not from here.) */
  warnAboutJoin(joinOn.feature, features.length, diagnostics, { warnUnmatchedRows: warnUnmatchedRows && features.length > 0, multiRowFeatures });
  return { outcomes, byKey, diagnostics };
}

/**
 * Four dev-warnings, one per silent failure. AGENTS §4: "a clamp hides the mistake; a warning reports
 * it" — and every one of these is a case where the map renders something plausible.
 */
function warnAboutJoin(
  property: string,
  featureCount: number,
  d: JoinDiagnostics,
  context: { readonly warnUnmatchedRows: boolean; readonly multiRowFeatures: number }
): void {
  if (d.featuresMissingKey > 0) {
    devWarn(
      `<DataMap> ${d.featuresMissingKey} of ${featureCount} features have no "${property}" property, so they can never join and will paint as "no data". ` +
        `Check joinOn.feature against the GeoJSON's own property names.`
    );
  }
  if (d.unmatchedRowCount > 0 && context.warnUnmatchedRows) {
    devWarn(
      `<DataMap> ${d.unmatchedRowCount} row(s) match no feature — e.g. ${d.unmatchedRowKeys
        .slice(0, 3)
        .map((k) => JSON.stringify(k))
        .join(", ")}. Usually a code-vintage mismatch: administrative codes are versioned by year, so pin the year in the geometry filename.`
    );
  }
  if (context.multiRowFeatures > 0) {
    devWarn(
      `<DataMap> ${context.multiRowFeatures} feature(s) matched more than one row and the scale has no \`aggregate\`, so the LAST row wins. ` +
        `Set \`aggregate: "sum" | "mean" | "min" | "max" | "count"\` on the scale, or pre-aggregate before passing rows.`
    );
  }
  if (d.duplicateFeatureKeys.length > 0) {
    devWarn(
      `<DataMap> Duplicate "${property}" value(s) across features — e.g. ${d.duplicateFeatureKeys
        .slice(0, 3)
        .map((k) => JSON.stringify(k))
        .join(", ")}. That property is also the feature id, so hover and selection will light every shape sharing a value.`
    );
  }
}
