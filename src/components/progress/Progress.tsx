import * as React from "react";

import { cn } from "../../lib/cn";
import { FILL, type SemanticColor } from "../../lib/color";
import { devWarn, warnNeedsName, warnRange } from "../../lib/dev-warn";

/* -------------------------------------------------------------------------- */
/*  Progress — a determinate bar.                                             */
/*                                                                            */
/*  The library's first progress primitive. Ported for VALUES from Untitled    */
/*  UI's `progress-indicators` (MIT), re-expressed on our semantic tokens:     */
/*  the h-2 track, the four value positions, the 75ms linear fill, and the     */
/*  transform-not-width technique are theirs; every class here is ours.        */
/*                                                                            */
/*  Determinate ONLY. An indeterminate ("we don't know how long") bar is a     */
/*  different component with a different animation and a different a11y        */
/*  contract (no `aria-valuenow`) — it is not this one with `value` omitted,   */
/*  which is why `value` is required.                                         */
/* -------------------------------------------------------------------------- */

/**
 * Where the value reads, relative to the bar.
 *
 * `none` is a real member, not the absence of one: a bar inside a host that already states the
 * progress in words (a Toast title, a file row) must not repeat it, and that case needs a name.
 *
 * Named for the **value**, not for a "label": the printed `75%` is a readout of `aria-valuenow`,
 * while the bar's label is its accessible name (`aria-label` / `aria-labelledby`). Calling the
 * readout a label would give the library's one universal word — `label` is the visible name on
 * every other control here — to the one thing on this component that is not it.
 */
export type ProgressValuePosition = "none" | "right" | "bottom" | "top-floating" | "bottom-floating";

/** Track height. `sm` is for a bar nested in another component's card; `md` stands alone. */
export type ProgressSize = "sm" | "md";

export interface ProgressProps {
  /**
   * How far along, in `min`…`max` units. Required — a `Progress` with no value would be an
   * indeterminate bar, which is a different component (see the note above).
   */
  value: number;
  /** Low end of the scale. @default 0 */
  min?: number;
  /** High end of the scale. @default 100 */
  max?: number;
  /**
   * Renders a value ABOVE `max` instead of reporting it.
   *
   * Off (the default) a `value` past `max` is a caller mistake: the paint clamps to a full track and
   * `warnRange` names the number. That is the right answer for a task — an upload cannot be 120%
   * uploaded. But a quota, a budget, or a rate limit genuinely goes over, and there the overage IS
   * the information.
   *
   * On, and only once `value` exceeds `max`, the track's scale stretches so its right edge is the
   * value: the fill therefore paints full width and a hairline **notch** marks where `max` fell
   * (`max` at 100 with `value` at 120 puts it 83% along). The fill stays brand on both sides of the
   * notch — its position is the signal, and `color` is the caller's separate say.
   *
   * It also moves what the readout MEANS: `formatValue` (and the default `${percent}%`) receive
   * percent-of-`max`, which may now exceed 100, because "120%" is the whole point of the call. The
   * floating bubble keeps tracking the fill's edge, not that number.
   *
   * The fill does NOT change colour past the notch — its position is the signal. `color` is a
   * separate, caller-declared axis (an over-quota bar may well be `error`, but that is the caller
   * saying so, not the overage deriving it).
   *
   * A boolean rather than a union: it is an independent switch (setting it alongside any other prop
   * is meaningful) and it carries no settings of its own — the extended scale is derived from
   * `value`, so there is no ceiling to declare.
   *
   * @default false
   */
  overage?: boolean;
  /** Where the value reads. @default "none" */
  valuePosition?: ProgressValuePosition;
  /**
   * Turns the numbers into the value's text — a function of DATA → STRING, the same category
   * `Table`'s `cell` occupies. Receives the raw `value` and the derived `percent` so a caller can
   * show either (`(v) => \`${v} of 12 files\``, or the default `${percent}%`).
   *
   * `percent` is bounded 0–100 — it follows the PAINT, so `value={150}` reads "100%" — unless
   * `overage` is set, which is exactly the case where the number past 100 is the point.
   *
   * Verb-first (`formatValue`, like `createLabel`/`renderChip`) rather than a bare `format`, which
   * in this library already means two other, non-substitutable things: a pattern string
   * (`DateInput.format`) and an options bag (`NumberInput.format`).
   *
   * Independent of `valuePosition` — with `valuePosition="none"` this still customizes what is
   * ANNOUNCED, because supplying it also sets `aria-valuetext`: a custom string is information
   * `aria-valuenow` cannot carry, whereas a bare percentage is already implied by
   * `valuenow`/`valuemin`/`valuemax`.
   *
   * @default (_, percent) => `${Math.round(percent)}%`
   */
  formatValue?: (value: number, percent: number) => string;
  /** @default "md" */
  size?: ProgressSize;
  /**
   * The fill's tone, on the library's shared 6-tone axis — the same `color` prop `Button`, `Badge`
   * and `Indicator` take, so a bar reads the way everything else with a colour does.
   *
   * It is the CALLER's statement, never derived. A bar cannot know whether 90% is nearly done or
   * nearly out: 90% of a file uploaded is `brand`, 90% of a storage quota is `warning`, and only the
   * caller knows which one this is. `overage` does not change it either (see that prop).
   *
   * The value is drawn from `lib/color.ts`'s `FILL`, the table for a solid fill with nothing printed
   * on it — so a bar and a Toast countdown of the same tone are the same colour, and neither owes a
   * text-contrast pair.
   *
   * @default "brand"
   */
  color?: SemanticColor;
  /**
   * The bar's accessible name. A `role="progressbar"` with no name announces as a bare number, so
   * one of this or `aria-labelledby` is required (dev-warned, per `warnNeedsName`).
   */
  "aria-label"?: string;
  /** Names the bar from existing copy — the id of the heading/label that already says what this is. */
  "aria-labelledby"?: string;
  /** Layout/spacing only, merged via `cn()`. Never restyles the track or the fill. */
  className?: string;
}

