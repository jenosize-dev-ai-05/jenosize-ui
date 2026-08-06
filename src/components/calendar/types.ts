import type { SemanticColor } from "../../lib/color";
import type { Era, WeekStart } from "../../lib/date";
import type { Locale } from "date-fns";
import type * as React from "react";

/** Re-exported so a consumer types an era or a week start without reaching into the date kernel. */
// eslint-disable-next-line unicorn/prefer-export-from -- both are also USED below (`CalendarConfig`), so the import has to stay; an `export … from` beside it would name the same symbols twice.
export type { Era, WeekStart };

export type CalendarView = "month" | "week" | "day" | "agenda";
export type CalendarSize = "sm" | "md" | "lg";

/**
 * Snap granularity, in minutes — **one knob for three things**: the vertical snap step, the range
 * `onSlotClick` emits, and the grab-mode arrow step. A closed set rather than a `number`, because
 * each member also fixes how many rows an hour draws; an arbitrary 7 would render 8.57 rows.
 */
export type SlotDuration = 15 | 30 | 60;

/**
 * The layout contract an event must satisfy. **Extend it** with your own payload and the generic
 * carries that payload through every callback:
 *
 * ```ts
 * interface Booking extends CalendarEvent { guestId: string }
 * const cal = useCalendar<Booking>({ events, onEventClick: (e) => e.guestId });
 * ```
 *
 * An extensible interface plus a generic rather than Table-style accessor props (`getEventStart`),
 * because a calendar genuinely *requires* these four fields — there is no calendar without a start
 * and an end — so there is nothing for an accessor to make optional.
 */
export interface CalendarEvent {
  id: string;
  title: string;
  /**
   * When it starts. A **UTC instant** — except when `allDay`, where it carries DATE semantics
   * instead. See `serialize.ts`; the two are serialized differently and mixing them ships the
   * wrong day.
   */
  start: Date;
  /** When it ends. Same semantics as {@link CalendarEvent.start}. */
  end: Date;
  /**
   * A whole-day event: `start`/`end` carry **date** semantics, not instants, and it renders in the
   * all-day row rather than the timed grid. See `serialize.ts`.
   */
  allDay?: boolean;
  /** Chip colour, from the library's six-tone axis. @default "brand" */
  color?: SemanticColor;
  /** Leading chip node — an `<Indicator>` status dot, an `<Avatar>`. Keeps its own a11y semantics. */
  leading?: React.ReactNode;
  /** Trailing chip node — a `<Badge seamless>` count. Keeps its own a11y semantics. */
  trailing?: React.ReactNode;
  /** Not draggable, not resizable, and rendered muted. */
  disabled?: boolean;
}

/**
 * The resolved config **every geometry function takes**, assembled once by the hook.
 *
 * One object rather than six parameters so a new axis is a field, not a signature change across
 * fifteen call sites — and so the memo key is one identity.
 */
export interface CalendarConfig {
  /** A validated IANA zone (never `undefined` — the hook resolves it). */
  timeZone: string;
  locale: Locale;
  /** The resolved week start — a concrete member, never `undefined`. */
  weekStartsOn: WeekStart;
  era: Era;
  /** The visible hour window, `[startHour, endHour)`. */
  hours: [number, number];
  slotDuration: SlotDuration;
  /** "Now", pinned by the hook so SSR, stories and baselines are deterministic. */
  now: Date;
}

/**
 * A rect, passed **in**.
 *
 * The constraint that makes everything else testable: geometry never reads the DOM.
 * `getBoundingClientRect()` returns all zeros in jsdom, so a function that called it could only be
 * tested in a real browser. It is not optional.
 */
export interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** One day cell of a grid. `key` is the `dayKey` bucket; `date` is that day's local midnight. */
export interface CalendarDay {
  key: string;
  date: Date;
  /** Outside the focused month — month view greys these. Always `false` in week/day. */
  outside: boolean;
  /** Same `dayKey` as `config.now`. */
  today: boolean;
}

/** A timed event positioned in a week/day column by {@link packOverlaps}. */
export interface PositionedEvent<E extends CalendarEvent> {
  event: E;
  /** Minutes from the window start, clamped to the visible window. */
  startMinutes: number;
  endMinutes: number;
  /** Column index within its overlap cluster, and the cluster's width. */
  column: number;
  columns: number;
  /** `dayKey` of the column it belongs to. */
  dayKey: string;
}

/**
 * One horizontal run of a multi-day (or all-day) event within one week row.
 *
 * An event spanning Tue → next Mon becomes **two** segments, which is what lets a bar render as one
 * element per week instead of N day-chips. `isStart`/`isEnd` drive which end gets a rounded corner
 * and which gets a continuation chevron.
 */
export interface LaneSegment<E extends CalendarEvent> {
  event: E;
  /**
   * Which of the `rows` this segment belongs to.
   *
   * Emitted rather than left implicit in the output order. The view has to place each bar in its own
   * row's grid, and recovering the row by matching day indices afterwards is not actually possible —
   * two rows can hold the same `dayIndex` for the same event id in different weeks.
   */
  rowIndex: number;
  /** Index of the first day it covers, within that week row. */
  dayIndex: number;
  /** How many days it covers in this row (≥ 1). */
  span: number;
  /** Vertical lane, so bars in one week don't collide. */
  lane: number;
  /** This segment holds the event's real start / real end (vs a week-boundary cut). */
  isStart: boolean;
  isEnd: boolean;
}

/** {@link laneMultiDay}'s result: the placeable segments, plus what didn't fit, per day. */
export interface LaneResult<E extends CalendarEvent> {
  segments: readonly LaneSegment<E>[];
  /** Count of events hidden by the lane budget, keyed by `dayKey` — month view's "+N more". */
  overflow: ReadonlyMap<string, number>;
  /** The events behind that count, keyed by `dayKey`, so the popover can list them. */
  hidden: ReadonlyMap<string, readonly E[]>;
  /** Highest lane actually used, so a row can size itself. `-1` when there are no segments. */
  maxLane: number;
}

/** A day's events, for agenda view. */
export interface DayGroup<E extends CalendarEvent> {
  key: string;
  date: Date;
  events: readonly E[];
}

/** Which edge of a block a resize gesture holds. */
export type ResizeEdge = "start" | "end";

/** A drag in progress: the snapped range, and the event being moved (`null` while creating). */
export interface CalendarDraft<E extends CalendarEvent> {
  kind: "move" | "resize" | "create";
  event: E | null;
  start: Date;
  end: Date;
  allDay: boolean;
  /** False while `canPlace` refuses this position — the ghost renders invalid and the drop is refused. */
  valid: boolean;
}
