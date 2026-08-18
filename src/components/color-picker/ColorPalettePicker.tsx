"use client";

import * as React from "react";

import { cn } from "../../lib/cn";
import { BLACK, COLOR_FORMATS, parseColor, sameColor, toHex, type ColorFormat } from "../../lib/color-value";
import { devWarn } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { useControllable } from "../../lib/use-controllable";
import { Button } from "../button/Button";
import { PlusIcon } from "../icons/core";

import { ColorSlider } from "./ColorSlider";
import { COLOR_PICKER_LABELS } from "./labels";
import { SWATCH_SELECTED, swatchPaint, SwatchRow, useRovingIndex } from "./shared";
import { emitPick, normalizeSwatch, swatchMeta, useResolvedColors, type ColorPickMeta, type ColorSwatch } from "./swatches";
import { useColorState } from "./use-color-state";
import { ValueRow } from "./ValueRow";

import type { ColorPickerLabels } from "./labels";

export interface ColorPalettePickerProps {
  /**
   * Rows of colours, rendered as one clipped tessellated block.
   *
   * **Default `[]`, and that is the whole opinion:** the library ships the grid renderer, never the
   * colour data. Shipping a built-in ramp would put ~187 literal hexes inside `src/components/**`
   * and an opinion the library does not hold; an empty palette renders its own empty message.
   */
  palette?: readonly (readonly string[])[];
  /** Any CSS colour, not only a cell: the value row can still type a colour freehand. */
  value?: string;
  defaultValue?: string;
  /**
   * `meta` is present only when the change came from a saved swatch, and carries its `token` (the
   * `var()` string, for a var-backed chip) and its `label`. The colour itself is always canonical hex.
   */
  onValueChange?: (color: string, meta?: ColorPickMeta) => void;
  formats?: readonly ColorFormat[];
  /** Show the Opacity track and the value row's opacity segment. @default true */
  alpha?: boolean;
  /**
   * The saved-colour shortcuts under the grid. `undefined` drops the section.
   *
   * Takes the same shape as `<ColorPicker>`'s: a plain CSS colour, or a `{ color, label }` whose
   * `color` may be a `var()` reference (use `token("brand-600")` for a house one). **`palette`
   * deliberately does not** — a tessellated ramp is
   * bulk colour DATA, laid out by row length, and a row of named objects there would be a second way
   * to say the same thing in the one place where the compact form is the readable one.
   */
  swatches?: readonly (string | ColorSwatch)[];
  onAddSwatch?: (color: string) => void;
  /** A save is in flight: Add shows its spinner and stops taking presses. Same contract as `<ColorPicker>`'s. @default false */
  addingSwatch?: boolean;
  labels?: ColorPickerLabels;
  /** Layout and spacing only, merged via `cn()`. */
  className?: string;
}

/**
 * A colour picked from a tessellated ramp — the grid, an Opacity track, the value row, and saved.
 *
 * **The column count is DERIVED from the first row's length, never a prop.** A `columns` prop would
 * be a second channel describing data the caller already passed, and the two could disagree; the row
 * itself is the only honest source. Ragged rows are a caller error the type cannot express, so they
 * are reported and rendered against the first row's width — short rows leave holes rather than
 * silently reflowing the whole grid, because a clamp would hide the mistake instead of showing it.
 */
