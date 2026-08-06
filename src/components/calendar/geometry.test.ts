import { enGB, enUS, th } from "date-fns/locale";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";

import { dayKey, minutesFromMidnight, weekdayIn } from "../../lib/date";

import {
  MONTH_ROWS,
  clampToHours,
  createDraft,
  dayFromPoint,
  initialScrollTop,
  instantToWindowMinutes,
  minutesToOffset,
  monthGrid,
  moveDraft,
  nowOffset,
  resetHoursWarnings,
  resizeDraft,
  slotCount,
  slotFromPoint,
  snapInstant,
  snapMinutes,
  step,
  viewDays,
  visibleRange,
  weekDays,
  windowMinutes,
  windowMinutesToInstant,
} from "./geometry";

import type { ScrollBox } from "./geometry";
import type { CalendarConfig, CalendarEvent, Rect, SlotDuration } from "./types";

/** A config with everything pinned — `now` most of all, so the now-line is deterministic. */
function config(over?: Partial<CalendarConfig>): CalendarConfig {
  return {
    timeZone: "UTC",
    locale: enUS,
    weekStartsOn: "monday",
    era: "ce",
    hours: [0, 24],
    slotDuration: 30,
    now: new Date("2026-08-05T14:30:00Z"),
    ...over,
  };
}

const RECT: Rect = { top: 0, left: 0, width: 700, height: 1440 }; // 1px per minute at hours [0,24]

const event = (over?: Partial<CalendarEvent>): CalendarEvent => ({
  id: "e",
  title: "Event",
  start: new Date("2026-08-05T09:00:00Z"),
  end: new Date("2026-08-05T10:00:00Z"),
  ...over,
});

