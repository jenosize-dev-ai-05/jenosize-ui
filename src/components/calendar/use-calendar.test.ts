import { act, cleanup, renderHook } from "@testing-library/react";
import { enGB, enUS, th } from "date-fns/locale";
import { describe, it, expect, vi, afterEach } from "vitest";

import { dayKey } from "../../lib/date";

import { resetHoursWarnings } from "./geometry";
import { useCalendar, type UseCalendarOptions } from "./use-calendar";

import type { CalendarEvent, CalendarView } from "./types";

/** Wed 5 Aug 2026, 14:30 UTC — pinned so the now-line and `today()` are deterministic. */
const NOW = new Date("2026-08-05T14:30:00Z");

const at = (id: string, day: number, fromHour: number, toHour: number): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, day, fromHour)),
  end: new Date(Date.UTC(2026, 7, day, toHour)),
});

/** An all-day event over a UTC date range, end EXCLUSIVE-at-midnight the way an API sends it. */
const spanning = (id: string, from: number, toExclusive: number): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, from)),
  end: new Date(Date.UTC(2026, 7, toExclusive)),
  allDay: true,
});

function setup<E extends CalendarEvent>(options?: Partial<UseCalendarOptions<E>>) {
  const base = { events: [] as readonly E[], now: NOW, timeZone: "UTC" };
  return renderHook((props: UseCalendarOptions<E>) => useCalendar(props), {
    initialProps: { ...base, ...options } as UseCalendarOptions<E>,
  });
}

afterEach(() => {
  cleanup();
  resetHoursWarnings();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*  view + focusedDate                                                        */
/* -------------------------------------------------------------------------- */

describe("view", () => {
  it("defaults to month; `defaultView` seeds it", () => {
    expect(setup().result.current.view).toBe("month");
    expect(setup({ defaultView: "week" }).result.current.view).toBe("week");
  });

  it("uncontrolled setView updates the view AND reports through onViewChange", () => {
    const onViewChange = vi.fn();
    const { result } = setup({ onViewChange });
    act(() => result.current.setView("day"));
    expect(result.current.view).toBe("day");
    expect(onViewChange).toHaveBeenCalledWith("day");
  });

  it("controlled `view` ignores internal setView and only reports", () => {
    const onViewChange = vi.fn();
    const { result } = setup({ view: "week", onViewChange });
    act(() => result.current.setView("day"));
    // The caller is driving, so the value does not move until they move it.
    expect(result.current.view).toBe("week");
    expect(onViewChange).toHaveBeenCalledWith("day");
  });

  it("passing both `view` and `defaultView` devWarns ONCE; controlled wins", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { result, rerender } = setup({ view: "week", defaultView: "day" });
      expect(result.current.view).toBe("week");
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]?.[0]).toContain("`view` and `defaultView`");
      // Not once per render — a warning repeated every frame buries itself.
      rerender({ events: [], now: NOW, timeZone: "UTC", view: "week", defaultView: "day" });
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it("passing both focusedDate props devWarns once too", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      setup({ focusedDate: new Date("2026-08-05T00:00:00Z"), defaultFocusedDate: new Date("2026-09-01T00:00:00Z") });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]?.[0]).toContain("`focusedDate` and `defaultFocusedDate`");
    } finally {
      warn.mockRestore();
    }
  });

  it("the uncontrolled focusedDate seeds to `now`'s DAY, not to its instant", () => {
    const { result } = setup();
    // A mid-afternoon seed would compare unequal to any cell's own midnight.
    expect(result.current.focusedDate.toISOString()).toBe("2026-08-05T00:00:00.000Z");
  });
});

/* -------------------------------------------------------------------------- */
/*  prev / next / today                                                       */
/* -------------------------------------------------------------------------- */

