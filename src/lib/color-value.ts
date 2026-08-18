/* Colour VALUE maths — parse, convert, serialize. Pure, DOM-free, SSR-safe.
 *
 * **This is not `src/lib/color.ts`.** That file is the semantic TOKEN style-map (`SOLID`, `SUBTLE`,
 * `FG`, `SKEUOMORPHIC_LAYERS`) whose header states "There is no free-form / arbitrary color" — the
 * opinionated axis every `Badge`/`Button`/`Indicator` shares. This file is the opposite concern: the
 * arbitrary colour a *user* picks in `<ColorPicker>`, which the library stores and hands back but
 * never styles itself with. Different concern, different file; neither imports the other.
 *
 * Hand-written rather than `colord`/`culori` (owner decision): it is ~250 lines of pure functions, and
 * the exact rounding and clamping IS the feature — it decides whether a thumb drifts a pixel per
 * render and whether dragging into the black corner loses the hue. A dependency would hide that
 * behind someone else's rounding policy, and `culori` is ~30KB pre-treeshake for it.
 *
 * Two contracts the rest of the family is built on:
 *
 * 1. **HSVA owns the value while a panel is mounted; the string is a one-way projection.** `rgb→hsv`
 *    is genuinely undefined at `s = 0` and at `v = 0`, so {@link rgbaToHsva} takes the previous HSVA
 *    as an ARGUMENT and carries it through those two holes. Passing it in rather than reading a ref
 *    is the whole point — the stickiness is a pure function, testable with no React and no jsdom.
 * 2. **Alpha is quantised to 1%.** Every notation here round-trips alpha exactly, which is only
 *    possible if one resolution wins: hex carries 8 bits (256 steps), `rgba()` carries a decimal, and
 *    a picker's alpha readout is an integer percent. 1% is the coarsest of the three, so it is the one
 *    that survives every hop — see {@link ALPHA_STEPS}.
 */

import { devWarn } from "./dev-warn";

/* ------------------------------------------------------------------------------------------- types */

/** The display notations the value input offers. `value.color` is ALWAYS canonical hex regardless. */
export type ColorFormat = "hex" | "rgb" | "css" | "hsl" | "hsb";

/** Canonical order — the format select and the docs iterate this. */
export const COLOR_FORMATS = ["hex", "rgb", "css", "hsl", "hsb"] as const;

/** What a `<ColorPicker>` can be editing. `"gradient"` ships in phase 2. */
export type ColorKind = "solid" | "gradient";

export type GradientType = "linear" | "radial" | "angular" | "diamond";

export interface GradientStop {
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
export type ColorPickerValue =
  | { readonly kind: "solid"; readonly color: string }
  | {
      readonly kind: "gradient";
      readonly type: GradientType;
      /** Degrees, CSS convention (0 = to top, 90 = to right). */
      readonly angle: number;
      readonly stops: readonly GradientStop[];
    };

/** 0–255 integers, alpha 0–1 in 1% steps. The canonical wire form. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** h 0–360, s/v/a 0–1. FLOATS — never rounded except at a formatting boundary. */
export interface Hsva {
  h: number;
  s: number;
  v: number;
  a: number;
}

export const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };

/* ------------------------------------------------------------------------------------------- clamp */

const clamp = (n: number, lo: number, hi: number) => (n < lo ? lo : Math.min(n, hi));

/**
 * Alpha's resolution, in steps per unit.
 *
 * 100, i.e. 1%. Alpha reaches the value through three notations that disagree about precision — an
 * 8-bit hex byte, a decimal in `rgba()`, an integer percent in the UI — and only the coarsest of the
 * three survives all of them. At 1%, `0.5 → 0x80 → 0.5` and `0.01 → 0x03 → 0.01` are both fixed
 * points, so hex/rgb/css/hsl/hsb all round-trip alpha EXACTLY (`color-value.test.ts`). Keep 8-bit
 * alpha instead and `rgba(…, 0.5)` would come back `0.502`, so a value the caller typed would differ
 * from the one they get back — the class of bug the whole echo guard exists to avoid.
 */
export const ALPHA_STEPS = 100;

/** Clamp to 0–1 and quantise to {@link ALPHA_STEPS}. Every entry point runs alpha through this. */
export const clampAlpha = (a: number): number => (Number.isFinite(a) ? Math.round(clamp(a, 0, 1) * ALPHA_STEPS) / ALPHA_STEPS : 1);

const byte = (n: number) => clamp(Math.round(n), 0, 255);

