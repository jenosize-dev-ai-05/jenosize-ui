/**
 * The date family's copy table, reached from both of its folders.
 *
 * **The table itself does NOT live here, and could not.** `scripts/check-i18n.mjs`'s `SKIP_FILE` is
 * `(^|/)labels\.ts$` — a component's copy defaults are only legal in a file named `labels.ts` — and
 * `src/lib/labels.ts` is already the *mechanism* (`useLabels` / `usePublishedLabels`), whose own
 * header states it holds no central defaults registry. So the table stays at
 * `src/components/date-picker/labels.ts` and this file is a re-export, so that
 * `src/components/date-calendar/` reaches one table without either component folder naming the other.
 *
 * **Be honest about what that hides.** `scripts/build-graph.mjs` walks only `src/components/*`, so
 * `graph.json` will report `date-calendar` with `dependsOn: []` while a real file-level path to
 * `date-picker/labels.ts` exists through here. The *weight* claim stays accurate — that file's only
 * imports are two type-only specifiers from `../../lib/labels`, so nothing follows it into a bundle —
 * but the reachability claim does not. Same trade `src/lib/picker-draft.ts` already made.
 *
 * The alternatives were both worse: a separate `dateCalendar` scope would move `calendarName` /
 * `rangeCalendarName` off `DatePickerLabels` and break the public label surface, and duplicating the
 * two defaults would ship a pair that can drift.
 */
export { DATE_PICKER_LABELS, type DatePickerLabels } from "../components/date-picker/labels";
