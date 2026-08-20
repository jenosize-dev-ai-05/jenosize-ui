import { useDirection } from "@base-ui/react/direction-provider";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnNeedsName, warnNonNegativeInt, warnPositiveNumber, warnStepFinerThanTrack } from "../../lib/dev-warn";
import { IntrinsicWidth, INTRINSIC_CELL, INTRINSIC_STACK } from "../../lib/intrinsic-width";
import { useLabels } from "../../lib/labels";
import { FieldFrame, useFieldValidity } from "../field/field";

import { SLIDER_LABELS, type SliderLabels } from "./labels";

/* -------------------------------------------------------------------------- */
/*  Slider — a value on a track, on Base UI's Slider primitive.               */
/*                                                                            */
/*  Ported for VALUES from Untitled UI's `slider` (MIT): the 3:1 thumb-to-rail */
/*  ratio, the inset-ring thumb that INVERTS across the themes, and treating   */
/*  a range as the same code path as a single thumb are theirs. Every class    */
/*  here is ours, on our semantic roles.                                       */
/*                                                                            */
/*  Three modes, and the type is a union because they share the chrome and     */
/*  nothing else: a NUMERIC scale (`min`/`max`/`step`, optional `marks`, an    */
/*  optionally editable readout), an ORDINAL one (`stops`) — "pick one from a  */
/*  closed set", which is what RadioGroup does, drawn as a track — and an      */
/*  ANCHORED one (`anchors`), an UNEVEN numeric scale whose bands are equal on */
/*  the track and unequal in value, continuous inside each band. An ordinal    */
/*  stop can be UNBOUNDED (`500+`), which a numeric `max` cannot say.          */
/* -------------------------------------------------------------------------- */

/** Rail thickness and thumb diameter, on the reference's own 3:1 ratio at every step. */
export type SliderSize = "sm" | "md" | "lg";

/**
 * Where the value reads, relative to the track.
 *
 * `none` is a real member, not the absence of one: a slider whose value is already stated beside it
 * (a settings row, a filter chip) must not repeat it, and that case needs a name.
 *
 * Named for the **value**, not for a "label": the printed `62%` is a readout of `aria-valuenow`,
 * while `label` is this component's visible field name on the `FieldFrame` — the same word every
 * other control here uses. `Progress` already shipped `valuePosition` for exactly this readout.
 */
export type SliderValuePosition = "none" | "bottom" | "top-floating";

/**
 * What the band under the track shows at each of its positions.
 *
 * The band has ONE slot per position and until now it had one occupant: a label where the position
 * carried one, a bare notch where it did not. `both` is what lifts that — a tick AND its label, the
 * ruler under a pricing ladder — and once the two can coexist, "notches only" needs a name of its
 * own rather than being the unspellable state between two booleans (AGENTS §4).
 *
 * `labels` is the default and is byte-identical to what shipped before this prop existed.
 *
 * `ticks` is the only way ORDINAL mode can draw a bare ruler: a {@link SliderStop}'s `label` is
 * required, so unlike a {@link SliderMark} it can never omit its way to a notch.
 */
export type SliderBand = "labels" | "ticks" | "both";

/** Which way the track runs. */
export type SliderOrientation = "horizontal" | "vertical";

/** What triggered a change. Base UI's own reason vocabulary, re-exposed unchanged. */
export type SliderChangeReason = "input-change" | "track-press" | "drag" | "keyboard" | "none";

/** Is a change a DISCRETE step (a keypress, a typed value) rather than a continuous one (a pointer)?
 *  Read by `skipDisabled` — see the reasoning there. */
const isDiscrete = (reason: SliderChangeReason) => reason === "keyboard" || reason === "input-change";

/** Second argument to {@link SliderNumericMode.onValueChange}. */
export interface SliderChangeDetails {
  /** What triggered it. Read it to skip a network call while `reason === "drag"`. */
  reason: SliderChangeReason;
  /** Which thumb moved. `0` on a single-thumb slider. */
  activeThumbIndex: number;
}

/** Second argument to {@link SliderNumericMode.onValueCommitted}. Carries no thumb index —
 *  a commit is a release, and Base UI's commit event does not report which thumb it belonged to. */
export interface SliderCommitDetails {
  /** What triggered it. */
  reason: SliderChangeReason;
}

/** A tick on the NUMERIC scale. `label` absent ⇒ a bare tick, no text. */
export interface SliderMark {
  /** Where it sits, in `min`…`max` units. A value outside that range is reported and skipped. */
  value: number;
  /** Optional text under the tick. Omit for an unlabelled notch. */
  label?: React.ReactNode;
}

/** What an ordinal stop's value may be. */
export type SliderStopValue = string | number;

/**
 * One stop on an ORDINAL slider.
 *
 * Deliberately does NOT extend `Option` from `src/components/field/options.ts`: that base constrains
 * `value` to a `string`, and a tier slider's stops are NUMBERS with one unbounded member
 * (`150, 300, 400, 500, "unlimited"`) — the very shape that makes this mode worth having. So the
 * identity is re-declared here over `string | number` rather than widened there, where it would
 * loosen five other controls' value checks.
 */
export interface SliderStop<T extends SliderStopValue = SliderStopValue> {
  /** The value emitted when this stop is selected. */
  value: T;
  /** The stop's text, shown in the band under the track and in the readout. */
  label: string;
  /**
   * Marks the stop unreachable and dims its label.
   *
   * Base UI cannot skip a stop, so this is enforced on the way in: a move that lands here is
   * redirected to the nearest enabled stop in the direction of travel, which is what makes the thumb
   * step OVER it under both drag and arrow keys rather than resting on a value the caller refused.
   * @default false
   */
  disabled?: boolean;
}

/** Everything both modes share — the chrome, and the whole `FieldFrame` contract (AGENTS §6). */
export interface SliderBaseProps {
  /** Rail thickness / thumb diameter. @default "md" */
  size?: SliderSize;
  /** Which way the track runs. A vertical slider takes its height from `className` (`h-64`). @default "horizontal" */
  orientation?: SliderOrientation;
  /** Where the value reads, relative to the track. @default "none" */
  valuePosition?: SliderValuePosition;
  /**
   * What the band under the track shows — labels (the default), notches only, or both.
   *
   * Applies to whichever channel feeds the band in this mode: `stops`, `anchors`, or numeric
   * `marks`. With no band at all — numeric mode without `marks` — there is nothing to show and
   * anything but `"labels"` warns.
   *
   * At `"both"` the notch of an END position sits under the CENTRE OF ITS OWN LABEL rather than at
   * the exact 0 % / 100 %, because the first and last label stay flush so the band never overflows
   * the track. Every interior notch is on its true percentage.
   *
   * @default "labels"
   */
  band?: SliderBand;
  /** Override the component's own copy — the two range-thumb names and the editable input's. */
  labels?: SliderLabels;
  /** Identifies the field when a form is submitted. */
  name?: string;
  /** Identifies the form that owns the slider's inputs — for a slider rendered outside it. */
  form?: string;
  /** Accessible name, for a slider with no visible `label`. */
  "aria-label"?: string;
  /** Accessible name by reference, for a slider named by an element elsewhere. */
  "aria-labelledby"?: string;

  /* ── The shared FieldFrame contract. Every Field control ships all of it (AGENTS §6). ── */
  /** Visible label above the track. */
  label?: React.ReactNode;
  /** Help-circle tooltip after the label (its title line). */
  tooltip?: string;
  /** Secondary line under {@link tooltip}. */
  tooltipDescription?: string;
  /** Helper text under the control; hidden while an error shows. */
  hint?: React.ReactNode;
  /** Append a required `*` after the label. @default false */
  required?: boolean;
  /** Keep `required` semantics without the visible `*`. @default false */
  hideRequiredIndicator?: boolean;
  /** Error styling + `aria-invalid`. A non-empty {@link error} implies it. @default false */
  invalid?: boolean;
  /** Error message under the control. Non-empty ⇒ `invalid`. */
  error?: string;
  /** Dims the control and blocks every interaction. @default false */
  disabled?: boolean;
  /** Whether the field column takes `w-full`. Bound a slider with a width in `className`. @default true */
  fullWidth?: boolean;
  /** Layout/spacing only, merged via `cn()` onto the field column. */
  className?: string;
}

