/**
 * Type probes for the two standalone grids — a **gate**, not a test file.
 *
 * It runs under `pnpm typecheck`, and every `@ts-expect-error` below MUST error: the moment a
 * guarantee regresses, the unused-directive becomes the compile failure. That inversion is the point —
 * a runtime test cannot assert that `<DateCalendar value="2026-08-05">` does not typecheck.
 *
 * The two things it holds that no other gate can:
 *
 * 1. **Values are `Date`s**, not ISO strings. `DateInput` is the family that speaks strings, and the
 *    two contracts ship side by side deliberately (see docs/components/date-input.md § DateInput or
 *    DatePicker?) — so the boundary between them has to be a compile error, not a convention.
 * 2. **react-day-picker's vocabulary really is contained.** A range is `{ start, end }`; rdp's own
 *    `{ from, to }` must be rejected here, which is what proves the adapter is the only crossing.
 */
import { DateCalendar } from "./DateCalendar";
import { DateRangeCalendar } from "./DateRangeCalendar";

import type { DateRangeValue } from "../../lib/date-types";

const aug5 = new Date(2026, 7, 5);
const aug9 = new Date(2026, 7, 9);

export function Probe() {
  /* ── values are Dates ─────────────────────────────────────────────────────────────────────── */

  const single = (
    <>
      <DateCalendar value={aug5} onValueChange={(v: Date | null) => v?.getFullYear()} />
      <DateCalendar value={null} />
      <DateCalendar defaultValue={aug5} />
      {/* @ts-expect-error — an ISO string is `DateInput`'s contract, not this one */}
      <DateCalendar value="2026-08-05" />
      {/* @ts-expect-error — nor a timestamp */}
      <DateCalendar value={1_785_000_000_000} />
    </>
  );

  /* ── the range shape is OURS ───────────────────────────────────────────────────────────────── */

  const range: DateRangeValue = { start: aug5, end: aug9 };
  const halfOpen: DateRangeValue = { start: aug5, end: null };

  const ranges = (
    <>
      <DateRangeCalendar value={range} onValueChange={(v: DateRangeValue) => v.start?.getDate()} />
      <DateRangeCalendar value={halfOpen} />
      {/* @ts-expect-error — react-day-picker's `{ from, to }` never leaves `day-grid.tsx` */}
      <DateRangeCalendar value={{ from: aug5, to: aug9 }} />
      {/* @ts-expect-error — a range picker's value is never a bare Date */}
      <DateRangeCalendar value={aug5} />
      {/* `onValueChange` is TOTAL — an empty range is `{start:null,end:null}`, never `null`. Reading
          `v.start` with NO null check is the assertion; a nullable param would error here. (A
          `@ts-expect-error` cannot state this: a handler declared with a WIDER param is legally
          assignable, so the negative form would not error and the directive would go unused.) */}
      <DateRangeCalendar onValueChange={(v) => v.start?.getDate()} />
    </>
  );

  /* ── the bounded enums stay bounded ────────────────────────────────────────────────────────── */

  const enums = (
    <>
      <DateCalendar size="sm" era="be" />
      <DateCalendar size="lg" era="ce" />
      {/* @ts-expect-error — `era` is a closed union, not a string */}
      <DateCalendar era="buddhist" />
      {/* @ts-expect-error — the toggle ladder is sm/md/lg; there is no `xs` */}
      <DateCalendar size="xs" />
      <DateRangeCalendar months={1} />
      <DateRangeCalendar months={2} />
      {/* @ts-expect-error — two months is the maximum; three is not a layout this grid has */}
      <DateRangeCalendar months={3} />
    </>
  );

  /* ── `min`/`max` are Dates; `disabledDates` is an array OR a predicate ─────────────────────── */

  const bounds = (
    <>
      <DateCalendar min={aug5} max={aug9} disabledDates={[aug5]} />
      <DateCalendar disabledDates={(d) => d.getDay() === 0} />
      {/* @ts-expect-error — a bound is a Date, not the ISO string DateInput takes */}
      <DateCalendar min="2026-08-05" />
      {/* @ts-expect-error — `disabled` is the control-is-inert boolean; the day list is `disabledDates` */}
      <DateCalendar disabled />
    </>
  );

  /* ── the two grids are GRID ONLY — chrome comes from the surface around them ───────────────── */

  const chromeless = (
    <>
      {/* @ts-expect-error — staging a draft is a PICKER concern (`DatePicker`'s `commit`) */}
      <DateCalendar commit="confirm" />
      {/* @ts-expect-error — a footer belongs to the `<Card>`/`<Popover>` that places the grid */}
      <DateCalendar footer={<span />} />
      {/* @ts-expect-error — a preset rail is chrome, so it lives on `DateRangePicker` only */}
      <DateRangeCalendar presets={[]} />
      {/* @ts-expect-error — no controlled month/onMonthChange pair: nothing has needed one */}
      <DateCalendar month={aug5} />
    </>
  );

  return (
    <>
      {single}
      {ranges}
      {enums}
      {bounds}
      {chromeless}
    </>
  );
}
