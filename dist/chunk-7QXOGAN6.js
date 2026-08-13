import { DEFAULT_WEEK_START, useControllable, DEFAULT_WEEK_START_INDEX, weekStartIndex, toWireDate } from './chunk-FWRHBMWT.js';
import { Popover } from './chunk-YPNL2NBD.js';
import { DateInput } from './chunk-E2YZ7IMT.js';
import { DEFAULT_FORMAT, parseFormat, fromISO, BE_OFFSET } from './chunk-3QXLIZIX.js';
import { INTRINSIC_CELL, INTRINSIC_STACK, IntrinsicWidth } from './chunk-7S2TBALK.js';
import { useLocaleConfig } from './chunk-YIHKQ63K.js';
import { Button } from './chunk-OACWA4TC.js';
import { FieldShell } from './chunk-X2VMIBK5.js';
import { useFieldValidity, FieldFrame, CONTROL_ICON } from './chunk-5KSD4WKN.js';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels, usePublishedLabels, LabelsContext } from './chunk-RJTVCA62.js';
import { warnPositiveInt, devWarn } from './chunk-QDYE5LVT.js';
import { enUS } from 'date-fns/locale';
import * as React5 from 'react';
import { startOfDay, subDays, endOfWeek, startOfWeek, endOfMonth, startOfMonth, subMonths, endOfYear, startOfYear, subYears, isValid, addYears, format } from 'date-fns';
import { SelectionState, DayFlag, UI, DayPicker } from 'react-day-picker';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import { Field } from '@base-ui/react/field';

function toDateInputValue(d, hasTime) {
  if (d == null || !isValid(d)) return null;
  return format(d, hasTime ? "yyyy-MM-dd'T'HH:mm" : "yyyy-MM-dd");
}
function fromDateInputValue(iso) {
  if (iso == null || iso === "") return null;
  const parts = fromISO(iso);
  if (parts.year == null || parts.month == null || parts.day == null) return null;
  const d = new Date(parts.year, parts.month - 1, parts.day, parts.hour ?? 0, parts.minute ?? 0, parts.second ?? 0, 0);
  return isValid(d) ? d : null;
}
function toDateInputBound(d) {
  return d == null || !isValid(d) ? void 0 : toWireDate(d);
}
function toRdpRange(v) {
  if (v == null || v.start == null) return void 0;
  return { from: v.start, to: v.end ?? void 0 };
}
function fromRdpRange(r) {
  if (r == null) return { start: null, end: null };
  return { start: r.from ?? null, end: r.to ?? null };
}
function eraFormatters(era, locale) {
  if (era === "ce") return void 0;
  return {
    formatCaption: (month) => `${format(month, "LLLL", { locale })} ${month.getFullYear() + BE_OFFSET}`,
    // rdp v10 hands the year as a `Date`, not a number (v9 passed a number) — read it from the date.
    formatYearDropdown: (year) => String(year.getFullYear() + BE_OFFSET)
  };
}
function eraLabels(era, locale) {
  if (era === "ce") return void 0;
  return {
    labelDayButton: (date) => `${format(date, "d LLLL", { locale })} ${date.getFullYear() + BE_OFFSET}`,
    labelGrid: (date) => `${format(date, "LLLL", { locale })} ${date.getFullYear() + BE_OFFSET}`
  };
}
function hasTimeSegments(dateInputFormat) {
  return parseFormat(dateInputFormat).hasTime;
}
function defaultDisplayFormat(dateInputFormat) {
  return hasTimeSegments(dateInputFormat) ? "MMM d, yyyy HH:mm" : "MMM d, yyyy";
}
var DISPLAY_TIME_TOKEN = /[HhKk]/;
function stripQuoted(pattern) {
  return pattern.replaceAll(/'([^']*)'/g, "");
}
function displayFormatHasTime(format) {
  return DISPLAY_TIME_TOKEN.test(stripQuoted(format));
}
function warnFormatMismatch(component, format, dateInputFormat) {
  if (format == null) return;
  const typed = hasTimeSegments(dateInputFormat);
  const printed = displayFormatHasTime(format);
  if (typed === printed) return;
  devWarn(
    printed ? `<${component}> \`format="${format}"\` prints a time, but \`dateInputFormat="${dateInputFormat}"\` has no time segment to type one \u2014 the trigger will show a time the popover cannot change. Add \`HH:mm\` to \`dateInputFormat\`, or drop it from \`format\`.` : `<${component}> \`dateInputFormat="${dateInputFormat}"\` types a time, but \`format="${format}"\` never prints one \u2014 the trigger will hide the value the user just typed. Add a time token to \`format\`, or drop it from \`dateInputFormat\`.`
  );
}
var YEAR_RUN = /([yYRu])\1*/g;
function beYearPattern(pattern, ceYear) {
  const beYear = ceYear + BE_OFFSET;
  return pattern.split(/('[^']*')/).map(
    (chunk, index) => (
      // Odd chunks are the captured quoted literals — pass them through untouched.
      index % 2 === 1 ? chunk : chunk.replaceAll(YEAR_RUN, (run) => run.length === 2 ? String(beYear).slice(-2) : String(beYear).padStart(run.length, "0"))
    )
  ).join("");
}
function formatDateValue(d, pattern, locale, era) {
  return format(d, era === "be" ? beYearPattern(pattern, d.getFullYear()) : pattern, { locale });
}
function toCalendarDate(d) {
  if (d == null || !isValid(d)) return null;
  return startOfDay(d);
}
function toFormValue(d, hasTime) {
  if (d == null) return "";
  return toDateInputValue(d, hasTime) ?? "";
}

