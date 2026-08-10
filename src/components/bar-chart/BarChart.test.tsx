/**
 * `<BarChart>` — stacking, the layout swap, the derived zero rule, and the banded category axis.
 *
 * **`stubChartSize()` is load-bearing** — see the note in `AreaChart.test.tsx`. `it("actually
 * paints")` is the guard.
 */

import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { stubChartSize } from "../../test/chart-size";

import { BarChart } from "./BarChart";

const ROWS = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
];

const TWO = [
  { key: "desktop", label: "Desktop" },
  { key: "mobile", label: "Mobile" },
] as const;

/** Unequal runs on purpose — the case a collapsed group domain places wrongly. */
const BANDED = [
  { quarter: "Q1", month: "Jan", revenue: 40 },
  { quarter: "Q1", month: "Feb", revenue: 52 },
  { quarter: "Q2", month: "Mar", revenue: 47 },
  { quarter: "Q2", month: "Apr", revenue: 61 },
  { quarter: "Q2", month: "May", revenue: 55 },
  { quarter: "Q2", month: "Jun", revenue: 68 },
];

const REVENUE = [{ key: "revenue", label: "Revenue" }] as const;

/** A rounded corner shows up as an arc command in the rectangle's path; a square one has none. */
const roundedBars = (container: Element) =>
  [...container.querySelectorAll("g.recharts-bar")].filter((group) =>
    [...group.querySelectorAll(":scope path.recharts-rectangle")].some((p) => /[Aa]/.test(p.getAttribute("d") ?? ""))
  ).length;

let restore: () => void;
beforeAll(() => {
  restore = stubChartSize();
});
afterAll(() => {
  restore();
});

describe("BarChart", () => {
  /** Delete `stubChartSize()` above and this must go red. */
  it("actually paints", () => {
    const { container } = render(<BarChart data={ROWS} x="month" series={TWO} aria-label="Visitors" />);
    expect(container.querySelectorAll("g.recharts-bar")).toHaveLength(2);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
  });

  it("caps only the TOPMOST member of a stack — not every member", () => {
    const { container } = render(<BarChart data={ROWS} x="month" series={TWO} stacked aria-label="v" />);
    expect(container.querySelectorAll("g.recharts-bar")).toHaveLength(2);
    expect(roundedBars(container)).toBe(1);
  });

  it("caps every bar when grouped, because each one has its own top", () => {
    const { container } = render(<BarChart data={ROWS} x="month" series={TWO} aria-label="v" />);
    expect(roundedBars(container)).toBe(2);
  });

  it('moves the CATEGORY axis to Y for `layout="bars"`', () => {
    const { container } = render(<BarChart data={ROWS} x="month" series={TWO} layout="bars" aria-label="v" />);
    // One Y tick per row is the axis-role swap made visible. The tick COUNT rather than the label
    // text is deliberate: jsdom drops a vertical-layout axis' tick labels even for a bare recharts
    // chart, because it measures the text and gets zero.
    expect(container.querySelectorAll(":scope .recharts-yAxis .recharts-cartesian-axis-tick")).toHaveLength(ROWS.length);
    expect(container.querySelectorAll("g.recharts-bar")).toHaveLength(2);
  });

  it("draws a zero rule only when the domain crosses zero", () => {
    const negative = [
      { month: "Jan", net: -50 },
      { month: "Feb", net: 120 },
    ];
    const { container: crossing } = render(<BarChart data={negative} x="month" series={[{ key: "net", label: "Net" }]} aria-label="v" />);
    expect(crossing.querySelectorAll("line.recharts-reference-line-line")).toHaveLength(1);

    const { container: positive } = render(<BarChart data={ROWS} x="month" series={TWO} aria-label="v" />);
    expect(positive.querySelectorAll("line.recharts-reference-line-line")).toHaveLength(0);
  });

  describe("the banded category axis", () => {
    it("adds a SECOND category axis and one label per run", () => {
      const { container } = render(<BarChart data={BANDED} x="month" xGroup="quarter" series={REVENUE} legend="none" aria-label="v" />);
      expect(container.querySelectorAll(":scope .recharts-xAxis")).toHaveLength(2);
      const labels = [...container.querySelectorAll(":scope svg text")].map((t) => t.textContent).filter((t) => t === "Q1" || t === "Q2");
      expect(labels).toEqual(["Q1", "Q2"]);
    });

    it('follows the category axis to the LEFT under `layout="bars"`', () => {
      const { container } = render(<BarChart data={BANDED} x="month" xGroup="quarter" layout="bars" series={REVENUE} legend="none" aria-label="v" />);
      expect(container.querySelectorAll(":scope .recharts-yAxis")).toHaveLength(2);
      const labels = [...container.querySelectorAll(":scope svg text")].map((t) => t.textContent).filter((t) => t === "Q1" || t === "Q2");
      expect(labels).toEqual(["Q1", "Q2"]);
    });

    it("carries the group into the screen-reader table as a real column", () => {
      const { container } = render(<BarChart data={BANDED} x="month" xGroup="quarter" series={REVENUE} aria-label="v" />);
      const table = container.querySelector(":scope .sr-only table")!;
      expect([...table.querySelectorAll(":scope thead th")].map((th) => th.textContent)).toEqual(["month", "quarter", "Revenue"]);
      expect([...table.querySelectorAll(":scope tbody tr")][0]?.textContent).toContain("Q1");
    });

    it("adds no second axis when `xGroup` is absent", () => {
      const { container } = render(<BarChart data={BANDED} x="month" series={REVENUE} legend="none" aria-label="v" />);
      expect(container.querySelectorAll(":scope .recharts-xAxis")).toHaveLength(1);
    });
  });

  it("has no axe violations", async () => {
    const { container } = render(<BarChart data={BANDED} x="month" xGroup="quarter" series={REVENUE} stacked aria-label="Revenue" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
