import { BE_OFFSET } from './chunk-KNGJ3CSB.js';
import { devWarn } from './chunk-SF3HCW4G.js';
import { TZDate } from '@date-fns/tz';
import { format, startOfDay, startOfWeek, startOfMonth, endOfMonth, addDays, addMonths, differenceInCalendarDays } from 'date-fns';

function localTimeZone() {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}
var zoneCache = /* @__PURE__ */ new Map();
function resolveTimeZone(tz) {
  if (tz == null || tz === "") return localTimeZone();
  const cached = zoneCache.get(tz);
  if (cached !== void 0) return cached;
  let resolved;
  try {
    resolved = new Intl.DateTimeFormat("en-US", { timeZone: tz }).resolvedOptions().timeZone;
  } catch {
    devWarn(`\`timeZone\` "${tz}" is not a valid IANA zone identifier \u2014 falling back to the local zone.`);
    resolved = localTimeZone();
  }
  zoneCache.set(tz, resolved);
  return resolved;
}
function dayKey(instant, tz) {
  return format(new TZDate(instant, tz), "yyyy-MM-dd");
}
function minutesFromMidnight(instant, tz) {
  const zoned = new TZDate(instant, tz);
  return zoned.getHours() * 60 + zoned.getMinutes();
}
function startOfDayIn(instant, tz) {
  return new Date(startOfDay(new TZDate(instant, tz)));
}
function earlierOf(a, b) {
  return a.getTime() <= b.getTime() ? a : b;
}
function laterOf(a, b) {
  return a.getTime() >= b.getTime() ? a : b;
}
var DEFAULT_WEEK_START = "monday";
var WEEK_START_INDEX = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6
};
var DEFAULT_WEEK_START_INDEX = WEEK_START_INDEX[DEFAULT_WEEK_START];
function weekStartIndex(weekStartsOn, locale) {
  return weekStartsOn === "locale" ? locale.options?.weekStartsOn ?? 0 : WEEK_START_INDEX[weekStartsOn];
}
function startOfWeekIn(instant, tz, locale, weekStartsOn) {
  return new Date(startOfWeek(new TZDate(instant, tz), { locale, weekStartsOn: weekStartIndex(weekStartsOn, locale) }));
}
function startOfMonthIn(instant, tz) {
  return new Date(startOfMonth(new TZDate(instant, tz)));
}
function startOfLastDayOfMonthIn(instant, tz) {
  const zoned = new TZDate(instant, tz);
  return new Date(startOfDay(endOfMonth(zoned)));
}
function addDaysIn(instant, tz, amount) {
  return new Date(addDays(new TZDate(instant, tz), amount));
}
function addMonthsIn(instant, tz, amount) {
  return new Date(addMonths(new TZDate(instant, tz), amount));
}
function differenceInDaysIn(later, earlier, tz) {
  return differenceInCalendarDays(new TZDate(later, tz), new TZDate(earlier, tz));
}
function monthOf(instant, tz) {
  const zoned = new TZDate(instant, tz);
  return { month: zoned.getMonth(), year: zoned.getFullYear() };
}
function formatIn(instant, tz, pattern, locale) {
  return format(new TZDate(instant, tz), pattern, { locale });
}
function displayYear(d, tz, era) {
  return monthOf(d, tz).year + (era === "be" ? BE_OFFSET : 0);
}
function toWireInstant(d) {
  return d.toISOString();
}
function toWireDate(d) {
  return format(d, "yyyy-MM-dd");
}

export { DEFAULT_WEEK_START, DEFAULT_WEEK_START_INDEX, addDaysIn, addMonthsIn, dayKey, differenceInDaysIn, displayYear, earlierOf, formatIn, laterOf, minutesFromMidnight, monthOf, resolveTimeZone, startOfDayIn, startOfLastDayOfMonthIn, startOfMonthIn, startOfWeekIn, toWireDate, toWireInstant, weekStartIndex };
//# sourceMappingURL=chunk-4Y32RIC7.js.map
//# sourceMappingURL=chunk-4Y32RIC7.js.map