/* -------------------------------------------------------------------------- */
/*  Styling                                                                   */
/* -------------------------------------------------------------------------- */

// `overflow-hidden` is what clips the translated fill — without it the bar's own
// off-track portion paints over whatever sits to its left. `relative` is what the overage notch
// positions against; it also keeps that notch inside the pill clip (see NOTCH).
const TRACK = "relative w-full overflow-hidden rounded-full bg-tertiary";
const TRACK_SIZE: Record<ProgressSize, string> = { sm: "h-1.5", md: "h-2" };

// Transform, NOT width: width animates layout on every frame, transform composites.
// `transition-transform` rather than a blanket `transition` on purpose — a transition on
// `background-color` makes `getComputedStyle` hand back the PREVIOUS fill mid-flight, which is a
// trap the contrast tooling in this repo has already been bitten by.
//
// The COLOUR comes from `lib/color.ts`'s `FILL` — the shared table for a solid status fill with
// nothing printed on it, which is exactly what a bar is. Same table Toast's countdown bar reads, and
// the reason `info` is the -500 seal blue here rather than `SOLID`'s label-safe -600: no text sits on
// top, so there is no contrast pair to satisfy.
const FILL_BASE = "size-full rounded-full transition-transform duration-75 ease-linear";

// The `overage` mark: a 4px cut through the fill at `max` — a gap punched down to the page level, not
// a third colour. `w-1` and not the `w-0.5` hairline it started as, which read as a rendering artefact
// rather than a mark at a glance; 4px is also the next step the scale offers, and nothing in
// `src/components` spells an arbitrary `w-[3px]`.
//
// `bg-primary` and NOT the track's own `bg-tertiary`, which is what "the track showing through" would
// literally mean, because that pairing FAILS WCAG 1.4.11 in dark: gray-800 against brand-600 is
// 2.96:1 where a non-text indicator owes 3:1. `bg-primary` clears both themes (4.96 light · 3.80 dark) and
// is the same mark either way. Measured, not eyeballed — see docs/components/progress.md.
//
// `left` transitions on the same 75ms/linear curve as the fill because the two motions are one:
// past `max` the fill's transform stops changing (it is already full), so every further step of the
// value moves the notch alone. Property-scoped for the same reason FILL is — a blanket `transition`
// would cover `background-color` and make `getComputedStyle` hand back the previous fill mid-flight.
//
// Deliberately NOT clamped away from the ends: a 1% overage really does put the mark inside the
// track's rounded cap, where the pill clip trims it to a nick. That is the honest render.
const NOTCH = "absolute inset-y-0 w-1 -translate-x-1/2 bg-primary transition-[left] duration-75 ease-linear";

const VALUE_TEXT = "shrink-0 text-sm font-medium text-tertiary tabular-nums";

// The floating bubble is a FLOATING surface, so it takes the overlay recipe
// (`ring-secondary_alt` + `shadow-lg`, per the note in `src/lib/surface.ts`) — not the
// in-flow card one, which would read flat against the page it hovers over.
const BUBBLE = "absolute rounded-[10px] bg-primary_alt px-3 py-2 shadow-lg ring-1 ring-secondary_alt ring-inset";
const BUBBLE_TEXT = "text-xs font-semibold text-tertiary tabular-nums";

