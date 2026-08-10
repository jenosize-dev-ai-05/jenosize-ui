/**
 * Phase-1 proof: a chart can render at all in jsdom, the empty state mounts no engine, and two
 * frames on one page do not share a gradient scope.
 *
 * The first test is the load-bearing one. If it can be deleted — or if `stubChartSize()` can be
 * removed — and the file stays green, then the harness is lying and every later chart test is
 * worthless, because recharts renders an empty DOM at jsdom's 0×0 and every query would find nothing.
 */

import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { stubChartSize } from "../../test/chart-size";

import { ChartFrame } from "./ChartFrame";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "./primitives";

import type { ChartLegendSide } from "./types";

const DATA = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
];

let restore: () => void;
beforeAll(() => {
  restore = stubChartSize();
});
afterAll(() => {
  restore();
});

function Fixture({ empty = false, id, legendPlacement }: { empty?: boolean; id?: string; legendPlacement?: ChartLegendSide }) {
  return (
    <ChartFrame
      component="AreaChart"
      ariaLabel={id ?? "Visitors"}
      height={240}
      isEmpty={empty}
      emptyMessage="No data to display"
      legendPlacement={legendPlacement}
      legend={legendPlacement ? <ul data-testid="legend" /> : undefined}
    >
      {(gid) => (
        <AreaChart data={empty ? [] : DATA}>
          <defs>
            <linearGradient id={`${gid}-0`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="currentColor" stopOpacity="0.7" />
              <stop offset="95%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="currentColor" />
          <XAxis dataKey="month" />
          <YAxis />
          <Area dataKey="desktop" type="monotone" stroke="currentColor" fill={`url(#${gid}-0)`} isAnimationActive={false} />
          <Area dataKey="mobile" type="monotone" stroke="currentColor" fill="none" isAnimationActive={false} />
        </AreaChart>
      )}
    </ChartFrame>
  );
}

describe("ChartFrame", () => {
  /** Delete `stubChartSize()` above and this must go red, or nothing else in the suite means anything. */
  it("actually paints — the engine renders marks, not an empty box", () => {
    const { container } = render(<Fixture />);
    // One `<Area>` emits TWO `.recharts-curve` paths — the filled body and the stroked outline —
    // so two series is four. Counting groups is the stabler statement of "two series painted".
    expect(container.querySelectorAll("g.recharts-area").length).toBe(2);
    expect(container.querySelectorAll("path.recharts-curve").length).toBe(4);
    expect(container.querySelector("svg.recharts-surface")).not.toBeNull();
  });

  it("renders a figure named by aria-label", () => {
    const { container } = render(<Fixture />);
    const figure = container.querySelector("figure");
    expect(figure).toHaveAttribute("aria-label", "Visitors");
  });

  it("renders the empty message and mounts NO engine when there is no data", () => {
    const { container, getByText } = render(<Fixture empty />);
    expect(getByText("No data to display")).toBeInTheDocument();
    expect(container.querySelector("svg.recharts-surface")).toBeNull();
    expect(container.querySelectorAll("path.recharts-curve").length).toBe(0);
  });

  it("leaves NOTHING focusable inside the aria-hidden plot", () => {
    const { container } = render(<Fixture />);
    const plot = container.querySelector("[aria-hidden='true']");

    // recharts 3 defaults `accessibilityLayer` to TRUE, which puts `tabindex="0"` +
    // `role="application"` on the surface: a UA focus ring around the whole chart, inside a subtree
    // that claims to be hidden. The frame's clone turns it off for every chart in the family.
    //
    // Matched on `tabindex="0"`, not on the attribute: recharts stamps `tabindex="-1"` on its dozen
    // internal z-index layer groups, and those are neither tabbable nor ours to remove.
    expect(plot?.querySelectorAll("[tabindex='0']").length).toBe(0);
    expect(container.querySelector("svg.recharts-surface")).not.toHaveAttribute("role");

    // The `-1` layers are the other half of the same defect: unconfigurable, click-focusable in a
    // real browser, and each one drew a UA ring around its own bbox. jsdom paints nothing, so the
    // class is the only thing assertable here — the proof is the measured `outline` in Chrome.
    expect(plot).toHaveClass("[&_:focus]:outline-none");
  });

  /*
   * The legend's placement. Every chart routes through here now — recharts' `<Legend>` is in no
   * chart's tree — so these four cases are the whole family's layout, asserted once.
   */
  it.each([
    ["top", true, false],
    ["left", true, true],
    ["right", false, true],
    ["bottom", false, false],
  ] as const)("puts a `%s` legend %s the plot, in flow", (placement, legendFirst, isRow) => {
    const { container, getByTestId } = render(<Fixture legendPlacement={placement} />);

    // In flow, never in the engine's surface — that reservation is what a polar plot cannot pay.
    expect(container.querySelector(".recharts-legend-wrapper")).toBeNull();

    const row = getByTestId("legend").closest("div")?.parentElement;
    expect(row?.className.includes("flex-row")).toBe(isRow);

    // DOM order IS the visual order: `top`/`left` render the legend before the plot.
    const plot = container.querySelector("div[style*='height']");
    const legendBox = getByTestId("legend").closest("div");
    expect(legendBox?.compareDocumentPosition(plot!) === Node.DOCUMENT_POSITION_FOLLOWING).toBe(legendFirst);
  });

  it("drops the legend with the plot when there is no data — a key to nothing is chrome", () => {
    const { queryByTestId } = render(<Fixture empty legendPlacement="right" />);
    expect(queryByTestId("legend")).toBeNull();
  });

  it("scopes every gradient id per instance — two charts on one page never collide", () => {
    const { container } = render(
      <>
        <Fixture id="first" />
        <Fixture id="second" />
      </>
    );

    const figures = [...container.querySelectorAll("figure")];
    expect(figures).toHaveLength(2);

    const ids = figures.map((f) => f.querySelector("linearGradient")?.getAttribute("id"));
    expect(ids[0]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);

    // And each figure's gradient-filled area references ITS OWN gradient, not the other's. Query
    // per figure — a page-wide query mixes in the `fill="none"` sibling series and reads as a bug.
    for (const [i, figure] of figures.entries()) {
      const filled = figure.querySelector("path.recharts-area-area");
      expect(filled).toHaveAttribute("fill", `url(#${ids[i]})`);
    }
  });
});
