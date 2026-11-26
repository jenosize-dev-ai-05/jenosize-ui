import * as React from 'react';
import { c as ColorPickerValue, a as ColorFormat, b as ColorKind } from './color-value-DYzChVOW.js';
export { C as COLOR_FORMATS, G as GradientStop, d as GradientType, e as convertKind, f as formatColor, p as parseColor, g as parseCss, r as reverseStops, s as sampleStops, h as sortStops, t as toCss, i as toHex } from './color-value-DYzChVOW.js';
import { C as ColorPickMeta, a as ColorSwatch, d as GradientValue, c as GradientSwatch } from './GradientPicker--5uVuyvx.js';
export { G as GradientPicker, b as GradientPickerProps, M as MIN_STOPS } from './GradientPicker--5uVuyvx.js';
import { e as ColorPickerLabels } from './labels-CXcnT2wJ.js';

/**
 * `EyeDropper` is not in TypeScript's `lib.dom.d.ts` (verified 2026-08-13).
 *
 * An ambient declaration rather than a `@ts-expect-error`: the latter reads as "this line is broken"
 * to anyone maintaining it, when in fact the API is real, shipping and simply not typed yet.
 */
declare global {
    var EyeDropper: (new () => {
        open: () => Promise<{
            sRGBHex: string;
        }>;
    }) | undefined;
}
interface ColorPickerProps {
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
/**
 * The colour panel — saturation plane, eyedropper, hue and alpha tracks, value row, saved swatches.
 *
 * **It draws no surface and it holds no draft.** A `<Popover padding="none">` or
 * `<Card padding="none">` gives it a box, and `<ColorInput>` is what stages a change behind
 * Cancel/Apply — exactly the split `DateCalendar` and `DatePicker` already ship, whose rule is that
 * staging is a PICKER concern. Every row owns its own padding, which is what makes each of them
 * full-bleed and lets the mode strip's rule run edge to edge.
 */
declare function ColorPicker({ value, onValueChange, formats, alpha, modes, eyedropper, swatches, onAddSwatch, addingSwatch, gradientSwatches, onAddGradientSwatch, addingGradientSwatch, labels, className, }: ColorPickerProps): React.JSX.Element;
declare namespace ColorPicker {
    var displayName: string;
}

declare const SWATCH_SIZE: {
    readonly sm: "size-4";
    readonly md: "size-5";
};
type SwatchSize = keyof typeof SWATCH_SIZE;

interface ColorSwatchPickerProps {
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
declare function ColorSwatchPicker({ swatches, value: valueProp, defaultValue, onValueChange, formats, alpha, preview, swatchSize, labels, className, }: ColorSwatchPickerProps): React.JSX.Element;
declare namespace ColorSwatchPicker {
    var displayName: string;
}

interface ColorPalettePickerProps {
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
declare function ColorPalettePicker({ palette, value: valueProp, defaultValue, onValueChange, formats, alpha, swatches, onAddSwatch, addingSwatch, labels, className, }: ColorPalettePickerProps): React.JSX.Element;
declare namespace ColorPalettePicker {
    var displayName: string;
}

/** Which channel a track edits. Two members, and each brings its own range, paint and readout. */
type ColorChannel = "hue" | "alpha";
interface ColorSliderProps {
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
declare function ColorSlider({ channel, value: valueProp, defaultValue, onValueChange, baseColor, swatch, readout, disabled, labels, className, }: ColorSliderProps): React.JSX.Element;
declare namespace ColorSlider {
    var displayName: string;
}

export { type ColorChannel, ColorFormat, ColorKind, ColorPalettePicker, type ColorPalettePickerProps, ColorPickMeta, ColorPicker, ColorPickerLabels, type ColorPickerProps, ColorPickerValue, ColorSlider, type ColorSliderProps, ColorSwatch, ColorSwatchPicker, type ColorSwatchPickerProps, GradientSwatch, GradientValue };
