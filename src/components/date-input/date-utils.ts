import { devWarn } from "../../lib/dev-warn";

/* Segment engine for our own-built DateInput (no react-aria). Everything is
 * kept in a canonical, unambiguous internal model — **Gregorian CE** year and a
 * **0–23 `hour`** — while each segment is edited/stepped/displayed in a
 * "display space" derived from the config (Buddhist era shifts the year by
 * +543; a 12-hour cycle shows 1–12 + AM/PM). The composed `value` the field
 * emits is therefore always a plain ISO string (`YYYY-MM-DD` or, with time,
 * `YYYY-MM-DDTHH:mm[:ss]`) regardless of the display era/cycle. */

export type SegName = "month" | "day" | "year" | "hour" | "minute" | "second" | "dayPeriod";

/** Year era for the DISPLAY of the year segment. The stored value is always CE.
 *  NOT part of {@link DateInputProps.format}: the era is a calendar, not a layout —
 *  พ.ศ. has no token in the date-fns vocabulary the format borrows. */
export type Era = "ce" | "be";
export type HourCycle = 12 | 24;

/** Buddhist Era offset: พ.ศ. = ค.ศ. + 543. */
export const BE_OFFSET = 543;

/** The three segments that make a DATE (the rest make a time). */
export const DATE_SEG_NAMES: readonly SegName[] = ["year", "month", "day"];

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

/** Resolved config the helpers need — everything about SHAPE comes from the parsed
 *  `format` (see {@link parseFormat}); `era` and the year bounds are the only knobs
 *  the format does not carry. */
export interface DateConfig extends ParsedFormat {
  era: Era;
  yearMin: number;
  yearMax: number;
}

// ── format string → segments ────────────────────────────────────────────────

/* ONE prop decides the field's whole shape. `format` is a small, fixed token
 * vocabulary borrowed from date-fns — the same letters everyone already writes in
 * `format(d, "dd/MM/yyyy HH:mm")` — and it settles in one place what used to be
 * four props: which segments exist (date? time? seconds?), their ORDER, and the
 * hour cycle. Everything between tokens is a literal separator, so the caller
 * spells the punctuation instead of choosing from an enum of them.
 *
 * Deliberately NOT a general formatter: this is an editable segmented control, so
 * only fixed-width numeric tokens can be segments (`MMM` would be a listbox, not a
 * segment; `yy` cannot round-trip a century). Anything else is a dev-time error
 * that falls back to the default rather than rendering a half-parsed field. */

/** One rendered segment: what it edits, and the literal text before it. */
export interface SegSpec {
  seg: SegName;
  /** Literal rendered BEFORE this segment — whatever the `format` put between the
   *  two tokens ("/", ":", " ", ", "). `null` for the first segment. */
  sep: string | null;
  /** The token this segment came from — `HH` vs `hh` is what sets the hour cycle. */
  token: string;
}

/** Every token the field understands. */
const TOKENS: ReadonlyArray<readonly [token: string, seg: SegName]> = [
  ["yyyy", "year"],
  ["MM", "month"],
  ["dd", "day"],
  ["HH", "hour"], // 24-hour
  ["hh", "hour"], // 12-hour (needs `a`)
  ["mm", "minute"],
  ["ss", "second"],
  ["a", "dayPeriod"],
];

/** The date-only default — US order, the shape the field shipped with. */
export const DEFAULT_FORMAT = "MM/dd/yyyy";

/** Order of the date segments, needed to resolve an ambiguous pasted triple. */
export type DateOrder = "mdy" | "dmy" | "ymd";

/** What a `format` string resolves to. Shape only — era/year bounds live on {@link DateConfig}. */
export interface ParsedFormat {
  /** Segments in render order, each with the literal that precedes it. */
  segs: SegSpec[];
  /** Carries a full date (year + month + day). */
  hasDate: boolean;
  /** Carries a time (hour + minute). */
  hasTime: boolean;
  /** `true` when the format asked for a seconds segment. */
  hasSeconds: boolean;
  /** 12-hour when the format used `hh` + `a`. */
  hourCycle: HourCycle;
  /** Reading order of the date segments (for paste resolution). */
  dateOrder: DateOrder;
}