/** The numeric branch: a continuous scale. */
export interface SliderNumericMode<V extends number | readonly number[] = number> {
  stops?: never;
  anchors?: never;
  /** Controlled value. An array renders one thumb per member (a range). */
  value?: V;
  /** Uncontrolled initial value. An array renders a range. */
  defaultValue?: V;
  /** Fired on every move. Emits the shape it was given — a number for one thumb, an array for a range. */
  onValueChange?: (value: V extends number ? number : readonly number[], details: SliderChangeDetails) => void;
  /** Fired once when a move is released, not per drag frame. */
  onValueCommitted?: (value: V extends number ? number : readonly number[], details: SliderCommitDetails) => void;
  /** Low end of the scale. @default 0 */
  min?: number;
  /** High end of the scale. @default 100 */
  max?: number;
  /**
   * Snap granularity, from `min`. @default 1
   *
   * Non-positive dev-warns — and so does a grid the track cannot address: `max={1_000_000} step={1}`
   * is a million steps along ~450px of travel, which snaps correctly and still prints readout values a
   * drag can never produce again. Measured against the rendered control, because the same scale is fine
   * on a wide track and absurd in a toolbar cell.
   */
  step?: number;
  /** Distance moved by PageUp/PageDown and Shift+Arrow. @default 10 */
  largeStep?: number;
  /** Minimum number of STEPS a range's thumbs must keep between them. @default 0 */
  minStepsBetweenValues?: number;
  /**
   * Turns a value into its readout text — a function of DATA → STRING, the same category
   * `Table`'s `cell` and `Progress`'s `formatValue` occupy. Feeds the readout, the `marks="ends"`
   * labels AND `aria-valuetext`, so what is shown and what is announced cannot disagree.
   *
   * **ONE prop, not a function beside an `Intl` options bag.** It shipped briefly as both, with the
   * function winning — i.e. a documented priority chain between two props answering one question,
   * which AGENTS §4 says to collapse. That chain also hid a real defect: the bag was forwarded to
   * Base UI (which derives `aria-valuetext` from it) while the function was not, so the MORE
   * expressive of the two silently desynced the visible readout from the announcement — measured at
   * `aria-valuetext: null` against a visible `7 seats`.
   *
   * **What that costs, accepted deliberately:** an `Intl` options bag is locale-aware for free, and
   * a hand-written function is not — so a currency scale writes the `Intl.NumberFormat` call itself
   * rather than declaring `{ style: "currency" }`. The DEFAULT readout is still locale-aware (see
   * `readoutOf`), so this is only paid by callers who override it.
   *
   * **It is not in `SliderStopsMode` at all** — an ordinal stop's `label` IS its text, and no
   * `(value: number) => string` could produce `"500+"` anyway.
   */
  format?: (value: number) => string;
  /** Ticks under the track. `"ends"` is the shorthand for the `min`/`max` pair. */
  marks?: readonly SliderMark[] | "ends";
  /** Makes the floating bubble a real input. Needs `valuePosition="top-floating"`. @default false */
  editable?: boolean;
}

/**
 * One boundary on an UNEVEN numeric scale — see {@link SliderAnchorsMode}.
 *
 * `label` absent ⇒ a bare notch, exactly as {@link SliderMark} behaves: in this mode the anchors ARE
 * the band, so an unlabelled boundary still has to be visible.
 */
export interface SliderAnchor {
  /** Where the boundary sits, in the caller's own units. Ascending — the FIRST anchor is the
   *  scale's minimum and the LAST is its maximum, which is why this mode has no `min`/`max`. */
  value: number;
  /** Text under the boundary. Omit for an unlabelled notch. */
  label?: React.ReactNode;
  /**
   * The value grid from THIS anchor to the next — "from here, step by X". Falls back to the
   * top-level `step`.
   *
   * A step at least as wide as its own band makes that band offer only its two boundaries, which is
   * how a snapped cap is written: `{ value: 500, label: "500 Users", step: 500 }` over a 500…1000
   * band reaches 500 and 1000 and nothing between. Meaningless on the LAST anchor — no band starts
   * there — and reported.
   */
  step?: number;
}

/**
 * The anchored branch: a numeric scale whose bands are EQUAL on the track and UNEQUAL in value.
 *
 * Six anchors draw five bands of 20% each, so `0…150` and `300…400` occupy the same width while
 * holding 150 and 100 steps of 1. **The value grid stays uniform in the DOMAIN** — a step is a step
 * wherever the thumb is — and only the mapping to pixels is piecewise, which is why `snapToStep`,
 * `format` and the editable readout all work here unchanged.
 *
 * **The list answers `min`, `max` and `marks`**, so all three are `never` and this mode adds exactly
 * ONE prop to the numeric surface rather than four.
 */
export interface SliderAnchorsMode<V extends number | readonly number[] = number> {
  /** The boundaries, ascending. At least two, because one point is not a scale — the type says so
   *  rather than leaving it to a warning (the `AtLeastOne` precedent in `src/lib/at-least-one.ts`). */
  anchors: readonly [SliderAnchor, SliderAnchor, ...SliderAnchor[]];
  stops?: never;
  /** Controlled value, in the caller's own units. An array renders a range. */
  value?: V;
  /** Uncontrolled initial value. An array renders a range. */
  defaultValue?: V;
  /** Fired on every move, with the value snapped onto its band's grid. */
  onValueChange?: (value: V extends number ? number : readonly number[], details: SliderChangeDetails) => void;
  /** Fired once when a move is released — and once per keypress, because this mode drives its own
   *  keyboard (see the handler on the thumb). */
  onValueCommitted?: (value: V extends number ? number : readonly number[], details: SliderCommitDetails) => void;
  /* The list already answers all three: the first anchor IS the minimum, the last IS the maximum,
     and the anchors ARE the band under the track (one slot, one occupant). */
  min?: never;
  max?: never;
  marks?: never;
  /* Base UI enforces this as `step * minStepsBetweenValues` in the INTERNAL band units this mode
     runs on, so ONE declared gap would be a DIFFERENT value gap in every band. Enforcing it in the
     caller's units is a real feature and not this one; the type says so rather than accepting a prop
     that would quietly mean something else per band. */
  minStepsBetweenValues?: never;
  /** The value grid inside any band that declares none of its own. @default 1 */
  step?: number;
  /** Distance moved by PageUp/PageDown and Shift+Arrow, in the caller's units — never less than one
   *  step of the band it is moving through. @default 10 */
  largeStep?: number;
  /** Turns a value into its readout text. Same prop, same contract, as the numeric branch. */
  format?: (value: number) => string;
  /** Makes the floating bubble a real input. Needs `valuePosition="top-floating"`. @default false */
  editable?: boolean;
}

/**
 * The ordinal branch: a closed set of stops, drawn as equal segments.
 *
 * **Generic in the OPTION, not in the stop value** — and that is load-bearing rather than a style
 * choice. Every other list control here threads `V extends string`, where TypeScript happily unions
 * the inference candidates from a literal `stops` array. This one's stops span `string | number`
 * on purpose (`150, 300, "unlimited"`), and across a MIXED candidate set inference collapses to the
 * FIRST one — measured: `stops={TIERS}` was inferred as `SliderStop<150>`, so the second stop
 * failed to assign to its own list. Inferring the option type and reading `O["value"]` back off it
 * keeps the whole union, negative cases included.
 */
export interface SliderStopsMode<O extends SliderStop = SliderStop> {
  /**
   * The stops, in order. The track becomes an INDEX slider (`min: 0`, `max: stops.length - 1`,
   * `step: 1`) and the emitted value is `stops[i].value`.
   *
   * **Named `stops`, not `options`** — the one place this library departs from AGENTS §11's
   * "every value list is `options`", and only because the component now carries a SECOND
   * list-shaped prop: `stops` is the closed set the thumb may rest on, `anchors` is where the axis
   * is pinned. A generic name beside a specific one tells a reader nothing.
   */
  stops: readonly O[];
  /** Controlled value — **checked against `stops`**. An array renders a range. */
  value?: NoInfer<O["value"]> | readonly NoInfer<O["value"]>[];
  /** Uncontrolled initial value — checked against `stops` exactly like {@link value}. */
  defaultValue?: NoInfer<O["value"]> | readonly NoInfer<O["value"]>[];
  /** Fired on every move, with the stop's own `value`. */
  onValueChange?: (value: O["value"] | readonly O["value"][], details: SliderChangeDetails) => void;
  /** Fired once when a move is released. */
  onValueCommitted?: (value: O["value"] | readonly O["value"][], details: SliderCommitDetails) => void;
  /* Every numeric knob is dead here — the scale IS the stop list — so the type says so rather
   * than accepting a prop nothing reads (AGENTS §11, "exclusive, not additive"). */
  anchors?: never;
  min?: never;
  max?: never;
  step?: never;
  largeStep?: never;
  minStepsBetweenValues?: never;
  format?: never;
  marks?: never;
  editable?: never;
}

export type SliderProps<O extends SliderStop = SliderStop, V extends number | readonly number[] = number> = SliderBaseProps &
  (SliderNumericMode<V> | SliderAnchorsMode<V> | SliderStopsMode<O>);

/** What the implementation reads. Every prop of all three branches, flat — see the overloads. */
type SliderAnyProps = SliderBaseProps &
  Partial<Omit<SliderNumericMode<number | readonly number[]>, "stops" | "anchors" | "value" | "defaultValue" | "onValueChange" | "onValueCommitted">> & {
    stops?: readonly SliderStop[];
    anchors?: readonly SliderAnchor[];
    value?: unknown;
    defaultValue?: unknown;
    onValueChange?: (value: never, details: SliderChangeDetails) => void;
    onValueCommitted?: (value: never, details: SliderCommitDetails) => void;
  };

/* ────────────────────────────────────────────────────────────── geometry tables */

/* The hit band is `h-6` at EVERY size, and that is load-bearing. `Slider.Control` is the press
 * target — a press anywhere inside it moves the nearest thumb — so the band, not the painted thumb,
 * is what a pointer has to hit. Holding it at 24px means shrinking the paint from `lg` to `sm` never
 * takes the operable target below the WCAG 2.5.8 24×24 minimum; a ladder that shrank the band with
 * the thumb would have made `sm` a 12px target.
 *
 * Disabled is `cursor-not-allowed opacity-50` because that is what `Switch` — the other
 * track-shaped control in this library — already does, and AGENTS §8 puts consistency inside the
 * library above inventing a fourth disabled recipe. */