/** Normalise a hue into `[0, 360)`. `360` folds to `0` — they are the same colour. */
const wrapHue = (h: number) => (Number.isFinite(h) ? ((h % 360) + 360) % 360 : 0);

/* ------------------------------------------------------------------------------------------- parse */

const HEX_RE = /^#([0-9a-f]+)$/i;
const FN_RE = /^([a-z]+)\(([^()]*)\)$/i;

/** The hue-first notations: CSS's own `hsl`, plus the `hsb`/`hsv` spelling the value input emits. */
const POLAR_FNS: ReadonlySet<string> = new Set(["hsl", "hsla", "hsb", "hsba", "hsv", "hsva"]);

/** Expand `#abc` / `#abcd` to their 2-digit-per-channel form. The CSS rule, not an approximation. */
const expand = (digits: string) => (digits.length <= 4 ? [...digits].map((d) => d + d).join("") : digits);

function parseHex(digits: string): Rgba | null {
  if (digits.length !== 3 && digits.length !== 4 && digits.length !== 6 && digits.length !== 8) return null;
  const full = expand(digits);
  const at = (i: number) => Number.parseInt(full.slice(i, i + 2), 16);
  return {
    r: at(0),
    g: at(2),
    b: at(4),
    a: full.length === 8 ? clampAlpha(at(6) / 255) : 1,
  };
}

/**
 * Split a functional notation's argument list.
 *
 * Handles BOTH the legacy comma syntax (`rgb(1, 2, 3, .5)`) and the modern space syntax
 * (`rgb(1 2 3 / 50%)`), including the mixed forms browsers accept, by treating `/` as "everything
 * after me is the alpha" and then splitting the rest on commas or whitespace.
 */
function splitArgs(body: string): string[] | null {
  const slash = body.split("/");
  if (slash.length > 2) return null;
  const head = (slash[0] ?? "").trim();
  const parts = head === "" ? [] : head.split(/[\s,]+/);
  if (slash.length === 2) {
    const tail = (slash[1] ?? "").trim();
    if (tail === "") return null;
    parts.push(tail);
  }
  return parts;
}

/**
 * One argument → a number. `scale` is what `100%` means, so an rgb channel passes 255 and a
 * saturation passes 1. `none` is CSS Color 4's missing-component keyword and reads as 0.
 */
function arg(token: string | undefined, scale: number): number | null {
  if (token === undefined) return null;
  const t = token.trim();
  if (t === "none") return 0;
  const pct = t.endsWith("%");
  const body = pct ? t.slice(0, -1) : t.replace(/deg$/i, "");
  // `Number()` rather than `parseFloat()` on purpose: `parseFloat("12abc")` is 12, which would let a
  // typo through as a colour. An empty body coerces to 0, so it is rejected first.
  const raw = body.trim() === "" ? NaN : Number(body);
  if (!Number.isFinite(raw)) return null;
  return pct ? (raw / 100) * scale : raw;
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
export function parseColor(css: string, opts?: { quiet?: boolean }): Rgba | null {
  const warn = (message: string) => {
    if (opts?.quiet !== true) devWarn(message);
  };
  const s = css.trim().toLowerCase();
  if (s === "") return null;
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };

  const hex = HEX_RE.exec(s);
  if (hex) {
    const parsed = parseHex(hex[1] ?? "");
    if (parsed === null) warn(`parseColor: "${css}" is not a 3-, 4-, 6- or 8-digit hex colour.`);
    return parsed;
  }

  const fn = FN_RE.exec(s);
  if (fn) {
    const name = fn[1] ?? "";
    const parts = splitArgs(fn[2] ?? "");
    if (parts !== null && (parts.length === 3 || parts.length === 4)) {
      const alpha = parts.length === 4 ? arg(parts[3], 1) : 1;
      if (alpha !== null) {
        const a = clampAlpha(alpha);
        if (name === "rgb" || name === "rgba") {
          const r = arg(parts[0], 255);
          const g = arg(parts[1], 255);
          const b = arg(parts[2], 255);
          if (r !== null && g !== null && b !== null) return { r: byte(r), g: byte(g), b: byte(b), a };
        } else if (POLAR_FNS.has(name)) {
          const h = arg(parts[0], 360);
          const x = arg(parts[1], 1);
          const y = arg(parts[2], 1);
          if (h !== null && x !== null && y !== null) {
            const hue = wrapHue(h);
            const sat = clamp(x, 0, 1);
            const third = clamp(y, 0, 1);
            return name.startsWith("hsl") ? hslaToRgba(hue, sat, third, a) : hsvaToRgba({ h: hue, s: sat, v: third, a });
          }
        }
      }
    }
  }

  warn(
    `parseColor: cannot parse "${css}". Supported: #hex, rgb()/rgba(), hsl()/hsla(), hsb()/hsv(), transparent. Named colours are not supported — pass a hex value.`
  );
  return null;
}

