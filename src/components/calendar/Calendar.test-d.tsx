/**
 * Type probes for `Calendar` / `useCalendar` — a **gate**, not a test file.
 *
 * It runs under `pnpm typecheck`, and every `@ts-expect-error` below MUST error: the moment a
 * guarantee regresses, the unused-directive becomes the compile failure. That inversion is the whole
 * point — a runtime test cannot assert that `<Calendar events={…}>` does not typecheck.
 *
 * Two things it holds that no other gate can:
 *
 * 1. **The event generic threads the caller's payload** through every callback, so `onEventClick`
 *    hands back a `Booking` and not a bare `CalendarEvent`.
 * 2. **`instance` is required AND exclusive** — the one-state-owner rule. `pnpm state:check` asserts
 *    the same two facts structurally by parsing `api-snapshot.md`; this file asserts them where a
 *    caller actually feels them.
 */
import { Calendar } from "./Calendar";
import { useCalendar } from "./use-calendar";

import type { CalendarEvent } from "./types";

interface Booking extends CalendarEvent {
  guestId: string;
  nights: number;
}

const bookings: Booking[] = [{ id: "b1", title: "Olivia Rhye", start: new Date(2026, 7, 5, 14), end: new Date(2026, 7, 8, 11), guestId: "g1", nights: 3 }];

export function Probe() {
  /* ── the generic carries the caller's payload ─────────────────────────────────────────────── */

  const cal = useCalendar({
    events: bookings,
    // Inferred as `Booking`, not `CalendarEvent` — reading `guestId` here is the assertion.
    onEventClick: (event) => event.guestId,
    onEventChange: (event, next) => `${event.nights} nights → ${next.start.toISOString()}`,
    canPlace: (draft) => draft.event?.guestId !== "blocked",
  });

  // The echoed data is `Booking[]` too, so a view/consumer keeps the payload.
  const firstGuest: string | undefined = cal.visibleEvents[0]?.guestId;
  const grabbedGuest: string | undefined = cal.grabbed?.guestId;
  const draftGuest: string | undefined = cal.draft?.event?.guestId;

  // @ts-expect-error — `nights` is a number, so it is not assignable to a string
  const wrongType: string = cal.visibleEvents[0]?.nights;

  // @ts-expect-error — a payload field the caller never declared
  const missingField = cal.visibleEvents[0]?.roomNumber;

  /* ── closed unions stay closed ─────────────────────────────────────────────────────────────── */

  // @ts-expect-error — `view` is "month" | "week" | "day" | "agenda"
  useCalendar({ events: [], view: "quarter" });

  // @ts-expect-error — `slotDuration` is 15 | 30 | 60, not any number
  useCalendar({ events: [], slotDuration: 45 });

  // @ts-expect-error — `era` is "ce" | "be"
  useCalendar({ events: [], era: "buddhist" });

  /* ── the event shape is a real contract ────────────────────────────────────────────────────── */

  // @ts-expect-error — an event must carry `start` and `end`
  useCalendar({ events: [{ id: "1", title: "x" }] });

  // @ts-expect-error — `start` is a Date, not an ISO string (the wire form goes through parseEvent)
  useCalendar({ events: [{ id: "1", title: "x", start: "2026-08-05", end: "2026-08-06" }] });

  // @ts-expect-error — `color` is the six-tone SemanticColor axis, not an arbitrary string
  useCalendar({ events: [{ id: "1", title: "x", start: new Date(), end: new Date(), color: "purple" }] });

  /* ── one state owner: `instance` is REQUIRED and EXCLUSIVE ─────────────────────────────────── */

  // @ts-expect-error — `instance` is required; there is no second way to give a Calendar its state
  const noInstance = <Calendar />;

  // @ts-expect-error — EXCLUSIVE: the view takes no second DATA channel
  const secondData = <Calendar instance={cal} events={bookings} />;

  // @ts-expect-error — nor a second CONFIG channel
  const secondConfig = <Calendar instance={cal} timeZone="Asia/Bangkok" />;

  // @ts-expect-error — nor a second VIEW channel
  const secondView = <Calendar instance={cal} view="week" />;

  // @ts-expect-error — nor a duplicate handler
  const secondHandler = <Calendar instance={cal} onEventClick={() => {}} />;

  /* ── the presentational props that DO belong to the view ───────────────────────────────────── */

  const sized = <Calendar instance={cal} size="lg" showNowLine={false} className="h-[640px]" aria-label="Bookings" />;

  // @ts-expect-error — `size` is the house ladder, and there is no `xl`
  const badSize = <Calendar instance={cal} size="xl" />;

  return (
    <>
      {sized}
      {noInstance}
      {secondData}
      {secondConfig}
      {secondView}
      {secondHandler}
      {badSize}
      <span>
        {firstGuest}
        {grabbedGuest}
        {draftGuest}
        {wrongType}
        {String(missingField)}
      </span>
    </>
  );
}
