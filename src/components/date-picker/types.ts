/* MOVED to `src/lib/date-types.ts` — `DateCalendar` / `DateRangeCalendar` now ship from their own
 * folder (`src/components/date-calendar/`), and a shared type surface living in either folder would
 * make one component family import the other. `src/lib/` is where that is expressible:
 * `scripts/build-graph.mjs` walks only `src/components/*`.
 *
 * Re-exported here rather than deleted so `src/index.ts`, `src/entries/date-picker.ts` and every file
 * in this folder keep one import site, and so no consumer's import path changes. */
export * from "../../lib/date-types";
