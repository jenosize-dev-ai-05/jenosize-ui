/**
 * `useCalendar()` — **the one state owner.**
 *
 * It holds every piece of calendar state and echoes back everything a view needs, so `<Calendar>`
 * can take **only** `instance` and there is nothing to reconcile. Same posture as `useTable()` and
 * `useForm()`: the instance prop is REQUIRED and EXCLUSIVE, because a second channel means props
 * that are silently dead and duplicates that can disagree (`docs/api-policy.md` § one state owner,
 * gated by `pnpm state:check`).
 *
 * ## Why a hook at all
 *
 * Because the caller owns the toolbar. A caller-built toolbar has to render "August 2026" /
 * "Aug 3 – 9, 2026" / "Wednesday, Aug 5, 2026" and wire prev/next/today — all of which are locale-,
 * era- **and** timezone-dependent. Without the hook every consumer re-implements that arithmetic.
 * With it they read `cal.periodLabel` and call `cal.prev()`, and the calendar needs no toolbar props.
 *
 * ```tsx
 * const cal = useCalendar({ events, timeZone: "Asia/Bangkok", locale: th, era: "be" });
 *
 * <ButtonUtility icon={ChevronLeftIcon} onClick={cal.prev} aria-label="Previous" />
 * <h2>{cal.periodLabel}</h2>                    // "สิงหาคม 2569"
 * <Calendar instance={cal} />
 * ```
 */
import { enUS } from "date-fns/locale";
import * as React from "react";

import {
  addDaysIn,
  dayKey,
  differenceInDaysIn,
  displayYear,
  formatIn,
  monthOf,
  resolveTimeZone,
  startOfDayIn,
  startOfLastDayOfMonthIn,
  startOfMonthIn,
  DEFAULT_WEEK_START,
  type Era,
  type WeekStart,
} from "../../lib/date";
import { devWarn } from "../../lib/dev-warn";
import { useLabels, type LabelReader } from "../../lib/labels";
import { useLocaleConfig } from "../../lib/locale";
import { useControllable } from "../../lib/use-controllable";

import { monthGrid, step, viewDays, visibleRange, weekDays, dayColumns } from "./geometry";
import { CALENDAR_LABELS } from "./labels";
import { groupByDay, laneMultiDay, packOverlaps } from "./layout";

import type { CalendarConfig, CalendarDay, CalendarDraft, CalendarEvent, CalendarView, DayGroup, LaneResult, PositionedEvent, SlotDuration } from "./types";
import type { Locale } from "date-fns";

/** How many lanes of multi-day bars a month cell shows before the rest become "+N more". */
const MONTH_LANE_BUDGET = 3;

/** Everything a view needs to draw, derived per view. One object so the memo has one identity. */
export interface CalendarLayout<E extends CalendarEvent> {
  /** Month view's 6 × 7 rows. Empty for the other views. */
  monthRows: readonly (readonly CalendarDay[])[];
  /** The day columns week/day view draws, in order. */
  days: readonly CalendarDay[];
  /** Timed events, packed into overlap columns, keyed by `dayKey`. */
  timed: ReadonlyMap<string, readonly PositionedEvent<E>[]>;
  /** Multi-day / all-day bars — month's spanning bars AND week/day's all-day row, from ONE call. */
  lanes: LaneResult<E>;
  /** Agenda view's day groups. Empty for the other views. */
  groups: readonly DayGroup<E>[];
}

export interface UseCalendarOptions<E extends CalendarEvent> {
  /** The events to draw. Extend `CalendarEvent` and the generic carries your payload everywhere. */
  events: readonly E[];

  /** Controlled view. @default "month" */
  view?: CalendarView;
  /** Uncontrolled initial view. @default "month" */
  defaultView?: CalendarView;
  /** Fires whenever the view changes. */
  onViewChange?: (view: CalendarView) => void;
  /** Controlled focused date — the period the grid draws. */
  focusedDate?: Date;
  /** Uncontrolled initial focused date. @default `now` */
  defaultFocusedDate?: Date;
  /** Fires whenever the focused date changes (prev / next / today / setFocusedDate). */
  onFocusedDateChange?: (date: Date) => void;

