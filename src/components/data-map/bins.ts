/**
 * Binning — turning a column of numbers into the classes a choropleth paints.
 *
 * Phase 0 locked **`quantile`** as the default, and it is a measured choice rather than a taste:
 * on a 10-value fixture with six zeros (the shape of real sales-by-district data), equal-interval
 * puts **9 of 10 values in bucket 0** — the flat-colour map — while quantile yields four reachable
 * classes.
 *
 * Two behaviours here are the whole reason this is not four lines of `Math.min`/`Math.max`:
 *
 * 1. **Tie de-duplication.** `quantile` on skewed data produces DUPLICATE edges: if 60% of tambons
 *    have zero sales, the 1st–5th quantile boundaries are all `0`, so a naive implementation renders
 *    five identical `0–0` legend rows and four classes that no feature can ever fall into. Edges are
 *    de-duplicated and **the class count drops accordingly** — which is why `BinResult` reports what
 *    EXISTS separately from what was REQUESTED, and why the legend must render `bins.length`.
 * 2. **All-identical collapses to ONE class**, not to a ramp of one colour repeated and not to a
 *    crash.
 */

/**
 * How the classes are cut.
 *
 * `readonly number[]` is the explicit escape hatch — the hand-authored geometric ladder
 * (`[10, 20, 50, 100, 200, 500, 1000]`) that a real dashboard ships, and which the reference
 * screenshot uses precisely because someone hit the tie problem above.
 *
 * `"jenks"` (natural breaks) is deliberately **absent from v1**. It is the cartographically correct
 * default for skewed money data, and adding a union member later is non-breaking — so it is a
 * follow-up rather than a blocker, and `05-choropleth-api.md`'s open question 1 is answered "not
 * yet, knowingly".
 */
export type BinStrategy = "quantile" | "equal" | readonly number[];

export interface Bin {
  readonly index: number;
  /** Inclusive. */
  readonly min: number;
  /** Inclusive on the LAST bin, exclusive otherwise — so a value equal to an interior edge lands in
   *  the HIGHER bin and no value is unassignable. */
  readonly max: number;
}

export interface BinResult {
  /** What EXISTS. The legend renders these, never a fixed count. */
  readonly bins: readonly Bin[];
  /** What was ASKED for. Kept so the collapse is reportable rather than invisible. */
  readonly requested: number;
  /** True when tie de-duplication reduced the count. */
  readonly collapsed: boolean;
}

/** Linear-interpolated quantile. `q` in `[0, 1]`. */
function quantileAt(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  const position = (sorted.length - 1) * q;
  const low = Math.floor(position);
  const high = Math.ceil(position);
  const a = sorted[low] ?? 0;
  const b = sorted[high] ?? a;
  return a + (b - a) * (position - low);
}

/**
 * Edges → bins, de-duplicating **strictly**. This is the whole of the tie problem: five identical
 * `0` boundaries must not become five `0–0` legend rows with four unreachable classes.
 */
function edgesToBins(rawEdges: readonly number[], requested: number): BinResult {
  const edges: number[] = [];
  for (const edge of rawEdges) {
    const last = edges.at(-1);
    if (last === undefined || edge > last) edges.push(edge);
  }

  // Every value identical ⇒ ONE swatch. Not a ramp of one colour repeated, and not a crash.
  if (edges.length <= 1) {
    const only = edges[0] ?? 0;
    return { bins: [{ index: 0, min: only, max: only }], requested, collapsed: requested > 1 };
  }

  const bins: Bin[] = [];
  const lower = edges.slice(0, -1);
  for (const [i, min] of lower.entries()) {
    bins.push({ index: i, min, max: edges[i + 1] ?? min });
  }
  return { bins, requested, collapsed: bins.length < requested };
}

/**
 * Compute the classes.
 *
 * `values` must be the **joined** values only — an unjoined feature contributes no number, because a
 * phantom `0` for "we have no branch there" would drag the whole scale down and is exactly the lie
 * `join.ts` exists to prevent.
 */
export function computeBins(values: readonly number[], strategy: BinStrategy = "quantile", count = 6): BinResult {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return { bins: [], requested: count, collapsed: false };

  if (Array.isArray(strategy)) {
    // Sorted as a STATEMENT on a fresh copy, not as an expression: `unicorn/no-array-sort` wants
    // `toSorted`, which is outside this tsconfig's `lib` (ES2021). Same shape below.
    const explicit = [...(strategy as readonly number[])];
    explicit.sort((a, b) => a - b);
    return edgesToBins(explicit, explicit.length - 1);
  }

  const sorted = [...finite];
  sorted.sort((a, b) => a - b);

  if (strategy === "equal") {
    const min = sorted[0] ?? 0;
    const max = sorted.at(-1) ?? min;
    const step = (max - min) / count;
    return edgesToBins(
      Array.from({ length: count + 1 }, (_, i) => min + step * i),
      count
    );
  }

  return edgesToBins(
    Array.from({ length: count + 1 }, (_, i) => quantileAt(sorted, i / count)),
    count
  );
}

/** Which class a value falls in. Interior edges belong to the HIGHER bin; the last bin is closed. */
export function binOf(bins: readonly Bin[], value: number): number | undefined {
  if (bins.length === 0) return undefined;
  const first = bins[0];
  if (first === undefined) return undefined;
  if (value < first.min) return 0;
  for (let i = bins.length - 1; i >= 0; i--) {
    const bin = bins[i];
    if (bin && value >= bin.min) return i;
  }
  return 0;
}

/**
 * The colour for a class, from a scale that may be shorter or longer than the class count.
 *
 * Bins de-duplicate, so the count is dynamic and **cannot** be assumed equal to `scale.length`.
 * Sampling across the scale rather than indexing into it means a collapsed 3-class result still uses
 * the full range of the ramp — indexing would use only its first three, pale steps and the map would
 * read as almost blank.
 */
export function scaleColor(scale: readonly string[], index: number, count: number): string | undefined {
  if (scale.length === 0) return undefined;
  if (count <= 1) return scale.at(-1);
  const position = Math.round((index / (count - 1)) * (scale.length - 1));
  return scale[Math.min(Math.max(position, 0), scale.length - 1)];
}
