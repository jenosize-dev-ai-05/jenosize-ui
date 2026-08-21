import { Card } from './chunk-6FGLABYH.js';
import { DEFAULT_WEEK_START, resolveTimeZone, startOfDayIn, dayKey, formatIn, displayYear, monthOf, differenceInDaysIn, startOfMonthIn, startOfLastDayOfMonthIn, toWireDate, toWireInstant, addDaysIn, startOfWeekIn, addMonthsIn, minutesFromMidnight, earlierOf, laterOf } from './chunk-4Y32RIC7.js';
import { useAutoScroll, useDrag, snapToStep } from './chunk-BH32X25C.js';
import { useControllable } from './chunk-WJB5GWAZ.js';
import { Popover } from './chunk-YQAYAJ2T.js';
import { ScrollView } from './chunk-SKJC2KYD.js';
import { useLocaleConfig } from './chunk-YIHKQ63K.js';
import { ACCENT, SUBTLE } from './chunk-6T3QAO5K.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { Slot } from './chunk-52IFGFTL.js';
import { ChevronLeftIcon, ChevronRightIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels, usePublishedLabels, LabelsContext } from './chunk-ZJIY642R.js';
import { devWarn, warnStickyNoScrollport } from './chunk-SF3HCW4G.js';
import { enUS } from 'date-fns/locale';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

// src/components/calendar/geometry.ts
var MONTH_ROWS = 6;
var DAYS_PER_WEEK = 7;
function windowMinutes(cfg) {
  const [from, to] = cfg.hours;
  return (to - from) * 60;
}
function slotCount(cfg) {
  return Math.round(windowMinutes(cfg) / cfg.slotDuration);
}
function day(midnight, cfg, monthAnchor) {
  const key = dayKey(midnight, cfg.timeZone);
  let outside = false;
  if (monthAnchor !== null) {
    const cell = monthOf(midnight, cfg.timeZone);
    const anchor = monthOf(monthAnchor, cfg.timeZone);
    outside = cell.month !== anchor.month || cell.year !== anchor.year;
  }
  return { key, date: midnight, outside, today: key === dayKey(cfg.now, cfg.timeZone) };
}
function monthGrid(month, cfg) {
  const first = startOfWeekIn(startOfMonthIn(month, cfg.timeZone), cfg.timeZone, cfg.locale, cfg.weekStartsOn);
  const rows = [];
  for (let r = 0; r < MONTH_ROWS; r += 1) {
    const row = [];
    for (let c = 0; c < DAYS_PER_WEEK; c += 1) {
      row.push(day(addDaysIn(first, cfg.timeZone, r * DAYS_PER_WEEK + c), cfg, month));
    }
    rows.push(row);
  }
  return rows;
}
function weekDays(focused, cfg) {
  const first = startOfWeekIn(focused, cfg.timeZone, cfg.locale, cfg.weekStartsOn);
  return Array.from({ length: DAYS_PER_WEEK }, (_, i) => day(addDaysIn(first, cfg.timeZone, i), cfg, null));
}
function dayColumns(focused, cfg) {
  return [day(startOfDayIn(focused, cfg.timeZone), cfg, null)];
}
function viewDays(view, focused, cfg) {
  switch (view) {
    case "month": {
      return monthGrid(focused, cfg).flat();
    }
    case "week":
    case "agenda": {
      return weekDays(focused, cfg);
    }
    case "day": {
      return dayColumns(focused, cfg);
    }
  }
}
function visibleRange(view, focused, cfg) {
  const days = viewDays(view, focused, cfg);
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) {
    const only = startOfDayIn(focused, cfg.timeZone);
    return { start: only, end: addDaysIn(only, cfg.timeZone, 1) };
  }
  return { start: first.date, end: addDaysIn(last.date, cfg.timeZone, 1) };
}
function step(view, focused, delta, cfg) {
  switch (view) {
    case "month": {
      return addMonthsIn(focused, cfg.timeZone, delta);
    }
    case "week":
    case "agenda": {
      return addDaysIn(focused, cfg.timeZone, delta * DAYS_PER_WEEK);
    }
    case "day": {
      return addDaysIn(focused, cfg.timeZone, delta);
    }
  }
}
function slotFromPoint(y, rect, cfg) {
  if (rect.height <= 0) return 0;
  const total = windowMinutes(cfg);
  const ratio = (y - rect.top) / rect.height;
  return Math.max(0, Math.min(total, ratio * total));
}
function snapMinutes(minutes, cfg) {
  return snapToStep(minutes, cfg.slotDuration);
}
function minutesToOffset(minutes, rect, cfg) {
  const total = windowMinutes(cfg);
  if (total <= 0) return 0;
  return minutes / total * rect.height;
}
function instantToWindowMinutes(instant, cfg) {
  return minutesFromMidnight(instant, cfg.timeZone) - cfg.hours[0] * 60;
}
var warnedOutside = /* @__PURE__ */ new Set();
function clampToHours(range, cfg, key) {
  const total = windowMinutes(cfg);
  const outside = range.end <= 0 || range.start >= total;
  const partly = range.start < 0 || range.end > total;
  if ((outside || partly) && key != null && !warnedOutside.has(key)) {
    warnedOutside.add(key);
    const [from, to] = cfg.hours;
    devWarn(
      `<Calendar> event "${key}" falls ${outside ? "entirely" : "partly"} outside the visible \`hours\` window [${from}, ${to}] \u2014 it is ${outside ? "not rendered" : "clipped"}. Widen \`hours\` or move the event.`
    );
  }
  return { start: Math.max(0, Math.min(total, range.start)), end: Math.max(0, Math.min(total, range.end)) };
}
function nowOffset(cfg, rect, visibleDays) {
  const todayKey2 = dayKey(cfg.now, cfg.timeZone);
  if (visibleDays.every((d) => d.key !== todayKey2)) return null;
  const minutes = instantToWindowMinutes(cfg.now, cfg);
  if (minutes < 0 || minutes > windowMinutes(cfg)) return null;
  return minutesToOffset(minutes, rect, cfg);
}
function initialScrollTop(nowPx, box, cfg, slotHeight) {
  const { viewportHeight, contentHeight, gridTop } = box;
  const target = nowPx !== null ? gridTop + nowPx - viewportHeight / 3 : (
    // No line: the window's own start. `gridTop` applies here too — the offset is measured from
    // the grid's first row, not from the top of the all-day row above it.
    gridTop + ((cfg.hours[0] === 0 ? 8 : cfg.hours[0]) - cfg.hours[0]) * 60 * (slotHeight / cfg.slotDuration)
  );
  return Math.max(0, Math.min(target, contentHeight - viewportHeight));
}
function moveDraft(event, delta, cfg) {
  const minutes = event.allDay === true ? 0 : snapMinutes(delta.minutes, cfg);
  const duration = event.end.getTime() - event.start.getTime();
  const byDay = delta.days === 0 ? event.start : addDaysIn(event.start, cfg.timeZone, delta.days);
  const start = minutes === 0 ? byDay : new Date(byDay.getTime() + minutes * 6e4);
  return { start, end: new Date(start.getTime() + duration) };
}
function resizeDraft(event, edge, deltaMinutes, cfg) {
  const delta = snapMinutes(deltaMinutes, cfg) * 6e4;
  const floor = cfg.slotDuration * 6e4;
  let start = event.start.getTime();
  let end = event.end.getTime();
  if (edge === "start") {
    start += delta;
    if (start > end) [start, end] = [end, start];
    if (end - start < floor) start = end - floor;
  } else {
    end += delta;
    if (end < start) [start, end] = [end, start];
    if (end - start < floor) end = start + floor;
  }
  return { start: new Date(start), end: new Date(end) };
}
function createDraft(anchor, current, cfg) {
  const a = anchor.getTime();
  const b = current.getTime();
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  const floor = cfg.slotDuration * 6e4;
  return { start: new Date(start), end: new Date(end - start < floor ? start + floor : end) };
}
function windowMinutesToInstant(dayDate, minutes, cfg) {
  const midnight = startOfDayIn(dayDate, cfg.timeZone).getTime();
  return new Date(midnight + (cfg.hours[0] * 60 + minutes) * 6e4);
}
function dayDelta(from, to, cfg) {
  return differenceInDaysIn(to, from, cfg.timeZone);
}

