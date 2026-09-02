import { describe, expect, it, vi } from "vitest";

import { featureKey, joinRows, renderedFeatureKey } from "./join";

import type { JoinFeature } from "./join";
import type { MapScale } from "./layers";

interface Sale {
  readonly code: string;
  readonly amount: number;
  readonly people?: number;
  readonly party?: string;
}

const feature = (code: string): JoinFeature => ({ properties: { adm1: code, name: `Region ${code}` } });
const joinOn = { feature: "adm1", row: (row: Sale) => row.code };
const sequential = (extra: Partial<Extract<MapScale<Sale>, { kind: "sequential" }>> = {}): MapScale<Sale> => ({
  kind: "sequential",
  value: (row) => row.amount,
  ...extra,
});

describe("featureKey", () => {
  it("stringifies, so an integer admin code and a string one join the same way", () => {
    expect(featureKey({ properties: { adm1: 10 } }, "adm1")).toBe("10");
  });

  it("is undefined when the property is absent — that feature can never join", () => {
    expect(featureKey({ properties: { other: "x" } }, "adm1")).toBeUndefined();
  });
});

describe("renderedFeatureKey", () => {
  it("falls back to the engine's own id, because `promoteId` makes it the join key", () => {
    // A tiler that trimmed the properties still resolves — which is what stops a click on a
    // vector-tile feature failing where the same click on GeoJSON works.
    expect(renderedFeatureKey({ id: "TH-10", properties: {}, layerId: "l", sourceId: "s" }, "adm1")).toBe("TH-10");
  });
});

describe("the three outcomes", () => {
  it("distinguishes a joined ZERO from NO DATA — the classic choropleth lie", () => {
    const result = joinRows([feature("a"), feature("b")], [{ code: "a", amount: 0 }], { joinOn, scale: sequential() });
    expect(result.byKey.get("a")?.measure).toEqual({ kind: "value", value: 0 });
    expect(result.byKey.get("b")?.measure).toEqual({ kind: "none" });
    // The legend owes a `no data` swatch iff at least one feature is unjoined.
    expect(result.diagnostics.hasNoData).toBe(true);
  });

  it("reports no `no data` swatch when every feature joined", () => {
    const result = joinRows([feature("a")], [{ code: "a", amount: 5 }], { joinOn, scale: sequential() });
    expect(result.diagnostics.hasNoData).toBe(false);
  });

  it("carries EVERY matched row, not just the last", () => {
    const result = joinRows(
      [feature("a")],
      [
        { code: "a", amount: 1 },
        { code: "a", amount: 2 },
      ],
      { joinOn, scale: sequential({ aggregate: "sum" }) }
    );
    expect(result.byKey.get("a")?.rows).toHaveLength(2);
  });
});

describe("aggregate", () => {
  const rows: Sale[] = [
    { code: "a", amount: 10 },
    { code: "a", amount: 30 },
    { code: "a", amount: 20 },
  ];

  it.each([
    ["sum", 60],
    ["mean", 20],
    ["min", 10],
    ["max", 30],
    ["count", 3],
  ] as const)("%s", (aggregate, expected) => {
    const result = joinRows([feature("a")], rows, { joinOn, scale: sequential({ aggregate }) });
    expect(result.byKey.get("a")?.measure).toEqual({ kind: "value", value: expected });
  });

  it("WARNS when a feature owns several rows and no aggregate was given", () => {
    // Without it the LAST row silently wins, which is a number that is nobody's total — the exact
    // shape the postal-code-against-tambon case produces on real Thai data.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    joinRows([feature("a")], rows, { joinOn, scale: sequential() });
    expect(warn.mock.calls.flat().join(" ")).toContain("aggregate");
    warn.mockRestore();
  });
});

