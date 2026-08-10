/**
 * `<PieChart>` — slice mapping, the donut/disc switch, and the size ladder that also sets height.
 *
 * **`stubChartSize()` is load-bearing** — see the note in `AreaChart.test.tsx`.
 */

import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { stubChartSize } from "../../test/chart-size";

import { PieChart } from "./PieChart";

const SLICES = [
  { label: "Direct", value: 200 },
  { label: "Organic", value: 350 },
  { label: "Referral", value: 100 },
];

/** A donut's sector path closes back around an inner arc, so it is strictly longer than a disc's. */
const sectorLength = (c: Element) => (c.querySelector(":scope path.recharts-sector")?.getAttribute("d") ?? "").length;

/** The `d` of a pie's first sector — different geometry must produce a different path. */
const sectorPath = (c: Element) => c.querySelector(":scope path.recharts-sector")?.getAttribute("d") ?? "";

let restore: () => void;
beforeAll(() => {
  restore = stubChartSize();
});
afterAll(() => {
  restore();
});

describe("PieChart", () => {
  /** Delete `stubChartSize()` above and this must go red. */
  it("actually paints", () => {
    const { container } = render(<PieChart data={SLICES} aria-label="Sources" />);
    expect(container.querySelectorAll("path.recharts-sector")).toHaveLength(3);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
  });

  it("colours each slice from the datum itself, so legend and sector cannot disagree", () => {
    const { container } = render(<PieChart data={SLICES} aria-label="Sources" />);
    const sectors = [...container.querySelectorAll("path.recharts-sector")].map((el) => [...el.classList].find((c) => c.startsWith("text-utility-")));
    expect(sectors).toEqual(["text-utility-brand-700", "text-utility-brand-600", "text-utility-brand-500"]);

    /* Queried as the figure's own list rather than by a recharts-internal class: a `bottom` legend
       is laid out BELOW the plot box and never reaches the engine at all. */
    const legend = [...container.querySelectorAll(":scope figure ul li")].map((li) => [...li.classList].find((c) => c.startsWith("text-utility-")));
    expect(legend).toEqual(sectors);
  });

  it("carries `ChartDatum.label` to the legend and the table — the engine's `name` never surfaces", () => {
    const { container } = render(<PieChart data={SLICES} aria-label="Sources" />);
    expect(container.querySelector(":scope figure ul")?.textContent).toContain("Organic");
    expect(container.querySelector(":scope .sr-only table")?.textContent).toContain("Organic");
  });

  it.each(["top", "right", "bottom", "left"] as const)("lays a `%s` legend out in flow, never inside the engine's surface", (placement) => {
    /* A polar radius is a FIXED pixel ladder (`PIE_SIZE.md` is height 240 / outer 120, so the box IS
       the diameter). An in-surface legend takes its space from the plot area, which a polar plot
       cannot shrink into — so a horizontal one drew its rows straight over the arcs at the shipped
       default, with only four slices, and a vertical one sat ~180px away, pinned to the container's
       right edge while the donut re-centred in the remainder. Every side is in flow now, so the gap
       is `LEGEND_GAP` rather than a residue of the engine's box arithmetic. */
    const { container } = render(<PieChart data={SLICES} legend={placement} aria-label="Sources" />);
    expect(container.querySelector(":scope figure ul")).not.toBeNull();
    expect(container.querySelector(":scope .recharts-legend-wrapper")).toBeNull();
  });

  it("renders no legend at all for `none`", () => {
    const { container } = render(<PieChart data={SLICES} legend="none" aria-label="Sources" />);
    expect(container.querySelector(":scope figure ul")).toBeNull();
  });

  it("draws a disc with no hole for `donut={false}`", () => {
    const { container: ring } = render(<PieChart data={SLICES} aria-label="s" />);
    const { container: disc } = render(<PieChart data={SLICES} donut={false} aria-label="s" />);
    expect(sectorLength(ring)).toBeGreaterThan(sectorLength(disc));
  });

  /* The band is a FRACTION of the outer radius, so each member has to move the inner arc — and
     `regular` has to reproduce the old fixed `PIE_SIZE.inner` column exactly, or all 80 pixel
     baselines shift for a change that was meant to be additive. `md` is outer 120: 78 / 60 / 42. */
  it.each([
    ["thin", 78],
    ["regular", 60],
    ["thick", 42],
  ] as const)("puts `donut=%s`'s inner arc at %ipx", (donut, inner) => {
    const { container } = render(<PieChart data={SLICES} donut={donut} aria-label="s" />);
    /* The sector's `d` opens by moving to a point on the OUTER arc and closes around the inner one,
       whose radius appears verbatim in both of its `A` commands. */
    expect(sectorPath(container)).toContain(`A ${inner},${inner}`);
  });

  it("keeps `regular` pixel-identical to the default, so the union is additive", () => {
    const { container: byDefault } = render(<PieChart data={SLICES} aria-label="s" />);
    const { container: explicit } = render(<PieChart data={SLICES} donut="regular" aria-label="s" />);
    expect(sectorPath(byDefault)).toBe(sectorPath(explicit));
  });

  it("keeps the band proportional across the size ladder — it is a ratio, not a pixel column", () => {
    /* `xs` is outer 80, so `thin` is 52 rather than `md`'s 78. A fixed band would read as thick at
       `xs` and hairline at `lg`. */
    const { container } = render(<PieChart data={SLICES} donut="thin" size="xs" aria-label="s" />);
    expect(sectorPath(container)).toContain("A 52,52");
  });

  it("makes `size` change the geometry — it sets the height too", () => {
    const { container: xs } = render(<PieChart data={SLICES} size="xs" aria-label="s" />);
    const { container: lg } = render(<PieChart data={SLICES} size="lg" aria-label="s" />);
    expect(sectorPath(xs)).not.toBe(sectorPath(lg));
  });

  it("renders the empty message and mounts NO engine", () => {
    const { container, getByText } = render(<PieChart data={[]} emptyMessage="No sources" aria-label="s" />);
    expect(getByText("No sources")).toBeInTheDocument();
    expect(container.querySelector("svg.recharts-surface")).toBeNull();
  });

  it("leaves the slice group untabbable — `rootTabIndex` is Pie's own, not the frame's", () => {
    const { container } = render(<PieChart data={SLICES} aria-label="s" />);
    // `<Pie>` reads `rootTabIndex` (default 0) independently of the root's `accessibilityLayer`, so
    // turning the layer off in ChartFrame does NOT cover this one.
    expect(container.querySelectorAll("[tabindex='0']").length).toBe(0);
  });

  it("has no axe violations", async () => {
    const { container } = render(<PieChart data={SLICES} aria-label="Traffic sources" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
