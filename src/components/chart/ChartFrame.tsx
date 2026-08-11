/**
 * The shared chart shell — **internal, never exported.**
 *
 * Owns five things, so no component owns them twice:
 *
 * 1. **The container.** `initialDimension={{ width: 1, height: 1 }}` is the reference's own fix for
 *    the zero-width first paint; keep it.
 * 2. **The height.** A plain `style={{ height }}` wrapper, so the container has something to
 *    measure. `height` is the one genuinely open scalar in the family, so it is guarded.
 * 3. **The empty state.** `data.length === 0` renders `emptyMessage` and **recharts is never
 *    mounted** — a recharts tree over `[]` renders axes with no domain and looks broken.
 * 4. **The gradient scope.** The reference hardcodes `<linearGradient id="gradient">`, which is a
 *    GLOBAL svg id: two of their charts on one page and the second steals the first's fill. Ours is
 *    `React.useId()` stripped to `[A-Za-z0-9]`, per chart instance. Our playground page has a dozen
 *    charts on it, so this bites immediately rather than theoretically.
 * 5. **The legend's placement.** All four sides, in normal flow, for all six charts — recharts'
 *    `<Legend>` is not in any of their trees. See `legendPlacement` below.
 *
 * It also renders the screen-reader data table beside the plot. An SVG is unreadable to a screen
 * reader no matter how many ARIA attributes it carries; the honest version is to ship the numbers as
 * a real table, formatted by the same `formatValue`/`formatX` the plot uses.
 */

import * as React from "react";

