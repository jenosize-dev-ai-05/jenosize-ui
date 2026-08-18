/**
 * **The only file in `src/` allowed to name `react-day-picker`.**
 *
 * The same posture `src/components/table/use-table.ts` holds with `@tanstack/react-table` and
 * `src/form/` holds with `react-hook-form`: a real dependency does the behaviour, and none of its
 * vocabulary reaches a public type, a prop, a doc example or a playground snippet. The gate:
 *
 * ```bash
 * grep -rn "react-day-picker" src/ --include='*.ts' --include='*.tsx' \
 *   | grep -v "src/lib/day-grid.tsx"
 * # must return nothing
 * ```
 *
 * **Why `src/lib/` and not a component folder.** Both `date-calendar/` (the two bare grids) and
 * `date-picker/` (the two field-plus-popover pickers) render this, and `scripts/build-graph.mjs`
 * walks only `src/components/*` — so a module here lets neither folder name the other. That hides
 * the edge from `graph.json` rather than removing it; what it genuinely prevents is a bare
 * `<DateCalendar>` publishing `popover`, `dialog`, `field` and `button` in its transitive set. The
 * same reasoning `src/lib/scroll-area.tsx` and `src/lib/picker-draft.ts` are written on.
 *
 * It leaves one import pointing back into `src/components/` — the chevrons — and that is required
 * rather than sloppy: a glyph must come from the catalogue (`scripts/check-icons.mjs` fails an inline
 * `<svg>` anywhere in `src/`), and a fixed chevron is this component's own chrome, never a caller slot
 * to inject. `src/form/Form.tsx` already reaches for an icon the same way.
 *
 * So `DayPicker`, `DateRange`, `Matcher`, `UI`, `DayFlag`, `SelectionState`, `ClassNames`,
 * `CustomComponents`, `Formatters` and `Labels` all die here. What crosses the boundary is
 * {@link DayGridProps}, spelled in our own words, and `DateRangeValue` (`start`/`end`) rather than
 * rdp's `{ from, to }`.
 *
 * **The stylesheet is never imported.** Every visible class comes from `day-grid-classes.ts`'s map, and
 * `getDefaultClassNames()` is deliberately not called: an unstyled `UI` key then falls back to rdp's
 * own `rdp-*` class string, which is inert without `style.css`. An unstyled key therefore renders
 * unstyled rather than wrongly styled.
 */
import { addYears, startOfMonth } from "date-fns";
import * as React from "react";
import { DayFlag, DayPicker, type Matcher, SelectionState, UI } from "react-day-picker";

import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "../components/icons/core";

import { cn } from "./cn";
import { weekStartIndex, type WeekStart } from "./date";
import { eraFormatters, eraLabels, fromRdpRange, toRdpRange } from "./day-grid-adapter";
import { dayGridClasses, type SelectionPaint } from "./day-grid-classes";
import { warnPositiveInt } from "./dev-warn";

import type { DateCalendarSize, DateRangeValue, Era } from "./date-types";
import type { Locale } from "date-fns";

/** Our vocabulary, in and out. Internal — the four components resolve their own props down to this. */
export interface DayGridProps {
  /** `"single"` emits `Date | null`; `"range"` emits a total `DateRangeValue`. */
  mode: "single" | "range";
  /** Current selection, in the mode's own shape. */
  selected: Date | null | DateRangeValue;
  /** Fires on every day click. `"single"` hands back `Date | null` (clicking the selected day clears
   *  it); `"range"` hands back a `DateRangeValue` that is never `null`. */
  onSelect: (next: Date | null | DateRangeValue) => void;
  /** Months rendered side by side. @default 1 */
  months?: 1 | 2;

  /* the resolved DateCommonProps */
  min?: Date;
  max?: Date;
  disabledDates?: readonly Date[] | ((date: Date) => boolean);
  locale: Locale;
  weekStartsOn: WeekStart;
  era: Era;
  size: DateCalendarSize;
  defaultMonth?: Date;

  /** Controlled displayed month — used by the PICKERS, so typing a complete date can move the grid.
   *  The standalone calendars leave it undefined and rdp owns its own month from `defaultMonth`. */
  month?: Date;
  onMonthChange?: (month: Date) => void;

  /** Range only: the minimum / maximum number of NIGHTS a selectable range may span. */
  minNights?: number;
  maxNights?: number;

  /** Accessible name for the grid container. */
  ariaLabel?: string;
  /** Layout/spacing only. */
  className?: string;
}

/** rdp's own `disabled` channel, assembled from our three sources. Both halves of `min`/`max` are
 *  needed and they do different jobs: `startMonth`/`endMonth` bound NAVIGATION, this bounds
 *  SELECTION. One without the other either lets a user reach a month where every day is dead, or lets
 *  them select a day in a month they can still reach. */
