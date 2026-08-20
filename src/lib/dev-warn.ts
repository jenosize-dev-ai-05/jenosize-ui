/* Dev-mode tripwires — the substitute guarantee for the values a TYPE cannot reject.
 *
 * The house rule (docs/type-safety-policy.md) is that a prop whose value set is closed gets a named
 * union. Some sets are genuinely open at the type level and still wrong at runtime: TypeScript has no
 * "positive integer" and no "matches this grammar", so `maxRows={0}` or `accept="pdf"` type-check and
 * then quietly misbehave. Those props stay `number`/`string` AND owe a warning here.
 *
 * Centralised because there were already a dozen hand-rolled `NODE_ENV` guards drifting apart in
 * wording; one helper keeps the `[jenosize-ui]` prefix and the production strip identical everywhere.
 */

import { nearestScrollport, scrollportScrolls } from "./scrollport";

/** True only in a dev build.
 *
 * **Two probes, because the library runs in two worlds and each is blind to the other's flag.**
 * Node and bundlers that inline `process.env.NODE_ENV` answer through `process`; Vite leaves
 * `process` undefined in the browser entirely and exposes `import.meta.env.DEV` instead. With the
 * `process` probe alone, `typeof process` evaluated to `"undefined"` in any Vite app — so every
 * warning in this file was silently off in the playground, which is the one place they exist to be
 * read. Vitest runs in Node, where `process` exists, so the whole test suite kept passing over it.
 *
 * `import.meta.env` is checked FIRST and trusted when present: it is the flag of the tool that is
 * actually running the code, and a Vite production build sets `DEV: false` while `NODE_ENV` may
 * still be absent.
 */
const isDev = () => {
  const env = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env;
  if (typeof env?.DEV === "boolean") return env.DEV;
  return typeof process !== "undefined" && process.env.NODE_ENV !== "production";
};

/** Emit a `[jenosize-ui]`-prefixed dev warning. No-op in production. */
export function devWarn(message: string): void {
  if (isDev()) console.warn(`[jenosize-ui] ${message}`);
}

/**
 * Warn when a count-like prop is present but not a positive integer.
 *
 * These props all feed geometry or limits (`maxRows`, `rows`, `maxDigits`, `limit`), where `0`, a
 * negative, or `1.5` produces a silently broken control rather than an error — the old
 * `Math.max(0, …)` clamps hid the mistake instead of reporting it.
 */
export function warnPositiveInt(component: string, prop: string, value: number | undefined): void {
  if (value === undefined || !isDev()) return;
  if (!Number.isSafeInteger(value) || value < 1) {
    devWarn(`<${component}> \`${prop}\` must be a positive integer — got ${value}.`);
  }
}

/**
 * Warn when a size-like prop is present but not a positive FINITE number.
 *
 * The distinction from {@link warnPositiveInt} is what the number measures. A count (`maxRows`,
 * `limit`, `rows`) is a whole number of things. A STEP is a quantity — `0.1` for a currency field,
 * `0.25` for hours — and `NumberInput.smallStep` is documented `@default 0.1`, so the integer guard
 * fired on the component's own default spelled explicitly, and on every legitimate fractional step.
 * What is actually wrong is `0`, a negative, or a non-finite: those make the arrows and both
 * steppers silently inert.
 */
export function warnPositiveNumber(component: string, prop: string, value: number | undefined): void {
  if (value === undefined || !isDev()) return;
  if (!Number.isFinite(value) || value <= 0) {
    devWarn(`<${component}> \`${prop}\` must be a positive number — got ${value}.`);
  }
}

/**
 * Warn when a count-like prop is present but not a NON-NEGATIVE integer.
 *
 * The `warnPositiveInt` twin for the props where zero is a real answer. `Pagination`'s
 * `siblingCount={0}` is the compact window `[1 … 5 … 20]` and must not warn — but `-1` yields two
 * adjacent ellipses (`Array.from({ length: -1 })` is empty) and `1.5` yields fractional page
 * buttons that call `onPageChange(3.5)`. Verified against `pageWindow` before choosing this bound.
 */
export function warnNonNegativeInt(component: string, prop: string, value: number | undefined): void {
  if (value === undefined || !isDev()) return;
  if (!Number.isSafeInteger(value) || value < 0) {
    devWarn(`<${component}> \`${prop}\` must be a non-negative integer — got ${value}.`);
  }
}