/** Per-position wrapper + bubble offset. One row per member — every derived class lives here. */
const POSITION: Record<Exclude<ProgressValuePosition, "none">, { wrap: string; bubble?: string }> = {
  right: { wrap: "flex items-center gap-3" },
  bottom: { wrap: "flex flex-col items-end gap-2" },
  "top-floating": { wrap: "relative flex flex-col items-end gap-2", bubble: "-top-2 -translate-x-1/2 -translate-y-full" },
  "bottom-floating": { wrap: "relative flex flex-col items-end gap-2", bubble: "-bottom-2 -translate-x-1/2 translate-y-full" },
};

const DEFAULT_FORMAT_VALUE = (_value: number, percent: number) => `${Math.round(percent)}%`;

/* -------------------------------------------------------------------------- */

export function Progress(props: ProgressProps) {
  const {
    value,
    min = 0,
    max = 100,
    overage = false,
    valuePosition = "none",
    formatValue,
    size = "md",
    color = "brand",
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    className,
  } = props;

  warnNeedsName("Progress", Boolean(ariaLabel || ariaLabelledBy), "`aria-label` or `aria-labelledby`");
  // `overage` lifts the ceiling, not the floor: past `max` is the state it exists to render, while
  // below `min` stays a mistake in either mode (and so does a non-finite value).
  warnRange("Progress", "value", value, min, overage ? null : max);
  // A degenerate scale has no percentage at all — `(v - min) / (max - min)` divides by zero at
  // `min === max` and runs BACKWARDS when `min > max`, so a bar would fill right-to-left with no
  // error anywhere. Reported rather than swapped: swapping would honour a call nobody meant to make.
  if (max <= min) devWarn(`<Progress> \`max\` (${max}) must be greater than \`min\` (${min}).`);

  const span = max - min;
  // Percent of `max`. May exceed 100 — that is the input to both branches below, not a result.
  const rawPercent = span > 0 ? ((value - min) * 100) / span : 0;
  // The finite check is load-bearing, not defensive: `value={Infinity}` yields an infinite
  // `rawPercent`, and `10_000 / Infinity` would park the notch at the LEFT edge — a bar reading as
  // "0% was full" instead of the reported bad value.
  const overflowing = overage && Number.isFinite(rawPercent) && rawPercent > 100;

  // What the fill PAINTS — and the one number the notch and the floating bubble are placed against.
  // Clamped, which is what keeps an out-of-range fill inside the clip while the warning above reports
  // it (a clamp on its own would hide the mistake). It needs no `overage` branch: past `max` the
  // scale's right edge IS the value, and "full" is what this already returns for anything over 100.
  const paintPercent = Math.min(100, Math.max(0, rawPercent));
  // What the readout SAYS. Percent-of-`max`, so under overage it passes 100 — the paint number is
  // pinned at 100 there and would print "100%" for a bar that is 20% over.
  const readoutPercent = overflowing ? rawPercent : paintPercent;
  // Where `max` lands once the scale runs `min`…`value`: (max - min) / (value - min) = 100 / raw.
  const notchPercent = overflowing ? 10_000 / rawPercent : null;

  const text = (formatValue ?? DEFAULT_FORMAT_VALUE)(value, readoutPercent);

  const track = (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      // Only when the caller wrote the string: a bare "75%" is already what
      // valuenow/valuemin/valuemax say, and duplicating it just makes the announcement longer.
      // While overflowing it is NOT already implied — `valuemax` deliberately still reports what
      // "full" is, so the trio reads 120-of-100 and nothing should have to derive a percentage from
      // it. The string carries the answer instead.
      aria-valuetext={formatValue || overflowing ? text : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn(TRACK, TRACK_SIZE[size], valuePosition === "none" && className)}
    >
      <div className={cn(FILL_BASE, FILL[color])} style={{ transform: `translateX(-${100 - paintPercent}%)` }} />
      {notchPercent !== null && <div aria-hidden className={NOTCH} style={{ left: `${notchPercent}%` }} />}
    </div>
  );

  if (valuePosition === "none") return track;

  const position = POSITION[valuePosition];
  const floating = position.bubble;

  return (
    <div className={cn(position.wrap, className)}>
      {track}
      {/* The bubble takes the PAINT percent: it points at the fill's leading edge, so at 120% it sits
          at the track's end — `percent` would send it 20% of a track-width past it. */}
      {floating ? (
        <div className={cn(BUBBLE, floating)} style={{ left: `${paintPercent}%` }}>
          <div className={BUBBLE_TEXT}>{text}</div>
        </div>
      ) : (
        <span className={VALUE_TEXT}>{text}</span>
      )}
    </div>
  );
}
