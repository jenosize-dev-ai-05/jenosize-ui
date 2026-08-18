# Calendar

> **The event calendar** — **month · week · day · agenda** — on a required `useCalendar()` instance. The caller owns the toolbar; the hook gives it everything it needs. Not the month grid you pick a date from: that is [`DateCalendar`](./date-calendar.md).

- **Status:** ready
- **Primitive:** **none** — own-built on [date-fns](https://date-fns.org) ＋ `@date-fns/tz`. There is no Base UI date or calendar primitive, and no headless scheduler exists (every option ships a stylesheet and `fc-*`/`rbc-*` classes to override, which breaks the golden rule). The grids are ours; `Popover` supplies the "+N more" surface and `Card` the agenda's edge.
- **Import:** `import { Calendar, useCalendar, serializeEvent } from "jenosize-ui"`
- **Peer deps:** `date-fns`, `@date-fns/tz` (both real `dependencies` **and** optional peers, like `@tanstack/react-table` — so a bare `import { Calendar } from "jenosize-ui"` works with nothing installed, while an app pinning its own copy wins)

## Calendar or DateCalendar?

Two calendars ship, and they are different components with **opposite serializers**. A reader who
discovers that by surprise will assume one of them is broken, so:

|                 | `Calendar` (this one)                        | [`DateCalendar`](./date-calendar.md)                  |
| --------------- | -------------------------------------------- | ----------------------------------------------------- |
| **Sidebar row** | Event calendar (Data)                        | Date calendar (Form controls)                         |
| **Shows**       | events, in month / week / day / agenda views | one month grid of selectable days                     |
| **Value**       | an event's `start`/`end` — **instants**      | a picked day — **local midnight**                     |
| **Wire form**   | `toISOString()` **required**                 | `format(d, "yyyy-MM-dd")`; `toISOString()` **banned** |
| **State**       | a required `useCalendar()` instance          | `value` / `onValueChange`                             |
| **Best for**    | a schedule someone reads                     | a date someone picks                                  |

Same `Date` type, opposite meaning — `src/lib/date.ts`'s header holds both as a named pair for exactly
this reason.

## Anatomy

`Calendar` is a single flat component — no exported compound parts, and **no built-in toolbar**. It takes one thing:

```
const cal = useCalendar({ events })     ← the ONE state owner: events, view, focus, i18n, handlers
<Calendar instance={cal} />             ← the view: instance + size + showNowLine
```

```
<Calendar>
  month   →  7 columns × ALWAYS 6 rows · spanning bars · "+N more" Popover
  week    →  sticky hour gutter × 7 columns + a sticky all-day row
  day     →  the same grid with one column (a dayCount of 1, not a second implementation)
  agenda  →  the same week as a <dl> list
```

The toolbar is deliberately yours. The hook echoes every label it needs — `monthLabel` / `weekLabel` / `rangeLabel` / `periodLabel` / `todayLabel` — plus `prev()` / `next()` / `today()` / `view` / `setView`, so you compose it from the library's own `Badge`, `Button` and `Tabs` and need no date-fns of your own — see [The toolbar](#the-toolbar-is-yours).

## Usage

```tsx
import { Calendar, useCalendar, Badge, Button, Tabs } from "jenosize-ui";
import { ChevronLeft, ChevronRight } from "lucide-react";

const events = [
  { id: "1", title: "Standup", start: new Date(2026, 7, 5, 9, 0), end: new Date(2026, 7, 5, 9, 30), color: "brand" },
  { id: "2", title: "Offsite", start: new Date(2026, 7, 6), end: new Date(2026, 7, 9), allDay: true },
];

export function TeamCalendar() {
  const cal = useCalendar({ events, defaultView: "week", hours: [8, 18] });

  return (
    <div className="flex h-[640px] flex-col">
      {/* The date identifies the period, so it takes the start; everything that ACTS on it
          flushes to the end. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-secondary p-3">
        <div className="flex min-w-0 items-center gap-3">
          {/* A jump control, not decoration — wired to today() and reading `now`, so it does
              not move as you navigate. */}
          <button
            type="button"
            onClick={cal.today}
            aria-label={`Go to today, ${cal.todayLabel.month} ${cal.todayLabel.day}`}
            className="w-13 shrink-0 overflow-hidden rounded-lg border border-secondary text-center"
          >
            <span className="block border-b border-secondary bg-sunken px-2.5 py-0.5 text-[0.625rem] font-semibold text-tertiary uppercase">
              {cal.todayLabel.month}
            </span>
            <span className="block px-2.5 py-0 text-md font-semibold text-brand-secondary tabular-nums">{cal.todayLabel.day}</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-md font-semibold text-primary">{cal.monthLabel}</h2>
              <Badge size="sm" color="neutral" variant="outline">
                {cal.weekLabel}
              </Badge>
            </div>
            <p className="text-sm text-tertiary tabular-nums">{cal.rangeLabel}</p>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Button variant="secondary" size="sm" onClick={cal.prev} aria-label="Previous period" leading={<ChevronLeft />} />
            <Button variant="secondary" size="sm" onClick={cal.next} aria-label="Next period" leading={<ChevronRight />} />
          </div>
          <Button variant="secondary" size="sm" onClick={cal.today}>
            Today
          </Button>
          <Tabs
            aria-label="Calendar view"
            variant="pill"
            size="sm"
            value={cal.view}
            onValueChange={(v) => cal.setView(v)}
            items={[
              { value: "month", label: "Month" },
              { value: "week", label: "Week" },
              { value: "day", label: "Day" },
              { value: "agenda", label: "Agenda" },
            ]}
          />
        </div>
      </div>
      <Calendar instance={cal} className="min-h-0 flex-1" />
    </div>
  );
}
```

Your own payload survives every callback — extend the interface and the generic threads it:

```tsx
interface Booking extends CalendarEvent {
  guestId: string;
}

const cal = useCalendar<Booking>({
  events: bookings,
  onEventClick: (event) => openGuest(event.guestId), // ✅ typed as Booking
});
```

## Props

### `Calendar`

| Prop          | Type                   | Default | Description                                                                                                                                                               |
| ------------- | ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instance`    | `UseCalendarResult<E>` | —       | **Required and exclusive.** The `useCalendar()` instance. There is no `events` / `view` / `timeZone` prop beside it — see [One state owner](#one-state-owner).            |
| `size`        | `"sm" \| "md" \| "lg"` | `"md"`  | The house ladder — slot height, month-cell height, chip type scale. See [Variants](#variants).                                                                            |
| `showNowLine` | `boolean`              | `true`  | Draw the current-time rule in week and day view, and **open the grid on it**. Absent automatically when `now` is outside the visible range or outside the `hours` window. |
| `labels`      | `CalendarLabels`       | —       | Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`; a per-instance key wins. See `docs/i18n-policy.md`.                       |
| `className`   | `string`               | —       | Layout/spacing only, merged via `cn()`. Cannot restyle a chip or a grid line. Lands on the `@container` wrapper, so a height/flex bound belongs here.                     |
| `aria-label`  | `string`               | —       | Accessible name for the grid landmark. Defaults to `` `Calendar, ${periodLabel}` ``.                                                                                      |

### `CalendarEvent`

The layout contract. **Extend it** with your own fields; the generic carries them everywhere.

| Field      | Type            | Default   | Description                                                                                                                                          |
| ---------- | --------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | `string`        | —         | Stable identity. Also the React key and the memo key.                                                                                                |
| `title`    | `string`        | —         | The chip's label, and the first part of its accessible name.                                                                                         |
| `start`    | `Date`          | —         | A UTC **instant** — except when `allDay`, where it carries **date** semantics. See [Values, timezones and the wire](#values-timezones-and-the-wire). |
| `end`      | `Date`          | —         | Same semantics as `start`. Treated as **exclusive** for day bucketing: an all-day event ending at midnight covers the day before.                    |
| `allDay`   | `boolean`       | `false`   | Renders in the all-day row / as a spanning bar, and serializes as a **date** rather than an instant.                                                 |
| `color`    | `SemanticColor` | `"brand"` | The shared six-tone axis, so a chip and a `Badge` of one colour match.                                                                               |
| `leading`  | `ReactNode`     | —         | Leading chip node — an `<Indicator>` status dot, an `<Avatar>`. Keeps its own a11y semantics.                                                        |
| `trailing` | `ReactNode`     | —         | Trailing chip node — a `<Badge seamless>` count. Announced, never `aria-hidden`.                                                                     |
| `disabled` | `boolean`       | `false`   | Not clickable, not draggable, rendered with `text-fg-disabled` (never `opacity-*` — see [States](#states)).                                          |

### `useCalendar` options

| Option                | Type                                                                                | Default               | Description                                                                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `events`              | `readonly E[]`                                                                      | —                     | The events to draw. Re-parsing them into fresh `Date`s does **not** recompute the layout — see [Memoization](#memoization).                                              |
| `view`                | `"month" \| "week" \| "day" \| "agenda"`                                            | `"month"`             | Controlled view.                                                                                                                                                         |
| `defaultView`         | `CalendarView`                                                                      | `"month"`             | Uncontrolled initial view. Passing both devWarns once; controlled wins.                                                                                                  |
| `onViewChange`        | `(view: CalendarView) => void`                                                      | —                     | Fires whenever the view changes, in either mode.                                                                                                                         |
| `focusedDate`         | `Date`                                                                              | —                     | Controlled focused date — the period the grid draws.                                                                                                                     |
| `defaultFocusedDate`  | `Date`                                                                              | `now`'s day           | Uncontrolled seed. Seeded to a **day**, not an instant.                                                                                                                  |
| `onFocusedDateChange` | `(date: Date) => void`                                                              | —                     | Fires on `prev` / `next` / `today` / `setFocusedDate`.                                                                                                                   |
| `timeZone`            | `string`                                                                            | the local zone        | IANA zone the grid draws in. An invalid one devWarns once and falls back — see [Era and locale](#era-locale-and-zone).                                                   |
| `locale`              | `Locale`                                                                            | `enUS`                | A date-fns locale object — weekday names, month caption and printed formats. It does **not** drive the week start.                                                       |
| `weekStartsOn`        | `"locale" \| "sunday" \| … \| "saturday"`                                           | `"monday"`            | Which day the grid's first column is. `"locale"` defers to the date-fns locale's own week start.                                                                         |
| `era`                 | `"ce" \| "be"`                                                                      | `"ce"`                | Display only: `"be"` shifts the printed year, and every emitted `Date` stays CE.                                                                                         |
| `now`                 | `Date`                                                                              | `new Date()`, ticking | Pin for SSR determinism, a deterministic story, or a visual baseline. A pinned value is **frozen**; unset, it is captured once per mount and then advances every minute. |
| `hours`               | `[number, number]`                                                                  | `[0, 24]`             | The visible hour window, `[startHour, endHour)`. An event outside it devWarns once and is clipped or dropped.                                                            |
| `slotDuration`        | `15 \| 30 \| 60`                                                                    | `30`                  | **One knob for three things:** the snap step, the range `onSlotClick` emits, and the row count.                                                                          |
| `onEventClick`        | `(event: E) => void`                                                                | —                     | A chip was activated. Receives your own type.                                                                                                                            |
| `onSlotClick`         | `(range: { start: Date; end: Date; allDay: boolean }) => void`                      | —                     | An empty slot / day cell was activated. Bounds are **snapped**; a month cell emits the whole day with `allDay: true`.                                                    |
| `onEventChange`       | `(event: E, next: { start: Date; end: Date }) => void`                              | —                     | A reschedule committed.                                                                                                                                                  |
| `canPlace`            | `(draft: { event: E \| null; start: Date; end: Date; allDay: boolean }) => boolean` | `() => true`          | Veto a destination. A refused slot **is shaded** (`bg-tertiary`), is `disabled`, says so in its accessible name, and does not fire.                                      |

### `UseCalendarResult`

What a toolbar and a view read back.

| Member           | Type                                        | Description                                                                                  |
| ---------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `view`           | `CalendarView`                              | The resolved view.                                                                           |
| `setView`        | `(view: CalendarView) => void`              | Drives it (and reports through `onViewChange`).                                              |
| `focusedDate`    | `Date`                                      | The period's anchor, at local midnight in the configured zone.                               |
| `setFocusedDate` | `(date: Date) => void`                      | Jump anywhere.                                                                               |
| `prev`           | `() => void`                                | One view-unit back — a month, a week, a day. Always via date-fns, never millisecond math.    |
| `next`           | `() => void`                                | One view-unit forward.                                                                       |
| `today`          | `() => void`                                | `now`'s day **in the configured zone**, not the runtime's.                                   |
| `periodLabel`    | `string`                                    | The heading, locale- era- and zone-aware, different per view. See below.                     |
| `rangeLabel`     | `string`                                    | The same period as an explicit span, both ends in full — `"Aug 1, 2026 – Aug 31, 2026"`.     |
| `monthLabel`     | `string`                                    | The focused date's month, in **every** view — `"August 2026"`. The heading line.             |
| `weekLabel`      | `string`                                    | Which week of its month the focused date is in — `"Week 1"`.                                 |
| `todayLabel`     | `{ month: string; day: string }`            | **Today**, split for a two-line date chip — `{ month: "Aug", day: "6" }`. Reads `now`.       |
| `visibleRange`   | `{ start: Date; end: Date }`                | Half-open: `end` is the midnight after the last visible day.                                 |
| `visibleEvents`  | `readonly E[]`                              | Filtered to the range before layout, so a 10k array pays only for the visible slice.         |
| `config`         | `CalendarConfig`                            | The resolved `timeZone` / `locale` / `era` / `hours` / `slotDuration` / `now`.               |
| `layout`         | `CalendarLayout<E>`                         | The per-view grid, packed columns, lanes and groups.                                         |
| `draft`          | `CalendarDraft<E> \| null`                  | A gesture in progress, or `null`.                                                            |
| `setDraft`       | `(draft: CalendarDraft<E> \| null) => void` | —                                                                                            |
| `grabbed`        | `E \| null`                                 | The event keyboard grab-mode is holding. See [Rescheduling](#rescheduling--what-ships-now).  |
| `setGrabbed`     | `(event: E \| null) => void`                | —                                                                                            |
| `canPlace`       | `(draft) => boolean`                        | Always answerable — `true` when no predicate was given, so a view needs no `?? true` guards. |
| `onEventClick`   | `(event: E) => void`                        | Always callable (a no-op when unsupplied), same reason.                                      |
| `onSlotClick`    | `(range) => void`                           | ditto                                                                                        |
| `commit`         | `(event: E, next) => void`                  | ditto — routes to `onEventChange`.                                                           |

**`periodLabel` per view.** The separator is an **en dash**, not a hyphen; a hyphen between two dates reads as a compound word.

| View              | `periodLabel`                                  | `rangeLabel`                   |
| ----------------- | ---------------------------------------------- | ------------------------------ |
| `month`           | `"August 2026"`                                | `"Aug 1, 2026 – Aug 31, 2026"` |
| `week` / `agenda` | `"Aug 2 – 8, 2026"` · `"Aug 30 – Sep 5, 2026"` | `"Aug 2, 2026 – Aug 8, 2026"`  |
| `day`             | `"Wednesday, Aug 5, 2026"`                     | `"Aug 5, 2026"`                |

**`rangeLabel` is the second line of a two-line heading.** It always spells both ends in full, where
`periodLabel` collapses ("Aug 2 – 8"). Month view's span is the **month**, not the 6×7 grid the month
is drawn on — the grid runs Jul 26 → Sep 5 for August, which is true about what is drawn and useless
about which period you are looking at.

**Pair it with `monthLabel`, not `periodLabel`.** `periodLabel` is not one shape: it NAMES the period
in month and day view but SPANS it in week and agenda, so a week-view heading of `periodLabel` over
`rangeLabel` read as "Aug 3 – 9, 2026" over "Aug 3, 2026 – Aug 9, 2026" — the same sentence twice.
`monthLabel` is always the name, so the pair is always name-over-span. `periodLabel` stays the right
choice for a **single-line** heading and for the grid's accessible name.

`weekLabel` counts **in sevens from the 1st** — days 1–7 are week 1, 8–14 week 2. Counting calendar
rows instead would make the number depend on the locale's week start, so one date would be "Week 1"
for a Sunday-start reader and "Week 2" for a Monday-start one; a label that changes meaning with an
invisible setting is worse than no label.

`todayLabel` reads `now`, never `focusedDate`, so a today chip stays a fixed "you are here" marker
while you navigate. Wire the chip to `today()`.

All four are on the hook for the same reason `periodLabel` is: building them needs date-fns, the
configured zone and era handling, and `formatIn` is not a public export — so a caller could not even
borrow ours.

## Views

| View     | What it shows                                                                                                                                                                                                      | What is inert here                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| `month`  | 7 columns × **always 6 rows, all the same height**. Multi-day events span as one bar per week row. A cell budgets 4 rows of content, then "+N more".                                                               | `hours`, `slotDuration`, `showNowLine` |
| `week`   | A sticky hour gutter × 7 day columns, plus a sticky all-day row. Overlapping events **stagger** — each runs to the column's right edge, inset by its overlap index, so a later event covers an earlier one's tail. | —                                      |
| `day`    | The same grid with one column — a `dayCount` of 1, not a second implementation.                                                                                                                                    | —                                      |
| `agenda` | The same week as a `<dl>`: a heading per day, events beneath. Empty days keep their heading.                                                                                                                       | `hours`, `slotDuration`, `showNowLine` |

**Month is always 6 rows** so navigating from a 5-row month to a 6-row one never jumps the grid's height — the cells would otherwise move under a mid-click pointer. **The all-day row is unconditional** for the same reason: a row that appeared only when the week happened to hold an all-day event would make the grid jump between weeks.

Month and agenda **size to their content**; week and day want a bounded box and scroll inside it. Give the latter a height through `className` (`min-h-0 flex-1`, or `h-[640px]`).

## The event model

An **extensible interface plus a generic**, not Table-style accessor props (`getEventStart`). A calendar genuinely _requires_ `id`/`title`/`start`/`end` — there is no calendar without a start and an end — so there is nothing for an accessor to make optional, and the caller's payload rides along untouched:

```tsx
interface Booking extends CalendarEvent {
  guestId: string;
  nights: number;
}

const cal = useCalendar<Booking>({
  events: bookings,
  onEventChange: (event, next) => patch(event.guestId, next), // ✅ Booking
  canPlace: ({ event }) => event?.nights !== 1,
});
```

**Touching is not overlapping.** `a.end === b.start` means back-to-back meetings, and those render with no inset at all. A loose test here is the whole difference between a clean day and one where every consecutive pair is stepped in for no reason.

**Genuine overlaps stagger rather than split.** Each block still runs to its column's right edge and is inset by its overlap index (16%, shrinking to `50 / (columns - 1)` once four or more are concurrent, so the last one always keeps half the column). Splitting the width equally is the obvious answer and it was wrong: two overlapping events in a 94px week column got 46px each and both titles truncated to two words. **Nothing moves on hover.** A lift-to-full-width on `hover`/`focus-within` shipped briefly and was removed: a grid whose blocks resize under the pointer slides the thing you were aiming at out from under the cursor, and a mouse crossing it makes unrelated events flinch. It also solved less than it appeared to — a block's title and time sit at its TOP and a covering block starts LATER, so only the tail is ever obscured. The one case it helped is two events sharing a start instant; there the reader has the inset strip, the chip's accessible name, and agenda view.

## Values, timezones and the wire

**The section that earns its place.** A `Date` is a UTC instant — but a calendar carries two different meanings in that one type:

|                        | a timed `start`         | an **all-day** `start`               |
| ---------------------- | ----------------------- | ------------------------------------ |
| Means                  | an instant              | a calendar **date**                  |
| Stored as              | the moment the API sent | local midnight                       |
| Correct wire form      | `d.toISOString()`       | `format(d, "yyyy-MM-dd")`            |
| The other one produces | —                       | `"2026-08-04T17:00Z"` → **Aug 4** 🔴 |

An all-day event serialized as an instant is **the most-shipped bug in calendar products**, so the choice is not left to the caller:

```tsx
import { serializeEvent, parseEvent } from "jenosize-ui";

serializeEvent({ id: "1", title: "Standup", start: new Date(2026, 7, 5, 9), end: new Date(2026, 7, 5, 9, 30) });
// → { start: "2026-08-05T02:00:00.000Z", end: … }        an INSTANT

serializeEvent({ id: "2", title: "Offsite", start: new Date(2026, 7, 6), end: new Date(2026, 7, 9), allDay: true });
// → { start: "2026-08-06", end: "2026-08-09" }            a DATE

parseEvent({ start: "2026-08-06", end: "2026-08-09" });
// → local midnight, NOT `new Date("2026-08-06")`, which the spec parses as UTC midnight — a
//   different DAY in most of the world.
```

Both directions are tested under two zones (`Asia/Bangkok` +07 and `Pacific/Honolulu` −10), so a naive implementation fails in one direction rather than passing in whichever one its author lives in.

Two rules that fall out, and hold everywhere in the source:

1. **Navigate with calendar arithmetic, never milliseconds.** A DST day is 23 or 25 hours, so `+86_400_000` skips or repeats a day twice a year.
2. **Memoize on `d.getTime()`, never on `Date` identity.** See [Memoization](#memoization).

`@date-fns/tz`'s `TZDate` is contained to `src/lib/date.ts` and appears nowhere else, so swapping it is one file:

```bash
grep -rn "TZDate\|@date-fns/tz" src/ playground/ docs/ --include='*.ts' --include='*.tsx' --include='*.md' \
  | grep -v "src/lib/date.ts"   # must return nothing
```

## Era, locale and zone

- **`locale` names the days; `weekStartsOn` lays out the grid.** They are separate props because they answer separate questions, and the house default is **Monday in every locale**. This _reverses_ an earlier "the locale carries `weekStartsOn`, so there is no second knob" rule, for two reasons. First, most locales are Sunday-start — CLDR puts `enUS`, `ja` **and `th`** on Sunday (`new Intl.Locale("th").weekInfo.firstDay === 7`; Thai wall calendars really do lead with อาทิตย์), so "follow the locale" meant "Sunday" for most callers, and a Sunday column splits the working week across two rows. Second, switching a UI to Thai should change the weekday NAMES, not silently reflow the grid.
- **`weekStartsOn="locale"` hands the decision back**, for an i18n product that follows the user's language everywhere. It is a member rather than the default so the common case needs no prop and the deferral is a written choice. `enGB` and `de` are the Monday locales; `enUS`, `ja` and `th` are Sunday ones.
- **`DATE_PRESETS`' "This week" / "Last week" use the same Monday default**, so the quick range highlights exactly the row the grid drew. Override `weekStartsOn` and the two can disagree — a preset list is data with no props to read, so spell your own two entries.
- **`era` is display only.** `era="be"` prints 2569 while `focusedDate`, `visibleRange` and every emitted `Date` stay CE. Exactly [`DateInput`](./date-input.md)'s contract.
- **`timeZone` decides what the grid MEANS.** Which day an instant lands on, what `today()` resolves to, where the now-line sits, and which year a heading prints are all zone-dependent. An invalid identifier devWarns once and falls back to the local zone — the clamp alone would hide the mistake.
- **The default is a real value**, `Intl.DateTimeFormat().resolvedOptions().timeZone`, not an absence. That is what makes an SSR render match the client instead of silently disagreeing by a day.

## One state owner

A hook instance is **exclusive, not additive**. `<Calendar>` takes `instance` and the two genuinely-presentational props, and nothing else:

```tsx
const cal = useCalendar({ events, defaultView: "week" });
<Calendar instance={cal} />;

<Calendar />; // ✗ type error — instance is required
<Calendar instance={cal} events={ev} />; // ✗ type error — no second DATA channel
<Calendar instance={cal} view="week" />; // ✗ type error — no second VIEW channel
```

A second channel costs the same two things every time: props that are **silently dead** (whichever half is not driving reads them and nothing happens) and duplicates that can **disagree**. A dev-warn would be the wrong fix — it polices a state the type invented. The cost, paid deliberately: two statements instead of one, and a child component to render calendars in a `.map()`.

Enforced two ways: `pnpm state:check` parses `api-snapshot.md` for the structural facts, and `Calendar.test-d.tsx` asserts them where a caller feels them (every `@ts-expect-error` there must error, so a regression fails `pnpm typecheck`).

## Memoization

**`getTime()`, never `Date` identity.** A fresh `new Date(json.start)` per fetch is a new object holding the same instant, so an identity-keyed memo would recompute the whole layout on every render of a component that re-parses its data.

The layout key carries every field a re-render must be able to see — the positions **and** the primitives a chip prints (`title`, `color`, `disabled`), because the layout carries the event objects. The `leading` / `trailing` **node** slots are deliberately excluded, and that exclusion is what makes the memo work at all: `leading={<Indicator />}` builds a new element every render, so keying on node identity would invalidate the layout every frame.

## Responsive

Pure CSS, and **`cal.view` is never mutated.**

| View            | Narrow behaviour                                                                              |
| --------------- | --------------------------------------------------------------------------------------------- |
| `week`          | One column; the six non-focused day columns hide. Hour axis and all-day row intact.           |
| `month`         | Keeps its 7 columns; chips become coloured dots (the day's list is in the "+N more" popover). |
| `day`, `agenda` | Unchanged.                                                                                    |

The `@container` query lives on a **wrapper** `<div>`, because an element can never match a container query against its own container — that is the bug that left [`Pagination`](./pagination.md)'s `density` dead at the desktop tier for a week with every gate passing.

Because it is CSS-only there is **no** `ResizeObserver`, **no** first-paint flash, **no** hydration mismatch, **no** `effectiveView` — and a caller's view switcher never visibly jumps to "Day".

## Drag and keyboard

Move, resize and create — by pointer, by touch, and by keyboard. **Every path calls the same pure
functions**, so they cannot disagree about what a step means; only the input source differs.

| Gesture    | Handle                                     | Result                                                                           |
| ---------- | ------------------------------------------ | -------------------------------------------------------------------------------- |
| **Move**   | the chip body                              | preserves duration; an all-day event moves by whole **days** only                |
| **Resize** | a 6px zone at a block's top or bottom edge | floors at one `slotDuration`; dragging an edge past the opposite one **swaps**   |
| **Create** | an empty slot, or a day cell               | an upward sweep normalises rather than inverting; fires `onSlotClick` on release |

Month view supports **move** (by whole days) and **create** (a day sweep). It has no time axis, so it
has no resize.

### The nine rules it follows

1. A drag starts after a **4px threshold** (mouse) or a **250ms long-press** (touch), so a click is
   never a drag and a swipe still scrolls the week grid.
2. The **source stays in place at half opacity** — deliberately the same treatment the rest of the
   library's drag idiom uses.
3. A **ghost** renders at the snapped target, printing the time it will land on.
4. **Snap is in MINUTES; pixels are derived.** Never the reverse — that inversion is the entire reason
   no drag library was adopted, because a library that snaps the visual transform leaves the domain
   value to be computed a second time, in different units, in another file.
5. The ghost carries **`transition-none`** while dragging: a transition on a snapping element reads as
   lag.
6. **`canPlace` false → the ghost turns to an error ring with `cursor-not-allowed` and the drop is
   refused.** Nothing ever lands where the rules forbid, and there is no land-then-snap-back flicker.
7. **`Escape` restores** and fires nothing.
8. **Autoscroll** engages near the scrollport edge, at a rate proportional to the overshoot and capped
   per frame.
9. **Grab mode reuses all of the above's geometry.**

### Grab mode — the keyboard equivalent

Not optional, and not a lesser path: a pointer-only drag makes rescheduling unreachable, which fails
WCAG 2.1.1 (Keyboard). "Edit it in a dialog" is a different feature, not an equivalent.

| Keys                                | Action                                         |
| ----------------------------------- | ---------------------------------------------- |
| `Enter` / `Space` on a focused chip | pick it up — announced immediately             |
| `↑` / `↓`                           | move by one `slotDuration`                     |
| `←` / `→`                           | move by one day                                |
| `Shift`+`↑` / `Shift`+`↓`           | resize the **end** by one `slotDuration`       |
| `Enter`                             | confirm → `onEventChange`                      |
| `Escape`                            | cancel → nothing fires                         |
| blur while held                     | release — a mode must not survive losing focus |

One `aria-live="polite"` region per calendar carries the announcements. The pick-up is announced
**immediately** (it has to be heard before the arrows mean anything); each move is **debounced to the
last one within ~300ms**, because a held arrow repeats and an announcement per keystroke floods the
buffer until the useful one is unreachable.

**A `canPlace`-refused arrow press announces nothing and moves nothing** — a refused move should feel
like a wall, not an error.

### Touch

Chips carry `touch-action: manipulation`, never `none`: they cover most of the grid's surface, and
`none` would kill scroll-by-touch over all of it. The drag layer takes the gesture away from the
scroller in `touchmove` only **after** the long-press confirms — which is why a quick vertical swipe
over a chip still scrolls the week grid.

A `disabled` event is neither draggable, resizable, nor grabbable.

## Variants

**`size`** — the only variant axis. The default is named `md`, as everywhere in this library.

| Value              | Slot height | Month cell | Chip type     | Hour gutter |
| ------------------ | ----------- | ---------- | ------------- | ----------- |
| `sm`               | 32px        | 88px       | `text-xs`     | `w-12`      |
| **`md`** (default) | **40px**    | **104px**  | **`text-sm`** | **`w-14`**  |
| `lg`               | 48px        | 120px      | `text-sm`     | `w-16`      |

## States

- **today** — the day number goes `--color-text-brand-secondary` + semibold, with a `--color-bg-brand-solid` dot beside it. Absent when the focused period does not contain `now`.
- **outside month** — `--color-bg-sunken` + `--color-text-quaternary`. `bg-sunken`, **not** `bg-subtle`: that role is the hover wash at ~21 call sites, and a hover must go lighter in dark while a well must go darker. One token cannot do both.
- **slot hover** — `--color-bg-ghost-hover`, the one deliberately translucent surface role, because a slot rests with no fill and must step off an unknown host.
- **focus-visible** — the house 2px `--color-focus-ring` outline. **Inset** inside a grid cell (`-outline-offset-2`), because a cell's edge is its neighbour's too and an offset outline would paint over the grid line as a 2px rule.
- **now-line** — a 1px `--color-bg-brand-solid` rule spanning every column, capped by a dot at the grid's left edge, at `z-0` — **behind the events**. It marks a time, not a thing, so it must never cut across the chip you are reading; it still clears the empty grid and the slot hover wash, which are positioned with an auto z-index earlier in the DOM. The dot marks the axis, not the day: the header's brand disc already names today. Absent when `now` is outside the `hours` window or the visible range.
- **disabled event** — `--color-fg-disabled` + `pointer-events-none`. **No `opacity-*`**: a child's opacity composites _above_ the parent `outline`, so it eats an inset focus ring.
- **refused slot** (`canPlace` false) — `cursor-not-allowed`, `disabled`, and "(unavailable)" appended to the accessible name. It never fires.

**Z-index budget**, deliberately low so a [`Table`](./table.md)'s `z-3` thead and [`Tabs`](./tabs.md)' `z-4` sticky strip stay predictable: grid + now-line `z-0` · chips `z-1` · sticky gutter/all-day `z-3` · drag ghost `z-4`. `z-2` is vacant — the hover-lifted block that claimed it is gone.

## Tokens used

- `--color-bg-primary` — the all-day row and the hour gutter's own fill (so content scrolls under them)
- `--color-bg-sunken` — an outside-month cell
- `--color-bg-ghost-hover` — an empty slot's hover
- `--color-bg-brand-solid` — today's dot
- `--color-bg-brand-solid` — the now-line, and today's disc
- `--color-border-tertiary` — the sub-hour rule, one stop softer than `--color-border-secondary`
- `--color-border-secondary` — every grid hairline
- `--color-border-brand` — the drag ghost's ring and the grab-mode held ring
- `--color-text-primary` — a title
- `--color-text-tertiary` — a day number
- `--color-text-quaternary` — the weekday header, the hour labels, an outside-month day number
- `--color-text-brand-secondary` — today's day number
- `--color-fg-disabled` — a disabled chip
- `--color-border-error_subtle` — a `canPlace`-refused ghost
- `--color-focus-ring` — the focus-visible outline
- `--color-utility-*-soft` / `-fg` / `-border` / `-accent` — the six-tone chip fill, label, hairline and dot, from the shared axis
- `rounded-md` (6px) — chip corners
- `--shadow-lg` — the drag ghost
- `--text-xs`, `--text-sm` — chip and gutter type
- `--font-sans` — inherited family

## Accessibility

- The grid is a **`region` landmark** named `` `Calendar, ${periodLabel}` `` (or your `aria-label`), so a screen-reader user can find it and knows which period it shows without walking into it.
- **Every day cell is a `<button>` carrying its full date name** — a cell inherits no date from its position, so the name has to carry it. Era- and locale-aware.
- **Every chip is a `<button>`** whose name is _title, then time range, then day_: `"Standup, 09:00 – 10:00, Wednesday, 5 August"`. An all-day event reads `"All day"` rather than a bogus `00:00 – 00:00`.
- **A slot never `aria-hidden`s the caller's node.** A count `<Badge seamless>` in `trailing` is announced; a decorative node hides itself (`<Indicator>`) or has no accessible name (a bare `<svg>`). The chip's **own** continuation chevron on a clipped bar keeps `aria-hidden`, because it is the component's mark, not yours.
- A **refused** slot is genuinely `disabled` and says "(unavailable)" in its name.
- The **"+N more"** surface is a non-modal [`Popover`](./popover.md), so every row inside stays Tab-reachable with no focus trap.
- **Two dev tripwires**, both verified in a real browser and not only under Vitest: an event outside `hours` warns once per event, and a sticky strip with no scrollable ancestor warns via the shared `warnStickyNoScrollport` — a calendar dropped into an `overflow-hidden` panel would otherwise lose the gutter and the all-day row silently, with every gate green.

## Fixed by design (what we deliberately do NOT expose)

- **No `renderEvent` / any render prop.** The chip is `title` ＋ `color` ＋ `leading`/`trailing`, and that is the whole surface. A render prop would be a data→node carve-out to argue about; the slots express every case that has come up.
- **No compound parts.** `Calendar.Month` / `.Grid` / `.Cell` / `.Event` do not exist; `TIER_B` is empty and nothing here earns it.
- **No second data channel on `<Calendar>`** — see [One state owner](#one-state-owner).
- **No resources / multi-calendar lanes**, and **no event multi-select or bulk actions.** FullCalendar-Premium territory, and not asked for.
- **No `businessHours` tinting.** `canPlace` already owns the _rules_; the grey band is cosmetic and adds later without a breaking change.
- **No focusable resize HANDLES.** The two edge zones are `aria-hidden`; the keyboard path is
  `Shift`+arrow in grab mode. A third tab stop per event would swamp the grid.
- **Week and day open ON the now-line**, parked a third of the way down the scrollport so the next couple of hours are in view; with no line they open at `hours[0]`, or at 08:00 on the default window. **Mount only** — re-scrolling on navigation would yank the reader back every time they moved a week. This _reverses_ an earlier "no scroll-to-now" decision that was taken for baseline determinism: `now` is a config value that a story, test or SSR render is required to pin anyway, so the scroll is deterministic, while the old rule left the rule ~200px below the fold of a bounded grid where nobody ever saw it. The arithmetic is pure (`initialScrollTop` in `geometry.ts`); the view's only DOM read is `clientHeight`.
- **`seamless`: no.** A calendar is a full surface, never a control placed inside another control's slot, so it has nothing of its own that would fight a host (`docs/seamless-policy.md`).
- **No box of its own.** The surface is the caller's — usually a [`Card`](./card.md) — because a calendar is dropped into a page shell whose edge and elevation are already decided.
- **`className` is layout/spacing only** — it cannot restyle a chip or a grid line.

## Do / Don't

- ✅ Build the toolbar from `cal.periodLabel` / `prev` / `next` / `today` / `view` — that is what the hook is for.
- ✅ Pin `now` in every story, test and SSR render — for two reasons. It places the now-line and the opening scroll deterministically, and **an unpinned `now` advances every minute** (a caller-supplied one never does), so an unpinned baseline breaks daily _and_ drifts within a run.
- ✅ Use `serializeEvent` at the wire boundary. Never hand-pick between `toISOString()` and a date string.
- ✅ Set `hours` to the window that actually matters (`[8, 18]` for a work calendar) — a full-day grid opens on empty night.
- ✅ Give week and day a height (`min-h-0 flex-1`, `h-[640px]`); let month and agenda size themselves.
- ✅ Extend `CalendarEvent` with your own payload and read it back in the callbacks.
- ✅ Use `canPlace` for the rules rather than validating in `onEventChange` — a refused drop never
  happens, so there is nothing to undo and no flicker.
- ✅ Test the keyboard path. `Enter`, arrows, `Enter` is the whole feature for anyone not using a
  pointer.
- ❌ Don't call `toISOString()` on an all-day event's `start` — that is the wrong day everywhere east of UTC.
- ❌ Don't advance a date with `+86_400_000`; a DST day is 23 or 25 hours.
- ❌ Don't pass `events` or `view` to `<Calendar>` — they belong to the hook, and the type rejects them.
- ❌ Don't put the scroller on the `Card` itself in week view; a full-bleed Card that _is_ the scroller slides its `::after` hairline across the content.
- ❌ Don't reach for a `Dialog` for the "+N more" list — it traps focus and blanks the page to show three rows.
- ❌ Don't put `touch-action: none` on anything inside the grid — it kills scroll-by-touch over the
  whole surface, which is why the drag layer waits for a long-press instead.