/**
 * Warn when a prop is present but falls outside the range its siblings declare.
 *
 * The third numeric shape, after "a count" ({@link warnPositiveInt}) and "a quantity"
 * ({@link warnPositiveNumber}): a value that is only meaningful RELATIVE to two other props. A
 * progress bar's `value` is not wrong at `150` in isolation — it is wrong against `max={100}`, and
 * `-10` is wrong against `min={0}`. No absolute guard can see that, so the bounds come in as
 * arguments.
 *
 * A component still has to clamp the value it PAINTS (a `translateX(-150%)` fill leaves its track
 * entirely), and that clamp is exactly the kind of silent absorption
 * `docs/type-safety-policy.md:157-159` is about — so the clamp keeps the render honest while this
 * reports the mistake. The two are not alternatives.
 *
 * `max: null` means "no ceiling" — the FLOOR and the finite check still apply, but a value above the
 * nominal maximum is a state the component renders rather than a mistake. `Progress`'s `overage` is
 * the case: past `max` it extends the track's scale and notches where `max` was, so 120% is the
 * point of the call. Spelled `null` rather than `Infinity` because the message has to read as a
 * one-sided bound; "must be between 0 and Infinity" is not a sentence anyone can act on.
 */
export function warnRange(component: string, prop: string, value: number | undefined, min: number, max: number | null): void {
  if (value === undefined || !isDev()) return;
  if (!Number.isFinite(value) || value < min || (max !== null && value > max)) {
    devWarn(
      max === null
        ? `<${component}> \`${prop}\` must be at least ${min} — got ${value}.`
        : `<${component}> \`${prop}\` must be between ${min} and ${max} — got ${value}.`
    );
  }
}

/**
 * Warn when more than one prop competing for a single slot is set.
 *
 * For a documented priority chain (`Avatar`'s `badge` › `verified` › `status` › `count`, all four
 * targeting one indicator slot) a discriminated union would be more honest but materially worse to
 * write, so the chain stays and this reports the contradiction instead. Pass the names in priority
 * order; the first is named as the winner.
 */
export function warnExclusive(component: string, slot: string, set: readonly (readonly [name: string, present: boolean])[]): void {
  if (!isDev()) return;
  const on = set.filter(([, present]) => present).map(([name]) => name);
  if (on.length > 1) {
    devWarn(`<${component}> got ${on.map((n) => `\`${n}\``).join(" + ")} but has one ${slot} — \`${on[0]}\` wins and the rest are ignored.`);
  }
}

/**
 * Warn that a component has no accessible name.
 *
 * Three components carried this warning with three different hand-rolled `NODE_ENV` guards and three
 * different wordings, which is the drift `devWarn` exists to prevent — and the message is the one a
 * reader most needs to be actionable, since the fix is always "pass one of these props".
 *
 * `has` is the caller's own test: only it knows which of `label` / `aria-label` / `aria-labelledby`
 * it accepts, and a shared helper must not guess at prop names it cannot see.
 */
export function warnNeedsName(component: string, has: boolean, props = "`label`, `aria-label`, or `aria-labelledby`"): void {
  if (has || !isDev()) return;
  devWarn(`<${component}> needs an accessible name — pass ${props}.`);
}

/** How far WIDER than declared a mark may render before {@link warnAspectOverflow} fires. */
const ASPECT_TOLERANCE = 0.15;

/**
 * Warn that an element renders WIDER than the aspect ratio its caller declared for it.
 *
 * The shape of a prop that states a fact the component cannot check for itself. `QrCode`'s centre mark
 * is the case: the hole is punched out of the module path BEFORE the mark renders, so the geometry has
 * to be told the mark's proportions rather than measuring them — and measuring them instead was
 * rejected on purpose (it forces a two-pass paint, disagrees with the server-rendered geometry, and
 * `getBBox` reports the fill box, which for a stroke-only glyph is a module narrow on every side).
 *
 * **Overflow only, and the asymmetry is the whole design.** A measurement of rendered geometry sees
 * INK, while the declaration is about the drawing BOX — so any artwork with margin inside its own
 * viewBox measures narrower than it declares. That is not a mistake: a lucide `<LeafIcon>` on the
 * 24-unit grid renders at **0.80**, and a symmetric check warned on the library's own canonical mark.
 *
 * Both directions now cost the same thing — a hole punched the wrong shape wastes area on whichever axis
 * the fit does not reach — but only one of them is a mistake anybody can act on. A glyph narrower than
 * its box is every glyph in the catalogue; a mark WIDER than its declared ratio is a caller who meant to
 * declare a different number. So the report follows the actionable direction, not the symmetry.
 *
 * Same measure-and-report-never-act posture as the rest of this file. **All DOM work sits behind the
 * `isDev()` gate** — a layout flush is not something production should pay for a warning it will never
 * print. A zero-sized rect is skipped rather than reported: that is jsdom, or an element that has not
 * been laid out yet, not a mistake anyone made.
 */