function disabledMatchers(min?: Date, max?: Date, disabledDates?: readonly Date[] | ((date: Date) => boolean)): Matcher[] | undefined {
  const matchers: Matcher[] = [];
  if (min) matchers.push({ before: min });
  if (max) matchers.push({ after: max });
  if (typeof disabledDates === "function") matchers.push(disabledDates);
  else if (disabledDates) matchers.push([...disabledDates]);
  return matchers.length > 0 ? matchers : undefined;
}

/** Our icons, in rdp's chevron slot. rdp asks for one component and passes an `orientation`. */
function Chevron({ orientation }: { orientation?: "up" | "down" | "left" | "right" }) {
  if (orientation === "left") return <ChevronLeftIcon />;
  if (orientation === "right") return <ChevronRightIcon />;
  return <ChevronDownIcon />;
}

/**
 * The root, given a `role` so a caller-supplied `aria-label` is legal AND exposed.
 *
 * rdp puts `aria-label` on its root `<div>`, which has no role — and `aria-label` on a generic
 * element is **prohibited** (axe's `aria-prohibited-attr`), so it would both fail the a11y gate and
 * be dropped by the AT that reads it. `role="group"` is the smallest role that can carry a name and
 * says the right thing: this is a labelled cluster of controls, not a landmark and not a second grid.
 *
 * Only mounted when the caller actually names it — the month grid inside already names itself
 * ("August 2026", via rdp's `labelGrid`), so an unnamed group would be a nesting level that announces
 * nothing.
 */
function NamedRoot({ rootRef, ...rest }: { rootRef?: React.Ref<HTMLDivElement> } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} ref={rootRef} role="group" />;
}

export function DayGrid(props: DayGridProps) {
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
    className,
  } = props;

  // rdp ABSORBS a bad night bound rather than erroring: `addToRange` guards its minimum with `min > 1`,
  // so `minNights={0}` or a negative silently disables the bound, and a fraction can never be met by an
  // integer day difference. A clamp would hide the caller's mistake; this reports it (AGENTS §4).
  const component = mode === "range" ? "DateRangeCalendar / DateRangePicker" : "DateCalendar / DatePicker";
  warnPositiveInt(component, "minNights", minNights);
  warnPositiveInt(component, "maxNights", maxNights);

  // Which state owns the brand fill. A range that is still half-open has no `range_*` class on any cell
  // (rdp gates all three on both ends being set), so its start day is painted by `selected` — see
  // `dayGridClasses`'s `selection` note.
  const range = mode === "range" ? (selected as DateRangeValue | null) : null;
  const selection: SelectionPaint = mode === "single" ? "single" : range?.start != null && range.end != null ? "range-complete" : "range-open";

  const classes = dayGridClasses(size, months, selection);

  /* rdp's `classNames` is keyed by its own three enums. This is the one place those names appear, so
     a key renamed in a future major fails to compile HERE rather than silently going unstyled. */
  const classNames = React.useMemo(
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
      [SelectionState.range_end]: classes.range_end,
    }),
    [classes, className]
  );

  /* A year DROPDOWN is only useful over a bounded span. Over an unbounded range rdp would default the
     list to 100 years — a 100-item native select in a 320px popover — so the plain label caption is
     the default and the dropdowns appear exactly when the caller's own `min`/`max` make them short.
     Two years is the threshold: below it the year is reachable in a few arrow presses. */
  const spansYears = min != null && max != null && max.getTime() > addYears(min, 2).getTime();
  const captionLayout = spansYears ? ("dropdown" as const) : ("label" as const);

  const shared = {
    numberOfMonths: months,
    startMonth: min ? startOfMonth(min) : undefined,
    endMonth: max ? startOfMonth(max) : undefined,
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
    navLayout: "around" as const,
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
    "aria-label": ariaLabel,
  };

  if (mode === "range") {
    const value = selected as DateRangeValue | null;
    return (
      <DayPicker
        {...shared}
        mode="range"
        selected={toRdpRange(value)}
        onSelect={(next) => onSelect(fromRdpRange(next))}
        // A third click STARTS OVER instead of stretching the range it already has — the standard
        // date-range gesture, and the only one that lets a user correct a mis-clicked start without
        // first clearing. `useRange` reads it only when the range is complete or empty, so the
        // SECOND click still extends (`resetOnSelect` + `addToRange` divide exactly there).
        resetOnSelect
        // **rdp's `min`/`max` are NIGHT counts, not day counts** — its own TSDoc says "number of days",
        // but `addToRange` compares them against `differenceInCalendarDays(to, from)`, which is the
        // number of nights (Aug 1 → Aug 3 is 3 days and 2 nights, and diff is 2). So these pass
        // straight through, and a `+ 1` here would silently make every bound one night too strict.
        // Asserted explicitly in `DateCalendar.test.tsx`, because it is invisible either way.
        min={minNights}
        max={maxNights}
      />
    );
  }

  const value = selected as Date | null;
  return <DayPicker {...shared} mode="single" selected={value ?? undefined} onSelect={(next) => onSelect(next ?? null)} />;
}
