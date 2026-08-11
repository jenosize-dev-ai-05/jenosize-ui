/**
 * `ChartTooltipContent` — the shared tooltip body, tested directly.
 *
 * It lives here rather than in a component folder because all six render it, and because it is the
 * one piece a browser test cannot reach cheaply: recharts only mounts the tooltip on hover, which
 * jsdom cannot produce meaningfully. Rendering the content component with the props recharts would
 * inject is the honest substitute.
 */

import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { token } from "../../lib/token";
import { TOOLTIP_TONE } from "../../lib/tooltip-surface";

import { ChartTooltipContent } from "./ChartTooltip";
import { TOOLTIP_FOLLOW } from "./shared";

const COLORS = { desktop: token("utility-brand-700"), mobile: token("utility-brand-600") };
const LABELS = { desktop: "Desktop", mobile: "Mobile" };
const money = (v: number) => `$${v}k`;

/**
 * Renders the content the way recharts does — INSIDE a `.recharts-tooltip-wrapper` — because that
 * class is the whole interface `usePointerFollow` has to the element it styles (it walks up to it with
 * `closest`). Standing the wrapper up by hand is the same substitute as hand-writing the payload.
 */
const renderInWrapper = (active: boolean) => {
  const wrapper = document.createElement("div");
  wrapper.className = "recharts-tooltip-wrapper";
  document.body.append(wrapper);
  const view = render(
    <ChartTooltipContent colors={COLORS} labels={LABELS} formatValue={money} active={active} payload={[{ dataKey: "desktop", value: 186 }]} />,
    {
      container: wrapper,
    }
  );
  return { wrapper, view };
};

/** Lets N animation frames run — `APPEARANCE_FRAMES` of them, plus one for the arming callback. */
const passFrames = async (count: number) => {
  for (let i = 0; i < count; i += 1) await act(async () => void (await new Promise((res) => requestAnimationFrame(() => res(null)))));
};

