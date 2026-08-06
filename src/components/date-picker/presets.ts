/**
 * The quick-range rail's data — bounded and data-first, the same shape `Table`'s `rowActions` takes.
 *
 * `DATE_PRESETS` is the house list; a caller extends it rather than replacing the concept:
 *
 * ```tsx
 * <DateRangePicker presets={[...DATE_PRESETS, { label: "This quarter", range: () => … }]} />
 * ```
 */
import { endOfMonth, endOfWeek, endOfYear, startOfDay, startOfMonth, startOfWeek, startOfYear, subDays, subMonths, subYears } from "date-fns";

import { DEFAULT_WEEK_START_INDEX } from "../../lib/date";

import type { DateRangeValue } from "./types";

/** date-fns' own option shape, so the two week presets cannot drift from the grid's default. */
const HOUSE_WEEK = { weekStartsOn: DEFAULT_WEEK_START_INDEX };

export interface DatePreset {
  /** The rail button's text. */
  label: string;
  /**
   * A literal range, or a **thunk**.
   *
   * Use a thunk for anything relative to "now": a literal is evaluated when the module is imported,
   * which freezes "today" at the moment the bundle loaded — a tab left open overnight would offer
   * yesterday under the label `Today`. Every member of {@link DATE_PRESETS} is a thunk.
   */
  range: DateRangeValue | (() => DateRangeValue);
}

/** Resolve a preset's range, calling it when it is a thunk. Internal — the components call it at
 *  render, so a relative preset is re-evaluated every time the rail draws. */
export function resolvePreset(preset: DatePreset): DateRangeValue {
  return typeof preset.range === "function" ? preset.range() : preset.range;
}

/**
 * The house list: **Today · Yesterday · This week · Last week · This month · Last month ·
 * This year · Last year · All time**.
 *
 * Every range is local-midnight-to-local-midnight (`startOfDay`), because a picker's value is a
 * calendar DATE — see `types.ts`'s header on the two `Date` semantics. `All time` is
 * `{ start: null, end: null }`, which is why {@link DateRangeValue}'s members are the nullable part.
 *
 * The week bounds use the **house week start, Monday** (`DEFAULT_WEEK_START`) — the same default the
 * grid draws with, so "This week" highlights exactly the row a user is looking at. A preset list is
 * data, not a component, so it cannot read a caller's `weekStartsOn`; anyone who overrides that prop
 * and needs the presets to match spells their own two entries, which is the extension point.
 */
export const DATE_PRESETS: readonly DatePreset[] = [
  {
    label: "Today",
    range: () => {
      const today = startOfDay(new Date());
      return { start: today, end: today };
    },
  },
  {
    label: "Yesterday",
    range: () => {
      const yesterday = subDays(startOfDay(new Date()), 1);
      return { start: yesterday, end: yesterday };
    },
  },
  {
    label: "This week",
    range: () => {
      const now = new Date();
      return { start: startOfDay(startOfWeek(now, HOUSE_WEEK)), end: startOfDay(endOfWeek(now, HOUSE_WEEK)) };
    },
  },
  {
    label: "Last week",
    range: () => {
      const lastWeek = subDays(new Date(), 7);
      return { start: startOfDay(startOfWeek(lastWeek, HOUSE_WEEK)), end: startOfDay(endOfWeek(lastWeek, HOUSE_WEEK)) };
    },
  },
  {
    label: "This month",
    range: () => {
      const now = new Date();
      return { start: startOfDay(startOfMonth(now)), end: startOfDay(endOfMonth(now)) };
    },
  },
  {
    label: "Last month",
    range: () => {
      const lastMonth = subMonths(new Date(), 1);
      return { start: startOfDay(startOfMonth(lastMonth)), end: startOfDay(endOfMonth(lastMonth)) };
    },
  },
  {
    label: "This year",
    range: () => {
      const now = new Date();
      return { start: startOfDay(startOfYear(now)), end: startOfDay(endOfYear(now)) };
    },
  },
  {
    label: "Last year",
    range: () => {
      const lastYear = subYears(new Date(), 1);
      return { start: startOfDay(startOfYear(lastYear)), end: startOfDay(endOfYear(lastYear)) };
    },
  },
  { label: "All time", range: { start: null, end: null } },
];