describe("prev / next", () => {
  it.each([
    ["month", "2026-09-05", "2026-07-05"],
    ["week", "2026-08-12", "2026-07-29"],
    ["agenda", "2026-08-12", "2026-07-29"],
    ["day", "2026-08-06", "2026-08-04"],
  ] as const)("%s steps to %s / %s", (view, forward, back) => {
    const { result } = setup({ defaultView: view as CalendarView });
    act(() => result.current.next());
    expect(dayKey(result.current.focusedDate, "UTC")).toBe(forward);
    act(() => result.current.prev());
    act(() => result.current.prev());
    expect(dayKey(result.current.focusedDate, "UTC")).toBe(back);
  });

  it("crosses a DST boundary onto the right calendar day", () => {
    // Mar 8 2026 is 23 hours long in America/New_York; `+86_400_000` would land at 01:00 on the 9th.
    const { result } = setup({
      defaultView: "day",
      timeZone: "America/New_York",
      now: new Date("2026-03-07T17:00:00Z"),
      defaultFocusedDate: new Date("2026-03-07T05:00:00Z"),
    });
    act(() => result.current.next());
    expect(dayKey(result.current.focusedDate, "America/New_York")).toBe("2026-03-08");
    act(() => result.current.next());
    expect(dayKey(result.current.focusedDate, "America/New_York")).toBe("2026-03-09");
  });

  it("reports every move through onFocusedDateChange", () => {
    const onFocusedDateChange = vi.fn();
    const { result } = setup({ onFocusedDateChange });
    act(() => result.current.next());
    act(() => result.current.today());
    expect(onFocusedDateChange).toHaveBeenCalledTimes(2);
  });
});

describe("today()", () => {
  it("uses the CONFIGURED zone, not the runtime's", () => {
    // `now` 18:00Z is already Aug 6 in Bangkok, so today() must land on Aug 6.
    const { result } = setup({ timeZone: "Asia/Bangkok", now: new Date("2026-08-05T18:00:00Z"), defaultFocusedDate: new Date("2026-01-01T00:00:00Z") });
    act(() => result.current.today());
    expect(dayKey(result.current.focusedDate, "Asia/Bangkok")).toBe("2026-08-06");
  });

  it("lands on midnight, not on `now`'s clock time", () => {
    const { result } = setup({ defaultFocusedDate: new Date("2026-01-01T00:00:00Z") });
    act(() => result.current.today());
    expect(result.current.focusedDate.toISOString()).toBe("2026-08-05T00:00:00.000Z");
  });
});

/* -------------------------------------------------------------------------- */
/*  periodLabel                                                               */
/* -------------------------------------------------------------------------- */