export function ColorPalettePicker({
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
  className,
}: ColorPalettePickerProps) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React.useRef<HTMLDivElement>(null);
  const [format, setFormat] = React.useState<ColorFormat>(() => formats[0] ?? "hex");
  /* Not handed to `useControllable`: that setter takes ONE parameter and would drop a swatch's `meta`.
   * `emitPick` reports in both modes, exactly as the hook's own `onChange` does. */
  const [color, setColor] = useControllable<string>(valueProp, defaultValue ?? "#000000", undefined);
  const emit = React.useCallback(
    (next: string, meta?: ColorPickMeta) => {
      setColor(next);
      emitPick(onValueChange, next, meta);
    },
    [onValueChange, setColor]
  );

  const saved = React.useMemo(() => (swatches ?? []).map((s) => normalizeSwatch(s)), [swatches]);
  const { lookup, resolveNow } = useResolvedColors(
    React.useMemo(() => saved.map((s) => s.color), [saved]),
    root
  );

  const state = useColorState<ColorPickMeta>({ color, format, alpha, onColorChange: emit });
  const rgba = parseColor(state.text, { quiet: true }) ?? BLACK;
  const css = toHex(rgba);

  const columns = palette[0]?.length ?? 0;
  const cells = React.useMemo(() => palette.flatMap((row) => [...row]), [palette]);

  const ragged = palette.findIndex((row) => row.length !== columns);
  React.useEffect(() => {
    if (ragged !== -1) {
      devWarn(
        `<ColorPalettePicker> row ${ragged} has ${palette[ragged]?.length ?? 0} colors but row 0 has ${columns}. The grid is laid out against row 0, so a short row leaves holes. Make every row the same length.`
      );
    }
  }, [ragged, columns, palette]);

  const { itemProps } = useRovingIndex(cells.length, columns);

  return (
    <div ref={root} className={cn("flex flex-col gap-4 p-4", className)}>
      {cells.length === 0 ? (
        <p className="text-sm text-tertiary">{t.emptyPalette}</p>
      ) : (
        <div
          role="listbox"
          aria-label={t.swatches}
          className="grid overflow-hidden rounded-lg ring-1 ring-on-color ring-inset"
          style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
        >
          {cells.map((cell, index) => {
            const selected = sameColor(cell, css);
            return (
              <button
                key={`${cell}-${index}`}
                type="button"
                role="option"
                aria-selected={selected}
                aria-label={t.swatch({ color: cell })}
                // The cells tessellate: no gap, no per-cell radius, one clipped block. The selected
                // outline is the cell's OWN colour, which is why it travels as a custom property.
                className={cn("relative aspect-square outline-none", selected && cn(SWATCH_SELECTED, "z-1"))}
                style={{ "--swatch-color": cell } as React.CSSProperties}
                onClick={() => state.setText(cell)}
                {...itemProps(index)}
              >
                <span className="block size-full" style={{ background: swatchPaint(cell) }} />
              </button>
            );
          })}
        </div>
      )}

      {alpha ? (
        <div className="flex flex-col gap-2">
          {/* A section heading, NOT a `<label>`: there is no single form control beneath it, and the
              track already carries its own accessible name — naming it twice would double-announce. */}
          <p className="text-sm font-semibold text-secondary">{t.opacity}</p>
          <ColorSlider
            channel="alpha"
            baseColor={toHex({ ...rgba, a: 1 })}
            value={state.hsva.a}
            onValueChange={(a) => state.setChannels({ a })}
            swatch={false}
            readout={false}
            labels={labels}
          />
        </div>
      ) : null}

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

      {swatches === undefined ? null : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <p className="flex-1 text-sm font-semibold text-secondary">{t.saved}</p>
            {onAddSwatch === undefined ? null : (
              <Button
                variant="link"
                color="neutral"
                size="sm"
                leading={<PlusIcon />}
                loading={addingSwatch}
                showTextWhileLoading
                aria-label={t.addSwatch({ color: css })}
                onClick={() => onAddSwatch(css)}
              >
                {t.add}
              </Button>
            )}
          </div>
          {swatches.length === 0 ? (
            <p className="text-sm text-tertiary">{t.emptyPalette}</p>
          ) : (
            <SwatchRow
              swatches={saved}
              resolve={lookup}
              value={css}
              listLabel={t.saved}
              optionLabel={(c) => t.swatch({ color: c })}
              onSelect={(swatch) => {
                const hex = swatch.literal ?? resolveNow(swatch.color);
                if (hex !== null) state.setText(hex, swatchMeta(swatch));
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

ColorPalettePicker.displayName = "ColorPalettePicker";
