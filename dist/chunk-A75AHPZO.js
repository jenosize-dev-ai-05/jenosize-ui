import { devWarn } from './chunk-SF3HCW4G.js';

// src/components/date-input/date-utils.ts
var BE_OFFSET = 543;
var DATE_SEG_NAMES = ["year", "month", "day"];
var EMPTY_PARTS = { year: null, month: null, day: null, hour: null, minute: null, second: null };
var TOKENS = [
  ["yyyy", "year"],
  ["MM", "month"],
  ["dd", "day"],
  ["HH", "hour"],
  // 24-hour
  ["hh", "hour"],
  // 12-hour (needs `a`)
  ["mm", "minute"],
  ["ss", "second"],
  ["a", "dayPeriod"]
];
var DEFAULT_FORMAT = "MM/dd/yyyy";
function tokenize(format) {
  const specs = [];
  let literal = "";
  let index = 0;
  while (index < format.length) {
    if (format[index] === "'") {
      const end = format.indexOf("'", index + 1);
      if (end === -1) return null;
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
    if (/[a-z]/i.test(format[index])) return null;
    literal += format[index];
    index += 1;
  }
  return specs.length > 0 ? specs : null;
}
function parseFormat(format) {
  const parsed = tryParseFormat(format);
  if (parsed) return parsed;
  devWarn(
    `<DateInput format="${format}"> is not a valid segment format \u2014 falling back to "${DEFAULT_FORMAT}". Tokens: yyyy MM dd HH (24h) hh+a (12h) mm ss; punctuation is a literal, and a LETTER must be quoted (yyyy-MM-dd'T'HH:mm). A date needs all of yyyy/MM/dd, a time needs both HH|hh and mm, ss needs mm, hh needs a.`
  );
  return tryParseFormat(DEFAULT_FORMAT);
}
function tryParseFormat(format) {
  const segs = tokenize(format);
  if (!segs) return null;
  const seen = /* @__PURE__ */ new Set();
  for (const { seg } of segs) {
    if (seen.has(seg)) return null;
    seen.add(seg);
  }
  const DATE_SEGS = ["year", "month", "day"];
  const dateParts = DATE_SEGS.reduce((n, seg) => n + (seen.has(seg) ? 1 : 0), 0);
  if (dateParts !== 0 && dateParts !== DATE_SEGS.length) return null;
  const hasDate = dateParts === DATE_SEGS.length;
  const hourCycle = segs.some(({ token }) => token === "hh") ? 12 : 24;
  const hasTime = seen.has("hour") && seen.has("minute");
  if (seen.has("hour") !== seen.has("minute")) return null;
  if (seen.has("second") && !hasTime) return null;
  if (seen.has("dayPeriod") !== (hourCycle === 12)) return null;
  if (!hasDate && !hasTime) return null;
  const first = segs.find(({ seg }) => DATE_SEGS.includes(seg))?.seg;
  const dateOrder = first === "year" ? "ymd" : first === "day" ? "dmy" : "mdy";
  return { segs, hasDate, hasTime, hasSeconds: seen.has("second"), hourCycle, dateOrder };
}
function daysInMonth(year, month) {
  if (month == null) return 31;
  const d = new Date(2e3, 0, 1);
  d.setFullYear(year ?? 2e3, month, 0);
  return d.getDate();
}
function isImpossibleDate(p) {
  return p.month != null && p.day != null && p.day > daysInMonth(p.year, p.month);
}
function ownRange(seg, cfg) {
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
function isOutOfRange(iso, min, max) {
  const cut = (bound) => bound.length <= 10 ? iso.slice(0, 10) : iso;
  if (min != null && min !== "" && cut(min) < min) return true;
  return max != null && max !== "" && cut(max) > max;
}
function pad(n, len) {
  return String(n).padStart(len, "0");
}
function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}
function wrap(current, delta, min, max) {
  const span = max - min + 1;
  return ((current - min + delta) % span + span) % span + min;
}
function to12h(hour24) {
  const h = hour24 % 12;
  return h === 0 ? 12 : h;
}
function from12h(clock, period) {
  const base = clock % 12;
  return period === "pm" ? base + 12 : base;
}
function toISO(p, cfg) {
  let date = null;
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
function fromISO(iso) {
  if (!iso) return { ...EMPTY_PARTS };
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(iso);
  if (m) {
    return {
      year: Number(m[1]),
      month: Number(m[2]),
      day: Number(m[3]),
      hour: m[4] == null ? null : Number(m[4]),
      minute: m[5] == null ? null : Number(m[5]),
      second: m[6] == null ? null : Number(m[6])
    };
  }
  const t = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(iso);
  if (t) {
    return { year: null, month: null, day: null, hour: Number(t[1]), minute: Number(t[2]), second: t[3] == null ? null : Number(t[3]) };
  }
  return { ...EMPTY_PARTS };
}
var ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
var TRIPLE_RE = /^(\d{1,4})([./-])(\d{1,2})\2(\d{1,4})$/;
var TIME_RE = /(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap])\.?m\.?)?/i;
function readMonthDay(a, b, order) {
  const month = order === "dmy" ? b : a;
  const day = order === "dmy" ? a : b;
  if (month > 12 && day <= 12) return { month: day, day: month };
  return { month, day };
}
function parsePastedDate(text, cfg) {
  const s = text.trim().replaceAll(/\s+/g, " ");
  if (s === "") return null;
  let time = null;
  let dateText = s;
  const tm = TIME_RE.exec(s);
  if (tm) {
    const rawHour = Number(tm[1]);
    const minute = Number(tm[2]);
    const second = tm[3] == null ? null : Number(tm[3]);
    const suffix = tm[4]?.toLowerCase();
    if (suffix != null && (rawHour < 1 || rawHour > 12)) return null;
    const hour = suffix == null ? rawHour : from12h(rawHour, suffix === "p" ? "pm" : "am");
    if (hour > 23 || minute > 59 || second != null && second > 59) return null;
    time = { hour, minute, second };
    dateText = (s.slice(0, tm.index) + s.slice(tm.index + tm[0].length)).trim().replace(/[T,]$/i, "").trim();
  }
  let date = null;
  if (dateText !== "") {
    const iso = ISO_DATE_RE.exec(dateText);
    if (iso) {
      date = { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
    } else {
      const t = TRIPLE_RE.exec(dateText);
      if (!t) return null;
      const [, first = "", , middle = "", last = ""] = t;
      const a = Number(first);
      const b = Number(middle);
      const c = Number(last);
      let year;
      let md;
      if (first.length === 4) {
        year = a;
        md = readMonthDay(b, c, "mdy");
      } else if (last.length === 4) {
        year = c;
        md = readMonthDay(a, b, cfg.dateOrder);
      } else {
        return null;
      }
      date = { year: year - (cfg.era === "be" ? BE_OFFSET : 0), ...md };
    }
    if (date.month < 1 || date.month > 12 || date.day < 1 || date.day > 31) return null;
  }
  const out = {};
  if (date && cfg.hasDate) Object.assign(out, date);
  if (time && cfg.hasTime) {
    out.hour = time.hour;
    out.minute = time.minute;
    if (cfg.hasSeconds) out.second = time.second ?? 0;
  }
  return Object.keys(out).length > 0 ? out : null;
}
function applyPastedDate(p, parsed, _cfg) {
  return { ...p, ...parsed };
}
function segDigits(seg) {
  return seg === "year" ? 4 : 2;
}
function dispBounds(seg, p, cfg) {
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
function getDisp(seg, p, cfg) {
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
function setDisp(seg, p, cfg, v) {
  const next = { ...p };
  switch (seg) {
    case "month": {
      next.month = v;
      break;
    }
    case "day": {
      next.day = v;
      break;
    }
    case "year": {
      next.year = v == null ? null : v - (cfg.era === "be" ? BE_OFFSET : 0);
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
        const clock = p.hour == null ? 12 : to12h(p.hour);
        next.hour = from12h(clock, period);
      }
      break;
    }
  }
  return next;
}
var SEG_PLACEHOLDER = {
  month: "MM",
  day: "DD",
  year: "YYYY",
  hour: "--",
  minute: "--",
  second: "--",
  dayPeriod: "AM"
};
function displaySeg(seg, p, cfg) {
  if (seg === "dayPeriod") {
    const v2 = getDisp("dayPeriod", p, cfg);
    return v2 == null ? SEG_PLACEHOLDER.dayPeriod : v2 === 0 ? "AM" : "PM";
  }
  const v = getDisp(seg, p, cfg);
  if (v == null) return SEG_PLACEHOLDER[seg];
  return pad(v, segDigits(seg));
}

export { BE_OFFSET, DATE_SEG_NAMES, DEFAULT_FORMAT, applyPastedDate, clamp, dispBounds, displaySeg, fromISO, getDisp, isImpossibleDate, isOutOfRange, ownRange, pad, parseFormat, parsePastedDate, segDigits, setDisp, toISO, wrap };
//# sourceMappingURL=chunk-A75AHPZO.js.map
//# sourceMappingURL=chunk-A75AHPZO.js.map