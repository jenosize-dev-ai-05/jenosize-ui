import * as React from "react";

import { formatColor, hsvaToRgba, parseColor, rgbaToHsva, BLACK, type ColorFormat, type Hsva } from "../../lib/color-value";

/**
 * The panel's editing state.
 *
 * Named `ColorState` and NOT `UseColorStateResult` on purpose: `check-state-owner.mjs` keys on
 * `/^(Use[A-Z]\w*)Result/` to find hook instances a caller may pass IN, and this is not one — it is
 * internal, it never crosses the public API, and naming it that way would enrol it in a contract it
 * does not hold.
 */
export interface ColorState<M = never> {
  /** Thumb geometry, and the ONLY source for it. Full float precision. */
  hsva: Hsva;
  /** An area / hue / alpha gesture. Merges into the current `hsva`, then emits the projection. */
  setChannels: (patch: Partial<Hsva>) => void;
  /**
   * A typed value-row commit. `false` means unparseable — the caller keeps its own text buffer and
   * paints the field invalid. Never throws, never resets the thumbs.
   *
   * `meta` rides along to `onColorChange` untouched. It exists so a swatch pick can report WHICH
   * swatch it was without this module learning what a swatch is: the parameter is opaque here, and
   * `M` defaults to `never`, so a caller that has no such channel cannot pass one by accident.
   */
  setText: (text: string, meta?: M) => boolean;
  /** The canonical spelling of `hsva` in the active format — what the row shows when not being typed in. */
  text: string;
}

/** 8-bit RGBA equality between an incoming colour and the one the panel last projected. */
function sameRgba(a: { r: number; g: number; b: number; a: number }, b: { r: number; g: number; b: number; a: number }) {
  return a.r === b.r && a.g === b.g && a.b === b.b && Math.round(a.a * 255) === Math.round(b.a * 255);
}

/**
 * **HSVA is the master while the panel is mounted; the string is a one-way projection of it.**
 *
 * `rgbaToHsva` runs exactly three times in a panel's life: at mount, when an externally-DIFFERENT
 * `color` arrives, and after a successful typed edit. Everything else — every drag of the area, the
 * hue rail, the alpha rail — mutates `hsva` directly and projects outward, which is what designs out
 * all three classic picker defects at once:
 *
 * 1. **Black and white lose the hue.** Dragging `v → 0` changes `v` and nothing else, so `h` and `s`
 *    sit untouched in state and the next drag paints the hue the user had. The `carry` argument to
 *    `rgbaToHsva` exists only for the three outside paths above.
 * 2. **A typed hex jumps the thumb.** The re-derive is gated on 8-bit-RGBA INEQUALITY, so a value we
 *    just emitted coming back around is a numeric no-op and moves nothing.
 * 3. **Rounding drift.** `hsva` holds floats and is never reconstructed from its own 8-bit
 *    projection, so `hsv → rgb → hsv` is never evaluated per render and there is nothing to drift.
 *
 * The gate is React's documented "adjust state when a prop changes" shape rather than an effect,
 * because an effect paints one frame with the stale thumb — and that is the frame the user is
 * dragging in. It is `DateInput`'s same guard one canonical space up: DateInput can compare STRINGS
 * because an ISO date is canonical, and a colour is not — `#f00`, `#FF0000` and `rgb(255, 0, 0)` are
 * three spellings of one colour, so the comparison happens in 8-bit RGBA instead.
 *
 * A free consequence worth knowing: because the thumbs read `hsva` and the returning string is a
 * numeric no-op, a slow controlled parent (or an upstream `startTransition`) cannot make a thumb
 * stutter. The echo guard is also the performance story.
 */
export function useColorState<M = never>(opts: {
  /** The staged solid colour, in any notation. */
  color: string;
  format: ColorFormat;
  /** `false` pins `a = 1`, so a picker with no alpha channel can never emit a translucent value. */
  alpha: boolean;
  /** `meta` is whatever `setText` was handed — opaque to this module. Absent on every other path. */
  onColorChange: (next: string, meta?: M) => void;
}): ColorState<M> {
  const { color, format, alpha, onColorChange } = opts;

  const [hsva, setHsva] = React.useState<Hsva>(() => rgbaToHsva(parseColor(color) ?? BLACK));
  const [seenColor, setSeenColor] = React.useState(color);

  if (color !== seenColor) {
    setSeenColor(color);
    const incoming = parseColor(color);
    // Unparseable → keep the thumbs where they are. A caller's typo must not reset a picker to black.
    if (incoming !== null && !sameRgba(incoming, hsvaToRgba(hsva))) setHsva(rgbaToHsva(incoming, hsva));
  }

  const emit = React.useCallback(
    (next: Hsva, meta?: M) => {
      setHsva(next);
      onColorChange(formatColor(hsvaToRgba(next), format), meta);
    },
    [format, onColorChange]
  );

  const setChannels = React.useCallback((patch: Partial<Hsva>) => emit({ ...hsva, ...patch, ...(!alpha && { a: 1 }) }), [alpha, emit, hsva]);

  const setText = React.useCallback(
    (text: string, meta?: M) => {
      const rgba = parseColor(text);
      if (rgba === null) return false;
      emit(rgbaToHsva(alpha ? rgba : { ...rgba, a: 1 }, hsva), meta);
      return true;
    },
    [alpha, emit, hsva]
  );

  /* Switching FORMAT is the one place an effect is right, because it is an emit rather than a state
   * adjustment: the colour did not change, only the shape the caller receives it in. Mirrors
   * `DateInput`'s format effect. */
  const lastFormat = React.useRef(format);
  React.useEffect(() => {
    if (lastFormat.current === format) return;
    lastFormat.current = format;
    onColorChange(formatColor(hsvaToRgba(hsva), format));
    // `hsva` is deliberately absent: this must fire on a FORMAT change, never on a colour change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format]);

  return { hsva, setChannels, setText, text: formatColor(hsvaToRgba(hsva), format) };
}
