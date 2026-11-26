import * as React from 'react';
import { n as SliderLabels } from './labels-CuSlirP_.js';

/** Rail thickness and thumb diameter, on the reference's own 3:1 ratio at every step. */
type SliderSize = "sm" | "md" | "lg";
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
type SliderValuePosition = "none" | "bottom" | "top-floating";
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
type SliderBand = "labels" | "ticks" | "both";
/** Which way the track runs. */
type SliderOrientation = "horizontal" | "vertical";
/** What triggered a change. Base UI's own reason vocabulary, re-exposed unchanged. */
type SliderChangeReason = "input-change" | "track-press" | "drag" | "keyboard" | "none";
/** Second argument to {@link SliderNumericMode.onValueChange}. */
interface SliderChangeDetails {
    /** What triggered it. Read it to skip a network call while `reason === "drag"`. */
    reason: SliderChangeReason;
    /** Which thumb moved. `0` on a single-thumb slider. */
    activeThumbIndex: number;
}
/** Second argument to {@link SliderNumericMode.onValueCommitted}. Carries no thumb index —
 *  a commit is a release, and Base UI's commit event does not report which thumb it belonged to. */
interface SliderCommitDetails {
    /** What triggered it. */
    reason: SliderChangeReason;
}
/** A tick on the NUMERIC scale. `label` absent ⇒ a bare tick, no text. */
interface SliderMark {
    /** Where it sits, in `min`…`max` units. A value outside that range is reported and skipped. */
    value: number;
    /** Optional text under the tick. Omit for an unlabelled notch. */
    label?: React.ReactNode;
}
/** What an ordinal stop's value may be. */
type SliderStopValue = string | number;
/**
 * One stop on an ORDINAL slider.
 *
 * Deliberately does NOT extend `Option` from `src/components/field/options.ts`: that base constrains
 * `value` to a `string`, and a tier slider's stops are NUMBERS with one unbounded member
 * (`150, 300, 400, 500, "unlimited"`) — the very shape that makes this mode worth having. So the
 * identity is re-declared here over `string | number` rather than widened there, where it would
 * loosen five other controls' value checks.
 */
interface SliderStop<T extends SliderStopValue = SliderStopValue> {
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
interface SliderBaseProps {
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
interface SliderNumericMode<V extends number | readonly number[] = number> {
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
interface SliderAnchor {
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
interface SliderAnchorsMode<V extends number | readonly number[] = number> {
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
    min?: never;
    max?: never;
    marks?: never;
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
interface SliderStopsMode<O extends SliderStop = SliderStop> {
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
type SliderProps<O extends SliderStop = SliderStop, V extends number | readonly number[] = number> = SliderBaseProps & (SliderNumericMode<V> | SliderAnchorsMode<V> | SliderStopsMode<O>);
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
declare function Slider<V extends number | readonly number[] = number>(props: SliderBaseProps & SliderNumericMode<V>): React.JSX.Element;
declare function Slider<V extends number | readonly number[] = number>(props: SliderBaseProps & SliderAnchorsMode<V>): React.JSX.Element;
declare function Slider<const O extends SliderStop>(props: SliderBaseProps & SliderStopsMode<O>): React.JSX.Element;

export { Slider, type SliderAnchor, type SliderAnchorsMode, type SliderBand, type SliderBaseProps, type SliderChangeDetails, type SliderChangeReason, type SliderCommitDetails, type SliderMark, type SliderNumericMode, type SliderOrientation, type SliderProps, type SliderSize, type SliderStop, type SliderStopValue, type SliderStopsMode, type SliderValuePosition };
