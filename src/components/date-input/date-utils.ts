/* Segment engine for our own-built DateInput (no react-aria). Everything is
 * kept in a canonical, unambiguous internal model — **Gregorian CE** year and a
 * **0–23 `hour`** — while each segment is edited/stepped/displayed in a
 * "display space" derived from the config (Buddhist era shifts the year by
 * +543; a 12-hour cycle shows 1–12 + AM/PM). The composed `value` the field
 * emits is therefore always a plain ISO string (`YYYY-MM-DD` or, with time,
 * `YYYY-MM-DDTHH:mm[:ss]`) regardless of the display era/cycle. */

export type SegName = "month" | "day" | "year" | "hour" | "minute" | "second" | "dayPeriod";

/** Year era for the DISPLAY of the year segment. The stored value is always CE. */
export type Era = "ce" | "be";
export type HourCycle = 12 | 24;
export type TimePrecision = "minute" | "second";
/** Date-segment order: `"mdy"` (US, MM/DD/YYYY) or `"dmy"` (Thai/intl, DD/MM/YYYY). */
export type SegmentOrder = "mdy" | "dmy";

/** Buddhist Era offset: พ.ศ. = ค.ศ. + 543. */
export const BE_OFFSET = 543;

/** Canonical internal parts: `year` is Gregorian CE, `hour` is 0–23. */
export interface DateParts {
  year: number | null;
  month: number | null;
  day: number | null;
  hour: number | null;
  minute: number | null;
  second: number | null;
}

export const EMPTY_PARTS: DateParts = { year: null, month: null, day: null, hour: null, minute: null, second: null };

/** Resolved config the helpers need. `yearMin`/`yearMax` are CE bounds. */
export interface DateConfig {
  showTime: boolean;
  hourCycle: HourCycle;
  timePrecision: TimePrecision;
  era: Era;
  segmentOrder: SegmentOrder;
  yearMin: number;
  yearMax: number;
}

/** Backward-compatible default segment order for the date-only field. */
export const SEG_ORDER: SegName[] = ["month", "day", "year"];

// ── primitive helpers ───────────────────────────────────────────────────────

/** Days in a month (1-based). Falls back to a leap year (2000) when the year is
 *  unknown, so Feb still allows 29. Returns 31 when the month is unknown. */
export function daysInMonth(year: number | null, month: number | null): number {
  if (month == null) return 31;
  return new Date(year ?? 2000, month, 0).getDate();
}

export function pad(n: number, len: number): string {
  return String(n).padStart(len, "0");
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Wrap-around step within an inclusive [min, max] range. */
export function wrap(current: number, delta: number, min: number, max: number): number {
  const span = max - min + 1;
  return ((((current - min + delta) % span) + span) % span) + min;
}

// ── 12-hour clock conversions (canonical 0–23 ⇄ clock 1–12 + AM/PM) ──────────

/** Canonical 0–23 hour → 12-hour clock face (1–12). */
export function to12h(hour24: number): number {
  const h = hour24 % 12;
  return h === 0 ? 12 : h;
}

/** 12-hour clock face (1–12) + period → canonical 0–23 hour. */
export function from12h(clock: number, period: "am" | "pm"): number {
  const base = clock % 12; // 12 → 0
  return period === "pm" ? base + 12 : base;
}

// ── ISO serialize / parse (always Gregorian CE) ─────────────────────────────

export function toISO(p: DateParts, cfg: Pick<DateConfig, "showTime" | "timePrecision">): string | null {
  if (p.year == null || p.month == null || p.day == null) return null;
  const date = `${pad(p.year, 4)}-${pad(p.month, 2)}-${pad(p.day, 2)}`;
  if (!cfg.showTime) return date;
  if (p.hour == null || p.minute == null) return null;
  let time = `${pad(p.hour, 2)}:${pad(p.minute, 2)}`;
  if (cfg.timePrecision === "second") {
    if (p.second == null) return null;
    time += `:${pad(p.second, 2)}`;
  }
  return `${date}T${time}`;
}

/** Parse `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm[:ss]` (also accepts a space
 *  separator). Missing time parts stay `null`. Bad input → all-null. */
export function fromISO(iso: string | null | undefined): DateParts {
  if (!iso) return { ...EMPTY_PARTS };
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(iso);
  if (!m) return { ...EMPTY_PARTS };
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    hour: m[4] != null ? Number(m[4]) : null,
    minute: m[5] != null ? Number(m[5]) : null,
    second: m[6] != null ? Number(m[6]) : null,
  };
}

// ── segment order + separators ──────────────────────────────────────────────

export interface SegSpec {
  seg: SegName;
  /** Literal rendered BEFORE this segment: "/" between date parts, "," before
   *  the time, ":" between time parts, "" (a bare gap) before AM/PM, null for
   *  the first segment. */
  sep: string | null;
}

export function buildSegs(cfg: Pick<DateConfig, "showTime" | "hourCycle" | "timePrecision"> & { segmentOrder?: SegmentOrder }): SegSpec[] {
  const dateOrder: SegName[] = cfg.segmentOrder === "dmy" ? ["day", "month", "year"] : ["month", "day", "year"];
  const specs: SegSpec[] = dateOrder.map((seg, index) => ({ seg, sep: index === 0 ? null : "/" }));
  if (cfg.showTime) {
    specs.push({ seg: "hour", sep: "," }, { seg: "minute", sep: ":" });
    if (cfg.timePrecision === "second") specs.push({ seg: "second", sep: ":" });
    if (cfg.hourCycle === 12) specs.push({ seg: "dayPeriod", sep: " " });
  }
  return specs;
}