afterEach(() => {
  resetHoursWarnings();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*  Grids                                                                     */
/* -------------------------------------------------------------------------- */

describe("monthGrid", () => {
  it.each([
    ["a 28-day February", new Date("2026-02-15T12:00:00Z")],
    ["a 31-day month starting on Sunday", new Date("2026-03-15T12:00:00Z")],
    ["a month that needs 6 rows naturally", new Date("2026-05-15T12:00:00Z")],
    ["a 30-day month", new Date("2026-04-15T12:00:00Z")],
  ])("is ALWAYS 6×7 — %s", (_label, month) => {
    const grid = monthGrid(month, config());
    expect(grid).toHaveLength(MONTH_ROWS);
    for (const row of grid) expect(row).toHaveLength(7);
    // The fixed row count is what keeps navigation from jumping the grid height.
    expect(grid.flat()).toHaveLength(42);
  });

  it("marks outside days, and marks today only when it is in view", () => {
    const grid = monthGrid(new Date("2026-08-15T12:00:00Z"), config()).flat();
    const inside = grid.filter((d) => !d.outside);
    expect(inside).toHaveLength(31); // August
    expect(grid.filter((d) => d.today)).toHaveLength(1);

    // Navigate away: `now` is still Aug 5, so nothing in October is today.
    const october = monthGrid(new Date("2026-10-15T12:00:00Z"), config()).flat();
    expect(october.filter((d) => d.today)).toHaveLength(0);
  });

  it("starts the week on MONDAY by default, in every locale", () => {
    // The house default, and it is deliberately NOT the locale's — CLDR puts `enUS`, `ja` AND `th`
    // on Sunday, which splits a working week across two rows. `src/lib/date.ts`'s `WeekStart` has
    // the full reasoning.
    const august = new Date("2026-08-15T12:00:00Z");
    const cfg = config();
    for (const locale of [enUS, enGB, th]) {
      const first = monthGrid(august, config({ locale }))[0]?.[0];
      expect(weekdayIn(first!.date, cfg.timeZone)).toBe(1); // Monday
    }
  });

  it("honours an explicit weekStartsOn, and the locale never overrides it", () => {
    const august = new Date("2026-08-15T12:00:00Z");
    const cfg = config();
    const sunday = monthGrid(august, config({ weekStartsOn: "sunday" }))[0]?.[0];
    const saturday = monthGrid(august, config({ weekStartsOn: "saturday" }))[0]?.[0];
    expect(weekdayIn(sunday!.date, cfg.timeZone)).toBe(0);
    expect(weekdayIn(saturday!.date, cfg.timeZone)).toBe(6);
    // A Monday locale cannot drag an explicit Sunday grid back: language and layout are separate.
    const sundayInGB = monthGrid(august, config({ locale: enGB, weekStartsOn: "sunday" }))[0]?.[0];
    expect(sundayInGB?.key).toBe(sunday?.key);
  });

  it('weekStartsOn="locale" hands the decision back to the date-fns locale', () => {
    // NB: date-fns's `th` locale is `weekStartsOn: 0`, same as `enUS` — the plan's "th Monday"
    // assumption was wrong, so the Monday side is asserted with `enGB`. Read the locale, don't
    // assume it.
    const august = new Date("2026-08-15T12:00:00Z");
    const cfg = config();
    const us = monthGrid(august, config({ locale: enUS, weekStartsOn: "locale" }))[0]?.[0];
    const gb = monthGrid(august, config({ locale: enGB, weekStartsOn: "locale" }))[0]?.[0];
    const thai = monthGrid(august, config({ locale: th, weekStartsOn: "locale" }))[0]?.[0];
    expect(weekdayIn(us!.date, cfg.timeZone)).toBe(0); // Sunday
    expect(weekdayIn(gb!.date, cfg.timeZone)).toBe(1); // Monday
    expect(weekdayIn(thai!.date, cfg.timeZone)).toBe(0); // Sunday — CLDR firstDay=7 for th
    // Which also means the two grids start on different DAYS, not just different labels.
    expect(us?.key).not.toBe(gb?.key);
    expect(th.options?.weekStartsOn).toBe(0);
  });

  it("advances by calendar days, so a DST month is not off by an hour-worth of drift", () => {
    // America/New_York spring-forward is Mar 8 2026. Millisecond math would land the 8th's cell on
    // the 7th at 23:00 and bucket it wrong.
    const grid = monthGrid(new Date("2026-03-15T12:00:00Z"), config({ timeZone: "America/New_York" })).flat();
    const keys = grid.map((d) => d.key);
    expect(new Set(keys).size).toBe(42); // no repeats, no gaps
    expect(keys).toContain("2026-03-08");
    expect(keys).toContain("2026-03-09");
  });
});

describe("weekDays / viewDays / visibleRange", () => {
  it("weekDays returns 7 days from the configured week start", () => {
    const cfg = config();
    const week = weekDays(new Date("2026-08-05T12:00:00Z"), cfg);
    expect(week).toHaveLength(7);
    expect(weekdayIn(week[0]!.date, cfg.timeZone)).toBe(1); // Monday — the house default
    expect(week.map((d) => d.key)).toEqual(["2026-08-03", "2026-08-04", "2026-08-05", "2026-08-06", "2026-08-07", "2026-08-08", "2026-08-09"]);
  });

  it("viewDays per view: 42 / 7 / 1 / 7", () => {
    const focused = new Date("2026-08-05T12:00:00Z");
    const cfg = config();
    expect(viewDays("month", focused, cfg)).toHaveLength(42);
    expect(viewDays("week", focused, cfg)).toHaveLength(7);
    expect(viewDays("day", focused, cfg)).toHaveLength(1);
    expect(viewDays("agenda", focused, cfg)).toHaveLength(7);
  });

  it("visibleRange for month covers the whole 6-row grid, INCLUDING outside days", () => {
    const cfg = config();
    const range = visibleRange("month", new Date("2026-08-15T12:00:00Z"), cfg);
    // August 2026 starts Saturday, so a Monday-start grid opens on Jul 27 and runs 42 days.
    expect(range.start.toISOString()).toBe("2026-07-27T00:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-09-07T00:00:00.000Z");
  });

  it("visibleRange's `end` is EXCLUSIVE, so an event ending at midnight is in exactly one view", () => {
    const cfg = config();
    const week = visibleRange("week", new Date("2026-08-05T12:00:00Z"), cfg);
    const next = visibleRange("week", new Date("2026-08-12T12:00:00Z"), cfg);
    expect(week.end.getTime()).toBe(next.start.getTime());
  });
});

describe("step", () => {
  it.each([
    ["month", "2026-09-05"],
    ["week", "2026-08-12"],
    ["agenda", "2026-08-12"],
    ["day", "2026-08-06"],
  ] as const)("%s steps to %s", (view, expected) => {
    const next = step(view, new Date("2026-08-05T12:00:00Z"), 1, config());
    expect(next.toISOString().slice(0, 10)).toBe(expected);
  });

  it("steps backwards symmetrically", () => {
    const cfg = config();
    const from = new Date("2026-08-05T12:00:00Z");
    for (const view of ["month", "week", "day", "agenda"] as const) {
      expect(step(view, step(view, from, 1, cfg), -1, cfg).toISOString()).toBe(from.toISOString());
    }
  });

  it("crosses a DST boundary onto the right calendar day — the millisecond-math trap", () => {
    // Mar 8 2026 is 23 hours long in America/New_York. `addDays` lands on the 8th; `+86_400_000`
    // would land at 01:00 on the 9th.
    const cfg = config({ timeZone: "America/New_York" });
    const beforeSpringForward = new Date("2026-03-07T12:00:00-05:00");
    expect(dayKey(step("day", beforeSpringForward, 1, cfg), cfg.timeZone)).toBe("2026-03-08");
    const beforeFallBack = new Date("2026-10-31T12:00:00-04:00");
    expect(dayKey(step("day", beforeFallBack, 1, cfg), cfg.timeZone)).toBe("2026-11-01");
    // And the local CLOCK is preserved across both transitions, which millisecond math would shift.
    expect(minutesFromMidnight(step("day", beforeSpringForward, 1, cfg), cfg.timeZone)).toBe(12 * 60);
    expect(minutesFromMidnight(step("day", beforeFallBack, 1, cfg), cfg.timeZone)).toBe(12 * 60);
  });
});

/* -------------------------------------------------------------------------- */
/*  Point ⇄ time                                                              */
/* -------------------------------------------------------------------------- */

describe("windowMinutes / slotCount", () => {
  it("narrows with `hours`", () => {
    expect(windowMinutes(config())).toBe(1440);
    expect(windowMinutes(config({ hours: [8, 18] }))).toBe(600);
  });

  it.each([
    [15, 40],
    [30, 20],
    [60, 10],
  ] as const)("slotDuration=%s over hours [8,18] draws %s rows", (slotDuration, rows) => {
    expect(slotCount(config({ hours: [8, 18], slotDuration: slotDuration as SlotDuration }))).toBe(rows);
  });
});

describe("slotFromPoint", () => {
  it("is exact on a slot boundary, and one pixel either side lands either side of it", () => {
    const cfg = config(); // 1440 min over 1440px → 1 min/px
    expect(slotFromPoint(600, RECT, cfg)).toBeCloseTo(600, 5);
    expect(slotFromPoint(599, RECT, cfg)).toBeCloseTo(599, 5);
    expect(slotFromPoint(601, RECT, cfg)).toBeCloseTo(601, 5);
  });

  it("CLAMPS above and below the rect — a pointer off the grid is part of the gesture, not an error", () => {
    const cfg = config();
    expect(slotFromPoint(-500, RECT, cfg)).toBe(0);
    expect(slotFromPoint(99_999, RECT, cfg)).toBe(1440);
  });

  it("accounts for a rect that does not start at 0", () => {
    const cfg = config();
    const offset: Rect = { top: 200, left: 0, width: 700, height: 1440 };
    expect(slotFromPoint(200, offset, cfg)).toBe(0);
    expect(slotFromPoint(800, offset, cfg)).toBeCloseTo(600, 5);
  });

  it("does not divide by a zero-height rect (jsdom's default)", () => {
    expect(slotFromPoint(300, { top: 0, left: 0, width: 0, height: 0 }, config())).toBe(0);
  });
});

describe("dayFromPoint", () => {
  it("maps x to a column index, clamped to the range", () => {
    expect(dayFromPoint(0, RECT, 7)).toBe(0);
    expect(dayFromPoint(350, RECT, 7)).toBe(3);
    expect(dayFromPoint(699, RECT, 7)).toBe(6);
    expect(dayFromPoint(-100, RECT, 7)).toBe(0);
    expect(dayFromPoint(5000, RECT, 7)).toBe(6);
  });

  it("handles a single column (day view) and a degenerate rect", () => {
    expect(dayFromPoint(400, RECT, 1)).toBe(0);
    expect(dayFromPoint(400, { top: 0, left: 0, width: 0, height: 0 }, 7)).toBe(0);
    expect(dayFromPoint(400, RECT, 0)).toBe(0);
  });
});

describe("snapMinutes / minutesToOffset", () => {
  it("rounds to NEAREST at slotDuration 30 — 14 → 0, 16 → 30", () => {
    const cfg = config();
    expect(snapMinutes(14, cfg)).toBe(0);
    expect(snapMinutes(16, cfg)).toBe(30);
    expect(snapMinutes(44, cfg)).toBe(30);
    expect(snapMinutes(46, cfg)).toBe(60);
  });

  it("respects a 15- and a 60-minute step", () => {
    expect(snapMinutes(8, config({ slotDuration: 15 }))).toBe(15);
    expect(snapMinutes(7, config({ slotDuration: 15 }))).toBe(0);
    expect(snapMinutes(31, config({ slotDuration: 60 }))).toBe(60);
    expect(snapMinutes(29, config({ slotDuration: 60 }))).toBe(0);
  });

  it("minutesToOffset is the inverse, and snap→offset→snap is a FIXED POINT", () => {
    const cfg = config();
    for (const raw of [0, 7, 14, 16, 45, 719, 720, 1439]) {
      const snapped = snapMinutes(raw, cfg);
      const px = minutesToOffset(snapped, RECT, cfg);
      const back = snapMinutes(slotFromPoint(px, RECT, cfg), cfg);
      // Stable: snapping, converting to pixels, and reading back must not drift a step.
      expect(back).toBe(snapped);
    }
  });

  it("minutesToOffset does not divide by a zero window", () => {
    expect(minutesToOffset(60, RECT, config({ hours: [8, 8] }))).toBe(0);
  });
});

describe("instantToWindowMinutes / windowMinutesToInstant", () => {
  it("is relative to the window START, not to midnight", () => {
    const cfg = config({ hours: [8, 18] });
    expect(instantToWindowMinutes(new Date("2026-08-05T08:00:00Z"), cfg)).toBe(0);
    expect(instantToWindowMinutes(new Date("2026-08-05T09:30:00Z"), cfg)).toBe(90);
    // Before the window → negative, which is what `clampToHours` reports on.
    expect(instantToWindowMinutes(new Date("2026-08-05T06:00:00Z"), cfg)).toBe(-120);
  });

  it("reads the CONFIGURED zone, not the runtime's", () => {
    const cfg = config({ timeZone: "Asia/Bangkok" });
    // 17:00Z is 00:00 in Bangkok.
    expect(instantToWindowMinutes(new Date("2026-08-05T17:00:00Z"), cfg)).toBe(0);
  });

  it("windowMinutesToInstant round-trips", () => {
    const cfg = config({ hours: [8, 18] });
    const day = new Date("2026-08-05T12:00:00Z");
    const instant = windowMinutesToInstant(day, 90, cfg);
    expect(instant.toISOString()).toBe("2026-08-05T09:30:00.000Z");
    expect(instantToWindowMinutes(instant, cfg)).toBe(90);
  });
});

describe("clampToHours", () => {
  beforeEach(() => {
    resetHoursWarnings();
  });

  it("devWarns for an 06:00 event under hours [8, 18] — once, not once per render", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const cfg = config({ hours: [8, 18] });
      const range = {
        start: instantToWindowMinutes(new Date("2026-08-05T06:00:00Z"), cfg),
        end: instantToWindowMinutes(new Date("2026-08-05T07:00:00Z"), cfg),
      };
      clampToHours(range, cfg, "early");
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]?.[0]).toContain("outside the visible `hours` window");
      // Called again for the same event id → silent. A clamp hides the mistake; a warning per render
      // buries it.
      clampToHours(range, cfg, "early");
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it("warns for a PARTLY-outside event too, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const cfg = config({ hours: [8, 18] });
      clampToHours({ start: -60, end: 120 }, cfg, "spills");
      expect(warn.mock.calls[0]?.[0]).toContain("partly");
    } finally {
      warn.mockRestore();
    }
  });

  it("is silent for an event fully inside the window", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      clampToHours({ start: 60, end: 120 }, config({ hours: [8, 18] }), "fine");
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("clamps the returned range into the window", () => {
    const cfg = config({ hours: [8, 18] }); // 600 minutes
    expect(clampToHours({ start: -120, end: 700 }, cfg)).toEqual({ start: 0, end: 600 });
  });
});

