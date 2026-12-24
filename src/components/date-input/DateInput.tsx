import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLabels } from "../../lib/labels";
import { useLocaleConfig } from "../../lib/locale";
import { FieldFrame, useFieldValidity } from "../field/field";
import { FieldShell } from "../field/shell";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

import {
  applyPastedDate,
  BE_OFFSET,
  clamp,
  type DateConfig,
  type DateParts,
  DATE_SEG_NAMES,
  DEFAULT_FORMAT,
  dispBounds,
  displaySeg,
  type Era,
  fromISO,
  getDisp,
  isImpossibleDate,
  isOutOfRange,
  ownRange,
  pad,
  parseFormat,
  parsePastedDate,
  type SegName,
  segDigits,
  setDisp,
  toISO,
  wrap,
} from "./date-utils";
import { DATE_INPUT_LABELS, type DateInputLabels } from "./labels";
import { DateInputReport } from "./report";

export type DateInputSize = "sm" | "md" | "lg";

/** Display-space values typed outside a segment's own range — see the `raw` state. */
type RawSegs = Partial<Record<SegName, number>>;
/** What the field reports instead of repairing; each is a key of `DATE_INPUT_LABELS`. */
type Problem = "invalidDate" | "invalidTime" | "outOfRange" | null;
export type { DateOrder, Era, HourCycle, ParsedFormat } from "./date-utils";