import { cn } from "../../lib/cn";
import { warnPositiveInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";

import { CHART_LABELS, type ChartLabels } from "./labels";
import { ResponsiveContainer } from "./primitives";
import { EMPTY, LEGEND_GAP } from "./shared";

import type { ChartLegendSide } from "./types";

export interface ChartFrameProps {
  /** Names the `<figure>` and captions the data table. */
  ariaLabel?: string;
  /** Plot height in px. */
  height: number;
  /** True when there is nothing to plot — recharts is then never mounted. */
  isEmpty: boolean;
  /** The caller's per-instance sentence. Absent falls back to the `chart` label table. */
  emptyMessage: string | undefined;
  /** The chart's own `labels` prop, threaded so an instance override beats the app table. */
  labels?: ChartLabels;
  /** For the `height` dev-warning, so it names the component the caller actually wrote. */
  component: string;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
  /** The screen-reader data table. Rendered `sr-only` beside the plot. */
  table?: React.ReactNode;
  /**
   * The legend, rendered in NORMAL FLOW beside the plot — **never inside the recharts surface**.
   *
   * This started as a polar-only patch and is now the whole family's answer, because the polar bug
   * was the general one showing its worst case. A `<Legend>` in the tree is laid out in space
   * recharts subtracts from the PLOT AREA: the cartesian trio survive that (their marks are drawn
   * relative to that area, so they shrink), but a polar plot's radius is a fixed pixel ladder and
   * does not shrink — so a horizontal legend printed straight over the arcs, and a vertical one sat
   * ~180px away, pinned to the container's right edge while the plot re-centred in the remainder.
   *
   * Even where it "worked", the gap was a residue of the engine's box arithmetic rather than a
   * number anyone chose. In flow it is `LEGEND_GAP`, it is the same on all six charts, and adding
   * `left`/`right` costs a flex direction instead of a second `<Legend>` code path.
   *
   * One consequence worth stating: **`height` is now the PLOT's height, not the plot-plus-legend
   * box.** That is what the prop always said it was; previously the legend ate into it.
   *
   * Kept `aria-hidden` like the plot: the data table is the whole accessible story, and a legend
   * announced outside it would read the series names a second time with no values attached.
   */
  legend?: React.ReactNode;
  /**
   * Which side `legend` goes on. Ignored when `legend` is absent (i.e. `legend="none"` upstream).
   *
   * `left`/`right` put the plot and the legend in a flex ROW — the plot takes `flex-1 min-w-0` so
   * `ResponsiveContainer` still measures a real width, and the legend is `shrink-0` so a long series
   * name wraps its own text rather than squeezing the plot.
   */
  legendPlacement?: ChartLegendSide;
  /**
   * How a `left`/`right` legend aligns against the plot's cross axis. No effect on `top`/`bottom`.
   *
   * `start` for the cartesian trio: their ink starts at the top rule and a legend hanging off that
   * line reads as labelling it. `center` for the polar three: their ink is a disc, so the only line
   * to align to is its diameter. Internal, and it stays internal — it is a fact about the SHAPE of
   * each plot, which the component knows and the caller should not have to.
   *
   * @default "center"
   */
  legendAlign?: "start" | "center";
  /**
   * The recharts tree. Receives the instance-unique id prefix for every `<defs>` entry.
   *
   * The returned ROOT is cloned with `accessibilityLayer={false}` — see the note on the plot
   * wrapper below — so it must be a recharts chart root and nothing else.
   */
  children: (gradientId: string) => React.ReactElement<{ accessibilityLayer?: boolean }>;
}

export function ChartFrame({
  ariaLabel,
  height,
  isEmpty,
  emptyMessage,
  labels,
  component,
  className,
  table,
  legend,
  legendPlacement = "bottom",
  legendAlign = "center",
  children,
}: ChartFrameProps) {
  warnPositiveInt(component, "height", height);

  // ONE scope for all six charts — they share this frame, so they share the sentence it renders in
  // place of a plot. The per-instance `emptyMessage` prop still wins.
  const t = useLabels("chart", CHART_LABELS, labels);

  // Stripped to alphanumerics: React's own id contains `:` and `«»`, which are not valid in a
  // `url(#…)` reference.
  const gradientId = `jz-chart-${React.useId().replaceAll(/[^a-zA-Z0-9]/g, "")}`;

  /* Never beside the empty message — a legend for data that isn't there is chrome, not a key. */
  const legendNode = !isEmpty && legend ? legend : null;
  const isBeside = legendPlacement === "left" || legendPlacement === "right";
  const isFirst = legendPlacement === "top" || legendPlacement === "left";

  const plot = isEmpty ? (
    <div className={EMPTY} style={{ height }}>
      {emptyMessage ?? t.empty}
    </div>
  ) : (
    /*
     * The plot is hidden from assistive tech, and the table below is the WHOLE accessible story.
     *
     * The alternative was recharts' `accessibilityLayer`, which buys keyboard tooltip traversal.
     * Measured, it puts `role="application"` and `tabindex="0"` on the `<svg>` — axe passes it,
     * but `role="application"` tells a screen reader to hand every keystroke to the widget, and
     * that is a large claim for a static plot. Leaving the SVG exposed instead is worse: its
     * axis and legend text would be announced as loose fragments AROUND the table, so the same
     * numbers get read twice, once meaninglessly. One representation, and it is the real one.
     *
     * **It defaults to `true` in recharts 3, so declining it means saying so.** The clone below
     * is that declaration, and it is done HERE rather than at four chart roots so a fifth chart
     * cannot forget it. Two things it fixes at once: the UA focus ring the tabbable `<svg>` drew
     * around the whole plot on click, and the `aria-hidden` + focusable contradiction that ring
     * was the visible symptom of — a wrapper cannot hide something the tab order still reaches.
     *
     * `[&_:focus]:outline-none` covers what that clone CANNOT reach. recharts 3 renders its
     * paint order as a stack of `<g class="recharts-zIndex-layer_*" tabindex="-1">` portals, and
     * `tabindex="-1"` is set unconditionally — no prop turns it off. An SVG element does not get
     * the mouse-focus exemption a `<div>` does, so a plain CLICK anywhere on the plot focuses
     * whichever layer was hit and Chrome paints its UA ring (`auto 5px`) around that layer's
     * bounding box: the whole plot rect on a cartesian chart, the hovered wedge's box on a pie.
     * A blanket `:focus` reset is safe HERE and only here — the subtree is `aria-hidden`, holds
     * nothing interactive, and nothing in it is reachable by keyboard to need a ring.
     */
    /*
     * `min-w-0` is load-bearing beside a legend: a flex item's `min-width: auto` floors it at
     * min-content, and `ResponsiveContainer` reports the width it is GIVEN, so without this the plot
     * refuses to shrink and pushes the legend off the card instead.
     */
    <div aria-hidden="true" className={cn("[&_:focus]:outline-none", isBeside && legendNode && "min-w-0 flex-1")} style={{ height }}>
      <ResponsiveContainer initialDimension={{ width: 1, height: 1 }} width="100%" height="100%">
        {React.cloneElement(children(gradientId), { accessibilityLayer: false })}
      </ResponsiveContainer>
    </div>
  );

  return (
    <figure aria-label={ariaLabel} className={cn("m-0 w-full", className)}>
      {legendNode ? (
        <div
          className={cn(
            "flex",
            isBeside ? cn("flex-row", LEGEND_GAP.vertical, legendAlign === "start" ? "items-start" : "items-center") : cn("flex-col", LEGEND_GAP.horizontal)
          )}
        >
          {isFirst ? (
            <div aria-hidden="true" className="shrink-0">
              {legendNode}
            </div>
          ) : null}
          {plot}
          {isFirst ? null : (
            <div aria-hidden="true" className="shrink-0">
              {legendNode}
            </div>
          )}
        </div>
      ) : (
        plot
      )}
      {table}
    </figure>
  );
}