describe("nowOffset", () => {
  it("returns a pixel offset when today is in view and `now` is inside the window", () => {
    const cfg = config(); // now = 14:30Z, hours [0,24], 1 min/px
    const days = weekDays(new Date("2026-08-05T12:00:00Z"), cfg);
    expect(nowOffset(cfg, RECT, days)).toBeCloseTo(870, 5); // 14 * 60 + 30
  });

  it("returns null when `now` is outside the hours window", () => {
    const cfg = config({ hours: [8, 12] }); // now 14:30 is past it
    const days = weekDays(new Date("2026-08-05T12:00:00Z"), cfg);
    expect(nowOffset(cfg, RECT, days)).toBeNull();
  });

  it("returns null when today is outside the visible range", () => {
    const cfg = config();
    const days = weekDays(new Date("2026-10-05T12:00:00Z"), cfg);
    expect(nowOffset(cfg, RECT, days)).toBeNull();
  });

  it("uses the CONFIGURED zone to decide which day is today", () => {
    // 2026-08-05T17:00Z is Aug 6 in Bangkok, so the Aug 6 week is where the line belongs.
    const cfg = config({ timeZone: "Asia/Bangkok", now: new Date("2026-08-05T17:30:00Z") });
    const days = weekDays(new Date("2026-08-06T00:00:00Z"), cfg);
    expect(nowOffset(cfg, RECT, days)).toBeCloseTo(30, 5); // 00:30 Bangkok
  });
});

