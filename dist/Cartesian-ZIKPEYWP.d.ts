/**
 * The cartesian renderer — **internal. Never exported from the barrel, never named in a doc, never
 * in `src/index.ts`.** It is not a fourth component and `compound:check` must never see it.
 *
 * `00-overview`'s flagged decision — `AreaChart` and `LineChart` are ~90% the same component — is
 * contained by this file and only this file: the axis / grid / legend / tooltip wiring exists ONCE,
 * and each public component is a thin type plus a `<Cartesian mark={…}>` call. If you find yourself
 * copying an `<XAxis>` between `AreaChart.tsx`, `BarChart.tsx` and `LineChart.tsx`, stop — it
 * belongs here.
 *
 * The `mark` is a **discriminated union, not three booleans**. That is what makes "a bar chart has
 * no `curve`" a type fact rather than a comment.
 */

/** `gradient` fades to nothing; `solid` is a flat wash; `none` is an outline. ONE union, no boolean pair. */
type AreaFill = "gradient" | "solid" | "none";
/**
 * Where the band sits relative to the line above it. A union rather than a `gap?: boolean`, because
 * BOTH states are a deliberate look and both deserve a name — the reference's detached band and the
 * seamless one a stack needs. Every class it implies is in `AREA_BAND`.
 */
type AreaBand = "detached" | "flush";
/** `columns` = upright bars. `bars` = horizontal. Recharts' own spelling is inverted; see `BAR_LAYOUT`. */
type BarLayout = "columns" | "bars";

export type { AreaBand as A, BarLayout as B, AreaFill as a };
