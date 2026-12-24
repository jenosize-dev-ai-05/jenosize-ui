# DatePicker · DateRangePicker

> Pick a date or a date range as a **field with a popover** holding a typed row above a month grid.

- **Status:** ready
- **Primitive:** [react-day-picker](https://daypicker.dev) 10 (the grid, its `role="grid"` table and its
  roving focus) ＋ our own `<Popover>` on Base UI, `<DateInput>` for the typed row, and `FieldFrame` /
  `FieldShell` for the field chrome. Base UI ships no date primitive; rdp is the same kind of hidden
  engine `useTable()` is for TanStack — **zero of its vocabulary is public**.
- **Import:** `import { DatePicker, DateRangePicker, DATE_PRESETS } from "jenosize-ui"` · subpath `jenosize-ui/date-picker`
- **Peer deps:** `@base-ui/react`, `date-fns` (>=4), `react-day-picker` (>=10) — the last two are real
  dependencies too, so a consumer installs nothing; the optional peer is only there so an app pinning
  its own copy wins and pnpm dedupes to one.

## DateInput or DatePicker?

Both ship, and they are **deliberately different components with different value contracts**. The
inconsistency is intentional — a reader who discovers it by surprise will assume it is a bug, so:

|              | `DateInput`                                                              | `DatePicker`                                                                                |
| ------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| **Value**    | ISO **string** (`"2026-08-05"`)                                          | **`Date`** (local midnight)                                                                 |
| **Entry**    | typed segments only                                                      | pick from a grid, or type inside the popover                                                |
| **Best for** | dense forms, DOB, keyboard-first data entry, a value you serialize as-is | choosing a date you need to _see in context_ — bookings, ranges, anything relative to today |
| **Range**    | none                                                                     | `DateRangePicker`                                                                           |
| **Presets**  | none                                                                     | `DATE_PRESETS`                                                                              |
| **Deps**     | none                                                                     | date-fns ＋ react-day-picker                                                                |

`DatePicker` **uses** `<DateInput>` for its typed row rather than reimplementing segments, so the two
are one family in practice: `DateInput` is the field, `DatePicker` is the field plus the grid.

## And the bare grid?

`DateCalendar` / `DateRangeCalendar` are their own component — see
[`date-calendar.md`](./date-calendar.md). `DatePicker` **is** that grid behind a trigger, and the import
runs one way only: nothing under `date-calendar/` reaches into this folder.

## Anatomy

Two components, one shape: a field that opens a popover around the grid.

```
DatePicker / DateRangePicker
 ├─ FieldFrame          label + required * + help tooltip + hint/error
 │   └─ FieldShell      the bar box (edge, focus, invalid, the four caller slots)
 │       └─ <button>    read-only trigger: the formatted label + a calendar glyph
 └─ Popover             (portalled)
     ├─ <DateInput>     the typed row — two of them, named, on the range picker
     ├─ [preset rail]   DateRangePicker + `presets` only
     ├─ the grid        DateCalendar / DateRangeCalendar — see date-calendar.md
     └─ [Cancel Apply]  `commit="confirm"` only, through Popover's `footer`
```