const SLOT_PX_MD = 40;

/** 800px of grid under a 29px all-day row, in a 350px box — the shipped week-view shape. */
function box(over?: Partial<ScrollBox>): ScrollBox {
  return { viewportHeight: 350, contentHeight: 829, gridTop: 29, ...over };
}

describe("initialScrollTop", () => {
  it("parks the now-line a third of the way down the scrollport", () => {
    // The regression this exists for: line at 520px inside the grid, box only 350px tall. Opening at
    // 0 left it ~170px below the fold, so the rule was drawn and never seen.
    expect(initialScrollTop(520, box(), config({ hours: [8, 18] }), SLOT_PX_MD)).toBeCloseTo(29 + 520 - 350 / 3, 5);
  });

  it("counts the all-day row, which is content ABOVE the grid", () => {
    // `nowPx` is an offset within the GRID; `scrollTop` is on the scroller. Dropping `gridTop` put
    // the line a whole all-day row lower than asked for — and that row grows with its lane count.
    const tall = initialScrollTop(520, box({ gridTop: 120, contentHeight: 920 }), config({ hours: [8, 18] }), SLOT_PX_MD);
    expect(tall - initialScrollTop(520, box(), config({ hours: [8, 18] }), SLOT_PX_MD)).toBeCloseTo(91, 5); // 120 - 29
  });

  it("never scrolls past the end of the content", () => {
    // A 23:00 line in a short box would ask for more scroll than exists.
    expect(initialScrollTop(780, box(), config(), SLOT_PX_MD)).toBe(479); // 829 - 350
  });

  it("never returns a negative offset", () => {
    // A line near the top of the window: a third of the viewport outweighs the line's own offset.
    expect(initialScrollTop(40, box(), config({ hours: [8, 18] }), SLOT_PX_MD)).toBe(0);
  });

  it("clamps to 0 when the content is shorter than the scrollport", () => {
    // `contentHeight - viewportHeight` goes negative here; the lower bound has to win.
    expect(initialScrollTop(200, box({ viewportHeight: 900, contentHeight: 800 }), config(), SLOT_PX_MD)).toBe(0);
  });

  it("falls back to the window's own start when there is no line", () => {
    expect(initialScrollTop(null, box(), config({ hours: [8, 18] }), SLOT_PX_MD)).toBe(29); // the grid's first row
  });

  it("falls back to 08:00 on the default [0, 24] window", () => {
    // Eight hours at 40px per 30-minute slot: a full-day grid opened at midnight shows only night.
    expect(initialScrollTop(null, box({ contentHeight: 1949 }), config(), SLOT_PX_MD)).toBe(669); // 29 + 640
  });
});

