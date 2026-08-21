import { useControllable } from './chunk-WJB5GWAZ.js';
import { COLOR_PICKER_LABELS, normalizeSwatch, emitPick, useResolvedColors, useColorState, swatchPaint, SwatchRow, ValueRow, useTrackDrag, SwatchDot, HUE_PAINT, THUMB, alphaPaint, TRACK, useRovingIndex, SWATCH_SELECTED, swatchMeta, trackKeyStep } from './chunk-QTWRR7IS.js';
import { COLOR_FORMATS, parseColor, BLACK, toHex, readableOn, hueColor, sameColor } from './chunk-UHSGD4CD.js';
import { Button } from './chunk-R25NHHYT.js';
import { PlusIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZJIY642R.js';
import { devWarn } from './chunk-SF3HCW4G.js';
import * as React3 from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var READOUT = {
  light: "text-fg-white",
  dark: "text-primary"
};
function ColorSwatchPicker({
  swatches,
  value: valueProp,
  defaultValue,
  onValueChange,
  formats = COLOR_FORMATS,
  alpha = true,
  preview = true,
  swatchSize = "md",
  labels,
  className
}) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React3.useRef(null);
  const [format, setFormat] = React3.useState(() => formats[0] ?? "hex");
  const items = React3.useMemo(() => swatches.map((s) => normalizeSwatch(s)), [swatches]);
  const seed = defaultValue ?? items[0]?.color ?? "#000000";
  const [color, setColor] = useControllable(valueProp, seed, void 0);
  const emit = React3.useCallback(
    (next, meta) => {
      setColor(next);
      emitPick(onValueChange, next, meta);
    },
    [onValueChange, setColor]
  );
  const { lookup, resolveNow } = useResolvedColors(
    React3.useMemo(() => [...items.map((s) => s.color), color], [items, color]),
    root
  );
  const view = lookup(color) ?? color;
  const state = useColorState({ color: view, format, alpha, onColorChange: emit });
  const rgba = parseColor(state.text, { quiet: true }) ?? BLACK;
  const css = toHex(rgba);
  const pick = (swatch) => {
    const hex = swatch.literal ?? resolveNow(swatch.color);
    if (hex === null) return;
    state.setText(hex, swatchMeta(swatch));
  };
  return /* @__PURE__ */ jsxs("div", { ref: root, className: cn("flex flex-col", className), children: [
    preview ? /* @__PURE__ */ jsx("div", { className: "px-1 pt-1", children: /* @__PURE__ */ jsx("div", { className: "flex h-32 w-full items-center justify-center rounded-xl ring-1 ring-on-color ring-inset", style: { background: swatchPaint(css) }, children: /* @__PURE__ */ jsxs("p", { className: cn("flex items-center gap-1 text-lg font-semibold", READOUT[readableOn(rgba)]), children: [
      /* @__PURE__ */ jsx("span", { className: "opacity-50", children: "#" }),
      css.slice(1)
    ] }) }) }) : null,
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-4 p-4", children: [
      /* @__PURE__ */ jsx(
        SwatchRow,
        {
          swatches: items,
          resolve: lookup,
          value: css,
          size: swatchSize,
          listLabel: t.swatches,
          optionLabel: (c) => t.swatch({ color: c }),
          onSelect: pick
        }
      ),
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
          alpha: alpha ? state.hsva.a : null,
          onAlphaChange: (a) => state.setChannels({ a })
        }
      )
    ] })
  ] });
}
ColorSwatchPicker.displayName = "ColorSwatchPicker";
var CHANNEL = {
  hue: {
    max: 360,
    step: 1 / 360,
    largeStep: 10 / 360,
    /** `w-9` fits `360°`, the widest string the channel can print. */
    readoutWidth: "w-9"
  },
  alpha: {
    max: 1,
    step: 0.01,
    largeStep: 0.1,
    /** `w-10` fits `100%`. */
    readoutWidth: "w-10"
  }
};
var clamp01 = (n) => n < 0 ? 0 : Math.min(n, 1);
function ColorSlider({
  channel,
  value: valueProp,
  defaultValue,
  onValueChange,
  baseColor,
  swatch = true,
  readout = true,
  disabled = false,
  labels,
  className
}) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const cfg = CHANNEL[channel];
  const [raw, setValue] = useControllable(valueProp, defaultValue ?? (channel === "alpha" ? 1 : 0), onValueChange);
  const value = clamp01(raw / cfg.max) * cfg.max;
  const base = React3.useMemo(() => {
    if (channel !== "alpha") return BLACK;
    if (baseColor === void 0) {
      devWarn('ColorSlider: channel="alpha" needs a `baseColor` to fade \u2014 falling back to black.');
      return BLACK;
    }
    return parseColor(baseColor) ?? BLACK;
  }, [baseColor, channel]);
  const setFraction = React3.useCallback(
    (f) => setValue(Number((clamp01(f) * cfg.max).toFixed(channel === "hue" ? 0 : 2))),
    [cfg.max, channel, setValue]
  );
  const { trackProps, dragging } = useTrackDrag({
    disabled,
    onDrag: (pt) => setFraction(pt.x)
  });
  const fraction = value / cfg.max;
  const onKeyDown = (e) => {
    if (disabled) return;
    const move = trackKeyStep(e.key, { axis: "x", step: cfg.step, largeStep: cfg.largeStep });
    if (move === null) return;
    e.preventDefault();
    setFraction("absolute" in move ? move.absolute === "min" ? 0 : 1 : fraction + move.dx);
  };
  const name = channel === "hue" ? t.hue : t.alpha;
  const percent = `${Math.round(fraction * 100)}%`;
  const degrees = String(Math.round(value));
  const readoutText = channel === "hue" ? `${degrees}\xB0` : percent;
  const chip = channel === "hue" ? hueColor(value) : toHex({ ...base, a: value });
  return /* @__PURE__ */ jsxs("div", { className: cn("flex items-center gap-3", className), children: [
    swatch ? /* @__PURE__ */ jsx(SwatchDot, { color: chip }) : null,
    /* @__PURE__ */ jsx(
      "div",
      {
        ...trackProps,
        role: "group",
        "aria-label": name,
        className: cn(TRACK, trackProps.className, "flex-1", disabled && "pointer-events-none cursor-not-allowed opacity-50"),
        style: { background: channel === "hue" ? HUE_PAINT : alphaPaint(base) },
        children: /* @__PURE__ */ jsx(
          "div",
          {
            role: "slider",
            tabIndex: disabled ? -1 : 0,
            "aria-label": name,
            "aria-orientation": "horizontal",
            "aria-valuemin": 0,
            "aria-valuemax": cfg.max,
            "aria-valuenow": channel === "hue" ? Math.round(value) : Math.round(value * 100),
            "aria-valuetext": channel === "hue" ? t.hueValue({ degrees }) : t.alphaValue({ percent }),
            "aria-disabled": disabled || void 0,
            "data-dragging": dragging || void 0,
            onKeyDown,
            className: cn(THUMB, "top-1/2"),
            style: { left: `${fraction * 100}%`, backgroundColor: chip }
          }
        )
      }
    ),
    readout ? /* @__PURE__ */ jsx("span", { className: cn("shrink-0 text-right text-sm text-primary tabular-nums", cfg.readoutWidth), children: readoutText }) : null
  ] });
}
ColorSlider.displayName = "ColorSlider";
function ColorPalettePicker({
  palette = [],
  value: valueProp,
  defaultValue,
  onValueChange,
  formats = COLOR_FORMATS,
  alpha = true,
  swatches,
  onAddSwatch,
  addingSwatch = false,
  labels,
  className
}) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React3.useRef(null);
  const [format, setFormat] = React3.useState(() => formats[0] ?? "hex");
  const [color, setColor] = useControllable(valueProp, defaultValue ?? "#000000", void 0);
  const emit = React3.useCallback(
    (next, meta) => {
      setColor(next);
      emitPick(onValueChange, next, meta);
    },
    [onValueChange, setColor]
  );
  const saved = React3.useMemo(() => (swatches ?? []).map((s) => normalizeSwatch(s)), [swatches]);
  const { lookup, resolveNow } = useResolvedColors(
    React3.useMemo(() => saved.map((s) => s.color), [saved]),
    root
  );
  const state = useColorState({ color, format, alpha, onColorChange: emit });
  const rgba = parseColor(state.text, { quiet: true }) ?? BLACK;
  const css = toHex(rgba);
  const columns = palette[0]?.length ?? 0;
  const cells = React3.useMemo(() => palette.flatMap((row) => [...row]), [palette]);
  const ragged = palette.findIndex((row) => row.length !== columns);
  React3.useEffect(() => {
    if (ragged !== -1) {
      devWarn(
        `<ColorPalettePicker> row ${ragged} has ${palette[ragged]?.length ?? 0} colors but row 0 has ${columns}. The grid is laid out against row 0, so a short row leaves holes. Make every row the same length.`
      );
    }
  }, [ragged, columns, palette]);
  const { itemProps } = useRovingIndex(cells.length, columns);
  return /* @__PURE__ */ jsxs("div", { ref: root, className: cn("flex flex-col gap-4 p-4", className), children: [
    cells.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-sm text-tertiary", children: t.emptyPalette }) : /* @__PURE__ */ jsx(
      "div",
      {
        role: "listbox",
        "aria-label": t.swatches,
        className: "grid overflow-hidden rounded-lg ring-1 ring-on-color ring-inset",
        style: { gridTemplateColumns: `repeat(${columns}, 1fr)` },
        children: cells.map((cell, index) => {
          const selected = sameColor(cell, css);
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              role: "option",
              "aria-selected": selected,
              "aria-label": t.swatch({ color: cell }),
              className: cn("relative aspect-square outline-none", selected && cn(SWATCH_SELECTED, "z-1")),
              style: { "--swatch-color": cell },
              onClick: () => state.setText(cell),
              ...itemProps(index),
              children: /* @__PURE__ */ jsx("span", { className: "block size-full", style: { background: swatchPaint(cell) } })
            },
            `${cell}-${index}`
          );
        })
      }
    ),
    alpha ? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2", children: [
      /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-secondary", children: t.opacity }),
      /* @__PURE__ */ jsx(
        ColorSlider,
        {
          channel: "alpha",
          baseColor: toHex({ ...rgba, a: 1 }),
          value: state.hsva.a,
          onValueChange: (a) => state.setChannels({ a }),
          swatch: false,
          readout: false,
          labels
        }
      )
    ] }) : null,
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
        alpha: alpha ? state.hsva.a : null,
        onAlphaChange: (a) => state.setChannels({ a })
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
          swatches: saved,
          resolve: lookup,
          value: css,
          listLabel: t.saved,
          optionLabel: (c) => t.swatch({ color: c }),
          onSelect: (swatch) => {
            const hex = swatch.literal ?? resolveNow(swatch.color);
            if (hex !== null) state.setText(hex, swatchMeta(swatch));
          }
        }
      )
    ] })
  ] });
}
ColorPalettePicker.displayName = "ColorPalettePicker";

export { ColorPalettePicker, ColorSlider, ColorSwatchPicker };
//# sourceMappingURL=chunk-EXRVOGJ5.js.map
//# sourceMappingURL=chunk-EXRVOGJ5.js.map