import { INTRINSIC_STACK, INTRINSIC_CELL, IntrinsicWidth } from './chunk-7S2TBALK.js';
import { useFieldValidity, FieldFrame } from './chunk-HB6UA6EF.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnPositiveNumber, devWarn, warnNeedsName, warnNonNegativeInt, warnStepFinerThanTrack } from './chunk-SF3HCW4G.js';
import { useDirection } from '@base-ui/react/direction-provider';
import { Slider as Slider$1 } from '@base-ui/react/slider';
import * as React from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

// src/components/slider/labels.ts
var SLIDER_LABELS = {
  /** `getAriaLabel(0)` on a range — the lower thumb. */
  minimum: "Minimum",
  /** `getAriaLabel(1)` on a range — the upper thumb. */
  maximum: "Maximum",
  /** The `editable` bubble's text input. It is a SECOND focusable control inside the slider, so it
   *  owes its own name — the thumbs keep theirs. */
  editValue: "Edit value"
};
var isDiscrete = (reason) => reason === "keyboard" || reason === "input-change";
var BAND = {
  horizontal: "relative flex h-6 w-full touch-none items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
  vertical: "relative flex h-full w-6 touch-none justify-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50"
};
var ROOT = {
  horizontal: "flex w-full flex-col",
  vertical: "flex h-full min-h-48 flex-row items-stretch"
};
function readoutClearance(orientation, valuePosition, hasBand) {
  if (valuePosition === "none") return false;
  if (orientation === "vertical") return !hasBand && "pr-16";
  if (valuePosition === "top-floating") return "pt-6";
  return !hasBand && "pb-7";
}
var RAIL_BASE = "relative rounded-full bg-quaternary";
var RAIL = {
  horizontal: { sm: "h-1 w-full", md: "h-1.5 w-full", lg: "h-2 w-full" },
  vertical: { sm: "h-full w-1", md: "h-full w-1.5", lg: "h-full w-2" }
};
var FILL = "rounded-full bg-brand-solid";
var THUMB_BASE = cn(
  "rounded-full bg-slider-handle-bg shadow-md ring-2 ring-slider-handle-border ring-inset",
  "cursor-grab outline-focus-ring data-dragging:cursor-grabbing",
  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
  "data-disabled:cursor-not-allowed"
);
var THUMB = { sm: "size-3", md: "size-4.5", lg: "size-6" };
var BUBBLE = "absolute rounded-lg bg-primary_alt px-2 py-1 shadow-lg ring-1 ring-secondary_alt ring-inset";
var BUBBLE_TEXT = "text-xs font-semibold text-tertiary tabular-nums";
var PLAIN_TEXT = "absolute text-sm font-medium text-primary tabular-nums";
var READOUT_OFFSET = {
  none: { horizontal: "", vertical: "" },
  bottom: { horizontal: "top-full mt-1.5 -translate-x-1/2", vertical: "left-full ml-3 translate-y-1/2" },
  "top-floating": { horizontal: "top-0 -translate-x-1/2 -translate-y-full", vertical: "left-full ml-3 translate-y-1/2" }
};
var MARK_BAND = {
  horizontal: { flat: "relative h-5 w-full", stacked: "relative h-6.25 w-full" },
  vertical: { flat: "relative ml-2 h-full w-max", stacked: "relative ml-2 h-full w-max" }
};
function markBandClear(orientation, valuePosition) {
  if (orientation === "vertical") return valuePosition !== "none" && "ml-16";
  return valuePosition === "bottom" && "mt-8";
}
var MARK_TEXT = "absolute text-xs whitespace-nowrap";
var MARK_TICK_PAINT = {
  horizontal: "h-2 w-0.5 bg-quaternary",
  vertical: "h-0.5 w-2 bg-quaternary"
};
var MARK_TICK_PULL = { horizontal: "-top-1.25", vertical: "-left-1.25" };
var MARK_TICK = {
  horizontal: cn("absolute", MARK_TICK_PULL.horizontal, MARK_TICK_PAINT.horizontal),
  vertical: cn("absolute", MARK_TICK_PULL.vertical, MARK_TICK_PAINT.vertical)
};
var MARK_TICK_INLINE = {
  horizontal: cn("absolute left-1/2 -translate-x-1/2", MARK_TICK_PULL.horizontal, MARK_TICK_PAINT.horizontal),
  vertical: cn("absolute top-1/2 -translate-y-1/2", MARK_TICK_PULL.vertical, MARK_TICK_PAINT.vertical)
};
var MARK_STACK = { horizontal: "pt-1.25", vertical: "pl-1.25" };
function toPercent(value, min, max) {
  if (max <= min || !Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, (value - min) * 100 / (max - min)));
}
function markAlign(percent, orientation) {
  if (orientation === "vertical") {
    if (percent <= 0) return "translate-y-0";
    return percent >= 100 ? "translate-y-full" : "translate-y-1/2";
  }
  if (percent <= 0) return "translate-x-0";
  return percent >= 100 ? "-translate-x-full" : "-translate-x-1/2";
}
function snapToStep(value, min, step) {
  if (!Number.isFinite(step) || step <= 0) return value;
  const stepped = min + Math.round((value - min) / step) * step;
  const decimals = (String(step).split(".", 2)[1] ?? "").length;
  return decimals === 0 ? stepped : Number(stepped.toFixed(Math.min(decimals + 2, 20)));
}
function bandAt(scale, value) {
  const last = scale.bands - 1;
  for (let index = 0; index < last; index++) if (value < (scale.points[index + 1] ?? Infinity)) return index;
  return Math.max(0, last);
}
function anchoredToTrack(scale, value) {
  const index = bandAt(scale, value);
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  if (hi <= lo) return index;
  return index + (Math.min(hi, Math.max(lo, value)) - lo) / (hi - lo);
}
function anchoredToDomain(scale, track) {
  const clamped = Math.min(scale.bands, Math.max(0, track));
  const index = Math.min(scale.bands - 1, Math.floor(clamped));
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  return lo + (clamped - index) * (hi - lo);
}
function anchoredSnap(scale, value) {
  const index = bandAt(scale, value);
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  const inside = Math.min(hi, Math.max(lo, value));
  return Math.min(hi, Math.max(lo, snapToStep(inside, lo, scale.steps[index] ?? 1)));
}
function anchoredMove(scale, from, direction, distance) {
  const here = bandAt(scale, from);
  const index = direction === -1 && from <= (scale.points[here] ?? 0) ? Math.max(0, here - 1) : here;
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  const step = scale.steps[index] ?? 1;
  const moved = from + direction * Math.max(step, distance ?? step);
  return anchoredSnap(scale, direction === 1 ? Math.min(hi, moved) : Math.max(lo, moved));
}
function restoreFocusVisible(input) {
  if (input.matches(":focus-visible")) return;
  input.blur();
  input.focus({ preventScroll: true, focusVisible: true });
}
var ANCHORED_KEYS = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"]);
var ANCHORED_COMPOSITE_KEYS = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);
function longest(candidates) {
  let widest = 0;
  for (const candidate of candidates) widest = Math.max(widest, candidate.length);
  return widest;
}
function SliderReadout(props) {
  const { text, editSeed, percent, position, orientation, widthFloor, candidates, editable, active, editLabel, onEditCommit } = props;
  const [draft, setDraft] = React.useState(null);
  const inputRef = React.useRef(null);
  const editing = draft !== null;
  React.useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);
  const raised = active || editing ? "z-10" : void 0;
  const offset = READOUT_OFFSET[position][orientation];
  const anchor = orientation === "vertical" ? { bottom: `${percent}%` } : { left: `${percent}%` };
  const floor = candidates === null ? { minWidth: `${widthFloor}ch` } : void 0;
  const body = candidates === null ? text : (
    /* The exact half: every label stacked into one grid cell, so the cell resolves to the widest
     member and the bubble stops resizing between stops. */
    /* @__PURE__ */ jsxs("span", { className: INTRINSIC_STACK, children: [
      /* @__PURE__ */ jsx("span", { className: cn(INTRINSIC_CELL, "text-center"), children: text }),
      /* @__PURE__ */ jsx(IntrinsicWidth, { candidates, className: "font-semibold" })
    ] })
  );
  if (position === "bottom") {
    return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(PLAIN_TEXT, offset, raised, "pointer-events-none"), style: { ...anchor, ...floor }, children: body });
  }
  const bubbleBody = floor ? /* @__PURE__ */ jsx("span", { className: "block text-center", style: floor, children: body }) : body;
  if (!editable) {
    return /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(BUBBLE, BUBBLE_TEXT, offset, raised, "pointer-events-none"), style: { ...anchor }, children: bubbleBody });
  }
  const stop = (event) => event.stopPropagation();
  if (editing) {
    return (
      /* `BUBBLE_TEXT` and `flex` are both HEIGHT, not decoration. Without the text class the wrapper
         keeps the inherited 16px/24px font, and its line-box STRUT — not the 18px input — sets the
         height, so the bubble grew 26px → 32px the moment it took focus; without `flex` the input is
         an inline-block on the baseline and the strut's descender adds the same kind of gap. As a
         flex line there is no strut and no baseline: the box is exactly the input's 18px + `py-2`. */
      /* @__PURE__ */ jsx("span", { className: cn(BUBBLE, BUBBLE_TEXT, offset, raised, "flex items-center"), style: { ...anchor }, onPointerDown: stop, children: /* @__PURE__ */ jsx(
        "input",
        {
          ref: inputRef,
          type: "text",
          inputMode: "decimal",
          "aria-label": editLabel,
          value: draft,
          onChange: (event) => setDraft(event.target.value),
          onBlur: () => {
            onEditCommit(draft);
            setDraft(null);
          },
          onKeyDown: (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onEditCommit(draft);
              setDraft(null);
            } else if (event.key === "Escape") {
              event.preventDefault();
              setDraft(null);
            }
          },
          className: cn(BUBBLE_TEXT, "block bg-transparent text-center outline-none"),
          style: { width: `${Math.max(widthFloor, draft.length)}ch` }
        }
      ) })
    );
  }
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      "aria-label": editLabel,
      onPointerDown: stop,
      onFocus: () => setDraft(String(editSeed)),
      className: cn(BUBBLE, BUBBLE_TEXT, offset, raised, "cursor-text outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"),
      style: { ...anchor },
      children: bubbleBody
    }
  );
}
function Slider(props) {
  const {
    size = "md",
    orientation = "horizontal",
    valuePosition = "none",
    band: bandMode = "labels",
    labels,
    name,
    form,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    className
  } = props;
  const t = useLabels("slider", SLIDER_LABELS, labels);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const labelId = React.useId();
  const direction = useDirection();
  const stops = props.stops;
  const isOrdinal = stops !== void 0;
  const anchors = isOrdinal ? void 0 : props.anchors;
  const hasAnchors = anchors !== void 0;
  const declaredStep = isOrdinal ? 1 : props.step ?? 1;
  const declaredLargeStep = isOrdinal ? 1 : props.largeStep ?? 10;
  const scale = React.useMemo(() => {
    if (anchors === void 0) return null;
    const points = [];
    const labels2 = [];
    const steps = [];
    for (const [index, anchor] of anchors.entries()) {
      warnPositiveNumber("Slider", `anchors[${index}].step`, anchor.step);
      if (!Number.isFinite(anchor.value)) {
        devWarn(`<Slider> \`anchors[${index}].value\` is not a finite number and is not drawn.`);
        continue;
      }
      const previous = points.at(-1);
      if (previous !== void 0 && anchor.value <= previous) {
        devWarn(
          `<Slider> \`anchors[${index}]\` (${anchor.value}) is not above the anchor before it (${previous}) and is not drawn \u2014 a scale runs one way, and a band of zero or negative width has no position to give.`
        );
        continue;
      }
      points.push(anchor.value);
      labels2.push(anchor.label);
      steps.push(anchor.step ?? declaredStep);
    }
    if (points.length < 2) {
      devWarn(`<Slider> \`anchors\` needs at least two usable boundaries \u2014 one point is not a scale.`);
      return null;
    }
    const bands = points.length - 1;
    if (anchors.at(-1)?.step !== void 0) {
      devWarn(`<Slider> the LAST \`anchors\` entry's \`step\` is ignored \u2014 no band starts there. A band's step is declared on the anchor that OPENS it.`);
    }
    let finest = 1;
    for (let index = 0; index < bands; index++) {
      const width = (points[index + 1] ?? 0) - (points[index] ?? 0);
      finest = Math.min(finest, 1, (steps[index] ?? 1) / width);
    }
    return { points, steps: steps.slice(0, bands), labels: labels2, bands, resolution: Math.max(finest / 4, 1e-6) };
  }, [anchors, declaredStep]);
  const min = isOrdinal || scale ? 0 : props.min ?? 0;
  const max = isOrdinal ? Math.max(0, stops.length - 1) : scale ? scale.bands : props.max ?? 100;
  const step = isOrdinal ? 1 : scale?.resolution ?? declaredStep;
  const largeStep = isOrdinal ? 1 : scale?.resolution ?? declaredLargeStep;
  const minStepsBetweenValues = isOrdinal || hasAnchors ? 0 : props.minStepsBetweenValues ?? 0;
  const format = isOrdinal ? void 0 : props.format;
  const marks = isOrdinal || hasAnchors ? void 0 : props.marks;
  const editableProp = isOrdinal ? false : props.editable ?? false;
  warnNeedsName("Slider", Boolean(label || ariaLabel || ariaLabelledBy));
  warnPositiveNumber("Slider", "step", isOrdinal ? void 0 : props.step);
  warnPositiveNumber("Slider", "largeStep", isOrdinal ? void 0 : props.largeStep);
  warnNonNegativeInt("Slider", "minStepsBetweenValues", isOrdinal || hasAnchors ? void 0 : props.minStepsBetweenValues);
  if (!isOrdinal && !hasAnchors && max <= min) devWarn(`<Slider> \`max\` (${max}) must be greater than \`min\` (${min}).`);
  if (bandMode !== "labels" && !isOrdinal && !hasAnchors && marks === void 0) {
    devWarn(`<Slider> \`band="${bandMode}"\` has no band to draw \u2014 a numeric scale needs \`marks\` to say where its positions are.`);
  }
  if (editableProp && valuePosition !== "top-floating") {
    devWarn('<Slider> `editable` needs `valuePosition="top-floating"` \u2014 there is no bubble to type into. Rendering read-only.');
  }
  const editable = editableProp && valuePosition === "top-floating";
  const controlRef = React.useRef(null);
  React.useEffect(() => {
    if (isOrdinal) return;
    const axis = orientation === "vertical" ? "height" : "width";
    if (!scale) {
      warnStepFinerThanTrack("Slider", "step", controlRef.current, { min, max, step }, axis);
      return;
    }
    let worst = -1;
    let at = 0;
    for (let index = 0; index < scale.bands; index++) {
      const density = ((scale.points[index + 1] ?? 0) - (scale.points[index] ?? 0)) / (scale.steps[index] ?? 1);
      if (density > worst) {
        worst = density;
        at = index;
      }
    }
    const lo = scale.points[at] ?? 0;
    const hi = scale.points[at + 1] ?? lo;
    warnStepFinerThanTrack("Slider", "step", controlRef.current, { min: lo, max: hi, step: scale.steps[at] ?? 1 }, axis, {
      portion: 1 / scale.bands,
      band: `${lo}\u2026${hi}`
    });
  }, [isOrdinal, scale, min, max, step, orientation]);
  const optionIndex = React.useCallback(
    (value) => {
      const at = stops?.findIndex((stop) => stop.value === value) ?? -1;
      return at === -1 ? 0 : at;
    },
    [stops]
  );
  const toTrackValue = React.useCallback((value) => scale ? anchoredToTrack(scale, value) : value, [scale]);
  const toDomainValue = React.useCallback((track) => scale ? anchoredSnap(scale, anchoredToDomain(scale, track)) : track, [scale]);
  const toNumbers = React.useCallback(
    (value) => {
      if (value === void 0 || value === null) return void 0;
      const list = Array.isArray(value) ? value : [value];
      return isOrdinal ? list.map(optionIndex) : list.map((v) => typeof v === "number" ? toTrackValue(v) : min);
    },
    [isOrdinal, optionIndex, toTrackValue, min]
  );
  const controlledNumbers = toNumbers(props.value);
  const isControlled = props.value !== void 0;
  const [uncontrolled, setUncontrolled] = React.useState(() => toNumbers(props.defaultValue) ?? [min]);
  const [activeIndex, setActiveIndex] = React.useState(null);
  const values = controlledNumbers ?? uncontrolled;
  const isRange = values.length > 1;
  const emitsArray = Array.isArray(props.value) || Array.isArray(props.defaultValue) || isRange;
  if (minStepsBetweenValues > 0 && isRange && max > min && (max - min) / step < minStepsBetweenValues * (values.length - 1)) {
    devWarn(
      `<Slider> \`minStepsBetweenValues\` (${minStepsBetweenValues}) needs more room than the scale has: ${values.length} thumbs cannot keep that gap across ${(max - min) / step} steps.`
    );
  }
  const fromNumbers = React.useCallback(
    (numbers) => {
      const out = isOrdinal ? numbers.map((index) => stops[Math.min(stops.length - 1, Math.max(0, Math.round(index)))]?.value) : numbers.map((track) => toDomainValue(track));
      return emitsArray ? out : out[0];
    },
    [isOrdinal, stops, toDomainValue, emitsArray]
  );
  const skipDisabled = React.useCallback(
    (index, from, discrete) => {
      if (!stops || !stops[index]?.disabled) return index;
      if (!discrete) return from;
      const forward = index >= from ? 1 : -1;
      for (let distance = 1; distance < stops.length; distance++) {
        const ahead = stops[index + forward * distance];
        if (ahead && !ahead.disabled) return index + forward * distance;
        const behind = stops[index - forward * distance];
        if (behind && !behind.disabled) return index - forward * distance;
      }
      return from;
    },
    [stops]
  );
  const correct = React.useCallback(
    (raw, discrete) => {
      if (isOrdinal) return raw.map((index, at) => skipDisabled(index, values[at] ?? index, discrete));
      if (scale) return raw.map((track) => anchoredToTrack(scale, anchoredSnap(scale, anchoredToDomain(scale, track))));
      return [...raw];
    },
    [isOrdinal, scale, skipDisabled, values]
  );
  const onValueChange = props.onValueChange;
  const onValueCommitted = props.onValueCommitted;
  const apply = React.useCallback(
    (next, details) => {
      if (next.length === values.length && next.every((n, at) => n === values[at])) return;
      if (!isControlled) setUncontrolled(next);
      onValueChange?.(fromNumbers(next), details);
    },
    [isControlled, onValueChange, fromNumbers, values]
  );
  const readoutOf = React.useCallback(
    (value) => {
      if (isOrdinal) return stops[Math.min(stops.length - 1, Math.max(0, Math.round(value)))]?.label ?? "";
      const domain = toDomainValue(value);
      if (format) return format(domain);
      return new Intl.NumberFormat().format(domain);
    },
    [isOrdinal, stops, toDomainValue, format]
  );
  const candidates = React.useMemo(() => isOrdinal ? stops.map((stop) => stop.label) : null, [isOrdinal, stops]);
  const widthFloor = React.useMemo(() => isOrdinal ? 0 : longest([readoutOf(min), readoutOf(max)]), [isOrdinal, readoutOf, min, max]);
  const slots = React.useMemo(() => {
    if (isOrdinal) {
      return stops.map((stop, index) => ({
        key: `${String(stop.value)}-${index}`,
        percent: toPercent(index, min, max),
        label: stop.label,
        disabled: stop.disabled ?? false
      }));
    }
    if (scale) {
      return scale.points.map((value, index) => ({
        key: `${value}-${index}`,
        percent: toPercent(index, 0, scale.bands),
        label: scale.labels[index] ?? null,
        disabled: false
      }));
    }
    if (marks === void 0) return null;
    const list = marks === "ends" ? [{ value: min }, { value: max }] : marks;
    return list.filter((mark) => {
      const inside = mark.value >= min && mark.value <= max;
      if (!inside) devWarn(`<Slider> a mark at ${mark.value} falls outside \`min\`\u2026\`max\` (${min}\u2026${max}) and is not drawn.`);
      return inside;
    }).map((mark, index) => ({
      key: `${mark.value}-${index}`,
      percent: toPercent(mark.value, min, max),
      // `marks="ends"` prints the bounds through the SAME formatter the readout uses, so a
      // currency scale reads `$0 … $10,000` without a second format prop.
      label: mark.label ?? (marks === "ends" ? readoutOf(mark.value) : null),
      disabled: false
    }));
  }, [isOrdinal, stops, scale, marks, min, max, readoutOf]);
  const numericValue = isRange ? values : values[0] ?? min;
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      tooltip,
      tooltipDescription,
      hint,
      error,
      required,
      hideRequiredIndicator,
      isInvalid,
      showError,
      size,
      disabled,
      name,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        Slider$1.Root,
        {
          className: cn(ROOT[orientation], readoutClearance(orientation, valuePosition, slots !== null)),
          value: numericValue,
          min,
          max,
          step,
          largeStep,
          minStepsBetweenValues,
          orientation,
          disabled,
          form,
          role: isRange ? "group" : void 0,
          "aria-labelledby": isRange ? ariaLabelledBy ?? (label ? labelId : void 0) : void 0,
          onValueChange: (next, details) => {
            const raw = Array.isArray(next) ? [...next] : [next];
            apply(correct(raw, isDiscrete(details.reason)), { reason: details.reason, activeThumbIndex: details.activeThumbIndex });
          },
          onValueCommitted: (next, details) => {
            const raw = Array.isArray(next) ? [...next] : [next];
            const corrected = correct(raw, isDiscrete(details.reason));
            onValueCommitted?.(fromNumbers(corrected), { reason: details.reason });
          },
          children: [
            /* @__PURE__ */ jsxs(Slider$1.Control, { ref: controlRef, className: BAND[orientation], children: [
              /* @__PURE__ */ jsx(Slider$1.Track, { className: cn(RAIL_BASE, RAIL[orientation][size]), children: /* @__PURE__ */ jsx(Slider$1.Indicator, { className: FILL }) }),
              values.map((_, index) => /* @__PURE__ */ jsx(
                Slider$1.Thumb,
                {
                  index,
                  className: cn(THUMB_BASE, THUMB[size]),
                  onFocus: () => setActiveIndex(index),
                  onBlur: () => setActiveIndex((current) => current === index ? null : current),
                  onPointerDown: () => setActiveIndex(index),
                  getAriaLabel: isRange ? (at) => at === 0 ? t.minimum : t.maximum : null,
                  "aria-label": isRange ? void 0 : ariaLabel,
                  getAriaValueText: (_formatted, value) => readoutOf(value),
                  onKeyDown: scale === null ? void 0 : (event) => {
                    if (!ANCHORED_KEYS.has(event.key)) return;
                    event.preventDefault();
                    if (ANCHORED_COMPOSITE_KEYS.has(event.key)) event.stopPropagation();
                    restoreFocusVisible(event.currentTarget);
                    const first = scale.points[0] ?? 0;
                    const last = scale.points[scale.bands] ?? first;
                    const from = toDomainValue(values[index] ?? 0);
                    const rtl = direction === "rtl";
                    const key = event.key;
                    const far = event.shiftKey || key === "PageUp" || key === "PageDown" ? declaredLargeStep : null;
                    const horizontal = key === "ArrowRight" || key === "ArrowLeft";
                    const up = horizontal ? key === "ArrowRight" !== rtl : key === "ArrowUp" || key === "PageUp";
                    const target = key === "Home" ? first : key === "End" ? last : anchoredMove(scale, from, up ? 1 : -1, far);
                    const lower = index > 0 ? toDomainValue(values[index - 1] ?? 0) : first;
                    const upper = index < values.length - 1 ? toDomainValue(values[index + 1] ?? scale.bands) : last;
                    const next = [...values];
                    next[index] = anchoredToTrack(scale, Math.min(upper, Math.max(lower, target)));
                    if (next[index] === values[index]) return;
                    apply(next, { reason: "keyboard", activeThumbIndex: index });
                    onValueCommitted?.(fromNumbers(next), { reason: "keyboard" });
                  }
                },
                index
              )),
              valuePosition === "none" ? null : values.map((value, index) => /* @__PURE__ */ jsx(
                SliderReadout,
                {
                  text: readoutOf(value),
                  editSeed: toDomainValue(value),
                  percent: toPercent(value, min, max),
                  position: valuePosition,
                  orientation,
                  widthFloor,
                  candidates,
                  editable,
                  active: activeIndex === index,
                  editLabel: t.editValue,
                  onEditCommit: (raw) => {
                    const cleaned = raw.replaceAll(/[^\d.eE+-]/g, "");
                    const parsed = Number(cleaned);
                    if (cleaned === "" || !Number.isFinite(parsed)) return;
                    const floor = scale ? scale.points[0] ?? min : min;
                    const ceiling = scale ? scale.points[scale.bands] ?? max : max;
                    const lower = index > 0 ? toDomainValue(values[index - 1] ?? min) + minStepsBetweenValues * declaredStep : floor;
                    const upper = index < values.length - 1 ? toDomainValue(values[index + 1] ?? max) - minStepsBetweenValues * declaredStep : ceiling;
                    const snapped = scale ? anchoredSnap(scale, parsed) : snapToStep(parsed, min, declaredStep);
                    const next = [...values];
                    next[index] = toTrackValue(Math.min(upper, Math.max(lower, snapped)));
                    if (next[index] === values[index]) return;
                    apply(next, { reason: "input-change", activeThumbIndex: index });
                    onValueCommitted?.(fromNumbers(next), { reason: "input-change" });
                  }
                },
                index
              ))
            ] }),
            slots === null ? null : (
              /* The band reserves its height whether or not its marks carry text, so toggling `marks`
                 on a live control never jumps the form row around it. `both` is the one mode that
                 reserves MORE, because it is the one that genuinely stacks two occupants. */
              /* @__PURE__ */ jsx(
                "div",
                {
                  "aria-hidden": "true",
                  className: cn(
                    MARK_BAND[orientation][bandMode === "both" ? "stacked" : "flat"],
                    // A notch is pulled back INTO the control's dead zone, and the band is a later
                    // sibling — so without this it would take a press meant for the track.
                    "pointer-events-none",
                    markBandClear(orientation, valuePosition)
                  ),
                  children: slots.map(
                    (mark) => (
                      /* No label to draw — either the slot never had one, or `ticks` suppressed it. Then
                         the tick IS the slot, and it takes the slot's own percentage. */
                      bandMode === "ticks" || mark.label === null || mark.label === void 0 ? /* @__PURE__ */ jsx(
                        "span",
                        {
                          className: cn(MARK_TICK[orientation], markAlign(mark.percent, orientation)),
                          style: orientation === "vertical" ? { bottom: `${mark.percent}%` } : { left: `${mark.percent}%` }
                        },
                        mark.key
                      ) : /* @__PURE__ */ jsxs(
                        "span",
                        {
                          className: cn(
                            MARK_TEXT,
                            markAlign(mark.percent, orientation),
                            bandMode === "both" && MARK_STACK[orientation],
                            mark.disabled ? "text-quaternary" : "text-tertiary"
                          ),
                          style: orientation === "vertical" ? { bottom: `${mark.percent}%` } : { left: `${mark.percent}%` },
                          children: [
                            bandMode === "both" ? /* @__PURE__ */ jsx("span", { className: MARK_TICK_INLINE[orientation] }) : null,
                            mark.label
                          ]
                        },
                        mark.key
                      )
                    )
                  )
                }
              )
            )
          ]
        }
      )
    }
  );
}

export { Slider };
//# sourceMappingURL=chunk-PRWPFBA5.js.map
//# sourceMappingURL=chunk-PRWPFBA5.js.map