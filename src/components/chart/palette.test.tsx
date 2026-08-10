/**
 * Palette resolution: ramp order, the explicit-colour override, and the one warning an over-long
 * series list owes.
 *
 * Every expectation names a LITERAL class string on purpose. Tailwind scans source text, so a
 * computed `` `text-utility-${hue}-600` `` emits no CSS at all — asserting the literal is what would
 * catch someone "simplifying" the ramps into a template.
 */

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PALETTE_LENGTH, seriesColorClass, useCartesianColors } from "./palette";

import type { ChartSeries } from "./types";

type Row = { month: string; a: number; b: number; c: number };

function Probe({ series, palette }: { series: readonly ChartSeries<Row>[]; palette: "brand" | "categorical" }) {
  const colors = useCartesianColors("AreaChart", series, palette);
  return <div data-testid="colors">{colors.join(" | ")}</div>;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("seriesColorClass", () => {
  it("walks the brand ramp in order — the monochrome default for ORDINAL series", () => {
    expect([0, 1, 2].map((i) => seriesColorClass(undefined, i, "brand"))).toEqual([
      "text-utility-brand-700",
      "text-utility-brand-600",
      "text-utility-brand-500",
    ]);
  });

  it("walks the categorical ramp in order — distinct hues for NON-ordinal series", () => {
    expect([0, 1, 2].map((i) => seriesColorClass(undefined, i, "categorical"))).toEqual([
      "text-utility-brand-600",
      "text-utility-blue-600",
      "text-utility-green-600",
    ]);
  });

  it("lets an explicit `color` win over the palette, leaving its neighbours alone", () => {
    expect(seriesColorClass("red", 1, "brand")).toBe("text-utility-red-600");
    expect(seriesColorClass(undefined, 0, "brand")).toBe("text-utility-brand-700");
    expect(seriesColorClass(undefined, 2, "brand")).toBe("text-utility-brand-500");
  });

  it("cycles rather than running off the end of the ramp", () => {
    expect(seriesColorClass(undefined, PALETTE_LENGTH, "brand")).toBe(seriesColorClass(undefined, 0, "brand"));
    expect(seriesColorClass(undefined, PALETTE_LENGTH + 1, "categorical")).toBe(seriesColorClass(undefined, 1, "categorical"));
  });
});

describe("useCartesianColors", () => {
  const seven: ChartSeries<Row>[] = Array.from({ length: 7 }, (_, i) => ({
    key: (["a", "b", "c"] as const)[i % 3]!,
    label: `Series ${i + 1}`,
  }));

  it("resolves one class per series, in `series` order", () => {
    const series: ChartSeries<Row>[] = [
      { key: "a", label: "A" },
      { key: "b", label: "B", color: "green" },
      { key: "c", label: "C" },
    ];
    const { getByTestId } = render(<Probe series={series} palette="brand" />);
    expect(getByTestId("colors")).toHaveTextContent("text-utility-brand-700 | text-utility-green-600 | text-utility-brand-500");
  });

  it("warns EXACTLY ONCE past the ramp length, not once per series", () => {
    // `vi.spyOn` hands back the EXISTING spy if one is already installed, so a stale spy would read
    // one failure as several. Assert the CALL COUNT, which is the thing that would regress.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={seven} palette="brand" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("7 series");
  });

  it("stays silent at exactly the ramp length", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={seven.slice(0, PALETTE_LENGTH)} palette="categorical" />);
    expect(warn).not.toHaveBeenCalled();
  });
});
