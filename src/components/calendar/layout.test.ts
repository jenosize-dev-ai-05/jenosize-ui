import { enUS } from "date-fns/locale";
import { describe, it, expect, afterEach, vi } from "vitest";

import { monthGrid, resetHoursWarnings, weekDays } from "./geometry";
import { groupByDay, laneMultiDay, packOverlaps } from "./layout";

import type { CalendarConfig, CalendarEvent } from "./types";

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

/** A timed event on Aug 5 (UTC), by hour. */
const at = (id: string, fromHour: number, toHour: number): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, 5, fromHour)),
  end: new Date(Date.UTC(2026, 7, 5, toHour)),
});

/** An all-day event over a UTC date range, end EXCLUSIVE-at-midnight the way an API sends it. */
const span = (id: string, fromDay: number, toDayExclusive: number): CalendarEvent => ({
  id,
  title: id,
  start: new Date(Date.UTC(2026, 7, fromDay)),
  end: new Date(Date.UTC(2026, 7, toDayExclusive)),
  allDay: true,
});

/** A reversed COPY — the determinism tests re-run the same input in the other order. */
const reversed = <T>(items: readonly T[]): T[] => items.map((_, i) => items[items.length - 1 - i]!);

/** One week row, for the lane tests. Hoisted out of the describe so it closes over nothing local. */
const weekRow = (focused: string, cfg: CalendarConfig) => [weekDays(new Date(focused), cfg)];

