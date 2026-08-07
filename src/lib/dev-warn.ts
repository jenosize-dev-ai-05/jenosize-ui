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