describe("rate", () => {
  it("divides SUM by SUM, never the mean of the ratios", () => {
    /* Averaging ratios is Simpson's paradox with a colour ramp on top: one tiny outlet at 100% would
     * outrank forty at 95%. 60 of 300 people is 20%, and that is what the map must paint. */
    const rows: Sale[] = [
      { code: "a", amount: 40, people: 100 },
      { code: "a", amount: 20, people: 200 },
    ];
    const result = joinRows([feature("a")], rows, {
      joinOn,
      scale: sequential({ aggregate: "sum", rate: { per: 100, denominator: (row) => row.people ?? 0 } }),
    });
    expect(result.byKey.get("a")?.measure).toEqual({ kind: "value", value: 20 });
  });

  it("paints 0 rather than Infinity when the denominator is zero", () => {
    const result = joinRows([feature("a")], [{ code: "a", amount: 5, people: 0 }], {
      joinOn,
      scale: sequential({ rate: { denominator: (row) => row.people ?? 0 } }),
    });
    expect(result.byKey.get("a")?.measure).toEqual({ kind: "value", value: 0 });
  });
});

describe("categorical", () => {
  const categorical: MapScale<Sale> = { kind: "categorical", value: (row) => row.party ?? "", categories: [{ value: "x", label: "X", tone: "brand" }] };

  it("carries the category rather than a number", () => {
    const result = joinRows([feature("a")], [{ code: "a", amount: 0, party: "x" }], { joinOn, scale: categorical });
    expect(result.byKey.get("a")?.measure).toEqual({ kind: "category", category: "x" });
  });

  it("takes the FIRST row when several match, and does not warn about it", () => {
    // A category is not a quantity, so there is nothing to add up — and "the last one you happened to
    // pass" is the answer nobody would choose.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = joinRows(
      [feature("a")],
      [
        { code: "a", amount: 0, party: "x" },
        { code: "a", amount: 0, party: "y" },
      ],
      { joinOn, scale: categorical }
    );
    expect(result.byKey.get("a")?.measure).toEqual({ kind: "category", category: "x" });
    expect(warn.mock.calls.flat().join(" ")).not.toContain("aggregate");
    warn.mockRestore();
  });
});

describe("diagnostics", () => {
  it("reports EVERY unmatched key, not just the three it warns about", () => {
    // R3 row 22: `"Buriram"` vs `"Buri Ram"` silently drops a province and paints it "No data". The
    // warning is for a human; `unmatchedRowKeys` is for a caller who wants to show the offending keys.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = joinRows(
      [feature("a")],
      [
        { code: "a", amount: 1 },
        { code: "b", amount: 1 },
        { code: "c", amount: 1 },
        { code: "d", amount: 1 },
        { code: "e", amount: 1 },
      ],
      {
        joinOn,
        scale: sequential(),
      }
    );
    expect(result.diagnostics.unmatchedRowKeys).toEqual(["b", "c", "d", "e"]);
    warn.mockRestore();
  });

  it("reports the keys even when the WARNING is suppressed for a hierarchy", () => {
    // A drill-down's `rows` is one flat set covering every level, so most rows are legitimately
    // unmatched at any moment and the console warning would cry wolf. A caller who ASKED to be told
    // still gets told — the gate is on the message nobody requested.
    const result = joinRows([feature("a")], [{ code: "z", amount: 1 }], { joinOn, scale: sequential(), warnUnmatchedRows: false });
    expect(result.diagnostics.unmatchedRowKeys).toEqual(["z"]);
  });

  it("counts features that carry no join property at all", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = joinRows([feature("a"), { properties: { name: "orphan" } }], [{ code: "a", amount: 1 }], { joinOn, scale: sequential() });
    expect(result.diagnostics.featuresMissingKey).toBe(1);
    expect(warn.mock.calls.flat().join(" ")).toContain("can never join");
    warn.mockRestore();
  });

  it("names duplicate FEATURE keys — `promoteId` makes hover light both shapes", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = joinRows([feature("a"), feature("a")], [{ code: "a", amount: 1 }], { joinOn, scale: sequential() });
    expect(result.diagnostics.duplicateFeatureKeys).toEqual(["a"]);
    warn.mockRestore();
  });
});