const BAND: Record<SliderOrientation, string> = {
  horizontal: "relative flex h-6 w-full touch-none items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
  vertical: "relative flex h-full w-6 touch-none justify-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
};

/** Wraps the band and the mark band: a column when horizontal, a row when vertical. */
const ROOT: Record<SliderOrientation, string> = {
  horizontal: "flex w-full flex-col",
  vertical: "flex h-full min-h-48 flex-row items-stretch",
};

/**
 * Space the control RESERVES for a readout, because a readout has NO LAYOUT HEIGHT.
 *
 * Every readout is absolutely positioned off the TRACK so it can follow the thumb, which means it
 * contributes nothing to the control's box and overhangs whatever sits next to it. Both positions
 * needed this and both were found by looking rather than reasoning:
 *   · `top-floating` reaches exactly its own box above the hit band — a 24px bubble sitting ON the
 *     band's top edge (`top-0`), so 24px is the whole reservation. It used to be a 32px bubble at an
 *     8px offset, i.e. 40px, which landed on the field `label` 6px above it (visible only near
 *     `min`) and, once cleared, read as a tall empty strip between the label and the track: the band
 *     is `h-6` with a 6px rail centred in it, so an 8px offset is 17px of daylight above the RAIL,
 *     which is what the eye measures. Anchoring to the band edge makes that 9px.
 *   · `bottom` reaches ~26px below (a 6px offset plus a 20px line box) and landed on whatever
 *     followed. Two sliders stacked with a `gap-10` between them read as ~16px apart, and the second
 *     one's caption looked like it belonged to the first.
 *
 * `Progress` reserves neither, and is right not to: it is a bare bar whose demo rows add the gap
 * themselves. A slider is a Field control with a label above it and a hint/error below, so the
 * overhang lands on its own chrome.
 *
 * **A mark band cancels the reservation on its own side**, because the band IS a real element with
 * its own height and its own `markBandClear` offset — reserving as well would double the gap. Which
 * is why this takes `hasBand` rather than being a lookup table.
 */
function readoutClearance(orientation: SliderOrientation, valuePosition: SliderValuePosition, hasBand: boolean): string | false {
  if (valuePosition === "none") return false;
  // Vertical puts every readout on the cross axis, the same side the band takes.
  if (orientation === "vertical") return !hasBand && "pr-16";
  // A band always sits BELOW the track, so it can only ever cover the `bottom` readout.
  if (valuePosition === "top-floating") return "pt-6";
  return !hasBand && "pb-7";
}

/* `relative` is load-bearing: a VERTICAL `Slider.Indicator` is `position: absolute`, so the rail is
 * its containing block. Horizontally the indicator is `position: relative` and inherits the rail's
 * computed height, which is why the rail carries a real one at every step. */
const RAIL_BASE = "relative rounded-full bg-quaternary";
const RAIL: Record<SliderOrientation, Record<SliderSize, string>> = {
  horizontal: { sm: "h-1 w-full", md: "h-1.5 w-full", lg: "h-2 w-full" },
  vertical: { sm: "h-full w-1", md: "h-full w-1.5", lg: "h-full w-2" },
};

const FILL = "rounded-full bg-brand-solid";

/* 3:1 against the rail at every step — the one proportion worth lifting verbatim from the
 * reference. `lg` IS the reference (8px rail / 24px thumb); `md` is the smaller default.
 *
 * The ring stays `ring-2 ring-inset` at all three sizes — ONE table, not three. Tuning the ring per
 * step is the exact-fit fiddling that costs an edge at fractional DPR.
 *
 * Focus hangs off `has-[:focus-visible]` rather than the thumb's own `:focus-visible`, because the
 * focusable element is the visually-hidden `<input type="range">` Base UI nests INSIDE the thumb.
 * `data-focused` would also fire on a pointer press, i.e. a ring after every drag. */
const THUMB_BASE = cn(
  "rounded-full bg-slider-handle-bg shadow-md ring-2 ring-slider-handle-border ring-inset",
  "cursor-grab outline-focus-ring data-dragging:cursor-grabbing",
  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
  "data-disabled:cursor-not-allowed"
);
const THUMB: Record<SliderSize, string> = { sm: "size-3", md: "size-4.5", lg: "size-6" };

/* The floating bubble is a FLOATING surface, so it takes the overlay recipe — `ring-secondary_alt`
 * + `shadow-lg`, per the note in `src/lib/surface.ts`. Deliberately the SAME recipe as
 * `Progress`'s bubble (`Progress.tsx`): the library has one bubble, and the reference's own
 * (`rounded-lg bg-primary px-2 py-1.5 … shadow-lg ring-1 ring-secondary_alt`) is near-identical. */
const BUBBLE = "absolute rounded-lg bg-primary_alt px-2 py-1 shadow-lg ring-1 ring-secondary_alt ring-inset";
const BUBBLE_TEXT = "text-xs font-semibold text-tertiary tabular-nums";
/** The in-flow readout under the track — plain text, no surface. */
const PLAIN_TEXT = "absolute text-sm font-medium text-primary tabular-nums";

/** Per-position offset for the readout that FOLLOWS a thumb. Always centred on the thumb, even at
 *  the ends: it has to sit over the thumb, and the field column has no clip for it to be cut by. */
const READOUT_OFFSET: Record<SliderValuePosition, Record<SliderOrientation, string>> = {
  none: { horizontal: "", vertical: "" },
  bottom: { horizontal: "top-full mt-1.5 -translate-x-1/2", vertical: "left-full ml-3 translate-y-1/2" },
  "top-floating": { horizontal: "top-0 -translate-x-1/2 -translate-y-full", vertical: "left-full ml-3 translate-y-1/2" },
};

/* The band under the track that carries marks / option labels.
 *
 * Its main-axis size is CONSTANT within a `band` mode (see the note at the render) but grows for
 * `both`, which genuinely stacks two things where the other two modes stack one: the label reserves
 * 5px (`MARK_STACK`) ahead of its own 16px `text-xs` line, and `h-5`'s 4px of slack carries over.
 * 5 + 16 + 4 = 25. */
const MARK_BAND: Record<SliderOrientation, Record<"flat" | "stacked", string>> = {
  horizontal: { flat: "relative h-5 w-full", stacked: "relative h-6.25 w-full" },
  vertical: { flat: "relative ml-2 h-full w-max", stacked: "relative ml-2 h-full w-max" },
};

/* A readout that FOLLOWS the thumb is absolutely positioned off the track and can land exactly where
 * the band starts, so the band steps out of its way — but only where the two actually meet.
 *
 * Horizontally that is `bottom` alone (`top-floating` is above the track, and the band below it is
 * already clear). Measured, not guessed: the band sat 2px inside the `bottom` readout's line box —
 * control 24 + `mt-1.5` 6 + ~20px of text = 50, against a band top of 48. Vertically BOTH readouts
 * hang off `left-full`, which is the edge the band starts at, so both need the room. */
function markBandClear(orientation: SliderOrientation, valuePosition: SliderValuePosition): string | false {
  if (orientation === "vertical") return valuePosition !== "none" && "ml-16";
  return valuePosition === "bottom" && "mt-8";
}

const MARK_TEXT = "absolute text-xs whitespace-nowrap";

/* A tick is not a RULE (`src/lib/rule.ts` owns dividers, separators and connectors) — it is a scale
 * notch. At `band="labels"` it renders only where a mark has no label of its own to be the mark; at
 * `"ticks"` it IS the band; at `"both"` it sits above a label that has one.
 *
 * **A notch MIRRORS THE BAR.** It is `bg-quaternary` — the rail's own role, 2px on its thin axis —
 * because that is what a notch IS: the scale the bar is drawn on, marked. Reading as a second,
 * darker mark beside the thing it belongs to was the tell that it had the wrong role.
 *
 * _(The ROLE is what changed; the 2px is what shipped first and what it came back to, having been
 * tried at 1px in between — at the bar's own weight a hairline reads as an artefact of the rail
 * rather than as a mark on it. This REPLACES `fg-quaternary`, whose case was "a tick is a non-text FOREGROUND bar, and
 * the rail's own role vanished at 2px — in dark it was invisible against the page". The second half
 * is measurably false: against the page, `bg-quaternary` is 1.26 in light and **1.91 in dark**,
 * where `border-secondary` — the hairline edge this library draws EVERYWHERE — is 1.26 and 1.31. A
 * notch at the bar's own role is therefore no fainter than every other edge we ship, and in dark it
 * is stronger. `fg-quaternary` measured 2.58 / 2.53: not a contrast floor either, just heavier. No
 * WCAG minimum is in play — the whole band is `aria-hidden` and every mark's text is already in the
 * thumb's `aria-valuetext`, so a notch is decoration over information that is announced elsewhere.)_
 *
 * **Square ends, not `rounded-full`.** This one is now a PREFERENCE, and says so rather than keeping
 * a reason that has expired: it was forced at 1px, where a full radius clamps to 0.5px and both caps
 * become subpixel arcs the compositor washes out (an 8px notch reading as 6px with soft tips — the
 * same lesson the `dot` texture's 3px box records from the other side, `src/lib/rule.ts`). At 2px the
 * radius clamps to a legible 1px, so nothing is forced; square stays because a ruler mark reads as a
 * mark, and because it is the drawing that was reviewed. Restoring `rounded-full` is a one-word
 * change with no geometry behind it either way.
 *
 * ONE drawing, two anchors. The paint and the thin-axis geometry are shared so a notch cannot come
 * out 1px in one mode and 2px in another; only what it is positioned AGAINST differs. */
