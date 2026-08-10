/**
 * The banded-axis run maths.
 *
 * These are the assertions that would have caught the trap the spike found: the labels must land at
 * each run's TRUE centre, which for unequal groups is not where an evenly-spread group domain would
 * put them. The maths is unit-tested here; the pixel result is a browser/visual-gate check.
 */

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BandTick, toBands } from "./band";

describe("toBands", () => {
  it("collapses adjacent equal values into one run", () => {
    expect(toBands(["Q1", "Q1", "Q1", "Q2", "Q2", "Q2"])).toEqual([
      { label: "Q1", startIndex: 0, endIndex: 2 },
      { label: "Q2", startIndex: 3, endIndex: 5 },
    ]);
  });

  it("handles UNEQUAL runs — the case an evenly-spread group domain gets wrong", () => {
    expect(toBands(["Q1", "Q1", "Q2", "Q2", "Q2", "Q2"])).toEqual([
      { label: "Q1", startIndex: 0, endIndex: 1 },
      { label: "Q2", startIndex: 2, endIndex: 5 },
    ]);
  });

  it("keeps two NON-ADJACENT runs of the same label separate — data order is the truth", () => {
    expect(toBands(["A", "A", "B", "A"])).toEqual([
      { label: "A", startIndex: 0, endIndex: 1 },
      { label: "B", startIndex: 2, endIndex: 2 },
      { label: "A", startIndex: 3, endIndex: 3 },
    ]);
  });

  it("gives a blank group its own band rather than merging it into a neighbour", () => {
    expect(toBands(["Q1", "", "Q1"])).toEqual([
      { label: "Q1", startIndex: 0, endIndex: 0 },
      { label: "", startIndex: 1, endIndex: 1 },
      { label: "Q1", startIndex: 2, endIndex: 2 },
    ]);
  });

  it("returns nothing for no rows", () => {
    expect(toBands([])).toEqual([]);
  });
});

/** Render one tick at a known index and read back where it put its label. */
function labelX(bands: ReturnType<typeof toBands>, index: number) {
  // 6 categories over an 830px plot — the geometry measured off a real chart.
  const width = 830;
  const visibleTicksCount = 6;
  const bandSize = width / visibleTicksCount;
  // Recharts places a category tick at the centre of its own slot.
  const tickX = 65 + bandSize * (index + 0.5);
  const { container } = render(
    <svg>
      <BandTick x={tickX} y={0} width={width} visibleTicksCount={visibleTicksCount} index={index} bands={bands} />
    </svg>
  );
  const text = container.querySelector("text");
  return text ? Number(text.getAttribute("x")) : null;
}

describe("BandTick placement", () => {
  const unequal = toBands(["Q1", "Q1", "Q2", "Q2", "Q2", "Q2"]);

  it("draws only at a run's FIRST member", () => {
    expect(labelX(unequal, 0)).not.toBeNull();
    expect(labelX(unequal, 2)).not.toBeNull();
    // Every other category is inside a run and has nothing to say.
    for (const index of [1, 3, 4, 5]) expect(labelX(unequal, index)).toBeNull();
  });

  it("centres each label over its OWN run, not over an even split", () => {
    const bandSize = 830 / 6;
    const centre = (start: number, end: number) => 65 + bandSize * ((start + end) / 2 + 0.5);

    // Q1 spans categories 0–1, Q2 spans 2–5.
    expect(labelX(unequal, 0)).toBeCloseTo(centre(0, 1), 5);
    expect(labelX(unequal, 2)).toBeCloseTo(centre(2, 5), 5);

    // And the whole point: those are NOT the quarter/three-quarter marks an evenly-spread group
    // domain would produce for two groups.
    const evenlySpread = [65 + 830 * 0.25, 65 + 830 * 0.75];
    expect(labelX(unequal, 0)).not.toBeCloseTo(evenlySpread[0]!, 0);
    expect(labelX(unequal, 2)).not.toBeCloseTo(evenlySpread[1]!, 0);
  });

  it("centres an EVEN-length run between its two middle members", () => {
    const twoByTwo = toBands(["A", "A", "B", "B", "B", "B"]);
    const bandSize = 830 / 6;
    // A spans 0–1, so its centre is the boundary between them.
    expect(labelX(twoByTwo, 0)).toBeCloseTo(65 + bandSize * 1, 5);
  });

  it("rules between runs but never before the first", () => {
    const first = render(
      <svg>
        <BandTick x={100} y={0} width={830} visibleTicksCount={6} index={0} bands={unequal} />
      </svg>
    );
    expect(first.container.querySelector("line")).toBeNull();

    const second = render(
      <svg>
        <BandTick x={100} y={0} width={830} visibleTicksCount={6} index={2} bands={unequal} />
      </svg>
    );
    expect(second.container.querySelector("line")).not.toBeNull();
  });
});