describe("periodLabel", () => {
  it.each([
    ["month", "August 2026"],
    ["day", "Wednesday, Aug 5, 2026"],
  ] as const)("%s reads %s", (view, expected) => {
    const { result } = setup({ defaultView: view as CalendarView });
    expect(result.current.periodLabel).toBe(expected);
  });

  it("week COLLAPSES a shared month and spells out a crossed one", () => {
    const shared = setup({ defaultView: "week" });
    expect(shared.result.current.periodLabel).toBe("Aug 3 – 9, 2026");

    // Aug 31 → Sep 6: both month names must appear, or the label reads as "Aug 31 – 6".
    const crossed = setup({ defaultView: "week", defaultFocusedDate: new Date("2026-09-02T00:00:00Z") });
    expect(crossed.result.current.periodLabel).toBe("Aug 31 – Sep 6, 2026");
  });

  it("agenda reads the same as week — it lists the visible week", () => {
    const week = setup({ defaultView: "week" }).result.current.periodLabel;
    const agenda = setup({ defaultView: "agenda" }).result.current.periodLabel;
    expect(agenda).toBe(week);
  });

  it("uses an en dash, not a hyphen", () => {
    const { result } = setup({ defaultView: "week" });
    expect(result.current.periodLabel).toContain("–");
    expect(result.current.periodLabel).not.toContain(" - ");
  });

  it("follows weekStartsOn — NOT the locale, which only names the days", () => {
    // Same day, same two locales: the label is identical, because the week start is the house
    // default and the locale no longer moves it.
    const us = setup({ defaultView: "week", locale: enUS }).result.current.periodLabel;
    const gb = setup({ defaultView: "week", locale: enGB }).result.current.periodLabel;
    expect(us).toBe("Aug 3 – 9, 2026");
    expect(gb).toBe(us);

    // An explicit start does move it, and so does handing the decision back to the locale.
    const sunday = setup({ defaultView: "week", weekStartsOn: "sunday" }).result.current.periodLabel;
    const viaLocale = setup({ defaultView: "week", locale: enUS, weekStartsOn: "locale" }).result.current.periodLabel;
    expect(sunday).toBe("Aug 2 – 8, 2026");
    expect(viaLocale).toBe(sunday);
  });

  it("renders the locale's month name", () => {
    const { result } = setup({ locale: th });
    // Thai for August. The label is the caller's heading, so it must be localized, not just formatted.
    expect(result.current.periodLabel).toContain("สิงหาคม");
  });

  it('era="be" prints 2569 while every emitted Date stays CE', () => {
    const { result } = setup({ era: "be" });
    expect(result.current.periodLabel).toBe("August 2569");
    // The contract `DateInput` holds: the era shifts glyphs and nothing else.
    expect(result.current.focusedDate.getUTCFullYear()).toBe(2026);
    expect(result.current.visibleRange.start.getUTCFullYear()).toBe(2026);
  });

  it("reads the year in the configured zone", () => {
    // 2026-12-31T23:00Z is already 2027 in Bangkok — the heading must agree with the cells.
    const { result } = setup({ timeZone: "Asia/Bangkok", now: new Date("2026-12-31T23:00:00Z"), defaultView: "day" });
    expect(result.current.periodLabel).toContain("2027");
  });
});

/* -------------------------------------------------------------------------- */
/*  visibleRange / visibleEvents                                              */
/* -------------------------------------------------------------------------- */

describe("visibleRange / visibleEvents", () => {
  it("month covers the full 6-row grid, including outside days", () => {
    const { result } = setup();
    expect(result.current.visibleRange.start.toISOString()).toBe("2026-07-27T00:00:00.000Z");
    expect(result.current.visibleRange.end.toISOString()).toBe("2026-09-07T00:00:00.000Z");
    expect(result.current.layout.monthRows.flat()).toHaveLength(42);
  });

  it("excludes events outside the range and INCLUDES one that merely overlaps its edge", () => {
    const inside = at("inside", 5, 9, 10);
    const outside = at("outside", 5, 9, 10);
    outside.start = new Date(Date.UTC(2026, 0, 1, 9));
    outside.end = new Date(Date.UTC(2026, 0, 1, 10));
    // Starts before the week and ends inside it — half-open overlap, not containment.
    const straddling: CalendarEvent = {
      id: "straddling",
      title: "straddling",
      start: new Date(Date.UTC(2026, 7, 2, 22)),
      end: new Date(Date.UTC(2026, 7, 3, 2)),
    };
    const { result } = setup({ defaultView: "week", events: [inside, outside, straddling] });
    // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` needs ES2023; the lib target is ES2021
    expect(result.current.visibleEvents.map((e) => e.id).sort((a, b) => a.localeCompare(b))).toEqual(["inside", "straddling"]);
  });

  it("an event ending exactly at the range's exclusive end is NOT included twice", () => {
    const boundary: CalendarEvent = {
      id: "boundary",
      title: "boundary",
      start: new Date(Date.UTC(2026, 7, 8, 22)),
      end: new Date(Date.UTC(2026, 7, 9, 0)),
    };
    const thisWeek = setup({ defaultView: "week", events: [boundary] });
    expect(thisWeek.result.current.visibleEvents.map((e) => e.id)).toEqual(["boundary"]);
    const nextWeek = setup({ defaultView: "week", defaultFocusedDate: new Date("2026-08-12T00:00:00Z"), events: [boundary] });
    expect(nextWeek.result.current.visibleEvents).toEqual([]);
  });
});

