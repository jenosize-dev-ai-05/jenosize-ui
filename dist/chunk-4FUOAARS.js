import { DEFAULT_FORMAT, parseFormat, fromISO, isImpossibleDate, dispBounds, segValueText, getDisp, toISO, parsePastedDate, applyPastedDate, clamp, pad, displaySeg, setDisp, wrap } from './chunk-UCMCJW6C.js';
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
  /** The error under the field when its segments name a day the month does not have — 29/02/2027,
   *  31/04. The digits stay as typed; a caller's own `error` still wins. */
  invalidDate: "Enter a valid date"
};
var ImpossibleDateReport = React2.createContext(null);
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
  const buf = React2.useRef({ seg: null, str: "" });
  function yearPending() {
    return buf.current.seg === "year" && buf.current.str.length > 0 && buf.current.str.length < 4;
  }
  function settled(p) {
    return yearPending() ? { ...p, year: null } : p;
  }
  function isoOf(p) {
    if (yearPending() || isImpossibleDate(p)) return null;
    return toISO(p, cfg);
  }
  React2.useEffect(() => {
    if (isControlled && value !== isoOf(parts)) setParts(fromISO(value));
  }, [value]);
  const lastFormat = React2.useRef(format);
  React2.useEffect(() => {
    if (lastFormat.current === format) return;
    lastFormat.current = format;
    const next = isoOf(parts);
    if (next !== (value ?? null)) onValueChange?.(next);
  }, [format]);
  const impossible = isImpossibleDate(settled(parts));
  const callerError = error != null && error !== "" ? error : void 0;
  const shownError = callerError ?? (impossible ? t.invalidDate : void 0);
  const { isInvalid, showError } = useFieldValidity(invalid || impossible, shownError);
  const report = React2.useContext(ImpossibleDateReport);
  React2.useEffect(() => {
    if (report == null) return;
    report(impossible);
    return () => report(false);
  }, [report, impossible]);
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
  function update(next) {
    setParts(next);
    onValueChange?.(isoOf(next));
  }
  function focusSeg(index) {
    const seg = specs[clamp(index, 0, specs.length - 1)].seg;
    refs[seg].current?.focus();
  }
  function setSeg(seg, v) {
    update(setDisp(seg, parts, cfg, v));
  }
  function typeDigit(seg, index, digit) {
    if (seg === "dayPeriod") return;
    if (buf.current.seg !== seg) buf.current = { seg, str: "" };
    if (seg === "year") {
      const str2 = (buf.current.str + String(digit)).slice(-4);
      buf.current.str = str2;
      update(setDisp("year", parts, cfg, Number(str2)));
      if (str2.length >= 4) {
        buf.current = { seg: null, str: "" };
        focusSeg(index + 1);
      }
      return;
    }
    const { lo, hi: segHi } = dispBounds(seg, parts, cfg);
    const hi = seg === "day" ? 31 : segHi;
    let str = buf.current.str + String(digit);
    if (Number(str) > hi) str = String(digit);
    const n = Number(str);
    buf.current.str = str;
    const commit = n === 0 && lo >= 1 ? null : n;
    setSeg(seg, commit);
    const complete = str.length >= 2 || n * 10 > hi;
    if (complete && commit != null) {
      buf.current = { seg: null, str: "" };
      focusSeg(index + 1);
    }
  }
  function step(seg, delta) {
    buf.current = { seg: null, str: "" };
    const { lo, hi } = dispBounds(seg, parts, cfg);
    const cur = getDisp(seg, parts, cfg);
    if (cur == null) {
      if (seg === "year") {
        const nowY = (/* @__PURE__ */ new Date()).getFullYear() + (cfg.era === "be" ? 543 : 0);
        setSeg("year", clamp(nowY, lo, hi));
      } else {
        setSeg(seg, delta > 0 ? lo : hi);
      }
    } else if (cur > hi) {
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
          if (getDisp(seg, parts, cfg) == null) {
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
      update(applyPastedDate(parts, parsed2, cfg));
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
    const { lo, hi } = dispBounds(seg, parts, cfg);
    setSeg(seg, clamp(Number(trimmed), lo, hi));
  }
  function onCopy(e) {
    const iso = isoOf(parts);
    if (iso == null) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", iso);
  }
  function segText(seg) {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return pad(Number(buf.current.str), 4);
    return displaySeg(seg, parts, cfg);
  }
  function segEmpty(seg) {
    if (seg === "year" && buf.current.seg === "year" && buf.current.str !== "") return false;
    return getDisp(seg, parts, cfg) == null;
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
                        "aria-valuenow": getDisp(seg, parts, cfg) ?? void 0,
                        "aria-valuemin": lo,
                        "aria-valuemax": hi,
                        "aria-valuetext": segValueText(seg, parts, cfg),
                        onKeyDown: onSegKeyDown(seg, index),
                        className: cn(SEG_BASE, segEmpty(seg) ? "text-quaternary uppercase" : "text-primary"),
                        children: segText(seg)
                      }
                    )
                  ] }, seg);
                })
              }
            ),
            /* @__PURE__ */ jsx(Field.Control, { type: "hidden", name, required, value: isoOf(parts) ?? "", readOnly: true })
          ]
        }
      )
    }
  );
}

export { DateInput, ImpossibleDateReport };
//# sourceMappingURL=chunk-4FUOAARS.js.map
//# sourceMappingURL=chunk-4FUOAARS.js.map