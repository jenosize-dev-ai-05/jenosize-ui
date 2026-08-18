"use client";

import * as React from "react";

import { cn } from "../../lib/cn";
import { COLOR_FORMATS, convertKind, hsvaToRgba, hueColor, toHex, type ColorFormat, type ColorKind, type ColorPickerValue } from "../../lib/color-value";
import { devWarn, warnHostPadded } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { ruleEdge } from "../../lib/rule";
import { Button } from "../button/Button";
import { PipetteIcon, PlusIcon } from "../icons/core";
import { Tabs } from "../tabs/Tabs";

import { GradientPicker, type GradientValue } from "./GradientPicker";
import { COLOR_PICKER_LABELS } from "./labels";
import { alphaPaint, AREA, areaPaint, HUE_PAINT, swatchPaint, SwatchRow, THUMB, TRACK } from "./shared";
import { emitPick, normalizeSwatch, swatchMeta, useResolvedColors, type ColorPickMeta, type ColorSwatch, type GradientSwatch } from "./swatches";
import { trackKeyStep, useTrackDrag } from "./track-drag";
import { useColorState } from "./use-color-state";
import { ValueRow } from "./ValueRow";

import type { ColorPickerLabels } from "./labels";

/**
 * `EyeDropper` is not in TypeScript's `lib.dom.d.ts` (verified 2026-08-13).
 *
 * An ambient declaration rather than a `@ts-expect-error`: the latter reads as "this line is broken"
 * to anyone maintaining it, when in fact the API is real, shipping and simply not typed yet.
 */
declare global {
  /* `var` is what puts a name on `globalThis` in an ambient block — `const` would not. */
  var EyeDropper: (new () => { open: () => Promise<{ sRGBHex: string }> }) | undefined;
}

export interface ColorPickerProps {
  value: ColorPickerValue;
  /**
   * `meta` is present only when the change came from a swatch, and carries its `token` (the `var()`
   * string, for a var-backed chip) and its `label`. **The value stays canonical hex either way** — a
   * `var()` in `value.color` would reopen the 8-bit echo guard, the 1% alpha quantisation and all five
   * display notations, so the REFERENCE travels on its own channel instead. A caller who stores it gets
   * the theme axis for free (`--color-utility-blue-700` is blue-700 in light and blue-300 in dark);
   * one who ignores the second argument sees no change at all.
   */
  onValueChange: (value: ColorPickerValue, meta?: ColorPickMeta) => void;
  /**
   * Which notations the value row offers, in order. One entry pins the output shape and renders a
   * static label instead of a dropdown.
   * @default all five
   */
  formats?: readonly ColorFormat[];
  /** Show the alpha track and the opacity segment. @default true */
  alpha?: boolean;
  /**
   * Which tabs EXIST — a capability list, never a selection. The active tab is `value.kind`, because
   * a `mode` prop beside `value` would be two channels answering one question and they could
   * contradict each other. Fewer than two modes renders no strip: one tab is not a choice, so
   * `modes={["solid"]}` is how a picker that must only ever emit a solid says so.
   * @default ["solid", "gradient"]
   */
  modes?: readonly ColorKind[];
  /** Render the screen-sampling button where the browser supports it. @default true */
  eyedropper?: boolean;
  /**
   * The saved-colour shortcuts. `undefined` drops the whole section; `[]` renders its empty message.
   *
   * **Persistence is the caller's.** A saved palette is a preference, and a preference the server
   * must render is a cookie that arrives as a prop — `localStorage` is invisible to `renderToString`.
   *
   * A plain CSS colour, or a `{ color, label }` whose `color` may be a **custom-property reference** —
   * a house token or the app's own (`var(--brand-hero)`). One mechanism for both: the library ships the
   * grid, never the colour data. A var-backed chip is announced by its `label` and reports itself
   * through `onValueChange`'s second argument.
   *
   * **Spell a house colour with `token("brand-600")`, not a hand-written `var(--color-…)`** — that
   * argument is a generated closed union, so a name that does not exist is a type error rather than a
   * chip that silently cannot be picked.
   */
  swatches?: readonly (string | ColorSwatch)[];
  /** Adds the "Add" affordance. Without it the grid stays selectable, it just cannot grow. */
  onAddSwatch?: (color: string) => void;
  /**
   * A save is in flight: Add shows its spinner and stops taking presses.
   *
   * The panel does not know it — `swatches` is CONTROLLED and `onAddSwatch` only reports the press,
   * so whether a colour appears before or after the round trip is entirely the caller's order. What
   * the caller cannot express from outside is the AFFORDANCE: the only lever is withholding
   * `onAddSwatch`, which removes the button mid-interaction rather than disabling it — a control
   * that vanishes under the cursor. Hence one boolean, and a boolean is exact here: it describes a
   * binary (is a request out), not the colour, which the caller already holds.
   *
   * @default false
   */
  addingSwatch?: boolean;
  /**
   * The saved-GRADIENT shortcuts, on the Gradient tab. `undefined` drops the section; `[]` renders its
   * empty message.
   *
   * A SECOND list rather than a wider `swatches`, because the two are different things and a caller
   * persists them separately: `ColorSwatch.color` is one colour, and a gradient is a whole value —
   * type, angle and every stop. Flattening a ramp into a colour would name the swatch after a stop it
   * does not look like, and the chip has a different SHAPE for the same reason (a bar, not a dot).
   *
   * The pick reports only a `label` in its `meta`, never a `token`: a ramp has no single reference to
   * echo. See {@link GradientSwatch}.
   */
  gradientSwatches?: readonly (GradientValue | GradientSwatch)[];
  /** Adds "Add" to that section, reporting the gradient in force. */
  onAddGradientSwatch?: (gradient: GradientValue) => void;
  /** That save is in flight: its Add spins and stops taking presses. @default false */
  addingGradientSwatch?: boolean;
  labels?: ColorPickerLabels;
  /** Layout and spacing only, merged via `cn()`. */
  className?: string;
}