export function warnAspectOverflow(component: string, prop: string, declared: number, el: Element | null): void {
  if (!el || !isDev()) return;

  const { width, height } = el.getBoundingClientRect();
  if (width === 0 || height === 0) return;

  const actual = width / height;
  if (actual <= declared * (1 + ASPECT_TOLERANCE)) return;
  devWarn(
    `<${component}> \`${prop}\` is ${declared}, but the mark renders at ${actual.toFixed(2)} — wider than the box that ratio cleared. The mark is scaled down to fit rather than allowed to spill, so nothing breaks; what it costs is size, because the hole was punched the wrong shape and the height goes unused. Set \`${prop}={${Number(actual.toFixed(2))}}\`.`
  );
}

/**
 * Warn that a panel which draws its OWN row gutters was given a host that also pads.
 *
 * `ColorPicker` is a stack of self-padded, full-bleed rows — that is what lets its mode strip and
 * its seams run edge to edge, and it is the same conclusion `Tree` reached for its rows. The
 * arrangement only works if the host contributes no gutter of its own: `<Popover padding="none">`,
 * `<Card padding="none">`. Put it in a padded one and every row is inset twice, the strip's rule
 * stops short of both edges, and nothing about that is visible in the panel's own markup — the
 * mistake lives entirely in the caller's JSX, which is why it is measured rather than typed.
 *
 * A component must never SNIFF its host and adapt: that would make the gutter have two owners, and
 * the picker would then disagree with a host that is doing exactly what it was asked. Measure and
 * report; the fix is one prop at the call site.
 */
export function warnHostPadded(component: string, el: HTMLElement | null): void {
  if (!el?.parentElement || !isDev()) return;

  const cs = getComputedStyle(el.parentElement);
  const padded = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].some((v) => Number(v.replace("px", "")) > 0);
  if (!padded) return;
  devWarn(
    `<${component}> draws its own row padding and expects an UNPADDED host, but its parent is padded ` +
      `(${cs.padding}) — so every row is inset twice and the full-bleed rule stops short of both edges. ` +
      'Pass `padding="none"` to the enclosing `Popover` or `Card`.'
  );
}

/**
 * Warn that a `position: sticky` element can never pin, because the box that captures it is clipped
 * rather than scrollable.
 *
 * The other warnings here report a bad VALUE; this one reports a bad HOST — the only kind of
 * mistake that is invisible in the markup at both ends. `sticky` resolves against the nearest
 * ancestor scroll container, so an `overflow-hidden` wrapper anywhere above (the usual reason being
 * a rounded-corner clip that has nothing to do with scrolling) becomes that container, never
 * scrolls, and the element sits exactly where it would have anyway. Nothing errors, the prop is
 * spelled correctly, and the class list is right — so without this the only symptom is "sticky
 * doesn't work" with nowhere to look.
 *
 * `visible` is skipped rather than accepted: an ancestor chain of plain blocks ends at the document,
 * which IS the scrollport, and that is the common, correct case. `auto`/`scroll` is a real
 * scrollport and returns. `hidden`/`clip` is the defect — `hidden` captures the element in a box
 * the reader cannot scroll, `clip` establishes no scrollport at all but clips the element away as
 * it tries to travel; both end with a strip that never appears to pin.
 */
export function warnStickyNoScrollport(component: string, prop: string, el: HTMLElement | null): void {
  if (!el || !isDev()) return;

  const port = nearestScrollport(el);
  if (scrollportScrolls(port) || port === null) return;
  devWarn(
    `<${component}> \`${prop}\` has no scrollable ancestor — the nearest one is \`overflow-y: ${port.overflowY}\`, ` +
      `which clips its content instead of scrolling it, so the reader can never scroll it into a pinned state. ` +
      `Make that box \`overflow-y: auto\` (or drop the clip).`
  );
}