describe("ChartTooltipContent", () => {
  it("renders nothing until recharts marks it active", () => {
    const { container } = render(<ChartTooltipContent colors={COLORS} labels={LABELS} formatValue={money} payload={[{ dataKey: "desktop", value: 186 }]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("titles a MULTI-series tooltip with the x-value, then one formatted row per series", () => {
    const { getByText } = render(
      <ChartTooltipContent
        colors={COLORS}
        labels={LABELS}
        formatValue={money}
        active
        label="Jan"
        payload={[
          { dataKey: "desktop", name: "desktop", value: 186 },
          { dataKey: "mobile", name: "mobile", value: 80 },
        ]}
      />
    );
    expect(getByText("Jan")).toBeInTheDocument();
    expect(getByText("Desktop: $186k")).toBeInTheDocument();
    expect(getByText("Mobile: $80k")).toBeInTheDocument();
  });

  it("INVERTS a one-row tooltip: the value is the title, the name the caption", () => {
    const { getByText } = render(
      <ChartTooltipContent
        colors={{ Direct: "text-utility-brand-700" }}
        labels={{ Direct: "Direct" }}
        formatValue={money}
        active
        payload={[{ dataKey: "Direct", name: "Direct", value: 200 }]}
      />
    );
    expect(getByText("$200k")).toBeInTheDocument();
    expect(getByText("Direct")).toBeInTheDocument();
  });

  /**
   * The POLAR payload shapes, verbatim from the engine — the case every fixture above was missing,
   * because they all give `dataKey` the label's own name and so can't tell a resolved key from a
   * guessed one.
   *
   * A polar mark's `dataKey` is the literal `"value"` (it is the only numeric column a `{label, value}`
   * datum has), while our maps are keyed by the LABEL. `<Pie>` takes a `nameKey`, so recharts echoes the
   * slice label back as `name`; `<RadialBar>` takes none — recharts' own source sets `nameKey: undefined`
   * and falls `name` back to the dataKey — so a ring arrived carrying the word "value" twice, and that is
   * exactly what the caption rendered.
   */
  const POLAR_LABELS = { Mobile: "Mobile", Desktop: "Desktop" };

  it("captions a RADIAL ring with its label — never the dataKey the engine names it after", () => {
    const { getByText, queryByText } = render(
      <ChartTooltipContent
        colors={{ Mobile: "text-utility-brand-700" }}
        labels={POLAR_LABELS}
        formatValue={money}
        active
        /* No `nameKey` on `<RadialBar>` ⇒ recharts hands us `name === dataKey === "value"`. */
        payload={[{ dataKey: "value", name: "value", value: 320, payload: { name: "Mobile", value: 320 } }]}
      />
    );
    expect(getByText("$320k")).toBeInTheDocument();
    expect(getByText("Mobile")).toBeInTheDocument();
    expect(queryByText("value")).toBeNull();
  });

  it("captions a PIE slice with its label, reading the MAP rather than the echoed name", () => {
    const { getByText } = render(
      <ChartTooltipContent
        colors={{ Desktop: "text-utility-brand-700" }}
        labels={POLAR_LABELS}
        formatValue={money}
        active
        payload={[{ dataKey: "value", name: "Desktop", value: 200, payload: { name: "Desktop", value: 200 } }]}
      />
    );
    expect(getByText("$200k")).toBeInTheDocument();
    expect(getByText("Desktop")).toBeInTheDocument();
  });

  it("falls back to the DATUM's name when the map misses, so a readout can never print a column name", () => {
    const { getByText } = render(
      <ChartTooltipContent
        colors={{}}
        labels={{}}
        formatValue={money}
        active
        payload={[{ dataKey: "value", name: "value", value: 12, payload: { name: "Tablet", value: 12 } }]}
      />
    );
    expect(getByText("Tablet")).toBeInTheDocument();
  });

  it("prefers OUR label over whatever name the engine echoes back", () => {
    const { getByText } = render(
      <ChartTooltipContent
        colors={COLORS}
        labels={LABELS}
        formatValue={money}
        active
        label="Jan"
        payload={[
          { dataKey: "desktop", name: "some-engine-name", value: 186 },
          { dataKey: "mobile", name: "another", value: 80 },
        ]}
      />
    );
    expect(getByText("Desktop: $186k")).toBeInTheDocument();
  });

  it("paints each row's swatch from the same class as its mark", () => {
    const { container } = render(
      <ChartTooltipContent
        colors={COLORS}
        labels={LABELS}
        formatValue={money}
        active
        label="Jan"
        payload={[
          { dataKey: "desktop", value: 186 },
          { dataKey: "mobile", value: 80 },
        ]}
      />
    );
    const rows = [...container.querySelectorAll("p")].slice(1);
    expect(rows.map((p) => p.style.color)).toEqual([COLORS.desktop, COLORS.mobile]);
  });

  /**
   * The motion contract, which is the one thing here that is NOT about what the tooltip says.
   *
   * jsdom cannot run a transition, so what is asserted is the ORDER the transition is installed in —
   * which is the whole bug. Recharts positions its wrapper in two passes on a chart's first hover (it
   * has to measure the content before it knows where to put it), so a transition armed as the tooltip
   * appears animates from the unmeasured pass — the plot's top-left corner — instead of from the
   * pointer. The fix is a suppress-then-arm window, and the ordering IS observable here even without a
   * running animation: `none` while it appears, `TOOLTIP_FOLLOW` a couple of frames later, and off
   * again on mouse-out so the next appearance starts clean.
   *
   * What no unit test can see is whether the window is long enough — that is a question about paint,
   * and it was answered by sampling the wrapper's computed transform frame by frame in a real browser.
   */
  describe("pointer-follow motion", () => {
    it("suppresses the transition while the tooltip APPEARS, then arms the glide", async () => {
      const { wrapper } = renderInWrapper(true);
      expect(wrapper.style.transition).toBe("none");

      await passFrames(3);
      expect(wrapper.style.transition).toBe(TOOLTIP_FOLLOW);
    });

    it("takes the glide back off on mouse-out, so the next appearance cannot slide in from the last one", async () => {
      const { wrapper, view } = renderInWrapper(true);
      await passFrames(3);
      expect(wrapper.style.transition).toBe(TOOLTIP_FOLLOW);

      view.rerender(<ChartTooltipContent colors={COLORS} labels={LABELS} formatValue={money} active={false} payload={[{ dataKey: "desktop", value: 186 }]} />);
      expect(wrapper.style.transition).toBe("");
    });
  });

  /**
   * The tone axis — and, more importantly, the proof that it is the SAME axis `<Tooltip>` has.
   *
   * `TOOLTIP_TONE` is imported here rather than re-spelled, so this file cannot pass while the two
   * tooltips diverge: if someone edits the chart tooltip's surface without touching `<Tooltip>`'s,
   * they have to edit the shared table, and `Tooltip.test.tsx`'s own TONE_CASES (which DO spell the
   * strings out) fail. That pairing is what replaces the old arrangement — two identical class
   * strings in two files, kept in step by a comment, with no test, gate or pixel baseline able to
   * see a drift because the two never share a screenshot.
   */
  const TONES = [
    { tone: undefined, label: "default (surface)", expect: "surface" as const },
    { tone: "surface" as const, label: "surface", expect: "surface" as const },
    { tone: "inverse" as const, label: "inverse", expect: "inverse" as const },
  ];

  for (const { tone, label, expect: expected } of TONES) {
    it(`tone ${label}: renders <Tooltip>'s own surface + title recipe, never a private copy`, () => {
      const { container } = render(
        <ChartTooltipContent
          colors={COLORS}
          labels={LABELS}
          formatValue={money}
          tone={tone}
          active
          label="Jan"
          payload={[
            { dataKey: "desktop", value: 186 },
            { dataKey: "mobile", value: 80 },
          ]}
        />
      );
      const surface = container.firstElementChild as HTMLElement;
      const recipe = TOOLTIP_TONE[expected];
      for (const cls of recipe.surface.split(" ")) expect([...surface.classList]).toContain(cls);
      // Padding is the chart tooltip's own — `<Tooltip>` takes its from `size`, which a chart
      // tooltip does not have.
      for (const cls of ["px-2.5", "py-1.5"]) expect([...surface.classList]).toContain(cls);

      const title = container.querySelector("p") as HTMLElement;
      for (const cls of recipe.title.split(" ")) expect([...title.classList]).toContain(cls);

      // The row's own `color` is the SERIES colour (what the `bg-current` swatch reads), so the
      // tone's text role has to lose there — it is an inline style, so it wins unconditionally — and
      // win on the inner span, which is the actual type.
      const row = [...container.querySelectorAll("p")][1] as HTMLElement;
      expect(row.style.color).toBe(COLORS.desktop);
      const span = row.querySelector("span:last-of-type") as HTMLElement;
      for (const cls of recipe.supporting.split(" ")) expect([...span.classList]).toContain(cls);
    });
  }
});