**The grid draws no surface** — this popover owns the box, and a `<Card>` owns it in flow, which is what
lets one grid serve both. Full argument in [`date-calendar.md`](./date-calendar.md#anatomy).

## Usage

```tsx
import { useState } from "react";
import { DatePicker, DateRangePicker, DATE_PRESETS, type DateRangeValue } from "jenosize-ui";

function Booking() {
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [period, setPeriod] = useState<DateRangeValue>({ start: null, end: null });

  return (
    <>
      {/* A field. Commits on click, closes, done. */}
      <DatePicker label="Check in" value={checkIn} onValueChange={setCheckIn} min={new Date()} hint="Today or later" />

      {/* A staged range with a quick-range rail — the analytics-toolbar shape. */}
      <DateRangePicker label="Reporting period" value={period} onValueChange={setPeriod} presets={DATE_PRESETS} commit="confirm" />
    </>
  );
}
```

## Props

`DateCommonProps` — shared by **all four**. Every one of the four also accepts these.

| Prop            | Type                                           | Default    | Description                                                                                                            |
| --------------- | ---------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `min`           | `Date`                                         | —          | Earliest selectable date (inclusive). Disables earlier days **and** stops navigation at its month.                     |
| `max`           | `Date`                                         | —          | Latest selectable date (inclusive). Same pair of effects.                                                              |
| `disabledDates` | `readonly Date[] \| ((date: Date) => boolean)` | —          | Blackout days beyond `min`/`max` — an array, or a predicate for a rule (weekends, holidays).                           |
| `locale`        | `Locale` (date-fns)                            | `enUS`     | Weekday names, the month caption and printed formats — **not** the week start. `import { th } from "date-fns/locale"`. |
| `weekStartsOn`  | `"locale" \| "sunday" \| … \| "saturday"`      | `"monday"` | Which day the grid's first column is. `"locale"` defers to the date-fns locale's own week start.                       |
| `era`           | `"ce" \| "be"`                                 | `"ce"`     | Year era shown in the caption, the year dropdown and the typed row. **Display only** — values stay CE.                 |
| `size`          | `"sm" \| "md" \| "lg"`                         | `"md"`     | Cell size / type scale: 32 · **40** · 44px.                                                                            |
| `defaultMonth`  | `Date`                                         | today      | Month shown when nothing is selected.                                                                                  |
| `className`     | `string`                                       | —          | Layout/spacing only, merged via `cn()`. Never restyles a cell.                                                         |

### `DateCalendar`

**Moved — see [`date-calendar.md`](./date-calendar.md).** The grid is the primitive this picker
composes, not a sibling of it: no label, no `commit`, no footer, no error, and the import goes one way
only. It ships from `src/components/date-calendar/` with its own spec, its own page and its own subpath
(`jenosize-ui/date-calendar`), the way `DateInput` sits beside this family rather than inside it. Every
grid prop below is passed straight through to it.

### `DateRangeCalendar`

**Moved — see [`date-calendar.md`](./date-calendar.md).**

### `DatePicker`

| Prop                             | Type                                     | Default         | Description                                                                                                                                                                                                                                                             |
| -------------------------------- | ---------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                          | `Date \| null`                           | —               | Controlled selection.                                                                                                                                                                                                                                                   |
| `defaultValue`                   | `Date \| null`                           | `null`          | Uncontrolled initial selection.                                                                                                                                                                                                                                         |
| `onValueChange`                  | `(value: Date \| null) => void`          | —               | Fires when the value **commits** (see `commit`).                                                                                                                                                                                                                        |
| `format`                         | `string`                                 | derived         | The trigger's label, in **date-fns display** tokens. Default: `"MMM d, yyyy"` (＋ time).                                                                                                                                                                                |
| `dateInputFormat`                | `string`                                 | `"MM/dd/yyyy"`  | The typed row, in the **segment** token table. Also the single source of TIME presence.                                                                                                                                                                                 |
| `commit`                         | `"instant" \| "confirm"`                 | `"instant"`     | Commit on each grid click, or stage a draft behind Cancel/Apply.                                                                                                                                                                                                        |
| `placeholder`                    | `string`                                 | `"Select date"` | Trigger text when there is no value.                                                                                                                                                                                                                                    |
| `side`                           | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"`      | Side the popover opens on. Flips on collision.                                                                                                                                                                                                                          |
| `align`                          | `"start" \| "center" \| "end"`           | `"start"`       | Alignment along that side.                                                                                                                                                                                                                                              |
| `label`                          | `string`                                 | —               | Visible label, associated with the trigger via `aria-labelledby`.                                                                                                                                                                                                       |
| `tooltip`                        | `string`                                 | —               | Help-circle tooltip after the label (title line).                                                                                                                                                                                                                       |
| `tooltipDescription`             | `string`                                 | —               | Secondary line in that tooltip.                                                                                                                                                                                                                                         |
| `hint`                           | `React.ReactNode`                        | —               | Helper text under the field. Hidden while an `error` shows.                                                                                                                                                                                                             |
| `required`                       | `boolean`                                | `false`         | Required for submission: a visible `*` ＋ "required" in the trigger's name.                                                                                                                                                                                             |
| `hideRequiredIndicator`          | `boolean`                                | `false`         | Drop the `*` and the spoken word, keep form validity.                                                                                                                                                                                                                   |
| `invalid`                        | `boolean`                                | `false`         | Error edge ＋ ring ＋ `aria-invalid`.                                                                                                                                                                                                                                   |
| `error`                          | `string`                                 | —               | Error message. A non-empty value also implies `invalid`.                                                                                                                                                                                                                |
| `disabled`                       | `boolean`                                | `false`         | Blocks the trigger; the popover cannot open.                                                                                                                                                                                                                            |
| `fullWidth`                      | `boolean`                                | `true`          | Whether the field column takes `w-full`. Only **observable** where the parent would otherwise let the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either way. Bound the field with a width in `className` (`w-64`, `max-w-56`). |
| `leading` / `trailing`           | `React.ReactNode`                        | —               | Caller slots: a node renders as an icon, a string as a muted text affix.                                                                                                                                                                                                |
| `leadingAddon` / `trailingAddon` | `React.ReactNode`                        | —               | Bordered/interactive segment flush to that edge. @see `InputAddon`                                                                                                                                                                                                      |
| `name`                           | `string`                                 | —               | Name of the hidden ISO input, for uncontrolled form posts.                                                                                                                                                                                                              |
| `id`                             | `string`                                 | —               | Id of the field group.                                                                                                                                                                                                                                                  |

### `DateRangePicker`

Everything `DatePicker` has, with a range value plus:

| Prop            | Type                              | Default          | Description                                                            |
| --------------- | --------------------------------- | ---------------- | ---------------------------------------------------------------------- |
| `value`         | `DateRangeValue \| null`          | —                | Controlled selection.                                                  |
| `defaultValue`  | `DateRangeValue \| null`          | `null`           | Uncontrolled initial selection.                                        |
| `onValueChange` | `(value: DateRangeValue) => void` | —                | Fires on commit. **Total** — never `null`.                             |
| `presets`       | `readonly DatePreset[]`           | —                | Quick-range rail. Pass `DATE_PRESETS`, or extend it. Omit for no rail. |
| `months`        | `1 \| 2`                          | `2`              | Months side by side in the popover.                                    |
| `minNights`     | `number`                          | —                | Minimum nights a range may span.                                       |
| `maxNights`     | `number`                          | —                | Maximum nights a range may span.                                       |
| `placeholder`   | `string`                          | `"Select dates"` | Trigger text when there is no range.                                   |

### Data types

`DateRangeValue` — `start`/`end`, matching every other range concept in the library. Both members are
nullable rather than the range itself being `| null`, because a half-open range is a real state (after
one click) and so is "all time".

| Member  | Type           | Description             |
| ------- | -------------- | ----------------------- |
| `start` | `Date \| null` | The first day, or none. |
| `end`   | `Date \| null` | The last day, or none.  |

**What the trigger prints:** `"Aug 5 – Aug 9, 2026"` with both ends, `"Aug 5, 2026 –"` while half-open
(the trailing dash says "pick the other end"), and **one date** when both ends land on the same day —
`{ start: Aug 15, end: Aug 15 }` reads `"Aug 15, 2026"`, not the same string twice. The value keeps both
ends; only the label collapses, and only when the two ends print identically **and** fall on the same
calendar day — so a datetime range across one day (`09:00 – 17:00`) still prints both.

`DatePreset` — one row of the quick-range rail.

| Member  | Type                                       | Description                                                                            |
| ------- | ------------------------------------------ | -------------------------------------------------------------------------------------- |
| `label` | `string`                                   | The rail button's text.                                                                |
| `range` | `DateRangeValue \| (() => DateRangeValue)` | A literal range, or a **thunk**. Use a thunk for anything relative to now (see below). |

`DATE_PRESETS` — the house list, every member a thunk: **Today · Yesterday · This week · Last week ·
This month · Last month · This year · Last year · All time**. `All time` resolves to
`{ start: null, end: null }`.

```tsx
// Extend rather than replace. A THUNK, because a literal evaluated at module load
// freezes "today" at the moment the bundle was imported.
<DateRangePicker presets={[...DATE_PRESETS, { label: "This quarter", range: () => myQuarter() }]} />
```

## Why two format props

`format` is **date-fns display tokens** — the whole vocabulary (`MMM`, `EEEE`, `do`). `dateInputFormat`
is the **closed segment table** `<DateInput>` speaks (`yyyy MM dd HH hh a mm ss`, plus literal
punctuation). One string cannot be both, because `MMM` is a legal display token and an illegal segment:
a month _name_ would be a listbox, not a spinbutton, so `parseFormat` rejects it.

So the prop names the component it feeds. `format`'s default is **derived** from `dateInputFormat`
(`"MMM d, yyyy"`, plus `" HH:mm"` when the segments carry time) so the two cannot silently disagree —
and a caller-supplied pair that _does_ disagree about time **warns in dev**, because otherwise the
trigger prints a clock the popover offers no way to change.

## Time has no prop

It is derived from `dateInputFormat`. `dateInputFormat="dd/MM/yyyy HH:mm"` gives a picker with time, in
the same typed row, and the trigger's derived `format` prints it. There is no `time`, no `showTime`, no
`timeStep`, and no separate time control anywhere in the popover.

A grid click on a datetime picker **preserves the clock already in the draft** — changing the day is not
a reset to 00:00.

## Values are local-midnight `Date`s

`onValueChange` and the hidden form input both read the **local calendar fields**. Never
`toISOString()`:

```ts
// At Bangkok's +07 —
new Date(2026, 7, 5).toISOString(); // "2026-08-04T17:00:00.000Z"  🔴 renders Aug 4
format(new Date(2026, 7, 5), "yyyy-MM-dd"); // "2026-08-05"        ✅
```

If you serialize the value yourself, use `format(d, "yyyy-MM-dd")` (or `toWireDate` from the calendar
family). Copying `toISOString()` into a submit handler undoes the whole contract.

> The ban is for **date-only** values, which is everything here. A calendar _event_'s `start`/`end` are
> **instants** and `toISOString()` is the _required_ serializer there — same `Date` type, opposite
> serializers, decided by what the value means. See `docs/components/calendar.md`.

## Era is display only

`era="be"` prints พ.ศ. (= ค.ศ. + 543) in the caption, the year dropdown, the typed row's year segment
**and every day's accessible name**, so the glyphs and the screen reader never disagree. Every emitted
`Date` is still CE — exactly `DateInput`'s contract.

Implementation note: the era shifts the **format pattern**, not the date. Shifting the `Date` would
corrupt a leap day (2024-02-29 in 2567, which is not a leap year, silently rolls to Mar 1).

## Variants

- **`size`** — `sm` (32px cells, `text-xs`) · **`md`** (40px, `text-sm`) · `lg` (44px, `text-md`). The
  pickers' trigger takes the matching bar height from `control-size.ts`, so it is pixel-identical to a
  `<Select>` beside it. The default is named `md` as everywhere in this library.
- **`commit`** — `instant` · `confirm`. ONE union, not two booleans: the "neither" state gets a name and
  the default is a real member.
- **`months`** (`DateRangePicker` only) — `1` · **`2`**, passed through to the grid.
- No colour axis. A date grid has one accent, and it is the brand.

## States

| State               | Visual                                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| trigger, rest       | the shared bar box: `outline-1 -outline-offset-1 outline-primary`, `shadow-xs`                           |
| trigger, focus/open | `outline-2 outline-focus-ring` — the open state is read off the trigger's `data-popup-open` with `has-*` |
| trigger, invalid    | `outline-error_subtle`, focus/open ring `outline-focus-ring-error`                                       |
| trigger, disabled   | `opacity-50` ＋ `cursor-not-allowed`, on the SHELL (never on the button — see above)                     |
| trigger, empty      | `text-quaternary` placeholder                                                                            |

The grid's own day states — rest, hover, selected, the range band's three parts, today, outside-month,
disabled, and the boundary nav arrow — are in
[`date-calendar.md`](./date-calendar.md#states), because they belong to the component that draws them.

Every state above exists in light **and** `.dark`, and `pnpm contrast` gates each pair in both.

## Tokens used

- Surfaces: `bg-primary`, `bg-brand-solid`, `bg-brand-solid_hover`, `bg-ghost-hover`, `bg-selected`
- Foreground: `text-primary`, `text-fg-white`, `text-brand-secondary`, `text-quaternary`, `text-tertiary`,
  `text-secondary`, `text-fg-quaternary`, `text-fg-disabled`, `text-error-primary`

The grid's three neutral fills — a day's hover, today's pill, a range band — are the TRANSLUCENT
neutral pair (`bg-ghost-hover` 6% → `bg-selected` 10%), never the fixed `bg-secondary` /
`bg-tertiary` that resolve to the same ramp stops: **in dark `bg-secondary` IS `bg-primary_alt`**, so a
fixed band would vanish on every lifted `<Card>` (`shadow="sm"` and up, whose fill steps to
`bg-primary_alt`) — the surface the in-flow calendars are placed on.

- Edges: `border-secondary`, `outline-primary`, `outline-error_subtle`, `outline-focus-ring`,
  `outline-focus-ring-error`
- Radius/elevation: `rounded-lg` (`CONTROL_RADIUS`), `shadow-xs`, and the popover's own
  `shadow-lg ring-secondary_alt`

## Accessibility

**From the engine, free:** the grid is a real `<table role="grid">` — `<th scope="col">` weekday
headers, `<td role="gridcell">` days, roving `tabIndex`, arrows by day/week, Home/End to week bounds,
PageUp/PageDown by month, Shift+PageUp/PageDown by year, Enter/Space to select. Every day button
carries a full date as its accessible name ("Wednesday, August 5th, 2026", era-shifted under `"be"`).

**What we add:**

- The trigger is `aria-haspopup="dialog"` ＋ `aria-expanded` (Base UI), and its accessible name is the
  **label ＋ the current value** (＋ "required"). `aria-labelledby` _replaces_ a button's text, so
  pointing it at the label alone would announce "Check in, button, collapsed" and never say what is
  selected.
- `required` rides in that name rather than in `aria-required`: **that attribute is not allowed on
  `role="button"`** (axe `aria-allowed-attr`), exactly as it is not allowed on a CheckboxGroup's
  `role="group"`. The hidden input carries the real `required` for form validity.
- The hint/error are wired to the **trigger** via explicit `messageId`s. Base UI's automatic
  `aria-describedby` lands on the control it registered — here a hidden input no screen reader ever
  visits — so without this the field turned red and said why to sighted users only.
- A caller `aria-label` on a calendar mounts a `role="group"` around the grid. `aria-label` on a
  generic `<div>` is _prohibited_ and dropped by AT, so naming it requires giving it a role.
- The range picker's two typed rows sit in named `role="group"`s ("Start date" / "End date") — two
  identical "Month, Day, Year" triples are otherwise indistinguishable.
- `commit="confirm"` renders a real Cancel/Apply action row through `Popover`'s `footer`, and the
  popover is **non-modal**, so Tab reaches the rail and the footer without a focus trap.

**One deliberate divergence from `Tabs`:** a **disabled day is not focusable**, and arrow keys skip it.
`Tabs` deliberately lands on a disabled tab, but there the roving focus is ours; here it is the engine's
— rdp puts the real `disabled` attribute on the button and its `getNextFocus` recursion skips it.
Matching Tabs would mean overriding `DayButton` _and_ re-implementing the focus model, i.e. fighting the
engine rather than configuring it.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts.** Both are flat (`TIER_A`): there is no `DatePicker.Trigger` and no `children`.
- **No react-day-picker vocabulary.** `DayPicker`, `DateRange`, `Matcher`, `UI`, `DayFlag`,
  `SelectionState`, `ClassNames`, `Formatters`, `Labels` — none appear in a type, a prop, an example or a
  snippet. Our range is `{ start, end }`; rdp's `{ from, to }` dies at the adapter. Grep-gated.
- **No `month`/`onMonthChange` pair.** `defaultMonth` seeds the view; these pickers drive the grid's
  month internally so a completed typed date can move it, and nothing needs to drive it from outside.
- **`weekStartsOn` is a real prop, defaulting to Monday in every locale** — this _reverses_ an earlier
  "the `Locale` already carries one" rule. CLDR puts `enUS`, `ja` **and `th`** on Sunday, so deferring to
  the locale meant Sunday for most callers and split the working week across two rows; and switching a UI
  to Thai should change the weekday NAMES, not reflow the grid. `weekStartsOn="locale"` hands the decision
  back. Shared with [`Calendar`](./calendar.md) through `WeekStart` in `src/lib/date.ts`, so the two
  families cannot drift. `DATE_PRESETS`' week entries use the same default.
- **No separate time control**, no `showTime`, no `timeStep` — see _Time has no prop_.
- **No `presets` on `DatePicker`.** A single date has no "last 7 days", and a lone `Today` is a button,
  not a rail.
- **Nothing pushed down to the grid.** `commit`, `footer` and `presets` stop here: staging is a picker
  concern, and there is nothing to cancel back to in a grid with no popover to dismiss.
- **No `onCancel`/`onApply` pair.** Cancel is not a callback: it discards the draft and closes. That
  shape would encode one question as two props and make presence imply UI.
- **No `showWeekNumbers`, `fixedWeeks` or `captionLayout`.** `fixedWeeks` is always on (a six-row grid,
  so a 5-row month next to a 6-row one does not jump the popover's height) and `captionLayout` is derived
  — a year dropdown appears exactly when `min`/`max` span more than two years, because over an unbounded
  range it would be a 100-item list.
- **No `arrow` on the popover.** No house floating surface has ever drawn one.
- **Seamless: no.** These are field-scale controls with their own popover, not something that embeds
  flush inside another control's add-on slot. There is no host box to defer to, and a grid inside an
  `<Input>` add-on is not a shape this library has.
- **Emptying the typed row CLEARS.** Backspace through every date segment (`DD/MM/YYYY`) and the draft
  is `null`: Apply commits `null` (`{ start: null, end: null }` when both range rows are emptied; one
  row emptied leaves the other end, the same half-open shape a single grid click makes), `instant`
  emits it on the keystroke that emptied the last segment, and the trigger goes back to its
  placeholder. A **half-typed** row — one segment deleted to retype it — is still ignored, because the
  field has not finished saying anything. The two look identical from outside (`<DateInput>` emits
  `null` for both), so the row reports the clearing on a separate internal channel
  (`date-input/report.ts`, beside the impossible-date report) rather than through a public prop. Before
  0.3.4 both `null`s were dropped alike and Apply silently re-committed the old date.
- **Bounds have two walls.** The typed row's `<DateInput>` reports a date outside `min`/`max`
  (`outOfRange`, see `docs/components/date-input.md`) and disables Apply; the grid's disabled matcher
  **plus** a draft-level guard still refuse an out-of-range or `disabledDates` day, because the field knows
  nothing about `disabledDates`.

## Do / Don't

- ✅ `<DatePicker>` when a date belongs in a form row; `<DateCalendar>` — [its own spec](./date-calendar.md) —
  when you want a permanently visible grid.
- ✅ Serialize with `format(d, "yyyy-MM-dd")`.
- ✅ Pass a **thunk** for any preset relative to now.
- ✅ Reach for `commit="confirm"` when a change is expensive (a report re-query), `instant` otherwise.
- ❌ Never `toISOString()` on one of these values.
- ❌ Don't set `format` to print a time `dateInputFormat` cannot type — it warns, and the trigger would
  show a clock nobody can edit.
- ❌ Don't hand-roll a month grid, or a card around one; compose `<Card>` ＋ `<DateCalendar>` (see [`date-calendar.md`](./date-calendar.md)).
- ❌ Don't expect `era` to change the emitted value. It never does.
