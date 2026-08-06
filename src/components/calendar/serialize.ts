/**
 * The **wire boundary** — the two functions that decide how an event's dates cross it.
 *
 * `serializeEvent` is the single most important function in this component, because the choice it
 * makes must never be a caller judgment call. **An all-day event serialized as an instant is the
 * most-shipped bug in calendar products:**
 *
 * | | timed `start` | **all-day** `start` |
 * |---|---|---|
 * | Means | an instant | a calendar **date** |
 * | Stored as | the moment the API sent | local midnight |
 * | Correct wire form | `toISOString()` | `format(d, "yyyy-MM-dd")` |
 * | `toISOString()` gives | correct ✅ | `"2026-08-04T17:00Z"` → renders **Aug 4** 🔴 |
 *
 * Both directions are exported, and both are tested under two zones (`Asia/Bangkok` +07 and
 * `Pacific/Honolulu` −10) so a naive implementation fails in one direction or the other rather than
 * passing in whichever one the developer happens to live in.
 */
import { toWireDate, toWireInstant } from "../../lib/date";

import type { CalendarEvent } from "./types";

/** What an event's dates look like on the wire. */
export interface WireDates {
  start: string;
  end: string;
}

/**
 * An event's dates, in the correct wire form for **its own** semantics.
 *
 * `allDay` → `"YYYY-MM-DD"` from the local calendar fields. Timed → `toISOString()`.
 */
export function serializeEvent<E extends CalendarEvent>(event: E): WireDates {
  return event.allDay === true
    ? { start: toWireDate(event.start), end: toWireDate(event.end) }
    : { start: toWireInstant(event.start), end: toWireInstant(event.end) };
}

/**
 * The inverse: wire strings → `Date`s carrying the matching semantics.
 *
 * A **date-only** string (`"2026-08-05"`, no `T`) is parsed as **local midnight**, deliberately — the
 * one thing `new Date("2026-08-05")` gets wrong, because the JS spec parses a bare date-only ISO
 * string as **UTC** midnight. In Bangkok that is 07:00 local, and in Honolulu it is 14:00 the previous
 * day, so the round trip through `serializeEvent` would come back a day early exactly where it
 * matters. An instant string goes through `new Date` untouched.
 */
export function parseEvent<T extends WireDates>(raw: T): { start: Date; end: Date } {
  return { start: parseWire(raw.start), end: parseWire(raw.end) };
}

/** True when a wire string carries DATE semantics rather than instant semantics. */ export function isWireDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function parseWire(value: string): Date {
  if (!isWireDate(value)) return new Date(value);
  // Split and construct from local fields — `new Date("2026-08-05")` is UTC midnight per spec, which
  // is a different DAY in most of the world.
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}
