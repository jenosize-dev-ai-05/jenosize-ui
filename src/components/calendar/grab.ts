/**
 * **Grab mode** — the keyboard equivalent of a drag, reusing 100% of the pointer path's geometry.
 *
 * The only option that keeps WCAG 2.1.1 (Keyboard) for rescheduling: a pointer-only drag makes the
 * feature unreachable, and an "edit in a dialog" fallback is a different feature, not an equivalent.
 *
 * | Keys | Action |
 * |---|---|
 * | `Enter` / `Space` on a focused chip | enter grab mode, announced |
 * | `↑` / `↓` | move by one `slotDuration` |
 * | `←` / `→` | move by one day |
 * | `Shift+↑` / `Shift+↓` | resize the END by one `slotDuration` |
 * | `Enter` | commit → `onEventChange` |
 * | `Escape` | restore, no callback |
 * | blur while grabbed | restore — a mode must not survive losing focus |
 *
 * Every key above calls the SAME pure functions the pointer gestures do (`moveDraft` / `resizeDraft`),
 * so the two paths cannot disagree about what a step means. Only the input source differs.
 *
 * ## Two rules about the announcement
 *
 * - **Debounced to the last committed move within ~300ms.** A held arrow key repeats, and an
 *   announcement per keystroke floods the screen-reader buffer until the useful one is unreachable.
 * - **A `canPlace`-refused press announces NOTHING and moves nothing.** A refused move should feel like
 *   a wall, not an error — the same decision the tree's reorder made.
 */
import * as React from "react";

import { formatIn } from "../../lib/date";
import { useLabels, type LabelReader } from "../../lib/labels";

import { moveDraft, resizeDraft } from "./geometry";
import { CALENDAR_LABELS } from "./labels";

import type { CalendarEvent } from "./types";
import type { UseCalendarResult } from "./use-calendar";

/** How long to coalesce announcements. A held arrow repeats faster than this. */
const ANNOUNCE_MS = 300;

/** The four keys grab mode owns. While grabbed they belong to the DRAG, not to grid navigation. */
const ARROWS: ReadonlySet<string> = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

export interface GrabState<E extends CalendarEvent> {
  /** Bind to a chip's `onKeyDown`. Returns the handler for THAT event. */
  keyHandler: (event: E) => (e: React.KeyboardEvent) => void;
  /** Bind to a chip's `onBlur` — a mode must not survive losing focus. */
  blurHandler: (event: E) => () => void;
  /** The event grab mode is holding, so its chip can carry the held ring. */
  grabbedId: string | null;
  /** The live-region text. Render it in ONE `sr-only aria-live="polite"` node at the calendar root. */
  announcement: string;
}

/** `"Standup moved to Wednesday 10:30"` / `"Standup now ends at 11:30"`. */
function describe<E extends CalendarEvent>(
  event: E,
  range: { start: Date; end: Date },
  kind: "move" | "resize",
  instance: UseCalendarResult<E>,
  t: LabelReader<typeof CALENDAR_LABELS>
): string {
  const { timeZone: tz, locale } = instance.config;
  // The ctx carries an already-FORMATTED time, never a `Date` — `formatIn` owns the locale, the
  // zone and the era, and a translation only reorders words around the result.
  if (kind === "resize") {
    return t.nowEndsAt({ title: event.title, time: formatIn(range.end, tz, "HH:mm", locale) });
  }
  const when = formatIn(range.start, tz, event.allDay === true ? "EEEE d MMMM" : "EEEE HH:mm", locale);
  return t.movedTo({ title: event.title, when });
}

export function useGrabMode<E extends CalendarEvent>(instance: UseCalendarResult<E>): GrabState<E> {
  const { config, canPlace, setDraft, commit, grabbed, setGrabbed } = instance;
  const [announcement, setAnnouncement] = React.useState("");
  const t = useLabels("calendar", CALENDAR_LABELS, undefined);

  /** The range the grab is currently proposing, before it commits. */
  const range = React.useRef<{ start: Date; end: Date } | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const latest = React.useRef({ config, canPlace, setDraft, commit, grabbed, setGrabbed, instance });
  latest.current = { config, canPlace, setDraft, commit, grabbed, setGrabbed, instance };

  /** Coalesce to the LAST move within the window, so a held arrow announces once. */
  const announce = React.useCallback((text: string) => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      setAnnouncement(text);
    }, ANNOUNCE_MS);
  }, []);

  React.useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    []
  );

  const release = React.useCallback(() => {
    range.current = null;
    latest.current.setDraft(null);
    latest.current.setGrabbed(null);
  }, []);

  const keyHandler = React.useCallback(
    (event: E) => (e: React.KeyboardEvent) => {
      const isHeld = latest.current.grabbed?.id === event.id;

      if (!isHeld) {
        // Enter / Space PICKS UP. A disabled event cannot be grabbed, same as it cannot be dragged.
        if (e.key !== "Enter" && e.key !== " ") return;
        if (event.disabled === true) return;
        e.preventDefault();
        range.current = { start: event.start, end: event.end };
        latest.current.setGrabbed(event);
        latest.current.setDraft({ kind: "move", event, start: event.start, end: event.end, allDay: event.allDay === true, valid: true });
        // Immediate, not debounced: this one is a response to a deliberate press, and it has to be
        // heard before the arrows mean anything.
        setAnnouncement(t.grabbed({ title: event.title }));
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        release();
        setAnnouncement(`Cancelled. ${event.title} unchanged.`);
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const next = range.current;
        release();
        if (!next) return;
        if (next.start.getTime() === event.start.getTime() && next.end.getTime() === event.end.getTime()) return;
        latest.current.commit(event, next);
        return;
      }

      if (!ARROWS.has(e.key)) return;
      // While grabbed the arrows belong to the DRAG, so the grid's own navigation is suspended —
      // hence `stopPropagation` as well as `preventDefault`.
      e.preventDefault();
      e.stopPropagation();

      const cfg = latest.current.config;
      const from = range.current ?? { start: event.start, end: event.end };
      // The proposal is always computed from the event's ORIGINAL range plus the accumulated shift, so
      // the pure functions' own floors (one slot) and swaps behave the same as under a pointer.
      const shifted = { ...event, start: from.start, end: from.end } as E;

      let next: { start: Date; end: Date };
      let kind: "move" | "resize" = "move";
      switch (e.key) {
        case "ArrowUp":
        case "ArrowDown": {
          const step = e.key === "ArrowDown" ? cfg.slotDuration : -cfg.slotDuration;
          if (e.shiftKey) {
            kind = "resize";
            next = resizeDraft(shifted, "end", step, cfg);
          } else {
            next = moveDraft(shifted, { days: 0, minutes: step }, cfg);
          }
          break;
        }
        default: {
          next = moveDraft(shifted, { days: e.key === "ArrowRight" ? 1 : -1, minutes: 0 }, cfg);
        }
      }

      const allDay = event.allDay === true;
      // Refused → nothing moves and nothing is said. A wall, not an error.
      if (!latest.current.canPlace({ event, start: next.start, end: next.end, allDay })) return;

      range.current = next;
      latest.current.setDraft({ kind, event, start: next.start, end: next.end, allDay, valid: true });
      announce(describe(event, next, kind, latest.current.instance, t));
    },
    [announce, release]
  );

  const blurHandler = React.useCallback(
    (event: E) => () => {
      // A mode must not survive losing focus: the arrows would then be moving something the reader
      // can no longer see they are holding.
      if (latest.current.grabbed?.id !== event.id) return;
      release();
    },
    [release]
  );

  return { keyHandler, blurHandler, grabbedId: grabbed?.id ?? null, announcement };
}
