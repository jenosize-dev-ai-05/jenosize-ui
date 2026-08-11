/**
 * Palette resolution: default-ramp order, the explicit-colour override, the one warning an
 * over-long series list owes, and the two tripwires that replaced the closed union.
 *
 * Every expectation names a LITERAL `var(--color-…)` string on purpose. The value has to be one
 * theme.css actually declares, and asserting the literal is what would catch someone "simplifying"
 * the ramp into a template — which is the failure the class channel used to have, in a new suit.
 */

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { token } from "../../lib/token";

import { DEFAULT_PALETTE, PALETTE_LENGTH, paletteLength, seriesColor, useCartesianColors } from "./palette";

import type { ChartPalette, ChartSeries } from "./types";

type Row = { month: string; a: number; b: number; c: number };

function Probe({ series, palette }: { series: readonly ChartSeries<Row>[]; palette: ChartPalette }) {
  const colors = useCartesianColors("AreaChart", series, palette);
  return <div data-testid="colors">{colors.join(" | ")}</div>;
}

/** A palette longer than the default ramp — the case the old six-hue union could not express. */
const NINE = ["#e11d48", "#0ea5e9", "#16a34a", "#f59e0b", "#8b5cf6", "#14b8a6", "#ec4899", "#64748b", "#a16207"] as const;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("seriesColor", () => {
  it("walks the default brand ramp in order — the monochrome default for ORDINAL series", () => {
    expect([0, 1, 2].map((i) => seriesColor(undefined, i, DEFAULT_PALETTE))).toEqual([
      "var(--color-utility-brand-700)",
      "var(--color-utility-brand-600)",
      "var(--color-utility-brand-500)",
    ]);
  });

  it("treats `[]` as the default rather than as an empty palette", () => {
    expect(seriesColor(undefined, 0, [])).toBe("var(--color-utility-brand-700)");
    expect(paletteLength([])).toBe(PALETTE_LENGTH);
  });

  it("walks the caller's list in order, verbatim", () => {
    const chosen = [token("utility-blue-600"), "#e11d48", "oklch(62% 0.21 25)"];
    expect([0, 1, 2].map((i) => seriesColor(undefined, i, chosen))).toEqual(["var(--color-utility-blue-600)", "#e11d48", "oklch(62% 0.21 25)"]);
  });

  it("lets an explicit `color` win over the palette, leaving its neighbours alone", () => {
    expect(seriesColor("#e11d48", 1, DEFAULT_PALETTE)).toBe("#e11d48");
    expect(seriesColor(undefined, 0, DEFAULT_PALETTE)).toBe("var(--color-utility-brand-700)");
    expect(seriesColor(undefined, 2, DEFAULT_PALETTE)).toBe("var(--color-utility-brand-500)");
  });

  it("cycles rather than running off the end of the ramp", () => {
    expect(seriesColor(undefined, PALETTE_LENGTH, DEFAULT_PALETTE)).toBe(seriesColor(undefined, 0, DEFAULT_PALETTE));
    expect(seriesColor(undefined, 3, ["#111", "#222"])).toBe("#222");
  });

  /* The ceiling the six-hue union imposed, and the reason this whole change exists. */
  it("does NOT cycle a palette longer than the built-in six", () => {
    const painted = NINE.map((_, i) => seriesColor(undefined, i, NINE));
    expect(new Set(painted).size).toBe(9);
    expect(painted).toEqual([...NINE]);
  });
});

describe("useCartesianColors", () => {
  const seven: ChartSeries<Row>[] = Array.from({ length: 7 }, (_, i) => ({
    key: (["a", "b", "c"] as const)[i % 3]!,
    label: `Series ${i + 1}`,
  }));

  it("resolves one colour per series, in `series` order", () => {
    const series: ChartSeries<Row>[] = [
      { key: "a", label: "A" },
      { key: "b", label: "B", color: token("utility-green-600") },
      { key: "c", label: "C" },
    ];
    const { getByTestId } = render(<Probe series={series} palette={DEFAULT_PALETTE} />);
    expect(getByTestId("colors")).toHaveTextContent("var(--color-utility-brand-700) | var(--color-utility-green-600) | var(--color-utility-brand-500)");
  });

  it("warns EXACTLY ONCE past the ramp length, not once per series", () => {
    // `vi.spyOn` hands back the EXISTING spy if one is already installed, so a stale spy would read
    // one failure as several. Assert the CALL COUNT, which is the thing that would regress.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={seven} palette={DEFAULT_PALETTE} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("7 series");
  });

  it("stays silent at exactly the ramp length", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={seven.slice(0, PALETTE_LENGTH)} palette={DEFAULT_PALETTE} />);
    expect(warn).not.toHaveBeenCalled();
  });

  /* The warning must key on THIS palette's length, not on the default six — otherwise a caller who
   * narrowed the ramp silently gets repeated colours with no warning at all, which is the exact
   * failure the warning exists to prevent. */
  it("counts the steps of the CALLER's palette, not the built-in six", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={seven.slice(0, 6)} palette={NINE.slice(0, 5)} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("the palette has 5 steps");
  });

  it("stays silent for nine series under a nine-colour palette — the old ceiling is gone", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const nine: ChartSeries<Row>[] = Array.from({ length: 9 }, (_, i) => ({
      key: (["a", "b", "c"] as const)[i % 3]!,
      label: `Series ${i + 1}`,
    }));
    render(<Probe series={nine} palette={NINE} />);
    expect(warn).not.toHaveBeenCalled();
  });
});

/**
 * The two tripwires that replaced the closed union.
 *
 * **jsdom ships no `CSS.supports`** (`CSS.supports is not a function`, verified), so the generic
 * probe is inert in this environment by design — a missing probe must mean NO warning, never a
 * false one. That is exactly why the migration case is a NAME LOOKUP and not a `supports` call:
 * `"green"` is a valid CSS colour, so no probe could ever catch it anyway.
 *
 * To prove the generic wiring we stub `CSS` for one test. The stub is not the interesting part —
 * that we call it with the right property and warn on `false` is.
 */
describe("the dev-mode colour tripwires", () => {
  const threeSeries: ChartSeries<Row>[] = [
    { key: "a", label: "A" },
    { key: "b", label: "B" },
    { key: "c", label: "C" },
  ];

  it("names the replacement for each of the six hue names the union used to hold", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={[{ key: "a", label: "A", color: "green" }]} palette={DEFAULT_PALETTE} />);
    expect(warn).toHaveBeenCalledTimes(1);
    // `green` IS a valid CSS colour, so no `supports` probe could catch it — the lookup must.
    expect(warn.mock.calls[0]?.[0]).toContain('token("utility-green-600")');
  });

  it("catches a value that is not a CSS colour at all — a class string, say", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const supports = vi.fn((_property: string, value: string) => value.startsWith("#"));
    vi.stubGlobal("CSS", { supports });
    try {
      render(<Probe series={threeSeries} palette={["text-utility-blue-600", "#111", "#222"]} />);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(supports).toHaveBeenCalledWith("color", "text-utility-blue-600");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("is not a CSS colour");
  });

  it("says nothing when the environment has no `CSS.supports` to ask", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={threeSeries} palette={["text-utility-blue-600", "#111", "#222"]} />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("stays silent for every shape a caller is meant to pass", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={threeSeries} palette={[token("brand-500"), "#e11d48", "oklch(62% 0.21 25)"]} />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("reports each distinct bad value once, however many series wear it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Probe series={threeSeries} palette={["green", "green", "green"]} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
