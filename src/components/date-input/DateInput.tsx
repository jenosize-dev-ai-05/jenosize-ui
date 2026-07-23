import { Field } from "@base-ui/react/field";
import * as React from "react";

import { cn } from "../../lib/cn";
import { BAR_SIZE } from "../field/control-size";
import { FieldFrame, useFieldValidity } from "../field/field";
import { useControlScrollFade } from "../field/use-control-scroll-fade";

import {
  buildSegs,
  clamp,
  type DateConfig,
  type DateParts,
  dispBounds,
  displaySeg,
  type Era,
  fromISO,
  getDisp,
  type HourCycle,
  pad,
  SEG_LABEL,
  type SegmentOrder,
  type SegName,
  segValueText,
  setDisp,
  type TimePrecision,
  toISO,
  wrap,
} from "./date-utils";

export type DateInputSize = "sm" | "md" | "lg";
export type { Era, HourCycle, SegmentOrder, TimePrecision } from "./date-utils";

export interface DateInputProps {
  /** Control height/padding/text size. @default "md" */
  size?: DateInputSize;
  /** Controlled ISO value (`YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm[:ss]` with time) or `null` when incomplete. */
  value?: string | null;
  /** Uncontrolled initial ISO value. */
  defaultValue?: string;
  /** Fires with the ISO string (or `null` while incomplete). Always Gregorian; era only affects display. */
  onValueChange?: (value: string | null) => void;
  /** Earliest allowed ISO date — clamps the year segment (always given in CE). */
  min?: string;
  /** Latest allowed ISO date — clamps the year segment (always given in CE). */
  max?: string;
  /** Show time segments after the date. @default false */
  showTime?: boolean;
  /** 24-hour (`13:30`) or 12-hour (`01:30 PM`) clock. @default 24 */
  hourCycle?: HourCycle;
  /** Time resolution: `"minute"` (`HH:mm`) or `"second"` (`HH:mm:ss`). @default "minute" */
  timePrecision?: TimePrecision;
  /** Year era shown/typed in the year segment: `"ce"` (ค.ศ.) or `"be"` (พ.ศ. = ค.ศ. + 543). The emitted `value` is always CE. @default "ce" */
  era?: Era;
  /** Date-segment order: `"mdy"` (MM/DD/YYYY, US) or `"dmy"` (DD/MM/YYYY — the conventional Thai order, pairs with `era="be"`). Display-only; the emitted value stays ISO. @default "mdy" */
  segmentOrder?: SegmentOrder;
  /** Optional leading icon (e.g. a calendar), sized + tinted like Input's affix. */
  leadingIcon?: React.ReactNode;
  /** Optional trailing icon (e.g. a calendar), sized + tinted like Input's affix (pairs with `leadingIcon`). */
  trailingIcon?: React.ReactNode;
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
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Marks the field required for form submission. @default false */
  required?: boolean;
  /** Suppress the visual required `*` while keeping `required` semantics — for forms
   *  where every field is required and the asterisks become noise. @default false */
  hideRequiredIndicator?: boolean;
  /** Disables the field. @default false */
  disabled?: boolean;
  /** Stretch to `w-full` of the container. @default false */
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
  "rounded-xs px-0.5 tabular-nums caret-transparent outline-none cursor-default select-none focus:bg-bg-brand focus:font-medium focus:text-fg-on-brand";

export function DateInput(props: DateInputProps) {
  const {
    size = "md",
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    showTime = false,
    hourCycle = 24,
    timePrecision = "minute",
    era = "ce",
    segmentOrder = "mdy",
    leadingIcon,
    trailingIcon,
    label,
    tooltip,
    tooltipDescription,
    hint,
    invalid = false,
    error,
    required = false,
    hideRequiredIndicator = false,
    disabled = false,
    fullWidth = false,
    name,
    id,
    className,
  } = props;

  // Long formats (date + time + seconds) exceed a bounded field, so the segment row always
  // scrolls horizontally with an edge fade (the border is on the shell → border-safe). `min-w-0`
  // lets the flex-1 row shrink below its content so it can actually scroll instead of spilling.
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade<HTMLDivElement>(true);

  const cfg: DateConfig = {
    showTime,
    hourCycle,
    timePrecision,
    era,
    segmentOrder,
    yearMin: fromISO(min).year ?? 1,
    yearMax: fromISO(max).year ?? 9999,
  };
  const specs = buildSegs(cfg);

  const isControlled = value !== undefined;
  const [parts, setParts] = React.useState<DateParts>(() => fromISO(value ?? defaultValue));

  // Sync when a controlled value changes externally (skip if it already matches).
  React.useEffect(() => {
    if (isControlled && value !== toISO(parts, cfg)) setParts(fromISO(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const { isInvalid, showError } = useFieldValidity(invalid, error);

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
  // Per-segment digit buffer for multi-digit entry with auto-advance.
  const buf = React.useRef<{ seg: SegName | null; str: string }>({ seg: null, str: "" });

  function update(next: DateParts) {
    // Always advance the local display buffer, even when controlled: a partial edit
    // emits toISO(next)===null, so a controlled parent keeps value=null and the sync
    // effect (which no-ops while value===toISO(parts)) would never surface the typed
    // digits — losing keyboard entry from an empty/incomplete controlled field. The
    // effect still reconciles a genuinely-external value change (toISO(parts)!==value).
    setParts(next);
    onValueChange?.(toISO(next, cfg));
  }

  function focusSeg(index: number) {
    const seg = specs[clamp(index, 0, specs.length - 1)]!.seg;
    refs[seg].current?.focus();
  }

  /** Write a display-space value into the parts and emit. */
  function setSeg(seg: SegName, v: number | null) {
    update(setDisp(seg, parts, cfg, v));
  }

  function typeDigit(seg: SegName, index: number, digit: number) {
    if (seg === "dayPeriod") return; // AM/PM is set via letter/arrow, not digits
    if (buf.current.seg !== seg) buf.current = { seg, str: "" };
    const { lo, hi } = dispBounds(seg, parts, cfg);

    if (seg === "year") {
      const str = (buf.current.str + String(digit)).slice(-4);
      buf.current.str = str;
      // Store the CE-clamped value (display driven by the buffer while typing).
      setSeg("year", Number(str));
      if (str.length >= 4) {
        buf.current = { seg: null, str: "" };
        focusSeg(index + 1);
      }
      return;
    }

    // 2-digit numeric segments (month/day/hour/minute/second)
    let str = buf.current.str + String(digit);
    if (Number(str) > hi) str = String(digit); // overflow → restart with the latest digit
    const n = Number(str);
    buf.current.str = str;
    // A lone "0" is not a valid value for a min-1 segment (month/day/12h-hour) yet.
    const commit = n === 0 && lo >= 1 ? null : n;
    setSeg(seg, commit);
    const complete = str.length >= 2 || n * 10 > hi;
    if (complete && commit != null) {
      buf.current = { seg: null, str: "" };
      focusSeg(index + 1);
    }
  }

  function step(seg: SegName, delta: number) {
    buf.current = { seg: null, str: "" };
    const { lo, hi } = dispBounds(seg, parts, cfg);
    const cur = getDisp(seg, parts, cfg);
    if (cur == null) {
      if (seg === "year") {
        const nowY = new Date().getFullYear() + (cfg.era === "be" ? 543 : 0);
        setSeg("year", clamp(nowY, lo, hi));
      } else {
        setSeg(seg, delta > 0 ? lo : hi);
      }
    } else if (seg === "year") {
      setSeg("year", clamp(cur + delta, lo, hi));
    } else {
      setSeg(seg, wrap(cur, delta, lo, hi));
    }
  }

  function onSegKeyDown(seg: SegName, index: number) {
    return (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;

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
          if (getDisp(seg, parts, cfg) == null) {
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

  const shell = cn(
    "flex w-full items-center bg-bg font-sans text-fg shadow-xs ring-1 transition-shadow duration-100 ease-linear ring-inset",
    "focus-within:ring-2",
    BAR_SIZE[size],
    isInvalid ? "ring-border-error focus-within:ring-ring-error" : "ring-border-strong focus-within:ring-ring",
    disabled && "cursor-not-allowed opacity-50"
  );

  // Year is displayed from the live buffer while it is being typed, so a partial
  // entry shows the raw digits (correct even under a Buddhist-era offset).
  function segText(seg: SegName): string {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return pad(Number(buf.current.str), 4);
    return displaySeg(seg, parts, cfg);
  }
  function segEmpty(seg: SegName): boolean {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return false;
    return getDisp(seg, parts, cfg) == null;
  }

  return (
    <FieldFrame
      label={label}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      labelId={id ? `${id}-label` : undefined}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
    >
      <div className={shell}>
        {leadingIcon ? (
          <span aria-hidden="true" className="inline-flex shrink-0 text-fg-quaternary">
            {leadingIcon}
          </span>
        ) : null}

        <div
          ref={fadeRef}
          style={fadeStyle}
          role="group"
          aria-label={label}
          className="flex min-w-0 flex-1 [scrollbar-width:none] items-center overflow-x-auto [&::-webkit-scrollbar]:hidden"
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
                  tabIndex={disabled ? -1 : 0}
                  aria-label={SEG_LABEL[seg]}
                  aria-valuenow={getDisp(seg, parts, cfg) ?? undefined}
                  aria-valuemin={lo}
                  aria-valuemax={hi}
                  aria-valuetext={segValueText(seg, parts, cfg)}
                  onKeyDown={onSegKeyDown(seg, index)}
                  className={cn(SEG_BASE, segEmpty(seg) ? "text-fg-subtle uppercase" : "text-fg")}
                >
                  {segText(seg)}
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {trailingIcon ? (
          <span aria-hidden="true" className="inline-flex shrink-0 text-fg-quaternary">
            {trailingIcon}
          </span>
        ) : null}

        <Field.Control type="hidden" name={name} required={required} value={toISO(parts, cfg) ?? ""} readOnly />
      </div>
    </FieldFrame>
  );
}