const MARK_TICK_PAINT: Record<SliderOrientation, string> = {
  horizontal: "h-2 w-0.5 bg-quaternary",
  vertical: "h-0.5 w-2 bg-quaternary",
};

/* How far a notch is pulled back TOWARD the bar, out of the band's own box.
 *
 * The band begins where `Slider.Control` ends, and the control is a constant 24px hit band with a
 * 4/6/8px rail centred in it — so the band's top edge is already 8–10px clear of the paint the notch
 * is marking, and a notch anchored there read as a detached second row rather than as the bar's own
 * scale. Pulling back 5px lands it ~4px under the rail at `md`.
 *
 * The overshoot paints inside the control's lower dead zone, which is empty at every size — but the
 * band is a LATER sibling, so it would take the press. `pointer-events-none` on the band is what
 * keeps `Slider.Control` the only press target; nothing in there is interactive. */
const MARK_TICK_PULL: Record<SliderOrientation, string> = { horizontal: "-top-1.25", vertical: "-left-1.25" };

/** A tick that is the slot's only occupant — placed along the track by its own percentage. */
const MARK_TICK: Record<SliderOrientation, string> = {
  horizontal: cn("absolute", MARK_TICK_PULL.horizontal, MARK_TICK_PAINT.horizontal),
  vertical: cn("absolute", MARK_TICK_PULL.vertical, MARK_TICK_PAINT.vertical),
};

/* A tick that SHARES its slot with a label, and is therefore a CHILD of that label rather than a
 * percent-positioned sibling. That is the whole trick, and it is what buys the decided behaviour
 * with no measurement: the label span is already `absolute`, so it is this tick's containing block
 * and `left-1/2` resolves against the LABEL's box.
 *   · an interior label is centred on its percentage ⇒ its tick lands on the true percentage;
 *   · an END label stays flush (`markAlign`) so the band never overflows the track ⇒ its tick shifts
 *     inward to that label's centre, which is the reading a flush label wants.
 * A sibling could not do it: the label's width is arbitrary text, unknown until layout. */
const MARK_TICK_INLINE: Record<SliderOrientation, string> = {
  horizontal: cn("absolute left-1/2 -translate-x-1/2", MARK_TICK_PULL.horizontal, MARK_TICK_PAINT.horizontal),
  vertical: cn("absolute top-1/2 -translate-y-1/2", MARK_TICK_PULL.vertical, MARK_TICK_PAINT.vertical),
};

/* What a label reserves for the tick stacked with it. Padding, not a `top-*` offset on the tick,
 * because an absolute child resolves its offsets against the PADDING box — so one value both makes
 * the room and gives `MARK_TICK_PULL` the same origin the standalone tick measures from, which is
 * what stops a mixed band drawing its labelled and unlabelled notches at two different heights.
 *
 * 5px, so the 2px of daylight between the notch and its text survives the pull: the notch now ends
 * 3px into the band instead of 8px. */
const MARK_STACK: Record<SliderOrientation, string> = { horizontal: "pt-1.25", vertical: "pl-1.25" };

/* ────────────────────────────────────────────────────────────── helpers */

/** `[min, max]` as a percentage of the scale. Degenerate scales collapse to 0 rather than divide by zero. */
function toPercent(value: number, min: number, max: number): number {
  if (max <= min || !Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, ((value - min) * 100) / (max - min)));
}

/** Cross-axis alignment for a STATIC mark, so the two ends never overflow the container.
 *  Percent-based rather than index-based: it makes no assumption about the list's order, and every
 *  real end (`marks="ends"`, an option list) lands on an exact 0 or 100. */
function markAlign(percent: number, orientation: SliderOrientation): string {
  if (orientation === "vertical") {
    if (percent <= 0) return "translate-y-0";
    return percent >= 100 ? "translate-y-full" : "translate-y-1/2";
  }
  if (percent <= 0) return "translate-x-0";
  return percent >= 100 ? "-translate-x-full" : "-translate-x-1/2";
}

/** Snap to the `step` grid measured from `min`, then shed the binary-float dust a 0.1 step leaves
 *  (`0.30000000000000004`). The decimal count comes from the step itself, so an integer step never
 *  pays for a `toFixed` round-trip it does not need. */
function snapToStep(value: number, min: number, step: number): number {
  if (!Number.isFinite(step) || step <= 0) return value;
  const stepped = min + Math.round((value - min) / step) * step;
  const decimals = (String(step).split(".", 2)[1] ?? "").length;
  return decimals === 0 ? stepped : Number(stepped.toFixed(Math.min(decimals + 2, 20)));
}

/* ──────────────────────────────────────────────── the anchored (uneven) scale */

/**
 * An `anchors` list, repaired and pre-resolved once.
 *
 * Base UI positions STRICTLY linearly (`(value - min) / (max - min)`, `utils/valueToPercent`), so an
 * uneven scale cannot be stated as a `min`/`max` pair at all. It is run on an INTERNAL axis of
 * `0…bands` instead — exactly as the ordinal mode is run on option INDICES — and translated at every
 * boundary. **One internal unit IS one band**, which is what makes every band the same width on the
 * track without measuring anything.
 */
interface AnchoredScale {
  /** Ascending boundaries. The first is the scale's minimum, the last its maximum. */
  points: readonly number[];
  /** The value grid inside band `i` (`points[i]` → `points[i + 1]`). One shorter than `points`. */
  steps: readonly number[];
  /** Text under each boundary, `undefined` for a bare notch. Same length as `points`. */
  labels: readonly React.ReactNode[];
  /** `points.length - 1` — the number of bands, and the internal axis's `max`. */
  bands: number;
  /** What Base UI is given as its `step`: a POINTER RESOLUTION in internal units, never a value
   *  grid. Every number it reports is snapped in the domain before anything reads it. */
  resolution: number;
}

/** Which band a DOMAIN value sits in. A value ON a boundary belongs to the band that STARTS there;
 *  the last band owns its upper end, so the maximum is not a band of its own. */
function bandAt(scale: AnchoredScale, value: number): number {
  const last = scale.bands - 1;
  for (let index = 0; index < last; index++) if (value < (scale.points[index + 1] ?? Infinity)) return index;
  return Math.max(0, last);
}

/** DOMAIN → the internal band axis. */
function anchoredToTrack(scale: AnchoredScale, value: number): number {
  const index = bandAt(scale, value);
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  if (hi <= lo) return index;
  return index + (Math.min(hi, Math.max(lo, value)) - lo) / (hi - lo);
}

/** The internal band axis → DOMAIN. */
function anchoredToDomain(scale: AnchoredScale, track: number): number {
  const clamped = Math.min(scale.bands, Math.max(0, track));
  const index = Math.min(scale.bands - 1, Math.floor(clamped));
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  return lo + (clamped - index) * (hi - lo);
}

/** Snap a DOMAIN value onto its own band's grid, measured from that band's lower boundary.
 *
 *  Also the float-dust launderer, and that job is not optional: a domain → track → domain round trip
 *  through two divisions lands `187` on `186.99999999999997`, which a caller's `format` would print
 *  in full. `snapToStep` already sheds it. */
function anchoredSnap(scale: AnchoredScale, value: number): number {
  const index = bandAt(scale, value);
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  const inside = Math.min(hi, Math.max(lo, value));
  return Math.min(hi, Math.max(lo, snapToStep(inside, lo, scale.steps[index] ?? 1)));
}

/**
 * One keyboard move, in DOMAIN units.
 *
 * **A boundary is always reachable**, and that is the whole rule: a move that would leave the
 * current band lands exactly ON that band's boundary first, and the next press enters the next band
 * on ITS grid. Without it a `largeStep` of 10 departing 499 would skip 500 — the value the scale
 * exists to name — and a crossing out of a 1-step band into a 500-step one would land on a value the
 * coarse band cannot hold, only to be snapped somewhere the reader did not ask for.
 */
function anchoredMove(scale: AnchoredScale, from: number, direction: 1 | -1, distance: number | null): number {
  const here = bandAt(scale, from);
  // Departing DOWNWARD off a band's lower boundary is a move through the band BELOW it, so that is
  // the grid this step is measured on.
  const index = direction === -1 && from <= (scale.points[here] ?? 0) ? Math.max(0, here - 1) : here;
  const lo = scale.points[index] ?? 0;
  const hi = scale.points[index + 1] ?? lo;
  const step = scale.steps[index] ?? 1;
  const moved = from + direction * Math.max(step, distance ?? step);
  return anchoredSnap(scale, direction === 1 ? Math.min(hi, moved) : Math.max(lo, moved));
}

/**
 * Put the focus RING back after a pointer-focused thumb is arrowed — the third thing a preempted
 * handler owes, and the one that is invisible until someone actually presses a key.
 *
 * The ring hangs off `has-[:focus-visible]` on the thumb (the focusable element is the hidden
 * `input[type=range]` inside it), and `:focus-visible` does not apply to an element focused by a
 * pointer. Base UI re-focuses it on the first keypress for exactly this reason; skipping its handler
 * skips that too, so a click-then-arrow left a moving thumb with no focus indicator at all — checked
 * against a numeric slider in the same page, which keeps its ring.
 *
 * Mirrored move for move: same guard (only when the ring is genuinely missing, so it runs at most
 * once per focus), same blur-then-focus, same `focusVisible` hint — the browser already infers it
 * inside a keydown, and the option is what covers the ones that do not.
 */