/* -------------------------------------------------------------------------- */
/*  The three gestures                                                        */
/* -------------------------------------------------------------------------- */

describe("moveDraft", () => {
  it("PRESERVES duration across a combined day + minute shift", () => {
    const cfg = config();
    const e = event({ start: new Date("2026-08-05T09:00:00Z"), end: new Date("2026-08-05T10:30:00Z") });
    const next = moveDraft(e, { days: 2, minutes: 46 }, cfg);
    expect(next.start.toISOString()).toBe("2026-08-07T10:00:00.000Z"); // +2d, +60min (46 snaps to 60)
    expect(next.end.getTime() - next.start.getTime()).toBe(e.end.getTime() - e.start.getTime());
  });

  it("snaps the minute component, not the day component", () => {
    const cfg = config();
    const next = moveDraft(event(), { days: 0, minutes: 14 }, cfg);
    expect(next.start.toISOString()).toBe("2026-08-05T09:00:00.000Z"); // 14 → 0
  });

  it("an ALL-DAY event moves by whole days only — a vertical drag never nudges its minutes", () => {
    const cfg = config();
    const e = event({ allDay: true, start: new Date(2026, 7, 5), end: new Date(2026, 7, 6) });
    const next = moveDraft(e, { days: 1, minutes: 77 }, cfg);
    expect(next.start.getHours()).toBe(e.start.getHours());
    expect(next.start.getDate()).toBe(6);
  });

  it("moves backwards", () => {
    const next = moveDraft(event(), { days: -1, minutes: -30 }, config());
    expect(next.start.toISOString()).toBe("2026-08-04T08:30:00.000Z");
  });
});

