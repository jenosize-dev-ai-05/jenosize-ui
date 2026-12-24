/**
 * The parts both pickers share: the read-only trigger, the typed row(s) inside the popover, and the
 * preset rail. Internal — nothing here is exported from the barrel.
 *
 * ## Why the trigger is a `<button>` and not an input
 *
 * Typing lives INSIDE the popover, on a real `<DateInput>`. That was the owner's call and it buys
 * something a text trigger cannot: the trigger reads a fully formatted, localized, era-shifted label
 * (`"Aug 5, 2026"` / `"5 สิงหาคม 2569"`), which no editable field could hold without also having to
 * parse it back. So the trigger prints `format`, and `dateInputFormat` types.
 *
 * ## The embedded `<DateInput>` is USED, never edited
 *
 * It arrives with spinbutton segments, ↑↓ stepping, multi-digit entry with auto-advance, clipboard
 * parsing and a 940-line proven test suite — all free, and all of it stays where it is. Two
 * consequences we route around rather than "fix" at the source:
 *
 * 1. **`DateInput` has no `aria-label` prop.** Its inner row is `role="group" aria-label={label}`, and
 *    passing `label` would render a visible label row inside the popover. So a typed row that needs a
 *    name (the range's two) is WRAPPED in a named `role="group"` instead. The segments keep their own
 *    "Month"/"Day"/"Year" names either way; the wrapper is what says which END they belong to.
 * 2. **`DateInput` REPORTS a date outside `min`/`max`** (and emits `null`), and the row's report
 *    disables Apply. The draft guard in {@link clampToBounds} stays as a second wall — it is also what
 *    refuses a `disabledDates` day, which the field knows nothing about.
 */
import { startOfDay } from "date-fns";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLabels } from "../../lib/labels";
import { Button } from "../button/Button";
import { DateInput } from "../date-input/DateInput";
import { DateInputReport } from "../date-input/report";
import { type ControlSize, CONTROL_ICON } from "../field/control-size";
import { CalendarIcon } from "../icons/core";

import { formatDateValue, toDateInputBound, toDateInputValue, fromDateInputValue } from "./adapter";
import { DATE_PICKER_LABELS } from "./labels";
import { resolvePreset, type DatePreset } from "./presets";

import type { DateCalendarSize, DateRangeValue, Era } from "./types";
import type { Locale } from "date-fns";

/* ── the trigger ──────────────────────────────────────────────────────────────────────────────── */

/**
 * The trigger's own click target — a bare, boxless button that fills the `FieldShell` around it.
 *
 * Geometry is deliberately NOT re-derived here: the shell supplies `BAR_SIZE[size]`, so the trigger is
 * pixel-identical to a `<Select>` beside it in the same form. It must NOT carry `opacity-50` itself
 * either — a child's opacity composites ABOVE the parent's inset outline and would wash the focus edge
 * (the NumberInput stepper regression).
 */
export const TRIGGER_CLASS = cn(
  "flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 self-stretch bg-transparent text-left outline-none",
  "disabled:cursor-not-allowed"
);

/** The trigger's fixed calendar glyph. The component's OWN chrome, not a caller slot — so it stays
 *  `aria-hidden` and does not go through `<Slot>` (AGENTS §4 Slots). */
export function TriggerGlyph({ size }: { size: ControlSize }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0 text-fg-quaternary", CONTROL_ICON[size])}>
      <CalendarIcon />
    </span>
  );
}

/** The label a single-date trigger prints, or `null` when there is nothing to print. */
export function singleLabel(value: Date | null, pattern: string, locale: Locale, era: Era): string | null {
  return value == null ? null : formatDateValue(value, pattern, locale, era);
}

/**
 * The label a range trigger prints. `"Aug 5 – Aug 9, 2026"` when both ends are set, `"Aug 5 –"` while
 * half-open — the trailing dash is deliberate: it says "pick the other end", which an empty string
 * after one click would not.
 *
 * **A same-day range collapses to ONE date.** `{ start: Aug 15, end: Aug 15 }` is a real, reachable
 * selection (two clicks on the same day, unless `minNights` forbids it), and printing it as
 * `"Aug 15, 2026 – Aug 15, 2026"` makes the trigger say the same thing twice to describe one day. The
 * value keeps both ends — only the printed label collapses.
 */