  /** IANA zone the grid draws in. @default the resolved local zone */
  timeZone?: string;
  /** date-fns locale object — drives the weekday names, the month caption and the printed formats.
   *  It does **not** drive the week start; that is {@link weekStartsOn}. @default enUS */
  locale?: Locale;
  /** Which day the week grid starts on. `"locale"` defers to the date-fns locale's own week start
   *  (Sunday for `enUS`, `ja` and `th`; Monday for `enGB` and `de`). @default "monday" */
  weekStartsOn?: WeekStart;
  /** Display era. `"be"` shifts only the PRINTED year; every emitted `Date` stays CE. @default "ce" */
  era?: Era;
  /**
   * Pin "now" for SSR determinism, a deterministic story, or a visual baseline. A pinned value is
   * **frozen**; left unset, "now" is captured once per mount and then advances every minute.
   * @default new Date(), ticking each minute
   */
  now?: Date;
  /** The visible hour window, `[startHour, endHour)`. @default [0, 24] */
  hours?: [number, number];
  /** Snap granularity in minutes — the snap step, the `onSlotClick` range, and the grab step. @default 30 */
  slotDuration?: SlotDuration;

  /** A chip was activated. Receives your own event type. */
  onEventClick?: (event: E) => void;
  /** An empty slot / day cell was activated, or a create sweep was released. Bounds are snapped. */
  onSlotClick?: (range: { start: Date; end: Date; allDay: boolean }) => void;
  /** A drag or grab-mode move committed. `next` is the snapped destination. */
  onEventChange?: (event: E, next: { start: Date; end: Date }) => void;
  /** Veto a destination. While it returns `false` the ghost renders invalid and the drop is refused. */
  canPlace?: (draft: { event: E | null; start: Date; end: Date; allDay: boolean }) => boolean;
}

export interface UseCalendarResult<E extends CalendarEvent> {
  /* — navigation: what a caller's toolbar reads — */
  view: CalendarView;
  setView: (view: CalendarView) => void;
  focusedDate: Date;
  setFocusedDate: (date: Date) => void;
  prev: () => void;
  next: () => void;
  today: () => void;
  /** Locale-, era- and zone-aware, and different per view. `"August 2026"` · `"Aug 3 – 9, 2026"`. */
  periodLabel: string;
  /**
   * The same period as an explicit **span**, both ends spelled in full —
   * `"Aug 1, 2026 – Aug 31, 2026"`. The second line of a two-line toolbar heading.
   *
   * Month view spans the MONTH, not the 6×7 grid the month is drawn on. Here for the same reason
   * `periodLabel` is: it needs date-fns, the configured zone and era handling, none of which a
   * caller has — `formatIn` is not a public export.
   */
  rangeLabel: string;
  /**
   * The focused date's **month**, in every view — `"August 2026"`.
   *
   * The heading line above `rangeLabel`. Distinct from `periodLabel`, which names the period in
   * month/day view but spans it in week/agenda — so a week-view heading built from `periodLabel`
   * plus `rangeLabel` said the same thing twice. This one is always the name.
   */
  monthLabel: string;
  /** Which week of its month the focused date is in — `"Week 1"`. Days 1–7 are week 1, and so on. */
  weekLabel: string;
  /**
   * **Today**, split for a two-line date chip — `{ month: "Aug", day: "6" }`.
   *
   * Always `now`, never the focused date, so the chip stays a fixed "you are here" marker while you
   * navigate. Pair it with `today()`.
   */
  todayLabel: { month: string; day: string };

  /* — derived data the views consume — */
  visibleRange: { start: Date; end: Date };
  visibleEvents: readonly E[];
  /** The resolved timeZone / locale / era / hours / slotDuration / now. */
  config: CalendarConfig;
  layout: CalendarLayout<E>;

  /* — interaction, echoed so the views hold no state — */
  draft: CalendarDraft<E> | null;
  setDraft: (draft: CalendarDraft<E> | null) => void;
  grabbed: E | null;
  setGrabbed: (event: E | null) => void;
  /** Whether a destination is allowed. Always answerable — `true` when no `canPlace` was given. */
  canPlace: (draft: { event: E | null; start: Date; end: Date; allDay: boolean }) => boolean;
  /** The caller's handlers, always callable (no-ops when not supplied), so views need no guards. */
  onEventClick: (event: E) => void;
  onSlotClick: (range: { start: Date; end: Date; allDay: boolean }) => void;
  commit: (event: E, next: { start: Date; end: Date }) => void;
}

