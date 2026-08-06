import { describe, it, expect } from "vitest";

import { isWireDate, parseEvent, serializeEvent } from "./serialize";

import type { CalendarEvent } from "./types";

/* ────────────────────────────────────────────────────────────────────────────
 * The whole point of this file: it is run under TWO zones — `TZ=Asia/Bangkok`
 * (+07) and `TZ=Pacific/Honolulu` (−10) — because a naive all-day serializer
 * fails in exactly one direction and passes in whichever one the author lives
 * in. See `src/components/calendar/serialize.ts`.
 * ──────────────────────────────────────────────────────────────────────────── */

const timed = (start: string, end: string): CalendarEvent => ({ id: "t", title: "Timed", start: new Date(start), end: new Date(end) });

const allDay = (start: Date, end: Date): CalendarEvent => ({ id: "a", title: "All day", start, end, allDay: true });

describe("serializeEvent — timed events are INSTANTS", () => {
  it("serializes to toISOString()", () => {
    const event = timed("2026-08-05T09:30:00Z", "2026-08-05T10:30:00Z");
    expect(serializeEvent(event)).toEqual({ start: "2026-08-05T09:30:00.000Z", end: "2026-08-05T10:30:00.000Z" });
  });

  it("round-trips to the SAME instant", () => {
    const event = timed("2026-08-05T09:30:00Z", "2026-08-05T10:30:00Z");
    const back = parseEvent(serializeEvent(event));
    expect(back.start.getTime()).toBe(event.start.getTime());
    expect(back.end.getTime()).toBe(event.end.getTime());
  });

  it("round-trips across a day boundary in the runtime zone", () => {
    // 17:00Z is the next local day in Bangkok and the same one in Honolulu — the instant must survive
    // either way.
    const event = timed("2026-08-05T17:00:00Z", "2026-08-05T18:00:00Z");
    const back = parseEvent(serializeEvent(event));
    expect(back.start.toISOString()).toBe("2026-08-05T17:00:00.000Z");
  });
});

describe("serializeEvent — all-day events are DATES", () => {
  it('serializes Aug 5 as "2026-08-05", NEVER as an instant', () => {
    const event = allDay(new Date(2026, 7, 5), new Date(2026, 7, 6));
    expect(serializeEvent(event)).toEqual({ start: "2026-08-05", end: "2026-08-06" });
    // The failure this exists to prevent: `toISOString()` on local midnight is the PREVIOUS day in
    // any zone east of UTC.
    expect(serializeEvent(event).start).not.toBe("2026-08-04T17:00:00.000Z");
    expect(serializeEvent(event).start).not.toContain("T");
  });

  it("round-trips back to the same local calendar DAY, not to a UTC instant", () => {
    const event = allDay(new Date(2026, 7, 5), new Date(2026, 7, 8));
    const back = parseEvent(serializeEvent(event));
    expect([back.start.getFullYear(), back.start.getMonth(), back.start.getDate()]).toEqual([2026, 7, 5]);
    expect([back.end.getFullYear(), back.end.getMonth(), back.end.getDate()]).toEqual([2026, 7, 8]);
    // And it is genuinely local midnight, not 07:00 or 14:00-the-day-before.
    expect(back.start.getHours()).toBe(0);
    expect(back.start.getMinutes()).toBe(0);
  });

  it("survives a serialize → parse → serialize cycle unchanged (the idempotence a sync loop needs)", () => {
    const event = allDay(new Date(2026, 0, 1), new Date(2026, 11, 31));
    const once = serializeEvent(event);
    const twice = serializeEvent({ ...event, ...parseEvent(once) });
    expect(twice).toEqual(once);
  });

  it("a whole-year all-day event keeps both ends on the right date", () => {
    // Jan 1 and Dec 31 are the two dates a UTC-slicing bug shifts most visibly (into the neighbouring
    // YEAR), so they are asserted explicitly.
    const event = allDay(new Date(2026, 0, 1), new Date(2026, 11, 31));
    expect(serializeEvent(event)).toEqual({ start: "2026-01-01", end: "2026-12-31" });
  });
});

describe("parseEvent", () => {
  it("parses a date-only string as LOCAL midnight — not UTC midnight", () => {
    // `new Date("2026-08-05")` is UTC midnight per spec, which is a different DAY in most of the
    // world. This is the one thing the parser must not delegate.
    const { start } = parseEvent({ start: "2026-08-05", end: "2026-08-06" });
    expect(start.getHours()).toBe(0);
    expect([start.getFullYear(), start.getMonth(), start.getDate()]).toEqual([2026, 7, 5]);
  });

  it("parses an instant string untouched", () => {
    const { start } = parseEvent({ start: "2026-08-05T09:30:00.000Z", end: "2026-08-05T10:30:00.000Z" });
    expect(start.toISOString()).toBe("2026-08-05T09:30:00.000Z");
  });

  it("handles a mixed pair (an all-day start with an instant end) without crossing the semantics", () => {
    const { start, end } = parseEvent({ start: "2026-08-05", end: "2026-08-05T23:59:00.000Z" });
    expect(start.getHours()).toBe(0);
    expect(end.toISOString()).toBe("2026-08-05T23:59:00.000Z");
  });
});

describe("isWireDate", () => {
  it("recognises date-only strings and rejects instants", () => {
    expect(isWireDate("2026-08-05")).toBe(true);
    expect(isWireDate("2026-08-05T00:00:00.000Z")).toBe(false);
    expect(isWireDate("2026-8-5")).toBe(false);
    expect(isWireDate("")).toBe(false);
  });
});
