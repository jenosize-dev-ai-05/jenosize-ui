/**
 * `<RadarChart>` — polygons, spoke labels at any count, and the jsdom guard on the measured tick.
 *
 * **`stubChartSize()` is load-bearing** — see the note in `AreaChart.test.tsx`.
 */

import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { token } from "../../lib/token";
import { stubChartSize } from "../../test/chart-size";

import { RadarChart } from "./RadarChart";

const SPOKES = [
  { skill: "Speed", a: 80, b: 40 },
  { skill: "Power", a: 60, b: 90 },
  { skill: "Range", a: 70, b: 55 },
  { skill: "Aim", a: 50, b: 75 },
  { skill: "Grit", a: 90, b: 65 },
];

const TWO = [
  { key: "a", label: "This year" },
  { key: "b", label: "Last year" },
] as const;

/** The `d` of a radar's first polygon — a different domain must reshape it. */
const polygonPath = (c: Element) => c.querySelector(":scope path.recharts-polygon")?.getAttribute("d") ?? "";

let restore: () => void;
beforeAll(() => {
  restore = stubChartSize();
});
afterAll(() => {
  restore();
});

const ringCount = (c: Element) => c.querySelectorAll(":scope .recharts-polar-grid-concentric-polygon").length;
const pills = (c: Element) => [...c.querySelectorAll(":scope .recharts-polar-radius-axis .recharts-text tspan")].map((t) => t.textContent);

describe("RadarChart", () => {
  /** Delete `stubChartSize()` above and this must go red. */
  it("actually paints", () => {
    const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} aria-label="Skills" />);
    expect(container.querySelectorAll("path.recharts-polygon")).toHaveLength(2);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
  });

  it("labels every spoke, at 5 and at 9 — the reference's index-based nudge is NOT reproduced", () => {
    const { container: five } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} aria-label="s" />);
    expect(five.querySelectorAll(":scope .recharts-polar-angle-axis .recharts-text")).toHaveLength(5);

    const nine = Array.from({ length: 9 }, (_, i) => ({ skill: `S${i}`, a: 10 * i + 5, b: 90 - 5 * i }));
    const { container: many } = render(<RadarChart data={nine} angle="skill" series={TWO} aria-label="s" />);
    expect(many.querySelectorAll(":scope .recharts-polar-angle-axis .recharts-text")).toHaveLength(9);
  });

  it("draws 4 grid rings by default — the ring count and the pill values are ONE knob", () => {
    // 4 rings is 3 gaps and 100/3 is not round, so the default trades round labels for spacing.
    const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} max={100} aria-label="s" />);
    expect(ringCount(container)).toBe(4);
    expect(pills(container)).toEqual(["0", "35", "70", "100"]);
  });

  it("lets `gridRings` retune the grid — and 3 or 5 is what buys round labels back", () => {
    const { container: three } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} max={100} gridRings={3} aria-label="s" />);
    expect(ringCount(three)).toBe(3);
    expect(pills(three)).toEqual(["0", "50", "100"]);

    const { container: five } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} max={100} gridRings={5} aria-label="s" />);
    expect(ringCount(five)).toBe(5);
    expect(pills(five)).toEqual(["0", "25", "50", "75", "100"]);
  });

  it("warns when `gridRings` is under the floor the engine silently absorbs", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      // `tickCount={1}` renders the same two ticks as `{2}`, so a 1 is ignored rather than obeyed.
      const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} max={100} gridRings={1} aria-label="s" />);
      expect(ringCount(container)).toBe(2);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("`gridRings` must be an integer of at least 2"));
    } finally {
      warn.mockRestore();
    }
  });

  it("does not throw when `getBBox` is absent — the pill falls back to a fixed rect", () => {
    // jsdom ships no `getBBox`; an unguarded `text.getBBox()` would take this whole file down.
    expect(() => {
      const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} aria-label="s" />);
      expect(container.querySelectorAll("rect").length).toBeGreaterThan(0);
    }).not.toThrow();
  });

  it("paints distinct hues when asked — overlapping monochrome polygons are hard to separate", () => {
    /* The colour is an inline `style`, not a class: recharts puts `className` on the root `<g>` but
       spreads the filtered SVG props — `style` among them — onto the polygon `<path>` itself. */
    const chosen = [token("utility-brand-600"), token("utility-blue-600")];
    const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} palette={chosen} aria-label="s" />);
    const marks = [...container.querySelectorAll("path.recharts-polygon")].map((el) => (el as SVGElement).style.color);
    expect(marks).toEqual(chosen);
  });

  it("makes `max` change the geometry — two radars are only comparable on a fixed domain", () => {
    const { container: auto } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} max="auto" aria-label="s" />);
    const { container: fixed } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} max={200} aria-label="s" />);
    expect(polygonPath(auto)).not.toBe(polygonPath(fixed));
  });

  it("ships every value in a screen-reader table", () => {
    const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} aria-label="Skills" />);
    const table = container.querySelector(":scope .sr-only table")!;
    expect([...table.querySelectorAll(":scope thead th")].map((th) => th.textContent)).toEqual(["skill", "This year", "Last year"]);
    expect(table.textContent).toContain("Speed");
  });

  it.each(["top", "right", "bottom", "left"] as const)("lays a `%s` legend out in flow, never inside the engine's surface", (placement) => {
    /* The radar's radius IS relative, so it shrinks — but its spoke labels are painted outside that
       ring, and a wrapped in-surface legend landed on them. */
    const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} legend={placement} aria-label="s" />);
    expect(container.querySelector(":scope figure ul")).not.toBeNull();
    expect(container.querySelector(":scope .recharts-legend-wrapper")).toBeNull();
  });

  it("renders no legend at all for `none`", () => {
    const { container } = render(<RadarChart data={SPOKES} angle="skill" series={TWO} legend="none" aria-label="s" />);
    expect(container.querySelector(":scope figure ul")).toBeNull();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <RadarChart data={SPOKES} angle="skill" series={TWO} palette={[token("utility-brand-600"), token("utility-blue-600")]} aria-label="Skills" />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