/* -------------------------------------------------------------------------- */
/*  Controlled / uncontrolled                                                 */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/*  The hook                                                                  */
/* -------------------------------------------------------------------------- */

export function useCalendar<E extends CalendarEvent>(options: UseCalendarOptions<E>): UseCalendarResult<E> {
  const {
    events,
    view: viewProp,
    defaultView = "month",
    onViewChange,
    focusedDate: focusedProp,
    defaultFocusedDate,
    onFocusedDateChange,
    timeZone: timeZoneProp,
    locale: localeProp,
    weekStartsOn: weekStartsOnProp,
    era: eraProp,
    now: nowProp,
    hours = [0, 24],
    slotDuration = 30,
    onEventClick,
    onSlotClick,
    onEventChange,
    canPlace,
  } = options;

  /* `now` is pinned ONCE per mount when not supplied, then advanced each minute. A bare `new Date()`
   * in the render body would be a new instant every render — the layout memo would never hit, and
   * under SSR the server's value would differ from the client's and the now-line would hydrate
   * mismatched. The lazy initializer gives the same once-per-mount value the old ref did.
   *
   * A caller-supplied `now` NEVER ticks, and that asymmetry is the point: pinning is what makes a
   * story, a test and a visual baseline deterministic, so the interval must not touch it. Left
   * unpinned there was no interval at all, which meant a real app's "current time" rule froze at the
   * mount instant and was an hour wrong an hour later — worse than absent, because it looks right. */
  const pinned = nowProp !== undefined;
  const [autoNow, setAutoNow] = React.useState<Date>(() => new Date());
  React.useEffect(() => {
    if (pinned) return;
    // Not aligned to the minute boundary: at 40px per 30-minute slot a full minute of drift is 1.3px,
    // and aligning would cost a second timer to schedule and tear down.
    const id = setInterval(() => setAutoNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [pinned]);
  const now = nowProp ?? autoNow;

  /* `prop ?? provider ?? the shipped default`. Deliberately NOT a default parameter: `locale = enUS`
   * fires on `undefined`, which is exactly what an unset prop is, so it would shadow the provider
   * entirely and the app-wide setting would silently do nothing. */
  // The hook itself prints `weekLabel`, so it resolves the table too — from the APP scope only,
  // since `useCalendar` is a hook and carries no per-instance `labels` prop of its own.
  const labels = useLabels("calendar", CALENDAR_LABELS, undefined);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const era = eraProp ?? app.era ?? "ce";
  const timeZone = resolveTimeZone(timeZoneProp ?? app.timeZone);

  /* Both pairs devWarn ONCE when the caller supplies controlled AND default. Controlled wins —
   * whoever passed the controlled prop is driving, so honouring the seed instead would look like the
   * component ignoring its own props. */
  const bothView = viewProp !== undefined && options.defaultView !== undefined;
  const bothFocused = focusedProp !== undefined && defaultFocusedDate !== undefined;
  const warnedBoth = React.useRef(false);
  if (!warnedBoth.current && (bothView || bothFocused)) {
    warnedBoth.current = true;
    const pair = bothView ? "`view` and `defaultView`" : "`focusedDate` and `defaultFocusedDate`";
    devWarn(`useCalendar() received both ${pair} — the controlled prop wins. Pass one or the other.`);
  }

  const [view, setView] = useControllable<CalendarView>(viewProp, defaultView, onViewChange);
  const [focusedDate, setFocusedDate] = useControllable<Date>(
    focusedProp,
    // The uncontrolled seed is a DAY, not an instant: the grid draws a period, and a mid-afternoon
    // seed would make `focusedDate` compare unequal to any cell's own midnight.
    defaultFocusedDate ?? startOfDayIn(now, timeZone),
    onFocusedDateChange
  );

  /* ── config ─────────────────────────────────────────────────────────────────────────────────────
   * Keyed on primitives so a caller passing a fresh `hours` array literal every render does not
   * invalidate the entire layout. `now.getTime()`, never `now` — a fresh `new Date(sameInstant)` is a
   * new object, and identity keys would recompute everything each render. */
  const [hoursFrom, hoursTo] = hours;
  const config = React.useMemo<CalendarConfig>(
    () => ({ timeZone, locale, weekStartsOn, era, hours: [hoursFrom, hoursTo], slotDuration, now }),
    [timeZone, locale, weekStartsOn, era, hoursFrom, hoursTo, slotDuration, now.getTime()] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const focusedKey = focusedDate.getTime();
  const range = React.useMemo(() => visibleRange(view, focusedDate, config), [view, focusedKey, config]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── the events key ─────────────────────────────────────────────────────────────────────────────
   *
   * **`getTime()`, never `Date` identity.** A fresh `new Date(json.start)` per fetch is a new object
   * holding the same instant, so an identity-keyed memo recomputes the whole layout on every render
   * of a component that re-parses its data.
   *
   * **What goes in, and the one deliberate omission.** Every field that a re-render must be able to
   * see: the positions (`start`/`end`/`allDay`) AND the primitives a chip prints (`title`, `color`,
   * `disabled`). Leaving the primitives out would memoize a stale title into the layout, since the
   * layout carries the event objects.
   *
   * The `leading` / `trailing` **node** slots are deliberately excluded, and excluding them is what
   * makes the memo work at all: `leading={<Indicator />}` builds a new element on every render, so
   * keying on node identity would invalidate the layout every single frame — the memo would never
   * hit once. A node changing while every primitive stays equal is a caller re-creating identical
   * JSX, which is exactly the case worth memoizing away. */
  const eventsKey = React.useMemo(
    () =>
      events
        .map((e) => `${e.id}:${e.start.getTime()}:${e.end.getTime()}:${e.allDay === true ? 1 : 0}:${e.color ?? ""}:${e.disabled === true ? 1 : 0}:${e.title}`)
        .join("|"),
    [events]
  );

  /* `events` is read through a ref inside the two memos below so a NEW ARRAY holding equal values
   * does not invalidate them — `eventsKey` is the real dependency, and it is value-based. */
  const eventsRef = React.useRef(events);
  eventsRef.current = events;

  /* Filter BEFORE layout, so a 10k-event array only pays for the visible slice. The test is
   * half-open overlap, not containment: an event that merely crosses the edge is visible. */
  const visibleEvents = React.useMemo(
    () => eventsRef.current.filter((e) => e.start < range.end && e.end > range.start),
    [eventsKey, range] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const layout = React.useMemo<CalendarLayout<E>>(() => {
    const monthRows = view === "month" ? monthGrid(focusedDate, config) : [];
    const days = view === "month" ? monthRows.flat() : view === "day" ? dayColumns(focusedDate, config) : weekDays(focusedDate, config);

    const timed = new Map<string, readonly PositionedEvent<E>[]>();
    if (view === "week" || view === "day") {
      for (const d of days) {
        const ofDay = visibleEvents.filter((e) => dayKey(e.start, config.timeZone) === d.key);
        timed.set(d.key, packOverlaps(ofDay, config, d.key));
      }
    }

    // ONE call feeds both consumers: month's spanning bars and week/day's all-day row. A bug here
    // shows in two places, which is why it carries the biggest share of the layout tests.
    const rows = view === "month" ? monthRows : [days];
    const lanes = laneMultiDay(visibleEvents, rows, config, view === "month" ? MONTH_LANE_BUDGET : Infinity);

    const groups = view === "agenda" ? groupByDay(visibleEvents, days, config) : [];

    return { monthRows, days, timed, lanes, groups };
  }, [view, focusedKey, config, visibleEvents]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── navigation ─────────────────────────────────────────────────────────────────────────────── */

  const prev = React.useCallback(() => setFocusedDate(step(view, focusedDate, -1, config)), [setFocusedDate, view, focusedDate, config]);
  const next = React.useCallback(() => setFocusedDate(step(view, focusedDate, 1, config)), [setFocusedDate, view, focusedDate, config]);
  const today = React.useCallback(
    // The CONFIGURED zone's today, not the runtime's: with `timeZone: "Asia/Bangkok"` and `now` at
    // 18:00Z, "today" is tomorrow's date.
    () => setFocusedDate(startOfDayIn(config.now, config.timeZone)),
    [setFocusedDate, config]
  );

  // Both keyed on `focusedKey` rather than the `Date` — a new Date object with the same day would
  // otherwise re-run the format on every render.
  const periodLabel = React.useMemo(() => buildPeriodLabel(view, focusedDate, config), [view, focusedKey, config]); // eslint-disable-line react-hooks/exhaustive-deps
  const rangeLabel = React.useMemo(() => buildRangeLabel(view, focusedDate, config), [view, focusedKey, config]); // eslint-disable-line react-hooks/exhaustive-deps
  const monthLabel = React.useMemo(() => buildMonthLabel(focusedDate, config), [focusedKey, config]); // eslint-disable-line react-hooks/exhaustive-deps
  const weekLabel = React.useMemo(() => buildWeekLabel(focusedDate, config, labels), [focusedKey, config, labels]); // eslint-disable-line react-hooks/exhaustive-deps
  // Keyed on `now`, not on the focused date — the chip is a fixed marker, not a reflection of where
  // you have navigated to.
  const todayLabel = React.useMemo(() => buildTodayLabel(config), [config]);

  /* ── interaction ────────────────────────────────────────────────────────────────────────────── */

  const [draft, setDraft] = React.useState<CalendarDraft<E> | null>(null);
  const [grabbed, setGrabbed] = React.useState<E | null>(null);

  // Always answerable, so a view never writes `canPlace?.(…) ?? true` at five call sites.
  const canPlaceResolved = React.useCallback(
    (candidate: { event: E | null; start: Date; end: Date; allDay: boolean }) => canPlace?.(candidate) ?? true,
    [canPlace]
  );

  const handleEventClick = React.useCallback((event: E) => onEventClick?.(event), [onEventClick]);
  const handleSlotClick = React.useCallback((r: { start: Date; end: Date; allDay: boolean }) => onSlotClick?.(r), [onSlotClick]);
  const commit = React.useCallback((event: E, nextRange: { start: Date; end: Date }) => onEventChange?.(event, nextRange), [onEventChange]);

  return {
    view,
    setView,
    focusedDate,
    setFocusedDate,
    prev,
    next,
    today,
    periodLabel,
    rangeLabel,
    monthLabel,
    weekLabel,
    todayLabel,
    visibleRange: range,
    visibleEvents,
    config,
    layout,
    draft,
    setDraft,
    grabbed,
    setGrabbed,
    canPlace: canPlaceResolved,
    onEventClick: handleEventClick,
    onSlotClick: handleSlotClick,
    commit,
  };
}

/* -------------------------------------------------------------------------- */
/*  periodLabel                                                              */
/* -------------------------------------------------------------------------- */

/**
 * The heading a caller's toolbar prints, per view.
 *
 * | View | Shape |
 * |---|---|
 * | `month` | `"August 2026"` |
 * | `week` / `agenda` | `"Aug 3 – 9, 2026"`, or `"Aug 31 – Sep 6, 2026"` across a month boundary |
 * | `day` | `"Wednesday, Aug 5, 2026"` |
 *
 * The separator is an **en dash** with hair spaces, not a hyphen — a hyphen between two dates reads
 * as a compound word. The year is `displayYear`'s, so `era="be"` prints 2569 while every emitted
 * `Date` stays CE, exactly `DateInput`'s contract.
 */
function buildPeriodLabel(view: CalendarView, focused: Date, cfg: CalendarConfig): string {
  const { timeZone: tz, locale, era } = cfg;

  if (view === "month") {
    return `${formatIn(focused, tz, "LLLL", locale)} ${displayYear(focused, tz, era)}`;
  }

  if (view === "day") {
    return `${formatIn(focused, tz, "EEEE, MMM d", locale)}, ${displayYear(focused, tz, era)}`;
  }

  // week + agenda: the visible week's first and last day.
  const days = viewDays(view, focused, cfg);
  const first = days[0]?.date ?? focused;
  const last = days.at(-1)?.date ?? focused;
  const sameMonth = monthOf(first, tz).month === monthOf(last, tz).month && monthOf(first, tz).year === monthOf(last, tz).year;
  const left = formatIn(first, tz, "MMM d", locale);
  // A shared month collapses to one name ("Aug 3 – 9"); a crossed one prints both ("Aug 31 – Sep 6").
  const right = formatIn(last, tz, sameMonth ? "d" : "MMM d", locale);
  return `${left} – ${right}, ${displayYear(last, tz, era)}`;
}

/**
 * The period's **span**, spelled out in full — `"Aug 1, 2026 – Aug 31, 2026"`.
 *
 * The second line of a two-line toolbar heading, under {@link buildPeriodLabel}'s `"August 2026"`.
 * It exists for the same reason `periodLabel` does: a caller cannot build it without date-fns, era
 * handling and the configured zone, which is the whole argument for the hook. Without it every
 * consumer wanting UUI's header shape had to `import { format } from "date-fns"` and re-derive the
 * month's own boundaries — and `formatIn` is not a public export, so they could not even borrow ours.
 *
 * **Both ends always print their month and year**, unlike `periodLabel`'s collapsing form. This is
 * the explicit line; the compact one is already on the row above it, and a reader who dropped to the
 * second line did so because the first was not specific enough.
 *
 * Month view spans the **month**, not the 6×7 grid — the grid runs Jul 26 → Sep 5 for August, which
 * is a true statement about what is drawn and a useless one about what period you are looking at.
 */
/**
 * The **month** the focused date is in — `"August 2026"` — whatever the view.
 *
 * The heading line of a two-line toolbar, above {@link buildRangeLabel}'s span. `periodLabel` cannot
 * do this job because it is not one shape: it NAMES the period in month and day view but SPANS it in
 * week and agenda ("Aug 3 – 9, 2026"), so a week-view heading read as its own subtitle restated.
 * This is always the name, so the pair is always name-over-span.
 */
function buildMonthLabel(focused: Date, cfg: CalendarConfig): string {
  return `${formatIn(focused, cfg.timeZone, "LLLL", cfg.locale)} ${displayYear(focused, cfg.timeZone, cfg.era)}`;
}

/**
 * Which week of its month the focused date falls in — `"Week 1"`.
 *
 * **Counted in sevens from the 1st, not from a week boundary**: days 1–7 are week 1, 8–14 week 2, and
 * so on. The alternative — counting calendar rows — makes the number depend on the locale's week
 * start, so the same date would be "Week 1" for a Sunday-start reader and "Week 2" for a Monday-start
 * one. A label that changes meaning with a setting the reader cannot see is worse than no label.
 *
 * Computed through `differenceInDaysIn` in the configured zone rather than by parsing a formatted
 * day number: `formatIn(…, "d")` returns LOCALE digits, and `parseInt("๖")` is `NaN`.
 */
function buildWeekLabel(focused: Date, cfg: CalendarConfig, t: LabelReader<typeof CALENDAR_LABELS>): string {
  const offset = differenceInDaysIn(focused, startOfMonthIn(focused, cfg.timeZone), cfg.timeZone);
  return t.weekNumber({ week: Math.floor(offset / 7) + 1 });
}

/**
 * Today, split for a two-line date chip — `{ month: "Aug", day: "6" }`.
 *
 * Always `now`, never the focused date: it is the "you are here" marker a toolbar pairs with
 * `today()`, so it must not move when you navigate away. Split rather than pre-joined because the
 * chip stacks the two on separate lines with different type, and re-splitting a joined string is the
 * kind of thing that breaks on the first locale that orders them the other way.
 */
function buildTodayLabel(cfg: CalendarConfig): { month: string; day: string } {
  return {
    month: formatIn(cfg.now, cfg.timeZone, "MMM", cfg.locale),
    day: formatIn(cfg.now, cfg.timeZone, "d", cfg.locale),
  };
}

function buildRangeLabel(view: CalendarView, focused: Date, cfg: CalendarConfig): string {
  const { timeZone: tz, locale, era } = cfg;
  const write = (d: Date) => `${formatIn(d, tz, "MMM d", locale)}, ${displayYear(d, tz, era)}`;

  if (view === "day") return write(focused);

  if (view === "month") {
    return `${write(startOfMonthIn(focused, tz))} – ${write(startOfLastDayOfMonthIn(focused, tz))}`;
  }

  const days = viewDays(view, focused, cfg);
  return `${write(days[0]?.date ?? focused)} – ${write(days.at(-1)?.date ?? focused)}`;
}

/** The instant of the day after `day`'s midnight, in the config's zone — the exclusive end of a day. */
export function endOfDayExclusive(day: Date, cfg: CalendarConfig): Date {
  return addDaysIn(startOfDayIn(day, cfg.timeZone), cfg.timeZone, 1);
}