/** Split a format string into segments + the literal that precedes each one.
 *  Returns `null` when the string is not a field this control can render. */
function tokenize(format: string): SegSpec[] | null {
  const specs: SegSpec[] = [];
  let literal = "";
  let index = 0;
  while (index < format.length) {
    // A quoted run is a LITERAL, exactly as date-fns escapes one: `yyyy-MM-dd'T'HH:mm`
    // — the only way to put a letter between segments, and what keeps an unquoted
    // `MMM`/`yy` an error instead of a silent half-match. `''` is a bare apostrophe.
    if (format[index] === "'") {
      const end = format.indexOf("'", index + 1);
      if (end === -1) return null; // unterminated quote
      literal += end === index + 1 ? "'" : format.slice(index + 1, end);
      index = end + 1;
      continue;
    }
    const hit = TOKENS.find(([token]) => format.startsWith(token, index));
    if (hit) {
      specs.push({ seg: hit[1], sep: specs.length === 0 ? null : literal, token: hit[0] });
      literal = "";
      index += hit[0].length;
      continue;
    }
    // A stray letter is a token we do not support (`yy`, `MMM`, `D`) — not a separator.
    if (/[a-z]/i.test(format[index] as string)) return null;
    literal += format[index];
    index += 1;
  }
  return specs.length > 0 ? specs : null;
}

/** Parse + validate a `format`. Invalid formats warn in dev and fall back to
 *  {@link DEFAULT_FORMAT} — a half-understood format must never render a field
 *  that silently drops the user's input. */
export function parseFormat(format: string): ParsedFormat {
  const parsed = tryParseFormat(format);
  if (parsed) return parsed;
  devWarn(
    `<DateInput format="${format}"> is not a valid segment format — falling back to "${DEFAULT_FORMAT}". ` +
      `Tokens: yyyy MM dd HH (24h) hh+a (12h) mm ss; punctuation is a literal, and a LETTER must be quoted (yyyy-MM-dd'T'HH:mm). ` +
      `A date needs all of yyyy/MM/dd, a time needs both HH|hh and mm, ss needs mm, hh needs a.`
  );
  return tryParseFormat(DEFAULT_FORMAT) as ParsedFormat;
}

function tryParseFormat(format: string): ParsedFormat | null {
  const segs = tokenize(format);
  if (!segs) return null;

  const seen = new Set<SegName>();
  for (const { seg } of segs) {
    if (seen.has(seg)) return null; // a segment cannot appear twice
    seen.add(seg);
  }

  const DATE_SEGS: SegName[] = ["year", "month", "day"];
  const dateParts = DATE_SEGS.reduce((n, seg) => n + (seen.has(seg) ? 1 : 0), 0);
  if (dateParts !== 0 && dateParts !== DATE_SEGS.length) return null; // all three or none
  const hasDate = dateParts === DATE_SEGS.length;

  const hourCycle: HourCycle = segs.some(({ token }) => token === "hh") ? 12 : 24;
  const hasTime = seen.has("hour") && seen.has("minute");
  if (seen.has("hour") !== seen.has("minute")) return null; // an hour with no minute is not a time
  if (seen.has("second") && !hasTime) return null;
  if (seen.has("dayPeriod") !== (hourCycle === 12)) return null; // `hh` ⇔ `a`
  if (!hasDate && !hasTime) return null;

  // Only the FIRST date segment is needed to name the order (yyyy… / dd… / MM…).
  const first = segs.find(({ seg }) => DATE_SEGS.includes(seg))?.seg;
  const dateOrder: DateOrder = first === "year" ? "ymd" : first === "day" ? "dmy" : "mdy";

  return { segs, hasDate, hasTime, hasSeconds: seen.has("second"), hourCycle, dateOrder };
}

