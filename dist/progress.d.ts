import * as React from 'react';
import { S as SemanticColor } from './color-CtSxc1Rh.js';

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
type ProgressValuePosition = "none" | "right" | "bottom" | "top-floating" | "bottom-floating";
/** Track height. `sm` is for a bar nested in another component's card; `md` stands alone. */
type ProgressSize = "sm" | "md";
interface ProgressProps {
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
declare function Progress(props: ProgressProps): React.JSX.Element;

export { Progress, type ProgressProps, type ProgressSize, type ProgressValuePosition };