// src/components/date-picker/shared.ts
var CELL_SIZE = {
  sm: "size-8",
  md: "size-10",
  lg: "size-11"
};
var DAY_TEXT = { sm: "text-xs", md: "text-sm", lg: "text-sm" };
var CAPTION_TEXT = { sm: "text-sm", md: "text-sm", lg: "text-md" };
var MONTHS_GAP = { sm: "gap-4", md: "gap-6", lg: "gap-6" };
var FOCUS_RING = "outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2";
var DAY_RADIUS = "rounded-lg";
var SELECTED_FILL = cn(
  "text-fg-white",
  "[&>button]:bg-brand-solid [&>button]:font-medium [&>button]:text-fg-white [&>button]:hover:bg-brand-solid_hover",
  "[&>button]:[--dot:var(--color-fg-white)]"
);
var NAV_BUTTON = cn(
  "absolute top-0 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg",
  "text-fg-quaternary transition-colors duration-100 ease-linear hover:bg-ghost-hover hover:text-secondary",
  // See the header: rdp uses `aria-disabled`, never the attribute.
  "aria-disabled:pointer-events-none aria-disabled:text-fg-disabled",
  "[&>svg]:size-5 [&>svg]:shrink-0",
  FOCUS_RING
);
function dayGridClasses(size, months, selection) {
  return {
    /* The root draws NO box — see the header. It sets the type family + base colour only, so a grid
           dropped onto an unstyled surface still inherits the library's font.
    
           The colour is `fg-secondary` (gray-700), not `fg` (gray-900), and it is set HERE rather than on
           the day button so that the four per-day states can keep overriding it from the `<td>` by plain
           inheritance — a `text-*` on `day_button` would out-specify every one of them. A calendar reads
           as a field of values to choose between, not as body copy; gray-900 numerals made the whole grid
           shout, and it is the one colour Untitled UI's grid and ours had genuinely different. */
    root: "text-secondary",
    /* Two months sit side by side and **wrap** when their parent is too narrow — plain `flex-wrap`,
           deliberately NOT a container query.
    
           Two reasons, both load-bearing. (1) A `@container` needs `container-type: inline-size`, which is
           inline-size CONTAINMENT: the element's own width stops depending on its contents. The grid's host
           inside a picker is a `w-max` (shrink-to-fit) popup, so a contained grid root would collapse the
           popup it is meant to size. (2) A query threshold is a second truth about how wide two months are
           — and `@md` (448px) was already wrong, because two `md` months are 584px, so the row engaged and
           then overflowed. Wrapping needs no threshold at all: it reflows at exactly the width where the
           months stop fitting, at every `size`. */
    months: cn("flex flex-wrap", months === 2 && MONTHS_GAP[size]),
    /* `relative`, because the two nav arrows are absolutely positioned into this month's caption row.
           With `navLayout: "around"` rdp puts the PREVIOUS button in the first month and the NEXT button
           in the last one, so at `months={2}` one pair of arrows spans both grids — which is the layout a
           range picker wants — and at `months={1}` they flank that month's own caption.
    
           `shrink-0` is what keeps the grid honest: a month is exactly 7 cells wide, and a shrinkable flex
           item would be squeezed below that and spill its rows over the neighbouring month (which is
           precisely what `min-w-0` here did). */
    month: "relative flex shrink-0 flex-col gap-3",
    /* `px-8` reserves both arrows' width, so a long month name in a locale like Thai can never slide
       under a chevron — keep it equal to `NAV_BUTTON`'s box. */
    month_caption: cn("flex h-8 items-center justify-center px-8", CAPTION_TEXT[size]),
    /* Shared by the plain caption AND the dropdown's visible label (which appends its own chevron),
       so it has to be a flex line rather than plain text. */
    caption_label: "inline-flex items-center gap-1 font-semibold text-secondary",
    button_previous: cn(NAV_BUTTON, "left-0"),
    button_next: cn(NAV_BUTTON, "right-0"),
    /* The dropdown caption — mounted only when the min/max span makes a year list useful (see
       `day-picker.tsx`). rdp overlays a transparent native `<select>` on the label: the label carries
       the visible chrome, the select carries the hit area and the keyboard. */
    dropdowns: cn("flex items-center gap-1", CAPTION_TEXT[size]),
    dropdown_root: "relative inline-flex cursor-pointer items-center rounded-lg px-1.5 hover:bg-ghost-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-focus-ring",
    dropdown: "absolute inset-0 cursor-pointer appearance-none bg-transparent opacity-0",
    /* `w-max`, not `w-full`: the rows are fixed-width flex lines (7 cells), so the table must size to
       them rather than to a parent that may be narrower. */
    month_grid: "w-max",
    /* `weekdays` is a `<tr>` and `week` is a `<tr>`; `flex` on both is what makes the columns line up
           with the fixed-size cells instead of with table auto-layout.
    
           The `mb-1` on both is the grid's ROW RHYTHM: 4px of air under the weekday initials and between
           every pair of week rows, so a range band reads as a run of separate weeks rather than one solid
           block. It is a MARGIN, not a `gap`, precisely so the band stays gapless HORIZONTALLY. */
    weekdays: "mb-1 flex",
    weekday: cn(
      "flex items-center justify-center font-medium text-secondary",
      CELL_SIZE[size],
      // Tracks the day type scale: the initials head their columns, so a smaller step made the header
      // read as a caption floating above the grid rather than as part of it.
      DAY_TEXT[size]
    ),
    week: "flex last:mb-0 mb-1",
    /* The CELL is the range band's paint surface — a continuous band needs a gapless, un-rounded box —
           so the wash lives here and the button on top stays transparent. `p-0` because a `<td>` would
           otherwise take table padding and break the band.
    
           `first:`/`last:` round the band where a WEEK ends, not only where the selection does: a band
           that runs into Saturday and resumes on Sunday is two runs on screen, and a square cut on each
           would read as a band clipped by the grid rather than as one that wraps. Invisible on any day
           that carries no fill. */
    day: cn("relative p-0 first:rounded-l-lg last:rounded-r-lg", CELL_SIZE[size]),
    day_button: cn(
      "relative flex size-full cursor-pointer items-center justify-center font-normal tabular-nums transition-colors duration-100 ease-linear",
      DAY_RADIUS,
      DAY_TEXT[size],
      // A ghost's hover wash: the one deliberately TRANSLUCENT surface role, because a day rests with
      // no fill and must step off an unknown host (a card, a popover, a range band). See the header's
      // ladder — this is the same 6% step today's pill and the band wear.
      "hover:bg-ghost-hover hover:font-medium",
      FOCUS_RING
    ),
    /* Today: a brand dot under the numeral, plus the weight — and **no fill of its own**. Untitled UI
           gives it a neutral pill as well; we deliberately do not, because the grid already spends its two
           neutral washes on the hover and the range band, and a third static one made today read as a
           permanently-hovered cell (identical value to the hover, by construction) and as a second kind of
           "chosen" beside the brand chip. A dot is the whole marker: it is the only mark in the grid that
           means "now" rather than "picked", so it should not borrow the vocabulary of either.
    
           The dot is centred explicitly (`left-1/2` + `-translate-x-1/2`) rather than left to its static
           position — the button is a flex line, so an absolute child with no inline offset lands after the
           numeral, not under it.
    
           **It travels on `--dot`,** published here on the `<td>` and republished on the `<button>` by
           `SELECTED_FILL` — see its note for why an inherited-vs-own cascade beats a specificity contest.
           `bg-current` used to do this job and can no longer: it followed the numeral, and the numeral is
           now the grid's plain gray rather than brand. */
    today: cn(
      "[--dot:var(--color-text-brand-secondary)] [&>button]:font-medium",
      "[&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:left-1/2 [&>button]:after:size-1",
      "[&>button]:after:-translate-x-1/2 [&>button]:after:rounded-full [&>button]:after:bg-(color:--dot)"
    ),
    /* A day belonging to the flanking month — **the one value NOT taken from Untitled UI.** Theirs is
       `opacity-50` over secondary text, which measures #99A0AA: **2.58:1** on white. An outside day is
       not disabled — it is clickable, and selecting one jumps the grid a month — so it owes AA like any
       other control's text. `fg-subtle` (gray-500) is the faintest stop in the ramp that clears it, at
       4.98:1, and there is nothing between it and the failing one. (An `opacity-*` was never available
       either — see the header: it would fade the focus ring with it.) */
    outside: "text-quaternary",
    /* No `opacity-*` — see the header. */
    disabled: "pointer-events-none text-fg-disabled",
    hidden: "invisible",
    /* The brand fill. Yielded to the three range states ONLY once a range is complete enough for them
       to be emitted — see the `selection` param's note. */
    selected: selection === "range-complete" ? "" : SELECTED_FILL,
    /* The range band. The wash is on the CELL, so it is gapless and continuous across the row; the two
           ends put the solid brand fill on their BUTTON, which sits on top at the full cell size and covers
           the wash under it. So a single-day range (`start === end`, which takes BOTH end classes) is a
           plain rounded brand square, with no half-rounded seam to reconcile.
    
           **The band is NEUTRAL, and the brand belongs to the two ends alone.** It was `bg-brand-soft`, and
           a purple band next to purple endpoints left the ends — the only two days the user actually
           chose — with nothing to stand out against. A gray run under two brand chips says "these two, and
           everything between" in one read. The wash and its hover are the header's 6% / 10% ladder. */
    range_start: cn("rounded-l-lg bg-ghost-hover", SELECTED_FILL),
    range_end: cn("rounded-r-lg bg-ghost-hover", SELECTED_FILL),
    range_middle: "bg-ghost-hover [&>button]:font-medium [&>button]:hover:bg-selected"
  };
}
function disabledMatchers(min, max, disabledDates) {
  const matchers = [];
  if (min) matchers.push({ before: min });
  if (max) matchers.push({ after: max });
  if (typeof disabledDates === "function") matchers.push(disabledDates);
  else if (disabledDates) matchers.push([...disabledDates]);
  return matchers.length > 0 ? matchers : void 0;
}
function Chevron({ orientation }) {
  if (orientation === "left") return /* @__PURE__ */ jsx(ChevronLeftIcon, {});
  if (orientation === "right") return /* @__PURE__ */ jsx(ChevronRightIcon, {});
  return /* @__PURE__ */ jsx(ChevronDownIcon, {});
}
function NamedRoot({ rootRef, ...rest }) {
  return /* @__PURE__ */ jsx("div", { ...rest, ref: rootRef, role: "group" });
}
function DayGrid(props) {
  const {
    mode,
    selected,
    onSelect,
    months = 1,
    min,
    max,
    disabledDates,
    locale,
    weekStartsOn,
    era,
    size,
    defaultMonth,
    month,
    onMonthChange,
    minNights,
    maxNights,
    ariaLabel,
    className
  } = props;
  const component = mode === "range" ? "DateRangeCalendar / DateRangePicker" : "DateCalendar / DatePicker";
  warnPositiveInt(component, "minNights", minNights);
  warnPositiveInt(component, "maxNights", maxNights);
  const range = mode === "range" ? selected : null;
  const selection = mode === "single" ? "single" : range?.start != null && range.end != null ? "range-complete" : "range-open";
  const classes = dayGridClasses(size, months, selection);
  const classNames = React5.useMemo(
    () => ({
      [UI.Root]: cn(classes.root, className),
      [UI.Months]: classes.months,
      [UI.Month]: classes.month,
      [UI.MonthCaption]: classes.month_caption,
      [UI.CaptionLabel]: classes.caption_label,
      [UI.PreviousMonthButton]: classes.button_previous,
      [UI.NextMonthButton]: classes.button_next,
      [UI.Dropdowns]: classes.dropdowns,
      [UI.Dropdown]: classes.dropdown,
      [UI.DropdownRoot]: classes.dropdown_root,
      [UI.MonthGrid]: classes.month_grid,
      [UI.Weekdays]: classes.weekdays,
      [UI.Weekday]: classes.weekday,
      [UI.Week]: classes.week,
      [UI.Day]: classes.day,
      [UI.DayButton]: classes.day_button,
      [DayFlag.today]: classes.today,
      [DayFlag.outside]: classes.outside,
      [DayFlag.disabled]: classes.disabled,
      [DayFlag.hidden]: classes.hidden,
      [SelectionState.selected]: classes.selected,
      [SelectionState.range_start]: classes.range_start,
      [SelectionState.range_middle]: classes.range_middle,
      [SelectionState.range_end]: classes.range_end
    }),
    [classes, className]
  );
  const spansYears = min != null && max != null && max.getTime() > addYears(min, 2).getTime();
  const captionLayout = spansYears ? "dropdown" : "label";
  const shared = {
    numberOfMonths: months,
    startMonth: min ? startOfMonth(min) : void 0,
    endMonth: max ? startOfMonth(max) : void 0,
    disabled: disabledMatchers(min, max, disabledDates),
    locale,
    // Explicit, and always set: rdp would otherwise read the week start off `locale`, which is the
    // rule this prop replaced (`src/lib/date.ts`'s `WeekStart` records why).
    weekStartsOn: weekStartIndex(weekStartsOn, locale),
    formatters: eraFormatters(era, locale),
    labels: eraLabels(era, locale),
    classNames,
    components: ariaLabel == null ? { Chevron } : { Chevron, Root: NamedRoot },
    captionLayout,
    // prev/next flanking the caption — the house pattern, and at `months={2}` rdp puts the two arrows
    // in the FIRST and LAST month, so one pair spans both grids instead of repeating per month.
    navLayout: "around",
    // A six-row grid always, so opening a 5-row month next to a 6-row one does not jump the popover's
    // height; the outside days are what fill it.
    fixedWeeks: true,
    showOutsideDays: true,
    // Motion is ours (`overlay/motion.ts`). rdp's month slide would fight the popover's own
    // enter/exit transform, and the two run on different timing curves.
    animate: false,
    defaultMonth,
    month,
    onMonthChange,
    "aria-label": ariaLabel
  };
  if (mode === "range") {
    const value2 = selected;
    return /* @__PURE__ */ jsx(
      DayPicker,
      {
        ...shared,
        mode: "range",
        selected: toRdpRange(value2),
        onSelect: (next) => onSelect(fromRdpRange(next)),
        resetOnSelect: true,
        min: minNights,
        max: maxNights
      }
    );
  }
  const value = selected;
  return /* @__PURE__ */ jsx(DayPicker, { ...shared, mode: "single", selected: value ?? void 0, onSelect: (next) => onSelect(next ?? null) });
}