export function rangeLabel(value: DateRangeValue | null, pattern: string, locale: Locale, era: Era): string | null {
  const start = value?.start == null ? null : formatDateValue(value.start, pattern, locale, era);
  const end = value?.end == null ? null : formatDateValue(value.end, pattern, locale, era);
  if (start == null && end == null) return null;
  if (start == null) return `– ${end}`;
  if (end == null) return `${start} –`;
  // Compared at DAY granularity, not by string: on a datetime range the two ends print different
  // clocks on the same day, and "Aug 15 09:00 – Aug 15 17:00" is exactly the case that must NOT
  // collapse — it is the whole point of putting a time in the format.
  if (sameDay(value?.start ?? null, value?.end ?? null) && start === end) return start;
  return `${start} – ${end}`;
}

/* ── bounds, enforced on the DRAFT ────────────────────────────────────────────────────────────── */

/** Same calendar day, ignoring any clock. Used by the bounds guard, by the rail's ACTIVE test, and by
 *  {@link rangeLabel}'s same-day collapse, which is why it is one function: a preset resolved to
 *  midnight must still match a draft carrying a time. */
function sameDay(a: Date | null, b: Date | null): boolean {
  if (a == null || b == null) return a === b;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * `null` when a date falls outside `min`/`max` or hits a `disabledDates` rule.
 *
 * The typed row's second wall. `DateInput` already reports a date outside `min`/`max` and emits
 * `null`, but it knows nothing of `disabledDates` — a disabled day arrives here as a real, complete
 * date, and the grid would render it unselected while the trigger printed it. Refusing it keeps the
 * two honest.
 *
 * Compared at **day** granularity, deliberately. `min`/`max` are calendar dates (local midnight), so
 * an instant comparison would reject `Aug 20, 14:00` against `max = Aug 20` — a datetime picker's last
 * legal afternoon, refused for having a clock on it.
 */
export function clampToBounds(
  d: Date | null,
  min: Date | undefined,
  max: Date | undefined,
  disabledDates: readonly Date[] | ((date: Date) => boolean) | undefined
): Date | null {
  if (d == null) return null;
  const day = startOfDay(d).getTime();
  if (min && day < startOfDay(min).getTime()) return null;
  if (max && day > startOfDay(max).getTime()) return null;
  if (typeof disabledDates === "function") return disabledDates(d) ? null : d;
  if (disabledDates?.some((x) => sameDay(x, d))) return null;
  return d;
}

/**
 * Normalize a value the caller (or a server) handed us.
 *
 * Local midnight for a date-only picker, so `isSameDay` highlighting and the hidden form value cannot
 * disagree with the grid. **Untouched when the format types a time** — `startOfDay` there would wipe
 * the clock the picker exists to edit.
 */
export function normalizeValue(d: Date | null | undefined, hasTime: boolean): Date | null {
  if (d == null || Number.isNaN(d.getTime())) return null;
  return hasTime ? d : startOfDay(d);
}

/**
 * A grid click gives a DAY, at midnight. On a datetime picker that must not erase the clock already in
 * the draft: picking "the 12th instead of the 5th" is a change of day, not a reset to 00:00.
 */
export function withTimeOf(day: Date | null, previous: Date | null, hasTime: boolean): Date | null {
  if (day == null || !hasTime || previous == null) return day;
  const merged = new Date(day);
  merged.setHours(previous.getHours(), previous.getMinutes(), previous.getSeconds(), 0);
  return merged;
}

/* ── the typed row ────────────────────────────────────────────────────────────────────────────── */

interface TypedRowProps {
  /** Names the row's `role="group"` — see the file header on why this is a wrapper, not a prop on
   *  `DateInput`. Omitted for a single picker, whose popover already carries the name. */
  label?: string;
  value: Date | null;
  onValueChange: (next: Date | null) => void;
  format: string;
  hasTime: boolean;
  era: Era;
  size: DateCalendarSize;
  min?: Date;
  max?: Date;
  /** Hears whether the row holds a day its month does not have (29/02/2027) — the row then emits
   *  `null`, so the draft does not move and the picker must not Apply the old one under it. MUST be
   *  referentially stable (a `useState` setter): it is an effect dependency inside `DateInput`. */
  onImpossibleChange?: (impossible: boolean) => void;
  /** Hears that the user emptied every date segment — the one `null` that IS a value, not a pause
   *  mid-entry. The picker clears its draft end on it (see `date-input/report.ts`). */
  onCleared?: () => void;
}

/** One `<DateInput>`, wired to a draft end. */
export function TypedRow({ label, value, onValueChange, format, hasTime, era, size, min, max, onImpossibleChange, onCleared }: TypedRowProps) {
  const input = (
    <DateInput
      size={size}
      format={format}
      era={era}
      value={toDateInputValue(value, hasTime)}
      onValueChange={(iso) => onValueChange(fromDateInputValue(iso))}
      min={toDateInputBound(min)}
      max={toDateInputBound(max)}
      fullWidth
      leading={<CalendarIcon />}
    />
  );
  const field = (
    <DateInputReport.Provider value={{ onImpossibleChange: onImpossibleChange ?? null, onCleared: onCleared ?? null }}>{input}</DateInputReport.Provider>
  );
  // An unnamed row needs no wrapper: the segments name themselves and the popover names the whole
  // surface. A named one gets the group, because two identical segment triples ("Month, Day, Year"
  // twice) are indistinguishable without it.
  return label == null ? (
    field
  ) : (
    <div role="group" aria-label={label} className="min-w-0 flex-1">
      {field}
    </div>
  );
}

/* ── the preset rail ──────────────────────────────────────────────────────────────────────────── */

/**
 * Which preset (if any) the current draft matches, **derived at render**.
 *
 * Never stored. A stored index survives a manual grid click that should have cleared the highlight —
 * the rail would then claim "Last month" while the grid showed something else.
 */
export function activePresetLabel(presets: readonly DatePreset[], value: DateRangeValue | null): string | null {
  for (const preset of presets) {
    const resolved = resolvePreset(preset);
    if (sameDay(resolved.start, value?.start ?? null) && sameDay(resolved.end, value?.end ?? null)) return preset.label;
  }
  return null;
}

interface PresetRailProps {
  presets: readonly DatePreset[];
  value: DateRangeValue | null;
  onPick: (range: DateRangeValue) => void;
}

/**
 * The quick-range rail — a column beside the grid, with a hairline between them.
 *
 * **Always a column, deliberately.** The obvious alternative (a container query reflowing it into a
 * scrolling row when the popover is narrow) cannot be used here: `@container` needs
 * `container-type: inline-size`, which stops an element's width depending on its own contents — and the
 * host is a `w-max` shrink-to-fit popup, so a contained body would collapse the popup it is meant to
 * size. There is also no narrow case to solve: the popup sizes to whatever the rail plus the grid needs.
 *
 * The active row is `variant="secondary"` — the outlined box — so the distinction survives both themes
 * with no colour hook, and it is DERIVED at render (see {@link activePresetLabel}).
 */
export function PresetRail({ presets, value, onPick }: PresetRailProps) {
  const active = activePresetLabel(presets, value);
  return (
    <div className={cn("flex shrink-0 flex-col gap-0.5 border-secondary pr-3 sm:border-r")}>
      {presets.map((preset) => (
        <Button
          key={preset.label}
          type="button"
          variant={preset.label === active ? "secondary" : "tertiary"}
          color="neutral"
          size="sm"
          className="w-full shrink-0 justify-start whitespace-nowrap"
          onClick={() => onPick(resolvePreset(preset))}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  );
}

/* ── the staged draft ─────────────────────────────────────────────────────────────────────────── */

/* MOVED to `src/lib/picker-draft.ts` — the colour family needs the identical engine, and importing
 * it from here would drag date-fns, `DateInput` and the preset rail into a colour-only bundle. It is
 * re-exported so this file stays the date family's one import site. */
export { usePickerDraft, type CommitMode, type PickerDraft } from "../../lib/picker-draft";

/** The Cancel/Apply row, rendered through `<Popover footer>` — so `Popover` never learns what a date
 *  is; it renders the row and hands back `close()`. */
export function ApplyRow({ onCancel, onApply, disabled }: { onCancel: () => void; onApply: () => void; disabled?: boolean }) {
  const t = useLabels("datePicker", DATE_PICKER_LABELS, undefined);
  return (
    <>
      <Button type="button" variant="secondary" color="neutral" size="sm" onClick={onCancel}>
        {t.cancel}
      </Button>
      <Button type="button" variant="primary" size="sm" onClick={onApply} disabled={disabled}>
        {t.apply}
      </Button>
    </>
  );
}

/* ── the popover body ─────────────────────────────────────────────────────────────────────────── */

/** The popover body's own stack. No `@container` here — see {@link PresetRail} for why size
 *  containment and a `w-max` popup cannot coexist. */
export const BODY = "flex flex-col gap-3";

/** The rail + grid row inside the body. `flex-wrap`, so a rail beside two months reflows rather than
 *  overflowing if anything ever bounds the popover's width. */
export const BODY_ROW = "flex flex-wrap gap-3";

/** The bar-height ladder, re-exported so a picker's trigger cannot drift from the Field family. */
export { BAR_SIZE } from "../field/control-size";
