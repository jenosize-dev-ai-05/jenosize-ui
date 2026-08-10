/**
 * `<RadialChart>` — ring order, the centre readout, and the arc domain.
 *
 * **`stubChartSize()` is load-bearing** — see the note in `AreaChart.test.tsx`.
 */

import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { stubChartSize } from "../../test/chart-size";
import { RADIAL_SIZE } from "../chart/shared";

import { RadialChart } from "./RadialChart";

const RINGS = [
  { label: "Inner", value: 300 },
  { label: "Middle", value: 600 },
  { label: "Outer", value: 900 },
];

/** Every arc command in a sector's path carries its radius as `A rx ry …`; the largest is the ring's. */
const radii = (container: Element) =>
  [...container.querySelectorAll(":scope .recharts-radial-bar-sector")].map((p) =>
    Math.max(...Array.from((p.getAttribute("d") ?? "").matchAll(/A\s*([\d.]+)/g), (m) => Number(m[1])))
  );

/** The `d` of a gauge's first ring — a different domain must reshape it. */
const arcPath = (el: Element) => el.querySelector(":scope .recharts-radial-bar-sector")?.getAttribute("d") ?? "";

let restore: () => void;
beforeAll(() => {
  restore = stubChartSize();
});
afterAll(() => {
  restore();
});

describe("RadialChart", () => {
  /** Delete `stubChartSize()` above and this must go red. */
  it("actually paints", () => {
    const { container } = render(<RadialChart data={RINGS} aria-label="Activity" />);
    expect(container.querySelectorAll(".recharts-radial-bar-sector").length).toBeGreaterThan(0);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
  });

  it("orders rings INSIDE-OUT, so the legend read top-down matches them", () => {
    const { container } = render(<RadialChart data={RINGS} aria-label="Activity" />);
    const r = radii(container);
    expect(r).toHaveLength(3);
    // Strictly increasing IS the claim — stated directly rather than against a sorted copy, which
    // would also pass on a flat run of equal radii.
    expect(r.every((v, i) => i === 0 || v > (r[i - 1] ?? 0))).toBe(true);
  });

  it("paints the centre readout as SVG text inside the ring", () => {
    const { container } = render(<RadialChart data={[{ label: "Active", value: 400 }]} label="40%" description="Active users" aria-label="a" />);
    const text = container.querySelector(":scope svg.recharts-surface text")?.textContent ?? "";
    expect(text).toContain("40%");
    expect(text).toContain("Active users");
  });

  it("draws no centre readout when neither `label` nor `description` is given", () => {
    const { container } = render(<RadialChart data={RINGS} legend="none" aria-label="a" />);
    expect(container.querySelector(":scope svg.recharts-surface text")).toBeNull();
  });

  it("makes `max` change the arc geometry — it is what turns a value into a proportion", () => {
    const data = [{ label: "Done", value: 25 }];
    const { container: auto } = render(<RadialChart data={data} max="auto" aria-label="a" />);
    const { container: fixed } = render(<RadialChart data={data} max={100} aria-label="a" />);
    expect(arcPath(auto)).not.toBe(arcPath(fixed));
  });

  it("drops the backing ring for `track={false}`", () => {
    const { container: on } = render(<RadialChart data={RINGS} aria-label="a" />);
    const { container: off } = render(<RadialChart data={RINGS} track={false} aria-label="a" />);
    expect(on.querySelectorAll(".recharts-radial-bar-background-sector").length).toBeGreaterThan(0);
    expect(off.querySelectorAll(".recharts-radial-bar-background-sector")).toHaveLength(0);
  });

  it.each(["top", "right", "bottom", "left"] as const)("lays a `%s` legend out in flow, never inside the engine's surface", (placement) => {
    /* A gauge's radius is a FIXED pixel ladder (`RADIAL_SIZE`), so it cannot shrink into the space an
       in-surface legend takes from the plot area — a wrapped one was drawn over the rings, and a
       vertical one sat at the container's right edge while the gauge re-centred in the remainder. */
    const { container } = render(<RadialChart data={RINGS} legend={placement} aria-label="a" />);
    expect(container.querySelector(":scope figure ul")).not.toBeNull();
    expect(container.querySelector(":scope .recharts-legend-wrapper")).toBeNull();
  });

  it("renders no legend at all for `none`", () => {
    const { container } = render(<RadialChart data={RINGS} legend="none" aria-label="a" />);
    expect(container.querySelector(":scope figure ul")).toBeNull();
  });

  it("sizes its box to the gauge — `height` IS the diameter at every step", () => {
    /* The reference's heights ran 24px taller than the ring, and that dead space is what made a
       legend 8px from the BOX look ~40px from the ink. Asserted on the ladder rather than on a
       rendered box, because jsdom lays nothing out. */
    for (const step of ["xs", "sm", "md", "lg"] as const) {
      expect(RADIAL_SIZE[step].height).toBe(RADIAL_SIZE[step].outer * 2);
    }
  });

  it("has no axe violations", async () => {
    const { container } = render(<RadialChart data={RINGS} label="65%" description="Capacity" aria-label="Capacity" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