afterEach(() => {
  resetHoursWarnings();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/*  packOverlaps                                                              */
/* -------------------------------------------------------------------------- */

describe("packOverlaps", () => {
  it("two fully overlapping events split the width into 2 columns", () => {
    const packed = packOverlaps([at("a", 9, 11), at("b", 9, 11)], config(), "2026-08-05");
    expect(packed).toHaveLength(2);
    expect(packed.map((p) => p.columns)).toEqual([2, 2]);
    // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` needs ES2023; the lib target is ES2021
    expect(packed.map((p) => p.column).sort((a, b) => a - b)).toEqual([0, 1]);
  });

  it("touching events (a.end === b.start) get ONE column, not 2 — back-to-back is not overlapping", () => {
    const packed = packOverlaps([at("a", 9, 10), at("b", 10, 11)], config(), "2026-08-05");
    expect(packed.map((p) => p.columns)).toEqual([1, 1]);
    expect(packed.map((p) => p.column)).toEqual([0, 0]);
  });

  it("a run of back-to-back meetings all render full width", () => {
    const packed = packOverlaps([at("a", 9, 10), at("b", 10, 11), at("c", 11, 12), at("d", 12, 13)], config(), "2026-08-05");
    expect(packed.every((p) => p.columns === 1)).toBe(true);
  });

  it("splits into separate clusters when a gap breaks the chain", () => {
    // a+b overlap (2 wide); c is alone afterwards and must NOT inherit their width.
    const packed = packOverlaps([at("a", 9, 11), at("b", 10, 12), at("c", 14, 15)], config(), "2026-08-05");
    const byId = new Map(packed.map((p) => [p.event.id, p]));
    expect(byId.get("a")?.columns).toBe(2);
    expect(byId.get("b")?.columns).toBe(2);
    expect(byId.get("c")?.columns).toBe(1);
  });

  it("three staggered events reuse a freed column instead of growing the cluster", () => {
    // a 9–10, b 9:30–11, c 10–10:30 → c can reuse a's column, so the cluster is 2 wide, not 3.
    const events: CalendarEvent[] = [
      { id: "a", title: "a", start: new Date(Date.UTC(2026, 7, 5, 9)), end: new Date(Date.UTC(2026, 7, 5, 10)) },
      { id: "b", title: "b", start: new Date(Date.UTC(2026, 7, 5, 9, 30)), end: new Date(Date.UTC(2026, 7, 5, 11)) },
      { id: "c", title: "c", start: new Date(Date.UTC(2026, 7, 5, 10)), end: new Date(Date.UTC(2026, 7, 5, 10, 30)) },
    ];
    const packed = packOverlaps(events, config(), "2026-08-05");
    const byId = new Map(packed.map((p) => [p.event.id, p]));
    expect(byId.get("a")?.columns).toBe(2);
    expect(byId.get("c")?.column).toBe(byId.get("a")?.column);
  });

  it("is STABLE across a re-sorted input — the (start, end, id) tie-break is load-bearing", () => {
    const events = [at("a", 9, 11), at("b", 9, 11), at("c", 9, 11)];
    const forwards = packOverlaps(events, config(), "2026-08-05");
    const backwards = packOverlaps(reversed(events), config(), "2026-08-05");
    // A re-fetch that returns the same events in another order must not reshuffle the layout.
    expect(backwards.map((p) => [p.event.id, p.column, p.columns])).toEqual(forwards.map((p) => [p.event.id, p.column, p.columns]));
  });

  it("excludes all-day events — those belong to the lane row", () => {
    const packed = packOverlaps([at("timed", 9, 10), span("allday", 5, 6)], config(), "2026-08-05");
    expect(packed.map((p) => p.event.id)).toEqual(["timed"]);
  });

  it("clamps a partly-visible event into the window and DROPS a fully-invisible one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const cfg = config({ hours: [8, 18] });
      const packed = packOverlaps([at("early", 6, 7), at("spills", 7, 9)], cfg, "2026-08-05");
      // `early` is entirely before the window → not rendered at all.
      expect(packed.map((p) => p.event.id)).toEqual(["spills"]);
      // `spills` is clipped to the window's start rather than drawn with a negative offset.
      expect(packed[0]?.startMinutes).toBe(0);
      expect(packed[0]?.endMinutes).toBe(60);
      // Both warned about — a clamp that hid them is the failure mode this exists to prevent.
      expect(warn).toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });

  it("positions in minutes relative to the window start, not to midnight", () => {
    const packed = packOverlaps([at("a", 9, 10)], config({ hours: [8, 18] }), "2026-08-05");
    expect(packed[0]?.startMinutes).toBe(60);
    expect(packed[0]?.endMinutes).toBe(120);
  });

  it("reads the CONFIGURED zone", () => {
    // 2026-08-05T17:00Z is 00:00 Aug 6 in Bangkok, so it sits at minute 0 there.
    const packed = packOverlaps([at("a", 17, 18)], config({ timeZone: "Asia/Bangkok" }), "2026-08-06");
    expect(packed[0]?.startMinutes).toBe(0);
  });
});

/* -------------------------------------------------------------------------- */
/*  laneMultiDay                                                              */
/* -------------------------------------------------------------------------- */

describe("laneMultiDay", () => {
  it("a single-day all-day event is ONE segment, spanning 1, with both ends real", () => {
    const cfg = config();
    const { segments } = laneMultiDay([span("a", 5, 6)], weekRow("2026-08-05T12:00:00Z", cfg), cfg);
    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({ span: 1, lane: 0, isStart: true, isEnd: true });
    // The Monday-start week (Aug 3–9) puts Aug 5 at index 2.
    expect(segments[0]?.dayIndex).toBe(2);
  });

  it("an all-day event ending at midnight covers the day BEFORE — not one day too wide", () => {
    const cfg = config();
    // Aug 5 → Aug 6 exclusive is a ONE-day event, as every API sends it.
    const { segments } = laneMultiDay([span("a", 5, 6)], weekRow("2026-08-05T12:00:00Z", cfg), cfg);
    expect(segments[0]?.span).toBe(1);
    // Three days: Aug 5, 6, 7.
    const three = laneMultiDay([span("b", 5, 8)], weekRow("2026-08-05T12:00:00Z", cfg), cfg);
    expect(three.segments[0]?.span).toBe(3);
  });

  it("a Tue → next Mon event yields exactly TWO segments with the right isStart/isEnd", () => {
    const cfg = config();
    // Aug 4 (Tue) → Aug 11 (Mon), end-exclusive Aug 11 means it covers through Aug 10.
    const rows = [weekDays(new Date("2026-08-05T12:00:00Z"), cfg), weekDays(new Date("2026-08-12T12:00:00Z"), cfg)];
    const { segments } = laneMultiDay([span("trip", 4, 11)], rows, cfg);
    expect(segments).toHaveLength(2);
    const [first, second] = segments;
    // Week 1 (Aug 3–9): starts at index 1 (Aug 4), runs to the row end → 6 days, real start, cut end.
    expect(first).toMatchObject({ dayIndex: 1, span: 6, isStart: true, isEnd: false });
    // Week 2 (Aug 10–16): begins at the row edge, ends Aug 10 → 1 day, cut start, real end.
    expect(second).toMatchObject({ dayIndex: 0, span: 1, isStart: false, isEnd: true });
  });

  it("spans a MONTH boundary in month view", () => {
    const cfg = config();
    // Aug 30 → Sep 3 (exclusive) crosses into September and across a week row.
    const rows = monthGrid(new Date("2026-08-15T12:00:00Z"), cfg);
    const { segments } = laneMultiDay([span("trip", 30, 34)], rows, cfg); // Aug 30 → Sep 2 inclusive
    const total = segments.reduce((sum, s) => sum + s.span, 0);
    expect(segments.length).toBeGreaterThanOrEqual(1);
    expect(total).toBe(4); // Aug 30, 31, Sep 1, 2
    expect(segments[0]?.isStart).toBe(true);
    expect(segments.at(-1)?.isEnd).toBe(true);
  });

  it("assigns lanes so overlapping bars stack, and reuses a freed lane", () => {
    const cfg = config();
    const rows = weekRow("2026-08-05T12:00:00Z", cfg);
    // a: Aug 2–4, b: Aug 3–5, c: Aug 6–7 (after a ends, so it can take lane 0 again).
    const { segments, maxLane } = laneMultiDay([span("a", 2, 5), span("b", 3, 6), span("c", 6, 8)], rows, cfg);
    const byId = new Map(segments.map((s) => [s.event.id, s]));
    expect(byId.get("a")?.lane).toBe(0);
    expect(byId.get("b")?.lane).toBe(1);
    expect(byId.get("c")?.lane).toBe(0);
    expect(maxLane).toBe(1);
  });

  it("past the lane budget, segments go to `overflow` per DAY, with the events in `hidden`", () => {
    const cfg = config();
    const rows = weekRow("2026-08-05T12:00:00Z", cfg);
    // Four bars all covering Aug 3–4, budget 3 → the fourth overflows on both days it covers.
    const events = [span("a", 3, 5), span("b", 3, 5), span("c", 3, 5), span("d", 3, 5)];
    const { segments, overflow, hidden, maxLane } = laneMultiDay(events, rows, cfg, 3);
    expect(segments).toHaveLength(3);
    expect(maxLane).toBe(2);
    expect(overflow.get("2026-08-03")).toBe(1);
    expect(overflow.get("2026-08-04")).toBe(1);
    expect(hidden.get("2026-08-03")?.map((e) => e.id)).toEqual(["d"]);
    // Days the hidden bar never covered carry no count at all.
    expect(overflow.get("2026-08-05")).toBeUndefined();
  });

  it("counts overflow per day, so a long hidden bar shows on every cell it would have covered", () => {
    const cfg = config();
    const rows = weekRow("2026-08-05T12:00:00Z", cfg);
    const events = [span("a", 2, 9), span("b", 2, 9), span("hidden", 3, 6)];
    const { overflow } = laneMultiDay(events, rows, cfg, 2);
    expect(overflow.get("2026-08-03")).toBe(1);
    expect(overflow.get("2026-08-04")).toBe(1);
    expect(overflow.get("2026-08-05")).toBe(1);
    expect(overflow.get("2026-08-06")).toBeUndefined();
  });

  it("includes a TIMED event that crosses a day boundary, and excludes one that does not", () => {
    const cfg = config();
    const rows = weekRow("2026-08-05T12:00:00Z", cfg);
    const overnight: CalendarEvent = {
      id: "overnight",
      title: "overnight",
      start: new Date(Date.UTC(2026, 7, 5, 22)),
      end: new Date(Date.UTC(2026, 7, 6, 2)),
    };
    const { segments } = laneMultiDay([overnight, at("sameday", 9, 10)], rows, cfg);
    expect(segments.map((s) => s.event.id)).toEqual(["overnight"]);
    expect(segments[0]?.span).toBe(2);
  });

  it("is deterministic across a re-sorted input", () => {
    const cfg = config();
    const rows = weekRow("2026-08-05T12:00:00Z", cfg);
    const events = [span("a", 3, 6), span("b", 3, 6), span("c", 3, 6)];
    const forwards = laneMultiDay(events, rows, cfg);
    const backwards = laneMultiDay(reversed(events), rows, cfg);
    expect(backwards.segments.map((s) => [s.event.id, s.lane])).toEqual(forwards.segments.map((s) => [s.event.id, s.lane]));
  });

  it("returns maxLane -1 when there is nothing to lane", () => {
    const cfg = config();
    const { segments, maxLane } = laneMultiDay([at("timed", 9, 10)], weekRow("2026-08-05T12:00:00Z", cfg), cfg);
    expect(segments).toHaveLength(0);
    expect(maxLane).toBe(-1);
  });

  it("survives a zero-length or inverted event by treating it as its start day", () => {
    const cfg = config();
    const rows = weekRow("2026-08-05T12:00:00Z", cfg);
    const broken: CalendarEvent = { id: "broken", title: "broken", start: new Date(Date.UTC(2026, 7, 5)), end: new Date(Date.UTC(2026, 7, 3)), allDay: true };
    const { segments } = laneMultiDay([broken], rows, cfg);
    // Data arrives from an API too, so an inverted range must not vanish from the grid entirely.
    expect(segments).toHaveLength(1);
    expect(segments[0]?.span).toBe(1);
  });
});

/* -------------------------------------------------------------------------- */
/*  groupByDay                                                                */
/* -------------------------------------------------------------------------- */

describe("groupByDay", () => {
  it("buckets by the CONFIGURED zone, not the runtime's", () => {
    // 17:00Z on Aug 5 is Aug 6 in Bangkok. The two zones must put it in different buckets.
    const event = at("late", 17, 18);
    const utcCfg = config();
    const bkkCfg = config({ timeZone: "Asia/Bangkok" });

    const utcDays = weekDays(new Date("2026-08-05T12:00:00Z"), utcCfg);
    const inUtc = groupByDay([event], utcDays, utcCfg);
    expect(inUtc.find((g) => g.key === "2026-08-05")?.events.map((e) => e.id)).toEqual(["late"]);

    const bkkDays = weekDays(new Date("2026-08-06T00:00:00Z"), bkkCfg);
    const inBkk = groupByDay([event], bkkDays, bkkCfg);
    expect(inBkk.find((g) => g.key === "2026-08-06")?.events.map((e) => e.id)).toEqual(["late"]);
    expect(inBkk.find((g) => g.key === "2026-08-05")?.events).toEqual([]);
  });

  it("returns a group per day, in day order, empty ones included", () => {
    const cfg = config();
    const days = weekDays(new Date("2026-08-05T12:00:00Z"), cfg);
    const groups = groupByDay([at("a", 9, 10)], days, cfg);
    expect(groups).toHaveLength(7);
    expect(groups.map((g) => g.key)).toEqual(days.map((d) => d.key));
    expect(groups.filter((g) => g.events.length > 0)).toHaveLength(1);
  });

  it("orders a day's events by start, then end, then id", () => {
    const cfg = config();
    const days = weekDays(new Date("2026-08-05T12:00:00Z"), cfg);
    const groups = groupByDay([at("late", 14, 15), at("early", 9, 10), at("mid", 11, 12)], days, cfg);
    const day = groups.find((g) => g.key === "2026-08-05");
    expect(day?.events.map((e) => e.id)).toEqual(["early", "mid", "late"]);
  });

  it("includes all-day events — the agenda lists everything on the day", () => {
    const cfg = config();
    const days = weekDays(new Date("2026-08-05T12:00:00Z"), cfg);
    const groups = groupByDay([span("holiday", 5, 6), at("meeting", 9, 10)], days, cfg);
    const day = groups.find((g) => g.key === "2026-08-05");
    // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` needs ES2023; the lib target is ES2021
    expect(day?.events.map((e) => e.id).sort((a, b) => a.localeCompare(b))).toEqual(["holiday", "meeting"]);
  });
});
