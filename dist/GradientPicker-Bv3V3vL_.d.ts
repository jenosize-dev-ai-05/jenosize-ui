import * as React from 'react';
import { d as GradientType, G as GradientStop } from './color-value-DYzChVOW.js';
import { e as ColorPickerLabels } from './labels-CuSlirP_.js';

/**
 * One colour on offer, with a name.
 *
 * The object form exists for exactly one reason: **a token's whole value is its NAME.** A chip whose
 * accessible name is `"Color #7f56d9"` tells a screen-reader user the one thing about a design token
 * that does not matter, and withholds the one that does. `label` is caller CONTENT, so it wins over
 * the label table outright rather than being formatted by it.
 *
 * `color` may be any CSS colour, **including a custom-property reference** — a house token or the
 * app's own (`var(--brand-hero)`). Those are ONE mechanism on purpose: the library ships the grid,
 * never the colour data, so "our tokens" is not a special case the component knows about, it is just a
 * var the caller happened to name.
 *
 * **Spell a HOUSE colour with `token()` (`src/lib/token.ts`), never by hand.** `token("brand-600")` returns
 * `"var(--color-brand-600)"` from a GENERATED closed union gated by `pnpm tokens:check`, so a name that
 * does not exist is a type error. Hand-written it is not: `var(--color-brnad-600)` is valid CSS that
 * throws nothing, warns nothing and fails no gate — the declaration is simply invalid at
 * computed-value time and the element keeps its inherited colour. This prop stays `string` because it
 * must ALSO accept the app's own properties, which no union of ours could enumerate; that is the same
 * split the chart family already ships, where `palette` is `readonly string[]` and the idiom at every
 * call site is `token()`.
 *
 * ```tsx
 * swatches={[{ color: token("brand-600"), label: "Brand" }, { color: "var(--brand-hero)", label: "Hero" }]}
 * ```
 */
interface ColorSwatch {
    /** Any CSS colour, or a `var()` reference to one. Painted verbatim — CSS resolves it natively. */
    readonly color: string;
    /** What the chip announces, instead of its hex. A token's name is the reason to offer it. */
    readonly label?: string;
}
/**
 * What a swatch pick carries BESIDE the colour.
 *
 * The value itself stays canonical hex — every invariant in `color-value.ts` (the 8-bit echo guard,
 * the 1% alpha quantisation, the five display notations, `toCss`/`parseCss`) depends on that, and a
 * `var()` in `value.color` would reopen all of them. So the REFERENCE travels on its own channel: a
 * caller who wants to store the name rather than the value has it, and one who does not can ignore a
 * second argument they never read.
 *
 * **A caller who stores `token` gets the theme axis for free**, and that is the point of the channel:
 * `--color-utility-blue-700` already resolves to `blue-700` in light and `blue-300` in dark, so a
 * stored NAME repaints for dark where a stored hex never can.
 */
interface ColorPickMeta {
    /**
     * The swatch's own colour string, when it was a `var()` reference rather than a literal — i.e.
     * exactly what was passed in, including `token("brand-600")`'s `"var(--color-brand-600)"`. Echoed
     * verbatim so it can be stored and re-applied with no second mapping.
     */
    readonly token?: string;
    /** The swatch's `label`, when it had one. */
    readonly label?: string;
}
/**
 * One GRADIENT on offer, with a name.
 *
 * {@link ColorSwatch} one level up: a saved colour is a colour, and a saved gradient is a whole
 * VALUE — type, angle and every stop — because those four fields together are the thing a person
 * recognises as "the sunset one". `ColorSwatch.color` cannot hold it: a ramp is not a colour, and
 * flattening it to one would name the swatch after a stop it does not look like.
 *
 * **There is no `token` channel here, and that is a fact about gradients rather than an omission.** A
 * solid swatch reports the `var()` it came from so a caller can store the NAME and get the theme axis
 * for free (see {@link ColorPickMeta}); a ramp has many colours and no single reference, so a gradient
 * pick reports only its `label`. A `var()` inside a STOP still works — it paints natively and resolves
 * through the same probe — it simply lands in the value as hex, the way every stop does.
 *
 * ```tsx
 * gradientSwatches={[{ gradient: { kind: "gradient", type: "linear", angle: 90, stops }, label: "Sunset" }]}
 * ```
 */
interface GradientSwatch {
    /** The whole value. Painted verbatim — a `var()` in a stop is resolved by CSS with nothing from us. */
    readonly gradient: GradientValue;
    /** What the chip announces, instead of its CSS. A ramp's serialization is a poor name for it. */
    readonly label?: string;
}

/** The gradient half of `ColorPickerValue`, on its own — this component never edits a solid. */
interface GradientValue {
    readonly kind: "gradient";
    readonly type: GradientType;
    readonly angle: number;
    readonly stops: readonly GradientStop[];
}
interface GradientPickerProps {
    value: GradientValue;
    /**
     * `meta` is present only when the change came from a saved gradient, and carries its `label`.
     *
     * **No `token` on this path, unlike a colour pick's** — a ramp has many colours and no single
     * reference, so there is nothing to echo. See {@link GradientSwatch}.
     */
    onValueChange: (value: GradientValue, meta?: ColorPickMeta) => void;
    /** Show each stop's opacity segment. @default true */
    alpha?: boolean;
    /**
     * The saved-gradient shortcuts. `undefined` drops the whole section; `[]` renders its empty message.
     *
     * **Persistence is the caller's**, exactly as it is for colours: a saved palette is a preference, and
     * a preference the server must render is a cookie that arrives as a prop.
     *
     * A whole {@link GradientValue}, or a `{ gradient, label }` — and a label is worth more here than it
     * is on a colour, because the fallback name is the ramp's own CSS.
     */
    swatches?: readonly (GradientValue | GradientSwatch)[];
    /** Adds the "Add" affordance, reporting the gradient in force. Without it the row stays selectable. */
    onAddSwatch?: (gradient: GradientValue) => void;
    /**
     * A save is in flight: Add shows its spinner and stops taking presses. `swatches` is CONTROLLED, so
     * the order (optimistic, or after the round trip) stays the caller's — this is only the affordance,
     * which is the one part they cannot express by withholding a handler. @default false
     */
    addingSwatch?: boolean;
    labels?: ColorPickerLabels;
    /** Layout and spacing only, merged via `cn()`. */
    className?: string;
}
/** The minimum a gradient can be. Below two stops there is no ramp, only a colour. */
declare const MIN_STOPS = 2;
/**
 * The gradient body — a direction area, a type row, a stop rail, and one editable row per stop.
 *
 * **The angle has ONE owner: `value.angle`.** The two endpoint handles are a VIEW of it (their
 * positions are derived) and a way to set it (a drag reports a point, which becomes an angle); they
 * are never stored. Storing the points too would be the same two-channels defect the picker refuses
 * everywhere else — and the two could then disagree about a gradient that is 45° in one of them.
 *
 * **The stop list is kept sorted in state**, because a stop's offset IS its identity on the rail: a
 * thumb dragged past its neighbour has genuinely become the later stop, and any other model has to
 * carry a second ordering that the rail then contradicts.
 */
declare function GradientPicker({ value, onValueChange, alpha, swatches, onAddSwatch, addingSwatch, labels, className }: GradientPickerProps): React.JSX.Element;
declare namespace GradientPicker {
    var displayName: string;
}

export { type ColorPickMeta as C, GradientPicker as G, MIN_STOPS as M, type ColorSwatch as a, type GradientPickerProps as b, type GradientSwatch as c, type GradientValue as d };