/* -------------------------------------------------------------------------------------- conversion */

/** The raw conversion, with both undefined cases collapsing to 0. {@link rgbaToHsva} repairs them. */
function rawRgbaToHsva({ r, g, b, a }: Rgba): Hsva {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return { h: wrapHue(h), s: max === 0 ? 0 : d / max, v: max / 255, a };
}

/**
 * rgb → hsv, carrying `prev` through the two cases where the conversion is genuinely undefined.
 *
 * - **`s === 0`** — any grey, white included. The hue has no meaning, so the raw maths returns 0.
 * - **`v === 0`** — black. NEITHER hue nor saturation has meaning.
 *
 * That is why every naive picker snaps to red the moment you drag into the black corner, and then
 * cannot get back: the round trip through 8-bit RGB destroyed the only record of where the thumb was.
 * Carrying the previous HSVA forward is the fix, and taking it as an ARGUMENT rather than reading a
 * ref is what makes it a pure function — the sticky lives inside `hsva` itself, so it can never
 * disagree with the rendered slider the way a second `stickyHue` ref could.
 */
export function rgbaToHsva(rgba: Rgba, prev?: Hsva): Hsva {
  const hsva = rawRgbaToHsva(rgba);
  if (prev === undefined) return hsva;
  if (hsva.s === 0) hsva.h = prev.h;
  if (hsva.v === 0) {
    hsva.h = prev.h;
    hsva.s = prev.s;
  }
  return hsva;
}

export function hsvaToRgba({ h, s, v, a }: Hsva): Rgba {
  const hue = wrapHue(h) / 60;
  const c = clamp(v, 0, 1) * clamp(s, 0, 1);
  const x = c * (1 - Math.abs((hue % 2) - 1));
  const m = clamp(v, 0, 1) - c;
  const i = Math.floor(hue) % 6;
  const rgb: readonly [number, number, number] =
    i === 0 ? [c, x, 0] : i === 1 ? [x, c, 0] : i === 2 ? [0, c, x] : i === 3 ? [0, x, c] : i === 4 ? [x, 0, c] : [c, 0, x];
  return { r: byte((rgb[0] + m) * 255), g: byte((rgb[1] + m) * 255), b: byte((rgb[2] + m) * 255), a: clampAlpha(a) };
}

function hslaToRgba(h: number, s: number, l: number, a: number): Rgba {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hue = wrapHue(h) / 60;
  const x = c * (1 - Math.abs((hue % 2) - 1));
  const m = l - c / 2;
  const i = Math.floor(hue) % 6;
  const rgb: readonly [number, number, number] =
    i === 0 ? [c, x, 0] : i === 1 ? [x, c, 0] : i === 2 ? [0, c, x] : i === 3 ? [0, x, c] : i === 4 ? [x, 0, c] : [c, 0, x];
  return { r: byte((rgb[0] + m) * 255), g: byte((rgb[1] + m) * 255), b: byte((rgb[2] + m) * 255), a: clampAlpha(a) };
}

/** rgb → hsl, as `{ h: 0–360, s: 0–1, l: 0–1 }`. Only the `hsl` display notation needs it. */
function rgbaToHsl({ r, g, b }: Rgba): { h: number; s: number; l: number } {
  const { h, v, s: sv } = rawRgbaToHsva({ r, g, b, a: 1 });
  const l = v * (1 - sv / 2);
  const s = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return { h, s, l };
}

/* ------------------------------------------------------------------------------------------ format */

const hex2 = (n: number) => byte(n).toString(16).padStart(2, "0");

/**
 * The canonical value form: `#rrggbb`, or `#rrggbbaa` when `a < 1`. Always valid CSS, always
 * lowercase — one spelling, so two equal colours are also two equal strings.
 */
export function toHex({ r, g, b, a }: Rgba): string {
  const rgb = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return a < 1 ? `${rgb}${hex2(clampAlpha(a) * 255)}` : rgb;
}

