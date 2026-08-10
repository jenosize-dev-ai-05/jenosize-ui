/**
 * `<LineChart>` — a real `<Line>`, its stroke treatments, and the degenerate one-point case.
 *
 * **`stubChartSize()` is load-bearing** — see the note in `AreaChart.test.tsx`.
 */

import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { stubChartSize } from "../../test/chart-size";

import { LineChart } from "./LineChart";

const ROWS = [
  { week: "W1", api: 99.2, worker: 98.4 },
  { week: "W2", api: 99.6, worker: 99.1 },
  { week: "W3", api: 98.9, worker: 99.4 },
];

const TWO = [
  { key: "api", label: "API" },
  { key: "worker", label: "Worker" },
] as const;

let restore: () => void;
beforeAll(() => {
  restore = stubChartSize();
});
afterAll(() => {
  restore();
});

describe("LineChart", () => {
  /** Delete `stubChartSize()` above and this must go red. */
  it("actually paints", () => {
    const { container } = render(<LineChart data={ROWS} x="week" series={TWO} aria-label="Uptime" />);
    expect(container.querySelectorAll("g.recharts-line")).toHaveLength(2);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
  });

  it("renders a real <Line>, never an area with no fill — so it carries no area clip hack", () => {
    const { container } = render(<LineChart data={ROWS} x="week" series={TWO} aria-label="v" />);
    expect(container.querySelectorAll("g.recharts-area")).toHaveLength(0);
    expect(container.querySelectorAll("path.recharts-area-area")).toHaveLength(0);
  });

  it("draws a dot at every point only when asked", () => {
    const { container: bare } = render(<LineChart data={ROWS} x="week" series={[{ key: "api", label: "API" }]} aria-label="v" />);
    expect(bare.querySelectorAll(":scope g.recharts-line-dots circle")).toHaveLength(0);

    const { container: dotted } = render(<LineChart data={ROWS} x="week" series={[{ key: "api", label: "API" }]} dots aria-label="v" />);
    expect(dotted.querySelectorAll(":scope g.recharts-line-dots circle")).toHaveLength(ROWS.length);
  });

  it("applies the dashed stroke for `dashed`", () => {
    const { container } = render(<LineChart data={ROWS} x="week" series={[{ key: "api", label: "API" }]} dashed aria-label="v" />);
    const curve = container.querySelector("path.recharts-curve");
    expect(curve).toHaveAttribute("stroke-dasharray", "6 4");
    expect(curve).toHaveAttribute("stroke-linecap", "butt");
  });

  it("never dashes the DOTS of a dashed line — recharts spreads the line's svg props onto every dot", () => {
    const { container } = render(<LineChart data={ROWS} x="week" series={[{ key: "api", label: "API" }]} dashed dots aria-label="v" />);
    const dots = container.querySelectorAll(":scope g.recharts-line-dots circle");
    expect(dots).toHaveLength(ROWS.length);
    for (const d of dots) expect(d).toHaveAttribute("stroke-dasharray", "none");
  });

  it("still draws something for a SINGLE data point", () => {
    const { container } = render(<LineChart data={[{ week: "W1", api: 99.2 }]} x="week" series={[{ key: "api", label: "API" }]} dots aria-label="v" />);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
    expect(container.querySelectorAll(":scope g.recharts-line-dots circle")).toHaveLength(1);
  });

  it("renders the empty message and mounts NO engine", () => {
    const { container, getByText } = render(<LineChart data={[]} x="week" series={TWO} emptyMessage="No runs yet" aria-label="v" />);
    expect(getByText("No runs yet")).toBeInTheDocument();
    expect(container.querySelector("svg.recharts-surface")).toBeNull();
  });

  it("has no axe violations", async () => {
    const { container } = render(<LineChart data={ROWS} x="week" series={TWO} dots aria-label="Uptime" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
