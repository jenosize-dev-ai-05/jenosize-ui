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
  /** The error under the field when its segments name a day the month does not have — 29/02/2027,
   *  31/04. The digits stay as typed; a caller's own `error` still wins. */
  invalidDate: "Enter a valid date",
} satisfies LabelTable;

export type DateInputLabels = LabelOverrides<typeof DATE_INPUT_LABELS>;
