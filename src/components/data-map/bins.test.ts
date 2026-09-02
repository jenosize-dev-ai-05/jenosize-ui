import { describe, expect, it } from "vitest";

import { binOf, computeBins, scaleColor } from "./bins";
import { MAP_DATA_SCALE } from "./style-colors.generated";

/** Sum of the three channels — a cheap brightness proxy, enough to prove a direction. */
const brightness = (hex: string) => {
  let total = 0;
  for (const i of [1, 3, 5]) total += Number.parseInt(hex.slice(i, i + 2), 16);
  return total;
};

/** Ten values, six of them zero — the shape of real sales-by-district data. */
const SKEWED = [0, 0, 0, 0, 0, 0, 12, 40, 380, 9100];

describe("quantile — the default, and why", () => {
  it("de-duplicates tied edges and reports FEWER bins than requested", () => {
    // 60% zeros means the first several quantile boundaries are all `0`. A naive implementation
    // renders identical `0–0` legend rows for classes no feature can fall into.
    const result = computeBins(SKEWED, "quantile", 8);
    expect(result.requested).toBe(8);
    expect(result.bins.length).toBeLessThan(8);
    expect(result.collapsed).toBe(true);

    const ranges = result.bins.map((b) => `${b.min}-${b.max}`);
    expect(new Set(ranges).size).toBe(ranges.length);
  });

  it("leaves every surviving class REACHABLE", () => {
    // The point of de-duplicating: a class no value can land in is a dead colour step.
    const result = computeBins(SKEWED, "quantile", 8);
    const used = new Set(SKEWED.map((v) => binOf(result.bins, v)));
    expect(used.size).toBe(result.bins.length);
  });

  it("beats equal-interval on skewed data, measurably", () => {
    // This is the whole reason `quantile` is the Phase 0 default rather than a taste.
    const equal = computeBins(SKEWED, "equal", 8);
    const inFirst = SKEWED.filter((v) => binOf(equal.bins, v) === 0).length;
    expect(inFirst).toBeGreaterThanOrEqual(8); // the flat-colour map

    const quantile = computeBins(SKEWED, "quantile", 8);
    const inFirstQuantile = SKEWED.filter((v) => binOf(quantile.bins, v) === 0).length;
    expect(inFirstQuantile).toBeLessThan(inFirst);
  });
});

describe("degenerate distributions", () => {
  it("collapses to ONE class when every value is identical", () => {
    // Not a ramp of one colour repeated, and not a crash.
    const result = computeBins([5, 5, 5, 5], "quantile", 8);
    expect(result.bins).toEqual([{ index: 0, min: 5, max: 5 }]);
    expect(result.collapsed).toBe(true);
  });

  it("returns no bins for no values, rather than a NaN ramp", () => {
    // Happens for real: a level where nothing joined at all.
    expect(computeBins([], "quantile").bins).toEqual([]);
  });

  it("ignores non-finite values", () => {
    const result = computeBins([1, NaN, 5, Infinity], "equal", 2);
    expect(result.bins[0]?.min).toBe(1);
    expect(result.bins.at(-1)?.max).toBe(5);
  });

  it("handles a single value", () => {
    expect(computeBins([42], "quantile", 6).bins).toEqual([{ index: 0, min: 42, max: 42 }]);
  });
});

describe("an explicit ladder", () => {
  it("survives intact — it is the escape hatch a real dashboard ships", () => {
    const ladder = computeBins(SKEWED, [0, 10, 20, 50, 100, 200, 500, 1000, 10_000]);
    expect(ladder.bins).toHaveLength(8);
    expect(ladder.collapsed).toBe(false);
    expect(ladder.bins[0]).toEqual({ index: 0, min: 0, max: 10 });
  });

  it("sorts a ladder the caller passed out of order", () => {
    expect(computeBins([5], [100, 0, 50]).bins.map((b) => b.min)).toEqual([0, 50]);
  });

  it("de-duplicates a ladder with a repeated bound", () => {
    expect(computeBins([5], [0, 10, 10, 20]).bins).toHaveLength(2);
  });
});

describe("binOf", () => {
  const bins = computeBins([0, 10, 20, 30], [0, 10, 20, 30]).bins;

  it("puts an interior edge in the HIGHER class", () => {
    // Otherwise a value sitting exactly on a break is unassignable, or lands in the class whose
    // label says it stops there.
    expect(binOf(bins, 10)).toBe(1);
    expect(binOf(bins, 20)).toBe(2);
  });

  it("closes the last class", () => {
    expect(binOf(bins, 30)).toBe(bins.length - 1);
    expect(binOf(bins, 999)).toBe(bins.length - 1);
  });

  it("clamps below the first edge instead of returning undefined", () => {
    // A value below the ramp is still data, and it belongs in the lowest class.
    expect(binOf(bins, -5)).toBe(0);
  });

  it("returns undefined only when there are no bins at all", () => {
    expect(binOf([], 1)).toBeUndefined();
  });
});

describe("scaleColor", () => {
  const scale = MAP_DATA_SCALE.light;

  it("SAMPLES across the scale rather than indexing into it", () => {
    // Bins de-duplicate, so the class count is dynamic and cannot be assumed equal to the scale
    // length. Indexing a collapsed 3-class result would use only the ramp's first three, pale steps
    // and the map would read as almost blank.
    expect(scaleColor(scale, 0, 3)).toBe(scale[0]);
    expect(scaleColor(scale, 2, 3)).toBe(scale.at(-1));
    expect(scaleColor(scale, 1, 3)).not.toBe(scale[1]);
  });

  it("uses both ends for any class count", () => {
    for (const count of [1, 2, 3, 4, 6, 8, 12]) {
      expect(scaleColor(scale, count - 1, count), `count ${count}`).toBe(scale.at(-1));
    }
  });

  it("gives a single class the DEEPEST colour, not the palest", () => {
    // One class means every region is equal; painting them all in the palest step reads as "no data
    // anywhere" rather than "all the same".
    expect(scaleColor(scale, 0, 1)).toBe(scale.at(-1));
  });

  it("survives a caller's short scale", () => {
    expect(scaleColor(["#000", "#fff"], 3, 6)).toBeDefined();
  });

  it("returns undefined for an empty scale rather than throwing", () => {
    expect(scaleColor([], 0, 3)).toBeUndefined();
  });
});

describe("the generated default scale", () => {
  it("has five stops in both modes", () => {
    // FIVE, not six, and it is a measured change rather than a trim: the six-stop ramp's palest class
    // measured 1.075 against `bg-primary`, i.e. indistinguishable from an UNPAINTED polygon — which
    // the map already spends on "no data". The generator's exhaustive search over every 5-, 6- and
    // 7-stop subset picks `[300…700]`, which keeps the best adjacent separation any subset achieves
    // AND buys 58% more separation from the page. Five is inside the 5–7 cartographic convention.
    expect(MAP_DATA_SCALE.light).toHaveLength(5);
    expect(MAP_DATA_SCALE.dark).toHaveLength(5);
  });

  it("INVERTS between modes — pale→deep in light, deep→bright in dark", () => {
    // What a dark-mode choropleth needs, and it falls out of the token layer rather than a second
    // table.
    const light = MAP_DATA_SCALE.light.map(brightness);
    const dark = MAP_DATA_SCALE.dark.map(brightness);
    expect(light.every((v, i) => i === 0 || v < light[i - 1]!)).toBe(true);
    expect(dark.every((v, i) => i === 0 || v > dark[i - 1]!)).toBe(true);
  });
});
