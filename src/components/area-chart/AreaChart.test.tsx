/**
 * `<AreaChart>` — marks, fills, gradients, and the screen-reader table.
 *
 * **`stubChartSize()` is load-bearing.** Recharts renders nothing at 0×0, which is what jsdom
 * reports, so without it every query below finds an empty DOM and passes vacuously. `it("actually
 * paints")` is the guard that proves the stub still works — if it can be deleted and this file stays
 * green, nothing else here means anything.
 */

import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { token } from "../../lib/token";
import { stubChartSize } from "../../test/chart-size";

import { AreaChart } from "./AreaChart";

const ROWS = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
];

const TWO = [
  { key: "desktop", label: "Desktop" },
  { key: "mobile", label: "Mobile" },
] as const;

const THREE_ROWS = [
  { month: "Jan", a: 10, b: 20, c: 30 },
  { month: "Feb", a: 15, b: 25, c: 35 },
];

const THREE = [
  { key: "a", label: "A" },
  { key: "b", label: "B" },
  { key: "c", label: "C" },
] as const;

/** The `d` of a chart's first area curve — two different columns must draw two different curves. */
const areaCurve = (el: Element) => el.querySelector(":scope path.recharts-area-curve")?.getAttribute("d");

const marks = (container: Element) => [...container.querySelectorAll("g.recharts-area")];

/* The series colour is an inline `style`, and it lands on the PAINTED path rather than on the root
   `<g>`: recharts names `className` explicitly when it builds the Layer, but spreads the filtered
   SVG props — `style` among them — onto `.recharts-area-area` / `.recharts-area-curve`. */
const markColors = (container: Element) => [...container.querySelectorAll("path.recharts-area-curve")].map((el) => (el as SVGElement).style.color);

let restore: () => void;
beforeAll(() => {
  restore = stubChartSize();
});
afterAll(() => {
  restore();
});

describe("AreaChart", () => {
  /** Delete `stubChartSize()` above and this must go red. */
  it("actually paints", () => {
    const { container } = render(<AreaChart data={ROWS} x="month" series={TWO} aria-label="Visitors" />);
    expect(container.querySelectorAll("g.recharts-area")).toHaveLength(2);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
  });

  it("plots the column each `key` names", () => {
    const { container: mobile } = render(<AreaChart data={ROWS} x="month" series={[{ key: "mobile", label: "Mobile" }]} aria-label="v" />);
    const { container: desktop } = render(<AreaChart data={ROWS} x="month" series={[{ key: "desktop", label: "Desktop" }]} aria-label="v" />);
    expect(areaCurve(mobile)).toBeTruthy();
    expect(areaCurve(mobile)).not.toBe(areaCurve(desktop));
  });

  it("walks the brand ramp in series order, and lets an explicit colour win", () => {
    const { container: ramp } = render(<AreaChart data={THREE_ROWS} x="month" series={THREE} aria-label="v" />);
    expect(markColors(ramp)).toEqual([token("utility-brand-700"), token("utility-brand-600"), token("utility-brand-500")]);

    const { container: mixed } = render(
      <AreaChart
        data={THREE_ROWS}
        x="month"
        series={[
          { key: "a", label: "A" },
          { key: "b", label: "B", color: token("utility-red-600") },
          { key: "c", label: "C" },
        ]}
        aria-label="v"
      />
    );
    expect(markColors(mixed)).toEqual([token("utility-brand-700"), token("utility-red-600"), token("utility-brand-500")]);
  });

  it("gives every filled series its OWN gradient — the reference reuses one for all of them", () => {
    const { container } = render(<AreaChart data={THREE_ROWS} x="month" series={THREE} aria-label="v" />);
    const gradients = [...container.querySelectorAll("linearGradient")];
    expect(gradients).toHaveLength(3);
    expect(gradients.map((g) => (g as unknown as SVGElement).style.color)).toEqual([
      token("utility-brand-700"),
      token("utility-brand-600"),
      token("utility-brand-500"),
    ]);
  });

  it("emits no gradient at all for the non-gradient fills", () => {
    const { container: solid } = render(<AreaChart data={ROWS} x="month" series={TWO} fill="solid" aria-label="v" />);
    expect(solid.querySelectorAll("linearGradient")).toHaveLength(0);

    const { container: none } = render(<AreaChart data={ROWS} x="month" series={TWO} fill="none" aria-label="v" />);
    expect(none.querySelectorAll("linearGradient")).toHaveLength(0);
    expect([...none.querySelectorAll("path.recharts-area-area")].every((p) => p.getAttribute("fill") === "none")).toBe(true);
  });

  it('promotes `fill="none"` to solid when stacked — a stacked outline is unreadable', () => {
    const { container } = render(<AreaChart data={ROWS} x="month" series={TWO} fill="none" stacked aria-label="v" />);
    // Promoted, so the areas are filled rather than hollow.
    expect([...container.querySelectorAll("path.recharts-area-area")].some((p) => p.getAttribute("fill") !== "none")).toBe(true);
  });

  /*
   * Token matching, not `toContain` — `translate-y-1.5` contains `translate-y-1`, and the two halves
   * of the detached recipe (the 6px shove and the 6px bottom clip) are one decision, so both are
   * asserted and both must vanish together.
   */
  it("`band` shoves the fill off its line, and `flush` removes BOTH halves of that", () => {
    const OFFSET = "[&_.recharts-area-area]:translate-y-1.5";
    const CLIP = "[&_.recharts-area-area]:[clip-path:inset(0_0_6px_0)]";

    const { container: detached } = render(<AreaChart data={ROWS} x="month" series={TWO} aria-label="v" />);
    expect(marks(detached).every((el) => el.classList.contains(OFFSET) && el.classList.contains(CLIP))).toBe(true);

    const { container: flush } = render(<AreaChart data={ROWS} x="month" series={TWO} band="flush" aria-label="v" />);
    expect(marks(flush)).toHaveLength(2);
    expect(marks(flush).some((el) => el.classList.contains(OFFSET) || el.classList.contains(CLIP))).toBe(false);
  });

  it("renders the empty message and mounts NO engine", () => {
    const { container, getByText } = render(<AreaChart data={[]} x="month" series={TWO} emptyMessage="Nothing yet" aria-label="v" />);
    expect(getByText("Nothing yet")).toBeInTheDocument();
    expect(container.querySelector("svg.recharts-surface")).toBeNull();
  });

  it("ships every value in a screen-reader table, formatted by the SAME `formatValue`", () => {
    const { container } = render(<AreaChart data={ROWS} x="month" xLabel="Month" series={TWO} formatValue={(v) => `$${v}k`} aria-label="Visitors by device" />);
    const table = container.querySelector(":scope .sr-only table")!;
    expect(table.querySelector(":scope caption")?.textContent).toBe("Visitors by device");
    expect([...table.querySelectorAll(":scope thead th")].map((th) => th.textContent)).toEqual(["Month", "Desktop", "Mobile"]);
    expect([...table.querySelectorAll(":scope tbody tr")].map((tr) => [...tr.querySelectorAll(":scope th,:scope td")].map((c) => c.textContent))).toEqual([
      ["Jan", "$186k", "$80k"],
      ["Feb", "$305k", "$200k"],
      ["Mar", "$237k", "$120k"],
    ]);
  });

  it("has no axe violations", async () => {
    const { container } = render(<AreaChart data={ROWS} x="month" series={TWO} aria-label="Visitors" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
