/**
 * The default series ramp, and the one dev warning an over-long series list owes.
 *
 * **The colour is a CSS VALUE, not a class.** Every entry below is
 * `var(--color-utility-<hue>-<stop>)` and every mark applies it as `style={{ color }}`, keeping the
 * `currentColor` paint props it always had. That is the whole reason `ChartPalette` can be an
 * open-ended list: the previous channel was a Tailwind class, Tailwind scans source text, and a
 * computed `` `text-utility-${hue}-600` `` emits nothing at all — no warning, no error, no gate,
 * just an unpainted mark. A `var()` in a `style` has no such constraint, and `--color-utility-*` is
 * redefined under `.dark` (`theme.css`), so the dark flip still costs zero lines here.
 *
 * This file still adds ZERO theme tokens: the default ramp composes from `utility-brand-*`, which
 * already exists. Five leftover categorical ramps once sat unread in `theme.css` and were deleted
 * for exactly that reason. We do not re-litigate it — and now nobody has to, because a caller who
 * needs a seventh hue passes one.
 */

import * as React from "react";

import { devWarn } from "../../lib/dev-warn";
import { token } from "../../lib/token";

import type { ChartColor, ChartPalette, ChartSeries } from "./types";

/**
 * The default ramp — the monochrome brand ladder, `700 → 200`.
 *
 * Correct for ORDINAL series (this year / last year / forecast), where hue would imply a category
 * that isn't there. A 3-series revenue trend rendered green/amber/red reads as *semantic state*
 * when it isn't. It flips correctly in dark through the existing stop mirror (700→300, 600→400,
 * 500→500), which is a property of the tokens rather than of this list.
 */
const BRAND: readonly string[] = [
  // `token()` rather than the literal it returns: identical string, but the NAME is checked against the
  // generated union, so a mistyped stop is a compile error instead of a series that paints nothing.
  token("utility-brand-700"),
  token("utility-brand-600"),
  token("utility-brand-500"),
  token("utility-brand-400"),
  token("utility-brand-300"),
  token("utility-brand-200"),
];

/** How many distinct steps the DEFAULT ramp offers before it has to cycle. Not a ceiling — a
 *  caller's own palette is as long as they made it. */
export const PALETTE_LENGTH = BRAND.length;

/**
 * The default `palette`, hoisted so every chart's default parameter is the SAME array.
 *
 * A literal `palette = []` in six signatures would mint a fresh array on every render, and the
 * palette is a `useCallback` dependency — so the resolver identity would change every render and
 * the memo below it would never hold. One frozen const costs nothing and cannot drift.
 */
export const DEFAULT_PALETTE: ChartPalette = [];

/**
 * The colour list a `palette` resolves to.
 *
 * `[]` is the default and means the brand ramp. It is a legal spelling rather than a type error
 * because there is nothing else it could mean and a caller building a palette from a `.filter()`
 * should not have to special-case the empty result.
 */
function paletteRamp(palette: ChartPalette): readonly string[] {
  return palette.length > 0 ? palette : BRAND;
}

/** How many distinct steps THIS palette offers before it has to cycle. */
export function paletteLength(palette: ChartPalette): number {
  return paletteRamp(palette).length;
}

/**
 * Resolve ONE mark's colour.
 *
 * Beyond the palette's length the ramp cycles — an indistinguishable extra series is the caller's
 * mistake, and the `devWarn` that reports it is emitted by {@link useSeriesColors} once per mount,
 * not once per series.
 */
export function seriesColor(color: ChartColor | undefined, index: number, palette: ChartPalette): string {
  if (color) return color;
  const ramp = paletteRamp(palette);
  return ramp[index % ramp.length]!;
}

/**
 * The six names `ChartColor` used to be a union of.
 *
 * They need naming at RUNTIME because the type can no longer reject them and three of them —
 * `green`, `red`, `blue` — are valid CSS colours, so `CSS.supports` never fires and the mark paints
 * the wrong colour in silence. The other three (`brand`, `amber`, `neutral`) would fall through to
 * the generic warning, which is true but unhelpful.
 */
const FORMER_HUES: Record<string, string> = {
  brand: "utility-brand-600",
  blue: "utility-blue-600",
  green: "utility-green-600",
  amber: "utility-amber-600",
  red: "utility-red-600",
  neutral: "utility-neutral-600",
};

/**
 * Dev-only: report a value that will not paint what the caller meant.
 *
 * **What it cannot catch, stated plainly:** a misspelled custom property. `var(--color-nope)` is
 * valid CSS — the declaration is invalid at computed-value time, so the element silently keeps its
 * inherited colour and `CSS.supports` returns true. `token()` (`src/lib/token.ts`) is the answer
 * for a house colour; a caller's own property is a caller's own problem.
 */
function warnChartColor(component: string, where: string, value: string): void {
  const replacement = FORMER_HUES[value];
  if (replacement) {
    devWarn(
      `<${component}> ${where} is "${value}", which is now the CSS colour of that name, not the house token it used to mean. Use token("${replacement}").`
    );
    return;
  }
  /* `CSS` is absent in Node and its `supports` is not guaranteed in jsdom, so probe both. A missing
     probe means no warning, never a false one. */
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", value)) {
    devWarn(
      `<${component}> ${where} is "${value}", which is not a CSS colour. Pass a colour VALUE ` +
        `("#e11d48", "oklch(62% .21 25)") or token("utility-blue-600") — not a class name.`
    );
  }
}

/**
 * The colours for a whole series list, plus the two dev warnings it owes.
 *
 * The length warning is keyed on `total` in an effect rather than emitted per series: a silent wrap
 * hides the caller's mistake, but seven copies of the same line is noise nobody reads. The
 * per-value warnings ride the same effect for the same reason, keyed on the joined list so a
 * re-render with the same colours stays quiet.
 */
export function useSeriesColors(component: string, total: number, resolve: (index: number) => string, steps: number): readonly string[] {
  const colors = React.useMemo(() => Array.from({ length: total }, (_, i) => resolve(i)), [total, resolve]);

  const joined = colors.join("|");
  React.useEffect(() => {
    if (total > steps) {
      devWarn(
        `<${component}> has ${total} series but the palette has ${steps} steps — colours ` +
          `repeat from series ${steps + 1}. Give the extra series an explicit \`color\`, or pass a longer \`palette\`.`
      );
    }
    /* Report each distinct bad value once, naming the index a reader can go and look at. */
    const seen = new Set<string>();
    for (const [i, value] of joined.split("|").entries()) {
      if (!value || seen.has(value)) continue;
      seen.add(value);
      warnChartColor(component, `series ${i + 1}'s colour`, value);
    }
  }, [component, total, steps, joined]);

  return colors;
}

/** The colour per entry of a cartesian `series[]`, in `series` order. */
export function useCartesianColors<T>(component: string, series: readonly ChartSeries<T>[], palette: ChartPalette): readonly string[] {
  const resolve = React.useCallback((i: number) => seriesColor(series[i]?.color, i, palette), [series, palette]);
  return useSeriesColors(component, series.length, resolve, paletteLength(palette));
}
