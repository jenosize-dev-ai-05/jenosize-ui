import { parseColor, toHex, sameColor, sortStops, toCss, sampleStops, reverseStops, BLACK, rgbaToHsva, hsvaToRgba, formatColor, COLOR_FORMATS, hueColor, convertKind, clampAlpha } from './chunk-UHSGD4CD.js';
import { Tabs } from './chunk-MVUNB43J.js';
import { ruleEdge } from './chunk-EVINS473.js';
import { NativeSelect } from './chunk-YKRE5NIH.js';
import { Button } from './chunk-3ZZZPT5G.js';
import { controlBoxClasses } from './chunk-A36W77MQ.js';
import { ArrowLeftRightIcon, PlusIcon, XIcon, PipetteIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { devWarn, warnRange, warnHostPadded } from './chunk-SF3HCW4G.js';
import { token } from './chunk-3ZEEGXYF.js';
import * as React5 from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

// src/components/color-picker/labels.ts
var COLOR_PICKER_LABELS = {
  /** The saturation plane, and the two tracks. */
  area: "Saturation and brightness",
  hue: "Hue",
  alpha: "Alpha",
  /** A track that edits opacity as its OWN subject rather than as a colour's channel. */
  opacity: "Opacity",
  /** The Solid / Gradient strip. A single mode renders no strip, so these appear together. */
  mode: "Color type",
  solid: "Solid",
  gradient: "Gradient",
  /** The value row. */
  format: "Color format",
  value: "Color value",
  alphaPercent: "Opacity percentage",
  eyedropper: "Pick a color from the screen",
  /** `<ColorInput>` — the bar, and the staged footer under `commit="confirm"`. */
  placeholder: "Select color",
  openPicker: "Select color",
  required: "required",
  cancel: "Cancel",
  apply: "Apply",
  /** The gradient body: the direction area, the type row, and the stop list. */
  direction: "Gradient direction and stops",
  gradientType: "Gradient type",
  typeLinear: "Linear",
  typeRadial: "Radial",
  typeAngular: "Angular",
  typeDiamond: "Diamond",
  reverse: "Reverse gradient",
  stops: "Stops",
  stopRail: "Gradient stops",
  addStop: "Add",
  stopOffset: "Stop position",
  /** Each endpoint handle and each rail thumb names the stop it moves. */
  stopAt: (c) => `Gradient stop at ${c.percent}`,
  removeStop: (c) => `Remove the stop at ${c.percent}`,
  /** The swatch grid and its header. */
  saved: "Saved",
  add: "Add",
  swatches: "Color swatches",
  emptyPalette: "No colors to choose from",
  /* The saved-GRADIENT grid, on the gradient tab. It reuses `saved` and `add` — the two sections are
   * one idea in two places and never appear together — but the listbox, the empty line and the two
   * names below are its own: "No colors to choose from" is false in front of a row of ramps, and a
   * ctx called `color` carrying `linear-gradient(…)` would be a lie the translator has to work around. */
  gradientSwatches: "Gradient swatches",
  emptyGradients: "No gradients to choose from",
  /* Holes ⇒ a `Label<Ctx>` function, never a `{token}` grammar: a grammar cannot express a plural,
   * and `Intl` belongs to the app. */
  areaValue: (c) => `Saturation ${c.saturation}, brightness ${c.brightness}`,
  hueValue: (c) => `${c.degrees} degrees`,
  alphaValue: (c) => `${c.percent} opacity`,
  swatch: (c) => `Color ${c.color}`,
  addSwatch: (c) => `Save ${c.color}`,
  gradientSwatch: (c) => `Gradient ${c.gradient}`,
  addGradientSwatch: (c) => `Save ${c.gradient}`
};
function normalizeSwatch(input) {
  const color = typeof input === "string" ? input : input.color;
  const label = typeof input === "string" ? void 0 : input.label;
  const direct = parseColor(color, { quiet: true });
  return { color, label, literal: direct === null ? null : toHex(direct) };
}
function swatchMeta(swatch) {
  const token2 = swatch.literal === null ? swatch.color : void 0;
  if (token2 === void 0 && swatch.label === void 0) return void 0;
  return { ...token2 !== void 0 && { token: token2 }, ...swatch.label !== void 0 && { label: swatch.label } };
}
function normalizeGradientSwatch(input) {
  const named = "gradient" in input;
  const gradient = named ? input.gradient : input;
  const stops = sortStops(gradient.stops);
  return {
    gradient: { ...gradient, stops },
    label: named ? input.label : void 0,
    // Quiet: a `var()` is not a mistake, and this runs on every stop of every swatch of every render.
    literals: stops.map((s) => {
      const direct = parseColor(s.color, { quiet: true });
      return direct === null ? null : toHex(direct);
    })
  };
}
function gradientSwatchColors(swatches) {
  return swatches.flatMap((s) => s.gradient.stops.map((stop) => stop.color));
}
function resolveGradientSwatch(swatch, resolve) {
  const stops = [];
  for (const [i, stop] of swatch.gradient.stops.entries()) {
    const hex = swatch.literals[i] ?? resolve(stop.color);
    if (hex === null) return null;
    stops.push({ color: hex, offset: stop.offset });
  }
  return { ...swatch.gradient, stops };
}
function gradientSwatchMeta(swatch) {
  return swatch.label === void 0 ? void 0 : { label: swatch.label };
}
function sameGradient(a, b) {
  return toCss({ ...a, stops: sortStops(a.stops) }) === toCss({ ...b, stops: sortStops(b.stops) });
}
function emitPick(emit, value, meta) {
  if (emit === void 0) return;
  if (meta === void 0) emit(value);
  else emit(value, meta);
}
var SENTINEL_A = "rgb(1, 2, 3)";
var SENTINEL_B = "rgb(4, 5, 6)";
function probeComputed(host, css) {
  const inner = document.createElement("span");
  inner.style.color = css;
  if (inner.style.color === "") return null;
  const outer = document.createElement("span");
  outer.setAttribute("aria-hidden", "true");
  outer.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden";
  outer.append(inner);
  host.append(outer);
  try {
    outer.style.color = SENTINEL_A;
    const a = globalThis.getComputedStyle(inner).color;
    outer.style.color = SENTINEL_B;
    const b = globalThis.getComputedStyle(inner).color;
    return a === b && a !== "" ? a : null;
  } finally {
    outer.remove();
  }
}
var readback;
function canvasReadback(css) {
  if (readback === void 0) readback = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const ctx = readback;
  if (ctx === null) return null;
  ctx.fillStyle = SENTINEL_A;
  ctx.fillStyle = css;
  const first = ctx.fillStyle;
  ctx.fillStyle = SENTINEL_B;
  ctx.fillStyle = css;
  if (ctx.fillStyle !== first) return null;
  const over = (background) => {
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const [r, g, b] = [d[0], d[1], d[2]];
    return r === void 0 || g === void 0 || b === void 0 ? null : [r, g, b];
  };
  const black = over("#000000");
  const white = over("#ffffff");
  if (black === null || white === null) return null;
  const a = 1 - (white[0] - black[0]) / 255;
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const channel = (i) => Math.min(255, Math.round(black[i] / a));
  return { r: channel(0), g: channel(1), b: channel(2), a: clampAlpha(a) };
}
function resolveCssColor(host, css) {
  const direct = parseColor(css, { quiet: true });
  if (direct !== null) return toHex(direct);
  const computed = probeComputed(host, css);
  if (computed === null) return null;
  const parsed = parseColor(computed, { quiet: true }) ?? canvasReadback(computed);
  return parsed === null ? null : toHex(parsed);
}
var EMPTY = /* @__PURE__ */ new Map();
function useResolvedColors(colors, host) {
  const [cache, setCache] = React5.useState(EMPTY);
  React5.useEffect(() => {
    const el = host.current;
    if (el === null) return;
    const missing = colors.filter((c) => parseColor(c, { quiet: true }) === null && !cache.has(c));
    if (missing.length === 0) return;
    const next = new Map(cache);
    for (const c of missing) {
      const hex = resolveCssColor(el, c);
      if (hex === null) {
        devWarn(
          `A color swatch of "${c}" could not be resolved to a color, so it cannot be picked. A \`var()\` swatch needs the custom property to be declared on the picker or an ancestor of it; anything else must be a color the browser itself accepts. For a HOUSE color use \`token("brand-600")\` rather than a hand-written \`var(--color-\u2026)\` \u2014 that argument is a checked union, so a name that does not exist is a type error instead of a swatch that silently does nothing.`
        );
      }
      next.set(c, hex);
    }
    setCache(next);
  }, [colors, cache, host]);
  React5.useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => setCache(EMPTY));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => observer.disconnect();
  }, []);
  const lookup = React5.useCallback(
    (color) => {
      const direct = parseColor(color, { quiet: true });
      if (direct !== null) return toHex(direct);
      return cache.get(color) ?? null;
    },
    [cache]
  );
  const resolveNow = React5.useCallback(
    (color) => {
      const known = lookup(color);
      if (known !== null) return known;
      const el = host.current;
      return el === null ? null : resolveCssColor(el, color);
    },
    [host, lookup]
  );
  return { lookup, resolveNow };
}
var THUMB = cn(
  "absolute size-5 rounded-full border-[3px] border-fg-white shadow-md",
  "-translate-x-1/2 -translate-y-1/2 cursor-grab outline-none data-dragging:cursor-grabbing",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
);
var TRACK = "relative h-3 w-full cursor-pointer rounded-full ring-[0.5px] ring-inset ring-on-color";
var AREA = "relative aspect-square w-full shrink-0 rounded-lg ring-[0.5px] ring-inset ring-on-color";
var HUE_PAINT = "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)";
var CHECKERBOARD = "repeating-conic-gradient(#ccc 0%,#ccc 25%,#fff 0%,#fff 50%) 50% center / 8px 8px";
function areaPaint(h) {
  return `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), ${hueColor(h)}`;
}
function alphaPaint(rgba) {
  const opaque = toHex({ ...rgba, a: 1 });
  return `linear-gradient(to right, ${toHex({ ...rgba, a: 0 })}, ${opaque}), ${CHECKERBOARD}`;
}
function swatchPaint(color) {
  if (color.includes("gradient(")) return `${color}, ${CHECKERBOARD}`;
  return `linear-gradient(${color}, ${color}), ${CHECKERBOARD}`;
}
var SWATCH_OUTER = "shrink-0 cursor-pointer rounded-full outline-none disabled:cursor-not-allowed";
var SWATCH_INNER = "block size-full rounded-full ring-1 ring-inset ring-on-color";
var SWATCH_SELECTED = "outline-solid outline-2 outline-offset-2 outline-(--swatch-color)";
var SWATCH_SIZE = { sm: "size-4", md: "size-5" };
var CHIP_BOX = {
  color: SWATCH_SIZE,
  ramp: { sm: "h-4 w-8", md: "h-5 w-10" }
};
var CHIP_RADIUS = { color: "rounded-full", ramp: "rounded-md" };
function SwatchChip({
  shape,
  size,
  paint,
  outline,
  label,
  title,
  selected,
  onSelect,
  itemProps
}) {
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      role: "option",
      "aria-selected": selected,
      "aria-label": label,
      title,
      className: cn(SWATCH_OUTER, CHIP_BOX[shape][size], CHIP_RADIUS[shape], selected && SWATCH_SELECTED),
      style: { "--swatch-color": outline },
      onClick: onSelect,
      ...itemProps,
      children: /* @__PURE__ */ jsx("span", { className: cn(SWATCH_INNER, CHIP_RADIUS[shape]), style: { background: paint } })
    }
  );
}
function useRovingIndex(count, columns) {
  const [active, setActive] = React5.useState(0);
  const items = React5.useRef([]);
  const current = Math.min(active, Math.max(0, count - 1));
  const move = (to) => {
    const next = Math.min(Math.max(to, 0), count - 1);
    setActive(next);
    items.current[next]?.focus();
  };
  const itemProps = (index) => ({
    tabIndex: index === current ? 0 : -1,
    ref: (el) => {
      items.current[index] = el;
    },
    onFocus: () => setActive(index),
    onKeyDown: (e) => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : columns !== null && e.key === "ArrowDown" ? columns : columns !== null && e.key === "ArrowUp" ? -columns : null;
      if (step !== null) {
        e.preventDefault();
        move(index + step);
        return;
      }
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        move(e.key === "Home" ? 0 : count - 1);
      }
    }
  });
  return { itemProps };
}
function SwatchDot({ color, size = "sm", className }) {
  return /* @__PURE__ */ jsx("span", { "aria-hidden": true, className: cn(SWATCH_INNER, "shrink-0", SWATCH_SIZE[size], className), style: { background: swatchPaint(color) } });
}
function SwatchRow({
  swatches,
  resolve,
  value,
  size = "md",
  listLabel,
  optionLabel,
  onSelect,
  className
}) {
  const { itemProps } = useRovingIndex(swatches.length, null);
  return /* @__PURE__ */ jsx("div", { role: "listbox", "aria-label": listLabel, className: cn("flex flex-wrap gap-2", className), children: swatches.map((swatch, index) => {
    const hex = swatch.literal ?? resolve(swatch.color);
    const selected = hex !== null && sameColor(hex, value);
    return /* @__PURE__ */ jsx(
      SwatchChip,
      {
        shape: "color",
        size,
        paint: swatchPaint(swatch.color),
        outline: swatch.color,
        label: swatch.label ?? optionLabel(swatch.literal === null ? hex ?? swatch.color : swatch.color),
        title: swatch.label,
        selected,
        onSelect: () => onSelect(swatch),
        itemProps: itemProps(index)
      },
      `${swatch.color}-${index}`
    );
  }) });
}
function GradientSwatchRow({
  swatches,
  resolve,
  value,
  size = "md",
  listLabel,
  optionLabel,
  onSelect,
  className
}) {
  const { itemProps } = useRovingIndex(swatches.length, null);
  return /* @__PURE__ */ jsx("div", { role: "listbox", "aria-label": listLabel, className: cn("flex flex-wrap gap-2", className), children: swatches.map((swatch, index) => {
    const resolved = resolveGradientSwatch(swatch, resolve);
    const selected = resolved !== null && value !== null && sameGradient(resolved, value);
    const paint = toCss(swatch.gradient);
    return /* @__PURE__ */ jsx(
      SwatchChip,
      {
        shape: "ramp",
        size,
        paint: swatchPaint(paint),
        outline: resolved === null ? swatch.gradient.stops[0]?.color ?? "currentcolor" : sampleStops(resolved.stops, 0.5),
        label: swatch.label ?? optionLabel(toCss(resolved ?? swatch.gradient)),
        title: swatch.label,
        selected,
        onSelect: () => onSelect(swatch),
        itemProps: itemProps(index)
      },
      `${paint}-${index}`
    );
  }) });
}
var TRACK_GESTURE = "touch-none select-none";
var clamp01 = (n) => n < 0 ? 0 : Math.min(n, 1);
function useTrackDrag(cfg) {
  const [dragging, setDragging] = React5.useState(false);
  const cfgRef = React5.useRef(cfg);
  cfgRef.current = cfg;
  const gesture = React5.useRef(null);
  React5.useEffect(() => () => gesture.current?.end("cancel"), []);
  const onPointerDown = React5.useCallback((e) => {
    if (cfgRef.current.disabled === true || e.button !== 0 || gesture.current !== null) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const { pointerId } = e;
    const emit = (clientX, clientY, phase) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      cfgRef.current.onDrag({ x: clamp01((clientX - r.left) / r.width), y: clamp01((clientY - r.top) / r.height) }, phase);
    };
    const onMove = (ev) => {
      if (ev.pointerId === pointerId) emit(ev.clientX, ev.clientY, "move");
    };
    const onUp = (ev) => {
      if (ev.pointerId === pointerId) end("end");
    };
    const onLost = (ev) => {
      if (ev.pointerId === pointerId) end("cancel");
    };
    const onKey = (ev) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      ev.preventDefault();
      end("cancel");
    };
    const end = (reason) => {
      if (gesture.current === null) return;
      gesture.current = null;
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onLost);
      el.removeEventListener("lostpointercapture", onLost);
      document.removeEventListener("keydown", onKey, true);
      if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
      setDragging(false);
      if (reason === "end") cfgRef.current.onEnd?.();
      else cfgRef.current.onCancel?.();
    };
    gesture.current = { end };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onLost);
    el.addEventListener("lostpointercapture", onLost);
    document.addEventListener("keydown", onKey, { capture: true });
    setDragging(true);
    emit(e.clientX, e.clientY, "start");
  }, []);
  return { trackProps: { onPointerDown, className: TRACK_GESTURE }, dragging };
}
function trackKeyStep(key, opts) {
  const { axis, step, largeStep } = opts;
  switch (key) {
    case "ArrowLeft": {
      return { dx: -step, dy: 0 };
    }
    case "ArrowRight": {
      return { dx: step, dy: 0 };
    }
    // On a 1-D track ↑/↓ are a second spelling of →/←, which is what every slider does. On the area
    // they move the OTHER axis, and up means up — `y` grows downward, so the sign flips here rather
    // than at two call sites.
    case "ArrowUp": {
      return axis === "x" ? { dx: step, dy: 0 } : { dx: 0, dy: -step };
    }
    case "ArrowDown": {
      return axis === "x" ? { dx: -step, dy: 0 } : { dx: 0, dy: step };
    }
    case "PageUp": {
      return axis === "x" ? { dx: largeStep, dy: 0 } : { dx: 0, dy: -largeStep };
    }
    case "PageDown": {
      return axis === "x" ? { dx: -largeStep, dy: 0 } : { dx: 0, dy: largeStep };
    }
    case "Home": {
      return { absolute: "min" };
    }
    case "End": {
      return { absolute: "max" };
    }
    default: {
      return null;
    }
  }
}
var FORMAT_TEXT = {
  hex: "Hex",
  rgb: "RGB",
  css: "CSS",
  hsl: "HSL",
  hsb: "HSB"
};
var segment = (side) => cn(
  controlBoxClasses({ size: "sm" }),
  "flex h-9 items-center gap-2 px-2.5 focus-within:z-10",
  side === "left" ? "min-w-0 flex-1 rounded-l-lg rounded-r-none" : "-ml-px w-14 shrink-0 rounded-l-none rounded-r-lg"
);
var BARE_INPUT = "w-full min-w-0 bg-transparent text-sm text-primary outline-hidden placeholder:text-placeholder";
function ValueRow({ text, onCommit, format, onFormatChange, formats, color, alpha, onAlphaChange, t }) {
  const options = React5.useMemo(() => formats.map((f) => ({ value: f, label: FORMAT_TEXT[f] })), [formats]);
  return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
    formats.length > 1 ? /* @__PURE__ */ jsx(
      NativeSelect,
      {
        size: "sm",
        fullWidth: false,
        className: "w-20 shrink-0",
        "aria-label": t.format,
        options,
        value: format,
        onChange: (e) => onFormatChange(e.target.value)
      }
    ) : (
      // One option is not a choice — the same derived affordance the mode strip follows.
      /* @__PURE__ */ jsx("span", { className: "w-20 shrink-0 truncate text-sm font-medium text-primary", children: FORMAT_TEXT[format] })
    ),
    /* @__PURE__ */ jsx(ValuePair, { t, text, onCommit, color, alpha, onAlphaChange, className: "flex-1" })
  ] });
}
function ValuePair({ text, onCommit, color, alpha, onAlphaChange, t, className }) {
  const [buffer, setBuffer] = React5.useState(null);
  const [bad, setBad] = React5.useState(false);
  const shown = buffer ?? text;
  const [alphaBuffer, setAlphaBuffer] = React5.useState(null);
  const alphaShown = alphaBuffer ?? (alpha === null ? "" : String(Math.round(alpha * 100)));
  return /* @__PURE__ */ jsxs("div", { className: cn("flex min-w-0 shadow-xs", className), children: [
    /* @__PURE__ */ jsxs("div", { className: cn(segment("left"), bad && "outline-error_subtle"), children: [
      /* @__PURE__ */ jsx(SwatchDot, { color }),
      /* @__PURE__ */ jsx(
        "input",
        {
          "aria-label": t.value,
          "aria-invalid": bad || void 0,
          className: BARE_INPUT,
          value: shown,
          spellCheck: false,
          autoComplete: "off",
          onChange: (e) => {
            setBuffer(e.target.value);
            setBad(!onCommit(e.target.value));
          },
          onBlur: () => {
            setBuffer(null);
            setBad(false);
          }
        }
      )
    ] }),
    alpha === null ? null : /* @__PURE__ */ jsx("div", { className: segment("right"), children: /* @__PURE__ */ jsx(
      "input",
      {
        "aria-label": t.alphaPercent,
        inputMode: "numeric",
        className: cn(BARE_INPUT, "tabular-nums"),
        value: alphaShown,
        spellCheck: false,
        autoComplete: "off",
        onChange: (e) => {
          const raw = e.target.value.replaceAll("%", "").trim();
          setAlphaBuffer(raw);
          const n = Number(raw);
          if (raw !== "" && Number.isFinite(n)) onAlphaChange(Math.min(100, Math.max(0, n)) / 100);
        },
        onBlur: () => setAlphaBuffer(null)
      }
    ) })
  ] });
}
var TYPES = ["linear", "radial", "angular", "diamond"];
var TYPE_LABEL = {
  linear: "typeLinear",
  radial: "typeRadial",
  angular: "typeAngular",
  diamond: "typeDiamond"
};
var MIN_STOPS = 2;
var clamp012 = (n) => n < 0 ? 0 : Math.min(n, 1);
var pct = (n) => `${Math.round(n * 100)}%`;
function endpoints(angle) {
  const rad = angle * Math.PI / 180;
  const dx = Math.sin(rad) * 50;
  const dy = Math.cos(rad) * 50;
  return { start: [50 - dx, 50 + dy], end: [50 + dx, 50 - dy] };
}
function angleAt(x, y) {
  const deg = Math.atan2(x - 0.5, 0.5 - y) * 180 / Math.PI;
  return (Math.round(deg) + 360) % 360;
}
function GradientPicker({ value, onValueChange, alpha = true, swatches, onAddSwatch, addingSwatch = false, labels, className }) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React5.useRef(null);
  const stops = React5.useMemo(() => sortStops(value.stops), [value.stops]);
  React5.useEffect(() => {
    warnRange("GradientPicker", "angle", Number.isFinite(value.angle) ? 0 : NaN, 0, 360);
  }, [value.angle]);
  React5.useEffect(() => {
    if (value.stops.length < MIN_STOPS) {
      devWarn(
        `<GradientPicker> was given ${value.stops.length} stop(s); a gradient needs at least ${MIN_STOPS}. The rail renders what it was handed, but the ramp has no direction until a second stop exists.`
      );
    }
  }, [value.stops.length]);
  const emit = (next) => onValueChange({ ...value, ...next });
  const setStops = (next) => emit({ stops: sortStops(next) });
  const current = React5.useMemo(() => ({ ...value, stops }), [value, stops]);
  const currentCss = toCss(current);
  const savedItems = React5.useMemo(() => (swatches ?? []).map((s) => normalizeGradientSwatch(s)), [swatches]);
  const { lookup, resolveNow } = useResolvedColors(
    React5.useMemo(() => gradientSwatchColors(savedItems), [savedItems]),
    root
  );
  const replaceStop = (index, patch) => setStops(stops.map((s, i) => i === index ? { ...s, ...patch } : s));
  const dragEnd = React5.useRef("end");
  const area = useTrackDrag({
    onDrag: (pt) => {
      const a = angleAt(pt.x, pt.y);
      emit({ angle: dragEnd.current === "end" ? a : (a + 180) % 360 });
    }
  });
  const { start, end } = endpoints(value.angle);
  const onEndpointKey = (e) => {
    const move = trackKeyStep(e.key, { axis: "x", step: 1 / 360, largeStep: 15 / 360 });
    if (move === null) return;
    e.preventDefault();
    if ("absolute" in move) emit({ angle: move.absolute === "min" ? 0 : 180 });
    else emit({ angle: (value.angle + move.dx * 360 + 360) % 360 });
  };
  const handle = (which, at, offset) => /* @__PURE__ */ jsx(
    "div",
    {
      role: "slider",
      tabIndex: 0,
      "aria-label": t.stopAt({ percent: pct(offset) }),
      "aria-valuemin": 0,
      "aria-valuemax": 360,
      "aria-valuenow": Math.round(which === "end" ? value.angle : (value.angle + 180) % 360),
      "aria-valuetext": t.hueValue({ degrees: String(Math.round(value.angle)) }),
      onKeyDown: onEndpointKey,
      onPointerDown: () => {
        dragEnd.current = which;
      },
      className: cn(THUMB, "z-10"),
      style: {
        left: `${at[0]}%`,
        top: `${at[1]}%`,
        background: sampleStops(stops, offset)
      }
    },
    which
  );
  const railTarget = React5.useRef(null);
  const rail = useTrackDrag({
    onDrag: (pt, phase) => {
      if (phase === "start" && railTarget.current === null) {
        const added = { color: sampleStops(stops, pt.x), offset: clamp012(pt.x) };
        const next = sortStops([...stops, added]);
        railTarget.current = next.indexOf(added);
        setStops(next);
        return;
      }
      const i = railTarget.current;
      if (i === null) return;
      const moved = stops.map((s, k) => k === i ? { ...s, offset: clamp012(pt.x) } : s);
      const sorted = sortStops(moved);
      railTarget.current = sorted.indexOf(moved[i]);
      setStops(sorted);
    },
    onEnd: () => {
      railTarget.current = null;
    },
    onCancel: () => {
      railTarget.current = null;
    }
  });
  const onRailKey = (index) => (e) => {
    const stop = stops[index];
    if (stop === void 0) return;
    if ((e.key === "Delete" || e.key === "Backspace") && stops.length > MIN_STOPS) {
      e.preventDefault();
      setStops(stops.filter((_, i) => i !== index));
      return;
    }
    const move = trackKeyStep(e.key, { axis: "x", step: 0.01, largeStep: 0.1 });
    if (move === null) return;
    e.preventDefault();
    const next = "absolute" in move ? move.absolute === "min" ? 0 : 1 : clamp012(stop.offset + move.dx);
    setStops(stops.map((s, i) => i === index ? { ...s, offset: next } : s));
  };
  const setStopColor = (index, text) => {
    const rgba = parseColor(text, { quiet: true });
    if (rgba === null) return false;
    replaceStop(index, { color: toHex(alpha ? rgba : { ...rgba, a: 1 }) });
    return true;
  };
  const addStop = () => {
    let at = 0.5;
    let widest = -1;
    for (let i = 0; i < stops.length - 1; i++) {
      const gap = stops[i + 1].offset - stops[i].offset;
      if (gap > widest) {
        widest = gap;
        at = stops[i].offset + gap / 2;
      }
    }
    setStops([...stops, { color: sampleStops(stops, at), offset: at }]);
  };
  const railPaint = `linear-gradient(90deg, ${stops.map((s) => `${s.color} ${pct(s.offset)}`).join(", ")})`;
  return /* @__PURE__ */ jsxs("div", { ref: root, className: cn("flex flex-col gap-3 p-4", className), children: [
    /* @__PURE__ */ jsxs("div", { ...area.trackProps, role: "group", "aria-label": t.direction, className: cn(AREA, area.trackProps.className, "bg-transparent"), children: [
      /* @__PURE__ */ jsx("div", { className: "absolute inset-0 overflow-hidden rounded-lg ring-[0.5px] ring-on-color ring-inset", style: { background: toCss(value) } }),
      /* @__PURE__ */ jsx("svg", { className: "pointer-events-none absolute inset-0 size-full overflow-visible", "aria-hidden": true, children: /* @__PURE__ */ jsx(
        "line",
        {
          x1: `${start[0]}%`,
          y1: `${start[1]}%`,
          x2: `${end[0]}%`,
          y2: `${end[1]}%`,
          stroke: token("fg-on-color"),
          strokeWidth: 2,
          strokeDasharray: "3 5",
          strokeLinecap: "round"
        }
      ) }),
      handle("start", start, 0),
      handle("end", end, 1)
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsx(
        NativeSelect,
        {
          size: "sm",
          fullWidth: false,
          className: "w-32",
          "aria-label": t.gradientType,
          options: TYPES.map((type) => ({ value: type, label: t[TYPE_LABEL[type]] })),
          value: value.type,
          onChange: (e) => emit({ type: e.target.value })
        }
      ),
      /* @__PURE__ */ jsx(
        Button,
        {
          variant: "tertiary",
          color: "neutral",
          size: "sm",
          iconOnly: true,
          leading: /* @__PURE__ */ jsx(ArrowLeftRightIcon, {}),
          "aria-label": t.reverse,
          onClick: () => setStops(reverseStops(stops))
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { ...rail.trackProps, role: "group", "aria-label": t.stopRail, className: cn(TRACK, rail.trackProps.className), style: { background: railPaint }, children: stops.map((stop, index) => /* @__PURE__ */ jsx(
      "div",
      {
        role: "slider",
        tabIndex: 0,
        "aria-label": t.stopAt({ percent: pct(stop.offset) }),
        "aria-orientation": "horizontal",
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": Math.round(stop.offset * 100),
        "aria-valuetext": pct(stop.offset),
        onPointerDown: () => {
          railTarget.current = index;
        },
        onKeyDown: onRailKey(index),
        className: cn(THUMB, "top-1/2"),
        style: { left: pct(stop.offset), background: stop.color }
      },
      `${stop.offset}-${index}`
    )) }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsx("p", { className: "flex-1 text-sm font-semibold text-secondary", children: t.stops }),
      /* @__PURE__ */ jsx(Button, { variant: "link", color: "neutral", size: "sm", leading: /* @__PURE__ */ jsx(PlusIcon, {}), onClick: addStop, children: t.addStop })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "flex flex-col gap-3", children: stops.map((stop, index) => {
      const rgba = parseColor(stop.color, { quiet: true }) ?? BLACK;
      return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsx(OffsetInput, { t, offset: stop.offset, onCommit: (next) => replaceStop(index, { offset: next }) }),
        /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-1 items-center gap-1", children: [
          /* @__PURE__ */ jsx(
            ValuePair,
            {
              t,
              className: "flex-1",
              text: toHex({ ...rgba, a: 1 }),
              onCommit: (text) => setStopColor(index, text),
              color: stop.color,
              alpha: alpha ? rgba.a : null,
              onAlphaChange: (a) => replaceStop(index, { color: toHex({ ...rgba, a }) })
            }
          ),
          stops.length > MIN_STOPS ? /* @__PURE__ */ jsx(
            Button,
            {
              variant: "tertiary",
              color: "neutral",
              size: "sm",
              iconOnly: true,
              leading: /* @__PURE__ */ jsx(XIcon, {}),
              "aria-label": t.removeStop({ percent: pct(stop.offset) }),
              onClick: () => setStops(stops.filter((_, i) => i !== index))
            }
          ) : null
        ] })
      ] }, `row-${stop.offset}-${index}`);
    }) }),
    swatches === void 0 ? null : /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsx("p", { className: "flex-1 text-sm font-semibold text-secondary", children: t.saved }),
        onAddSwatch === void 0 ? null : /* @__PURE__ */ jsx(
          Button,
          {
            variant: "link",
            color: "neutral",
            size: "sm",
            leading: /* @__PURE__ */ jsx(PlusIcon, {}),
            loading: addingSwatch,
            showTextWhileLoading: true,
            "aria-label": t.addGradientSwatch({ gradient: currentCss }),
            onClick: () => onAddSwatch(current),
            children: t.add
          }
        )
      ] }),
      swatches.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-sm text-tertiary", children: t.emptyGradients }) : /* @__PURE__ */ jsx(
        GradientSwatchRow,
        {
          swatches: savedItems,
          resolve: lookup,
          value: current,
          listLabel: t.gradientSwatches,
          optionLabel: (gradient) => t.gradientSwatch({ gradient }),
          onSelect: (swatch) => {
            const picked = resolveGradientSwatch(swatch, resolveNow);
            if (picked !== null) emitPick(onValueChange, picked, gradientSwatchMeta(swatch));
          }
        }
      )
    ] })
  ] });
}
function OffsetInput({ offset, onCommit, t }) {
  const [buffer, setBuffer] = React5.useState(null);
  const shown = buffer ?? String(Math.round(offset * 100));
  return /* @__PURE__ */ jsx("div", { className: cn(controlBoxClasses({ size: "sm" }), "flex h-9 w-14 shrink-0 items-center px-2.5"), children: /* @__PURE__ */ jsx(
    "input",
    {
      "aria-label": t.stopOffset,
      inputMode: "numeric",
      className: "w-full min-w-0 bg-transparent text-sm text-primary tabular-nums outline-hidden",
      value: shown,
      spellCheck: false,
      autoComplete: "off",
      onChange: (e) => {
        const raw = e.target.value.replaceAll("%", "").trim();
        setBuffer(raw);
        const n = Number(raw);
        if (raw !== "" && Number.isFinite(n)) onCommit(clamp012(n / 100));
      },
      onBlur: () => setBuffer(null)
    }
  ) });
}
GradientPicker.displayName = "GradientPicker";
function sameRgba(a, b) {
  return a.r === b.r && a.g === b.g && a.b === b.b && Math.round(a.a * 255) === Math.round(b.a * 255);
}
function useColorState(opts) {
  const { color, format, alpha, onColorChange } = opts;
  const [hsva, setHsva] = React5.useState(() => rgbaToHsva(parseColor(color) ?? BLACK));
  const [seenColor, setSeenColor] = React5.useState(color);
  if (color !== seenColor) {
    setSeenColor(color);
    const incoming = parseColor(color);
    if (incoming !== null && !sameRgba(incoming, hsvaToRgba(hsva))) setHsva(rgbaToHsva(incoming, hsva));
  }
  const emit = React5.useCallback(
    (next, meta) => {
      setHsva(next);
      onColorChange(formatColor(hsvaToRgba(next), format), meta);
    },
    [format, onColorChange]
  );
  const setChannels = React5.useCallback((patch) => emit({ ...hsva, ...patch, ...!alpha && { a: 1 } }), [alpha, emit, hsva]);
  const setText = React5.useCallback(
    (text, meta) => {
      const rgba = parseColor(text);
      if (rgba === null) return false;
      emit(rgbaToHsva(alpha ? rgba : { ...rgba, a: 1 }, hsva), meta);
      return true;
    },
    [alpha, emit, hsva]
  );
  const lastFormat = React5.useRef(format);
  React5.useEffect(() => {
    if (lastFormat.current === format) return;
    lastFormat.current = format;
    onColorChange(formatColor(hsvaToRgba(hsva), format));
  }, [format]);
  return { hsva, setChannels, setText, text: formatColor(hsvaToRgba(hsva), format) };
}
var MODE_LABEL = { solid: "solid", gradient: "gradient" };
var pct2 = (n) => `${Math.round(n * 100)}%`;
function ColorPicker({
  value,
  onValueChange,
  formats = COLOR_FORMATS,
  alpha = true,
  modes = ["solid", "gradient"],
  eyedropper = true,
  swatches,
  onAddSwatch,
  addingSwatch = false,
  gradientSwatches,
  onAddGradientSwatch,
  addingGradientSwatch = false,
  labels,
  className
}) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React5.useRef(null);
  const [pick, setFormat] = React5.useState(null);
  const format = pick !== null && formats.includes(pick) ? pick : formats[0] ?? "hex";
  React5.useEffect(() => warnHostPadded("ColorPicker", root.current), []);
  const orphanGradient = value.kind === "gradient" && !modes.includes("gradient");
  React5.useEffect(() => {
    if (orphanGradient) {
      devWarn(
        '<ColorPicker> was given a gradient value but `modes` does not include "gradient", so there is no tab to edit it in. Showing its first stop as a solid. Add `modes={["solid", "gradient"]}`.'
      );
    }
  }, [orphanGradient]);
  const solidColor = value.kind === "solid" ? value.color : value.stops[0]?.color ?? "#000000";
  const items = React5.useMemo(() => (swatches ?? []).map((s) => normalizeSwatch(s)), [swatches]);
  const { lookup, resolveNow } = useResolvedColors(
    React5.useMemo(() => items.map((s) => s.color), [items]),
    root
  );
  const state = useColorState({
    color: solidColor,
    format,
    alpha,
    // `meta` is threaded, never invented: only `setText` carries one, so a drag, a typed edit and the
    // format effect all emit exactly what they emitted before — ONE argument, via `emitPick`.
    onColorChange: (next, meta) => emitPick(onValueChange, { kind: "solid", color: next }, meta)
  });
  const { hsva, setChannels } = state;
  const rgba = hsvaToRgba(hsva);
  const css = toHex(rgba);
  const stash = React5.useRef({});
  const selectMode = (next) => {
    if (next === value.kind) return;
    stash.current[value.kind] = value;
    onValueChange(stash.current[next] ?? convertKind(value, next));
  };
  const area = useTrackDrag({
    onDrag: (pt) => setChannels({ s: pt.x, v: 1 - pt.y })
  });
  const onAreaKey = (e) => {
    const move = trackKeyStep(e.key, { axis: "xy", step: 0.01, largeStep: 0.1 });
    if (move === null) return;
    e.preventDefault();
    if ("absolute" in move) setChannels(move.absolute === "min" ? { s: 0, v: 0 } : { s: 1, v: 1 });
    else setChannels({ s: clamp013(hsva.s + move.dx), v: clamp013(hsva.v - move.dy) });
  };
  const hue = useTrackDrag({ onDrag: (pt) => setChannels({ h: pt.x * 360 }) });
  const opacity = useTrackDrag({ onDrag: (pt) => setChannels({ a: Math.round(pt.x * 100) / 100 }) });
  const onTrackKey = (channel) => (e) => {
    const span = channel === "h" ? 360 : 1;
    const move = trackKeyStep(e.key, { axis: "x", step: 1 / (channel === "h" ? 360 : 100), largeStep: 0.1 });
    if (move === null) return;
    e.preventDefault();
    const current = (channel === "h" ? hsva.h / 360 : hsva.a) + ("absolute" in move ? 0 : move.dx);
    const next = "absolute" in move ? move.absolute === "min" ? 0 : 1 : clamp013(current);
    setChannels(channel === "h" ? { h: next * span } : { a: Math.round(next * 100) / 100 });
  };
  const [canSample, setCanSample] = React5.useState(false);
  React5.useEffect(() => setCanSample(typeof window !== "undefined" && globalThis.EyeDropper !== void 0), []);
  const sample = () => {
    const Ctor = globalThis.EyeDropper;
    if (Ctor === void 0) return;
    void new Ctor().open().then((result) => state.setText(result.sRGBHex)).catch(() => {
    });
  };
  return /* @__PURE__ */ jsxs("div", { ref: root, className: cn("flex flex-col", className), children: [
    modes.length > 1 ? /* @__PURE__ */ jsx("div", { className: cn("px-4 pt-4 pb-3", ruleEdge("line", "bottom")), children: /* @__PURE__ */ jsx(
      Tabs,
      {
        items: modes.map((m) => ({ value: m, label: t[MODE_LABEL[m]] })),
        value: value.kind,
        onValueChange: selectMode,
        variant: "pill",
        size: "sm",
        fitted: true,
        className: "w-full",
        "aria-label": t.mode
      }
    ) }) : null,
    value.kind === "gradient" && modes.includes("gradient") ? (
      /* `onValueChange` goes down UNWRAPPED, which is what carries a gradient pick's `meta` out with
         no second channel: the gradient body's emission signature is this one narrowed to its own
         half of the union. */
      /* @__PURE__ */ jsx(
        GradientPicker,
        {
          value,
          onValueChange,
          alpha,
          swatches: gradientSwatches,
          onAddSwatch: onAddGradientSwatch,
          addingSwatch: addingGradientSwatch,
          labels
        }
      )
    ) : /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-3 p-4", children: [
      /* @__PURE__ */ jsx("div", { ...area.trackProps, role: "group", "aria-label": t.area, className: cn(AREA, area.trackProps.className), style: { background: areaPaint(hsva.h) }, children: /* @__PURE__ */ jsx(
        "div",
        {
          role: "slider",
          tabIndex: 0,
          "aria-label": t.area,
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-valuenow": Math.round(hsva.s * 100),
          "aria-valuetext": t.areaValue({ saturation: pct2(hsva.s), brightness: pct2(hsva.v) }),
          "data-dragging": area.dragging || void 0,
          onKeyDown: onAreaKey,
          className: THUMB,
          style: {
            left: `${hsva.s * 100}%`,
            top: `${(1 - hsva.v) * 100}%`,
            backgroundColor: toHex({ ...rgba, a: 1 })
          }
        }
      ) }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
        eyedropper && canSample ? /* @__PURE__ */ jsx(Button, { variant: "secondary", size: "sm", iconOnly: true, leading: /* @__PURE__ */ jsx(PipetteIcon, {}), "aria-label": t.eyedropper, onClick: sample }) : null,
        /* @__PURE__ */ jsxs("div", { className: "flex flex-1 flex-col gap-3", children: [
          /* @__PURE__ */ jsx("div", { ...hue.trackProps, role: "group", "aria-label": t.hue, className: cn(TRACK, hue.trackProps.className), style: { background: HUE_PAINT }, children: /* @__PURE__ */ jsx(
            "div",
            {
              role: "slider",
              tabIndex: 0,
              "aria-label": t.hue,
              "aria-orientation": "horizontal",
              "aria-valuemin": 0,
              "aria-valuemax": 360,
              "aria-valuenow": Math.round(hsva.h),
              "aria-valuetext": t.hueValue({ degrees: String(Math.round(hsva.h)) }),
              "data-dragging": hue.dragging || void 0,
              onKeyDown: onTrackKey("h"),
              className: cn(THUMB, "top-1/2"),
              style: { left: `${hsva.h / 360 * 100}%`, backgroundColor: hueColor(hsva.h) }
            }
          ) }),
          alpha ? /* @__PURE__ */ jsx(
            "div",
            {
              ...opacity.trackProps,
              role: "group",
              "aria-label": t.alpha,
              className: cn(TRACK, opacity.trackProps.className),
              style: { background: alphaPaint(rgba) },
              children: /* @__PURE__ */ jsx(
                "div",
                {
                  role: "slider",
                  tabIndex: 0,
                  "aria-label": t.alpha,
                  "aria-orientation": "horizontal",
                  "aria-valuemin": 0,
                  "aria-valuemax": 100,
                  "aria-valuenow": Math.round(hsva.a * 100),
                  "aria-valuetext": t.alphaValue({ percent: pct2(hsva.a) }),
                  "data-dragging": opacity.dragging || void 0,
                  onKeyDown: onTrackKey("a"),
                  className: cn(THUMB, "top-1/2"),
                  style: { left: `${hsva.a * 100}%`, background: swatchPaint(css) }
                }
              )
            }
          ) : null
        ] })
      ] }),
      /* @__PURE__ */ jsx(
        ValueRow,
        {
          t,
          text: state.text,
          onCommit: state.setText,
          format,
          onFormatChange: setFormat,
          formats,
          color: css,
          alpha: alpha ? hsva.a : null,
          onAlphaChange: (a) => setChannels({ a })
        }
      ),
      swatches === void 0 ? null : /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsx("p", { className: "flex-1 text-sm font-semibold text-secondary", children: t.saved }),
          onAddSwatch === void 0 ? null : /* @__PURE__ */ jsx(
            Button,
            {
              variant: "link",
              color: "neutral",
              size: "sm",
              leading: /* @__PURE__ */ jsx(PlusIcon, {}),
              loading: addingSwatch,
              showTextWhileLoading: true,
              "aria-label": t.addSwatch({ color: css }),
              onClick: () => onAddSwatch(css),
              children: t.add
            }
          )
        ] }),
        swatches.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-sm text-tertiary", children: t.emptyPalette }) : /* @__PURE__ */ jsx(
          SwatchRow,
          {
            swatches: items,
            resolve: lookup,
            value: css,
            listLabel: t.swatches,
            optionLabel: (color) => t.swatch({ color }),
            onSelect: (swatch) => {
              const hex = swatch.literal ?? resolveNow(swatch.color);
              if (hex !== null) state.setText(hex, swatchMeta(swatch));
            }
          }
        )
      ] })
    ] })
  ] });
}
var clamp013 = (n) => n < 0 ? 0 : Math.min(n, 1);
ColorPicker.displayName = "ColorPicker";

export { COLOR_PICKER_LABELS, ColorPicker, GradientPicker, HUE_PAINT, MIN_STOPS, SWATCH_INNER, SWATCH_SELECTED, SwatchChip, SwatchDot, SwatchRow, THUMB, TRACK, ValueRow, alphaPaint, emitPick, normalizeSwatch, resolveCssColor, swatchMeta, swatchPaint, trackKeyStep, useColorState, useResolvedColors, useRovingIndex, useTrackDrag };
//# sourceMappingURL=chunk-4P3JA653.js.map
//# sourceMappingURL=chunk-4P3JA653.js.map