/** How many steps one pixel of travel may be worth before {@link warnStepFinerThanTrack} fires.
 *
 * NOT 1. A grid finer than the display is the literal bound, and it is the wrong one: a 0…1000
 * scale with `step: 1` puts ~2 steps in a pixel on a `max-w-md` track, and nobody dragging that
 * one wanted to land on exactly 437 — the control is honest and the warning would be noise. An
 * order of magnitude past the display's own resolution is where the claim stops being true in any
 * useful sense: at ten steps per pixel the pointer can address at most one grid value in ten, and
 * the number the readout prints is one a drag can no longer produce.
 */
const STEPS_PER_PIXEL_BUDGET = 10;

/** Grouped for readability — a bare `1000000` in a warning is a number nobody reads correctly. */
const n = (value: number) => value.toLocaleString("en-US");

/** Round a raw step up to the nearest 1 / 2 / 5 × 10ⁿ, so the suggestion reads like a step a human
 *  would have written (`5000`, not `2232.142857`). */
function niceStep(raw: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  return (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
}

/**
 * Warn that a step grid is far finer than the track it is dragged along, so most of it is
 * unreachable by pointer.
 *
 * The third measure-the-DOM tripwire, after {@link warnAspectOverflow} and {@link warnHostPadded},
 * and like both of them it reports a mistake that lives in the ARITHMETIC BETWEEN two correct
 * props: `max={1_000_000} step={1}` is a million steps along ~450px of travel, so one pixel is
 * ~2,200 steps. Nothing is broken — Base UI still snaps to the grid, arrow keys still move by one,
 * a typed readout still commits an exact number — but the control's own readout prints values a
 * drag can never produce again, and `docs/components/slider.md` already says in prose that a wide
 * scale where the exact value matters is a `NumberInput`. This is that sentence, measured.
 *
 * **Measured rather than assumed, because the ratio is not knowable from the props.** The same
 * `min`/`max`/`step` is fine on a 900px desktop track and absurd in a 120px toolbar cell, and a
 * vertical slider's travel is its HEIGHT — so the bound comes off the rendered element and the
 * caller passes the axis. A zero-length rect is skipped, not reported: that is jsdom or an
 * element that has not been laid out, not a mistake anyone made.
 *
 * Report-only, same posture as the rest of this file: coarsening the step behind the caller's back
 * would silently change every value the component emits.
 */
export function warnStepFinerThanTrack(
  component: string,
  prop: string,
  el: HTMLElement | null,
  scale: { min: number; max: number; step: number },
  axis: "width" | "height",
  /** One BAND of an uneven scale: the fraction of the control it occupies, and its name for the
   *  message. A band's grid has to fit the BAND's own travel — measuring the whole control instead
   *  would divide the density by the band count and miss exactly the case this exists for. */
  span?: { portion: number; band: string }
): void {
  if (!el || !isDev()) return;

  const { min, max, step } = scale;
  // Both degenerate cases have their own warning already (`warnPositiveNumber`, and the
  // `max <= min` report at the call site) — firing a second one about reachability adds nothing.
  if (!Number.isFinite(step) || step <= 0 || !Number.isFinite(max - min) || max <= min) return;

  const travel = el.getBoundingClientRect()[axis] * (span?.portion ?? 1);
  if (travel === 0) return;

  const steps = (max - min) / step;
  if (steps <= travel * STEPS_PER_PIXEL_BUDGET) return;

  const px = Math.round(travel);
  const perPixel = steps / travel;
  devWarn(
    `<${component}> \`${prop}\`${span ? ` in the ${span.band} band` : ""} is ${n(step)} across ${n(min)}…${n(max)} — ` +
      `${n(Math.round(steps))} steps along ${n(px)}px of ` +
      `travel, so one pixel is ${n(Math.round(perPixel))} steps and a drag can only ever land on about ${n(px)} of them. ` +
      `The grid is still honoured (arrow keys and a typed readout hit every value); what it is not is reachable by pointer, ` +
      `and the readout prints numbers a drag cannot reproduce. Use a coarser \`${prop}\` (≈${n(niceStep((max - min) / travel))} here) ` +
      `with \`format\`, or \`stops\` if the stops are a named set.`
  );
}
