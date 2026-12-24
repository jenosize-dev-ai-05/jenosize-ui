import { DEFAULT_FORMAT, parseFormat, fromISO, DATE_SEG_NAMES, displaySeg, dispBounds, getDisp, isImpossibleDate, toISO, isOutOfRange, parsePastedDate, applyPastedDate, BE_OFFSET, pad, segDigits, setDisp, ownRange, clamp, wrap } from './chunk-A75AHPZO.js';
import { useLocaleConfig } from './chunk-YIHKQ63K.js';
import { useControlScrollFade } from './chunk-7EUAMHMU.js';
import { FieldShell } from './chunk-A36W77MQ.js';
import { useFieldValidity, FieldFrame } from './chunk-HB6UA6EF.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { Field } from '@base-ui/react/field';
import * as React2 from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

// src/components/date-input/labels.ts
var DATE_INPUT_LABELS = {
  month: "Month",
  day: "Day",
  year: "Year",
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  dayPeriod: "AM/PM",
  /**
   * The field's OWN errors — it reports what it cannot represent instead of rewriting it, and the
   * digits stay as typed. They win over a caller's `error` while they last (the caller only saw `null`), so this table is
   * where an app rewords them.
   *
   * `invalidDate`: a date segment outside its range (day 32, month 13, a year that is not CE 1–9999)
   * or a day its month does not have (29/02/2027, 31/04).
   */
  invalidDate: "Enter a valid date",
  /** A time segment outside its range — hour 25 (or 13 on a 12-hour clock), minute 75. */
  invalidTime: "Enter a valid time",
  /** A complete value outside `min`/`max`. Each bound arrives FORMATTED in the field's own `format`
   *  and `era` (so a พ.ศ. field names a พ.ศ. year), or `null` when that side is open. */
  outOfRange: (ctx) => ctx.min != null && ctx.max != null ? `Enter a date between ${ctx.min} and ${ctx.max}` : ctx.min == null ? `Enter a date on or before ${ctx.max ?? ""}` : `Enter a date on or after ${ctx.min}`
};
var DateInputReport = React2.createContext(null);
var SEG_BASE = (
  // UUI DateSegment: the focused (brand-boxed) segment bumps to `font-medium` (500).
  "rounded-sm px-0.5 tabular-nums caret-transparent outline-none cursor-default select-none focus:bg-brand-solid focus:font-medium focus:text-fg-white"
);
function DateInput(props) {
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
    className
  } = props;
  const t = useLabels("dateInput", DATE_INPUT_LABELS, labels);
  const app = useLocaleConfig();
  const era = eraProp ?? app.era ?? "ce";
  const { ref: fadeRef, style: fadeStyle } = useControlScrollFade(true);
  const parsed = React2.useMemo(() => parseFormat(format), [format]);
  const cfg = {
    ...parsed,
    era,
    yearMin: fromISO(min).year ?? 1,
    yearMax: fromISO(max).year ?? 9999
  };
  const specs = parsed.segs;
  const isControlled = value !== void 0;
  const [parts, setParts] = React2.useState(() => fromISO(value ?? defaultValue));
  const [raw, setRaw] = React2.useState({});
  const buf = React2.useRef({ seg: null, str: "" });
  function yearPending() {
    return buf.current.seg === "year" && buf.current.str.length > 0 && buf.current.str.length < 4;
  }
  function settled(p) {
    return yearPending() ? { ...p, year: null } : p;
  }
  function problemOf(p, r) {
    const pending = yearPending();
    const bad = Object.keys(r).filter((seg) => !(pending && seg === "year"));
    if (bad.some((seg) => DATE_SEG_NAMES.includes(seg)) || isImpossibleDate(settled(p))) return "invalidDate";
    if (bad.length > 0) return "invalidTime";
    if (pending || !cfg.hasDate) return null;
    const iso = toISO(p, cfg);
    return iso != null && isOutOfRange(iso, min, max) ? "outOfRange" : null;
  }
  function isoOf(p, r) {
    if (yearPending() || problemOf(p, r) != null) return null;
    return toISO(p, cfg);
  }
  React2.useEffect(() => {
    if (!isControlled || value === isoOf(parts, raw)) return;
    setParts(fromISO(value));
    setRaw({});
  }, [value]);
  const lastFormat = React2.useRef(format);
  React2.useEffect(() => {
    if (lastFormat.current === format) return;
    lastFormat.current = format;
    const next = isoOf(parts, raw);
    if (next !== (value ?? null)) onValueChange?.(next);
  }, [format]);
  const problem = problemOf(parts, raw);
  const impossible = problem != null;
  const callerError = error != null && error !== "" ? error : void 0;
  const ownError = problem === "outOfRange" ? t.outOfRange({ min: formatBound(min), max: formatBound(max) }) : problem == null ? void 0 : t[problem];
  const shownError = ownError ?? callerError;
  const { isInvalid, showError } = useFieldValidity(invalid || impossible, shownError);
  const report = React2.useContext(DateInputReport);
  const onImpossibleChange = report?.onImpossibleChange ?? null;
  React2.useEffect(() => {
    if (onImpossibleChange == null) return;
    onImpossibleChange(impossible);
    return () => onImpossibleChange(false);
  }, [onImpossibleChange, impossible]);
  const messageBase = React2.useId();
  const hintId = `${messageBase}-hint`;
  const errorId = `${messageBase}-error`;
  const describedBy = showError ? errorId : hint != null && hint !== "" ? hintId : void 0;
  const refs = {
    month: React2.useRef(null),
    day: React2.useRef(null),
    year: React2.useRef(null),
    hour: React2.useRef(null),
    minute: React2.useRef(null),
    second: React2.useRef(null),
    dayPeriod: React2.useRef(null)
  };
  function formatBound(bound) {
    if (bound == null || bound === "") return null;
    const b = fromISO(bound);
    return specs.filter(({ seg }) => DATE_SEG_NAMES.includes(seg)).map(({ seg, sep }, index) => (index === 0 ? "" : sep ?? "") + displaySeg(seg, b, cfg)).join("");
  }
  function update(next, nextRaw = raw) {
    setParts(next);
    setRaw(nextRaw);
    onValueChange?.(isoOf(next, nextRaw));
    if (report?.onCleared != null && cfg.hasDate && isDateEmpty(next, nextRaw) && !isDateEmpty(parts, raw)) report.onCleared();
  }
  function isDateEmpty(p, r) {
    return specs.filter(({ seg }) => DATE_SEG_NAMES.includes(seg)).every(({ seg }) => r[seg] == null && getDisp(seg, p, cfg) == null);
  }
  function focusSeg(index) {
    const seg = specs[clamp(index, 0, specs.length - 1)].seg;
    refs[seg].current?.focus();
  }
  function setSeg(seg, v) {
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
  function typeDigit(seg, index, digit) {
    if (seg === "dayPeriod") return;
    if (buf.current.seg !== seg) buf.current = { seg, str: "" };
    if (seg === "year") {
      const str2 = (buf.current.str + String(digit)).slice(-4);
      buf.current.str = str2;
      setSeg("year", Number(str2));
      if (str2.length >= 4) {
        buf.current = { seg: null, str: "" };
        focusSeg(index + 1);
      }
      return;
    }
    const { lo, hi } = ownRange(seg, cfg);
    const str = buf.current.str + String(digit);
    const n = Number(str);
    buf.current.str = str;
    const complete = str.length >= 2 || n * 10 > hi;
    setSeg(seg, !complete && n === 0 && lo >= 1 ? null : n);
    if (complete) {
      buf.current = { seg: null, str: "" };
      focusSeg(index + 1);
    }
  }
  function step(seg, delta) {
    buf.current = { seg: null, str: "" };
    const { lo, hi } = dispBounds(seg, parts, cfg);
    const cur = raw[seg] ?? getDisp(seg, parts, cfg);
    if (cur == null) {
      if (seg === "year") {
        const nowY = (/* @__PURE__ */ new Date()).getFullYear() + (cfg.era === "be" ? 543 : 0);
        setSeg("year", clamp(nowY, lo, hi));
      } else {
        setSeg(seg, delta > 0 ? lo : hi);
      }
    } else if (cur > hi || cur < lo) {
      setSeg(seg, delta > 0 ? lo : hi);
    } else if (seg === "year") {
      setSeg("year", clamp(cur + delta, lo, hi));
    } else {
      setSeg(seg, wrap(cur, delta, lo, hi));
    }
  }
  function onSegKeyDown(seg, index) {
    return (e) => {
      if (disabled) return;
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
      }
    };
  }
  function onPaste(e) {
    if (disabled) return;
    const text = e.clipboardData.getData("text");
    const parsed2 = parsePastedDate(text, cfg);
    if (parsed2) {
      e.preventDefault();
      buf.current = { seg: null, str: "" };
      const next = applyPastedDate(parts, parsed2, cfg);
      const nextRaw = { ...raw };
      for (const seg2 of Object.keys(parsed2)) delete nextRaw[seg2];
      if (next.year != null && (next.year < 1 || next.year > 9999)) {
        nextRaw.year = next.year + (cfg.era === "be" ? BE_OFFSET : 0);
        next.year = null;
      }
      update(next, nextRaw);
      const filled = new Set(Object.keys(parsed2));
      if (filled.has("hour")) filled.add("dayPeriod");
      let last = -1;
      for (const [index, spec] of specs.entries()) if (filled.has(spec.seg)) last = index;
      if (last !== -1) globalThis.requestAnimationFrame(() => focusSeg(last));
      return;
    }
    const trimmed = text.trim();
    const target = e.target.closest?.("[data-segment]");
    const seg = target?.dataset.segment;
    if (!/^\d{1,4}$/.test(trimmed) || seg == null || seg === "dayPeriod") return;
    e.preventDefault();
    buf.current = { seg: null, str: "" };
    setSeg(seg, Number(trimmed));
  }
  function onCopy(e) {
    const iso = isoOf(parts, raw);
    if (iso == null) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", iso);
  }
  function segText(seg) {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return pad(Number(buf.current.str), 4);
    const bad = raw[seg];
    if (bad != null) return pad(bad, segDigits(seg));
    return displaySeg(seg, parts, cfg);
  }
  function segEmpty(seg) {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return false;
    return raw[seg] == null && getDisp(seg, parts, cfg) == null;
  }
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      tooltip,
      tooltipDescription,
      labelId: id ? `${id}-label` : void 0,
      messageId: { hint: hintId, error: errorId },
      required,
      hideRequiredIndicator,
      hint,
      error: shownError,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        FieldShell,
        {
          size,
          invalid: isInvalid,
          disabled,
          leading,
          trailing,
          leadingAddon,
          trailingAddon,
          children: [
            /* @__PURE__ */ jsx(
              "div",
              {
                ref: fadeRef,
                style: fadeStyle,
                role: "group",
                "aria-label": label,
                onPaste,
                onCopy,
                className: "scrollbar-none flex min-w-0 flex-1 items-center overflow-x-auto",
                children: specs.map(({ seg, sep }, index) => {
                  const { lo, hi } = dispBounds(seg, parts, cfg);
                  return /* @__PURE__ */ jsxs(React2.Fragment, { children: [
                    sep != null ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "px-0.5 text-fg-quaternary", children: sep }) : null,
                    /* @__PURE__ */ jsx(
                      "div",
                      {
                        ref: refs[seg],
                        role: "spinbutton",
                        "data-segment": seg,
                        tabIndex: disabled ? -1 : 0,
                        "aria-label": t[seg],
                        "aria-describedby": describedBy,
                        "aria-valuenow": raw[seg] ?? getDisp(seg, parts, cfg) ?? void 0,
                        "aria-valuemin": lo,
                        "aria-valuemax": hi,
                        "aria-valuetext": segText(seg),
                        onKeyDown: onSegKeyDown(seg, index),
                        className: cn(SEG_BASE, segEmpty(seg) ? "text-quaternary uppercase" : "text-primary"),
                        children: segText(seg)
                      }
                    )
                  ] }, seg);
                })
              }
            ),
            /* @__PURE__ */ jsx(Field.Control, { type: "hidden", name, required, value: isoOf(parts, raw) ?? "", readOnly: true })
          ]
        }
      )
    }
  );
}

export { DateInput, DateInputReport };
//# sourceMappingURL=chunk-IDFF2KEG.js.map
//# sourceMappingURL=chunk-IDFF2KEG.js.map