const MODE_LABEL: Record<ColorKind, keyof typeof COLOR_PICKER_LABELS> = { solid: "solid", gradient: "gradient" };

const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * The colour panel — saturation plane, eyedropper, hue and alpha tracks, value row, saved swatches.
 *
 * **It draws no surface and it holds no draft.** A `<Popover padding="none">` or
 * `<Card padding="none">` gives it a box, and `<ColorInput>` is what stages a change behind
 * Cancel/Apply — exactly the split `DateCalendar` and `DatePicker` already ship, whose rule is that
 * staging is a PICKER concern. Every row owns its own padding, which is what makes each of them
 * full-bleed and lets the mode strip's rule run edge to edge.
 */
export function ColorPicker({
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
  className,
}: ColorPickerProps) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const root = React.useRef<HTMLDivElement>(null);
  /* The PICK, not the format — `formats` is a prop and can narrow under a live pick, so the format
   * in force is DERIVED rather than stored. Seeding state from `formats[0]` once left a pick that
   * `formats` no longer offers: choose `css`, then have the caller narrow to `["hex"]`, and the row
   * renders the static "CSS" label (the one-entry path) on a picker documented as hex-pinned.
   * `useColorState`'s format effect cannot catch it either, because `format` itself never changed.
   * A pick that goes out of range falls back to the head and is RESTORED if `formats` widens again —
   * the same "kept within the session" rule the mode `stash` below already follows. */
  const [pick, setFormat] = React.useState<ColorFormat | null>(null);
  const format: ColorFormat = pick !== null && formats.includes(pick) ? pick : (formats[0] ?? "hex");

  React.useEffect(() => warnHostPadded("ColorPicker", root.current), []);

  /* A gradient value with no Gradient tab. It cannot silently edit `stops[0]` as a solid (that
   * rewrites the caller's value SHAPE on the first change) and it cannot render a tab that does not
   * exist — so it reports the mismatch, seeds the solid body from stop 0, and emits nothing until
   * the user actually edits. Phase 2 removes the case by shipping the tab. */
  const orphanGradient = value.kind === "gradient" && !modes.includes("gradient");
  React.useEffect(() => {
    if (orphanGradient) {
      devWarn(
        '<ColorPicker> was given a gradient value but `modes` does not include "gradient", so there is no tab to edit it in. Showing its first stop as a solid. Add `modes={["solid", "gradient"]}`.'
      );
    }
  }, [orphanGradient]);

  const solidColor = value.kind === "solid" ? value.color : (value.stops[0]?.color ?? "#000000");

  const items = React.useMemo(() => (swatches ?? []).map((s) => normalizeSwatch(s)), [swatches]);
  const { lookup, resolveNow } = useResolvedColors(
    React.useMemo(() => items.map((s) => s.color), [items]),
    root
  );

  const state = useColorState<ColorPickMeta>({
    color: solidColor,
    format,
    alpha,
    // `meta` is threaded, never invented: only `setText` carries one, so a drag, a typed edit and the
    // format effect all emit exactly what they emitted before — ONE argument, via `emitPick`.
    onColorChange: (next, meta) => emitPick(onValueChange, { kind: "solid", color: next } as ColorPickerValue, meta),
  });
  const { hsva, setChannels } = state;
  const rgba = hsvaToRgba(hsva);
  const css = toHex(rgba);

  /* The payload of the tab that is NOT active, so switching back is lossless.
   *
   * A REF, not state: nothing renders from it (the strip renders from `value.kind`, the body from
   * `value`), so it cannot disagree with anything and cannot cause a render. Its scope is the
   * MOUNTED panel — a Popover unmounts on close — so Cancel throws the stash away with the draft it
   * belonged to. That is exactly why it is not lifted into `ColorInput`: a stash outliving its draft
   * would restore stops the user cancelled. */
  const stash = React.useRef<Partial<Record<ColorKind, ColorPickerValue>>>({});

  const selectMode = (next: ColorKind) => {
    if (next === value.kind) return;
    stash.current[value.kind] = value;
    // Converted on the first visit, KEPT when you come back within the session, discarded by Cancel.
    // Not "convert always": gradient → solid → gradient is not the identity, so the second switch
    // would silently delete stops. Not "discard always" either — a mis-click on Solid would destroy
    // minutes of stop editing inside a surface whose footer promises nothing is committed yet.
    onValueChange(stash.current[next] ?? convertKind(value, next));
  };

  /* -------------------------------------------------------------------------------- the area */

  const area = useTrackDrag({
    onDrag: (pt) => setChannels({ s: pt.x, v: 1 - pt.y }),
  });

  const onAreaKey = (e: React.KeyboardEvent<HTMLElement>) => {
    const move = trackKeyStep(e.key, { axis: "xy", step: 0.01, largeStep: 0.1 });
    if (move === null) return;
    // A Popover body is a real scroll container, so an unhandled arrow would scroll the panel out
    // from under the thumb the user is steering.
    e.preventDefault();
    if ("absolute" in move) setChannels(move.absolute === "min" ? { s: 0, v: 0 } : { s: 1, v: 1 });
    else setChannels({ s: clamp01(hsva.s + move.dx), v: clamp01(hsva.v - move.dy) });
  };

  /* --------------------------------------------------------------------------- the two tracks */

  const hue = useTrackDrag({ onDrag: (pt) => setChannels({ h: pt.x * 360 }) });
  const opacity = useTrackDrag({ onDrag: (pt) => setChannels({ a: Math.round(pt.x * 100) / 100 }) });

  const onTrackKey = (channel: "h" | "a") => (e: React.KeyboardEvent<HTMLElement>) => {
    const span = channel === "h" ? 360 : 1;
    const move = trackKeyStep(e.key, { axis: "x", step: 1 / (channel === "h" ? 360 : 100), largeStep: 0.1 });
    if (move === null) return;
    e.preventDefault();
    const current = (channel === "h" ? hsva.h / 360 : hsva.a) + ("absolute" in move ? 0 : move.dx);
    const next = "absolute" in move ? (move.absolute === "min" ? 0 : 1) : clamp01(current);
    setChannels(channel === "h" ? { h: next * span } : { a: Math.round(next * 100) / 100 });
  };

  /* ---------------------------------------------------------------------------- the eyedropper */

  // Read on the client only: `window.EyeDropper` differs between `renderToString` and hydration, so
  // reading it during render would produce a server tree the browser then has to correct.
  const [canSample, setCanSample] = React.useState(false);
  React.useEffect(() => setCanSample(typeof window !== "undefined" && globalThis.EyeDropper !== undefined), []);

  const sample = () => {
    const Ctor = globalThis.EyeDropper;
    if (Ctor === undefined) return;
    // `open()` REJECTS when the user presses Escape. Swallowed rather than reported: a cancelled
    // sample is not an error, and an unhandled rejection here is a console entry the consumer of
    // this library cannot do anything about.
    void new Ctor()
      .open()
      .then((result) => state.setText(result.sRGBHex))
      .catch(() => {});
  };

  return (
    <div ref={root} className={cn("flex flex-col", className)}>
      {modes.length > 1 ? (
        <div className={cn("px-4 pt-4 pb-3", ruleEdge("line", "bottom"))}>
          <Tabs
            items={modes.map((m) => ({ value: m, label: t[MODE_LABEL[m]] as string }))}
            value={value.kind}
            onValueChange={selectMode}
            variant="pill"
            size="sm"
            fitted
            className="w-full"
            aria-label={t.mode}
          />
        </div>
      ) : null}

      {/* The gradient body is a sibling, not a variant of the solid one: they share a strip and a
          value, and nothing else — different surfaces, different gestures, different rows. The tab
          is `value.kind`, so this branch IS the tab. */}
      {value.kind === "gradient" && modes.includes("gradient") ? (
        /* `onValueChange` goes down UNWRAPPED, which is what carries a gradient pick's `meta` out with
           no second channel: the gradient body's emission signature is this one narrowed to its own
           half of the union. */
        <GradientPicker
          value={value}
          onValueChange={onValueChange}
          alpha={alpha}
          swatches={gradientSwatches}
          onAddSwatch={onAddGradientSwatch}
          addingSwatch={addingGradientSwatch}
          labels={labels}
        />
      ) : (
        <div className="flex flex-col gap-3 p-4">
          <div {...area.trackProps} role="group" aria-label={t.area} className={cn(AREA, area.trackProps.className)} style={{ background: areaPaint(hsva.h) }}>
            <div
              role="slider"
              tabIndex={0}
              aria-label={t.area}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hsva.s * 100)}
              aria-valuetext={t.areaValue({ saturation: pct(hsva.s), brightness: pct(hsva.v) })}
              data-dragging={area.dragging || undefined}
              onKeyDown={onAreaKey}
              className={THUMB}
              style={{
                left: `${hsva.s * 100}%`,
                top: `${(1 - hsva.v) * 100}%`,
                backgroundColor: toHex({ ...rgba, a: 1 }),
              }}
            />
          </div>

          <div className="flex items-start gap-3">
            {eyedropper && canSample ? (
              <Button variant="secondary" size="sm" iconOnly leading={<PipetteIcon />} aria-label={t.eyedropper} onClick={sample} />
            ) : null}
            <div className="flex flex-1 flex-col gap-3">
              <div {...hue.trackProps} role="group" aria-label={t.hue} className={cn(TRACK, hue.trackProps.className)} style={{ background: HUE_PAINT }}>
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label={t.hue}
                  aria-orientation="horizontal"
                  aria-valuemin={0}
                  aria-valuemax={360}
                  aria-valuenow={Math.round(hsva.h)}
                  aria-valuetext={t.hueValue({ degrees: String(Math.round(hsva.h)) })}
                  data-dragging={hue.dragging || undefined}
                  onKeyDown={onTrackKey("h")}
                  className={cn(THUMB, "top-1/2")}
                  style={{ left: `${(hsva.h / 360) * 100}%`, backgroundColor: hueColor(hsva.h) }}
                />
              </div>

              {alpha ? (
                <div
                  {...opacity.trackProps}
                  role="group"
                  aria-label={t.alpha}
                  className={cn(TRACK, opacity.trackProps.className)}
                  style={{ background: alphaPaint(rgba) }}
                >
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={t.alpha}
                    aria-orientation="horizontal"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(hsva.a * 100)}
                    aria-valuetext={t.alphaValue({ percent: pct(hsva.a) })}
                    data-dragging={opacity.dragging || undefined}
                    onKeyDown={onTrackKey("a")}
                    className={cn(THUMB, "top-1/2")}
                    style={{ left: `${hsva.a * 100}%`, background: swatchPaint(css) }}
                  />
                </div>
              ) : null}
            </div>
          </div>

          <ValueRow
            t={t}
            text={state.text}
            onCommit={state.setText}
            format={format}
            onFormatChange={setFormat}
            formats={formats}
            color={css}
            alpha={alpha ? hsva.a : null}
            onAlphaChange={(a) => setChannels({ a })}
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
                  swatches={items}
                  resolve={lookup}
                  value={css}
                  listLabel={t.swatches}
                  optionLabel={(color) => t.swatch({ color })}
                  onSelect={(swatch) => {
                    const hex = swatch.literal ?? resolveNow(swatch.color);
                    // `null` means the probe found nothing real — an undefined custom property, or a
                    // bare colour name. `useResolvedColors` already warned once; a second per click
                    // would only add noise.
                    if (hex !== null) state.setText(hex, swatchMeta(swatch));
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const clamp01 = (n: number) => (n < 0 ? 0 : Math.min(n, 1));

ColorPicker.displayName = "ColorPicker";
