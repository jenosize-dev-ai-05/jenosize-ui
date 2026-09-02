"use client";

/**
 * The scale bar — *"how far is that?"*, which is the one question a map answers that a chart cannot,
 * and the one this component declared in `MapControl` and never drew.
 *
 * ## Why it is computed here rather than taken from the engine
 *
 * MapLibre ships a `ScaleControl` and we do not mount it, for the same reason we mount none of them:
 * one focus ring, one icon set, one token vocabulary. The maths is small and exact, so the cost of
 * owning it is a few lines and the benefit is a bar that looks like the rest of the library.
 *
 * ## The maths, and the one thing that makes it not a constant
 *
 * Web Mercator's scale varies with latitude: a pixel at the equator covers `156543.03 / 2^zoom`
 * metres, and everywhere else that value is multiplied by `cos(latitude)`. A bar that ignored the
 * cosine would read 40% short in Scandinavia and would be **silently** wrong — the number would look
 * plausible everywhere. So the camera's own centre latitude is what it is computed from, and the bar
 * re-measures on every camera settle.
 *
 * ## Why the bar's WIDTH is what varies
 *
 * A scale bar with a fixed width and a computed label ("237 m") is a bar nobody can use: the point of
 * the bar is that the reader lays it against the map, so the DISTANCE has to be a round number and
 * the pixel width follows from it. That is the standard cartographic construction — pick the largest
 * 1/2/5×10ⁿ distance that fits the budget, then draw exactly that many pixels.
 */
import { useLocaleConfig } from "../../lib/locale";

import type { MAP_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";

/** How wide the bar is allowed to get, in CSS pixels. Wide enough to be laid against something,
 *  narrow enough not to become a page element on a 320px phone. */
const MAX_WIDTH = 96;

/** Metres per pixel at zoom 0 on the equator — the Web Mercator constant (earth circumference in
 *  metres ÷ 512, the tile size the engine uses). */
const METRES_PER_PIXEL_Z0 = 156_543.0339 / 2;

/** The rounded distances a bar is allowed to represent, ascending, one decade. A scale bar reading
 *  "1.37 km" is a bar nobody can lay against anything. */
const NICE = [1, 2, 5] as const;

/** The largest 1/2/5×10ⁿ metres that still fits in `budget` metres. */
export function niceDistance(budget: number): number {
  if (!Number.isFinite(budget) || budget <= 0) return 1;
  const decade = 10 ** Math.floor(Math.log10(budget));
  let best = decade;
  for (const step of NICE) if (step * decade <= budget) best = step * decade;
  return best;
}

/** Metres one CSS pixel covers, at this zoom and this latitude. The cosine is the whole point — see
 *  the header. Clamped near the poles, where the projection's scale runs away. */
export function metresPerPixel(zoom: number, latitude: number): number {
  const clamped = Math.max(-85, Math.min(85, latitude));
  return (METRES_PER_PIXEL_Z0 * Math.cos((clamped * Math.PI) / 180)) / 2 ** zoom;
}

export function ScaleBar({ zoom, latitude, labels }: { readonly zoom: number; readonly latitude: number; readonly labels: LabelReader<typeof MAP_LABELS> }) {
  const locale = useLocaleConfig().locale?.code ?? "en";
  const perPixel = metresPerPixel(zoom, latitude);
  if (!Number.isFinite(perPixel) || perPixel <= 0) return null;

  const metres = niceDistance(perPixel * MAX_WIDTH);
  const width = Math.round(metres / perPixel);
  // Kilometres above a kilometre, metres below it. No miles: the unit is a locale question the app
  // owns, and inventing an answer here would be the library owning a word again.
  const value = metres >= 1000 ? metres / 1000 : metres;
  const unit = metres >= 1000 ? "kilometer" : "meter";

  return (
    /* `role="img"` with the name on it: an `aria-label` on a bare `<div>` has no role to attach to
       and most screen readers drop it, so the bar was nameless in practice. `img` is the right role
       for a graphic that conveys one fact — the distance — rather than a structure to navigate. */
    <div className="pointer-events-none flex flex-col items-start gap-0.5" role="img" aria-label={labels.scaleBar}>
      <span className="text-2xs leading-none font-medium text-secondary tabular-nums">
        {new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: 0 }).format(value)}
      </span>
      {/* Three borders, not four: a scale bar's ends are ticks and its top is open, which is what
          distinguishes it from a progress bar at a glance. */}
      <div className="h-1.5 border-x-2 border-b-2 border-strong" style={{ width }} />
    </div>
  );
}