// ── primitive helpers ───────────────────────────────────────────────────────

/** Days in a month (1-based). Falls back to a leap year (2000) when the year is
 *  unknown, so Feb still allows 29. Returns 31 when the month is unknown.
 *  `setFullYear`, never the constructor: `new Date(y, …)` maps 0–99 to 1900–1999. */
export function daysInMonth(year: number | null, month: number | null): number {
  if (month == null) return 31;
  const d = new Date(2000, 0, 1);
  d.setFullYear(year ?? 2000, month, 0);
  return d.getDate();
}

/**
 * A day the calendar does not have — 29/02 of a non-leap year, 31/04, 30/02 in any year.
 *
 * The field REPORTS this instead of repairing it. It used to clamp the day down the moment another
 * segment made it impossible (finish the year of 29/02/2027 and the 29 became 28; pick April under a
 * 31 and it became 30), which rewrote a segment the user had already typed, silently, while they
 * were looking at a different one. Now the digits stay as typed, the value is `null` and the field is
 * invalid — the same answer `<input type="date">` gives (`value === ""`, `validity.badInput`).
 *
 * An unknown year is judged as a leap year (see {@link daysInMonth}), so 29/02 is not flagged
 * before the year exists — but 30/02 and 31/04 are, because no year rescues them.
 */
export function isImpossibleDate(p: DateParts): boolean {
  return p.month != null && p.day != null && p.day > daysInMonth(p.year, p.month);
}

/**
 * A segment's OWN range in display space — what one segment can hold regardless of the others: month
 * 1–12, day 1–31, hour 0–23 / 1–12, minute and second 0–59, and a year that converts to CE 1–9999.
 * A typed value outside it is kept AS TYPED and reported, never rewritten (`32` used to become `2`,
 * `13` → `3`, hour `25` → `5`). Narrower limits that depend on other segments or on `min`/`max` are
 * {@link isImpossibleDate} and {@link isOutOfRange}; `dispBounds` is the STEPPING range and stays narrower.
 */
