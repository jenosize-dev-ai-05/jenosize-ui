/**
 * The **banded category axis** — a second tier under the category axis, one label per group.
 *
 * `xGroup` names a second column of the same wide rows; adjacent rows sharing a value form a band.
 *
 * **Bands are RUNS in data order, never a re-sort.** Two non-adjacent runs carrying the same label
 * render as two bands, which is what the data says — the same posture as "series order drives colour
 * order" and "data[0] is the innermost ring": the caller's order is the truth.
 *
 * ## Why this does not use the obvious recharts recipe
 *
 * The natural approach is a second `<XAxis dataKey={xGroup} allowDuplicatedCategory={false}>`. It
 * does collapse to one tick per group — and then spreads those groups **evenly** across the axis,
 * which is only correct when every group is the same size. Measured on a 2-then-4 split at 900px:
 * the category ticks land at 134 · 272 · 411 · 549 · 688 · 826, so the true band centres are ~203 and
 * ~618, while the collapsed-domain axis places them at ~272 and ~688. Wrong, with no error — the
 * labels simply sit over the wrong bars.
 *
 * So the band tier is keyed on the **same categories as tier 1** and reuses its scale. A custom tick
 * fires once per category; only a run's FIRST member draws, offsetting itself to the run's true
 * centre. Alignment is then exact at any group size by construction rather than by luck.
 *
 * The offset is computable because a custom tick receives `width` (the plot width) and
 * `visibleTicksCount` alongside its own `x`, so `bandWidth = width / visibleTicksCount` — verified
 * against the measured tick spacing above (830 / 6 = 138.33).
 */

import { AXIS_TICK, BAND_SEPARATOR } from "./shared";

/** One run of adjacent rows sharing an `xGroup` value. */
export interface CategoryBand {
  label: string;
  /** Index of the run's FIRST category — the tick that draws the label. */
  startIndex: number;
  /** Index of the run's LAST category. */
  endIndex: number;
}

/**
 * Collapse per-row group values into runs.
 *
 * Empty/blank group values still form a band — a row with no group is not silently merged into its
 * neighbour, because that would show the caller a grouping their data does not have.
 */
export function toBands(groupValues: readonly string[]): CategoryBand[] {
  const bands: CategoryBand[] = [];
  for (const [index, label] of groupValues.entries()) {
    const last = bands.at(-1);
    if (last && last.label === label && last.endIndex === index - 1) {
      last.endIndex = index;
    } else {
      bands.push({ label, startIndex: index, endIndex: index });
    }
  }
  return bands;
}

/** What recharts hands a custom tick. Typed structurally — this file may not import the engine. */
interface BandTickProps {
  x?: number;
  y?: number;
  /** Plot width, for a bottom axis. */
  width?: number;
  /** Plot height, for a left axis. */
  height?: number;
  index?: number;
  visibleTicksCount?: number;
  bands?: readonly CategoryBand[];
  /** `bars` layout puts the category axis on the left, so the run runs vertically. */
  vertical?: boolean;
}

/**
 * Draws one band label, centred over its run, plus the rule that separates it from the previous run.
 *
 * Returns `null` for every category that is not a run's first member — recharts calls this once per
 * category, and only the run's opening tick has anything to say.
 */
export function BandTick({ x = 0, y = 0, width = 0, height = 0, index = 0, visibleTicksCount = 1, bands = [], vertical = false }: BandTickProps) {
  const band = bands.find((b) => b.startIndex === index);
  if (!band) return null;

  const span = vertical ? height : width;
  const bandSize = visibleTicksCount > 0 ? span / visibleTicksCount : 0;
  // `x`/`y` is the CENTRE of this category's slot, so the run's centre is half its extra width away.
  const shift = ((band.endIndex - band.startIndex) / 2) * bandSize;
  // A rule before every run but the first — the boundary sits half a slot before the run opens.
  const separator = band.startIndex > 0 ? bandSize / 2 : null;

  if (vertical) {
    return (
      <>
        {separator === null ? null : <line x1={x - 6} x2={x + 6} y1={y - separator} y2={y - separator} stroke="currentColor" className={BAND_SEPARATOR} />}
        <text x={x} y={y + shift} textAnchor="end" dominantBaseline="middle" fill="currentColor" className={AXIS_TICK}>
          {band.label}
        </text>
      </>
    );
  }

  return (
    <>
      {separator === null ? null : <line x1={x - separator} x2={x - separator} y1={y - 4} y2={y + 12} stroke="currentColor" className={BAND_SEPARATOR} />}
      <text x={x + shift} y={y + 12} textAnchor="middle" fill="currentColor" className={AXIS_TICK}>
        {band.label}
      </text>
    </>
  );
}