// src/components/calendar/labels.ts
var CALENDAR_LABELS = {
  /** The grid's landmark name, when the caller gave none. */
  nav: (ctx) => `Calendar, ${ctx.period}`,
  agendaEmpty: "Nothing scheduled this week.",
  /** VISIBLE — the time grid's all-day row, in the hour gutter. Lowercase, matching the hour labels
   *  beneath it ("9 AM"), and the one string in this scope a user READS rather than hears. */
  allDay: "all-day",
  /** A day cell that cannot take an event. */
  unavailable: (ctx) => `${ctx.name} (unavailable)`,
  /** A time-grid slot button — the same "(unavailable)" suffix, on a name that includes the hour. */
  slot: (ctx) => `${ctx.when}${ctx.placeable ? "" : " (unavailable)"}`,
  /** The week-of-month readout. */
  weekNumber: (ctx) => `Week ${ctx.week}`,
  /* ── the keyboard grab's live region ───────────────────────────────── */
  grabbed: (ctx) => `Grabbed ${ctx.title}. Use arrow keys to move, Enter to confirm, Escape to cancel.`,
  movedTo: (ctx) => `${ctx.title} moved to ${ctx.when}`,
  nowEndsAt: (ctx) => `${ctx.title} now ends at ${ctx.time}`
};

// src/components/calendar/layout.ts
function byStartThenEndThenId(a, b) {
  return a.start.getTime() - b.start.getTime() || a.end.getTime() - b.end.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
function timedOnly(events) {
  return events.filter((e) => e.allDay !== true);
}
function packOverlaps(events, cfg, columnKey) {
  const total = windowMinutes(cfg);
  const sorted = [...timedOnly(events)].sort(byStartThenEndThenId);
  const out = [];
  let cluster = [];
  let columnEnds = [];
  const closeCluster = () => {
    const width = columnEnds.length;
    for (const i of cluster) {
      const positioned = out[i];
      if (positioned) positioned.columns = width;
    }
    cluster = [];
    columnEnds = [];
  };
  for (const event of sorted) {
    const raw = { start: instantToWindowMinutes(event.start, cfg), end: instantToWindowMinutes(event.end, cfg) };
    if (raw.end <= 0 || raw.start >= total) {
      clampToHours(raw, cfg, event.id);
      continue;
    }
    const { start, end } = clampToHours(raw, cfg, event.id);
    if (cluster.length > 0 && columnEnds.every((columnEnd) => columnEnd <= start)) closeCluster();
    let column = columnEnds.findIndex((columnEnd) => columnEnd <= start);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(end);
    } else {
      columnEnds[column] = end;
    }
    cluster.push(out.length);
    out.push({ event, startMinutes: start, endMinutes: end, column, columns: 1, dayKey: columnKey });
  }
  closeCluster();
  return out;
}
function laneMultiDay(events, rows, cfg, laneBudget = Infinity) {
  const segments = [];
  const overflow = /* @__PURE__ */ new Map();
  const hidden = /* @__PURE__ */ new Map();
  let maxLane = -1;
  const spanning = [...events].filter((e) => {
    if (e.allDay === true) return true;
    return dayKey(e.start, cfg.timeZone) !== dayKey(exclusiveEnd(e, cfg), cfg.timeZone);
  }).sort(byStartThenEndThenId);
  for (const [rowIndex, row] of rows.entries()) {
    maxLane = Math.max(maxLane, placeRow(row, rowIndex, spanning, cfg, laneBudget, segments, overflow, hidden));
  }
  return { segments, overflow, hidden, maxLane };
}
function placeRow(row, rowIndex, spanning, cfg, laneBudget, segments, overflow, hidden) {
  const first = row[0];
  const last = row.at(-1);
  if (!first || !last) return -1;
  const rowStart = first.date;
  const rowEndExclusive = addDaysIn(last.date, cfg.timeZone, 1);
  const laneFreeFrom = [];
  let maxLane = -1;
  for (const event of spanning) {
    const placed = placeEvent(event, row, rowIndex, rowStart, rowEndExclusive, laneFreeFrom, cfg, laneBudget, segments, overflow, hidden);
    if (placed !== null) maxLane = Math.max(maxLane, placed);
  }
  return maxLane;
}
function placeEvent(event, row, rowIndex, rowStart, rowEndExclusive, laneFreeFrom, cfg, laneBudget, segments, overflow, hidden) {
  const eventStart = startOfDayIn(event.start, cfg.timeZone);
  const eventEnd = startOfDayIn(exclusiveEnd(event, cfg), cfg.timeZone);
  if (eventEnd < rowStart || eventStart >= rowEndExclusive) return null;
  const clippedStart = eventStart.getTime() >= rowStart.getTime() ? eventStart : rowStart;
  const clippedEnd = eventEnd >= rowEndExclusive ? addDaysIn(rowEndExclusive, cfg.timeZone, -1) : eventEnd;
  const dayIndex = Math.max(0, differenceInDaysIn(clippedStart, rowStart, cfg.timeZone));
  const span = Math.max(1, differenceInDaysIn(clippedEnd, clippedStart, cfg.timeZone) + 1);
  let lane = laneFreeFrom.findIndex((freeFrom) => freeFrom <= dayIndex);
  if (lane === -1) lane = laneFreeFrom.length;
  laneFreeFrom[lane] = dayIndex + span;
  if (lane >= laneBudget) {
    for (let i = dayIndex; i < Math.min(row.length, dayIndex + span); i += 1) {
      const cell = row[i];
      if (cell) {
        overflow.set(cell.key, (overflow.get(cell.key) ?? 0) + 1);
        const list = hidden.get(cell.key);
        if (list) list.push(event);
        else hidden.set(cell.key, [event]);
      }
    }
    return null;
  }
  segments.push({ event, rowIndex, dayIndex, span, lane, isStart: eventStart >= rowStart, isEnd: eventEnd < rowEndExclusive });
  return lane;
}
function exclusiveEnd(event, cfg) {
  if (event.end.getTime() > event.start.getTime()) {
    const end = event.end;
    const midnight = startOfDayIn(end, cfg.timeZone);
    return end.getTime() === midnight.getTime() ? new Date(end.getTime() - 1) : end;
  }
  return event.start;
}
function groupByDay(events, days, cfg) {
  const buckets = /* @__PURE__ */ new Map();
  for (const event of [...events].sort(byStartThenEndThenId)) {
    const key = dayKey(event.start, cfg.timeZone);
    const list = buckets.get(key);
    if (list) list.push(event);
    else buckets.set(key, [event]);
  }
  return days.map((d) => ({ key: d.key, date: d.date, events: buckets.get(d.key) ?? [] }));
}

