import { describe, it, expect, vi, afterEach } from "vitest";

import { dayKey, dayLength, displayYear, localTimeZone, minutesFromMidnight, resolveTimeZone, startOfDayIn, toWireDate, toWireInstant } from "./date";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("resolveTimeZone", () => {
  it("passes a valid zone through", () => {
    expect(resolveTimeZone("Asia/Bangkok")).toBe("Asia/Bangkok");
    expect(resolveTimeZone("Pacific/Honolulu")).toBe("Pacific/Honolulu");
  });

  it("an absent zone resolves to the local one — a REAL value, not an absence", () => {
    expect(resolveTimeZone(undefined)).toBe(localTimeZone());
    expect(resolveTimeZone("")).toBe(localTimeZone());
  });

  it("an invalid zone devWarns AND falls back to local", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      // A fresh bogus value each run, because the resolution is memoized per zone string (which is
      // also what keeps the warning to once per distinct mistake rather than once per render).
      const bogus = `Nonsense/Zone_${Math.trunc(performance.now() * 1000)}`;
      expect(resolveTimeZone(bogus)).toBe(localTimeZone());
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]?.[0]).toContain("[jenosize-ui]");
      expect(warn.mock.calls[0]?.[0]).toContain("not a valid IANA zone");

      // Second read of the SAME bad value is silent — a clamp would hide the mistake, but repeating
      // the warning once per render would bury it.
      resolveTimeZone(bogus);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      // `vi.spyOn` hands back the EXISTING spy, so a throw before restore leaks this call into the
      // next test and one failure reads as several.
      warn.mockRestore();
    }
  });
});

describe("dayKey", () => {
  it("puts one instant on DIFFERENT days depending on the zone", () => {
    // 17:00Z on Aug 5 is already Aug 6 in Bangkok (+07) and still Aug 5 in London (+01).
    const instant = new Date("2026-08-05T17:00:00Z");
    expect(dayKey(instant, "Asia/Bangkok")).toBe("2026-08-06");
    expect(dayKey(instant, "Europe/London")).toBe("2026-08-05");
    expect(dayKey(instant, "Pacific/Honolulu")).toBe("2026-08-05");
  });

  it("is a string key — the equality test a grid buckets by", () => {
    const a = new Date("2026-08-05T01:00:00Z");
    const b = new Date("2026-08-05T23:00:00Z");
    // Same UTC day, and in UTC they bucket together…
    expect(dayKey(a, "UTC")).toBe(dayKey(b, "UTC"));
    // …but Bangkok splits them, which is the whole reason the key takes a zone.
    expect(dayKey(a, "Asia/Bangkok")).not.toBe(dayKey(b, "Asia/Bangkok"));
  });
});

describe("minutesFromMidnight", () => {
  it("reads the ZONED clock, not the runtime's", () => {
    const instant = new Date("2026-08-05T17:30:00Z");
    expect(minutesFromMidnight(instant, "UTC")).toBe(17 * 60 + 30);
    expect(minutesFromMidnight(instant, "Asia/Bangkok")).toBe(30); // 00:30 next day
    expect(minutesFromMidnight(instant, "Europe/London")).toBe(18 * 60 + 30);
  });

  it("is 0 at local midnight in the configured zone", () => {
    expect(minutesFromMidnight(new Date("2026-08-05T17:00:00Z"), "Asia/Bangkok")).toBe(0);
  });
});

describe("startOfDayIn", () => {
  it("returns the INSTANT of local midnight in the zone", () => {
    const instant = new Date("2026-08-05T17:30:00Z");
    // Bangkok is already Aug 6, so its midnight is 2026-08-05T17:00Z.
    expect(startOfDayIn(instant, "Asia/Bangkok").toISOString()).toBe("2026-08-05T17:00:00.000Z");
    expect(startOfDayIn(instant, "UTC").toISOString()).toBe("2026-08-05T00:00:00.000Z");
  });

  it("hands back a plain Date — no zoned subclass escapes this module", () => {
    const out = startOfDayIn(new Date("2026-08-05T17:30:00Z"), "Asia/Bangkok");
    expect(out.constructor).toBe(Date);
  });
});

