import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * Each segment's accessible name. Untranslated, a DateInput announces "Month, spinbutton" in English
 * inside an otherwise Thai form — the segments are what the user actually focuses, so this is the
 * whole control as far as a screen reader is concerned.
 *
 * `dayPeriod` is a FORMAT rather than prose in many locales; the key exists because some do
 * translate it, and leaving one member of a seven-member table untranslatable is worse than
 * offering it.
 */
export const DATE_INPUT_LABELS = {
  month: "Month",
  day: "Day",
  year: "Year",
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  dayPeriod: "AM/PM",
  /**
   * The field's OWN errors — it reports what it cannot represent instead of rewriting it, and the
   * digits stay as typed. They win over a caller's `error` while they last (the caller only saw `null`), so this table is
   * where an app rewords them.
   *
   * `invalidDate`: a date segment outside its range (day 32, month 13, a year that is not CE 1–9999)
   * or a day its month does not have (29/02/2027, 31/04).
   */
  invalidDate: "Enter a valid date",
  /** A time segment outside its range — hour 25 (or 13 on a 12-hour clock), minute 75. */
  invalidTime: "Enter a valid time",
  /** A complete value outside `min`/`max`. Each bound arrives FORMATTED in the field's own `format`
   *  and `era` (so a พ.ศ. field names a พ.ศ. year), or `null` when that side is open. */
  outOfRange: (ctx: { min: string | null; max: string | null }) =>
    ctx.min != null && ctx.max != null
      ? `Enter a date between ${ctx.min} and ${ctx.max}`
      : ctx.min == null
        ? `Enter a date on or before ${ctx.max ?? ""}`
        : `Enter a date on or after ${ctx.min}`,
} satisfies LabelTable;

export type DateInputLabels = LabelOverrides<typeof DATE_INPUT_LABELS>;
