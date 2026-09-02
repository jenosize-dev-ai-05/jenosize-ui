import { afterEach, describe, expect, it, vi } from "vitest";

import { buildFillExpression, divergingBins, resolveScale } from "./scale";
import { MAP_DIVERGING_SCALES, MAP_SEQUENTIAL_SCALES, MAP_TONE_COLORS } from "./style-colors.generated";

import type { MapScale } from "./layers";
import type { MapScaleDatum } from "./scale";

interface Row {
  readonly v: number;
  readonly c: string;
}

const options = { mode: "light" as const, hasNoData: false, noDataStroke: "#a1a1a1" };
const values = (...numbers: number[]): MapScaleDatum[] => numbers.map((value, i) => ({ key: `k${i}`, value }));

/** A categorical scale over an ad-hoc category list — the colour contract's fixture. */
const scaleOf = (categories: readonly { value: string; label: string; tone?: "brand" | "error"; color?: string }[]): MapScale<Row> => ({
  kind: "categorical",
  value: (row) => row.c,
  categories,
});

describe("sequential", () => {
  const scale: MapScale<Row> = { kind: "sequential", value: (row) => row.v };

  it("paints every joined key and emits one legend row per SURVIVING class", () => {
    const result = resolveScale(scale, values(1, 2, 3, 4, 5, 6, 7, 8), options);
    expect(result.colorByKey.size).toBe(8);
    // The count is DYNAMIC — tie de-duplication can collapse it — so the legend renders what exists.
    expect(result.entries).toHaveLength(result.bins?.bins.length ?? 0);
  });

  it("collapses to ONE class when every value is identical, rather than repeating a ramp", () => {
    const result = resolveScale(scale, values(5, 5, 5), options);
    expect(result.bins?.bins).toHaveLength(1);
    expect(result.entries).toHaveLength(1);
  });

  it("resolves a named ramp from the generated table, per mode", () => {
    const light = resolveScale({ ...scale, ramp: "error" } as MapScale<Row>, values(1, 9), options);
    for (const color of light.colorByKey.values()) expect(MAP_SEQUENTIAL_SCALES.light.error).toContain(color);
  });

  it("adds the `no data` row iff the JOIN said so — never derived from an absence here", () => {
    // Two answers to one question could disagree; the join is the one that knows.
    expect(resolveScale(scale, values(1, 2), { ...options, hasNoData: true }).entries.at(-1)?.kind).toBe("no-data");
    expect(resolveScale(scale, values(1, 2), options).entries.some((e) => e.kind === "no-data")).toBe(false);
  });
});

describe("diverging", () => {
  it("is SYMMETRIC about the centre, so the same change paints the same distance either way", () => {
    /* Cut by quantile, the two wings get different widths and the map says something the data did
     * not — a busier side reads as a bigger change. */
    const bins = divergingBins([-40, -10, 5, 60], 0, 7);
    const below = bins.bins.filter((bin) => bin.max <= 0).length;
    const above = bins.bins.filter((bin) => bin.min >= 0).length;
    expect(below).toBe(above);
  });

  it("has a class AT the midpoint, so 'no change' has a colour rather than an inference", () => {
    const bins = divergingBins([-10, 10], 0, 7);
    expect(bins.bins.some((bin) => bin.min < 0 && bin.max > 0)).toBe(true);
  });

  it("collapses to one class when every value sits exactly on the centre", () => {
    expect(divergingBins([3, 3, 3], 3, 7).bins).toHaveLength(1);
  });

  it("paints from the named diverging table", () => {
    const scale: MapScale<Row> = { kind: "diverging", value: (row) => row.v, center: 0, ramp: "error-success" };
    const result = resolveScale(scale, values(-8, -2, 0, 3, 9), options);
    for (const color of result.colorByKey.values()) expect(MAP_DIVERGING_SCALES.light["error-success"]).toContain(color);
  });
});

describe("categorical", () => {
  const scale: MapScale<Row> = {
    kind: "categorical",
    value: (row) => row.c,
    categories: [
      { value: "x", label: "Party X", tone: "brand" },
      { value: "y", label: "Party Y", tone: "error" },
      { value: "z", label: "Party Z", tone: "success" },
    ],
  };

  it("emits a swatch per PRESENT category, never a range", () => {
    const result = resolveScale(
      scale,
      [
        { key: "a", category: "x" },
        { key: "b", category: "y" },
      ],
      options
    );
    expect(result.entries.map((e) => e.kind)).toEqual(["category", "category"]);
    // A legend key nobody can find on the map is a key the reader spends time hunting for.
    expect(result.entries.map((e) => (e.kind === "category" ? e.label : ""))).toEqual(["Party X", "Party Y"]);
  });

  it("resolves a tone through the generated table, so no caller ever names a colour", () => {
    const result = resolveScale(scale, [{ key: "a", category: "y" }], options);
    expect(result.colorByKey.get("a")).toBe(MAP_TONE_COLORS.light.error.fill);
  });

  it("has no bins, because there is no distribution to cut", () => {
    expect(resolveScale(scale, [{ key: "a", category: "x" }], options).bins).toBeUndefined();
  });

  it("leaves an unknown category UNPAINTED rather than guessing a colour for it", () => {
    expect(resolveScale(scale, [{ key: "a", category: "unlisted" }], options).colorByKey.has("a")).toBe(false);
  });
});

