import type { LabelOverrides, LabelTable } from "../../lib/labels";

/** One scope for the whole picker family — `DatePicker`, `DateRangePicker` and the two calendars,
 *  which share `picker-shared.tsx`. */
export const DATE_PICKER_LABELS = {
  /** The trigger's accessible name when the field has no `label`. */
  openCalendar: "Choose a date",
  openRange: "Choose a date range",
  /** The two typed segments of a range. */
  startDate: "Start date",
  endDate: "End date",
  /** The confirm footer, shown under `commit="confirm"`. */
  cancel: "Cancel",
  apply: "Apply",
  /** Defaults behind the `placeholder` props — each prop still wins. */
  placeholder: "Select date",
  rangePlaceholder: "Select dates",
  /** Defaults behind the standalone calendars' `aria-label`. */
  calendarName: "Calendar",
  rangeCalendarName: "Date range calendar",
  /**
   * Appended to the trigger's accessible name when the field is required, visually hidden —
   * `aria-required` is illegal on `role="button"`, so the requirement has to travel in the NAME.
   *
   * Deliberately the bare word, NOT the `", required"` that `FIELD_LABELS` and `DROPZONE_LABELS`
   * carry: this converts an existing literal and the pass's rule is that a default is byte-identical
   * to what it replaced. The three spellings SHOULD agree — the comma is a pause a screen reader
   * honours — but changing what a picker announces is a decision, not a conversion.
   */
  required: "required",
} satisfies LabelTable;

export type DatePickerLabels = LabelOverrides<typeof DATE_PICKER_LABELS>;