describe("resizeDraft", () => {
  it("resizes the end, snapped", () => {
    const next = resizeDraft(event(), "end", 46, config());
    expect(next.end.toISOString()).toBe("2026-08-05T11:00:00.000Z");
    expect(next.start.toISOString()).toBe("2026-08-05T09:00:00.000Z");
  });

  it("resizes the start, snapped", () => {
    const next = resizeDraft(event(), "start", -46, config());
    expect(next.start.toISOString()).toBe("2026-08-05T08:00:00.000Z");
  });

  it("FLOORS at one slotDuration when an edge lands ON the opposite one", () => {
    const cfg = config(); // a 60-min event, 30-min floor
    // Bottom edge dragged exactly onto the top: zero length → floored open to one slot.
    const collapsedFromEnd = resizeDraft(event(), "end", -60, cfg);
    expect(collapsedFromEnd.end.getTime() - collapsedFromEnd.start.getTime()).toBe(30 * 60_000);
    // Top edge dragged exactly onto the bottom, same story from the other side.
    const collapsedFromStart = resizeDraft(event(), "start", 60, cfg);
    expect(collapsedFromStart.end.getTime() - collapsedFromStart.start.getTime()).toBe(30 * 60_000);
    // And short of it: 45 snaps to 30, leaving exactly the floor rather than tripping it.
    const shrunk = resizeDraft(event(), "end", -45, cfg);
    expect(shrunk.end.getTime() - shrunk.start.getTime()).toBe(30 * 60_000);
  });

  it("SWAPS rather than inverting when an edge is dragged PAST the other", () => {
    const cfg = config(); // 09:00–10:00
    // Bottom edge dragged 3 hours up, well past the top: 07:00 becomes the START and the old start
    // becomes the end. A swap, deliberately — never a negative-height block, which every downstream
    // consumer would otherwise have to defend against with its own Math.min.
    const swapped = resizeDraft(event(), "end", -180, cfg);
    expect(swapped.start.toISOString()).toBe("2026-08-05T07:00:00.000Z");
    expect(swapped.end.toISOString()).toBe("2026-08-05T09:00:00.000Z");
    // A swap can legitimately be LONGER than the floor — the floor only bites near the collapse.
    expect(swapped.end.getTime() - swapped.start.getTime()).toBe(2 * 60 * 60_000);

    // Same from the other edge.
    const swappedStart = resizeDraft(event(), "start", 180, cfg);
    expect(swappedStart.start.toISOString()).toBe("2026-08-05T10:00:00.000Z");
    expect(swappedStart.end.toISOString()).toBe("2026-08-05T12:00:00.000Z");
  });

  it("the floor tracks slotDuration — 60 gives twice the minimum that 30 does", () => {
    const at60 = resizeDraft(event(), "end", -60, config({ slotDuration: 60 }));
    expect(at60.end.getTime() - at60.start.getTime()).toBe(60 * 60_000);
    const at15 = resizeDraft(event(), "end", -60, config({ slotDuration: 15 }));
    expect(at15.end.getTime() - at15.start.getTime()).toBe(15 * 60_000);
  });
});