function restoreFocusVisible(input: HTMLInputElement): void {
  if (input.matches(":focus-visible")) return;
  input.blur();
  input.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
}

/** The eight keys Base UI's own thumb claims (`ALL_KEYS`, its `SliderThumb`). An anchored slider
 *  intercepts EVERY one of them, never a subset: whatever is not intercepted falls through to
 *  arithmetic measured in internal band units, where one press is a fraction of a step. */
const ANCHORED_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"]);

/** The subset Base UI stops from reaching an enclosing Composite — a Toolbar's own arrow navigation.
 *  PageUp/PageDown are deliberately not in its set. Preempting its handler means owing this too. */
const ANCHORED_COMPOSITE_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

/** Longest of a set of strings, as a `ch` floor. See {@link SliderReadout} for why. */
function longest(candidates: readonly string[]): number {
  let widest = 0;
  for (const candidate of candidates) widest = Math.max(widest, candidate.length);
  return widest;
}

/* ────────────────────────────────────────────────────────────── the readout */

interface SliderReadoutProps {
  text: string;
  /** The RAW number the editor seeds from — see {@link SliderReadout}. Ignored when not `editable`. */
  editSeed: number;
  percent: number;
  position: Exclude<SliderValuePosition, "none">;
  orientation: SliderOrientation;
  /** Numeric mode: a `ch` floor computed from the widest value the scale can print. */
  widthFloor: number;
  /** Options mode: every label the stop can display, measured exactly. */
  candidates: readonly string[] | null;
  editable: boolean;
  /** This thumb is the one the reader is on — focused, or mid-drag. Raises the readout's paint. */
  active: boolean;
  editLabel: string;
  onEditCommit: (raw: string) => void;
}

/**
 * One thumb's readout — plain text under the track, or the floating bubble above it.
 *
 * **Its width is FLOORED, and that is a fix rather than a polish.** An auto-width readout that grows
 * `9%` → `100%` mid-drag shifts under the pointer; `ColorSlider` documents that exact defect in its
 * own reference and fixes it the same way. The floor is the widest member of the set, not the
 * current value — the same reasoning as `src/lib/intrinsic-width.tsx`.
 *
 * Two mechanisms, because the two modes print different kinds of text. A numeric readout is
 * `tabular-nums`, where `1ch` IS a digit's advance, so formatting `min` and `max` and taking the
 * longer string gives an exact floor with no DOM work — two candidate strings is not a set worth
 * enumerating. An option LABEL is proportional prose (`"500 Users"`), where a character count is not
 * a width, so the closed set of labels goes through the hidden-grid layer that measures them.
 *
 * **The bubble is a SIBLING of the thumb, never a child.** The reference nests its `<Output>` inside
 * the thumb, which is fine for read-only text and wrong for an input: a pointerdown inside the thumb
 * starts a drag, and the thumb already owns a hidden `input[type=range]` that would fight a nested
 * text input for focus. As a sibling it is positioned by the same `%` the thumb is (Base UI's
 * `thumbAlignment` stays `"center"`), so no measuring, no refs, no ResizeObserver.
 */
function SliderReadout(props: SliderReadoutProps) {
  const { text, editSeed, percent, position, orientation, widthFloor, candidates, editable, active, editLabel, onEditCommit } = props;
  const [draft, setDraft] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const editing = draft !== null;

  React.useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  /* Two readouts on one track OVERLAP whenever the thumbs come close, and DOM order alone decides
     which one wins — so the reader's own bubble was painted UNDER its neighbour's for every value
     below it. The one being read (focused thumb, mid-drag thumb) or WRITTEN (the open editor) is the
     one that has to be legible, so it takes the stack. `editing` is the editable half of that: the
     editor steals focus FROM the thumb, so `active` goes false the moment the input opens. */
  const raised = active || editing ? "z-10" : undefined;
  const offset = READOUT_OFFSET[position][orientation];
  const anchor = orientation === "vertical" ? { bottom: `${percent}%` } : { left: `${percent}%` };
  const floor = candidates === null ? { minWidth: `${widthFloor}ch` } : undefined;

  const body =
    candidates === null ? (
      text
    ) : (
      /* The exact half: every label stacked into one grid cell, so the cell resolves to the widest
       member and the bubble stops resizing between stops. */
      <span className={INTRINSIC_STACK}>
        <span className={cn(INTRINSIC_CELL, "text-center")}>{text}</span>
        <IntrinsicWidth candidates={candidates} className="font-semibold" />
      </span>
    );

  if (position === "bottom") {
    /* No surface, so the element's box IS its content box — the floor can sit on it directly. */
    return (
      <span aria-hidden="true" className={cn(PLAIN_TEXT, offset, raised, "pointer-events-none")} style={{ ...anchor, ...floor }}>
        {body}
      </span>
    );
  }

  /* In the BUBBLE the floor sits on the CONTENT, never on the bubble's own box: the surface carries
     24px of horizontal padding, so a border-box `minWidth` floors the total and lets the text grow
     inside it — the mid-drag reflow the floor exists to stop. It is also the box the editor's input
     sizes, and the two have to be the same box or the bubble would change WIDTH on focus. */
  const bubbleBody = floor ? (
    <span className="block text-center" style={floor}>
      {body}
    </span>
  ) : (
    body
  );

  if (!editable) {
    return (
      <span aria-hidden="true" className={cn(BUBBLE, BUBBLE_TEXT, offset, raised, "pointer-events-none")} style={{ ...anchor }}>
        {bubbleBody}
      </span>
    );
  }

  /* `onPointerDown` stops here, so clicking into the bubble never reaches `Slider.Control` and
     never starts a drag or a track-press. */
  const stop = (event: React.PointerEvent) => event.stopPropagation();

  if (editing) {
    return (
      /* `BUBBLE_TEXT` and `flex` are both HEIGHT, not decoration. Without the text class the wrapper
         keeps the inherited 16px/24px font, and its line-box STRUT — not the 18px input — sets the
         height, so the bubble grew 26px → 32px the moment it took focus; without `flex` the input is
         an inline-block on the baseline and the strut's descender adds the same kind of gap. As a
         flex line there is no strut and no baseline: the box is exactly the input's 18px + `py-2`. */
      <span className={cn(BUBBLE, BUBBLE_TEXT, offset, raised, "flex items-center")} style={{ ...anchor }} onPointerDown={stop}>
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          aria-label={editLabel}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            onEditCommit(draft);
            setDraft(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onEditCommit(draft);
              setDraft(null);
            } else if (event.key === "Escape") {
              // Reverts: the draft is dropped without ever reaching `onEditCommit`.
              event.preventDefault();
              setDraft(null);
            }
          }}
          className={cn(BUBBLE_TEXT, "block bg-transparent text-center outline-none")}
          style={{ width: `${Math.max(widthFloor, draft.length)}ch` }}
        />
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-label={editLabel}
      onPointerDown={stop}
      // Focus opens the editor too, so Tab reaches it without a second key. The draft is the RAW
      // number, never the formatted `text`: seeding "$1,500" would make the reader delete a currency
      // mark and a grouping comma before typing a digit, which is the whole ergonomic case for
      // typing over dragging. The parse below still tolerates both, for a paste.
      onFocus={() => setDraft(String(editSeed))}
      className={cn(BUBBLE, BUBBLE_TEXT, offset, raised, "cursor-text outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2")}
      style={{ ...anchor }}
    >
      {bubbleBody}
    </button>
  );
}

/* ────────────────────────────────────────────────────────────── the component */

/**
 * A value on a track — flat, data-first, no exported parts.
 *
 * ```tsx
 * <Slider label="Opacity" defaultValue={60} valuePosition="top-floating" />
 *
 * <Slider
 *   label="Team size"
 *   stops={[
 *     { value: 150, label: "150 Users" },
 *     { value: "unlimited", label: "500+" },
 *   ]}
 *   defaultValue={150}
 * />
 *
 * <Slider
 *   label="Seats"
 *   step={1}
 *   anchors={[{ value: 0 }, { value: 150, label: "150 Users" }, { value: 500, label: "500+", step: 500 }]}
 *   defaultValue={186}
 * />
 * ```
 */
/* THREE OVERLOADS, not one signature taking `SliderProps`, and that is not cosmetic.
 *
 * A props type that IS a union blocks contextual typing of a callback inside it: measured, with the
 * single-signature form `onValueChange={(value) => …}` in ordinal mode reported
 * `TS7006: Parameter 'value' implicitly has an 'any' type` — the exclusivity guarantee bought with
 * `never` cost the callers their argument type. Split into one signature per mode, each of which is a
 * plain (non-union) props type, and both work: the stop union still reaches `value`/`defaultValue`,
 * and the callback parameter is typed. `SliderProps` stays exported as the union, because that is
 * still the honest description of the surface.
 *
 * `const O` is what keeps the stop union alive for an INLINE stops array. Without it a literal
 * `[{ value: "a" }, { value: "b" }]` widens to `{ value: string }` at the inference site, so a typo
 * in `value` type-checks — the check would only bite on an `as const` table. See
 * `SliderStopsMode`'s note for the other half of this (why the generic is the STOP, not its value).
 *
 * Numeric FIRST: `stops?: never` and `anchors?: never` on that branch are what make a call carrying
 * either one fall through to its own signature. */
