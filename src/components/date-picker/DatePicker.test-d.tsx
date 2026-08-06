/**
 * Type probes for the two pickers — a **gate**, not a test file. Every `@ts-expect-error` MUST error
 * under `pnpm typecheck`; the moment a guarantee regresses, the unused directive is the failure.
 *
 * What it holds that no runtime test can:
 *
 * 1. **`presets` exists on the RANGE picker only.** A single date has no "last 7 days", so the prop is
 *    absent from the type rather than accepted-and-ignored.
 * 2. **The two value shapes cannot be swapped.**
 * 3. **`commit` is a closed union**, so a typo is a compile error rather than a silently instant picker.
 * 4. **The Field contract is present on both** — the same fan-out `pnpm field:check` gates
 *    structurally, asserted here where a caller actually feels it.
 */
import { DatePicker } from "./DatePicker";
import { DateRangePicker } from "./DateRangePicker";
import { DATE_PRESETS } from "./presets";

import type { DateRangeValue } from "./types";

const aug5 = new Date(2026, 7, 5);
const aug9 = new Date(2026, 7, 9);
const range: DateRangeValue = { start: aug5, end: aug9 };

export function Probe() {
  /* ── values ───────────────────────────────────────────────────────────────────────────────────── */

  const values = (
    <>
      <DatePicker value={aug5} onValueChange={(v: Date | null) => v?.getDate()} />
      <DatePicker value={null} defaultValue={aug5} />
      <DateRangePicker value={range} onValueChange={(v: DateRangeValue) => v.start?.getDate()} />
      <DateRangePicker value={{ start: aug5, end: null }} />

      {/* @ts-expect-error — an ISO string is `DateInput`'s contract, not this family's */}
      <DatePicker value="2026-08-05" />
      {/* @ts-expect-error — a range picker's value is never a bare Date */}
      <DateRangePicker value={aug5} />
      {/* @ts-expect-error — a single picker's value is never a range */}
      <DatePicker value={range} />
      {/* @ts-expect-error — react-day-picker's `{ from, to }` never leaves `day-picker.tsx` */}
      <DateRangePicker value={{ from: aug5, to: aug9 }} />
    </>
  );

  /* ── presets are RANGE-only ────────────────────────────────────────────────────────────────────── */

  const presets = (
    <>
      <DateRangePicker presets={DATE_PRESETS} />
      <DateRangePicker presets={[...DATE_PRESETS, { label: "This quarter", range: () => range }]} />
      {/* @ts-expect-error — a lone `Today` is a button, not a rail: `DatePicker` has no `presets` */}
      <DatePicker presets={DATE_PRESETS} />
      {/* @ts-expect-error — a preset's `range` is a DateRangeValue or a thunk, never a bare Date */}
      <DateRangePicker presets={[{ label: "Nope", range: aug5 }]} />
    </>
  );

  /* ── the bounded enums ─────────────────────────────────────────────────────────────────────────── */

  const enums = (
    <>
      <DatePicker commit="instant" side="top" align="end" size="sm" era="be" />
      <DatePicker commit="confirm" />
      {/* @ts-expect-error — `commit` is a closed union; a typo must not degrade to "instant" */}
      <DatePicker commit="apply" />
      {/* @ts-expect-error — there is no third commit mode */}
      <DatePicker commit={true} />
      {/* @ts-expect-error — `side` comes from Popover's own union */}
      <DatePicker side="above" />
      <DateRangePicker months={1} minNights={2} maxNights={30} />
      {/* @ts-expect-error — two months is the maximum the popover lays out */}
      <DateRangePicker months={3} />
      {/* @ts-expect-error — nights are a count, not a Date */}
      <DateRangePicker minNights={aug5} />
    </>
  );

  /* ── the whole Field contract, on BOTH ─────────────────────────────────────────────────────────── */

  const field = (
    <>
      <DatePicker
        label="Check in"
        tooltip="Why"
        tooltipDescription="More"
        hint="A hint"
        required
        hideRequiredIndicator
        invalid
        error="Nope"
        disabled
        fullWidth
        className="mt-2"
        name="checkin"
        id="checkin"
        leading={<span />}
        trailing="UTC"
        leadingAddon={<span />}
        trailingAddon={<span />}
      />
      <DateRangePicker
        label="Stay"
        tooltip="Why"
        tooltipDescription="More"
        hint="A hint"
        required
        hideRequiredIndicator
        invalid
        error="Nope"
        disabled
        fullWidth
        className="mt-2"
        name="stay"
        id="stay"
        leading={<span />}
        trailing="UTC"
        leadingAddon={<span />}
        trailingAddon={<span />}
      />
    </>
  );

  /* ── what is deliberately NOT on the surface ───────────────────────────────────────────────────── */

  const absent = (
    <>
      {/* @ts-expect-error — time is DERIVED from `dateInputFormat`; there is no `showTime` */}
      <DatePicker showTime />
      {/* @ts-expect-error — nor a `time` object, nor a `timeStep` */}
      <DatePicker timeStep={15} />
      {/* @ts-expect-error — `disabled` is the control-is-inert boolean; the day list is `disabledDates` */}
      <DatePicker disabled="weekends" />
      {/* @ts-expect-error — no `onCancel`/`onApply` pair: Cancel is not a callback */}
      <DatePicker commit="confirm" onApply={() => {}} />
    </>
  );

  return (
    <>
      {values}
      {presets}
      {enums}
      {field}
      {absent}
    </>
  );
}