/* The `ChartSeries.color` / `palette` contract, on the map's engine. The one rule that differs is
 * the engine's: a chart's colour is a CSS value the browser resolves, a MapLibre paint property is
 * JSON that resolves nothing — so `var()` is recommended there and refused here. */
describe("categorical colour — tone · color · palette", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lets an explicit `color` win over `tone`, and paints it verbatim", () => {
    const result = resolveScale(scaleOf([{ value: "x", label: "X", tone: "brand", color: "#e11d48" }]), [{ key: "a", category: "x" }], options);
    expect(result.colorByKey.get("a")).toBe("#e11d48");
    expect(result.entries[0]).toMatchObject({ kind: "category", color: "#e11d48" });
  });

  it("falls back to the palette by POSITION when a category names neither", () => {
    const result = resolveScale(
      scaleOf([
        { value: "x", label: "X" },
        { value: "y", label: "Y" },
      ]),
      [
        { key: "a", category: "x" },
        { key: "b", category: "y" },
      ],
      options
    );
    // `brand` then `info` — the palette's own order, so a one-category map looks like the library.
    expect(result.colorByKey.get("a")).toBe(MAP_TONE_COLORS.light.brand.fill);
    expect(result.colorByKey.get("b")).toBe(MAP_TONE_COLORS.light.info.fill);
  });

  /* The index is the category's place in the DECLARED list, never among the ones that survived the
   * join — otherwise a category dropping out silently re-colours every category after it. */
  it("keeps a palette colour stable when an earlier category matches nothing", () => {
    const categories = scaleOf([
      { value: "x", label: "X" },
      { value: "y", label: "Y" },
    ]);
    expect(resolveScale(categories, [{ key: "b", category: "y" }], options).colorByKey.get("b")).toBe(MAP_TONE_COLORS.light.info.fill);
  });

  it("warns on a `var()` the engine drops SILENTLY — the whole reason the house palette is hex", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    /* token-ok: the literal var() IS the fixture — token() would return the same string and this test exists to prove the engine cannot read it. */
    resolveScale(scaleOf([{ value: "x", label: "X", color: "var(--color-utility-blue-600)" }]), [{ key: "a", category: "x" }], options);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("cannot resolve");
  });

  /* `CSS.supports("color", "oklch(…)")` is TRUE in every current browser, so the generic probe can
   * never catch this one — which is why the engine-blind list is its own test. */
  it("warns on a modern colour function MapLibre's parser does not know", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    resolveScale(scaleOf([{ value: "x", label: "X", color: "oklch(62% 0.21 25)" }]), [{ key: "a", category: "x" }], options);
    expect(warn.mock.calls[0]?.[0]).toContain("oklch(…)");
  });

  it("stays silent on hex, rgb(), hsl() and a named colour", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const color of ["#7f56d9", "rgb(127 86 217)", "hsl(258 68% 59%)", "rebeccapurple"]) {
      resolveScale(scaleOf([{ value: "x", label: "X", color }]), [{ key: "a", category: "x" }], options);
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it("warns once the palette has to repeat, counting only the categories that ASKED for one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const seven = Array.from({ length: 7 }, (_, i) => ({ value: `c${i}`, label: `C${i}` }));
    resolveScale(scaleOf(seven), [{ key: "a", category: "c0" }], options);
    expect(warn.mock.calls[0]?.[0]).toContain("colours repeat");
  });

  it("stays silent for seven categories that each name their own colour", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const seven = Array.from({ length: 7 }, (_, i) => ({ value: `c${i}`, label: `C${i}`, color: "#111111" }));
    resolveScale(scaleOf(seven), [{ key: "a", category: "c0" }], options);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("a caller's own ramp", () => {
  afterEach(() => vi.restoreAllMocks());

  it("warns per entry the engine cannot read, naming the index", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    /* token-ok: same as above — a ramp entry the engine drops silently is the thing under test. */
    const scale: MapScale<Row> = { kind: "sequential", value: (row) => row.v, ramp: ["#111111", "var(--color-brand-500)"] };
    resolveScale(scale, values(1, 2, 3), options);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("scale.ramp[1]");
  });
});

describe("steps", () => {
  it("uses the caller's own ladder — the geometric one a real dashboard ships", () => {
    const scale: MapScale<Row> = { kind: "steps", value: (row) => row.v, edges: [0, 10, 50, 100] };
    const result = resolveScale(scale, values(5, 30, 80), options);
    expect(result.bins?.bins.map((bin) => [bin.min, bin.max])).toEqual([
      [0, 10],
      [10, 50],
      [50, 100],
    ]);
  });
});

describe("buildFillExpression", () => {
  it("groups by COLOUR, so a tambon level is five arms rather than eight thousand", () => {
    const expression = buildFillExpression(
      new Map([
        ["a", "#111"],
        ["b", "#111"],
        ["c", "#222"],
      ]),
      "adm1"
    ) as unknown[];
    expect(expression[0]).toBe("match");
    expect(expression[1]).toEqual(["get", "adm1"]);
    expect(expression[2]).toEqual(["a", "b"]);
    expect(expression[3]).toBe("#111");
    expect(expression[4]).toEqual(["c"]);
    // The fallback is exactly what an unjoined feature must paint: nothing.
    expect(expression.at(-1)).toBe("transparent");
  });

  it("returns a plain constant when NOTHING joined — a `match` with no arms is invalid", () => {
    // MapLibre reports an invalid expression through its `error` event and nowhere else, so this
    // would otherwise be a blank map with an empty console.
    expect(buildFillExpression(new Map(), "adm1")).toBe("transparent");
  });
});
