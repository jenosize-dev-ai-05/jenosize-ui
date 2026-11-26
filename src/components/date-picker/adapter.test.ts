import { enUS, th } from "date-fns/locale";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  defaultDisplayFormat,
  displayFormatHasTime,
  eraFormatters,
  eraLabels,
  formatDateValue,
  fromDateInputValue,
  fromRdpRange,
  hasTimeSegments,
  toCalendarDate,
  toDateInputBound,
  toDateInputValue,
  toFormValue,
  toRdpRange,
  warnFormatMismatch,
} from "./adapter";
import { DATE_PRESETS, resolvePreset } from "./presets";

/* ────────────────────────────────────────────────────────────────────────────────────────────────
 * Why this file exists at all: `toISOString()` on a local-midnight `Date` is the PREVIOUS day in
 * every zone east of UTC, so a naive serializer shows Aug 4 for a value the grid highlights as
 * Aug 5. The assertions below are built from LOCAL parts, so they hold under `TZ=Asia/Bangkok` (+07)
 * and `TZ=Pacific/Honolulu` (−10) alike — and each one also asserts the UTC-shifted string it must
 * NOT be, so a regression to `toISOString()` fails in either direction rather than in whichever one
 * the author happens to live in.
 * ──────────────────────────────────────────────────────────────────────────────────────────────── */

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const AUG5 = new Date(2026, 7, 5);

/** Resolve a preset by its label — hoisted, so the fake-timer tests read as one line each. */
const at = (label: string) => resolvePreset(DATE_PRESETS.find((p) => p.label === label)!);

describe("toDateInputValue — local midnight, never toISOString()", () => {
  it('serializes Aug 5 as "2026-08-05"', () => {
    expect(toDateInputValue(AUG5, false)).toBe("2026-08-05");
  });

  it("is not the UTC-shifted string, in whichever direction this runtime's zone shifts", () => {
    const value = toDateInputValue(AUG5, false);
    expect(value).not.toContain("T");
    expect(value).not.toBe("2026-08-04T17:00:00.000Z");
    // The mechanism, asserted rather than described: the naive form only AGREES at UTC±0.
    const naive = AUG5.toISOString().slice(0, 10);
    if (AUG5.getTimezoneOffset() !== 0) expect(naive).not.toBe(value);
  });

  it("Jan 1 and Dec 31 keep their YEAR — the two dates a UTC slice moves most visibly", () => {
    expect(toDateInputValue(new Date(2026, 0, 1), false)).toBe("2026-01-01");
    expect(toDateInputValue(new Date(2026, 11, 31), false)).toBe("2026-12-31");
  });

  it("appends the clock when the field has time segments", () => {
    expect(toDateInputValue(new Date(2026, 7, 5, 14, 30), true)).toBe("2026-08-05T14:30");
  });

  it("passes null through, and rejects an Invalid Date", () => {
    expect(toDateInputValue(null, false)).toBeNull();
    expect(toDateInputValue(new Date("nope"), false)).toBeNull();
  });
});

describe("fromDateInputValue", () => {
  it("round-trips a date at day granularity", () => {
    const back = fromDateInputValue(toDateInputValue(AUG5, false));
    expect([back?.getFullYear(), back?.getMonth(), back?.getDate()]).toEqual([2026, 7, 5]);
    expect(back?.getHours()).toBe(0);
  });

  it("round-trips a datetime", () => {
    const source = new Date(2026, 7, 5, 14, 30);
    const back = fromDateInputValue(toDateInputValue(source, true));
    expect(back?.getTime()).toBe(source.getTime());
  });

  it("parses a date-only string as LOCAL midnight — not UTC midnight", () => {
    // `new Date("2026-08-05")` is UTC midnight per spec, which is a different DAY in most of the
    // world. This is the one thing the parser must not delegate.
    const parsed = fromDateInputValue("2026-08-05");
    expect(parsed?.getHours()).toBe(0);
    expect([parsed?.getFullYear(), parsed?.getMonth(), parsed?.getDate()]).toEqual([2026, 7, 5]);
  });

  it("is null for nothing, for an incomplete field, and for junk", () => {
    expect(fromDateInputValue(null)).toBeNull();
    expect(fromDateInputValue("")).toBeNull();
    // A time-only value has no date — DateInput emits this shape for `format="HH:mm"`.
    expect(fromDateInputValue("14:30")).toBeNull();
    expect(fromDateInputValue("not-a-date")).toBeNull();
  });

  it("is null for a day the calendar does not have — never rolled into the next month", () => {
    // `new Date(2027, 1, 29)` is a VALID Mar 1, so `isValid` alone let these through.
    expect(fromDateInputValue("2027-02-29")).toBeNull();
    expect(fromDateInputValue("2026-04-31")).toBeNull();
    expect(fromDateInputValue("2026-13-01")).toBeNull();
    const leap = fromDateInputValue("2028-02-29");
    expect([leap?.getFullYear(), leap?.getMonth(), leap?.getDate()]).toEqual([2028, 1, 29]);
  });

  it("keeps a year below 100 as written — not 1900 + it", () => {
    // The constructor maps 0–99 to 1900–1999: `0002-02-29` became 1902-03-01, which is how a
    // half-typed year turned a typed Feb 29 into Mar 1 inside DatePicker.
    const d = fromDateInputValue("0002-06-15");
    expect([d?.getFullYear(), d?.getMonth(), d?.getDate()]).toEqual([2, 5, 15]);
    expect(fromDateInputValue("0002-02-29")).toBeNull();
  });
});

