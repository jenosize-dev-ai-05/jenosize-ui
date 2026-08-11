/**
 * Shared data for the "multiple colours / multiple series" pair every chart page carries.
 *
 * **Runtime generators only — nothing here may appear in a shown snippet.** `snippet:check`
 * resolves a `code={…}` expression against the SAME file's top-level consts, so an identifier
 * imported from this module reads as empty and fails the gate. Every `build…Code` therefore lives
 * in its own `*Page.tsx` and inlines its generator; {@link cell} is transcribed verbatim into six
 * of them. Change the formula here and change all six.
 *
 * Deterministic on purpose: these plots sit inside 12 pixel baselines, so no `Math.random`, no
 * `new Date()`.
 */

import { token } from "../../src";

import type { ChartDatum, ChartSeries } from "../../src";

/**
 * A generated wide row: one category column plus N numeric series columns.
 *
 * `category` does not match the `s${number}` pattern, so both members are legal on one interface —
 * and `keyof SeriesRow` stays precise enough for `x` / `series[].key` to be checked.
 */
export interface SeriesRow {
  category: string;
  [column: `s${number}`]: number;
}

/**
 * The ceiling these stories explore.
 *
 * There is no longer a ceiling in the API — `palette` is a list as long as the caller makes it. What
 * still cycles is a palette SHORTER than the series list, and the DEFAULT palette (`[]`, the brand
 * ramp) has six steps, so six is still the number these stories are about. See
 * `src/components/chart/palette.ts`.
 */
export const MAX_SERIES = 20;

/** The cartesian category axis (Bar / Area / Line). */
export const QUARTERS = ["Q1", "Q2", "Q3", "Q4"] as const;

/** The radar's angle axis. */
export const CHECKS = ["Latency", "Errors", "Saturation", "Traffic", "Cost"] as const;

/** THE FORMULA. Mirrored verbatim in every cartesian snippet. */
export const cell = (row: number, series: number) => 30 + ((row * 17 + series * 29) % 55);

/** N numeric columns over the given categories, in data order. */
export function seriesRows(categories: readonly string[], count: number): SeriesRow[] {
  return categories.map((category, r) => {
    const row: SeriesRow = { category };
    for (let s = 0; s < count; s += 1) row[`s${s + 1}`] = cell(r, s);
    return row;
  });
}

/** The matching `series[]`. Order drives colour order, so this is what the ramp cycles over. */
export function seriesList(count: number): ChartSeries<SeriesRow>[] {
  return Array.from({ length: count }, (_, i) => ({ key: `s${i + 1}` as `s${number}`, label: `Series ${i + 1}` }));
}

/** N slices for the pie. Values are raw counts — a pie's domain is its own total. */
export function sliceData(count: number): ChartDatum[] {
  return Array.from({ length: count }, (_, i) => ({ label: `Slice ${i + 1}`, value: 30 + ((i * 29) % 55) }));
}

/** N rings for the radial gauge. Values sit inside a fixed `max={100}` so the arcs mean something. */
export function ringData(count: number): ChartDatum[] {
  return Array.from({ length: count }, (_, i) => ({ label: `Ring ${i + 1}`, value: 10 + ((i * 29) % 85) }));
}

/**
 * `NumberInput`'s `min`/`max` clamp STEPPING only — a typed `45` arrives unclamped, so the page
 * owns the clamp.
 */
export const clampCount = (value: number | null) => Math.min(MAX_SERIES, Math.max(1, Math.round(value ?? 1)));

/* ---------------------------------------------------- the explicit-colour story, shared */

/** Three series whose meaning IS a colour — the case an explicit `color` exists for. */
export interface StatusRow {
  category: string;
  healthy: number;
  degraded: number;
  down: number;
}

/** Cartesian: instances by state, per quarter. */
export const STATUS_ROWS: readonly StatusRow[] = [
  { category: "Q1", healthy: 82, degraded: 12, down: 3 },
  { category: "Q2", healthy: 88, degraded: 9, down: 2 },
  { category: "Q3", healthy: 79, degraded: 15, down: 6 },
  { category: "Q4", healthy: 91, degraded: 7, down: 1 },
];

/** Radar: the same three states scored across the five checks, inside a fixed `max={100}`. */
export const STATUS_SPOKES: readonly StatusRow[] = [
  { category: "Latency", healthy: 82, degraded: 41, down: 12 },
  { category: "Errors", healthy: 91, degraded: 34, down: 8 },
  { category: "Saturation", healthy: 74, degraded: 52, down: 24 },
  { category: "Traffic", healthy: 88, degraded: 37, down: 15 },
  { category: "Cost", healthy: 69, degraded: 58, down: 31 },
];

/** No `color` — these take whatever the `palette` hands them, in `series` order. */
export const STATUS_SERIES: readonly ChartSeries<StatusRow>[] = [
  { key: "healthy", label: "Healthy" },
  { key: "degraded", label: "Degraded" },
  { key: "down", label: "Down" },
];

/** An explicit `color` per series, which wins over the palette. `token()` is how a house colour is
 *  spelled as a VALUE — `color: "green"` would now be the CSS colour of that name, and warns. */
export const STATUS_SERIES_COLORED: readonly ChartSeries<StatusRow>[] = [
  { key: "healthy", label: "Healthy", color: token("utility-green-600") },
  { key: "degraded", label: "Degraded", color: token("utility-amber-600") },
  { key: "down", label: "Down", color: token("utility-red-600") },
];

/** Polar: the same three states as a flat datum list. */
export const STATUS_DATUMS: readonly ChartDatum[] = [
  { label: "Healthy", value: 340 },
  { label: "Degraded", value: 43 },
  { label: "Down", value: 12 },
];

/** …and with the colour their names already imply. */
export const STATUS_DATUMS_COLORED: readonly ChartDatum[] = [
  { label: "Healthy", value: 340, color: token("utility-green-600") },
  { label: "Degraded", value: 43, color: token("utility-amber-600") },
  { label: "Down", value: 12, color: token("utility-red-600") },
];