/* -------------------------------------------------------------------------- */
/*  memoization — the load-bearing detail                                     */
/* -------------------------------------------------------------------------- */

describe("memoization", () => {
  it("does NOT recompute layout when `events` is a new array of equal-instant Dates", () => {
    const first = [at("a", 5, 9, 10)];
    const { result, rerender } = renderHook((props: UseCalendarOptions<CalendarEvent>) => useCalendar(props), {
      initialProps: { events: first, now: NOW, timeZone: "UTC", defaultView: "week" } as UseCalendarOptions<CalendarEvent>,
    });
    const before = result.current.layout;
    const beforeVisible = result.current.visibleEvents;

    // A fresh `new Date(json.start)` per fetch is a NEW OBJECT holding the same instant. Keying the
    // memo on `Date` identity would recompute the whole layout on every render of a component that
    // re-parses its data.
    const reparsed = [{ id: "a", title: "a", start: new Date(first[0]!.start), end: new Date(first[0]!.end) }];
    rerender({ events: reparsed, now: NOW, timeZone: "UTC", defaultView: "week" });
    expect(result.current.layout).toBe(before);
    // `visibleEvents` holds too, so a downstream `useMemo` keyed on it is stable as well.
    expect(result.current.visibleEvents).toBe(beforeVisible);
  });

  it("DOES recompute when a printed field changes — a stale title must not be memoized in", () => {
    const first = [at("a", 5, 9, 10)];
    const { result, rerender } = renderHook((props: UseCalendarOptions<CalendarEvent>) => useCalendar(props), {
      initialProps: { events: first, now: NOW, timeZone: "UTC", defaultView: "week" } as UseCalendarOptions<CalendarEvent>,
    });
    const before = result.current.layout;
    // The layout carries the event OBJECTS, so every primitive a chip prints has to be in the key.
    rerender({ events: [{ ...first[0]!, title: "renamed" }], now: NOW, timeZone: "UTC", defaultView: "week" });
    expect(result.current.layout).not.toBe(before);
    expect(result.current.layout.timed.get("2026-08-05")?.[0]?.event.title).toBe("renamed");

    const afterTitle = result.current.layout;
    rerender({ events: [{ ...first[0]!, title: "renamed", color: "success" }], now: NOW, timeZone: "UTC", defaultView: "week" });
    expect(result.current.layout).not.toBe(afterTitle);
  });

  it("does NOT recompute when only a node slot's identity changes — that is what makes the memo work", () => {
    const base = at("a", 5, 9, 10);
    const { result, rerender } = renderHook((props: UseCalendarOptions<CalendarEvent>) => useCalendar(props), {
      initialProps: { events: [{ ...base, leading: "dot" }], now: NOW, timeZone: "UTC", defaultView: "week" } as UseCalendarOptions<CalendarEvent>,
    });
    const before = result.current.layout;
    // An inline `leading={<Indicator />}` builds a new element every render; keying on node identity
    // would invalidate the layout every frame and the memo would never hit once.
    rerender({ events: [{ ...base, leading: ["dot"] }], now: NOW, timeZone: "UTC", defaultView: "week" });
    expect(result.current.layout).toBe(before);
  });

  it("DOES recompute when one event's start moves by a single minute", () => {
    const first = [at("a", 5, 9, 10)];
    const { result, rerender } = renderHook((props: UseCalendarOptions<CalendarEvent>) => useCalendar(props), {
      initialProps: { events: first, now: NOW, timeZone: "UTC", defaultView: "week" } as UseCalendarOptions<CalendarEvent>,
    });
    const before = result.current.layout;
    const moved = [{ ...first[0]!, start: new Date(first[0]!.start.getTime() + 60_000) }];
    rerender({ events: moved, now: NOW, timeZone: "UTC", defaultView: "week" });
    expect(result.current.layout).not.toBe(before);
  });

  it("does not recompute when a fresh `hours` array literal has the same values", () => {
    const events = [at("a", 5, 9, 10)];
    const { result, rerender } = renderHook((props: UseCalendarOptions<CalendarEvent>) => useCalendar(props), {
      initialProps: { events, now: NOW, timeZone: "UTC", defaultView: "week", hours: [8, 18] } as UseCalendarOptions<CalendarEvent>,
    });
    const before = result.current.config;
    // Keyed on the two numbers, not on the tuple's identity — a caller writing `hours={[8, 18]}`
    // inline passes a new array every render.
    rerender({ events, now: NOW, timeZone: "UTC", defaultView: "week", hours: [8, 18] });
    expect(result.current.config).toBe(before);
  });

  it("pins its own `now` across renders when none was supplied", () => {
    const { result, rerender } = renderHook(() => useCalendar({ events: [] }));
    const first = result.current.config.now;
    rerender();
    // A bare `new Date()` in the render body would be a new instant every render: the layout memo
    // would never hit, and under SSR the server's value would differ from the client's.
    expect(result.current.config.now).toBe(first);
  });
});