describe("toDateInputBound / toFormValue", () => {
  it("bounds cross the boundary as local ISO dates", () => {
    expect(toDateInputBound(AUG5)).toBe("2026-08-05");
    expect(toDateInputBound(undefined)).toBeUndefined();
  });

  it("the hidden form value is local-midnight ISO, and empty for no value", () => {
    expect(toFormValue(AUG5, false)).toBe("2026-08-05");
    expect(toFormValue(new Date(2026, 7, 5, 9, 15), true)).toBe("2026-08-05T09:15");
    expect(toFormValue(null, false)).toBe("");
  });
});

describe("toRdpRange / fromRdpRange", () => {
  const start = new Date(2026, 7, 5);
  const end = new Date(2026, 7, 9);

  it("round-trips a full range, renaming start/end ⇄ from/to", () => {
    const rdp = toRdpRange({ start, end });
    expect(rdp).toEqual({ from: start, to: end });
    expect(fromRdpRange(rdp)).toEqual({ start, end });
  });

  it("round-trips a HALF-OPEN range (the state after the first click)", () => {
    const rdp = toRdpRange({ start, end: null });
    expect(rdp).toEqual({ from: start, to: undefined });
    expect(fromRdpRange(rdp)).toEqual({ start, end: null });
  });

  it("maps all-null ⇄ undefined in both directions", () => {
    expect(toRdpRange({ start: null, end: null })).toBeUndefined();
    expect(toRdpRange(null)).toBeUndefined();
    expect(fromRdpRange(undefined)).toEqual({ start: null, end: null });
  });

  it("fromRdpRange is TOTAL — it never hands back null", () => {
    expect(fromRdpRange({})).toEqual({ start: null, end: null });
    expect(fromRdpRange({ from: start })).toEqual({ start, end: null });
  });
});

describe("era — display only", () => {
  it("formatCaption prints the Buddhist year (2026 → 2569)", () => {
    const formatters = eraFormatters("be", enUS);
    expect(formatters?.formatCaption(new Date(2026, 7, 1))).toBe("August 2569");
  });

  it("formatYearDropdown reads the year off rdp's Date and shifts it", () => {
    expect(eraFormatters("be", enUS)?.formatYearDropdown(new Date(2026, 0, 1))).toBe("2569");
  });

  it("installs NOTHING for ce — rdp's own locale-aware defaults run", () => {
    expect(eraFormatters("ce", enUS)).toBeUndefined();
    expect(eraLabels("ce", enUS)).toBeUndefined();
  });

  it("the accessible day name carries the same year the caption prints", () => {
    // The failure this prevents: a caption reading พ.ศ. while the screen reader reads ค.ศ. — the two
    // disagreeing about the same cell, which is worse than either alone.
    expect(eraLabels("be", enUS)?.labelDayButton(new Date(2026, 7, 5))).toContain("2569");
    expect(eraLabels("be", enUS)?.labelGrid(new Date(2026, 7, 1))).toContain("2569");
  });

  it("respects the locale while shifting the year", () => {
    expect(eraFormatters("be", th)?.formatCaption(new Date(2026, 7, 1))).toBe("สิงหาคม 2569");
  });
});

describe("formatDateValue — the trigger label", () => {
  it("formats CE with the caller's pattern and locale", () => {
    expect(formatDateValue(AUG5, "MMM d, yyyy", enUS, "ce")).toBe("Aug 5, 2026");
  });

  it("shifts only the YEAR under be, leaving month and day alone", () => {
    expect(formatDateValue(AUG5, "MMM d, yyyy", enUS, "be")).toBe("Aug 5, 2569");
  });

  it("keeps Feb 29 on Feb 29 — the reason the PATTERN is shifted and the date is not", () => {
    // Shifting the Date instead would land on 2567, which is not a leap year, so the setter rolls the
    // day to Mar 1 and the trigger prints a date the user never picked. Passing all three parts to
    // `setFullYear` does not save it either — Feb 29 is out of range in the target year regardless.
    expect(formatDateValue(new Date(2024, 1, 29), "MMM d, yyyy", enUS, "be")).toBe("Feb 29, 2567");
  });

  it("shifts a 2-digit year token to the BE 2-digit year", () => {
    expect(formatDateValue(AUG5, "dd/MM/yy", enUS, "be")).toBe("05/08/69");
  });

  it("leaves a `y` inside a QUOTED literal alone", () => {
    expect(formatDateValue(AUG5, "d MMM yyyy 'yesterday'", enUS, "be")).toBe("5 Aug 2569 yesterday");
  });
});