export interface DateInputProps {
  /** Control height/padding/text size. @default "md" */
  size?: DateInputSize;
  /** Controlled value in the canonical shape the {@link DateInputProps.format} implies —
   *  `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm[:ss]`, or `HH:mm[:ss]` for a time-only field —
   *  or `null` while any segment is still empty. */
  value?: string | null;
  /** Uncontrolled initial value (same shape as {@link DateInputProps.value}). */
  defaultValue?: string;
  /** Fires with the canonical string, or `null` while incomplete or while the field is reporting a
   *  problem (impossible day, a segment out of range, outside `min`/`max`). Always Gregorian; era only
   *  affects display. */
  onValueChange?: (value: string | null) => void;
  /** Earliest allowed ISO date (always CE). An earlier complete date is kept as typed, emits `null`
   *  and reports `labels.outOfRange`; ↑/↓ on the year stops at this year. */
  min?: string;
  /** Latest allowed ISO date (always CE), inclusive — a date-only bound admits any time on its day.
   *  Same reporting as `min`. */
  max?: string;
  /**
   * What this field IS, as a token string: which segments exist, in what order, with
   * what separators — one prop instead of a boolean-per-feature.
   *
   * Tokens (date-fns spelling): `yyyy` `MM` `dd` · `HH` (24h) or `hh`＋`a` (12h) ·
   * `mm` `ss`. Everything else is a literal separator, so the punctuation is written,
   * not chosen from an enum. A date needs all three of `yyyy`/`MM`/`dd` (or none), a
   * time needs `HH|hh` ＋ `mm`, `ss` needs `mm`, and `hh` needs `a`.
   *
   * `"MM/dd/yyyy"` · `"dd/MM/yyyy"` · `"dd/MM/yyyy HH:mm"` · `"HH:mm"` (time-only) ·
   * `"hh:mm a"` · `"yyyy-MM-dd HH:mm:ss"`. An unparseable format warns in dev and
   * falls back to the default. @default "MM/dd/yyyy"
   */
  format?: string;
  /** Year era shown/typed in the year segment: `"ce"` (ค.ศ.) or `"be"` (พ.ศ. = ค.ศ. + 543).
   *  Not a `format` token — the era is a calendar, not a layout. The emitted value is always CE. @default "ce" */
  era?: Era;
  /** Override the component's own copy — the seven segment names a screen reader announces. Merges
   *  under `<JenosizeUIProvider labels={{ dateInput }}>`; see `docs/i18n-policy.md`. */
  labels?: DateInputLabels;
  /** Start slot: a **node** renders as an icon (e.g. a calendar, `fg-quaternary`); a **string** as a
   *  muted text affix. */
  leading?: React.ReactNode;
  /** End slot: a **node** renders as an icon; a **string** as a muted text affix. */
  trailing?: React.ReactNode;
  /**
   * Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`,
   * or an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon
   */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge (a "Today" button, a timezone select, …). @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Visible label (`Field.Label`), auto-associated with the control. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. While the field
   *  is reporting its own problem (impossible day, segment out of range, outside `min`/`max`) its message
   *  is shown instead — reword it with `labels`. */
  error?: string;
  /** Marks the field required for form submission. @default false */
  required?: boolean;
  /** Suppress the visual required `*` while keeping `required` semantics — for forms
   *  where every field is required and the asterisks become noise. @default false */
  hideRequiredIndicator?: boolean;
  /** Disables the field. @default false */
  disabled?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
  fullWidth?: boolean;
  /** Name of the hidden ISO input (form integration). */
  name?: string;
  /** Id of the field group. */
  id?: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

const SEG_BASE =
  // UUI DateSegment: the focused (brand-boxed) segment bumps to `font-medium` (500).
  "rounded-sm px-0.5 tabular-nums caret-transparent outline-none cursor-default select-none focus:bg-brand-solid focus:font-medium focus:text-fg-white";

export function DateInput(props: DateInputProps) {
  const {
    size = "md",
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    format = DEFAULT_FORMAT,
    era: eraProp,
    labels,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    required = false,
    hideRequiredIndicator = false,
    disabled = false,
    fullWidth = true,
    name,
    id,
    className,
  } = props;

  /* `prop ?? provider ?? the shipped default` — see the note in `src/lib/locale.ts` on why this is
   * not a default parameter. */
  const t = useLabels("dateInput", DATE_INPUT_LABELS, labels);
  const app = useLocaleConfig();
  const era = eraProp ?? app.era ?? "ce";

  // Long formats (date + time + seconds) exceed a bounded field, so the segment row always
  // scrolls horizontally with an edge fade (the border is on the shell → border-safe). `min-w-0`
  // lets the flex-1 row shrink below its content so it can actually scroll instead of spilling.
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLDivElement>(true);

  // The format is the field's shape — parse it once per string, not per render.
  const parsed = React.useMemo(() => parseFormat(format), [format]);
  const cfg: DateConfig = {
    ...parsed,
    era,
    yearMin: fromISO(min).year ?? 1,
    yearMax: fromISO(max).year ?? 9999,
  };
  const specs = parsed.segs;

  const isControlled = value !== undefined;
  const [parts, setParts] = React.useState<DateParts>(() => fromISO(value ?? defaultValue));
  /**
   * Segments holding a typed value OUTSIDE their own range (`ownRange`) — day 32, month 13, hour 25, a
   * พ.ศ. year below 544 — kept in DISPLAY space exactly as typed, while that part stays empty. They used
   * to be rewritten on the keystroke (`32` → `2`, `13` → `3`); now the field shows them and reports them.
   * Held apart from `parts` because some cannot be represented there at all (hour 13 on a 12-hour clock
   * has no canonical 0–23 hour).
   */
  const [raw, setRaw] = React.useState<RawSegs>({});

  // Per-segment digit buffer for multi-digit entry with auto-advance.
  const buf = React.useRef<{ seg: SegName | null; str: string }>({ seg: null, str: "" });

  /**
   * The value the field currently STANDS for — `toISO`, except `null` while a year is half-typed.
   *
   * A 1–3 digit year is not a year, it is the start of one. Emitting it shipped every typed date
   * through `0002-…`, `0020-…`, `0202-…` on its way to `2026-…`, and a parent that turned those into a
   * `Date` (DatePicker does) got `new Date(2, 1, 29)` — which JS reads as 1902, a non-leap year — so
   * Feb 29 came back as Mar 1 and the sync effect below wrote that over the segments the user typed.
   * Measured: 29/02/2028 typed digit by digit committed 2028-03-01, in CE and พ.ศ. alike. Incomplete is
   * `null`, the same answer an empty segment already gives.
   */
  function yearPending(): boolean {
    return buf.current.seg === "year" && buf.current.str.length > 0 && buf.current.str.length < 4;
  }
  /** The parts the field is SURE of — a half-typed year is not a year yet, so it judges nothing. */
  function settled(p: DateParts): DateParts {
    return yearPending() ? { ...p, year: null } : p;
  }
  /**
   * What the field cannot accept, in the order it is reported: a date segment out of range or a day
   * its month lacks, then a time segment out of range, then a complete value outside `min`/`max`. A
   * half-typed year judges nothing.
   */
  function problemOf(p: DateParts, r: RawSegs): Problem {
    const pending = yearPending();
    const bad = (Object.keys(r) as SegName[]).filter((seg) => !(pending && seg === "year"));
    if (bad.some((seg) => DATE_SEG_NAMES.includes(seg)) || isImpossibleDate(settled(p))) return "invalidDate";
    if (bad.length > 0) return "invalidTime";
    if (pending || !cfg.hasDate) return null;
    const iso = toISO(p, cfg);
    return iso != null && isOutOfRange(iso, min, max) ? "outOfRange" : null;
  }
  /** …and `null` for anything the field reports instead of repairing — see `problemOf`. */
  function isoOf(p: DateParts, r: RawSegs): string | null {
    if (yearPending() || problemOf(p, r) != null) return null;
    return toISO(p, cfg);
  }

  // Sync when a controlled value changes externally (skip if it already matches — including the
  // `null` a half-typed year or a reported value echoes back, which must not wipe what is typed).
  React.useEffect(() => {
    if (!isControlled || value === isoOf(parts, raw)) return;
    setParts(fromISO(value));
    setRaw({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // The value must always be the SHAPE the format implies, so a format that changes
  // at runtime (a field that becomes time-only) re-emits: otherwise the payload
  // keeps a datetime the field no longer edits and the form quietly submits a lie.
  const lastFormat = React.useRef(format);
  React.useEffect(() => {
    if (lastFormat.current === format) return;
    lastFormat.current = format;
    const next = isoOf(parts, raw);
    if (next !== (value ?? null)) onValueChange?.(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format]);

  // A problem is the FIELD's own finding, so it is invalid whatever the caller says — and its message
  // WINS over the caller's `error` while it lasts. The caller only ever saw `null`, so any message it
  // computed describes a value the user did not type ("Required" under a typed 32/01). Wording is the
  // caller's through `labels`; once the problem is fixed, the caller's `error` shows as usual.
  const problem = problemOf(parts, raw);
  const impossible = problem != null;
  const callerError = error != null && error !== "" ? error : undefined;
  const ownError = problem === "outOfRange" ? t.outOfRange({ min: formatBound(min), max: formatBound(max) }) : problem == null ? undefined : t[problem];
  const shownError = ownError ?? callerError;
  const { isInvalid, showError } = useFieldValidity(invalid || impossible, shownError);

  // A host that has to act on it (DatePicker disables Apply) hears about it through an internal
  // context — the public signal is the `null` value plus the invalid field, like `badInput`.
  const report = React.useContext(DateInputReport);
  const onImpossibleChange = report?.onImpossibleChange ?? null;
  React.useEffect(() => {
    if (onImpossibleChange == null) return;
    onImpossibleChange(impossible);
    return () => onImpossibleChange(false);
  }, [onImpossibleChange, impossible]);

  // Explicit ids for the hint/error so the SEGMENTS can be described by them — see the
  // `aria-describedby` note on the segment below, and `FieldFrameProps.messageId`.
  const messageBase = React.useId();
  const hintId = `${messageBase}-hint`;
  const errorId = `${messageBase}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : undefined;

  // One ref per possible segment (hooks can't be conditional); only rendered ones attach.
  const refs: Record<SegName, React.RefObject<HTMLDivElement | null>> = {
    month: React.useRef<HTMLDivElement>(null),
    day: React.useRef<HTMLDivElement>(null),
    year: React.useRef<HTMLDivElement>(null),
    hour: React.useRef<HTMLDivElement>(null),
    minute: React.useRef<HTMLDivElement>(null),
    second: React.useRef<HTMLDivElement>(null),
    dayPeriod: React.useRef<HTMLDivElement>(null),
  };
  /** A `min`/`max` bound printed the way this field prints a date — its own `format` order and
   *  separators, its own `era` — so the message names the bound in the digits the user types. */
  function formatBound(bound: string | undefined): string | null {
    if (bound == null || bound === "") return null;
    const b = fromISO(bound);
    return specs
      .filter(({ seg }) => DATE_SEG_NAMES.includes(seg))
      .map(({ seg, sep }, index) => (index === 0 ? "" : (sep ?? "")) + displaySeg(seg, b, cfg))
      .join("");
  }

  function update(next: DateParts, nextRaw: RawSegs = raw) {
    // Always advance the local display buffer, even when controlled: a partial edit
    // emits toISO(next)===null, so a controlled parent keeps value=null and the sync
    // effect (which no-ops while value===toISO(parts)) would never surface the typed
    // digits — losing keyboard entry from an empty/incomplete controlled field. The
    // effect still reconciles a genuinely-external value change (toISO(parts)!==value).
    setParts(next);
    setRaw(nextRaw);
    onValueChange?.(isoOf(next, nextRaw));
    // Emptying the whole date is a CLEARING, not an incomplete entry — but the value says `null`
    // for both, so a wrapping picker hears the difference here (see `./report`). Date segments
    // only: a datetime whose clock is still filled has no date to stand for either way.
    if (report?.onCleared != null && cfg.hasDate && isDateEmpty(next, nextRaw) && !isDateEmpty(parts, raw)) report.onCleared();
  }

  /** Every rendered DATE segment holds nothing — neither a part nor a reported out-of-range entry. */
  function isDateEmpty(p: DateParts, r: RawSegs): boolean {
    return specs.filter(({ seg }) => DATE_SEG_NAMES.includes(seg)).every(({ seg }) => r[seg] == null && getDisp(seg, p, cfg) == null);
  }

  function focusSeg(index: number) {
    const seg = specs[clamp(index, 0, specs.length - 1)]!.seg;
    refs[seg].current?.focus();
  }

  /** Write a display-space value and emit. Inside the segment's own range it goes into the parts;
   *  outside it is kept AS TYPED in `raw` and the part is emptied — reported, never rewritten. */
  function setSeg(seg: SegName, v: number | null) {
    const nextRaw = { ...raw };
    delete nextRaw[seg];
    if (v == null || seg === "dayPeriod") {
      update(setDisp(seg, parts, cfg, v), nextRaw);
      return;
    }
    const { lo, hi } = ownRange(seg, cfg);
    if (v < lo || v > hi) {
      nextRaw[seg] = v;
      update(setDisp(seg, parts, cfg, null), nextRaw);
      return;
    }
    update(setDisp(seg, parts, cfg, v), nextRaw);
  }

  function typeDigit(seg: SegName, index: number, digit: number) {
    if (seg === "dayPeriod") return; // AM/PM is set via letter/arrow, not digits
    if (buf.current.seg !== seg) buf.current = { seg, str: "" };
    if (seg === "year") {
      const str = (buf.current.str + String(digit)).slice(-4);
      buf.current.str = str;
      // Nothing is clamped (display is driven by the buffer while typing): a year outside `min`/`max`
      // is reported as out of range, and a finished non-leap year under 29/02 as an impossible date.
      setSeg("year", Number(str));
      if (str.length >= 4) {
        buf.current = { seg: null, str: "" };
        focusSeg(index + 1);
      }
      return;
    }

    // 2-digit numeric segments (month/day/hour/minute/second) type against their OWN range — never a
    // narrower one: with Feb 2027 set, a day bounded at 28 split `29` into a bare `9`. And a second
    // digit that overflows is KEPT (`32`, `13`, `25`) and reported; it used to restart the segment
    // with the latest digit, a silent rewrite one keystroke earlier than a clamp.
    const { lo, hi } = ownRange(seg, cfg);
    const str = buf.current.str + String(digit);
    const n = Number(str);
    buf.current.str = str;
    // A first digit that no 2-digit value in range starts with is a whole value (`4` in a day).
    const complete = str.length >= 2 || n * 10 > hi;
    // A lone "0" is the start of 01–09 for a min-1 segment (month/day/12h-hour), not a value yet.
    setSeg(seg, !complete && n === 0 && lo >= 1 ? null : n);
    if (complete) {
      buf.current = { seg: null, str: "" };
      focusSeg(index + 1);
    }
  }

  function step(seg: SegName, delta: number) {
    buf.current = { seg: null, str: "" };
    const { lo, hi } = dispBounds(seg, parts, cfg);
    const cur = raw[seg] ?? getDisp(seg, parts, cfg);
    if (cur == null) {
      if (seg === "year") {
        const nowY = new Date().getFullYear() + (cfg.era === "be" ? 543 : 0);
        setSeg("year", clamp(nowY, lo, hi));
      } else {
        setSeg(seg, delta > 0 ? lo : hi);
      }
    } else if (cur > hi || cur < lo) {
      // A reported value (31 in April, month 13, a year outside `min`/`max`) steps back INTO range
      // rather than wrapping from where it stands.
      setSeg(seg, delta > 0 ? lo : hi);
    } else if (seg === "year") {
      setSeg("year", clamp(cur + delta, lo, hi));
    } else {
      setSeg(seg, wrap(cur, delta, lo, hi));
    }
  }

  function onSegKeyDown(seg: SegName, index: number) {
    return (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;

      // A modifier chord belongs to the browser/OS, not to the segment: without this,
      // ⌘1 / Ctrl+1 matched the digit branch below — typing a "1" AND preventing the
      // real shortcut. Bailing early also lets ⌘C / ⌘V through to the copy/paste
      // handlers on the row, which is where clipboard support lives.
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (seg === "dayPeriod" && ["a", "A", "p", "P"].includes(e.key)) {
        e.preventDefault();
        setSeg("dayPeriod", e.key.toLowerCase() === "a" ? 0 : 1);
        return;
      }

      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        typeDigit(seg, index, Number(e.key));
        return;
      }

      switch (e.key) {
        case "ArrowUp": {
          e.preventDefault();
          step(seg, 1);
          break;
        }
        case "ArrowDown": {
          e.preventDefault();
          step(seg, -1);
          break;
        }
        case "ArrowRight": {
          e.preventDefault();
          buf.current = { seg: null, str: "" };
          focusSeg(index + 1);
          break;
        }
        case "ArrowLeft": {
          e.preventDefault();
          buf.current = { seg: null, str: "" };
          focusSeg(index - 1);
          break;
        }
        case "Backspace":
        case "Delete": {
          e.preventDefault();
          if (getDisp(seg, parts, cfg) == null && raw[seg] == null) {
            focusSeg(index - 1);
          } else {
            buf.current = { seg: null, str: "" };
            setSeg(seg, null);
          }
          break;
        }
        // No default
      }
    };
  }

  /** Paste writes every segment the clipboard RESOLVED and leaves the rest alone, so a
   *  bare date dropped into a datetime field keeps the time you already set. A lone
   *  integer is not a date, so it lands in the focused segment only — exactly as if it
   *  had been typed there. Anything unparseable is left to the browser (no
   *  `preventDefault`), which means the field simply does not change. */
  function onPaste(e: React.ClipboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const text = e.clipboardData.getData("text");

    const parsed = parsePastedDate(text, cfg);
    if (parsed) {
      e.preventDefault();
      buf.current = { seg: null, str: "" };
      // The paste overwrites the segments it resolved, so their reported values go with them. A
      // resolved year that is not CE 1–9999 (a พ.ศ. 0100) is reported like a typed one.
      const next = applyPastedDate(parts, parsed, cfg);
      const nextRaw = { ...raw };
      for (const seg of Object.keys(parsed) as SegName[]) delete nextRaw[seg];
      if (next.year != null && (next.year < 1 || next.year > 9999)) {
        nextRaw.year = next.year + (cfg.era === "be" ? BE_OFFSET : 0);
        next.year = null;
      }
      update(next, nextRaw);
      // Land on the last segment the paste actually filled (AM/PM counts as filled
      // when an hour was resolved — it is derived from it), so typing continues where
      // the pasted value ended rather than back at the segment that received the paste.
      const filled = new Set<SegName>(Object.keys(parsed) as SegName[]);
      if (filled.has("hour")) filled.add("dayPeriod");
      let last = -1;
      for (const [index, spec] of specs.entries()) if (filled.has(spec.seg)) last = index;
      if (last !== -1) globalThis.requestAnimationFrame(() => focusSeg(last));
      return;
    }

    const trimmed = text.trim();
    const target = (e.target as HTMLElement).closest?.("[data-segment]");
    const seg = (target as HTMLElement | null)?.dataset.segment as SegName | undefined;
    if (!/^\d{1,4}$/.test(trimmed) || seg == null || seg === "dayPeriod") return;
    e.preventDefault();
    buf.current = { seg: null, str: "" };
    // Same rule as typing: kept as pasted, reported if it does not fit.
    setSeg(seg, Number(trimmed));
  }

  /** ⌘C hands over the CANONICAL ISO value, not the localised segment text — so a date
   *  copied out of a พ.ศ. / DD-MM field pastes back as the same day into a ค.ศ. / MM-DD
   *  one. An incomplete field has no canonical value, so it copies nothing. */
  function onCopy(e: React.ClipboardEvent<HTMLDivElement>) {
    const iso = isoOf(parts, raw);
    if (iso == null) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", iso);
  }

  // Year is displayed from the live buffer while it is being typed, so a partial
  // entry shows the raw digits (correct even under a Buddhist-era offset).
  function segText(seg: SegName): string {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return pad(Number(buf.current.str), 4);
    const bad = raw[seg];
    if (bad != null) return pad(bad, segDigits(seg));
    return displaySeg(seg, parts, cfg);
  }
  function segEmpty(seg: SegName): boolean {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return false;
    return raw[seg] == null && getDisp(seg, parts, cfg) == null;
  }

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      labelId={id ? `${id}-label` : undefined}
      messageId={{ hint: hintId, error: errorId }}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={shownError}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      {/* The shared box (edge / focus / invalid / bar geometry) + the four caller slots. The
          caller's node decides its own semantics — no blanket `aria-hidden` (docs/slot-policy.md). */}
      <FieldShell
        size={size}
        invalid={isInvalid}
        disabled={disabled}
        leading={leading}
        trailing={trailing}
        leadingAddon={leadingAddon}
        trailingAddon={trailingAddon}
      >
        <div
          ref={fadeRef}
          style={fadeStyle}
          role="group"
          aria-label={label}
          // Clipboard events fire on the FOCUSED segment and bubble, so one handler on
          // the row serves every segment (and knows which one via `data-segment`).
          onPaste={onPaste}
          onCopy={onCopy}
          // `scrollbar-none` (the shared utility) rather than the arbitrary-variant pair it spells:
          // a segment row is bar-height, so a bar would eat the digits — the fade is the affordance.
          className="scrollbar-none flex min-w-0 flex-1 items-center overflow-x-auto"
        >
          {specs.map(({ seg, sep }, index) => {
            const { lo, hi } = dispBounds(seg, parts, cfg);
            return (
              <React.Fragment key={seg}>
                {sep != null ? (
                  <span aria-hidden="true" className="px-0.5 text-fg-quaternary">
                    {sep}
                  </span>
                ) : null}
                <div
                  ref={refs[seg]}
                  role="spinbutton"
                  data-segment={seg}
                  tabIndex={disabled ? -1 : 0}
                  aria-label={t[seg]}
                  // A segment is what the user FOCUSES; the hidden `Field.Control` below is what
                  // Base UI registered, so its automatic `aria-describedby` landed on an element no
                  // screen reader ever visits. Tabbing in announced "Month, spinbutton" and NOTHING
                  // about the error — the field turned red and said why only to sighted users.
                  // Follows the same precedence the messages render with: the error replaces the
                  // hint, so it replaces it here too.
                  aria-describedby={describedBy}
                  aria-valuenow={raw[seg] ?? getDisp(seg, parts, cfg) ?? undefined}
                  aria-valuemin={lo}
                  aria-valuemax={hi}
                  aria-valuetext={segText(seg)}
                  onKeyDown={onSegKeyDown(seg, index)}
                  className={cn(SEG_BASE, segEmpty(seg) ? "text-quaternary uppercase" : "text-primary")}
                >
                  {segText(seg)}
                </div>
              </React.Fragment>
            );
          })}
        </div>

        <Field.Control type="hidden" name={name} required={required} value={isoOf(parts, raw) ?? ""} readOnly />
      </FieldShell>
    </FieldFrame>
  );
}
