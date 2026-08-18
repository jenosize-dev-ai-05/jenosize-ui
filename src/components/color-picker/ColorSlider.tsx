"use client";

import * as React from "react";

import { cn } from "../../lib/cn";
import { BLACK, hueColor, parseColor, toHex, type Rgba } from "../../lib/color-value";
import { devWarn } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { useControllable } from "../../lib/use-controllable";

import { COLOR_PICKER_LABELS } from "./labels";
import { alphaPaint, HUE_PAINT, SwatchDot, THUMB, TRACK } from "./shared";
import { trackKeyStep, useTrackDrag } from "./track-drag";

import type { ColorPickerLabels } from "./labels";

/** Which channel a track edits. Two members, and each brings its own range, paint and readout. */
export type ColorChannel = "hue" | "alpha";

export interface ColorSliderProps {
  /** `"hue"` runs 0–360 degrees; `"alpha"` runs 0–1. */
  channel: ColorChannel;
  /** Degrees for `hue`, a 0–1 fraction for `alpha`. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /**
   * The colour the alpha ramp fades — **required when `channel="alpha"`**, ignored for `hue`.
   *
   * Named `baseColor` rather than `color` deliberately: `props:check`'s open-prop allowlist is keyed
   * by prop NAME globally, so a `color` entry here would excuse every future `color` prop in the
   * library.
   */
  baseColor?: string;
  /** The leading colour chip. Independent of {@link readout} — both on is meaningful. */
  swatch?: boolean;
  /** The trailing `259°` / `100%` value. */
  readout?: boolean;
  disabled?: boolean;
  labels?: ColorPickerLabels;
  /** Layout and spacing only, merged via `cn()`. */
  className?: string;
}

/** Everything that differs between the two channels, in ONE table keyed by the member. */
const CHANNEL = {
  hue: {
    max: 360,
    step: 1 / 360,
    largeStep: 10 / 360,
    /** `w-9` fits `360°`, the widest string the channel can print. */
    readoutWidth: "w-9",
  },
  alpha: {
    max: 1,
    step: 0.01,
    largeStep: 0.1,
    /** `w-10` fits `100%`. */
    readoutWidth: "w-10",
  },
} as const;

const clamp01 = (n: number) => (n < 0 ? 0 : Math.min(n, 1));

/**
 * One colour track, standalone — `channel="hue"` or `channel="alpha"`.
 *
 * The same track the panel draws twice, exported because it is genuinely useful alone (an opacity
 * row in a toolbar, a hue rail beside a preview) and because a sibling component can express that
 * where a `body` union on one picker could not.
 *
 * **The readout is width-floored, and that is a fix rather than a detail.** The row is
 * `swatch · flex-1 track · readout`, so as the value moves `9°` → `359°` an auto-width readout
 * widens, the track shrinks, and the thumb slides out from under a pointer mid-drag. The reference
 * has exactly that defect. Flooring the readout to the widest string the channel can print is the
 * same reasoning as `src/lib/intrinsic-width.tsx` — size to the widest member of a closed set, not
 * to the current value — and 361 possible strings do not need the hidden-grid machinery to do it.
 */
export function ColorSlider({
  channel,
  value: valueProp,
  defaultValue,
  onValueChange,
  baseColor,
  swatch = true,
  readout = true,
  disabled = false,
  labels,
  className,
}: ColorSliderProps) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, labels);
  const cfg = CHANNEL[channel];
  // Hue rests at red, alpha rests OPAQUE — the two channels have different neutral positions, and a
  // shared `cfg.max` would have made alpha's the interesting one and hue's wrong.
  const [raw, setValue] = useControllable(valueProp, defaultValue ?? (channel === "alpha" ? 1 : 0), onValueChange);
  const value = clamp01(raw / cfg.max) * cfg.max;

  const base: Rgba = React.useMemo(() => {
    if (channel !== "alpha") return BLACK;
    // An alpha ramp with no colour to fade is a checkerboard under black, which looks like a bug and
    // reads as one. The type cannot demand it (`baseColor` is meaningless for `hue`), so it warns.
    if (baseColor === undefined) {
      devWarn('ColorSlider: channel="alpha" needs a `baseColor` to fade — falling back to black.');
      return BLACK;
    }
    return parseColor(baseColor) ?? BLACK;
  }, [baseColor, channel]);

  const setFraction = React.useCallback(
    (f: number) => setValue(Number((clamp01(f) * cfg.max).toFixed(channel === "hue" ? 0 : 2))),
    [cfg.max, channel, setValue]
  );

  const { trackProps, dragging } = useTrackDrag({
    disabled,
    onDrag: (pt) => setFraction(pt.x),
  });

  const fraction = value / cfg.max;

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    const move = trackKeyStep(e.key, { axis: "x", step: cfg.step, largeStep: cfg.largeStep });
    if (move === null) return;
    // Load-bearing: a Popover body is a real scroll container, so an unhandled arrow or Page Up
    // would scroll the panel out from under the thumb the user is steering.
    e.preventDefault();
    setFraction("absolute" in move ? (move.absolute === "min" ? 0 : 1) : fraction + move.dx);
  };

  // Hoisted rather than written inline as `aria-label={name}`: the
  // copy gate reads a string literal beside an `aria-label` as hard-coded text, and it is right to —
  // the distinction between a literal that NAMES the control and one that merely picks between two
  // labels is not something a static scan can see. Naming it once says which this is.
  const name = channel === "hue" ? t.hue : t.alpha;
  const percent = `${Math.round(fraction * 100)}%`;
  const degrees = String(Math.round(value));
  const readoutText = channel === "hue" ? `${degrees}°` : percent;
  const chip = channel === "hue" ? hueColor(value) : toHex({ ...base, a: value });

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {swatch ? <SwatchDot color={chip} /> : null}
      <div
        {...trackProps}
        role="group"
        aria-label={name}
        className={cn(TRACK, trackProps.className, "flex-1", disabled && "pointer-events-none cursor-not-allowed opacity-50")}
        style={{ background: channel === "hue" ? HUE_PAINT : alphaPaint(base) }}
      >
        <div
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={name}
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={cfg.max}
          aria-valuenow={channel === "hue" ? Math.round(value) : Math.round(value * 100)}
          aria-valuetext={channel === "hue" ? t.hueValue({ degrees }) : t.alphaValue({ percent })}
          aria-disabled={disabled || undefined}
          data-dragging={dragging || undefined}
          onKeyDown={onKeyDown}
          className={cn(THUMB, "top-1/2")}
          style={{ left: `${fraction * 100}%`, backgroundColor: chip }}
        />
      </div>
      {readout ? <span className={cn("shrink-0 text-right text-sm text-primary tabular-nums", cfg.readoutWidth)}>{readoutText}</span> : null}
    </div>
  );
}

ColorSlider.displayName = "ColorSlider";