export function Slider<V extends number | readonly number[] = number>(props: SliderBaseProps & SliderNumericMode<V>): React.JSX.Element;
export function Slider<V extends number | readonly number[] = number>(props: SliderBaseProps & SliderAnchorsMode<V>): React.JSX.Element;
export function Slider<const O extends SliderStop>(props: SliderBaseProps & SliderStopsMode<O>): React.JSX.Element;
export function Slider(props: SliderAnyProps): React.JSX.Element {
  const {
    size = "md",
    orientation = "horizontal",
    valuePosition = "none",
    band: bandMode = "labels",
    labels,
    name,
    form,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    className,
  } = props;

  const t = useLabels("slider", SLIDER_LABELS, labels);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const labelId = React.useId();

  const direction = useDirection();
  const stops = props.stops as readonly SliderStop<SliderStopValue>[] | undefined;
  const isOrdinal = stops !== undefined;
  const anchors = isOrdinal ? undefined : props.anchors;
  const hasAnchors = anchors !== undefined;

  /* The declared grid, in the CALLER's units. It is not what Base UI is given in anchored mode (see
     `resolution`), so the two are kept apart by name rather than by a comment at every use. */
  const declaredStep = isOrdinal ? 1 : (props.step ?? 1);
  const declaredLargeStep = isOrdinal ? 1 : (props.largeStep ?? 10);

  /* ── the anchored scale ──────────────────────────────────────────────────
   * Built once, repaired on the way in. A descending or duplicated anchor is DROPPED rather than
   * sorted: a zero-width band divides by zero and a descending one paints backwards, and sorting
   * would honour a call nobody meant to make (the same posture as the `max <= min` report below). */
  const scale = React.useMemo<AnchoredScale | null>(() => {
    if (anchors === undefined) return null;
    const points: number[] = [];
    const labels: React.ReactNode[] = [];
    const steps: number[] = [];
    for (const [index, anchor] of anchors.entries()) {
      warnPositiveNumber("Slider", `anchors[${index}].step`, anchor.step);
      if (!Number.isFinite(anchor.value)) {
        devWarn(`<Slider> \`anchors[${index}].value\` is not a finite number and is not drawn.`);
        continue;
      }
      const previous = points.at(-1);
      if (previous !== undefined && anchor.value <= previous) {
        devWarn(
          `<Slider> \`anchors[${index}]\` (${anchor.value}) is not above the anchor before it (${previous}) and is not drawn — ` +
            `a scale runs one way, and a band of zero or negative width has no position to give.`
        );
        continue;
      }
      points.push(anchor.value);
      labels.push(anchor.label);
      steps.push(anchor.step ?? declaredStep);
    }

    if (points.length < 2) {
      devWarn(`<Slider> \`anchors\` needs at least two usable boundaries — one point is not a scale.`);
      return null;
    }
    const bands = points.length - 1;
    if (anchors.at(-1)?.step !== undefined) {
      devWarn(`<Slider> the LAST \`anchors\` entry's \`step\` is ignored — no band starts there. A band's step is declared on the anchor that OPENS it.`);
    }

    /* Base UI's `step` is a POINTER RESOLUTION here, never a value grid: every number it reports is
       snapped in the domain before anything reads it, so this only has to be fine enough that the
       finest band's own grid is addressable. A quarter of the finest step is the margin. */
    let finest = 1;
    for (let index = 0; index < bands; index++) {
      const width = (points[index + 1] ?? 0) - (points[index] ?? 0);
      finest = Math.min(finest, 1, (steps[index] ?? 1) / width);
    }
    return { points, steps: steps.slice(0, bands), labels, bands, resolution: Math.max(finest / 4, 1e-6) };
  }, [anchors, declaredStep]);

  /* The ordinal mode IS an index slider and the anchored one IS a band-position slider — that is the
     whole mechanism in both, and it is why an unbounded ordinal stop (`500+`) can exist: it is
     expressible as a LABEL but never as a numeric `max`. Everything below runs on numbers either
     way, so range needs no special case. */
  const min = isOrdinal || scale ? 0 : (props.min ?? 0);
  const max = isOrdinal ? Math.max(0, stops.length - 1) : scale ? scale.bands : (props.max ?? 100);
  const step = isOrdinal ? 1 : (scale?.resolution ?? declaredStep);
  const largeStep = isOrdinal ? 1 : (scale?.resolution ?? declaredLargeStep);
  const minStepsBetweenValues = isOrdinal || hasAnchors ? 0 : (props.minStepsBetweenValues ?? 0);
  const format = isOrdinal ? undefined : props.format;
  const marks = isOrdinal || hasAnchors ? undefined : props.marks;
  const editableProp = isOrdinal ? false : (props.editable ?? false);

  warnNeedsName("Slider", Boolean(label || ariaLabel || ariaLabelledBy));
  warnPositiveNumber("Slider", "step", isOrdinal ? undefined : props.step);
  warnPositiveNumber("Slider", "largeStep", isOrdinal ? undefined : props.largeStep);
  warnNonNegativeInt("Slider", "minStepsBetweenValues", isOrdinal || hasAnchors ? undefined : props.minStepsBetweenValues);
  // A degenerate scale has no percentage at all: `(v - min) / (max - min)` divides by zero at
  // `min === max` and runs BACKWARDS when `min > max`, so the fill would paint right-to-left with no
  // error anywhere. Reported rather than swapped — swapping honours a call nobody meant to make.
  if (!isOrdinal && !hasAnchors && max <= min) devWarn(`<Slider> \`max\` (${max}) must be greater than \`min\` (${min}).`);
  // `band` decides what the band SHOWS; something else has to say where its positions are. Numeric
  // mode without `marks` has no band at all, so the prop would be absorbed in silence — the exact
  // case AGENTS §4 owes a warning for.
  if (bandMode !== "labels" && !isOrdinal && !hasAnchors && marks === undefined) {
    devWarn(`<Slider> \`band="${bandMode}"\` has no band to draw — a numeric scale needs \`marks\` to say where its positions are.`);
  }
  // `editable` only has a surface to live in when there IS a bubble. Reported and downgraded to
  // read-only rather than silently forcing one to appear, which would override a stated decision.
  if (editableProp && valuePosition !== "top-floating") {
    devWarn('<Slider> `editable` needs `valuePosition="top-floating"` — there is no bubble to type into. Rendering read-only.');
  }
  const editable = editableProp && valuePosition === "top-floating";

  /* ── is the grid reachable? ───────────────────────────────────────────────
   * `max={1_000_000} step={1}` type-checks, snaps correctly, and is a lie about the control: a
   * million steps along ~450px of travel puts ~2,200 of them in every pixel, so the readout prints
   * numbers a drag can no longer produce. The ratio is not knowable from the props — the same scale
   * is fine on a wide desktop track and absurd in a toolbar cell, and a vertical slider's travel is
   * its height — so the control element is measured after paint and the warning names a coarser
   * step. Reported, never acted on: coarsening the grid here would change every value emitted.
   * Once per props change and NOT per resize, deliberately: the mistake being reported lives in the
   * caller's `min`/`max`/`step`, so it does not need a `ResizeObserver` in every production slider to
   * catch the same declaration a second time at a narrower breakpoint.
   * Ordinal mode is exempt by construction (its step is 1 and its max is `stops.length - 1`). */
  const controlRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (isOrdinal) return;
    const axis = orientation === "vertical" ? "height" : "width";
    if (!scale) {
      warnStepFinerThanTrack("Slider", "step", controlRef.current, { min, max, step }, axis);
      return;
    }
    /* Per BAND, because a band's grid has to fit the BAND's travel: a 500-step tail inside a fifth
       of a 200px track is exactly the mistake this exists for, and measuring the whole control would
       divide that density by five and miss it. One message, for the tightest band only. */
    let worst = -1;
    let at = 0;
    for (let index = 0; index < scale.bands; index++) {
      const density = ((scale.points[index + 1] ?? 0) - (scale.points[index] ?? 0)) / (scale.steps[index] ?? 1);
      if (density > worst) {
        worst = density;
        at = index;
      }
    }
    const lo = scale.points[at] ?? 0;
    const hi = scale.points[at + 1] ?? lo;
    warnStepFinerThanTrack("Slider", "step", controlRef.current, { min: lo, max: hi, step: scale.steps[at] ?? 1 }, axis, {
      portion: 1 / scale.bands,
      band: `${lo}…${hi}`,
    });
  }, [isOrdinal, scale, min, max, step, orientation]);

  /* ── value ⇄ numbers ─────────────────────────────────────────────────────
   * Everything the track draws is a number. In the ordinal mode the numbers are INDICES and the
   * caller's own values ride alongside in `stops`; in the ANCHORED mode they are BAND POSITIONS,
   * one unit per band, and the caller's units are read back through `toDomainValue`. */
  const optionIndex = React.useCallback(
    (value: unknown) => {
      const at = stops?.findIndex((stop) => stop.value === value) ?? -1;
      return at === -1 ? 0 : at;
    },
    [stops]
  );

  /* DOMAIN ⇄ the numbers the track runs on, for the two NUMERIC modes. The identity in the plain
     one; ordinal keeps its own pair above, because its values are not numbers at all. Snapping on
     the way OUT is what launders the round-trip's float dust — see `anchoredSnap`. */
  const toTrackValue = React.useCallback((value: number) => (scale ? anchoredToTrack(scale, value) : value), [scale]);
  const toDomainValue = React.useCallback((track: number) => (scale ? anchoredSnap(scale, anchoredToDomain(scale, track)) : track), [scale]);

  const toNumbers = React.useCallback(
    (value: unknown): number[] | undefined => {
      if (value === undefined || value === null) return undefined;
      const list = Array.isArray(value) ? (value as unknown[]) : [value];
      return isOrdinal ? list.map(optionIndex) : list.map((v) => (typeof v === "number" ? toTrackValue(v) : min));
    },
    [isOrdinal, optionIndex, toTrackValue, min]
  );

  const controlledNumbers = toNumbers(props.value);
  const isControlled = props.value !== undefined;

  /* Seeded ONCE, which is what `defaultValue` means. A controlled slider never reads this. */
  const [uncontrolled, setUncontrolled] = React.useState<readonly number[]>(() => toNumbers(props.defaultValue) ?? [min]);
  /* Which thumb the reader is ON — focus or a press, whichever came first. It exists only to decide
     which of two OVERLAPPING readouts paints on top; nothing about the value depends on it, so a
     stale `null` is a cosmetic no-op rather than a bug. A press is tracked as well as focus because
     the two are not the same event on every platform (Safari does not focus a button on mousedown),
     and a drag with no focus would otherwise leave the moving bubble underneath the parked one. */
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const values = controlledNumbers ?? uncontrolled;
  const isRange = values.length > 1;

  /* The SHAPE to emit back. An array in ⇒ an array out, even a one-element one; a scalar in with two
     thumbs out (which only a controlled caller can produce) still emits an array. */
  const emitsArray = Array.isArray(props.value) || Array.isArray(props.defaultValue) || isRange;

  if (minStepsBetweenValues > 0 && isRange && max > min && (max - min) / step < minStepsBetweenValues * (values.length - 1)) {
    devWarn(
      `<Slider> \`minStepsBetweenValues\` (${minStepsBetweenValues}) needs more room than the scale has: ` +
        `${values.length} thumbs cannot keep that gap across ${(max - min) / step} steps.`
    );
  }

  const fromNumbers = React.useCallback(
    (numbers: readonly number[]) => {
      const out = isOrdinal
        ? numbers.map((index) => stops[Math.min(stops.length - 1, Math.max(0, Math.round(index)))]?.value)
        : numbers.map((track) => toDomainValue(track));
      return (emitsArray ? out : out[0]) as never;
    },
    [isOrdinal, stops, toDomainValue, emitsArray]
  );

  /** Honour a `disabled` stop. Base UI cannot skip one, so a move that lands there is corrected
   *  here — and HOW it is corrected depends on WHO asked, because a keypress and a pointer are not
   *  the same request:
   *
   *  - **discrete** (`keyboard`, and the bubble's `input-change`): a step is a request to MOVE, and
   *    the only information it carries is its direction — so the refused stop is stepped OVER, to
   *    the nearest enabled stop that way. `from` is the value the step departed from, which is what
   *    names the direction.
   *  - **continuous** (`drag` / `track-press`): the pointer NAMES the position, so there is nothing
   *    to skip — the value simply HOLDS until the pointer reaches an enabled stop.
   *
   *  That split is not a taste call, it is the bug: under a drag, `from` is a value THIS function
   *  just wrote, so reading a direction out of it closes a feedback loop. Three stops with the
   *  middle one refused, cursor dwelling over it — the correction sent the thumb to `c`, the next
   *  `pointermove` reported the same raw index, now `from` was `c` so the direction read backwards
   *  and it went to `a`, then `c`… one flip per pointermove, which is the flashing. Base UI's own
   *  equality bail cannot stop it: it compares the incoming raw index against the CORRECTED value
   *  we handed back, and those two never agree while the pointer sits on a refused stop. */
  const skipDisabled = React.useCallback(
    (index: number, from: number, discrete: boolean) => {
      if (!stops || !stops[index]?.disabled) return index;
      if (!discrete) return from;
      const forward = index >= from ? 1 : -1;
      for (let distance = 1; distance < stops.length; distance++) {
        const ahead = stops[index + forward * distance];
        if (ahead && !ahead.disabled) return index + forward * distance;
        const behind = stops[index - forward * distance];
        if (behind && !behind.disabled) return index - forward * distance;
      }
      return from;
    },
    [stops]
  );

  /** Every correction a raw track number owes before it becomes a value, per mode. */
  const correct = React.useCallback(
    (raw: readonly number[], discrete: boolean): number[] => {
      if (isOrdinal) return raw.map((index, at) => skipDisabled(index, values[at] ?? index, discrete));
      /* An anchored track reports a raw BAND POSITION, so it is snapped onto that band's own grid
         before anything reads it — which is also what keeps the thumb resting exactly where the
         readout says it is, rather than a fraction of a step away from it. */
      if (scale) return raw.map((track) => anchoredToTrack(scale, anchoredSnap(scale, anchoredToDomain(scale, track))));
      return [...raw];
    },
    [isOrdinal, scale, skipDisabled, values]
  );

  const onValueChange = props.onValueChange as ((value: never, details: SliderChangeDetails) => void) | undefined;
  const onValueCommitted = props.onValueCommitted as ((value: never, details: SliderCommitDetails) => void) | undefined;

  const apply = React.useCallback(
    (next: readonly number[], details: SliderChangeDetails) => {
      // A correction can land back on the value we already hold, and then there is no change to
      // report: a drag dwelling over a refused stop reports a fresh raw index on EVERY pointermove,
      // and Base UI's equality bail cannot see it (it compares against the corrected value it was
      // given, not the raw one it computed). Without this the caller gets one `onValueChange` per
      // pointermove carrying the value it already had, and every one of them re-renders — a new
      // array is never `===` the old one, so `setUncontrolled` cannot bail either.
      if (next.length === values.length && next.every((n, at) => n === values[at])) return;
      if (!isControlled) setUncontrolled(next);
      onValueChange?.(fromNumbers(next), details);
    },
    [isControlled, onValueChange, fromNumbers, values]
  );

  /* ── readout text ─────────────────────────────────────────────────────── */
  const readoutOf = React.useCallback(
    (value: number) => {
      // An ordinal stop's `label` IS its text: `format` is `never` on that branch and forced
      // `undefined` above, so there is no precedence rule here to remember — the two can never meet.
      if (isOrdinal) return stops[Math.min(stops.length - 1, Math.max(0, Math.round(value)))]?.label ?? "";
      // An anchored track's numbers are band positions; the reader is owed the value, in their units.
      const domain = toDomainValue(value);
      if (format) return format(domain);
      // The DEFAULT stays locale-aware even though the override is a function: bare
      // `Intl.NumberFormat` applies the runtime locale's grouping, so 10000 reads `10,000` in en and
      // `10.000` in de without the caller declaring anything. Constructed per call rather than
      // memoised — `Intl.NumberFormat` is internally cached and this runs once per thumb per render.
      return new Intl.NumberFormat().format(domain);
    },
    [isOrdinal, stops, toDomainValue, format]
  );

  /** Every string a readout can print — the set its width is floored to. */
  const candidates = React.useMemo(() => (isOrdinal ? stops.map((stop) => stop.label) : null), [isOrdinal, stops]);
  const widthFloor = React.useMemo(() => (isOrdinal ? 0 : longest([readoutOf(min), readoutOf(max)])), [isOrdinal, readoutOf, min, max]);

  /* ── the mark band ──────────────────────────────────────────────────────
   * One SLOT per position, whatever fed it. `bandMode` decides the occupants; this decides where
   * the slots are. */
  const slots = React.useMemo<readonly { key: string; percent: number; label: React.ReactNode; disabled: boolean }[] | null>(() => {
    if (isOrdinal) {
      return stops.map((stop, index) => ({
        key: `${String(stop.value)}-${index}`,
        percent: toPercent(index, min, max),
        label: stop.label,
        disabled: stop.disabled ?? false,
      }));
    }
    /* The anchors ARE the band — every boundary is drawn, and one with no `label` renders as the
       bare notch an unlabelled `SliderMark` already renders. There is no second channel here
       (`marks` is `never` in this mode) because the band has one slot per position. */
    if (scale) {
      return scale.points.map((value, index) => ({
        key: `${value}-${index}`,
        percent: toPercent(index, 0, scale.bands),
        label: scale.labels[index] ?? null,
        disabled: false,
      }));
    }
    if (marks === undefined) return null;
    const list: readonly SliderMark[] = marks === "ends" ? [{ value: min }, { value: max }] : marks;
    return list
      .filter((mark) => {
        const inside = mark.value >= min && mark.value <= max;
        if (!inside) devWarn(`<Slider> a mark at ${mark.value} falls outside \`min\`…\`max\` (${min}…${max}) and is not drawn.`);
        return inside;
      })
      .map((mark, index) => ({
        key: `${mark.value}-${index}`,
        percent: toPercent(mark.value, min, max),
        // `marks="ends"` prints the bounds through the SAME formatter the readout uses, so a
        // currency scale reads `$0 … $10,000` without a second format prop.
        label: mark.label ?? (marks === "ends" ? readoutOf(mark.value) : null),
        disabled: false,
      }));
  }, [isOrdinal, stops, scale, marks, min, max, readoutOf]);

  const numericValue = isRange ? values : (values[0] ?? min);

  return (
    <FieldFrame
      label={label}
      labelId={labelId}
      tooltip={tooltip}
      tooltipDescription={tooltipDescription}
      hint={hint}
      error={error}
      required={required}
      hideRequiredIndicator={hideRequiredIndicator}
      isInvalid={isInvalid}
      showError={showError}
      size={size}
      disabled={disabled}
      name={name}
      fullWidth={fullWidth}
      className={className}
    >
      <BaseSlider.Root
        className={cn(ROOT[orientation], readoutClearance(orientation, valuePosition, slots !== null))}
        value={numericValue}
        min={min}
        max={max}
        step={step}
        largeStep={largeStep}
        minStepsBetweenValues={minStepsBetweenValues}
        orientation={orientation}
        disabled={disabled}
        form={form}
        // A RANGE's thumbs get their own names below, which means the field label no longer reaches
        // them — so the GROUP carries it instead. A single thumb needs neither: Base UI links it to
        // `Field.Label` automatically.
        role={isRange ? "group" : undefined}
        aria-labelledby={isRange ? (ariaLabelledBy ?? (label ? labelId : undefined)) : undefined}
        onValueChange={(next, details) => {
          const raw = Array.isArray(next) ? [...next] : [next as number];
          apply(correct(raw, isDiscrete(details.reason)), { reason: details.reason, activeThumbIndex: details.activeThumbIndex });
        }}
        onValueCommitted={(next, details) => {
          const raw = Array.isArray(next) ? [...next] : [next as number];
          const corrected = correct(raw, isDiscrete(details.reason));
          onValueCommitted?.(fromNumbers(corrected), { reason: details.reason });
        }}
      >
        <BaseSlider.Control ref={controlRef} className={BAND[orientation]}>
          <BaseSlider.Track className={cn(RAIL_BASE, RAIL[orientation][size])}>
            <BaseSlider.Indicator className={FILL} />
          </BaseSlider.Track>

          {values.map((_, index) => (
            <BaseSlider.Thumb
              key={index}
              index={index}
              className={cn(THUMB_BASE, THUMB[size])}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex((current) => (current === index ? null : current))}
              onPointerDown={() => setActiveIndex(index)}
              // A single thumb inherits the field label; a range's two must say WHICH end they are,
              // and these are the translatable strings that do it.
              getAriaLabel={isRange ? (at) => (at === 0 ? t.minimum : t.maximum) : null}
              aria-label={isRange ? undefined : ariaLabel}
              // UNCONDITIONAL, and that is the point: the readout and the announcement come from the
              // one `readoutOf`, so they cannot disagree. Two things it replaces, both deliberately:
              //   · Base UI derives `aria-valuetext` from an `Intl` options bag it can no longer be
              //     given, and returned `undefined` without one — so a `format`ted readout used to
              //     announce the bare number.
              //   · on a RANGE its default appended a hard-coded English `" start range"` /
              //     `" end range"`. That designation now rides the thumb's translatable
              //     `getAriaLabel` above, which is the channel an app can actually localise.
              // An ordinal thumb therefore announces its STOP, never its index — the index is an
              // implementation detail of the track.
              getAriaValueText={(_formatted, value) => readoutOf(value)}
              /* ── the keyboard, in ANCHORED mode only ───────────────────────────────────────
               * Equal-width bands over unequal value ranges mean one step of the caller's grid is a
               * DIFFERENT internal distance in every band, so no single Base UI `step` can make one
               * arrow press move one step — the press would be a fraction of one in a wide band and
               * several in a narrow one. So the eight keys are taken here.
               *
               * This is the handler Base UI merges FIRST, and its own bails on `defaultPrevented`,
               * so `preventDefault()` is the whole mechanism. Two things it inherits with them: the
               * `stopPropagation` that keeps an enclosing Composite from stealing the arrows, and
               * the COMMIT — Base UI commits a keypress itself, and a preempted handler never does. */
              onKeyDown={
                scale === null
                  ? undefined
                  : (event) => {
                      if (!ANCHORED_KEYS.has(event.key)) return;
                      event.preventDefault();
                      if (ANCHORED_COMPOSITE_KEYS.has(event.key)) event.stopPropagation();
                      restoreFocusVisible(event.currentTarget);

                      const first = scale.points[0] ?? 0;
                      const last = scale.points[scale.bands] ?? first;
                      const from = toDomainValue(values[index] ?? 0);
                      // Base UI's own mapping, read off the same `useDirection` it reads: ArrowUp is
                      // always an increase whatever the orientation, and only the horizontal pair
                      // flips under RTL.
                      const rtl = direction === "rtl";
                      const key = event.key;
                      const far = event.shiftKey || key === "PageUp" || key === "PageDown" ? declaredLargeStep : null;
                      const horizontal = key === "ArrowRight" || key === "ArrowLeft";
                      const up = horizontal ? (key === "ArrowRight") !== rtl : key === "ArrowUp" || key === "PageUp";
                      const target = key === "Home" ? first : key === "End" ? last : anchoredMove(scale, from, up ? 1 : -1, far);

                      const lower = index > 0 ? toDomainValue(values[index - 1] ?? 0) : first;
                      const upper = index < values.length - 1 ? toDomainValue(values[index + 1] ?? scale.bands) : last;
                      const next = [...values];
                      next[index] = anchoredToTrack(scale, Math.min(upper, Math.max(lower, target)));
                      if (next[index] === values[index]) return;
                      apply(next, { reason: "keyboard", activeThumbIndex: index });
                      onValueCommitted?.(fromNumbers(next), { reason: "keyboard" });
                    }
              }
            />
          ))}

          {valuePosition === "none"
            ? null
            : values.map((value, index) => (
                <SliderReadout
                  key={index}
                  text={readoutOf(value)}
                  editSeed={toDomainValue(value)}
                  percent={toPercent(value, min, max)}
                  position={valuePosition}
                  orientation={orientation}
                  widthFloor={widthFloor}
                  candidates={candidates}
                  editable={editable}
                  active={activeIndex === index}
                  editLabel={t.editValue}
                  onEditCommit={(raw) => {
                    // A formatted readout can carry grouping separators and a currency mark; the
                    // draft the user edits is the RAW number, but a paste may not be.
                    const cleaned = raw.replaceAll(/[^\d.eE+-]/g, "");
                    const parsed = Number(cleaned);
                    if (cleaned === "" || !Number.isFinite(parsed)) return;
                    /* DOMAIN-first, because on an anchored track the numbers the thumbs hold are band
                       positions and every bound here is a statement in the caller's own units. In the
                       plain numeric mode both maps are the identity, so this is the arithmetic it
                       always did — and `declaredStep`, not `step`, is the grid a reader typed against. */
                    const floor = scale ? (scale.points[0] ?? min) : min;
                    const ceiling = scale ? (scale.points[scale.bands] ?? max) : max;
                    const lower = index > 0 ? toDomainValue(values[index - 1] ?? min) + minStepsBetweenValues * declaredStep : floor;
                    const upper = index < values.length - 1 ? toDomainValue(values[index + 1] ?? max) - minStepsBetweenValues * declaredStep : ceiling;
                    const snapped = scale ? anchoredSnap(scale, parsed) : snapToStep(parsed, min, declaredStep);
                    const next = [...values];
                    next[index] = toTrackValue(Math.min(upper, Math.max(lower, snapped)));
                    if (next[index] === values[index]) return;
                    apply(next, { reason: "input-change", activeThumbIndex: index });
                    onValueCommitted?.(fromNumbers(next), { reason: "input-change" });
                  }}
                />
              ))}
        </BaseSlider.Control>

        {slots === null ? null : (
          /* The band reserves its height whether or not its marks carry text, so toggling `marks`
             on a live control never jumps the form row around it. `both` is the one mode that
             reserves MORE, because it is the one that genuinely stacks two occupants. */
          <div
            aria-hidden="true"
            className={cn(
              MARK_BAND[orientation][bandMode === "both" ? "stacked" : "flat"],
              // A notch is pulled back INTO the control's dead zone, and the band is a later
              // sibling — so without this it would take a press meant for the track.
              "pointer-events-none",
              markBandClear(orientation, valuePosition)
            )}
          >
            {slots.map((mark) =>
              /* No label to draw — either the slot never had one, or `ticks` suppressed it. Then
                 the tick IS the slot, and it takes the slot's own percentage. */
              bandMode === "ticks" || mark.label === null || mark.label === undefined ? (
                <span
                  key={mark.key}
                  className={cn(MARK_TICK[orientation], markAlign(mark.percent, orientation))}
                  style={orientation === "vertical" ? { bottom: `${mark.percent}%` } : { left: `${mark.percent}%` }}
                />
              ) : (
                <span
                  key={mark.key}
                  className={cn(
                    MARK_TEXT,
                    markAlign(mark.percent, orientation),
                    bandMode === "both" && MARK_STACK[orientation],
                    mark.disabled ? "text-quaternary" : "text-tertiary"
                  )}
                  style={orientation === "vertical" ? { bottom: `${mark.percent}%` } : { left: `${mark.percent}%` }}
                >
                  {bandMode === "both" ? <span className={MARK_TICK_INLINE[orientation]} /> : null}
                  {mark.label}
                </span>
              )
            )}
          </div>
        )}
      </BaseSlider.Root>
    </FieldFrame>
  );
}