/* -------------------------------------------------------------------------- */
/*  config resolution + warnings                                              */
/* -------------------------------------------------------------------------- */

describe("config", () => {
  it("an invalid timeZone devWarns and falls back to local, and the hook still returns a layout", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { result } = setup({ timeZone: `Nonsense/Zone_${Math.trunc(performance.now() * 1000)}` });
      expect(warn).toHaveBeenCalled();
      expect(warn.mock.calls[0]?.[0]).toContain("not a valid IANA zone");
      expect(result.current.config.timeZone).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone);
      expect(result.current.layout.monthRows.flat()).toHaveLength(42);
    } finally {
      warn.mockRestore();
    }
  });

  it("hours [8, 18] with an 06:00 event devWarns ONCE, not once per render", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const events = [at("early", 5, 6, 7)];
      const { rerender } = renderHook((props: UseCalendarOptions<CalendarEvent>) => useCalendar(props), {
        initialProps: { events, now: NOW, timeZone: "UTC", defaultView: "week", hours: [8, 18] } as UseCalendarOptions<CalendarEvent>,
      });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]?.[0]).toContain("outside the visible `hours` window");
      rerender({ events, now: NOW, timeZone: "UTC", defaultView: "week", hours: [8, 18] });
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it("resolves every default: local zone, enUS, ce, [0,24], 30", () => {
    const { result } = renderHook(() => useCalendar({ events: [] }));
    const { config } = result.current;
    expect(config.timeZone).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect(config.locale).toBe(enUS);
    expect(config.era).toBe("ce");
    expect(config.hours).toEqual([0, 24]);
    expect(config.slotDuration).toBe(30);
  });
});

/* -------------------------------------------------------------------------- */
/*  layout per view                                                           */
/* -------------------------------------------------------------------------- */

