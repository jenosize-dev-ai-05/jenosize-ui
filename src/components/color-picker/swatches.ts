/* A swatch's COLOUR, when the colour is not a literal.
 *
 * `src/lib/color-value.ts` is deliberately DOM-free — it parses hex, `rgb()`, `hsl()`, `hsb()` and
 * `transparent`, and nothing else, so that it stays SSR-safe and testable with no jsdom. That is the
 * right shape for the value, and it is the wrong shape for a SWATCH: a design system's colours arrive
 * as `var(--color-brand-600)`, and an app's own arrive as `var(--brand-hero)`. Neither is a colour
 * until a browser resolves it against a live cascade.
 *
 * So resolution lives here, beside the components that need it, and the pure module stays pure.
 * Everything in this file is either a public TYPE or an internal helper — no paint, no JSX.
 *
 * **Two hard facts drove the implementation, and both are guarded rather than assumed:**
 *
 * 1. **Our own tokens do not all resolve to hex.** Every ramp stop in `theme.css` is a hex literal and
 *    every ordinary semantic role is a `var()` chain down to one, so most tokens land as `rgb()`. But
 *    eight roles do not: `bg-ghost-hover` · `bg-selected` · `bg-selected-hover` · `bg-overlay` ·
 *    `bg-overlay-soft` are `color-mix(in oklab, …)`, `fg-on-color` · `border-on-color` are `oklch()`,
 *    and `border-secondary_alt` is `rgb(0 0 0 / 0.1)`. A browser hands those back from
 *    `getComputedStyle` in their AUTHORED space (`oklab(…)`, `oklch(…)`, `color(srgb …)`), which
 *    `parseColor` refuses. Measured in Chromium: `oklch(0.5 0.2 30)` computes to ITSELF and
 *    `color-mix(in oklab, #000 4%, transparent)` computes to `oklab(0 0 0 / 0.04)` — so the canvas tier
 *    is load-bearing, not defensive. **A bare CSS colour name DOES resolve** here (`red` →
 *    `rgb(255, 0, 0)`, `rebeccapurple` → `rgb(102, 51, 153)`) even though `parseColor` refuses one by
 *    design: the browser is doing the reading, not us. Only a value the CSSOM rejects outright
 *    (`not-a-color`) and an undefined custom property fail.
 * 2. **Both probes can fail SILENTLY, and a silent failure reads as a wrong colour.** An invalid
 *    `style.color` assignment is ignored by the CSSOM, so the probe would inherit a real colour and we
 *    would resolve someone else's. An undefined `var(--nope)` is invalid at COMPUTED-VALUE time, which
 *    for an inherited property means `inherit` — again a real colour. And an unsupported notation
 *    assigned to a canvas `fillStyle` is ignored too, leaving whatever the previous call set. Each of
 *    the three is caught by running the probe against TWO different sentinels and comparing: a real
 *    resolution is identical both times, a fallthrough is not.
 */
import * as React from "react";

import { clampAlpha, parseColor, sortStops, toCss, toHex, type GradientStop, type Rgba } from "../../lib/color-value";
import { devWarn } from "../../lib/dev-warn";

/* A TYPE-only import, so it is erased and there is no runtime cycle: `GradientPicker` imports the
 * helpers below, and this file imports nothing back. The alternative — re-declaring the gradient
 * shape here, or naming it `Extract<ColorPickerValue, { kind: "gradient" }>` — would put a second
 * spelling of one type in the public `.d.ts`, which is exactly what the union exists to prevent. */
import type { GradientValue } from "./GradientPicker";

