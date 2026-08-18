# DateCalendar · DateRangeCalendar

> The bare month grid — one date, or a range. No box, no label, no footer, no `commit`: whoever places it owns the surface.

- **Status:** ready
- **Primitive:** [react-day-picker](https://daypicker.dev) 10 — the `role="grid"` table and its roving
  focus. Base UI ships no date primitive; rdp is the same kind of hidden engine `useTable()` is for
  TanStack, contained to `src/lib/day-grid.tsx`, and **zero of its vocabulary is public**.
- **Import:** `import { DateCalendar, DateRangeCalendar } from "jenosize-ui"` · subpath `jenosize-ui/date-calendar`
- **Peer deps:** `date-fns` (>=4), `react-day-picker` (>=10) — both are real dependencies too, so a
  consumer installs nothing.

## Why this is its own component, not a `DatePicker` sibling

**It is the primitive, not a sibling.** `DatePicker` and `DateRangePicker` _are_ this grid plus a
`FieldFrame`, a read-only trigger, a `<DateInput>` row and a `<Popover>`. The composition runs one way
and always has: `date-picker` → `date-calendar`. **Nothing ever went the other way** — neither grid
imports a field, a popover, a preset or a picker, and neither has a `label`, a `commit`, a `footer`, an
`error` or a `placeholder`. Two contracts with nothing in common except a month grid were sharing one
folder and one spec.

And a standalone grid is not an edge case we tolerate — it is a **documented recommended use**. The
picker spec's Do list opens with it: _"✅ `<DateCalendar>` inside a `<Card>` when you want a permanently
visible grid"_ ([`date-picker.md`](./date-picker.md#do--dont)). A recommended use whose only demo was
the fourth tab of another component's kitchen sink, and whose only reference was two `###` tables under
someone else's `## Props`, is documented in name only.

It now has a page where the grid is **not behind a trigger**, which matters more here than anywhere
else in the library: a picker's grid is _portaled_, and a pixel baseline shoots the page at rest. Every
day state, the nav arrows going inert at `min`/`max`, the week-start axis and the roving focus were
unreachable by a screenshot and untabbable by a reader for as long as the grid lived inside a popover.

The direction is enforced, one way only: `jenosize-ui/date-calendar` does **not** re-export
`DatePicker`, and nothing under `src/components/date-calendar/` imports from
`src/components/date-picker/` — exactly as `DateInput` sits _beside_ the picker family rather than
inside it, and exactly as `ColorInput` now sits beside `ColorPicker`. Their shared engine lives in
`src/lib/` (`day-grid.tsx`, `day-grid-classes.ts`, `day-grid-adapter.ts`, `date-types.ts`), which is
what keeps a bare grid's dependency closure free of `popover`, `dialog`, `field` and `button`.

**Not `Calendar`.** The event calendar (slug `calendar`, sidebar row **Event calendar**) is a different
component with the _opposite_ serializer: its events are **instants**, and `toISOString()` is required
there. Every value here is **local midnight**, and `toISOString()` is this family's one banned call.
Same `Date` type, opposite meaning — see [`calendar.md`](./calendar.md).

## DateCalendar or DatePicker?

|              | `DateCalendar`                                                  | `DatePicker`                                                  |
| ------------ | --------------------------------------------------------------- | ------------------------------------------------------------- |
| **Is a**     | content block                                                   | form control                                                  |
| **Surface**  | none — the caller's `<Card>` / `<Popover>`                      | its own bar box ＋ a portalled popover                        |
| **Chrome**   | none                                                            | `label`, `hint`, `error`, `required`, `disabled`, `fullWidth` |
| **Commit**   | always instant                                                  | `commit="instant" \| "confirm"`                               |
| **Typing**   | none                                                            | a real `<DateInput>` row inside the popover                   |
| **Best for** | a permanently visible grid — a booking page, a scheduling panel | a date in a form row                                          |

## Anatomy

Two components, one layer. Both are **content**.

```
DateCalendar / DateRangeCalendar        ← grid only: no box, no footer, no chrome
 └─ [caption ‹ ›] [weekday row] [6 week rows]
```

**The grid draws no surface.** Whoever places it owns the box — `<Card>` in flow, `<Popover>` inside a
picker. That is what lets one grid serve both:

```tsx
<Card footer={<Button onClick={save}>Save</Button>}>
  <DateCalendar value={date} onValueChange={setDate} />
</Card>
```

There is no `variant`, no `bordered` and no `elevated` prop, and no colour axis: a date grid has one
accent and it is the brand.

## Usage

```tsx
import { useState } from "react";
import { DateCalendar, DateRangeCalendar, type DateRangeValue } from "jenosize-ui";

function Scheduling() {
  const [day, setDay] = useState<Date | null>(null);
  const [stay, setStay] = useState<DateRangeValue>({ start: null, end: null });

  return (
    <>
      {/* Always instant. Clicking the selected day clears it to null. */}
      <DateCalendar value={day} onValueChange={setDay} disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6} />

      {/* Two months, one pair of nav arrows. onValueChange is TOTAL — never null. */}
      <DateRangeCalendar value={stay} onValueChange={setStay} minNights={2} />
    </>
  );
}
```

### The value is a local-midnight `Date`

`toISOString()` is **banned** on one of these values. At Bangkok's +07,
`new Date(2026, 7, 5).toISOString()` is `"2026-08-04T17:00:00.000Z"` — the previous day. Serialize with
`format(d, "yyyy-MM-dd")`. See [`date-picker.md`](./date-picker.md#values) for the full argument; the
mirror rule holds for a calendar EVENT, whose `start`/`end` are instants and REQUIRE `toISOString()`.

### `minNights` / `maxNights` are NIGHT counts

Aug 1 → Aug 3 is 3 days and **2 nights**, and these bound the nights. A `+ 1` anywhere makes every
bound one night too strict, which is why `DateCalendar.test.tsx` asserts it explicitly — it is
invisible either way.

## Props

`DateCommonProps` — shared by both grids, and by the two pickers. Kept in both specs deliberately, so
neither page makes a reader open the other to learn what `min` does.

| Prop            | Type                                           | Default    | Description                                                                                                            |
| --------------- | ---------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `min`           | `Date`                                         | —          | Earliest selectable date (inclusive). Disables earlier days **and** stops navigation at its month.                     |
| `max`           | `Date`                                         | —          | Latest selectable date (inclusive). Same pair of effects.                                                              |
| `disabledDates` | `readonly Date[] \| ((date: Date) => boolean)` | —          | Blackout days beyond `min`/`max` — an array, or a predicate for a rule (weekends, holidays).                           |
| `locale`        | `Locale` (date-fns)                            | `enUS`     | Weekday names, the month caption and printed formats — **not** the week start. `import { th } from "date-fns/locale"`. |
| `weekStartsOn`  | `"locale" \| "sunday" \| … \| "saturday"`      | `"monday"` | Which day the grid's first column is. `"locale"` defers to the date-fns locale's own week start.                       |
| `era`           | `"ce" \| "be"`                                 | `"ce"`     | Year era shown in the caption and the year dropdown. **Display only** — emitted values stay CE.                        |
| `size`          | `"sm" \| "md" \| "lg"`                         | `"md"`     | Cell size / type scale: 32 · **40** · 44px.                                                                            |
| `defaultMonth`  | `Date`                                         | today      | Month shown when nothing is selected.                                                                                  |
| `labels`        | `DatePickerLabels`                             | —          | Per-instance copy override. ONE `datePicker` scope for both grids and both pickers — see `docs/i18n-policy.md`.        |
| `className`     | `string`                                       | —          | Layout/spacing only, merged via `cn()`. Never restyles a cell.                                                         |

### `DateCalendar`

| Prop            | Type                            | Default      | Description                                                                      |
| --------------- | ------------------------------- | ------------ | -------------------------------------------------------------------------------- |
| `value`         | `Date \| null`                  | —            | Controlled selection.                                                            |
| `defaultValue`  | `Date \| null`                  | `null`       | Uncontrolled initial selection.                                                  |
| `onValueChange` | `(value: Date \| null) => void` | —            | Every day click. `null` when the selected day is clicked again, which clears it. |
| `aria-label`    | `string`                        | `"Calendar"` | Names the grid's wrapping `role="group"`.                                        |

### `DateRangeCalendar`

| Prop            | Type                              | Default                 | Description                                                          |
| --------------- | --------------------------------- | ----------------------- | -------------------------------------------------------------------- |
| `value`         | `DateRangeValue \| null`          | —                       | Controlled selection. `{ start, end: null }` is the half-open state. |
| `defaultValue`  | `DateRangeValue \| null`          | `null`                  | Uncontrolled initial selection.                                      |
| `onValueChange` | `(value: DateRangeValue) => void` | —                       | Every day click. **Total** — never `null`.                           |
| `months`        | `1 \| 2`                          | `2`                     | Months side by side; wraps below at narrow container widths.         |
| `minNights`     | `number`                          | —                       | Minimum nights a range may span. A closer second click restarts it.  |
| `maxNights`     | `number`                          | —                       | Maximum nights a range may span.                                     |
| `aria-label`    | `string`                          | `"Date range calendar"` | Names the grid's wrapping `role="group"`.                            |

Data types (`DateRangeValue`, `Era`, `WeekStart`, `DateCalendarSize`) are documented once, in
[`date-picker.md`](./date-picker.md#data-types) — the range picker's value is the same type.

## Variants

- **`size`** — `sm` (32px cells) · **`md` (40px, default)** · `lg` (44px). The default is named `md`, as
  everywhere in this library.
- **`months`** (`DateRangeCalendar` only) — `1` · **`2`**. Two months share ONE pair of nav arrows, and
  the second wraps below in a narrow container (plain `flex-wrap`, deliberately not a container query —
  a contained root would collapse the `w-max` popup a picker places it in).
- No colour axis, no surface axis. See Anatomy.

## States

| State                  | Visual                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| day, rest              | no fill; `text-secondary` (gray-700) ＋ `font-normal` — a grid of values to choose between, not body copy                                                                                                                                                                                                                                                                                                 |
| day, hover             | `bg-ghost-hover` ＋ `font-medium` — the translucent role, because a day rests on an unknown surface                                                                                                                                                                                                                                                                                                       |
| day, focus-visible     | `outline-2 -outline-offset-2 outline-focus-ring`                                                                                                                                                                                                                                                                                                                                                          |
| day, selected          | `bg-brand-solid` ＋ `text-fg-white` ＋ `font-medium`; hover `bg-brand-solid_hover`                                                                                                                                                                                                                                                                                                                        |
| range start, half-open | the same brand chip, with no band yet — rdp emits no `range_*` class until BOTH ends are set, so `selected` paints this one                                                                                                                                                                                                                                                                               |
| range start / end      | the same brand chip, over the band                                                                                                                                                                                                                                                                                                                                                                        |
| range middle           | `bg-ghost-hover` on the CELL ＋ `font-medium`; hover `bg-selected`. **Neutral, not brand** — the accent belongs to the two ends alone, or the days the user actually chose have nothing to stand out against                                                                                                                                                                                              |
| today                  | `font-medium` ＋ a brand dot, and **no fill of its own** — the grid's two neutral washes are spent on the hover and the range band, and a third static one read as a permanently-hovered cell. The dot travels on a `--dot` custom property: `today` publishes it on the cell, `SELECTED_FILL` republishes it on the button, so it goes white on the chip by CASCADE rather than by a specificity contest |
| outside month          | `text-quaternary` (gray-500, 4.98:1). Deliberately NOT Untitled UI's `opacity-50`-over-secondary, which measures 2.58:1 — an outside day is clickable, so it owes AA, and gray-500 is the faintest stop that clears it                                                                                                                                                                                    |
| day, disabled          | `text-fg-disabled` ＋ `pointer-events-none`. **No `opacity-*`** — a child's opacity composites above the parent outline and eats an inset focus ring                                                                                                                                                                                                                                                      |
| nav arrow, boundary    | `aria-disabled` ＋ `text-fg-disabled` (rdp uses the attribute, never `disabled`, so a keyboard user can still hear where the range ends)                                                                                                                                                                                                                                                                  |

Every state above exists in light **and** `.dark`, and `pnpm contrast` gates each pair in both.

## Tokens used

- Surfaces: `bg-brand-solid`, `bg-brand-solid_hover`, `bg-ghost-hover`, `bg-selected`
- Foreground: `text-secondary`, `text-quaternary`, `text-fg-white`, `text-brand-secondary`,
  `text-fg-quaternary`, `text-fg-disabled`
- Edges / focus: `outline-focus-ring`
- Radius: `rounded-lg` (`CONTROL_RADIUS`) — the same corner every bar control uses, so a grid inside a
  popover matches the trigger that opened it

The grid's three neutral fills — a day's hover, today's marker, a range band — are the TRANSLUCENT
neutral pair (`bg-ghost-hover` 6% → `bg-selected` 10%), never the fixed `bg-secondary` /
`bg-tertiary` that resolve to the same ramp stops: **in dark `bg-secondary` IS `bg-primary_alt`**, so a
fixed band would vanish on every lifted `<Card>` (`shadow="sm"` and up, whose fill steps to
`bg-primary_alt`) — the surface an in-flow calendar is placed on.

## Accessibility

**From the engine, free:** the grid is a real `<table role="grid">` — `<th scope="col">` weekday
headers, `<td role="gridcell">` days, roving `tabIndex`, arrows by day/week, Home/End to week bounds,
PageUp/PageDown by month, Shift+PageUp/PageDown by year, Enter/Space to select. Every day button
carries a full date as its accessible name ("Wednesday, August 5th, 2026", era-shifted under `"be"`).

**Ours on top:**

- The root is given `role="group"` before an `aria-label` lands on it. rdp puts `aria-label` on a
  generic `<div>`, and `aria-label` on a roleless element is _prohibited_ (axe's
  `aria-prohibited-attr`) — it would fail the a11y gate and be dropped by the AT reading it. The group
  is only mounted when the caller actually names it, since the month grid inside already names itself.
- Under `era="be"` the accessible name is era-shifted too, via rdp's `labels` hooks. Without that the
  caption reads พ.ศ. and the screen reader reads ค.ศ. — the two disagreeing about the same cell, which
  is worse than either alone.
- **A disabled day is not focusable**, deliberately unlike `Tabs`. Tabs' roving focus is ours and lands
  on disabled tabs; here the focus model is the engine's, and it puts the real `disabled` attribute on
  the button and skips it. Matching Tabs would mean re-implementing rdp's focus model — fighting the
  engine rather than configuring it.

## Fixed by design (what we deliberately do NOT expose)

- **No `month` / `onMonthChange`.** The displayed month is rdp's own state, seeded by `defaultMonth`.
  The pickers drive it internally so a completed typed date can move the grid; a standalone grid has
  nothing to sync with, and exposing it would invite a controlled-month bug for no capability.
- **No `commit`, `footer` or `presets`.** Staging is a PICKER concern — there is nothing to cancel back
  to when the grid has no popover to dismiss. `DATE_PRESETS` needs a rail, which needs a footer.
- **No surface props.** See Anatomy: the box belongs to whoever places the grid.
- **No parts.** `DateCalendar.Day` does not exist, and there is no `children`. The grid renders from
  props; a per-day render override would leak rdp's day model into the public API.
- **No `showTime`.** A grid picks a date. To pick a time, use `DatePicker` with a time segment in
  `dateInputFormat`.
- **No rdp vocabulary.** `DateRange`, `Matcher`, `UI`, `DayFlag`, `ClassNames`, `Formatters` all die in
  `src/lib/day-grid.tsx`. A range is `{ start, end }`, matching every other range in the library.

## Do / Don't

- ✅ `<DateCalendar>` inside a `<Card>` when you want a permanently visible grid; `<DatePicker>` when it
  belongs in a form row.
- ✅ `disabledDates` as a predicate for a rule (weekends, holidays), as an array for specific days.
- ✅ Both halves of a bound — `min` and `max` disable days _and_ stop navigation, and one without the
  other lets a user reach a month where every day is dead.
- ❌ Never `toISOString()` a value. `format(d, "yyyy-MM-dd")`.
- ❌ Don't reach for `disabled` to grey out days — that name is the control-is-inert boolean everywhere
  else in the library, and these grids do not have it. It is `disabledDates`.
- ❌ Don't hand-roll a box around the grid with `rounded-lg border …`. That is `<Card>`.
- ❌ Don't add `minNights={1}` expecting "at least one day selected" — it is a NIGHT count, so `1` means
  check-out is the day after check-in.