describe("layout", () => {
  it("month builds rows + lanes, and no timed columns or agenda groups", () => {
    const { result } = setup({ events: [at("a", 5, 9, 10)] });
    const { layout } = result.current;
    expect(layout.monthRows).toHaveLength(6);
    expect(layout.timed.size).toBe(0);
    expect(layout.groups).toHaveLength(0);
  });

  it("week packs each day's timed events into its own column set", () => {
    const { result } = setup({ defaultView: "week", events: [at("a", 5, 9, 11), at("b", 5, 9, 11), at("c", 6, 9, 10)] });
    const { layout } = result.current;
    expect(layout.timed.get("2026-08-05")?.map((p) => p.columns)).toEqual([2, 2]);
    // A different day's events are a separate cluster — they never split each other's width.
    expect(layout.timed.get("2026-08-06")?.map((p) => p.columns)).toEqual([1]);
  });

  it("day is a ONE-column week, not a second implementation", () => {
    const { result } = setup({ defaultView: "day", events: [at("a", 5, 9, 10)] });
    expect(result.current.layout.days).toHaveLength(1);
    expect(result.current.layout.timed.get("2026-08-05")).toHaveLength(1);
  });

  it("agenda groups by day and leaves the grid maps empty", () => {
    const { result } = setup({ defaultView: "agenda", events: [at("a", 5, 9, 10)] });
    expect(result.current.layout.groups).toHaveLength(7);
    expect(result.current.layout.timed.size).toBe(0);
  });

  it("month applies a 3-lane budget, so a 4th overlapping bar becomes overflow", () => {
    const { result } = setup({ events: [spanning("a", 4, 7), spanning("b", 4, 7), spanning("c", 4, 7), spanning("d", 4, 7)] });
    const { lanes } = result.current.layout;
    expect(lanes.segments).toHaveLength(3);
    expect(lanes.overflow.get("2026-08-05")).toBe(1);
    expect(lanes.hidden.get("2026-08-05")?.map((e) => e.id)).toEqual(["d"]);
  });

  it("week does NOT budget lanes — the all-day row grows instead of hiding events", () => {
    const { result } = setup({
      defaultView: "week",
      events: [spanning("a", 4, 7), spanning("b", 4, 7), spanning("c", 4, 7), spanning("d", 4, 7), spanning("e", 4, 7)],
    });
    expect(result.current.layout.lanes.segments).toHaveLength(5);
    expect(result.current.layout.lanes.overflow.size).toBe(0);
  });
});

/* -------------------------------------------------------------------------- */
/*  interaction echoes                                                        */
/* -------------------------------------------------------------------------- */

describe("interaction", () => {
  it("canPlace defaults to true and is always answerable", () => {
    const { result } = setup();
    expect(result.current.canPlace({ event: null, start: NOW, end: NOW, allDay: false })).toBe(true);
  });

  it("canPlace forwards to the caller's predicate", () => {
    const canPlace = vi.fn(() => false);
    const { result } = setup({ canPlace });
    expect(result.current.canPlace({ event: null, start: NOW, end: NOW, allDay: false })).toBe(false);
    expect(canPlace).toHaveBeenCalledTimes(1);
  });

  it("the three handlers are callable no-ops when not supplied — a view needs no guards", () => {
    const { result } = setup({ events: [at("a", 5, 9, 10)] });
    const event = result.current.visibleEvents[0]!;
    expect(() => {
      result.current.onEventClick(event);
      result.current.onSlotClick({ start: NOW, end: NOW, allDay: false });
      result.current.commit(event, { start: NOW, end: NOW });
    }).not.toThrow();
  });

  it("forwards each handler with the caller's own event object", () => {
    const onEventClick = vi.fn();
    const onEventChange = vi.fn();
    const onSlotClick = vi.fn();
    const { result } = setup({ events: [at("a", 5, 9, 10)], onEventClick, onEventChange, onSlotClick });
    const event = result.current.visibleEvents[0]!;
    act(() => result.current.onEventClick(event));
    expect(onEventClick).toHaveBeenCalledWith(event);
    act(() => result.current.commit(event, { start: NOW, end: NOW }));
    expect(onEventChange).toHaveBeenCalledWith(event, { start: NOW, end: NOW });
    act(() => result.current.onSlotClick({ start: NOW, end: NOW, allDay: true }));
    expect(onSlotClick).toHaveBeenCalledWith({ start: NOW, end: NOW, allDay: true });
  });

  it("draft and grabbed start null and round-trip through their setters", () => {
    const { result } = setup({ events: [at("a", 5, 9, 10)] });
    expect(result.current.draft).toBeNull();
    expect(result.current.grabbed).toBeNull();

    const event = result.current.visibleEvents[0]!;
    act(() => result.current.setGrabbed(event));
    expect(result.current.grabbed).toBe(event);

    act(() => result.current.setDraft({ kind: "move", event, start: NOW, end: NOW, allDay: false, valid: true }));
    expect(result.current.draft?.kind).toBe("move");
    act(() => result.current.setDraft(null));
    expect(result.current.draft).toBeNull();
  });
});
