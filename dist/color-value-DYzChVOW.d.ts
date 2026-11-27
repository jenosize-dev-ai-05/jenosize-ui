/** The display notations the value input offers. `value.color` is ALWAYS canonical hex regardless. */
type ColorFormat = "hex" | "rgb" | "css" | "hsl" | "hsb";
/** Canonical order — the format select and the docs iterate this. */
declare const COLOR_FORMATS: readonly ["hex", "rgb", "css", "hsl", "hsb"];
/** What a `<ColorPicker>` can be editing. `"gradient"` ships in phase 2. */
type ColorKind = "solid" | "gradient";
type GradientType = "linear" | "radial" | "angular" | "diamond";
interface GradientStop {
    /** Canonical hex — `#rrggbb`, or `#rrggbbaa` when the stop is translucent. */
    readonly color: string;
    /** 0–1 along the gradient. */
    readonly offset: number;
}
/**
 * A picker's value.
 *
 * **A discriminated union rather than a bare CSS string**, because the two shapes need the same
 * parser either way and the union keeps the LOSSY half at the boundary. A string value would
 * re-serialize the caller's own CSS on every reopen: `linear-gradient(to bottom right, red, blue)`
 * comes back `linear-gradient(135deg, #ff0000 0%, #0000ff 100%)` — same pixels, different source, and
 * the caller's file quietly rewritten. {@link toCss} / {@link parseCss} are the opt-in boundary for
 * anyone who does want the string.
 */
type ColorPickerValue = {
    readonly kind: "solid";
    readonly color: string;
} | {
    readonly kind: "gradient";
    readonly type: GradientType;
    /** Degrees, CSS convention (0 = to top, 90 = to right). */
    readonly angle: number;
    readonly stops: readonly GradientStop[];
};
/** 0–255 integers, alpha 0–1 in 1% steps. The canonical wire form. */
interface Rgba {
    r: number;
    g: number;
    b: number;
    a: number;
}
/**
 * Parse a CSS colour string into {@link Rgba}. `null` (＋ a dev warning) on anything unsupported.
 *
 * Accepts `#rgb` · `#rgba` · `#rrggbb` · `#rrggbbaa` · `rgb()`/`rgba()` · `hsl()`/`hsla()` ·
 * `hsb()`/`hsv()` (our own display notation, so the value input round-trips) · `transparent`, each in
 * both the comma and the space syntax.
 *
 * **NAMED COLOURS ARE NOT SUPPORTED, deliberately.** The 148 CSS keywords are a table we would ship
 * to every consumer of a picker that never emits one, and resolving them properly needs the DOM,
 * which would cost this module its SSR-safety. `parseColor("red")` returns `null` and warns — it is
 * the one limit a caller doing `parseCss(row.brand_color)` can hit, so the spec says so out loud.
 *
 * **`quiet` is for the KEYSTROKE path**, where this runs on every character the user types and `#f0`
 * is not a mistake but an unfinished value. A warning there would fire four times per hex and say
 * nothing true. Everywhere a whole value arrives at once — a prop, a paste, `parseCss` — it warns,
 * because there the string really was the caller's final answer.
 */
declare function parseColor(css: string, opts?: {
    quiet?: boolean;
}): Rgba | null;
/**
 * The canonical value form: `#rrggbb`, or `#rrggbbaa` when `a < 1`. Always valid CSS, always
 * lowercase — one spelling, so two equal colours are also two equal strings.
 */
declare function toHex({ r, g, b, a }: Rgba): string;
/**
 * Render for DISPLAY in the value input.
 *
 * **Not necessarily valid CSS** — `hsb()` is not a CSS function at all, which is exactly why the
 * FORMAT never reaches `value.color`: if the dropdown wrote its own notation into the value, then
 * picking "HSB" would put `hsb(259 60% 85%)` where a caller's `style={{ background: value.color }}`
 * expects a colour, and nothing would render. `hsl()` IS valid CSS, so that bug would break two of
 * the five formats and spare three — worse than breaking all five, because which one an app hits
 * depends on which format it happens to choose. One canonical output, five display notations.
 */
declare function formatColor(rgba: Rgba, format: ColorFormat): string;
/** Stops in ramp order. The offsets ARE the identity, so sorting is the only ordering there is. */
declare function sortStops(stops: readonly GradientStop[]): GradientStop[];
/**
 * The colour the ramp actually shows at `offset` — a linear RGBA interpolation between the two
 * neighbouring stops.
 *
 * **This is what a click on empty track must insert.** Taking the nearest stop's colour instead adds
 * a RED stop in the middle of a red→blue ramp, where the eye is looking at purple; the new stop then
 * visibly changes the gradient it was supposed to leave alone. Interpolating means adding a stop is a
 * no-op until the user moves it, which is the only behaviour that reads as "add a stop here".
 *
 * Interpolates in premultiplied-free sRGB, matching what the browser paints for a plain
 * `linear-gradient` — not oklab. Matching the paint is the point; being perceptually better than the
 * paint would put the inserted stop's colour visibly beside the ramp it came from.
 */
declare function sampleStops(stops: readonly GradientStop[], offset: number): string;
/**
 * Flip the ramp end for end — the "Reverse" control.
 *
 * The ANGLE is deliberately untouched: reversing is about which colour is where, and rotating 180°
 * instead would move the gradient's direction on screen as well, which is a different edit the
 * direction area already offers.
 */
declare function reverseStops(stops: readonly GradientStop[]): GradientStop[];
/**
 * Re-shape a value for the other tab: a solid becomes a two-stop linear gradient seeded from it, a
 * gradient becomes its FIRST stop's colour.
 *
 * **Deliberately lossy in that direction.** A gradient has no single colour, and stop 0 is the one
 * answer a user can predict from the swatch in front of them. It is also why the picker STASHES the
 * tab it leaves rather than converting both ways: `gradient → solid → gradient` is not the identity,
 * so converting on the way back would silently delete stops.
 */
declare function convertKind(value: ColorPickerValue, to: ColorKind): ColorPickerValue;
/** Serialize a value to CSS. Total — every value has a rendering. */
declare function toCss(value: ColorPickerValue): string;
/**
 * Parse CSS back into a value. **Partial, and says so.**
 *
 * Solids parse fully. Gradients parse only in the narrow form {@link toCss} emits — `<n>deg` or
 * `from <n>deg` followed by colour-and-percentage stops. Four shapes are refused BY NAME rather than
 * mis-parsed, each with a warning saying which one it was: a keyword direction (`to bottom right`), an
 * interpolation hint (`in oklab`), a radial shape or position (`circle at 30% 40%`), and a
 * bare-percentage colour hint between two stops.
 *
 * That asymmetry is the price of holding the value as a union instead of a string, and it is the right
 * price: the alternative re-serialized the caller's own CSS on every reopen. **A round trip through
 * `radial`/`diamond` normalises the angle to 0**, because neither carries one in CSS — the value can
 * hold an angle those types do not render, and the string cannot.
 */
declare function parseCss(css: string): ColorPickerValue | null;

export { COLOR_FORMATS as C, type GradientStop as G, type ColorFormat as a, type ColorKind as b, type ColorPickerValue as c, type GradientType as d, convertKind as e, formatColor as f, parseCss as g, sortStops as h, toHex as i, parseColor as p, reverseStops as r, sampleStops as s, toCss as t };
