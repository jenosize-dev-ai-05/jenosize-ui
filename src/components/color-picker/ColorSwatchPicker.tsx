"use client";

import * as React from "react";

import { cn } from "../../lib/cn";
import { BLACK, COLOR_FORMATS, parseColor, readableOn, toHex, type ColorFormat } from "../../lib/color-value";
import { useLabels } from "../../lib/labels";
import { useControllable } from "../../lib/use-controllable";

import { COLOR_PICKER_LABELS } from "./labels";
import { swatchPaint, SwatchRow, type SwatchSize } from "./shared";
import { emitPick, normalizeSwatch, swatchMeta, useResolvedColors, type ColorPickMeta, type ColorSwatch } from "./swatches";
import { useColorState } from "./use-color-state";
import { ValueRow } from "./ValueRow";

import type { ColorPickerLabels } from "./labels";

export interface ColorSwatchPickerProps {
  /**
   * The colours on offer. Required — the grid IS the component.
   *
   * A plain CSS colour, or a `{ color, label }` whose `color` may be a **custom-property reference** —
   * a house token or the app's own (`var(--brand-hero)`). Those are ONE mechanism: the library ships
   * the grid, never the colour data.
   *
   * **Spell a house colour with `token("brand-600")`, not a hand-written `var(--color-…)`** — a checked
   * generated union against a string that fails silently.
   */
  swatches: readonly (string | ColorSwatch)[];
  /**
   * Any CSS colour, not only one of `swatches`: the value row can still type a colour freehand. A
   * `var()` is accepted here too and is displayed resolved — the picker EMITS canonical hex either way.
   */
  value?: string;
  defaultValue?: string;
  /**
   * `meta` is present only when the change came from a swatch, and carries its `token` (the `var()`
   * string, for a var-backed chip) and its `label`. The colour itself is always canonical hex.
   */
  onValueChange?: (color: string, meta?: ColorPickMeta) => void;
  /** Which notations the value row offers. @default all five */
  formats?: readonly ColorFormat[];
  /** Show the opacity segment in the value row. @default true */
  alpha?: boolean;
  /** The 128px colour preview above the grid, with the hex overlaid. @default true */
  preview?: boolean;
  /** Chip diameter — 20px (`md`) or 16px (`sm`). @default "md" */
  swatchSize?: SwatchSize;
  labels?: ColorPickerLabels;
  /** Layout and spacing only, merged via `cn()`. */
  className?: string;
}

/** The readout tone, chosen from the swatch's own luminance. */
const READOUT: Record<"light" | "dark", string> = {
  light: "text-fg-white",
  dark: "text-primary",
};

/**
 * A colour picked from a fixed set — a preview, a grid of chips, and the value row.
 *
 * **The preview's readout is a deliberate departure from the reference**, which paints it a
 * hard-coded white. White on an arbitrary user colour fails contrast on anything pale, and the
 * background here is runtime data rather than a token pair — so `pnpm contrast` cannot catch it and
 * the component has to choose. `readableOn()` picks light or near-black from the swatch's WCAG
 * luminance, at the crossover point of the two contrast ratios rather than an eyeballed midpoint.
 * The `opacity-50` on the `#` stays: the sigil is not data.
 */
export function ColorSwatchPicker({
  swatches,
  value: valueProp,
  defaultValue,
  onValueChange,
  formats = COLOR_FORMATS,
  alpha = true,
  preview = true,
  swatchSize = "md",
  labels,
  className,
}: ColorSwatchPickerProps) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React.useRef<HTMLDivElement>(null);
  const [format, setFormat] = React.useState<ColorFormat>(() => formats[0] ?? "hex");

  const items = React.useMemo(() => swatches.map((s) => normalizeSwatch(s)), [swatches]);
  const seed = defaultValue ?? items[0]?.color ?? "#000000";
  /* `onValueChange` is deliberately NOT handed to `useControllable`: that setter takes ONE parameter,
   * so a swatch's `meta` would be dropped on the floor. `emitPick` does both halves of what the hook's
   * `onChange` did — report in controlled AND uncontrolled mode — and carries the second argument. */
  const [color, setColor] = useControllable<string>(valueProp, seed, undefined);
  const emit = React.useCallback(
    (next: string, meta?: ColorPickMeta) => {
      setColor(next);
      emitPick(onValueChange, next, meta);
    },
    [onValueChange, setColor]
  );

  /* `color` is resolved for DISPLAY, and that is what makes a var-backed first swatch work as the
   * default at all: no colour is known before the DOM exists, so seeding the value with the hex would
   * either open the panel on black or need a one-shot "adopt the probe" write — and a value seeded
   * from a prop and then rewritten is the resync trap. Resolving on the way IN instead leaves the
   * caller's value alone and still paints the right colour, one frame late at worst. */
  const { lookup, resolveNow } = useResolvedColors(
    React.useMemo(() => [...items.map((s) => s.color), color], [items, color]),
    root
  );
  const view = lookup(color) ?? color;

  const state = useColorState<ColorPickMeta>({ color: view, format, alpha, onColorChange: emit });
  const rgba = parseColor(state.text, { quiet: true }) ?? BLACK;
  const css = toHex(rgba);

  const pick = (swatch: (typeof items)[number]) => {
    const hex = swatch.literal ?? resolveNow(swatch.color);
    // `null` means the probe found nothing real — an undefined custom property, or a bare colour name.
    // `useResolvedColors` has already said so once; a second warning per click would only add noise.
    if (hex === null) return;
    state.setText(hex, swatchMeta(swatch));
  };

  return (
    <div ref={root} className={cn("flex flex-col", className)}>
      {preview ? (
        <div className="px-1 pt-1">
          <div className="flex h-32 w-full items-center justify-center rounded-xl ring-1 ring-on-color ring-inset" style={{ background: swatchPaint(css) }}>
            <p className={cn("flex items-center gap-1 text-lg font-semibold", READOUT[readableOn(rgba)])}>
              <span className="opacity-50">#</span>
              {css.slice(1)}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 p-4">
        <SwatchRow
          swatches={items}
          resolve={lookup}
          value={css}
          size={swatchSize}
          listLabel={t.swatches}
          optionLabel={(c) => t.swatch({ color: c })}
          onSelect={pick}
        />
        <ValueRow
          t={t}
          text={state.text}
          onCommit={state.setText}
          format={format}
          onFormatChange={setFormat}
          formats={formats}
          color={css}
          alpha={alpha ? state.hsva.a : null}
          onAlphaChange={(a) => state.setChannels({ a })}
        />
      </div>
    </div>
  );
}

ColorSwatchPicker.displayName = "ColorSwatchPicker";