describe("createDraft", () => {
  it("normalises an UPWARD sweep — direction is not part of the meaning", () => {
    const cfg = config();
    const anchor = new Date("2026-08-05T14:00:00Z");
    const current = new Date("2026-08-05T11:00:00Z");
    const up = createDraft(anchor, current, cfg);
    const down = createDraft(current, anchor, cfg);
    expect(up).toEqual(down);
    expect(up.start.toISOString()).toBe("2026-08-05T11:00:00.000Z");
    expect(up.end.toISOString()).toBe("2026-08-05T14:00:00.000Z");
  });

  it("floors a click-and-twitch at one slotDuration instead of emitting a zero-length range", () => {
    const cfg = config();
    const at = new Date("2026-08-05T09:00:00Z");
    const tiny = createDraft(at, at, cfg);
    expect(tiny.end.getTime() - tiny.start.getTime()).toBe(30 * 60_000);
  });
});

describe("snapInstant", () => {
  it("snaps to the nearest boundary within its own day, in the configured zone", () => {
    const cfg = config();
    expect(snapInstant(new Date("2026-08-05T09:14:00Z"), cfg).toISOString()).toBe("2026-08-05T09:00:00.000Z");
    expect(snapInstant(new Date("2026-08-05T09:16:00Z"), cfg).toISOString()).toBe("2026-08-05T09:30:00.000Z");
  });

  it("snaps against the ZONE's midnight, not the runtime's", () => {
    // Bangkok is +07:00, a whole number of hours, so a 30-min grid lands on :00/:30 either way — the
    // assertion that matters is that the day boundary used is Bangkok's.
    const cfg = config({ timeZone: "Asia/Bangkok" });
    expect(snapInstant(new Date("2026-08-05T17:14:00Z"), cfg).toISOString()).toBe("2026-08-05T17:00:00.000Z");
  });
});