// src/components/calendar/use-calendar.ts
var MONTH_LANE_BUDGET = 3;
function useCalendar(options) {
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
    canPlace
  } = options;
  const pinned = nowProp !== void 0;
  const [autoNow, setAutoNow] = React.useState(() => /* @__PURE__ */ new Date());
  React.useEffect(() => {
    if (pinned) return;
    const id = setInterval(() => setAutoNow(/* @__PURE__ */ new Date()), 6e4);
    return () => clearInterval(id);
  }, [pinned]);
  const now = nowProp ?? autoNow;
  const labels = useLabels("calendar", CALENDAR_LABELS, void 0);
  const app = useLocaleConfig();
  const locale = localeProp ?? app.locale ?? enUS;
  const weekStartsOn = weekStartsOnProp ?? app.weekStartsOn ?? DEFAULT_WEEK_START;
  const era = eraProp ?? app.era ?? "ce";
  const timeZone = resolveTimeZone(timeZoneProp ?? app.timeZone);
  const bothView = viewProp !== void 0 && options.defaultView !== void 0;
  const bothFocused = focusedProp !== void 0 && defaultFocusedDate !== void 0;
  const warnedBoth = React.useRef(false);
  if (!warnedBoth.current && (bothView || bothFocused)) {
    warnedBoth.current = true;
    const pair = bothView ? "`view` and `defaultView`" : "`focusedDate` and `defaultFocusedDate`";
    devWarn(`useCalendar() received both ${pair} \u2014 the controlled prop wins. Pass one or the other.`);
  }
  const [view, setView] = useControllable(viewProp, defaultView, onViewChange);
  const [focusedDate, setFocusedDate] = useControllable(
    focusedProp,
    // The uncontrolled seed is a DAY, not an instant: the grid draws a period, and a mid-afternoon
    // seed would make `focusedDate` compare unequal to any cell's own midnight.
    defaultFocusedDate ?? startOfDayIn(now, timeZone),
    onFocusedDateChange
  );
  const [hoursFrom, hoursTo] = hours;
  const config = React.useMemo(
    () => ({ timeZone, locale, weekStartsOn, era, hours: [hoursFrom, hoursTo], slotDuration, now }),
    [timeZone, locale, weekStartsOn, era, hoursFrom, hoursTo, slotDuration, now.getTime()]
    // eslint-disable-line react-hooks/exhaustive-deps
  );
  const focusedKey = focusedDate.getTime();
  const range = React.useMemo(() => visibleRange(view, focusedDate, config), [view, focusedKey, config]);
  const eventsKey = React.useMemo(
    () => events.map((e) => `${e.id}:${e.start.getTime()}:${e.end.getTime()}:${e.allDay === true ? 1 : 0}:${e.color ?? ""}:${e.disabled === true ? 1 : 0}:${e.title}`).join("|"),
    [events]
  );
  const eventsRef = React.useRef(events);
  eventsRef.current = events;
  const visibleEvents = React.useMemo(
    () => eventsRef.current.filter((e) => e.start < range.end && e.end > range.start),
    [eventsKey, range]
    // eslint-disable-line react-hooks/exhaustive-deps
  );
  const layout = React.useMemo(() => {
    const monthRows = view === "month" ? monthGrid(focusedDate, config) : [];
    const days = view === "month" ? monthRows.flat() : view === "day" ? dayColumns(focusedDate, config) : weekDays(focusedDate, config);
    const timed = /* @__PURE__ */ new Map();
    if (view === "week" || view === "day") {
      for (const d of days) {
        const ofDay = visibleEvents.filter((e) => dayKey(e.start, config.timeZone) === d.key);
        timed.set(d.key, packOverlaps(ofDay, config, d.key));
      }
    }
    const rows = view === "month" ? monthRows : [days];
    const lanes = laneMultiDay(visibleEvents, rows, config, view === "month" ? MONTH_LANE_BUDGET : Infinity);
    const groups = view === "agenda" ? groupByDay(visibleEvents, days, config) : [];
    return { monthRows, days, timed, lanes, groups };
  }, [view, focusedKey, config, visibleEvents]);
  const prev = React.useCallback(() => setFocusedDate(step(view, focusedDate, -1, config)), [setFocusedDate, view, focusedDate, config]);
  const next = React.useCallback(() => setFocusedDate(step(view, focusedDate, 1, config)), [setFocusedDate, view, focusedDate, config]);
  const today = React.useCallback(
    // The CONFIGURED zone's today, not the runtime's: with `timeZone: "Asia/Bangkok"` and `now` at
    // 18:00Z, "today" is tomorrow's date.
    () => setFocusedDate(startOfDayIn(config.now, config.timeZone)),
    [setFocusedDate, config]
  );
  const periodLabel = React.useMemo(() => buildPeriodLabel(view, focusedDate, config), [view, focusedKey, config]);
  const rangeLabel = React.useMemo(() => buildRangeLabel(view, focusedDate, config), [view, focusedKey, config]);
  const monthLabel = React.useMemo(() => buildMonthLabel(focusedDate, config), [focusedKey, config]);
  const weekLabel = React.useMemo(() => buildWeekLabel(focusedDate, config, labels), [focusedKey, config, labels]);
  const todayLabel = React.useMemo(() => buildTodayLabel(config), [config]);
  const [draft, setDraft] = React.useState(null);
  const [grabbed, setGrabbed] = React.useState(null);
  const canPlaceResolved = React.useCallback(
    (candidate) => canPlace?.(candidate) ?? true,
    [canPlace]
  );
  const handleEventClick = React.useCallback((event) => onEventClick?.(event), [onEventClick]);
  const handleSlotClick = React.useCallback((r) => onSlotClick?.(r), [onSlotClick]);
  const commit = React.useCallback((event, nextRange) => onEventChange?.(event, nextRange), [onEventChange]);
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
    commit
  };
}
function buildPeriodLabel(view, focused, cfg) {
  const { timeZone: tz, locale, era } = cfg;
  if (view === "month") {
    return `${formatIn(focused, tz, "LLLL", locale)} ${displayYear(focused, tz, era)}`;
  }
  if (view === "day") {
    return `${formatIn(focused, tz, "EEEE, MMM d", locale)}, ${displayYear(focused, tz, era)}`;
  }
  const days = viewDays(view, focused, cfg);
  const first = days[0]?.date ?? focused;
  const last = days.at(-1)?.date ?? focused;
  const sameMonth = monthOf(first, tz).month === monthOf(last, tz).month && monthOf(first, tz).year === monthOf(last, tz).year;
  const left = formatIn(first, tz, "MMM d", locale);
  const right = formatIn(last, tz, sameMonth ? "d" : "MMM d", locale);
  return `${left} \u2013 ${right}, ${displayYear(last, tz, era)}`;
}
function buildMonthLabel(focused, cfg) {
  return `${formatIn(focused, cfg.timeZone, "LLLL", cfg.locale)} ${displayYear(focused, cfg.timeZone, cfg.era)}`;
}
function buildWeekLabel(focused, cfg, t) {
  const offset = differenceInDaysIn(focused, startOfMonthIn(focused, cfg.timeZone), cfg.timeZone);
  return t.weekNumber({ week: Math.floor(offset / 7) + 1 });
}
function buildTodayLabel(cfg) {
  return {
    month: formatIn(cfg.now, cfg.timeZone, "MMM", cfg.locale),
    day: formatIn(cfg.now, cfg.timeZone, "d", cfg.locale)
  };
}
function buildRangeLabel(view, focused, cfg) {
  const { timeZone: tz, locale, era } = cfg;
  const write = (d) => `${formatIn(d, tz, "MMM d", locale)}, ${displayYear(d, tz, era)}`;
  if (view === "day") return write(focused);
  if (view === "month") {
    return `${write(startOfMonthIn(focused, tz))} \u2013 ${write(startOfLastDayOfMonthIn(focused, tz))}`;
  }
  const days = viewDays(view, focused, cfg);
  return `${write(days[0]?.date ?? focused)} \u2013 ${write(days.at(-1)?.date ?? focused)}`;
}
function endOfDayExclusive(day2, cfg) {
  return addDaysIn(startOfDayIn(day2, cfg.timeZone), cfg.timeZone, 1);
}

