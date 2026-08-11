import * as React from 'react';
import { b as CalendarLabels } from './labels-DPrh0se9.js';
import { S as SemanticColor } from './color-CtSxc1Rh.js';
import { W as WeekStart } from './date-vMJBKAFK.js';
import { Locale } from 'date-fns';
import { E as Era } from './date-utils-7hTFTXNK.js';

type CalendarView = "month" | "week" | "day" | "agenda";
type CalendarSize = "sm" | "md" | "lg";
/**
 * Snap granularity, in minutes — **one knob for three things**: the vertical snap step, the range
 * `onSlotClick` emits, and the grab-mode arrow step. A closed set rather than a `number`, because
 * each member also fixes how many rows an hour draws; an arbitrary 7 would render 8.57 rows.
 */
type SlotDuration = 15 | 30 | 60;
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
interface CalendarEvent {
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
interface CalendarConfig {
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
/** One day cell of a grid. `key` is the `dayKey` bucket; `date` is that day's local midnight. */
interface CalendarDay {
    key: string;
    date: Date;
    /** Outside the focused month — month view greys these. Always `false` in week/day. */
    outside: boolean;
    /** Same `dayKey` as `config.now`. */
    today: boolean;
}
/** A timed event positioned in a week/day column by {@link packOverlaps}. */
interface PositionedEvent<E extends CalendarEvent> {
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
interface LaneSegment<E extends CalendarEvent> {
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
interface LaneResult<E extends CalendarEvent> {
    segments: readonly LaneSegment<E>[];
    /** Count of events hidden by the lane budget, keyed by `dayKey` — month view's "+N more". */
    overflow: ReadonlyMap<string, number>;
    /** The events behind that count, keyed by `dayKey`, so the popover can list them. */
    hidden: ReadonlyMap<string, readonly E[]>;
    /** Highest lane actually used, so a row can size itself. `-1` when there are no segments. */
    maxLane: number;
}
/** A day's events, for agenda view. */
interface DayGroup<E extends CalendarEvent> {
    key: string;
    date: Date;
    events: readonly E[];
}
/** A drag in progress: the snapped range, and the event being moved (`null` while creating). */
interface CalendarDraft<E extends CalendarEvent> {
    kind: "move" | "resize" | "create";
    event: E | null;
    start: Date;
    end: Date;
    allDay: boolean;
    /** False while `canPlace` refuses this position — the ghost renders invalid and the drop is refused. */
    valid: boolean;
}

/** Everything a view needs to draw, derived per view. One object so the memo has one identity. */
interface CalendarLayout<E extends CalendarEvent> {
    /** Month view's 6 × 7 rows. Empty for the other views. */
    monthRows: readonly (readonly CalendarDay[])[];
    /** The day columns week/day view draws, in order. */
    days: readonly CalendarDay[];
    /** Timed events, packed into overlap columns, keyed by `dayKey`. */
    timed: ReadonlyMap<string, readonly PositionedEvent<E>[]>;
    /** Multi-day / all-day bars — month's spanning bars AND week/day's all-day row, from ONE call. */
    lanes: LaneResult<E>;
    /** Agenda view's day groups. Empty for the other views. */
    groups: readonly DayGroup<E>[];
}
interface UseCalendarOptions<E extends CalendarEvent> {
    /** The events to draw. Extend `CalendarEvent` and the generic carries your payload everywhere. */
    events: readonly E[];
    /** Controlled view. @default "month" */
    view?: CalendarView;
    /** Uncontrolled initial view. @default "month" */
    defaultView?: CalendarView;
    /** Fires whenever the view changes. */
    onViewChange?: (view: CalendarView) => void;
    /** Controlled focused date — the period the grid draws. */
    focusedDate?: Date;
    /** Uncontrolled initial focused date. @default `now` */
    defaultFocusedDate?: Date;
    /** Fires whenever the focused date changes (prev / next / today / setFocusedDate). */
    onFocusedDateChange?: (date: Date) => void;
    /** IANA zone the grid draws in. @default the resolved local zone */
    timeZone?: string;
    /** date-fns locale object — drives the weekday names, the month caption and the printed formats.
     *  It does **not** drive the week start; that is {@link weekStartsOn}. @default enUS */
    locale?: Locale;
    /** Which day the week grid starts on. `"locale"` defers to the date-fns locale's own week start
     *  (Sunday for `enUS`, `ja` and `th`; Monday for `enGB` and `de`). @default "monday" */
    weekStartsOn?: WeekStart;
    /** Display era. `"be"` shifts only the PRINTED year; every emitted `Date` stays CE. @default "ce" */
    era?: Era;
    /**
     * Pin "now" for SSR determinism, a deterministic story, or a visual baseline. A pinned value is
     * **frozen**; left unset, "now" is captured once per mount and then advances every minute.
     * @default new Date(), ticking each minute
     */
    now?: Date;
    /** The visible hour window, `[startHour, endHour)`. @default [0, 24] */
    hours?: [number, number];
    /** Snap granularity in minutes — the snap step, the `onSlotClick` range, and the grab step. @default 30 */
    slotDuration?: SlotDuration;
    /** A chip was activated. Receives your own event type. */
    onEventClick?: (event: E) => void;
    /** An empty slot / day cell was activated, or a create sweep was released. Bounds are snapped. */
    onSlotClick?: (range: {
        start: Date;
        end: Date;
        allDay: boolean;
    }) => void;
    /** A drag or grab-mode move committed. `next` is the snapped destination. */
    onEventChange?: (event: E, next: {
        start: Date;
        end: Date;
    }) => void;
    /** Veto a destination. While it returns `false` the ghost renders invalid and the drop is refused. */
    canPlace?: (draft: {
        event: E | null;
        start: Date;
        end: Date;
        allDay: boolean;
    }) => boolean;
}
interface UseCalendarResult<E extends CalendarEvent> {
    view: CalendarView;
    setView: (view: CalendarView) => void;
    focusedDate: Date;
    setFocusedDate: (date: Date) => void;
    prev: () => void;
    next: () => void;
    today: () => void;
    /** Locale-, era- and zone-aware, and different per view. `"August 2026"` · `"Aug 3 – 9, 2026"`. */
    periodLabel: string;
    /**
     * The same period as an explicit **span**, both ends spelled in full —
     * `"Aug 1, 2026 – Aug 31, 2026"`. The second line of a two-line toolbar heading.
     *
     * Month view spans the MONTH, not the 6×7 grid the month is drawn on. Here for the same reason
     * `periodLabel` is: it needs date-fns, the configured zone and era handling, none of which a
     * caller has — `formatIn` is not a public export.
     */
    rangeLabel: string;
    /**
     * The focused date's **month**, in every view — `"August 2026"`.
     *
     * The heading line above `rangeLabel`. Distinct from `periodLabel`, which names the period in
     * month/day view but spans it in week/agenda — so a week-view heading built from `periodLabel`
     * plus `rangeLabel` said the same thing twice. This one is always the name.
     */
    monthLabel: string;
    /** Which week of its month the focused date is in — `"Week 1"`. Days 1–7 are week 1, and so on. */
    weekLabel: string;
    /**
     * **Today**, split for a two-line date chip — `{ month: "Aug", day: "6" }`.
     *
     * Always `now`, never the focused date, so the chip stays a fixed "you are here" marker while you
     * navigate. Pair it with `today()`.
     */
    todayLabel: {
        month: string;
        day: string;
    };
    visibleRange: {
        start: Date;
        end: Date;
    };
    visibleEvents: readonly E[];
    /** The resolved timeZone / locale / era / hours / slotDuration / now. */
    config: CalendarConfig;
    layout: CalendarLayout<E>;
    draft: CalendarDraft<E> | null;
    setDraft: (draft: CalendarDraft<E> | null) => void;
    grabbed: E | null;
    setGrabbed: (event: E | null) => void;
    /** Whether a destination is allowed. Always answerable — `true` when no `canPlace` was given. */
    canPlace: (draft: {
        event: E | null;
        start: Date;
        end: Date;
        allDay: boolean;
    }) => boolean;
    /** The caller's handlers, always callable (no-ops when not supplied), so views need no guards. */
    onEventClick: (event: E) => void;
    onSlotClick: (range: {
        start: Date;
        end: Date;
        allDay: boolean;
    }) => void;
    commit: (event: E, next: {
        start: Date;
        end: Date;
    }) => void;
}
declare function useCalendar<E extends CalendarEvent>(options: UseCalendarOptions<E>): UseCalendarResult<E>;

/** What an event's dates look like on the wire. */
interface WireDates {
    start: string;
    end: string;
}
/**
 * An event's dates, in the correct wire form for **its own** semantics.
 *
 * `allDay` → `"YYYY-MM-DD"` from the local calendar fields. Timed → `toISOString()`.
 */
declare function serializeEvent<E extends CalendarEvent>(event: E): WireDates;
/**
 * The inverse: wire strings → `Date`s carrying the matching semantics.
 *
 * A **date-only** string (`"2026-08-05"`, no `T`) is parsed as **local midnight**, deliberately — the
 * one thing `new Date("2026-08-05")` gets wrong, because the JS spec parses a bare date-only ISO
 * string as **UTC** midnight. In Bangkok that is 07:00 local, and in Honolulu it is 14:00 the previous
 * day, so the round trip through `serializeEvent` would come back a day early exactly where it
 * matters. An instant string goes through `new Date` untouched.
 */
declare function parseEvent<T extends WireDates>(raw: T): {
    start: Date;
    end: Date;
};
/** True when a wire string carries DATE semantics rather than instant semantics. */ declare function isWireDate(value: string): boolean;

interface CalendarProps<E extends CalendarEvent> {
    /**
     * The `useCalendar()` instance — **required and exclusive.**
     *
     * There is no `events` / `view` / `focusedDate` / `timeZone` prop beside it, and that is the point:
     * a second channel means props that are silently dead (whichever half is not driving reads them and
     * nothing happens) and duplicates that can disagree. The instance echoes back everything a view
     * needs, so there is nothing to reconcile. Same posture `<Table>` holds with `useTable()`; see
     * `docs/api-policy.md` § one state owner, enforced by `pnpm state:check`.
     */
    instance: UseCalendarResult<E>;
    /** The house size ladder — slot height, cell height, chip type scale. @default "md" */
    size?: CalendarSize;
    /** Draw the current-time rule in week and day view. @default true */
    showNowLine?: boolean;
    /** Override the component's own copy — the landmark name, the agenda empty line, the
     *  "(unavailable)" suffix, the week readout and every sentence the keyboard grab announces.
     *  Merges under `<JenosizeUIProvider labels={{ calendar }}>`; see `docs/i18n-policy.md`. */
    labels?: CalendarLabels;
    /** Layout/spacing only, merged via `cn()`. Cannot restyle a chip or a grid line. */
    className?: string;
    /** Accessible name for the grid. */
    "aria-label"?: string;
}
/**
 * An event calendar: **month · week · day · agenda**, on a `useCalendar()` instance.
 *
 * ```tsx
 * const cal = useCalendar({ events });
 * <Calendar instance={cal} />
 * ```
 *
 * ## The caller owns the toolbar
 *
 * There is no built-in header. The instance echoes `periodLabel` / `prev()` / `next()` / `today()` /
 * `view` / `setView`, so a caller composes the toolbar out of the library's own `Button`, `Tabs` and
 * `ButtonUtility` and needs no date-fns of its own. That is what earns the hook its keep.
 *
 * ## No box of its own
 *
 * The root carries type and layout only. The surface is the caller's — usually a `<Card>` — because a
 * calendar is dropped into a page shell whose edge and elevation are already decided. Note that in
 * week/day view the SCROLLER is a child of this root, never the Card: a full-bleed Card that is
 * itself the scroller slides its `::after` hairline across the content.
 *
 * ## Responsive is pure CSS, and `cal.view` is never mutated
 *
 * The `@container` query lives on a wrapper `<div>` — an element can never match a container query
 * against its own container, which is the bug that left `Pagination`'s `density` dead at the desktop
 * tier for a week with every gate passing. Because it is CSS-only there is no `ResizeObserver`, no
 * first-paint flash, no hydration mismatch, no `effectiveView`, and a caller's view switcher never
 * visibly jumps to "Day".
 */
declare function Calendar<E extends CalendarEvent>(props: CalendarProps<E>): React.JSX.Element;
declare namespace Calendar {
    var displayName: string;
}

export { Calendar, type CalendarConfig, type CalendarDay, type CalendarEvent, type CalendarLayout, type CalendarProps, type CalendarSize, type CalendarView, Era, type SlotDuration, type UseCalendarOptions, type UseCalendarResult, WeekStart, type WireDates, isWireDate, parseEvent, serializeEvent, useCalendar };
