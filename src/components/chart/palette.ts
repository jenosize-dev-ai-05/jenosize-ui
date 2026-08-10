/**
 * The two series ramps.
 *
 * Both compose from `utility-<hue>-<stop>`, which already exists at 6 hues × 8 stops — so this file
 * adds ZERO theme tokens and ZERO contrast pairs. That is deliberate: five leftover categorical
 * ramps once sat unread in `theme.css` and were deleted for exactly that reason. We do not
 * re-litigate it.
 *
 * Every class string below is a **literal**. Tailwind scans source text, so a computed
 * `` `text-utility-${hue}-600` `` emits nothing at all — no warning, no error, no gate, just an
 * unpainted mark.
 */

import * as React from "react";

import { devWarn } from "../../lib/dev-warn";

import type { ChartColor, ChartPalette, ChartSeries } from "./types";

/**
 * `"brand"` — the reference's monochrome default. Correct for ORDINAL series (this year / last year
 * / forecast), where hue would imply a category that isn't there. A 3-series revenue trend rendered
 * green/amber/red reads as *semantic state* when it isn't.
 */
const BRAND: readonly string[] = [
  "text-utility-brand-700",
  "text-utility-brand-600",
  "text-utility-brand-500",
  "text-utility-brand-400",
  "text-utility-brand-300",
  "text-utility-brand-200",
];

/**
 * `"categorical"` — six distinct hues for NON-ordinal series.
 *
 * Stop 600, not 500: `src/lib/color.ts` records that `blue-500` measures 3.76 under white and must
 * never bear a label, while `blue-600` clears AA at 5.25. A chart mark is non-text UI (WCAG 1.4.11,
 * 3:1) so 500 would technically pass — but 600 is the stop this library already trusts, and a legend
 * swatch sits beside text. Both ramps flip correctly in dark via the existing stop mirror
 * (700→300, 600→400, 500→500).
 */
const CATEGORICAL: readonly string[] = [
  "text-utility-brand-600",
  "text-utility-blue-600",
  "text-utility-green-600",
  "text-utility-amber-600",
  "text-utility-red-600",
  "text-utility-neutral-600",
];

/** An explicit `color` always wins over `palette`, and lands on the stop the library trusts. */
const EXPLICIT: Record<ChartColor, string> = {
  brand: "text-utility-brand-600",
  blue: "text-utility-blue-600",
  green: "text-utility-green-600",
  amber: "text-utility-amber-600",
  red: "text-utility-red-600",
  neutral: "text-utility-neutral-600",
};

/** How many distinct steps either ramp offers before it has to cycle. */
export const PALETTE_LENGTH = 6;

/**
 * Resolve ONE mark's colour class.
 *
 * Beyond `PALETTE_LENGTH` the ramp cycles — a seventh indistinguishable series is the caller's
 * mistake, and the `devWarn` that reports it is emitted by {@link useSeriesColors} once per mount,
 * not once per series.
 */
export function seriesColorClass(color: ChartColor | undefined, index: number, palette: ChartPalette): string {
  if (color) return EXPLICIT[color];
  const ramp = palette === "categorical" ? CATEGORICAL : BRAND;
  return ramp[index % ramp.length]!;
}

/**
 * The colour classes for a whole series list, plus the one dev warning an over-long list owes.
 *
 * The warning is keyed on `total` in an effect rather than emitted per series: a silent wrap hides
 * the caller's mistake, but seven copies of the same line is noise nobody reads.
 */
export function useSeriesColors(component: string, total: number, resolve: (index: number) => string): readonly string[] {
  React.useEffect(() => {
    if (total > PALETTE_LENGTH) {
      devWarn(
        `<${component}> has ${total} series but the palette has ${PALETTE_LENGTH} steps — colours ` +
          `repeat from series ${PALETTE_LENGTH + 1}. Give the extra series an explicit \`color\`, or plot fewer.`
      );
    }
  }, [component, total]);

  return React.useMemo(() => Array.from({ length: total }, (_, i) => resolve(i)), [total, resolve]);
}

/** The colour class per entry of a cartesian `series[]`, in `series` order. */
export function useCartesianColors<T>(component: string, series: readonly ChartSeries<T>[], palette: ChartPalette): readonly string[] {
  const resolve = React.useCallback((i: number) => seriesColorClass(series[i]?.color, i, palette), [series, palette]);
  return useSeriesColors(component, series.length, resolve);
}