// src/components/calendar/serialize.ts
function serializeEvent(event) {
  return event.allDay === true ? { start: toWireDate(event.start), end: toWireDate(event.end) } : { start: toWireInstant(event.start), end: toWireInstant(event.end) };
}
function parseEvent(raw) {
  return { start: parseWire(raw.start), end: parseWire(raw.end) };
}
function isWireDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}
function parseWire(value) {
  if (!isWireDate(value)) return new Date(value);
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

// src/components/calendar/shared.ts
var SLOT_PX = { sm: 32, md: 40, lg: 48 };
var MONTH_CELL_MIN_PX = { sm: 88, md: 104, lg: 120 };
function monthRowTemplate(size) {
  return `repeat(${MONTH_ROWS}, minmax(${MONTH_CELL_MIN_PX[size]}px, 1fr))`;
}
var GUTTER_W = { sm: "w-12", md: "w-14", lg: "w-16" };
var CHIP_TEXT = { sm: "text-xs", md: "text-sm", lg: "text-sm" };
var BAR_TEXT = { sm: "text-xs", md: "text-xs", lg: "text-sm" };
var CHIP_PAD = { sm: "px-1.5 py-0.5", md: "px-2 py-1", lg: "px-2 py-1" };
var BAR_PAD = { sm: "px-1.5 py-0.5", md: "px-2 py-0.5", lg: "px-2 py-0.5" };
var BAR_PX = { sm: 18, md: 20, lg: 22 };
var BAR_GAP_PX = 2;
var ROOT = "flex min-w-0 flex-col text-primary";
var WEEKDAY_HEADER = "text-quaternary text-xs font-medium";
var GRID_LINE = "border-secondary";
var GRID_LINE_SUBTLE = "border-tertiary";
function slotRuleEvery(slotDuration) {
  return Math.max(1, Math.round(30 / slotDuration));
}
var DAY_NUMBER = "inline-flex size-6 items-center justify-center rounded-full text-sm tabular-nums text-primary";
var DAY_NUMBER_OUTSIDE = "text-fg-quaternary";
var DAY_NUMBER_DISC = "bg-brand-solid font-semibold text-fg-white";
var DAY_NUMBER_TODAY = "text-brand-secondary font-semibold";
var OUTSIDE_CELL = "bg-sunken";
var SLOT_UNAVAILABLE = "cursor-not-allowed bg-tertiary";
var SLOT_HOVER = "hover:bg-ghost-hover";
var FOCUS_RING = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var NOW_LINE = "pointer-events-none absolute inset-x-0 z-0 h-px bg-brand-solid";
var NOW_DOT = "absolute -top-1 left-0 size-2 rounded-full bg-brand-solid";
var ALL_DAY_ROW = "sticky top-0 z-3 border-b border-secondary bg-primary";
var HOUR_GUTTER = "sticky left-0 z-3 shrink-0 bg-primary text-quaternary text-xs tabular-nums";
var SCROLLER_ROOT = "min-h-0 flex-1 rounded-[inherit]";
var SCROLLER_VIEWPORT = "relative rounded-[inherit]";
var CHIP_BASE = "group/chip relative flex min-w-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md text-left font-medium transition-colors duration-100 ease-linear";
var BLOCK_POSITION = "absolute right-0 left-(--cal-inset) z-1 px-px";
var CHIP_VARIANT = {
  // A month bar spans days, so it must not grow its row: one line, clipped.
  bar: "h-full w-full overflow-hidden whitespace-nowrap",
  // A week/day block is absolutely positioned by the view and fills the box it was given.
  block: "h-full w-full flex-col items-start overflow-hidden",
  // An agenda row is in normal flow and may wrap onto a second line.
  row: "w-full"
};
function chipTone(color) {
  return SUBTLE[color ?? "brand"];
}
function chipAccent(color) {
  return ACCENT[color ?? "brand"];
}
var CHIP_TIME = "text-xs font-normal opacity-90 tabular-nums";
var CHIP_DISABLED = "cursor-default text-fg-disabled pointer-events-none";
function blockInsetPercent(column, columns) {
  if (columns <= 1 || column === 0) return 0;
  return column * Math.min(16, 50 / (columns - 1));
}
var RESIZE_ZONE = "absolute inset-x-0 z-1 h-1.5 cursor-ns-resize touch-manipulation";
var GHOST = "pointer-events-none absolute z-4 rounded-md ring-2 ring-brand shadow-lg transition-none";
var GHOST_INVALID = "ring-error_subtle cursor-not-allowed";
var MORE_TRIGGER = "w-full rounded-md px-1 text-left text-xs font-medium text-tertiary hover:bg-ghost-hover hover:text-primary";
var CONTAINER = "@container/cal min-w-0";
var WEEK_NARROW_HIDE = "@max-2xl/cal:hidden";
var WEEK_NARROW_COLS = "grid-cols-[repeat(7,minmax(0,1fr))] @max-2xl/cal:grid-cols-1";
var MONTH_CHIP_NARROW = "@max-lg/cal:hidden";
var MONTH_DOT_NARROW = "hidden @max-lg/cal:flex";
function timeRange(event, cfg) {
  if (event.allDay === true) return "All day";
  const { timeZone: tz, locale } = cfg;
  return `${formatIn(event.start, tz, "HH:mm", locale)} \u2013 ${formatIn(event.end, tz, "HH:mm", locale)}`;
}
function timeStart(event, cfg) {
  if (event.allDay === true) return "";
  return formatIn(event.start, cfg.timeZone, "HH:mm", cfg.locale);
}
function chipLabel(event, cfg) {
  const day2 = formatIn(event.start, cfg.timeZone, "EEEE, d MMMM", cfg.locale);
  return `${event.title}, ${timeRange(event, cfg)}, ${day2}`;
}
function EventChip(props) {
  const {
    event,
    size,
    variant,
    config,
    showTime = variant !== "bar",
    clipStart = false,
    clipEnd = false,
    dragging = false,
    grabbed = false,
    onActivate,
    dragHandlers,
    onKeyDown,
    onBlur,
    children,
    className,
    tabIndex
  } = props;
  const disabled = event.disabled === true;
  return /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      onClick: disabled ? void 0 : () => onActivate?.(event),
      onKeyDown,
      onBlur,
      onMouseDown: disabled ? void 0 : dragHandlers?.onMouseDown,
      onTouchStart: disabled ? void 0 : dragHandlers?.onTouchStart,
      "aria-label": chipLabel(event, config),
      "aria-disabled": disabled || void 0,
      "data-dragging": dragging || void 0,
      "data-grabbed": grabbed || void 0,
      tabIndex,
      className: cn(
        CHIP_BASE,
        CHIP_VARIANT[variant],
        // A bar runs one type step below a block and pads to match, so a single-day chip and the
        // spanning bar above it in the same cell share one height (`BAR_PX`).
        variant === "bar" ? BAR_PAD[size] : CHIP_PAD[size],
        variant === "bar" ? BAR_TEXT[size] : CHIP_TEXT[size],
        chipTone(event.color),
        // A clipped end reads as continuing, so it loses its corner. `isStart`/`isEnd` from
        // `laneMultiDay` are what drive these.
        clipStart && "rounded-l-none",
        clipEnd && "rounded-r-none",
        disabled && CHIP_DISABLED,
        dragging && "opacity-50",
        // The grab-mode ring is the chip's own state, not a focus ring — a grabbed chip may lose
        // :focus-visible to the arrow keys while still being held.
        grabbed && "ring-2 ring-brand",
        className
      ),
      children: [
        clipStart ? /* @__PURE__ */ jsx(ChevronLeftIcon, { className: cn("size-3 shrink-0", chipAccent(event.color)) }) : null,
        event.leading != null ? /* @__PURE__ */ jsx(Slot, { className: cn("[&>svg]:size-3.5", chipAccent(event.color)), children: event.leading }) : null,
        /* @__PURE__ */ jsxs("span", { className: cn("flex min-w-0 flex-1", variant === "block" ? "flex-col items-start" : "items-center gap-1.5"), children: [
          /* @__PURE__ */ jsx("span", { className: cn("min-w-0 truncate", variant !== "block" && "flex-1", variant === "row" && "whitespace-normal"), children: event.title }),
          showTime ? (
            // On one line the time is pushed to the far end and never squeezed: `shrink-0` so the
            // TITLE absorbs the overflow. A time truncated to "17:3…" tells the reader nothing, while
            // a truncated title still tells them roughly what it is.
            /* @__PURE__ */ jsx("span", { className: cn(CHIP_TIME, variant === "block" ? "min-w-0 truncate" : "ml-auto shrink-0"), children: variant === "bar" ? timeStart(event, config) : timeRange(event, config) })
          ) : null
        ] }),
        event.trailing != null ? /* @__PURE__ */ jsx(Slot, { className: "[&>svg]:size-3.5", children: event.trailing }) : null,
        clipEnd ? /* @__PURE__ */ jsx(ChevronRightIcon, { className: cn("size-3 shrink-0", chipAccent(event.color)) }) : null,
        children
      ]
    }
  );
}
EventChip.displayName = "EventChip";
function AgendaView({ instance, size, focusRef }) {
  const { config, layout, onEventClick } = instance;
  const { groups } = layout;
  const t = useLabels("calendar", CALENDAR_LABELS, void 0);
  const total = groups.reduce((sum, g) => sum + g.events.length, 0);
  if (total === 0) {
    return /* @__PURE__ */ jsx("div", { ref: focusRef, className: "min-w-0", children: /* @__PURE__ */ jsx(Card, { variant: "subtle", padding: "lg", className: "text-center", children: /* @__PURE__ */ jsx("p", { className: "text-sm text-tertiary", children: t.agendaEmpty }) }) });
  }
  return /* @__PURE__ */ jsx("div", { ref: focusRef, className: "min-w-0", children: /* @__PURE__ */ jsx(Card, { variant: "outlined", padding: "none", children: /* @__PURE__ */ jsx("dl", { className: "m-0 flex flex-col", children: groups.map((group, index) => /* @__PURE__ */ jsxs("div", { className: cn("flex min-w-0 flex-col gap-2 p-4 sm:flex-row sm:gap-6", index > 0 && cn("border-t", GRID_LINE)), children: [
    /* @__PURE__ */ jsxs("dt", { className: "flex shrink-0 items-baseline gap-2 sm:w-32 sm:flex-col sm:gap-0.5", children: [
      /* @__PURE__ */ jsx("span", { className: WEEKDAY_HEADER, children: formatIn(group.date, config.timeZone, "EEE", config.locale) }),
      /* @__PURE__ */ jsx("span", { className: cn("text-md font-semibold text-primary tabular-nums", group.key === todayKey(instance) && DAY_NUMBER_TODAY), children: formatIn(group.date, config.timeZone, "d MMM", config.locale) })
    ] }),
    /* @__PURE__ */ jsx("dd", { className: "m-0 flex min-w-0 flex-1 flex-col gap-1", children: group.events.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-sm text-quaternary", children: "\u2014" }) : group.events.map((event) => (
      // `row`: the one variant that WRAPS rather than truncating, because an agenda has
      // the width to give and a clipped title in a list is just a worse list.
      /* @__PURE__ */ jsx(EventChip, { event, size, variant: "row", config, onActivate: onEventClick }, event.id)
    )) })
  ] }, group.key)) }) }) });
}
function todayKey(instance) {
  return instance.layout.days.find((d) => d.today)?.key;
}
AgendaView.displayName = "AgendaView";
var DAY_ATTR = "data-cal-day";
function dayKeyAt(pt) {
  if (typeof document.elementFromPoint !== "function") return null;
  const el = document.elementFromPoint(pt.x, pt.y);
  const cell = el?.closest(`[${CSS.escape(DAY_ATTR)}]`);
  return cell?.getAttribute(DAY_ATTR) ?? null;
}
function rectOf(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}
function useCalendarDrag(opts) {
  const { instance, gridRef, days, axis } = opts;
  const { config, canPlace, setDraft, commit, onSlotClick } = instance;
  const pending = React.useRef(null);
  const [draggingId, setDraggingId] = React.useState(null);
  const latest = React.useRef({ config, days, axis, canPlace, setDraft, commit, onSlotClick });
  latest.current = { config, days, axis, canPlace, setDraft, commit, onSlotClick };
  const autoScroll = useAutoScroll(gridRef);
  const readPoint = React.useCallback(
    (pt) => {
      const cfg = latest.current.config;
      const rect = rectOf(gridRef.current);
      const minutes = rect ? slotFromPoint(pt.y, rect, cfg) : 0;
      return { dayKey: dayKeyAt(pt), minutes };
    },
    [gridRef]
  );
  const dayOf = React.useCallback((key) => latest.current.days.find((d) => d.key === key) ?? null, []);
  const publish = React.useCallback((live) => {
    const event = live.pending.kind === "create" ? null : live.pending.event;
    latest.current.setDraft({ kind: live.pending.kind, event, start: live.start, end: live.end, allDay: live.allDay, valid: live.valid });
  }, []);
  const { handlers } = useDrag({
    onStart: (pt) => {
      const p = pending.current;
      if (!p) return null;
      if (p.kind !== "create" && p.event.disabled === true) return null;
      const cfg = latest.current.config;
      const { dayKey: dayKey2, minutes } = readPoint(pt);
      const originDay = dayOf(dayKey2) ?? latest.current.days[0];
      if (!originDay) return null;
      const base = p.kind === "create" ? latest.current.axis === "day" ? { pending: p, originDayKey: originDay.key, originMinutes: 0, start: originDay.date, end: endOfDayExclusive(originDay.date, cfg), allDay: true } : (() => {
        const anchor = windowMinutesToInstant(originDay.date, p.minutes ?? snapMinutes(minutes, cfg), cfg);
        const range = createDraft(anchor, anchor, cfg);
        return { pending: p, originDayKey: originDay.key, originMinutes: minutes, ...range, allDay: false };
      })() : { pending: p, originDayKey: originDay.key, originMinutes: minutes, start: p.event.start, end: p.event.end, allDay: p.event.allDay === true };
      const valid = latest.current.canPlace({ event: p.kind === "create" ? null : p.event, start: base.start, end: base.end, allDay: base.allDay });
      const live = { ...base, valid };
      if (p.kind !== "create") setDraggingId(p.event.id);
      publish(live);
      autoScroll.arm();
      return live;
    },
    onMove: (live, pt) => {
      const cfg = latest.current.config;
      const { dayKey: dayKey2, minutes } = readPoint(pt);
      const currentDay = dayOf(dayKey2) ?? dayOf(live.originDayKey);
      const originDay = dayOf(live.originDayKey);
      const dayShift = currentDay && originDay ? dayDelta(originDay.date, currentDay.date, cfg) : 0;
      const minuteShift = latest.current.axis === "time" ? minutes - live.originMinutes : 0;
      let next;
      let allDay = live.allDay;
      switch (live.pending.kind) {
        case "move": {
          next = moveDraft(live.pending.event, { days: dayShift, minutes: minuteShift }, cfg);
          break;
        }
        case "resize": {
          next = resizeDraft(live.pending.event, live.pending.edge, minuteShift, cfg);
          break;
        }
        case "create": {
          if (latest.current.axis === "day") {
            const from = originDay?.date ?? live.start;
            const to = currentDay?.date ?? from;
            const lo = earlierOf(from, to);
            const hi = laterOf(from, to);
            next = { start: startOfDayIn(lo, cfg.timeZone), end: endOfDayExclusive(hi, cfg) };
            allDay = true;
          } else {
            const anchor = windowMinutesToInstant(originDay?.date ?? live.start, snapMinutes(live.originMinutes, cfg), cfg);
            const current = windowMinutesToInstant(currentDay?.date ?? originDay?.date ?? live.start, snapMinutes(minutes, cfg), cfg);
            next = createDraft(anchor, current, cfg);
            allDay = false;
          }
          break;
        }
      }
      const event = live.pending.kind === "create" ? null : live.pending.event;
      const valid = latest.current.canPlace({ event, start: next.start, end: next.end, allDay });
      const updated = { ...live, ...next, allDay, valid };
      publish(updated);
      return updated;
    },
    onEnd: (live) => {
      autoScroll.disarm();
      setDraggingId(null);
      latest.current.setDraft(null);
      pending.current = null;
      if (!live.valid) return;
      if (live.pending.kind === "create") {
        latest.current.onSlotClick({ start: live.start, end: live.end, allDay: live.allDay });
      } else if (live.start.getTime() !== live.pending.event.start.getTime() || live.end.getTime() !== live.pending.event.end.getTime()) {
        latest.current.commit(live.pending.event, { start: live.start, end: live.end });
      }
    },
    onCancel: () => {
      autoScroll.disarm();
      setDraggingId(null);
      latest.current.setDraft(null);
      pending.current = null;
    }
  });
  const arm = React.useCallback(
    (p) => ({
      onMouseDown: (e) => {
        e.stopPropagation();
        pending.current = p;
        handlers.onMouseDown(e);
      },
      onTouchStart: (e) => {
        e.stopPropagation();
        pending.current = p;
        handlers.onTouchStart(e);
      }
    }),
    [handlers]
  );
  const noop = React.useMemo(() => ({ onMouseDown: () => {
  }, onTouchStart: () => {
  } }), []);
  return {
    moveHandlers: React.useCallback((event) => arm({ kind: "move", event }), [arm]),
    // A day-axis view has no minute axis, so there is nothing for an edge to move.
    resizeHandlers: React.useCallback((event, edge) => axis === "day" ? noop : arm({ kind: "resize", event, edge }), [arm, axis, noop]),
    createHandlers: React.useCallback((day2, minutes) => arm({ kind: "create", day: day2, minutes }), [arm]),
    draggingId
  };
}
function TimeGhost({ draft, config, days, slotHeight }) {
  if (draft.allDay) return null;
  const columnIndex = days.findIndex((d) => d.key === dayKey(draft.start, config.timeZone));
  if (columnIndex === -1) return null;
  const startMinutes = instantToWindowMinutes(draft.start, config);
  const endMinutes = instantToWindowMinutes(draft.end, config);
  const top = startMinutes / config.slotDuration * slotHeight;
  const height = Math.max(slotHeight / 2, (endMinutes - startMinutes) / config.slotDuration * slotHeight);
  return /* @__PURE__ */ jsx(
    "div",
    {
      "aria-hidden": "true",
      "data-invalid": draft.valid ? void 0 : "true",
      className: cn(chipTone(draft.event?.color), GHOST, !draft.valid && GHOST_INVALID),
      style: {
        top,
        height,
        left: `${columnIndex / days.length * 100}%`,
        width: `${1 / days.length * 100}%`
      },
      children: /* @__PURE__ */ jsxs("span", { className: "flex h-full items-center gap-1 px-2 text-xs font-medium", children: [
        /* @__PURE__ */ jsx("span", { className: "tabular-nums", children: formatIn(draft.start, config.timeZone, "HH:mm", config.locale) }),
        draft.event ? /* @__PURE__ */ jsx("span", { className: "truncate", children: draft.event.title }) : null
      ] })
    }
  );
}
function LaneGhost({ draft, config, row, size }) {
  if (!draft.allDay) return null;
  const startKey = dayKey(draft.start, config.timeZone);
  const lastKey = dayKey(new Date(draft.end.getTime() - 1), config.timeZone);
  const from = row.findIndex((d) => d.key === startKey);
  const to = row.findIndex((d) => d.key === lastKey);
  if (from === -1 && to === -1) return null;
  const first = from === -1 ? 0 : from;
  const last = to === -1 ? row.length - 1 : to;
  if (last < first) return null;
  return /* @__PURE__ */ jsx(
    "div",
    {
      "aria-hidden": "true",
      "data-invalid": draft.valid ? void 0 : "true",
      className: cn(chipTone(draft.event?.color), GHOST, "px-px", !draft.valid && GHOST_INVALID),
      style: { gridColumn: `${first + 1} / span ${last - first + 1}`, gridRow: 1, position: "relative", height: BAR_PX[size] },
      children: /* @__PURE__ */ jsx("span", { className: "flex h-full items-center px-2 text-xs font-medium", children: /* @__PURE__ */ jsx("span", { className: "truncate", children: draft.event?.title ?? formatIn(draft.start, config.timeZone, "d MMM", config.locale) }) })
    }
  );
}
TimeGhost.displayName = "TimeGhost";
LaneGhost.displayName = "LaneGhost";
var ANNOUNCE_MS = 300;
var ARROWS = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
function describe(event, range, kind, instance, t) {
  const { timeZone: tz, locale } = instance.config;
  if (kind === "resize") {
    return t.nowEndsAt({ title: event.title, time: formatIn(range.end, tz, "HH:mm", locale) });
  }
  const when = formatIn(range.start, tz, event.allDay === true ? "EEEE d MMMM" : "EEEE HH:mm", locale);
  return t.movedTo({ title: event.title, when });
}
function useGrabMode(instance) {
  const { config, canPlace, setDraft, commit, grabbed, setGrabbed } = instance;
  const [announcement, setAnnouncement] = React.useState("");
  const t = useLabels("calendar", CALENDAR_LABELS, void 0);
  const range = React.useRef(null);
  const timer = React.useRef(null);
  const latest = React.useRef({ config, canPlace, setDraft, commit, grabbed, setGrabbed, instance });
  latest.current = { config, canPlace, setDraft, commit, grabbed, setGrabbed, instance };
  const announce = React.useCallback((text) => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      setAnnouncement(text);
    }, ANNOUNCE_MS);
  }, []);
  React.useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    []
  );
  const release = React.useCallback(() => {
    range.current = null;
    latest.current.setDraft(null);
    latest.current.setGrabbed(null);
  }, []);
  const keyHandler = React.useCallback(
    (event) => (e) => {
      const isHeld = latest.current.grabbed?.id === event.id;
      if (!isHeld) {
        if (e.key !== "Enter" && e.key !== " ") return;
        if (event.disabled === true) return;
        e.preventDefault();
        range.current = { start: event.start, end: event.end };
        latest.current.setGrabbed(event);
        latest.current.setDraft({ kind: "move", event, start: event.start, end: event.end, allDay: event.allDay === true, valid: true });
        setAnnouncement(t.grabbed({ title: event.title }));
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        release();
        setAnnouncement(`Cancelled. ${event.title} unchanged.`);
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const next2 = range.current;
        release();
        if (!next2) return;
        if (next2.start.getTime() === event.start.getTime() && next2.end.getTime() === event.end.getTime()) return;
        latest.current.commit(event, next2);
        return;
      }
      if (!ARROWS.has(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      const cfg = latest.current.config;
      const from = range.current ?? { start: event.start, end: event.end };
      const shifted = { ...event, start: from.start, end: from.end };
      let next;
      let kind = "move";
      switch (e.key) {
        case "ArrowUp":
        case "ArrowDown": {
          const step2 = e.key === "ArrowDown" ? cfg.slotDuration : -cfg.slotDuration;
          if (e.shiftKey) {
            kind = "resize";
            next = resizeDraft(shifted, "end", step2, cfg);
          } else {
            next = moveDraft(shifted, { days: 0, minutes: step2 }, cfg);
          }
          break;
        }
        default: {
          next = moveDraft(shifted, { days: e.key === "ArrowRight" ? 1 : -1, minutes: 0 }, cfg);
        }
      }
      const allDay = event.allDay === true;
      if (!latest.current.canPlace({ event, start: next.start, end: next.end, allDay })) return;
      range.current = next;
      latest.current.setDraft({ kind, event, start: next.start, end: next.end, allDay, valid: true });
      announce(describe(event, next, kind, latest.current.instance, t));
    },
    [announce, release]
  );
  const blurHandler = React.useCallback(
    (event) => () => {
      if (latest.current.grabbed?.id !== event.id) return;
      release();
    },
    [release]
  );
  return { keyHandler, blurHandler, grabbedId: grabbed?.id ?? null, announcement };
}
var MONTH_CELL_BUDGET = 4;
function MonthView({ instance, size, focusRef }) {
  const t = useLabels("calendar", CALENDAR_LABELS, void 0);
  const { config, layout, visibleEvents, onEventClick, onSlotClick, canPlace, draft } = instance;
  const { monthRows, lanes } = layout;
  const gridRef = React.useRef(null);
  const drag = useCalendarDrag({ instance, gridRef, days: monthRows.flat(), axis: "day" });
  const grab = useGrabMode(instance);
  const barHeight = BAR_PX[size];
  const laneRows = lanes.maxLane + 1;
  const laneStripHeight = laneRows * (barHeight + BAR_GAP_PX);
  const headerDays = monthRows[0] ?? [];
  const spanningIds = React.useMemo(() => new Set(lanes.segments.map((s) => s.event.id)), [lanes.segments]);
  const hiddenIds = React.useMemo(() => new Set([...lanes.hidden.values()].flat().map((e) => e.id)), [lanes.hidden]);
  const chipBudget = Math.max(1, MONTH_CELL_BUDGET - laneRows);
  return /* @__PURE__ */ jsxs("div", { ref: focusRef, className: "flex min-w-0 flex-col", children: [
    /* @__PURE__ */ jsx("span", { "aria-live": "polite", className: "sr-only", children: grab.announcement }),
    /* @__PURE__ */ jsx("div", { className: cn("grid grid-cols-7 border-b", GRID_LINE), children: headerDays.map((d) => /* @__PURE__ */ jsx("div", { className: cn("px-2 py-2 text-center", WEEKDAY_HEADER), children: formatIn(d.date, config.timeZone, "EEEEEE", config.locale) }, d.key)) }),
    /* @__PURE__ */ jsx("div", { ref: gridRef, className: cn("grid min-w-0 border-l", GRID_LINE), style: { gridTemplateRows: monthRowTemplate(size) }, children: monthRows.map((row, rowIndex) => /* @__PURE__ */ jsxs("div", { className: "relative grid min-h-0 grid-cols-7", children: [
      row.map((day2) => {
        const ofDay = visibleEvents.filter((e) => !spanningIds.has(e.id) && !hiddenIds.has(e.id) && dayKey(e.start, config.timeZone) === day2.key);
        const single = ofDay.slice(0, chipBudget);
        const clipped = ofDay.slice(chipBudget);
        const hiddenHere = [...lanes.hidden.get(day2.key) ?? [], ...clipped];
        const moreCount = hiddenHere.length;
        const wholeDay = { start: day2.date, end: endOfDayExclusive(day2.date, config), allDay: true };
        const placeable = canPlace({ event: null, ...wholeDay });
        const dayName = formatIn(day2.date, config.timeZone, "EEEE, d MMMM", config.locale);
        return /* @__PURE__ */ jsxs(
          "div",
          {
            ...{ [DAY_ATTR]: day2.key },
            className: cn("relative flex min-h-0 min-w-0 flex-col gap-1 border-r border-b p-1", GRID_LINE, day2.outside && OUTSIDE_CELL),
            children: [
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  "aria-label": placeable ? dayName : t.unavailable({ name: dayName }),
                  disabled: !placeable,
                  onClick: placeable ? () => onSlotClick(wholeDay) : void 0,
                  ...placeable ? drag.createHandlers(day2, null) : {},
                  className: cn(
                    // No radius: the wash fills the whole square cell, and a rounded one left
                    // four unpainted corners against the grid lines.
                    "absolute inset-0",
                    // A refused day now SHOWS that it is refused. It used to carry a cursor and
                    // nothing else, so the only reader who found out was one already pointing at it.
                    placeable ? SLOT_HOVER : SLOT_UNAVAILABLE,
                    FOCUS_RING,
                    // Inset, because this cell's edge is its neighbour's too — an OFFSET outline
                    // would paint over the grid line and read as a 2px-wide rule.
                    "focus-visible:-outline-offset-2"
                  )
                }
              ),
              /* @__PURE__ */ jsx("div", { className: "pointer-events-none relative flex items-center px-0.5", children: /* @__PURE__ */ jsx("span", { className: cn(DAY_NUMBER, day2.outside && DAY_NUMBER_OUTSIDE, day2.today && DAY_NUMBER_DISC), children: formatIn(day2.date, config.timeZone, "d", config.locale) }) }),
              laneRows > 0 ? /* @__PURE__ */ jsx("div", { "aria-hidden": "true", style: { height: laneStripHeight } }) : null,
              /* @__PURE__ */ jsx("div", { className: cn("relative flex min-w-0 flex-col gap-1", MONTH_CHIP_NARROW), children: single.map((event) => /* @__PURE__ */ jsx(
                EventChip,
                {
                  event,
                  size,
                  variant: "bar",
                  config,
                  showTime: event.allDay !== true,
                  onActivate: onEventClick,
                  dragging: drag.draggingId === event.id,
                  grabbed: grab.grabbedId === event.id,
                  dragHandlers: drag.moveHandlers(event),
                  onKeyDown: grab.keyHandler(event),
                  onBlur: grab.blurHandler(event)
                },
                event.id
              )) }),
              /* @__PURE__ */ jsx("div", { className: cn("relative flex-wrap items-center gap-1 px-1", MONTH_DOT_NARROW), children: single.map((event) => /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("size-1.5 rounded-full bg-current", chipAccent(event.color)) }, event.id)) }),
              moreCount > 0 ? /* @__PURE__ */ jsx(
                Popover,
                {
                  trigger: /* @__PURE__ */ jsxs("button", { type: "button", className: cn("relative", MORE_TRIGGER, FOCUS_RING), children: [
                    "+",
                    moreCount,
                    " more"
                  ] }),
                  side: "bottom",
                  align: "start",
                  size: "sm",
                  title: dayName,
                  children: /* @__PURE__ */ jsx("ul", { className: "flex flex-col gap-1", children: hiddenHere.map((event) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(EventChip, { event, size, variant: "row", config, onActivate: onEventClick }) }, event.id)) })
                }
              ) : null
            ]
          },
          day2.key
        );
      }),
      laneRows > 0 ? /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-0 grid grid-cols-7 px-1 pt-7", children: lanes.segments.filter((s) => s.rowIndex === rowIndex).map((segment) => /* @__PURE__ */ jsx(
        "div",
        {
          className: "pointer-events-auto px-px",
          style: {
            gridColumn: `${segment.dayIndex + 1} / span ${segment.span}`,
            gridRow: 1,
            height: barHeight,
            marginTop: segment.lane * (barHeight + BAR_GAP_PX)
          },
          children: /* @__PURE__ */ jsx(
            EventChip,
            {
              event: segment.event,
              size,
              variant: "bar",
              config,
              onActivate: onEventClick,
              clipStart: !segment.isStart,
              clipEnd: !segment.isEnd,
              dragging: drag.draggingId === segment.event.id,
              grabbed: grab.grabbedId === segment.event.id,
              dragHandlers: drag.moveHandlers(segment.event),
              onKeyDown: grab.keyHandler(segment.event),
              onBlur: grab.blurHandler(segment.event)
            }
          )
        },
        segment.event.id
      )) }) : null,
      draft ? /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-0 grid grid-cols-7 px-1 pt-7", children: /* @__PURE__ */ jsx(LaneGhost, { draft, config, row, size }) }) : null
    ] }, row[0]?.key ?? rowIndex)) })
  ] });
}
MonthView.displayName = "MonthView";
function TimeGridView({ instance, size, showNowLine, focusRef }) {
  const t = useLabels("calendar", CALENDAR_LABELS, void 0);
  const { config, layout, onEventClick, onSlotClick, canPlace } = instance;
  const { days, timed, lanes } = layout;
  const slotHeight = SLOT_PX[size];
  const rows = slotCount(config);
  const gridHeight = rows * slotHeight;
  const barHeight = BAR_PX[size];
  const laneRows = Math.max(1, lanes.maxLane + 1);
  const scrollerRef = React.useRef(null);
  const gutterRef = React.useRef(null);
  const allDayRef = React.useRef(null);
  const gridRef = React.useRef(null);
  useIsomorphicLayoutEffect(() => {
    warnStickyNoScrollport("Calendar", "the hour gutter", gutterRef.current);
    warnStickyNoScrollport("Calendar", "the all-day row", allDayRef.current);
  }, []);
  const nowPx = React.useMemo(
    // The rect is passed IN, per the geometry contract — the view is the only thing allowed to read
    // the DOM, and it hands a plain `Rect` to the pure function.
    () => showNowLine ? nowOffset(config, { height: gridHeight }, days) : null,
    [config, days, gridHeight, showNowLine]
  );
  const scrolledOnce = React.useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (scrolledOnce.current) return;
    const el = scrollerRef.current;
    const gridEl = gridRef.current;
    if (!el || !gridEl) return;
    scrolledOnce.current = true;
    const box = { viewportHeight: el.clientHeight, contentHeight: el.scrollHeight, gridTop: gridEl.offsetTop };
    el.scrollTop = initialScrollTop(nowPx, box, config, slotHeight);
  }, [config, nowPx, slotHeight]);
  const hourLabels = React.useMemo(() => {
    const [from] = config.hours;
    const perHour = 60 / config.slotDuration;
    const out = [];
    for (let i = 0; i < rows; i += 1) {
      if (i % perHour !== 0) continue;
      const hour = from + i / perHour;
      out.push({
        key: hour,
        // `HH:mm` at every step, locale-formatted — a 12-hour locale gets its own am/pm through the
        // locale object rather than through a format flag we would have to expose.
        label: formatIn(windowMinutesToInstant(days[0]?.date ?? config.now, i * config.slotDuration, config), config.timeZone, "HH:mm", config.locale),
        top: i * slotHeight
      });
    }
    return out;
  }, [config, days, rows, slotHeight]);
  const oneColumn = days.length === 1;
  const columnsClass = oneColumn ? "grid-cols-1" : WEEK_NARROW_COLS;
  const narrowHide = oneColumn ? "" : WEEK_NARROW_HIDE;
  const focusedKey = days.find((d) => d.date.getTime() === instance.focusedDate.getTime())?.key ?? days[0]?.key;
  const drag = useCalendarDrag({ instance, gridRef, days, axis: "time" });
  const grab = useGrabMode(instance);
  const { draft } = instance;
  return /* @__PURE__ */ jsxs("div", { ref: focusRef, className: "flex min-h-0 min-w-0 flex-col", children: [
    /* @__PURE__ */ jsx("span", { "aria-live": "polite", className: "sr-only", children: grab.announcement }),
    /* @__PURE__ */ jsxs(
      "div",
      {
        className: cn("grid shrink-0 border-b", GRID_LINE, "grid-cols-[var(--cal-gutter)_1fr]"),
        style: { "--cal-gutter": gutterWidth(size) },
        children: [
          /* @__PURE__ */ jsx("div", { className: cn(GUTTER_W[size], "border-r", GRID_LINE) }),
          /* @__PURE__ */ jsx("div", { className: cn("grid", columnsClass), children: days.map((day2) => (
            // ONE line — `Sun 2`, not `Sun` stacked over `2`. Two lines cost ~20px of vertical space
            // in a header that repeats above a scrolling grid, and the pair reads as one label
            // anyway. Today's numeral takes the same brand disc the month cell uses; it used to be a
            // colour shift only, which is the weakest of the three marks in the component.
            /* @__PURE__ */ jsxs("div", { className: cn("flex items-center justify-center gap-1.5 border-r py-1.5", GRID_LINE, day2.key !== focusedKey && narrowHide), children: [
              /* @__PURE__ */ jsx("span", { className: WEEKDAY_HEADER, children: formatIn(day2.date, config.timeZone, "EEE", config.locale) }),
              /* @__PURE__ */ jsx("span", { className: cn(DAY_NUMBER, day2.today && DAY_NUMBER_DISC), children: formatIn(day2.date, config.timeZone, "d", config.locale) })
            ] }, day2.key)
          )) })
        ]
      }
    ),
    /* @__PURE__ */ jsxs(ScrollView, { className: SCROLLER_ROOT, viewportClassName: SCROLLER_VIEWPORT, viewportRef: scrollerRef, children: [
      /* @__PURE__ */ jsxs(
        "div",
        {
          ref: allDayRef,
          className: cn("grid", ALL_DAY_ROW, "grid-cols-[var(--cal-gutter)_1fr]"),
          style: { "--cal-gutter": gutterWidth(size) },
          children: [
            /* @__PURE__ */ jsx("div", { className: cn(GUTTER_W[size], "border-r py-1 pr-2 text-right", GRID_LINE, HOUR_GUTTER, "static"), children: t.allDay }),
            /* @__PURE__ */ jsxs("div", { className: cn("relative grid px-1 py-1", columnsClass), style: { minHeight: laneRows * (barHeight + BAR_GAP_PX) }, children: [
              lanes.segments.map((segment) => /* @__PURE__ */ jsx(
                "div",
                {
                  className: "px-px",
                  style: {
                    gridColumn: oneColumn ? "1 / span 1" : `${segment.dayIndex + 1} / span ${segment.span}`,
                    gridRow: 1,
                    height: barHeight,
                    marginTop: segment.lane * (barHeight + BAR_GAP_PX)
                  },
                  children: /* @__PURE__ */ jsx(
                    EventChip,
                    {
                      event: segment.event,
                      size,
                      variant: "bar",
                      config,
                      onActivate: onEventClick,
                      clipStart: !segment.isStart,
                      clipEnd: !segment.isEnd,
                      dragging: drag.draggingId === segment.event.id,
                      grabbed: grab.grabbedId === segment.event.id,
                      dragHandlers: drag.moveHandlers(segment.event),
                      onKeyDown: grab.keyHandler(segment.event),
                      onBlur: grab.blurHandler(segment.event)
                    }
                  )
                },
                segment.event.id
              )),
              draft ? /* @__PURE__ */ jsx(LaneGhost, { draft, config, row: days, size }) : null
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: cn("grid", "grid-cols-[var(--cal-gutter)_1fr]"), style: { "--cal-gutter": gutterWidth(size) }, children: [
        /* @__PURE__ */ jsx("div", { ref: gutterRef, className: cn(GUTTER_W[size], "relative border-r", GRID_LINE, HOUR_GUTTER), style: { height: gridHeight }, children: hourLabels.map((h) => (
          // -translate-y-1/2 centres the label ON its rule rather than below it, and the first
          // label would otherwise be clipped by the scroller's top edge.
          /* @__PURE__ */ jsx("span", { className: "absolute right-2 -translate-y-1/2", style: { top: h.top }, children: h.top === 0 ? "" : h.label }, h.key)
        )) }),
        /* @__PURE__ */ jsxs("div", { ref: gridRef, className: cn("relative grid", columnsClass), style: { height: gridHeight }, children: [
          days.map((day2) => {
            const positioned = timed.get(day2.key) ?? [];
            return (
              // `data-cal-day` is how a gesture names the day under the pointer without measuring
              // 42 cells — see the note in `drag.ts`.
              /* @__PURE__ */ jsxs("div", { ...{ [DAY_ATTR]: day2.key }, className: cn("relative border-r", GRID_LINE, day2.key !== focusedKey && narrowHide), children: [
                Array.from({ length: rows }, (_, i) => {
                  const start = windowMinutesToInstant(day2.date, i * config.slotDuration, config);
                  const end = new Date(start.getTime() + config.slotDuration * 6e4);
                  const placeable = canPlace({ event: null, start, end, allDay: false });
                  return /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      disabled: !placeable,
                      onClick: placeable ? () => onSlotClick({ start, end, allDay: false }) : void 0,
                      ...placeable ? drag.createHandlers(day2, i * config.slotDuration) : {},
                      "aria-label": t.slot({ when: formatIn(start, config.timeZone, "EEEE d MMMM, HH:mm", config.locale), placeable }),
                      className: cn(
                        "absolute inset-x-0 border-b",
                        // TWO weights, not one. The hour keeps the full rule; the half hour gets a
                        // subtler one. Ruling the hour ALONE (what this did) left a 40px-tall hour
                        // box with no internal reference, so an event on the half hour had nothing
                        // to land on — while ruling every `slotDuration` step turns a 15-minute
                        // grid into ruled paper. `slotRuleEvery` floors the interval at 30 minutes,
                        // which is what buys both.
                        (i + 1) % (60 / config.slotDuration) === 0 ? GRID_LINE : (i + 1) % slotRuleEvery(config.slotDuration) === 0 ? GRID_LINE_SUBTLE : "border-transparent",
                        placeable ? SLOT_HOVER : SLOT_UNAVAILABLE,
                        FOCUS_RING,
                        "focus-visible:-outline-offset-2"
                      ),
                      style: { top: i * slotHeight, height: slotHeight }
                    },
                    i
                  );
                }),
                positioned.map((p) => /* @__PURE__ */ jsx(
                  "div",
                  {
                    className: BLOCK_POSITION,
                    style: {
                      top: p.startMinutes / config.slotDuration * slotHeight,
                      height: Math.max(slotHeight / 2, (p.endMinutes - p.startMinutes) / config.slotDuration * slotHeight),
                      "--cal-inset": `${blockInsetPercent(p.column, p.columns)}%`
                    },
                    children: /* @__PURE__ */ jsx(
                      EventChip,
                      {
                        event: p.event,
                        size,
                        variant: "block",
                        config,
                        onActivate: onEventClick,
                        dragging: drag.draggingId === p.event.id,
                        grabbed: grab.grabbedId === p.event.id,
                        dragHandlers: drag.moveHandlers(p.event),
                        onKeyDown: grab.keyHandler(p.event),
                        onBlur: grab.blurHandler(p.event),
                        children: p.event.disabled === true ? null : /* @__PURE__ */ jsxs(Fragment, { children: [
                          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(RESIZE_ZONE, "top-0"), ...drag.resizeHandlers(p.event, "start") }),
                          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(RESIZE_ZONE, "bottom-0"), ...drag.resizeHandlers(p.event, "end") })
                        ] })
                      }
                    )
                  },
                  p.event.id
                ))
              ] }, day2.key)
            );
          }),
          draft ? /* @__PURE__ */ jsx(TimeGhost, { draft, config, days, size, slotHeight }) : null,
          nowPx !== null ? /* @__PURE__ */ jsx("div", { className: NOW_LINE, style: { top: nowPx }, "aria-hidden": "true", children: /* @__PURE__ */ jsx("span", { className: NOW_DOT }) }) : null
        ] })
      ] })
    ] })
  ] });
}
function gutterWidth(size) {
  return { sm: "3rem", md: "3.5rem", lg: "4rem" }[size];
}
TimeGridView.displayName = "TimeGridView";
function Calendar(props) {
  const { instance, size = "md", showNowLine = true, labels, className } = props;
  const t = useLabels("calendar", CALENDAR_LABELS, labels);
  const publishedLabels = usePublishedLabels("calendar", labels);
  const ariaLabel = props["aria-label"];
  const rootRef = React.useRef(null);
  const view = instance.view;
  const body = view === "month" ? /* @__PURE__ */ jsx(MonthView, { instance, size, showNowLine, focusRef: rootRef }) : view === "agenda" ? /* @__PURE__ */ jsx(AgendaView, { instance, size, showNowLine, focusRef: rootRef }) : (
    // Week and day are ONE implementation — day is a `dayCount` of 1, not a second grid.
    /* @__PURE__ */ jsx(TimeGridView, { instance, size, showNowLine, focusRef: rootRef })
  );
  return /* @__PURE__ */ jsx(LabelsContext.Provider, { value: publishedLabels, children: /* @__PURE__ */ jsx("div", { className: cn(CONTAINER, className), children: /* @__PURE__ */ jsx(
    "section",
    {
      "aria-label": ariaLabel ?? t.nav({ period: instance.periodLabel }),
      className: cn(ROOT, "h-full"),
      children: body
    }
  ) }) });
}
Calendar.displayName = "Calendar";

export { Calendar, isWireDate, parseEvent, serializeEvent, useCalendar };
//# sourceMappingURL=chunk-KNW3IUWX.js.map
//# sourceMappingURL=chunk-KNW3IUWX.js.map