// src/components/date-picker/labels.ts
var DATE_PICKER_LABELS = {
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
  required: "required"
};
function DateCalendar(props) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    min,
    max,
    disabledDates,
    locale: localeProp,
    weekStartsOn: weekStartsOnProp,
    era: eraProp,
    labels,
    size = "md",
    defaultMonth,
    className
  } = props;
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const [selected, setSelected] = useControllable(value, defaultValue, onValueChange);
  const normalized = React5.useMemo(() => toCalendarDate(selected), [selected]);
  return /* @__PURE__ */ jsx(
    DayGrid,
    {
      mode: "single",
      selected: normalized,
      onSelect: (next) => setSelected(next),
      min,
      max,
      disabledDates,
      locale,
      weekStartsOn,
      era,
      size,
      defaultMonth,
      ariaLabel: props["aria-label"] ?? t.calendarName,
      className
    }
  );
}
DateCalendar.displayName = "DateCalendar";
var EMPTY_RANGE = { start: null, end: null };
function DateRangeCalendar(props) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    months = 2,
    minNights,
    maxNights,
    min,
    max,
    disabledDates,
    locale: localeProp,
    weekStartsOn: weekStartsOnProp,
    era: eraProp,
    labels,
    size = "md",
    defaultMonth,
    className
  } = props;
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const [selected, setSelected] = useControllable(value, defaultValue, (next) => onValueChange?.(next ?? EMPTY_RANGE));
  const normalized = React5.useMemo(
    () => ({ start: toCalendarDate(selected?.start), end: toCalendarDate(selected?.end) }),
    [selected?.start, selected?.end]
  );
  return /* @__PURE__ */ jsx(
    DayGrid,
    {
      mode: "range",
      selected: normalized,
      onSelect: (next) => setSelected(next),
      months,
      minNights,
      maxNights,
      min,
      max,
      disabledDates,
      locale,
      weekStartsOn,
      era,
      size,
      defaultMonth,
      ariaLabel: props["aria-label"] ?? t.rangeCalendarName,
      className
    }
  );
}
DateRangeCalendar.displayName = "DateRangeCalendar";
var HOUSE_WEEK = { weekStartsOn: DEFAULT_WEEK_START_INDEX };
function resolvePreset(preset) {
  return typeof preset.range === "function" ? preset.range() : preset.range;
}
var DATE_PRESETS = [
  {
    label: "Today",
    range: () => {
      const today = startOfDay(/* @__PURE__ */ new Date());
      return { start: today, end: today };
    }
  },
  {
    label: "Yesterday",
    range: () => {
      const yesterday = subDays(startOfDay(/* @__PURE__ */ new Date()), 1);
      return { start: yesterday, end: yesterday };
    }
  },
  {
    label: "This week",
    range: () => {
      const now = /* @__PURE__ */ new Date();
      return { start: startOfDay(startOfWeek(now, HOUSE_WEEK)), end: startOfDay(endOfWeek(now, HOUSE_WEEK)) };
    }
  },
  {
    label: "Last week",
    range: () => {
      const lastWeek = subDays(/* @__PURE__ */ new Date(), 7);
      return { start: startOfDay(startOfWeek(lastWeek, HOUSE_WEEK)), end: startOfDay(endOfWeek(lastWeek, HOUSE_WEEK)) };
    }
  },
  {
    label: "This month",
    range: () => {
      const now = /* @__PURE__ */ new Date();
      return { start: startOfDay(startOfMonth(now)), end: startOfDay(endOfMonth(now)) };
    }
  },
  {
    label: "Last month",
    range: () => {
      const lastMonth = subMonths(/* @__PURE__ */ new Date(), 1);
      return { start: startOfDay(startOfMonth(lastMonth)), end: startOfDay(endOfMonth(lastMonth)) };
    }
  },
  {
    label: "This year",
    range: () => {
      const now = /* @__PURE__ */ new Date();
      return { start: startOfDay(startOfYear(now)), end: startOfDay(endOfYear(now)) };
    }
  },
  {
    label: "Last year",
    range: () => {
      const lastYear = subYears(/* @__PURE__ */ new Date(), 1);
      return { start: startOfDay(startOfYear(lastYear)), end: startOfDay(endOfYear(lastYear)) };
    }
  },
  { label: "All time", range: { start: null, end: null } }
];
var TRIGGER_CLASS = cn(
  "flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 self-stretch bg-transparent text-left outline-none",
  "disabled:cursor-not-allowed"
);
function TriggerGlyph({ size }) {
  return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex shrink-0 text-fg-quaternary", CONTROL_ICON[size]), children: /* @__PURE__ */ jsx(CalendarIcon, {}) });
}
function singleLabel(value, pattern, locale, era) {
  return value == null ? null : formatDateValue(value, pattern, locale, era);
}
function rangeLabel(value, pattern, locale, era) {
  const start = value?.start == null ? null : formatDateValue(value.start, pattern, locale, era);
  const end = value?.end == null ? null : formatDateValue(value.end, pattern, locale, era);
  if (start == null && end == null) return null;
  if (start == null) return `\u2013 ${end}`;
  if (end == null) return `${start} \u2013`;
  if (sameDay(value?.start ?? null, value?.end ?? null) && start === end) return start;
  return `${start} \u2013 ${end}`;
}
function sameDay(a, b) {
  if (a == null || b == null) return a === b;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function clampToBounds(d, min, max, disabledDates) {
  if (d == null) return null;
  const day = startOfDay(d).getTime();
  if (min && day < startOfDay(min).getTime()) return null;
  if (max && day > startOfDay(max).getTime()) return null;
  if (typeof disabledDates === "function") return disabledDates(d) ? null : d;
  if (disabledDates?.some((x) => sameDay(x, d))) return null;
  return d;
}
function normalizeValue(d, hasTime) {
  if (d == null || Number.isNaN(d.getTime())) return null;
  return hasTime ? d : startOfDay(d);
}
function withTimeOf(day, previous, hasTime) {
  if (day == null || !hasTime || previous == null) return day;
  const merged = new Date(day);
  merged.setHours(previous.getHours(), previous.getMinutes(), previous.getSeconds(), 0);
  return merged;
}
function TypedRow({ label, value, onValueChange, format, hasTime, era, size, min, max }) {
  const field = /* @__PURE__ */ jsx(
    DateInput,
    {
      size,
      format,
      era,
      value: toDateInputValue(value, hasTime),
      onValueChange: (iso) => onValueChange(fromDateInputValue(iso)),
      min: toDateInputBound(min),
      max: toDateInputBound(max),
      fullWidth: true,
      leading: /* @__PURE__ */ jsx(CalendarIcon, {})
    }
  );
  return label == null ? field : /* @__PURE__ */ jsx("div", { role: "group", "aria-label": label, className: "min-w-0 flex-1", children: field });
}
function activePresetLabel(presets, value) {
  for (const preset of presets) {
    const resolved = resolvePreset(preset);
    if (sameDay(resolved.start, value?.start ?? null) && sameDay(resolved.end, value?.end ?? null)) return preset.label;
  }
  return null;
}
function PresetRail({ presets, value, onPick }) {
  const active = activePresetLabel(presets, value);
  return /* @__PURE__ */ jsx("div", { className: cn("flex shrink-0 flex-col gap-0.5 border-secondary pr-3 sm:border-r"), children: presets.map((preset) => /* @__PURE__ */ jsx(
    Button,
    {
      type: "button",
      variant: preset.label === active ? "secondary" : "tertiary",
      color: "neutral",
      size: "sm",
      className: "w-full shrink-0 justify-start whitespace-nowrap",
      onClick: () => onPick(resolvePreset(preset)),
      children: preset.label
    },
    preset.label
  )) });
}
function usePickerDraft(committed, commit, setCommitted, onOpen) {
  const [open, setOpen] = React5.useState(false);
  const [draft, setDraftState] = React5.useState(committed);
  const onOpenChange = (next) => {
    if (next) {
      setDraftState(committed);
      onOpen?.(committed);
    }
    setOpen(next);
  };
  const setDraft = (next) => {
    setDraftState(next);
    if (commit === "instant") setCommitted(next);
  };
  return {
    open,
    draft,
    setDraft,
    onOpenChange,
    apply: () => {
      setCommitted(draft);
      setOpen(false);
    },
    close: () => setOpen(false)
  };
}
function ApplyRow({ onCancel, onApply, disabled }) {
  const t = useLabels("datePicker", DATE_PICKER_LABELS, void 0);
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Button, { type: "button", variant: "secondary", color: "neutral", size: "sm", onClick: onCancel, children: t.cancel }),
    /* @__PURE__ */ jsx(Button, { type: "button", variant: "primary", size: "sm", onClick: onApply, disabled, children: t.apply })
  ] });
}
var BODY = "flex flex-col gap-3";
var BODY_ROW = "flex flex-wrap gap-3";
function DatePicker(props) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    format: formatProp,
    dateInputFormat = DEFAULT_FORMAT,
    commit = "instant",
    placeholder: placeholderProp,
    side = "bottom",
    align = "start",
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    name,
    id,
    min,
    max,
    disabledDates,
    locale: localeProp,
    weekStartsOn: weekStartsOnProp,
    era: eraProp,
    labels,
    size = "md",
    defaultMonth,
    className
  } = props;
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const publishedLabels = usePublishedLabels("datePicker", labels);
  const placeholder = placeholderProp ?? t.placeholder;
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const hasTime = hasTimeSegments(dateInputFormat);
  const displayFormat = formatProp ?? defaultDisplayFormat(dateInputFormat);
  const [rawCommitted, setCommitted] = useControllable(value, defaultValue, onValueChange);
  const committed = React5.useMemo(() => normalizeValue(rawCommitted, hasTime), [rawCommitted, hasTime]);
  React5.useEffect(() => {
    warnFormatMismatch("DatePicker", formatProp, dateInputFormat);
  }, [formatProp, dateInputFormat]);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const reactId = React5.useId();
  const base = id ?? reactId;
  const labelId = label == null ? void 0 : `${base}-label`;
  const valueId = `${base}-value`;
  const requiredId = `${base}-required`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : void 0;
  const [month, setMonth] = React5.useState(committed ?? defaultMonth);
  const picker = usePickerDraft(committed, commit, setCommitted, (seeded) => setMonth(seeded ?? defaultMonth));
  function onGridSelect(next) {
    const merged = withTimeOf(next, picker.draft, hasTime);
    picker.setDraft(merged);
    if (merged != null) setMonth(merged);
    if (commit === "instant") picker.close();
  }
  function onTypedChange(next) {
    if (next == null) return;
    const allowed = clampToBounds(next, min, max, disabledDates);
    if (allowed == null) return;
    picker.setDraft(allowed);
    setMonth(allowed);
  }
  const printed = singleLabel(committed, displayFormat, locale, era);
  const sizingCandidates = React5.useMemo(() => {
    if (fullWidth) return [];
    const out = /* @__PURE__ */ new Set();
    for (let month2 = 0; month2 < 12; month2++) {
      for (let day = 21; day <= 27; day++) {
        const label2 = singleLabel(new Date(2026, month2, day), displayFormat, locale, era);
        if (label2 != null) out.add(label2);
      }
    }
    if (placeholder) out.add(placeholder);
    return [...out];
  }, [fullWidth, displayFormat, locale, era, placeholder]);
  const valueNode = /* @__PURE__ */ jsx("span", { id: valueId, className: cn(sizingCandidates.length > 0 && INTRINSIC_CELL, "truncate", printed == null ? "text-quaternary" : "font-medium"), children: printed ?? placeholder });
  const trigger = /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      disabled,
      "aria-labelledby": labelId == null ? void 0 : [labelId, valueId, required && !hideRequiredIndicator ? requiredId : null].filter(Boolean).join(" "),
      "aria-describedby": describedBy,
      "aria-invalid": isInvalid || void 0,
      className: TRIGGER_CLASS,
      children: [
        sizingCandidates.length > 0 ? /* @__PURE__ */ jsxs("span", { className: INTRINSIC_STACK, children: [
          valueNode,
          /* @__PURE__ */ jsx(IntrinsicWidth, { candidates: sizingCandidates, className: "font-medium" })
        ] }) : valueNode,
        required && !hideRequiredIndicator ? /* @__PURE__ */ jsx("span", { id: requiredId, className: "sr-only", children: t.required }) : null,
        /* @__PURE__ */ jsx(TriggerGlyph, { size })
      ]
    }
  );
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      messageId: { hint: hintId, error: errorId },
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      required,
      hideRequiredIndicator,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        FieldShell,
        {
          size,
          invalid: isInvalid,
          disabled,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          className: cn(
            // The open state lives on the TRIGGER (Base UI puts `data-popup-open` there), so the shell
            // reads it with `has-*` rather than owning a variant it can never match. `focus-within`
            // already covers plain focus; this keeps the ring lit while the popover is open.
            "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
            isInvalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring"
          ),
          onMouseDown: (event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            event.currentTarget.querySelector("button")?.click();
          },
          children: [
            /* @__PURE__ */ jsx(
              Popover,
              {
                open: picker.open,
                onOpenChange: picker.onOpenChange,
                trigger,
                side,
                align,
                size: "lg",
                className: "max-h-[var(--available-height)] max-w-none",
                dividers: commit === "confirm" ? "line" : "none",
                "aria-label": label ?? t.openCalendar,
                footer: commit === "confirm" ? () => /* @__PURE__ */ jsx(ApplyRow, { onCancel: picker.close, onApply: picker.apply }) : void 0,
                children: /* @__PURE__ */ jsxs("div", { className: BODY, children: [
                  /* @__PURE__ */ jsx(
                    TypedRow,
                    {
                      value: picker.draft,
                      onValueChange: onTypedChange,
                      format: dateInputFormat,
                      hasTime,
                      era,
                      size,
                      min,
                      max
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    DayGrid,
                    {
                      mode: "single",
                      selected: picker.draft,
                      onSelect: (next) => onGridSelect(next),
                      month,
                      onMonthChange: setMonth,
                      min,
                      max,
                      disabledDates,
                      locale,
                      weekStartsOn,
                      era,
                      size,
                      defaultMonth
                    }
                  )
                ] })
              }
            ),
            /* @__PURE__ */ jsx(Field.Control, { type: "hidden", name, required, value: toFormValue(committed, hasTime), readOnly: true })
          ]
        }
      )
    }
  ) });
}
DatePicker.displayName = "DatePicker";
var EMPTY_RANGE2 = { start: null, end: null };
function DateRangePicker(props) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    presets,
    months = 2,
    minNights,
    maxNights,
    format: formatProp,
    dateInputFormat = DEFAULT_FORMAT,
    commit = "instant",
    placeholder: placeholderProp,
    side = "bottom",
    align = "start",
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    name,
    id,
    min,
    max,
    disabledDates,
    locale: localeProp,
    weekStartsOn: weekStartsOnProp,
    era: eraProp,
    labels,
    size = "md",
    defaultMonth,
    className
  } = props;
  const t = useLabels("datePicker", DATE_PICKER_LABELS, labels);
  const publishedLabels = usePublishedLabels("datePicker", labels);
  const placeholder = placeholderProp ?? t.rangePlaceholder;
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const era = eraProp ?? app.era ?? "ce";
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const hasTime = hasTimeSegments(dateInputFormat);
  const displayFormat = formatProp ?? defaultDisplayFormat(dateInputFormat);
  const [rawCommitted, setCommitted] = useControllable(value, defaultValue, (next) => onValueChange?.(next ?? EMPTY_RANGE2));
  const committed = React5.useMemo(
    () => ({ start: normalizeValue(rawCommitted?.start, hasTime), end: normalizeValue(rawCommitted?.end, hasTime) }),
    [rawCommitted?.start, rawCommitted?.end, hasTime]
  );
  React5.useEffect(() => {
    warnFormatMismatch("DateRangePicker", formatProp, dateInputFormat);
  }, [formatProp, dateInputFormat]);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const reactId = React5.useId();
  const base = id ?? reactId;
  const labelId = label == null ? void 0 : `${base}-label`;
  const valueId = `${base}-value`;
  const requiredId = `${base}-required`;
  const hintId = `${base}-hint`;
  const errorId = `${base}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : void 0;
  const [month, setMonth] = React5.useState(committed.start ?? defaultMonth);
  const picker = usePickerDraft(committed, commit, setCommitted, (seeded) => setMonth(seeded.start ?? defaultMonth));
  function onGridSelect(next) {
    const merged = {
      start: withTimeOf(next.start, picker.draft.start, hasTime),
      end: withTimeOf(next.end, picker.draft.end ?? picker.draft.start, hasTime)
    };
    picker.setDraft(merged);
    if (merged.start != null) setMonth(merged.start);
    if (commit === "instant" && merged.start != null && merged.end != null) picker.close();
  }
  function onTypedChange(edge, next) {
    if (next == null) return;
    const allowed = clampToBounds(next, min, max, disabledDates);
    if (allowed == null) return;
    picker.setDraft({ ...picker.draft, [edge]: allowed });
    setMonth(edge === "start" ? allowed : picker.draft.start ?? allowed);
  }
  function onPresetPick(range) {
    picker.setDraft(range);
    if (range.start != null) setMonth(range.start);
    if (commit === "instant") picker.close();
  }
  const printed = rangeLabel(committed, displayFormat, locale, era);
  const trigger = /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      disabled,
      "aria-labelledby": labelId == null ? void 0 : [labelId, valueId, required && !hideRequiredIndicator ? requiredId : null].filter(Boolean).join(" "),
      "aria-describedby": describedBy,
      "aria-invalid": isInvalid || void 0,
      className: TRIGGER_CLASS,
      children: [
        /* @__PURE__ */ jsx("span", { id: valueId, className: cn("truncate", printed == null ? "text-quaternary" : "font-medium"), children: printed ?? placeholder }),
        required && !hideRequiredIndicator ? /* @__PURE__ */ jsx("span", { id: requiredId, className: "sr-only", children: t.required }) : null,
        /* @__PURE__ */ jsx(TriggerGlyph, { size })
      ]
    }
  );
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      messageId: { hint: hintId, error: errorId },
      tooltip,
      tooltipDescription,
      hint,
      error,
      isInvalid,
      showError,
      required,
      hideRequiredIndicator,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        FieldShell,
        {
          size,
          invalid: isInvalid,
          disabled,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          className: cn(
            "has-[[data-popup-open]]:outline-2 has-[[data-popup-open]]:-outline-offset-2",
            isInvalid ? "has-[[data-popup-open]]:outline-focus-ring-error" : "has-[[data-popup-open]]:outline-focus-ring"
          ),
          onMouseDown: (event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            event.currentTarget.querySelector("button")?.click();
          },
          children: [
            /* @__PURE__ */ jsx(
              Popover,
              {
                open: picker.open,
                onOpenChange: picker.onOpenChange,
                trigger,
                side,
                align,
                size: "lg",
                className: "max-h-[var(--available-height)] max-w-none",
                dividers: commit === "confirm" ? "line" : "none",
                "aria-label": label ?? t.openRange,
                footer: commit === "confirm" ? () => /* @__PURE__ */ jsx(ApplyRow, { onCancel: picker.close, onApply: picker.apply }) : void 0,
                children: /* @__PURE__ */ jsxs("div", { className: BODY, children: [
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsx(
                      TypedRow,
                      {
                        label: t.startDate,
                        value: picker.draft.start,
                        onValueChange: (next) => onTypedChange("start", next),
                        format: dateInputFormat,
                        hasTime,
                        era,
                        size,
                        min,
                        max
                      }
                    ),
                    /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "shrink-0 text-fg-quaternary", children: "\u2013" }),
                    /* @__PURE__ */ jsx(
                      TypedRow,
                      {
                        label: t.endDate,
                        value: picker.draft.end,
                        onValueChange: (next) => onTypedChange("end", next),
                        format: dateInputFormat,
                        hasTime,
                        era,
                        size,
                        min,
                        max
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxs("div", { className: BODY_ROW, children: [
                    presets != null && presets.length > 0 ? /* @__PURE__ */ jsx(PresetRail, { presets, value: picker.draft, onPick: onPresetPick }) : null,
                    /* @__PURE__ */ jsx(
                      DayGrid,
                      {
                        mode: "range",
                        selected: picker.draft,
                        onSelect: (next) => onGridSelect(next),
                        months,
                        minNights,
                        maxNights,
                        month,
                        onMonthChange: setMonth,
                        min,
                        max,
                        disabledDates,
                        locale,
                        weekStartsOn,
                        era,
                        size,
                        defaultMonth
                      }
                    )
                  ] })
                ] })
              }
            ),
            /* @__PURE__ */ jsx(Field.Control, { type: "hidden", name, required, value: toFormValue(committed.start, hasTime), readOnly: true }),
            name == null ? null : /* @__PURE__ */ jsx("input", { type: "hidden", name: `${name}End`, value: toFormValue(committed.end, hasTime), readOnly: true })
          ]
        }
      )
    }
  ) });
}
DateRangePicker.displayName = "DateRangePicker";

export { DATE_PRESETS, DateCalendar, DatePicker, DateRangeCalendar, DateRangePicker, resolvePreset };
//# sourceMappingURL=chunk-7QXOGAN6.js.map
//# sourceMappingURL=chunk-7QXOGAN6.js.map