describe("hasTimeSegments / defaultDisplayFormat", () => {
  it("agrees with parseFormat across the whole segment vocabulary", () => {
    expect(hasTimeSegments("MM/dd/yyyy")).toBe(false);
    expect(hasTimeSegments("dd/MM/yyyy")).toBe(false);
    expect(hasTimeSegments("yyyy-MM-dd")).toBe(false);
    expect(hasTimeSegments("dd/MM/yyyy HH:mm")).toBe(true);
    expect(hasTimeSegments("yyyy-MM-dd HH:mm:ss")).toBe(true);
    expect(hasTimeSegments("hh:mm a")).toBe(true);
    expect(hasTimeSegments("HH:mm")).toBe(true);
  });

  it("an UNPARSEABLE format falls back to the date-only default rather than guessing", () => {
    // `parseFormat` devWarns and falls back to "MM/dd/yyyy", so the derived answer is `false` — not a
    // regex's opinion about the letters in the string.
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(hasTimeSegments("MMM d, yyyy")).toBe(false);
  });

  it("appends the time part iff the segment format has one", () => {
    expect(defaultDisplayFormat("MM/dd/yyyy")).toBe("MMM d, yyyy");
    expect(defaultDisplayFormat("dd/MM/yyyy HH:mm")).toBe("MMM d, yyyy HH:mm");
  });
});

describe("displayFormatHasTime", () => {
  it("reads date-fns' hour tokens", () => {
    expect(displayFormatHasTime("MMM d, yyyy")).toBe(false);
    expect(displayFormatHasTime("MMM d, yyyy HH:mm")).toBe(true);
    expect(displayFormatHasTime("h:mm a")).toBe(true);
  });

  it("does NOT read a letter inside a quoted literal as a token", () => {
    // `yyyy-MM-dd'T'HH:mm` has a real time; `yyyy-MM-dd'th'` does not, and its `h` is a literal.
    expect(displayFormatHasTime("yyyy-MM-dd'T'HH:mm")).toBe(true);
    expect(displayFormatHasTime("d'th' MMMM yyyy")).toBe(false);
  });
});

describe("warnFormatMismatch", () => {
  it("warns when format prints a time the segments cannot type", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnFormatMismatch("DatePicker", "MMM d, yyyy HH:mm", "MM/dd/yyyy");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("no time segment");
  });

  it("warns the other way too — typed time that never prints", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnFormatMismatch("DatePicker", "MMM d, yyyy", "dd/MM/yyyy HH:mm");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("never prints one");
  });

  it("is silent when they agree, and silent when `format` is DERIVED", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnFormatMismatch("DatePicker", "MMM d, yyyy", "MM/dd/yyyy");
    warnFormatMismatch("DatePicker", "MMM d, yyyy HH:mm", "dd/MM/yyyy HH:mm");
    warnFormatMismatch("DatePicker", undefined, "dd/MM/yyyy HH:mm");
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("toCalendarDate", () => {
  it("normalizes a value that arrived with a clock to local midnight", () => {
    const normalized = toCalendarDate(new Date(2026, 7, 5, 23, 59));
    expect(normalized?.getHours()).toBe(0);
    expect(normalized?.getDate()).toBe(5);
  });

  it("passes null and an Invalid Date through as null", () => {
    expect(toCalendarDate(null)).toBeNull();
    expect(toCalendarDate(new Date("nope"))).toBeNull();
  });
});

describe("DATE_PRESETS", () => {
  it("is all thunks except `All time` — a literal would freeze `today` at module load", () => {
    for (const preset of DATE_PRESETS) {
      if (preset.label === "All time") expect(typeof preset.range).toBe("object");
      else expect(typeof preset.range).toBe("function");
    }
  });

  it("`Today` RE-EVALUATES across a system-clock change", () => {
    vi.useFakeTimers();
    const today = DATE_PRESETS.find((p) => p.label === "Today")!;

    vi.setSystemTime(new Date(2026, 7, 5, 12));
    const first = resolvePreset(today);
    expect(first.start?.getDate()).toBe(5);

    vi.setSystemTime(new Date(2026, 7, 6, 12));
    const second = resolvePreset(today);
    expect(second.start?.getDate()).toBe(6);
  });

  it("resolves every preset to local midnight on both ends", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 5, 15, 42));
    for (const preset of DATE_PRESETS) {
      const { start, end } = resolvePreset(preset);
      if (start) expect(start.getHours()).toBe(0);
      if (end) expect(end.getHours()).toBe(0);
    }
  });

  it("`All time` is the both-null range — the reason the MEMBERS are nullable", () => {
    const allTime = DATE_PRESETS.find((p) => p.label === "All time")!;
    expect(resolvePreset(allTime)).toEqual({ start: null, end: null });
  });

  it("`Yesterday` is one day before `Today`, and `Last month` ends before `This month` starts", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 5, 12));
    expect(at("Yesterday").start?.getDate()).toBe(4);
    expect(at("This month").start?.getDate()).toBe(1);
    expect(at("Last month").end!.getTime()).toBeLessThan(at("This month").start!.getTime());
  });
});