/** Trim a float for display: `0.5` not `0.50`, `1` not `1.00`. */
const trim = (n: number) => String(Number(n.toFixed(2)));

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
export function formatColor(rgba: Rgba, format: ColorFormat): string {
  const { r, g, b, a } = rgba;
  const alpha = clampAlpha(a);
  switch (format) {
    case "hex": {
      return toHex(rgba);
    }
    case "rgb": {
      return alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${trim(alpha)})` : `rgb(${r}, ${g}, ${b})`;
    }
    case "css": {
      return alpha < 1 ? `rgb(${r} ${g} ${b} / ${trim(alpha)})` : `rgb(${r} ${g} ${b})`;
    }
    case "hsl": {
      const { h, s, l } = rgbaToHsl(rgba);
      const head = `${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`;
      return alpha < 1 ? `hsla(${head}, ${trim(alpha)})` : `hsl(${head})`;
    }
    case "hsb": {
      const { h, s, v } = rawRgbaToHsva(rgba);
      const head = `${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(v * 100)}%`;
      return alpha < 1 ? `hsb(${head}, ${trim(alpha)})` : `hsb(${head})`;
    }
  }
}

/**
 * 8-bit-RGBA equality after parse — the picker's ECHO GUARD.
 *
 * A colour has several spellings where an ISO date has one, so the panel cannot compare strings to
 * decide whether an incoming `value` is its own emission coming back. It compares CHANNELS, and only
 * re-derives HSVA when they differ — one canonical space up from `DateInput`'s same guard.
 *
 * **Two unparseable strings are NOT equal.** Returning `true` there would read a typo as "unchanged"
 * and freeze the field on the last good colour, which looks exactly like a broken input.
 */
export function sameColor(a: string, b: string): boolean {
  const x = parseColor(a);
  const y = parseColor(b);
  if (x === null || y === null) return false;
  return x.r === y.r && x.g === y.g && x.b === y.b && x.a === y.a;
}

/** The pure hue at `h` — the saturation area's bottom layer and the alpha ramp's opaque endpoint. */
export function hueColor(h: number): string {
  return toHex(hsvaToRgba({ h, s: 1, v: 1, a: 1 }));
}

function toLinear(v: number): number {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance, 0 (black) to 1 (white). The one sRGB linearisation in the library. */
export function relativeLuminance({ r, g, b }: Rgba): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Which text tone reads better ON this colour — `"light"` for white text, `"dark"` for near-black.
 *
 * The threshold is where the two WCAG contrast ratios cross (`1.05 / (L + 0.05)` against
 * `(L + 0.05) / 0.05`), not an eyeballed midpoint. The reference hard-codes `text-white` over the
 * swatch preview, which is a contrast hazard on an arbitrary user colour and the one place this clone
 * deliberately departs.
 */
export function readableOn(rgba: Rgba): "light" | "dark" {
  return relativeLuminance(rgba) > 0.1791 ? "dark" : "light";
}

/* ------------------------------------------------------------------------------------- gradients */

/** Stops in ramp order. The offsets ARE the identity, so sorting is the only ordering there is. */
export function sortStops(stops: readonly GradientStop[]): GradientStop[] {
  // A COPY then `sort`, not `toSorted`: the tsconfig lib predates it. The copy is what matters —
  // sorting the caller's array in place would mutate a prop.
  // eslint-disable-next-line unicorn/no-array-sort
  return [...stops].sort((a, b) => a.offset - b.offset);
}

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
export function sampleStops(stops: readonly GradientStop[], offset: number): string {
  const sorted = sortStops(stops);
  const first = sorted[0];
  const last = sorted.at(-1);
  if (first === undefined || last === undefined) return "#000000";

  const at = clamp(offset, 0, 1);
  if (at <= first.offset) return first.color;
  if (at >= last.offset) return last.color;

  let lo = first;
  let hi = last;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i]!;
    const b = sorted[i + 1]!;
    if (at >= a.offset && at <= b.offset) {
      lo = a;
      hi = b;
      break;
    }
  }
  const span = hi.offset - lo.offset;
  const t = span === 0 ? 0 : (at - lo.offset) / span;
  const A = parseColor(lo.color, { quiet: true }) ?? BLACK;
  const B = parseColor(hi.color, { quiet: true }) ?? BLACK;
  return toHex({
    r: byte(A.r + (B.r - A.r) * t),
    g: byte(A.g + (B.g - A.g) * t),
    b: byte(A.b + (B.b - A.b) * t),
    a: clampAlpha(A.a + (B.a - A.a) * t),
  });
}

/**
 * Flip the ramp end for end — the "Reverse" control.
 *
 * The ANGLE is deliberately untouched: reversing is about which colour is where, and rotating 180°
 * instead would move the gradient's direction on screen as well, which is a different edit the
 * direction area already offers.
 */
export function reverseStops(stops: readonly GradientStop[]): GradientStop[] {
  return sortStops(stops.map((s) => ({ color: s.color, offset: clamp(1 - s.offset, 0, 1) })));
}

/* -------------------------------------------------------------------------------- the CSS boundary */

const GRADIENT_FN: Record<GradientType, string> = {
  linear: "linear-gradient",
  radial: "radial-gradient",
  angular: "conic-gradient",
  // `diamond` has NO CSS primitive. A `closest-side` radial is the standard approximation and the
  // shape a design tool exports it as; record it rather than pretend the mapping is exact.
  diamond: "radial-gradient",
};

/* The seed for the SECOND stop, when a solid becomes a gradient.
 *
 * A turn around the hue wheel rather than a fade to transparent. The far stop used to be the same
 * colour at alpha `00`, which made every first gradient anyone saw — in the panel, in a demo, in a
 * consumer app — read as one colour dissolving; a ramp is two colours, and seeding it with one
 * taught the control wrong. 60° is ANALOGOUS: it always lands somewhere the user can see it came
 * from their own colour, where the complement (180°) reads as a second colour they never chose. */
const SEED_HUE_TURN = 60;

/* How far a colour with no hue to turn steps in VALUE instead. Large enough that the two ends are
 * plainly different at a glance — a grey ramp has nothing else to separate its stops with. */
const SEED_VALUE_STEP = 0.42;

/**
 * The far stop of a seeded gradient: the same colour, one hue step round.
 *
 * Saturation, value and **alpha** all ride along, so a translucent solid still seeds a translucent
 * ramp — the opacity the user set is a decision, not something a tab switch gets to discard.
 */
function seedSecondStop(color: string): string {
  const hsva = rgbaToHsva(parseColor(color, { quiet: true }) ?? BLACK);
  // A hue turn only SHOWS where there is a hue and enough light to carry it. On a grey (s ≈ 0) or a
  // near-black, every rotation lands on the same colour, so the ramp would read as one stop again —
  // those step value away from whichever end they sit at instead.
  const flat = hsva.s < 0.08 || hsva.v < 0.2;
  const v = flat ? (hsva.v <= 0.5 ? hsva.v + SEED_VALUE_STEP : hsva.v - SEED_VALUE_STEP) : hsva.v;
  return toHex(hsvaToRgba({ ...hsva, h: hsva.h + SEED_HUE_TURN, v }));
}

/**
 * Re-shape a value for the other tab: a solid becomes a two-stop linear gradient seeded from it, a
 * gradient becomes its FIRST stop's colour.
 *
 * **Deliberately lossy in that direction.** A gradient has no single colour, and stop 0 is the one
 * answer a user can predict from the swatch in front of them. It is also why the picker STASHES the
 * tab it leaves rather than converting both ways: `gradient → solid → gradient` is not the identity,
 * so converting on the way back would silently delete stops.
 */
export function convertKind(value: ColorPickerValue, to: ColorKind): ColorPickerValue {
  if (value.kind === to) return value;
  if (to === "solid") {
    return { kind: "solid", color: value.kind === "gradient" ? (value.stops[0]?.color ?? "#000000") : "#000000" };
  }
  const color = value.kind === "solid" ? value.color : "#000000";
  return {
    kind: "gradient",
    type: "linear",
    angle: 90,
    stops: [
      { color, offset: 0 },
      // The far stop is the SAME colour one hue step round, so the first paint reads as a gradient
      // OF the colour the user had — two ends, both opaque, neither one they have to go and fix.
      { color: seedSecondStop(color), offset: 1 },
    ],
  };
}

/** Serialize a value to CSS. Total — every value has a rendering. */
export function toCss(value: ColorPickerValue): string {
  if (value.kind === "solid") return value.color;
  const stops = value.stops.map((s) => `${s.color} ${Math.round(clamp(s.offset, 0, 1) * 100)}%`).join(", ");
  // Wrapped, not printed raw: `parseCss` normalises an angle into `[0, 360)`, so emitting `720deg`
  // here would make the round trip lossy in a way nothing else in the value is.
  const deg = Math.round(wrapHue(value.angle));
  if (value.type === "linear") return `linear-gradient(${deg}deg, ${stops})`;
  if (value.type === "angular") return `conic-gradient(from ${deg}deg, ${stops})`;
  return `${GRADIENT_FN[value.type]}(${value.type === "diamond" ? "closest-side, " : ""}${stops})`;
}

/**
 * Split a comma list at DEPTH ZERO, so a stop written `rgb(1, 2, 3) 50%` stays one item.
 *
 * A naive `split(",")` is enough for the narrow form {@link toCss} emits (hex only), and it is wrong
 * for anything a human typed — which is the input this function actually receives.
 */
function splitTopLevel(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      out.push(body.slice(start, i));
      start = i + 1;
    }
  }
  out.push(body.slice(start));
  return out.map((x) => x.trim()).filter((x) => x !== "");
}

/** `#ff0000 50%` → a stop. A bare colour takes `fallback`; a bare percentage is NOT a stop. */
function parseStop(token: string, fallback: number): GradientStop | null {
  const m = /^(.*?)\s+(-?[\d.]+)%$/.exec(token);
  const colorText = (m ? m[1] : token) ?? "";
  const rgba = parseColor(colorText, { quiet: true });
  if (rgba === null) return null;
  const pct = m ? Number(m[2]) : fallback * 100;
  if (!Number.isFinite(pct)) return null;
  return { color: toHex(rgba), offset: clamp(pct / 100, 0, 1) };
}

/** The four shapes this parser refuses, each with the reason a caller needs to hear. */
function unsupportedGradient(fn: string, head: string): string | null {
  if (/^(to|at)\b/i.test(head)) return "a keyword direction (`to bottom right`) — pass an angle in degrees";
  if (/\bin\s+(oklab|oklch|lab|lch|srgb|hsl)\b/i.test(head)) return "an interpolation hint (`in oklab`) — the colour space is not part of the value";
  if (fn === "radial-gradient" && /\b(circle|ellipse|farthest|closest-corner)\b|\bat\b/i.test(head)) {
    return "a radial shape or position (`circle at 30% 40%`) — only the bare form and `closest-side` are held";
  }
  return null;
}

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
export function parseCss(css: string): ColorPickerValue | null {
  const s = css.trim();
  const grad = /^([a-z-]*gradient)\s*\((.*)\)$/is.exec(s);
  if (grad) {
    const fn = (grad[1] ?? "").toLowerCase();
    const parts = splitTopLevel(grad[2] ?? "");
    const warn = (why: string) => {
      devWarn(`parseCss: cannot parse "${s.slice(0, 48)}…" — it carries ${why}.`);
      return null;
    };

    const head = parts[0] ?? "";
    const refused = unsupportedGradient(fn, head);
    if (refused !== null) return warn(refused);

    let type: GradientType | null = null;
    let angle = 0;
    let rest = parts;

    switch (fn) {
      case "linear-gradient": {
        type = "linear";
        const deg = /^(-?[\d.]+)deg$/i.exec(head);
        if (deg) {
          angle = Number(deg[1]);
          rest = parts.slice(1);
        }

        break;
      }
      case "conic-gradient": {
        type = "angular";
        const from = /^from\s+(-?[\d.]+)deg$/i.exec(head);
        if (from) {
          angle = Number(from[1]);
          rest = parts.slice(1);
        }

        break;
      }
      case "radial-gradient": {
        // `closest-side` is the shape `diamond` serializes as — that is the ONLY reason the two are
        // distinguishable on the way back in, and it is why the approximation is documented.
        if (/^closest-side$/i.test(head)) {
          type = "diamond";
          rest = parts.slice(1);
        } else {
          type = "radial";
        }

        break;
      }
      default: {
        return warn(`an unsupported gradient function (\`${fn}\`)`);
      }
    }

    const stops: GradientStop[] = [];
    for (const [i, token] of rest.entries()) {
      // A bare percentage between two stops is CSS's interpolation HINT — it moves the midpoint and
      // has no colour, so it is not a stop and cannot be represented. Refuse rather than drop it.
      if (/^-?[\d.]+%$/.test(token)) return warn("a bare-percentage interpolation hint between two stops");
      const stop = parseStop(token, rest.length === 1 ? 0 : i / (rest.length - 1));
      if (stop === null) return warn(`a stop this parser cannot read (\`${token.slice(0, 24)}\`)`);
      stops.push(stop);
    }
    if (stops.length < 2) return warn("fewer than two stops");

    return { kind: "gradient", type: type ?? "linear", angle: wrapHue(angle), stops };
  }

  const rgba = parseColor(s);
  return rgba === null ? null : { kind: "solid", color: toHex(rgba) };
}