// ── display space (per-segment value / bounds / write) ──────────────────────

/** How many digits a numeric segment accepts (year is 4, everything else 2).
 *  `dayPeriod` is not numeric. */
export function segDigits(seg: SegName): number {
  return seg === "year" ? 4 : 2;
}

/** Inclusive display-space bounds for a segment (year already era-shifted;
 *  hour respects the 12/24 cycle). `dayPeriod` uses 0 = AM, 1 = PM. */
export function dispBounds(seg: SegName, p: DateParts, cfg: DateConfig): { lo: number; hi: number } {
  switch (seg) {
    case "month": {
      return { lo: 1, hi: 12 };
    }
    case "day": {
      return { lo: 1, hi: daysInMonth(p.year, p.month) };
    }
    case "year": {
      const off = cfg.era === "be" ? BE_OFFSET : 0;
      return { lo: cfg.yearMin + off, hi: cfg.yearMax + off };
    }
    case "hour": {
      return cfg.hourCycle === 24 ? { lo: 0, hi: 23 } : { lo: 1, hi: 12 };
    }
    case "minute":
    case "second": {
      return { lo: 0, hi: 59 };
    }
    case "dayPeriod": {
      return { lo: 0, hi: 1 };
    }
  }
}

/** Current display-space value of a segment (null = empty). */
export function getDisp(seg: SegName, p: DateParts, cfg: DateConfig): number | null {
  switch (seg) {
    case "month": {
      return p.month;
    }
    case "day": {
      return p.day;
    }
    case "year": {
      return p.year == null ? null : p.year + (cfg.era === "be" ? BE_OFFSET : 0);
    }
    case "hour": {
      if (p.hour == null) return null;
      return cfg.hourCycle === 24 ? p.hour : to12h(p.hour);
    }
    case "minute": {
      return p.minute;
    }
    case "second": {
      return p.second;
    }
    case "dayPeriod": {
      return p.hour == null ? null : p.hour < 12 ? 0 : 1;
    }
  }
}

/** Write a display-space value into the canonical parts (converts era + cycle).
 *  A `null` clears the segment. Returns a new parts object. */
export function setDisp(seg: SegName, p: DateParts, cfg: DateConfig, v: number | null): DateParts {
  const next = { ...p };
  switch (seg) {
    case "month": {
      next.month = v;
      // Re-clamp the day to the (possibly shorter) new month.
      if (next.day != null) next.day = clamp(next.day, 1, daysInMonth(next.year, next.month));
      break;
    }
    case "day": {
      next.day = v;
      break;
    }
    case "year": {
      if (v == null) {
        next.year = null;
      } else {
        const ce = v - (cfg.era === "be" ? BE_OFFSET : 0);
        next.year = clamp(ce, cfg.yearMin, cfg.yearMax);
      }
      if (next.day != null) next.day = clamp(next.day, 1, daysInMonth(next.year, next.month));
      break;
    }
    case "hour": {
      if (v == null) next.hour = null;
      else if (cfg.hourCycle === 24) next.hour = v;
      else {
        const period = p.hour == null || p.hour < 12 ? "am" : "pm";
        next.hour = from12h(v, period);
      }
      break;
    }
    case "minute": {
      next.minute = v;
      break;
    }
    case "second": {
      next.second = v;
      break;
    }
    case "dayPeriod": {
      if (v == null) {
        next.hour = null;
      } else {
        const period = v === 1 ? "pm" : "am";
        // Setting AM/PM before an hour exists seeds 12 AM / 12 PM.
        const clock = p.hour == null ? 12 : to12h(p.hour);
        next.hour = from12h(clock, period);
      }
      break;
    }
  }
  return next;
}

// ── display strings ──────────────────────────────────────────────────────────

/** Placeholder text per segment (uppercased where relevant). */
export const SEG_PLACEHOLDER: Record<SegName, string> = {
  month: "MM",
  day: "DD",
  year: "YYYY",
  hour: "--",
  minute: "--",
  second: "--",
  dayPeriod: "AM",
};

/** Accessible label per segment. */
export const SEG_LABEL: Record<SegName, string> = {
  month: "Month",
  day: "Day",
  year: "Year",
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  dayPeriod: "AM/PM",
};

/** The rendered text of a segment given the current parts + config. */
export function displaySeg(seg: SegName, p: DateParts, cfg: DateConfig): string {
  if (seg === "dayPeriod") {
    const v = getDisp("dayPeriod", p, cfg);
    return v == null ? SEG_PLACEHOLDER.dayPeriod : v === 0 ? "AM" : "PM";
  }
  const v = getDisp(seg, p, cfg);
  if (v == null) return SEG_PLACEHOLDER[seg];
  return pad(v, segDigits(seg));
}

/** ARIA `aria-valuetext` for a segment (spoken value or its placeholder). */
export function segValueText(seg: SegName, p: DateParts, cfg: DateConfig): string {
  return displaySeg(seg, p, cfg);
}