/* ------------------------------------------------------------------------------------------- types */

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
export interface ColorSwatch {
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
export interface ColorPickMeta {
  /**
   * The swatch's own colour string, when it was a `var()` reference rather than a literal — i.e.
   * exactly what was passed in, including `token("brand-600")`'s `"var(--color-brand-600)"`. Echoed
   * verbatim so it can be stored and re-applied with no second mapping.
   */
  readonly token?: string;
  /** The swatch's `label`, when it had one. */
  readonly label?: string;
}

/** A swatch input in one shape, with the cheap half of resolution already done. */
export interface NormalizedSwatch {
  /** The caller's own string — what gets PAINTED, `var()` and all. */
  readonly color: string;
  readonly label: string | undefined;
  /** Canonical hex when {@link parseColor} could read `color` outright; `null` when a probe is owed. */
  readonly literal: string | null;
}

/** Normalise the two input shapes, and take the static parse while we are here. */
export function normalizeSwatch(input: string | ColorSwatch): NormalizedSwatch {
  const color = typeof input === "string" ? input : input.color;
  const label = typeof input === "string" ? undefined : input.label;
  // Quiet: a `var()` is not a mistake, and this runs on every swatch of every render.
  const direct = parseColor(color, { quiet: true });
  return { color, label, literal: direct === null ? null : toHex(direct) };
}

/** The pick meta a swatch produces. A literal chip carries no `token` — there is no name to report. */
export function swatchMeta(swatch: NormalizedSwatch): ColorPickMeta | undefined {
  const token = swatch.literal === null ? swatch.color : undefined;
  if (token === undefined && swatch.label === undefined) return undefined;
  return { ...(token !== undefined && { token }), ...(swatch.label !== undefined && { label: swatch.label }) };
}

/* ---------------------------------------------------------------------------------- gradients */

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
export interface GradientSwatch {
  /** The whole value. Painted verbatim — a `var()` in a stop is resolved by CSS with nothing from us. */
  readonly gradient: GradientValue;
  /** What the chip announces, instead of its CSS. A ramp's serialization is a poor name for it. */
  readonly label?: string;
}

/** A gradient swatch in one shape, sorted, with the cheap half of resolution already done. */
export interface NormalizedGradientSwatch {
  /** The caller's own gradient, stops in ramp order. What gets PAINTED, `var()` and all. */
  readonly gradient: GradientValue;
  readonly label: string | undefined;
  /** Canonical hex per stop where {@link parseColor} read it outright; `null` where a probe is owed. */
  readonly literals: readonly (string | null)[];
}

/** Normalise the two input shapes, sort the ramp, and take the static parse while we are here. */
export function normalizeGradientSwatch(input: GradientValue | GradientSwatch): NormalizedGradientSwatch {
  // `"gradient" in input` is the discriminant: the bare value carries `kind`, the named form wraps it.
  const named = "gradient" in input;
  const gradient = named ? input.gradient : input;
  // Sorted HERE rather than at every read: a stop's offset is its identity (`GradientPicker`), so an
  // unsorted swatch and the value it produced are the same ramp and must match.
  const stops = sortStops(gradient.stops);
  return {
    gradient: { ...gradient, stops },
    label: named ? input.label : undefined,
    // Quiet: a `var()` is not a mistake, and this runs on every stop of every swatch of every render.
    literals: stops.map((s) => {
      const direct = parseColor(s.color, { quiet: true });
      return direct === null ? null : toHex(direct);
    }),
  };
}

/** Every stop colour in a list, for {@link useResolvedColors}. Literals included — the hook skips them. */
export function gradientSwatchColors(swatches: readonly NormalizedGradientSwatch[]): string[] {
  return swatches.flatMap((s) => s.gradient.stops.map((stop) => stop.color));
}

/**
 * A swatch's ramp in the form the value model holds — every stop canonical hex — or `null` when a stop
 * resolved to nothing real.
 *
 * All-or-nothing on purpose: a gradient with ONE unresolved stop cannot be emitted at all (the value
 * would carry a `var()` where `GradientStop.color` promises hex, and every stop row below it would
 * then read black), so a swatch in that state paints normally and simply is not pickable — the same
 * refusal a var-backed colour swatch makes, at ramp scale.
 */
export function resolveGradientSwatch(swatch: NormalizedGradientSwatch, resolve: (color: string) => string | null): GradientValue | null {
  const stops: GradientStop[] = [];
  for (const [i, stop] of swatch.gradient.stops.entries()) {
    const hex = swatch.literals[i] ?? resolve(stop.color);
    if (hex === null) return null;
    stops.push({ color: hex, offset: stop.offset });
  }
  return { ...swatch.gradient, stops };
}

/** The pick meta a gradient swatch produces — its label, or nothing at all. */
export function gradientSwatchMeta(swatch: NormalizedGradientSwatch): ColorPickMeta | undefined {
  return swatch.label === undefined ? undefined : { label: swatch.label };
}

/**
 * Two gradients are the same swatch when they SERIALIZE the same.
 *
 * {@link sameColor}'s rule one level up: compare what the thing IS, not how it was spelled.
 * {@link toCss} is the canonical form — offsets at whole percent, angle wrapped into `[0, 360)` — and
 * the stops are sorted on the way in, so a swatch matches the value it produced whatever order it was
 * declared in. Two consequences worth stating rather than discovering: `radial` and `diamond` carry no
 * angle in CSS, so two of those differing ONLY in angle compare equal (they also paint identically),
 * and a stop at 33.3% matches one at 33.4% — a tolerance below what the chip can draw.
 */
export function sameGradient(a: GradientValue, b: GradientValue): boolean {
  return toCss({ ...a, stops: sortStops(a.stops) }) === toCss({ ...b, stops: sortStops(b.stops) });
}

/**
 * Emit a value with an OPTIONAL second argument — one argument when there is nothing to say.
 *
 * Not a nicety: `f(x)` and `f(x, undefined)` are different calls to `toHaveBeenCalledWith`, to a
 * `.length` check and to anyone reading a log, so passing an explicit `undefined` would change the
 * shape of every emission the library already makes in order to describe the one it now can. This is
 * also why the meta cannot simply ride `useControllable` — that hook's setter takes one parameter and
 * would drop the second silently, which is exactly the bug this function was written to fix.
 */
export function emitPick<T>(emit: ((value: T, meta?: ColorPickMeta) => void) | undefined, value: T, meta: ColorPickMeta | undefined): void {
  if (emit === undefined) return;
  if (meta === undefined) emit(value);
  else emit(value, meta);
}

/* ------------------------------------------------------------------------------------- the probes */

/* Two sentinels, used by BOTH probes. The rule is the same in each: run the resolution twice against
 * different fallbacks, and only believe an answer that came back the same both times. */
const SENTINEL_A = "rgb(1, 2, 3)";
const SENTINEL_B = "rgb(4, 5, 6)";

/**
 * `var(…)` → the computed colour string, or `null` when nothing real resolved.
 *
 * TWO nested elements, not one. The inner carries the value and the outer carries an inherited
 * sentinel, because an undefined custom property makes `color` invalid at computed-value time — and an
 * inherited property that is invalid at computed-value time INHERITS. One element could not tell
 * `var(--color-brand-600)` from `var(--typo)`: both hand back a perfectly real colour, the second one
 * belonging to whatever text happens to surround the picker. Swapping the outer's colour between two
 * sentinels makes the difference visible.
 *
 * `host` matters as much as the probe does: a custom property can be declared on ANY ancestor, so a
 * var scoped to the panel's own wrapper only resolves if the probe is measured where the swatch lives.
 */
function probeComputed(host: HTMLElement, css: string): string | null {
  const inner = document.createElement("span");
  // An invalid value is IGNORED by the CSSOM rather than stored, so the declaration not taking is how
  // `"not-a-color"` is rejected before it can inherit its way to a plausible answer.
  inner.style.color = css;
  if (inner.style.color === "") return null;

  const outer = document.createElement("span");
  outer.setAttribute("aria-hidden", "true");
  // Zero-sized and hidden: the probe is measured, never seen, and must not add a scroll axis.
  outer.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden";
  outer.append(inner);
  host.append(outer);
  try {
    outer.style.color = SENTINEL_A;
    const a = globalThis.getComputedStyle(inner).color;
    outer.style.color = SENTINEL_B;
    const b = globalThis.getComputedStyle(inner).color;
    // Different answers ⇒ the inner never resolved and we read the outer through it. That is an
    // undefined custom property, or `inherit`/`currentcolor`, and none of the three is a swatch.
    return a === b && a !== "" ? a : null;
  } finally {
    outer.remove();
  }
}

/* One canvas for the module's lifetime. `undefined` = not tried yet, `null` = no 2D context (jsdom
 * without the `canvas` package, a hardened environment) — in which case the fast path is all there is. */
let readback: CanvasRenderingContext2D | null | undefined;

/**
 * Any computed colour string → channels, via a 1×1 canvas.
 *
 * The fallback for the notations {@link parseColor} refuses — `oklch()`, `oklab()`, `color(srgb …)`,
 * everything `color-mix()` computes to. **Deliberately not more colour maths:** an oklab→sRGB
 * conversion with gamut mapping is a real algorithm, it would have to track whatever CSS Color adds
 * next, and it would be a second opinion about a colour the browser has already decided. The browser's
 * own answer is the correct one by definition, and this is how to ask for it.
 *
 * **Composited over BLACK and over WHITE, then solved — not read once with its own alpha.** The
 * one-pass form is the obvious implementation and it is measurably lossy: a canvas stores 8-bit
 * PREMULTIPLIED pixels, so `oklch(1 0 0 / 0.5)` (pure white, half opaque) round-trips as
 * `rgb(253, 255, 255)` — `round(255 × 0.502) = 128`, then `128 / 0.502 = 253`. Two units on one
 * channel, which is invisible in the chip and fatal to the MATCH: `sameColor` compares 8-bit channels,
 * so the swatch resolves to `#fdffff80` where the caller's value says `#ffffff80` and the chip silently
 * never lights up. Both composites here are OPAQUE, so neither read goes through premultiplication at
 * all: `Cw − Cb = 255(1 − a)` gives alpha from a difference of exact bytes, and `Cb / a` gives the
 * channel. Measured in Chromium against the one-pass form — white-at-half is `255,255,255 a=0.498`
 * (→ `#ffffff80` after {@link clampAlpha}) where one pass gave `253`.
 *
 * `clearRect` before each composite, because canvas COMPOSITES: a translucent fill over the previous
 * one would blend the two and hand back a colour neither swatch has.
 */
function canvasReadback(css: string): Rgba | null {
  if (readback === undefined) readback = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const ctx = readback;
  if (ctx === null) return null;

  // Assigning an unsupported value to `fillStyle` is a no-op, so it would silently keep the previous
  // colour. Two sentinels: a value that took reads back the same either way, one that was dropped
  // reads back as whichever sentinel preceded it.
  ctx.fillStyle = SENTINEL_A;
  ctx.fillStyle = css;
  const first = ctx.fillStyle;
  ctx.fillStyle = SENTINEL_B;
  ctx.fillStyle = css;
  if (ctx.fillStyle !== first) return null;

  const over = (background: string): readonly [number, number, number] | null => {
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const [r, g, b] = [d[0], d[1], d[2]];
    return r === undefined || g === undefined || b === undefined ? null : [r, g, b];
  };

  const black = over("#000000");
  const white = over("#ffffff");
  if (black === null || white === null) return null;

  const a = 1 - (white[0] - black[0]) / 255;
  // Fully transparent is a real answer, not a failure — `transparent` is a colour this library parses.
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const channel = (i: 0 | 1 | 2) => Math.min(255, Math.round(black[i] / a));
  return { r: channel(0), g: channel(1), b: channel(2), a: clampAlpha(a) };
}

/**
 * A CSS colour string → canonical hex, or `null` when nothing real resolved.
 *
 * Three tiers, cheapest first: the pure parser (every hex-backed token and every literal, no DOM
 * touched at all), then the computed-style probe, then the canvas. The result goes through `toHex`, so
 * a resolved token lands in exactly the form the value model already holds — 1% alpha included.
 */
export function resolveCssColor(host: HTMLElement, css: string): string | null {
  const direct = parseColor(css, { quiet: true });
  if (direct !== null) return toHex(direct);

  const computed = probeComputed(host, css);
  if (computed === null) return null;
  const parsed = parseColor(computed, { quiet: true }) ?? canvasReadback(computed);
  return parsed === null ? null : toHex(parsed);
}

/* --------------------------------------------------------------------------------------- the hook */

const EMPTY: ReadonlyMap<string, string | null> = new Map();

export interface ResolvedColors {
  /**
   * Cache-only, safe to call during render. `null` means "not known yet or not resolvable" — a chip
   * that reads `null` paints normally (CSS resolves the var without us) and simply is not matched
   * against the value, because nothing is known to match.
   */
  lookup: (color: string) => string | null;
  /**
   * The authority, for an event handler. Probes on a cache miss, so a click never depends on whether
   * the effect has landed — which is what makes the one unresolved paint frame harmless.
   */
  resolveNow: (color: string) => string | null;
}

/**
 * Resolve a list of possibly-`var()` colours to canonical hex.
 *
 * **A literal never touches the DOM.** `normalizeSwatch` already parsed it, and `lookup` re-parses
 * rather than consulting the cache, so a picker with none of this feature in use behaves exactly as it
 * did — same renders, same first paint, nothing appended to the tree.
 *
 * **The cache is cleared on a theme flip**, watched as a class change on `<html>` (which is what
 * `ThemeProvider` toggles, and what `ThemeScript` writes pre-paint). A token is a different colour in
 * dark, so a cache that survived the flip would leave the wrong chip outlined. The limit worth
 * knowing: a var the APP changes for some other reason — a live brand switcher writing
 * `documentElement.style` — is not observed, because there is no event for "a custom property's value
 * changed" and polling the cascade would be worse than the staleness.
 */
export function useResolvedColors(colors: readonly string[], host: React.RefObject<HTMLElement | null>): ResolvedColors {
  const [cache, setCache] = React.useState<ReadonlyMap<string, string | null>>(EMPTY);

  /* A plain `useEffect`, not a layout one: the cost is a single paint in which a var-backed chip is
   * not yet outlined, and the benefit is that this module renders on a server without React's
   * "useLayoutEffect does nothing on the server" warning. The click path does not wait for it — see
   * `resolveNow` — so the frame is cosmetic, and `test:visual` captures a page at rest. */
  React.useEffect(() => {
    const el = host.current;
    if (el === null) return;
    const missing = colors.filter((c) => parseColor(c, { quiet: true }) === null && !cache.has(c));
    if (missing.length === 0) return;
    const next = new Map(cache);
    for (const c of missing) {
      const hex = resolveCssColor(el, c);
      if (hex === null) {
        devWarn(
          `A color swatch of "${c}" could not be resolved to a color, so it cannot be picked. A \`var()\` swatch needs the custom property to be declared on the picker or an ancestor of it; anything else must be a color the browser itself accepts. For a HOUSE color use \`token("brand-600")\` rather than a hand-written \`var(--color-…)\` — that argument is a checked union, so a name that does not exist is a type error instead of a swatch that silently does nothing.`
        );
      }
      next.set(c, hex);
    }
    setCache(next);
  }, [colors, cache, host]);

  /* A token is a DIFFERENT colour in dark, so the flip invalidates every probe. Re-resolution is the
   * effect above running again on an empty cache — there is no second code path. */
  React.useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => setCache(EMPTY));
    // `class` is the theme; `data-theme` is what the `?theme=` playground override and a consumer's
    // own attribute-based switch write. `style` is deliberately NOT watched — scroll-lock and popup
    // measurement both write it, so it would clear the cache several times per Popover open.
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => observer.disconnect();
  }, []);

  const lookup = React.useCallback(
    (color: string) => {
      const direct = parseColor(color, { quiet: true });
      if (direct !== null) return toHex(direct);
      return cache.get(color) ?? null;
    },
    [cache]
  );

  const resolveNow = React.useCallback(
    (color: string) => {
      const known = lookup(color);
      if (known !== null) return known;
      const el = host.current;
      // Not written back into the cache: this runs inside an event handler, and the effect will cache
      // it on the render that follows anyway. Probing twice is cheaper than a redundant state write.
      return el === null ? null : resolveCssColor(el, color);
    },
    [host, lookup]
  );

  return { lookup, resolveNow };
}