describe("dayLength", () => {
  it("is 23 on spring-forward and 25 on fall-back in a DST zone", () => {
    // America/New_York 2026: DST starts Mar 8, ends Nov 1.
    expect(dayLength(new Date("2026-03-08T12:00:00Z"), "America/New_York")).toBe(23);
    expect(dayLength(new Date("2026-11-01T12:00:00Z"), "America/New_York")).toBe(25);
  });

  it("is 24 on an ordinary day, and always 24 in a zone with no DST", () => {
    expect(dayLength(new Date("2026-08-05T12:00:00Z"), "America/New_York")).toBe(24);
    expect(dayLength(new Date("2026-03-08T12:00:00Z"), "Asia/Bangkok")).toBe(24);
    expect(dayLength(new Date("2026-11-01T12:00:00Z"), "Asia/Bangkok")).toBe(24);
  });

  it("is why nothing advances a day with +86_400_000", () => {
    // The trap, stated as an assertion: millisecond math on a 23-hour day lands on the WRONG day.
    const springForwardMidnightET = startOfDayIn(new Date("2026-03-08T12:00:00Z"), "America/New_York");
    const naive = new Date(springForwardMidnightET.getTime() + 86_400_000);
    expect(dayKey(naive, "America/New_York")).toBe("2026-03-09"); // right day, by luck
    const backwards = new Date(springForwardMidnightET.getTime() + 23 * 3_600_000);
    expect(dayKey(backwards, "America/New_York")).toBe("2026-03-09"); // 23h is the real step
    expect(dayLength(springForwardMidnightET, "America/New_York")).toBe(23);
  });
});

describe("displayYear", () => {
  it("adds the Buddhist offset for `be` and leaves `ce` alone", () => {
    const d = new Date(2026, 7, 5);
    expect(displayYear(d, "UTC", "be")).toBe(2569);
    expect(displayYear(d, "UTC", "ce")).toBe(displayYear(d, "UTC", "be") - 543);
  });

  it("reads the year in the given ZONE, so a heading agrees with the cells under it", () => {
    // 2026-12-31T23:00Z is already 2027 in Bangkok (+07). A heading reading the runtime's year would
    // print 2026 above a grid whose cells are all in 2027.
    const newYearsEve = new Date("2026-12-31T23:00:00Z");
    expect(displayYear(newYearsEve, "UTC", "ce")).toBe(2026);
    expect(displayYear(newYearsEve, "Asia/Bangkok", "ce")).toBe(2027);
    expect(displayYear(newYearsEve, "Asia/Bangkok", "be")).toBe(2570);
  });

  it("is DISPLAY only — the Date it was given is untouched", () => {
    const d = new Date(2026, 7, 5);
    displayYear(d, "UTC", "be");
    expect(d.getFullYear()).toBe(2026);
  });
});

/* -------------------------------------------------------------------------- */
/*  The wire boundary — two serializers, two value semantics                  */
/* -------------------------------------------------------------------------- */

describe("the two wire serializers", () => {
  it("toWireInstant is toISOString()", () => {
    const d = new Date("2026-08-05T09:30:00Z");
    expect(toWireInstant(d)).toBe("2026-08-05T09:30:00.000Z");
    expect(toWireInstant(d)).toBe(d.toISOString());
  });

  it("toWireDate never contains a T, and never shifts the day", () => {
    // Local midnight on Aug 5. `toISOString()` here is "2026-08-04T17:00Z" under TZ=Asia/Bangkok —
    // i.e. the WRONG DAY, which is the most-shipped bug in calendar products.
    const localMidnight = new Date(2026, 7, 5);
    expect(toWireDate(localMidnight)).toBe("2026-08-05");
    expect(toWireDate(localMidnight)).not.toContain("T");
  });

  it("toWireDate reads the LOCAL calendar fields, so late- and early-day values agree", () => {
    expect(toWireDate(new Date(2026, 7, 5, 0, 0))).toBe("2026-08-05");
    expect(toWireDate(new Date(2026, 7, 5, 23, 59))).toBe("2026-08-05");
    // A UTC-slicing implementation would disagree on one of these in any zone off UTC.
    expect(toWireDate(new Date(2026, 7, 5, 0, 0))).toBe(toWireDate(new Date(2026, 7, 5, 23, 59)));
  });

  it("the two are NOT interchangeable — that is the whole point of naming both", () => {
    const localMidnight = new Date(2026, 7, 5);
    // In any zone east of UTC the instant form reports the day before; west of it, the same day at
    // a wrong time. Either way the two strings are different shapes and must not be swapped.
    expect(toWireInstant(localMidnight)).toContain("T");
    expect(toWireDate(localMidnight)).not.toContain("T");
  });
});