export function ownRange(seg: SegName, cfg: Pick<DateConfig, "era" | "hourCycle">): { lo: number; hi: number } {
  switch (seg) {
    case "month": {
      return { lo: 1, hi: 12 };
    }
    case "day": {
      return { lo: 1, hi: 31 };
    }
    case "year": {
      const off = cfg.era === "be" ? BE_OFFSET : 0;
      return { lo: 1 + off, hi: 9999 + off };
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

/**
 * Is a complete canonical value outside `min`/`max`? The WHOLE value is compared — not just its year,
 * which is all `min`/`max` used to bound (`05/08/2026` passed a `min` of `2026-08-10`). A date-only
 * bound compares the value's date part, so a datetime on the bound day is inside it. Canonical ISO
 * strings with a 4-digit year order lexically, so this is a string compare.
 */
export function isOutOfRange(iso: string, min: string | undefined, max: string | undefined): boolean {
  const cut = (bound: string) => (bound.length <= 10 ? iso.slice(0, 10) : iso);
  if (min != null && min !== "" && cut(min) < min) return true;
  return max != null && max !== "" && cut(max) > max;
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

/** Serialise the parts to the canonical value for THIS format:
 *  `YYYY-MM-DD` · `YYYY-MM-DDTHH:mm[:ss]` · or `HH:mm[:ss]` for a time-only field.
 *  `null` until every segment the format asks for is filled. */
export function toISO(p: DateParts, cfg: Pick<ParsedFormat, "hasDate" | "hasTime" | "hasSeconds">): string | null {
  let date: string | null = null;
  if (cfg.hasDate) {
    if (p.year == null || p.month == null || p.day == null) return null;
    date = `${pad(p.year, 4)}-${pad(p.month, 2)}-${pad(p.day, 2)}`;
  }
  if (!cfg.hasTime) return date;
  if (p.hour == null || p.minute == null) return null;
  let time = `${pad(p.hour, 2)}:${pad(p.minute, 2)}`;
  if (cfg.hasSeconds) {
    if (p.second == null) return null;
    time += `:${pad(p.second, 2)}`;
  }
  return date == null ? time : `${date}T${time}`;
}

/** Parse `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm[:ss]` (a space separator is accepted too),
 *  or the time-only `HH:mm[:ss]`. Missing parts stay `null`; bad input → all-null. */
export function fromISO(iso: string | null | undefined): DateParts {
  if (!iso) return { ...EMPTY_PARTS };
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(iso);
  if (m) {
    return {
      year: Number(m[1]),
      month: Number(m[2]),
      day: Number(m[3]),
      hour: m[4] == null ? null : Number(m[4]),
      minute: m[5] == null ? null : Number(m[5]),
      second: m[6] == null ? null : Number(m[6]),
    };
  }
  const t = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(iso);
  if (t) {
    return { year: null, month: null, day: null, hour: Number(t[1]), minute: Number(t[2]), second: t[3] == null ? null : Number(t[3]) };
  }
  return { ...EMPTY_PARTS };
}

// ── clipboard (paste) ───────────────────────────────────────────────────────

/* A pasted string is resolved against the field's OWN config — that is the only
 * defensible way to settle the ambiguities, because the field has already told the
 * user which shape it wants:
 *   · order  — "03/04/2024" is Mar 4 when the format is MM/dd/yyyy and Apr 3 when it is dd/MM/yyyy.
 *   · era    — a display-format year is read in the era the year segment SHOWS,
 *              exactly like typing it. The one exception is the strict ISO form
 *              (`YYYY-MM-DD`), which is by definition the canonical emitted value,
 *              so it is always Gregorian CE and round-trips through the clipboard.
 *   · time   — absorbed only when the format HAS time segments; seconds only when
 *              it asked for `ss`. A field with no time segments takes the date and
 *              drops the rest rather than rejecting the paste (and a time-only field
 *              does the mirror image).
 * Anything that does not resolve is left alone (the caller does not preventDefault),
 * so a paste can never half-fill the field with a guess. */

/** A clipboard string resolved into CANONICAL space (Gregorian CE year, 0–23 hour).
 *  Only the parts the clipboard actually specified are present, so a paste writes
 *  the segments it resolved and leaves every other segment untouched. */
export type PastedDate = Partial<Pick<DateParts, "year" | "month" | "day" | "hour" | "minute" | "second">>;

/** The exact shape the field emits (and `⌘C` writes): dashes, zero-padded. */
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
/** A display-format numeric triple — `15/03/2567`, `15-3-2567`, `15.03.2567`.
 *  The back-reference pins one separator kind per string (no `15/03-2567`). */
const TRIPLE_RE = /^(\d{1,4})([./-])(\d{1,2})\2(\d{1,4})$/;
/** A time anywhere in the string: `13:30`, `13:30:45`, `01:30 PM`, `1:30pm`. */
const TIME_RE = /(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap])\.?m\.?)?/i;

/** Read a numeric pair as month + day in `order`, swapping ONLY when the ordered
 *  reading is impossible and the swap is the single valid one (a component above 12
 *  can only be a day). A valid ordered reading is never second-guessed. */
function readMonthDay(a: number, b: number, order: DateOrder): { month: number; day: number } {
  const month = order === "dmy" ? b : a;
  const day = order === "dmy" ? a : b;
  if (month > 12 && day <= 12) return { month: day, day: month };
  return { month, day };
}

/** Parse clipboard text into canonical parts, resolving every ambiguity from `cfg`.
 *  Returns `null` when nothing usable was found — including for a lone integer, which
 *  is not a date and is handled by the caller as a single-segment write. */
export function parsePastedDate(text: string, cfg: DateConfig): PastedDate | null {
  const s = text.trim().replaceAll(/\s+/g, " ");
  if (s === "") return null;

  // ── split off a time, leaving a date candidate ────────────────────────────
  let time: { hour: number; minute: number; second: number | null } | null = null;
  let dateText = s;
  const tm = TIME_RE.exec(s);
  if (tm) {
    const rawHour = Number(tm[1]);
    const minute = Number(tm[2]);
    const second = tm[3] == null ? null : Number(tm[3]);
    const suffix = tm[4]?.toLowerCase();
    // An AM/PM suffix maps a 1–12 clock onto the canonical 0–23 hour; WITHOUT one the
    // number is already 0–23 — a bare "01:30" is 1 AM in a 12-hour field too, never
    // 1 PM. We do not guess a period the clipboard did not state.
    if (suffix != null && (rawHour < 1 || rawHour > 12)) return null;
    const hour = suffix == null ? rawHour : from12h(rawHour, suffix === "p" ? "pm" : "am");
    if (hour > 23 || minute > 59 || (second != null && second > 59)) return null;
    time = { hour, minute, second };
    dateText = (s.slice(0, tm.index) + s.slice(tm.index + tm[0].length)).trim().replace(/[T,]$/i, "").trim();
  }

  // ── date candidate ────────────────────────────────────────────────────────
  let date: { year: number; month: number; day: number } | null = null;
  if (dateText !== "") {
    const iso = ISO_DATE_RE.exec(dateText);
    if (iso) {
      // Strict ISO ⇒ the canonical value ⇒ Gregorian CE, never era-shifted.
      date = { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
    } else {
      const t = TRIPLE_RE.exec(dateText);
      if (!t) return null;
      const [, first = "", , middle = "", last = ""] = t;
      const a = Number(first);
      const b = Number(middle);
      const c = Number(last);
      // A 4-digit component can only be the year. A 2-DIGIT year is rejected rather
      // than guessed into a century — the year segment is 4-digit, and silently
      // writing "24" as year 24 (or inventing 2024) is worse than doing nothing.
      let year: number;
      let md: { month: number; day: number };
      if (first.length === 4) {
        year = a; // year-first ("2567/03/15") — the remaining pair reads month, day
        md = readMonthDay(b, c, "mdy");
      } else if (last.length === 4) {
        year = c;
        md = readMonthDay(a, b, cfg.dateOrder);
      } else {
        return null;
      }
      // A display-format year is in the era the segment shows.
      date = { year: year - (cfg.era === "be" ? BE_OFFSET : 0), ...md };
    }
    if (date.month < 1 || date.month > 12 || date.day < 1 || date.day > 31) return null;
  }

  const out: PastedDate = {};
  // A field without date segments takes the time and drops the rest, and vice
  // versa — a paste only ever writes segments the field actually renders.
  if (date && cfg.hasDate) Object.assign(out, date);
  if (time && cfg.hasTime) {
    out.hour = time.hour;
    out.minute = time.minute;
    // The clipboard gave a time, just at a coarser precision — 13:30 IS 13:30:00.
    if (cfg.hasSeconds) out.second = time.second ?? 0;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** Merge a parsed paste onto the current parts. Nothing is clamped — exactly as typing
 *  clamps nothing: a year outside `min`/`max` or a day its month does not have stays
 *  visible and is REPORTED ({@link isOutOfRange}, {@link isImpossibleDate}). So a paste
 *  can never reach a state the keyboard could not. */
export function applyPastedDate(p: DateParts, parsed: PastedDate, _cfg: DateConfig): DateParts {
  return { ...p, ...parsed };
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
      // The day is NOT re-clamped to a shorter month — see `isImpossibleDate`.
      next.month = v;
      break;
    }
    case "day": {
      next.day = v;
      break;
    }
    case "year": {
      // NOT clamped to `min`/`max` — a year outside them is reported (`isOutOfRange`).
      next.year = v == null ? null : v - (cfg.era === "be" ? BE_OFFSET : 0);
      // The day is NOT re-clamped to the new year (29/02 → a non-leap year) — see `isImpossibleDate`.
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
