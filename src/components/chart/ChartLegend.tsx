/**
 * The chart legend — **internal, never exported.**
 *
 * Built from OUR resolved series list, never recharts' payload. That is what keeps a swatch and its
 * mark from ever disagreeing: both read the same colour class.
 *
 * **It is laid out by `ChartFrame`, in normal flow — recharts' `<Legend>` is not in the tree at
 * all.** The first cut went through `<Legend content={…}>` so the chart would reserve space for
 * itself, and that reservation is precisely what broke: recharts subtracts the legend's box from the
 * PLOT AREA, which works for the cartesian trio (their marks are drawn relative to that area, so
 * they shrink) and does nothing for a polar plot, whose radius is a fixed pixel ladder. Measured at
 * 1440px, a vertical legend sat ~180px from the donut — pinned to the container's right edge while
 * the arcs re-centred in what was left — and a horizontal one printed straight over them. One flow
 * layout with a real `gap` is the same answer for all six charts, and the gap is then OURS rather
 * than a residue of the engine's box arithmetic.
 *
 * The swatch inherits its colour by `bg-current` under the row's own `color` — the same no-context
 * CSS-inheritance mechanism `Badge seamless` uses. No context, no colour threading. The row sets it
 * inline because the series colour is a CSS VALUE now, not a class (see `palette.ts`); the label's
 * own `text-tertiary` still wins for itself, since a class on the child beats a style on the parent.
 */

import { cn } from "../../lib/cn";

import { LEGEND } from "./shared";

import type { ChartLegendSide } from "./types";

/** One legend row: the name the caller gave the series, and the CSS colour its mark is painted with. */
export interface ChartLegendItem {
  label: string;
  color: string;
}

export interface ChartLegendContentProps {
  items: readonly ChartLegendItem[];
  /**
   * `left`/`right` stack vertically; `top`/`bottom` are centred rows. The reference switches between
   * the two on a `useBreakpoint("lg")` we deliberately do not have — a JS media query would desync
   * from the pixel gate — so `right` is its desktop value under its real name and CSS wraps the rest.
   */
  placement: ChartLegendSide;
}

/**
 * There is deliberately no `reversed` option, unlike the reference's own legend.
 *
 * It existed there for the gauge, on the assumption that `data[0]` is the outermost ring. Measured,
 * it is the INNERMOST: the three rings of a 3-entry `RadialChart` come out at radius 91 · 110 · 130
 * in data order. So rows read top-down already match rings read inside-out, and a reverse switch
 * would be a prop whose only job is to undo a convention we do not have.
 */
export function ChartLegendContent({ items, placement }: ChartLegendContentProps) {
  const isVertical = placement === "left" || placement === "right";

  return (
    <ul className={cn(LEGEND.list, isVertical ? LEGEND.vertical : LEGEND.horizontal)}>
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} className={LEGEND.item} style={{ color: item.color }}>
          <span className={LEGEND.swatch} />
          <span className="text-tertiary">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
