import * as React from 'react';
import { c as CarouselLabels } from './labels-CXcnT2wJ.js';
import { A as AtLeastOne } from './at-least-one-BZ2dsck-.js';

/**
 * The Carousel's public vocabulary, in one file so that `engine.ts` can read it without importing
 * the component (and creating a cycle). `Carousel.tsx` re-exports every name here, so a consumer
 * still writes `import type { CarouselItem } from "jenosize-ui"`.
 */

type CarouselArrows = "overlay" | "outside" | "below" | "none";
type CarouselIndicator = "dot" | "line" | "none";
/**
 * Where the indicator strip sits — and both members are named for their relation to the MEDIA, not
 * for a direction on the page, because the strip follows the travel axis.
 *
 * `outside` was spelled `below` until 2026-08-20. That name was only ever true of a horizontal
 * carousel: the strip mirrors the axis it reports on, so on a vertical one it is a COLUMN beside the
 * media, and a member called `below` that renders to the right is the naming lie AGENTS §4 spends a
 * page rejecting. `outside` is also the word `arrows` already uses for "off the media, in a gutter",
 * so one carousel now has one vocabulary for the two strips it draws.
 */
type CarouselIndicatorPlacement = "outside" | "overlay";
type CarouselOrientation = "horizontal" | "vertical";
type CarouselAlign = "start" | "center" | "end";
type CarouselDrag = "snap" | "free" | "none";
type CarouselAspect = "auto" | "square" | "video" | "banner" | "wide" | "portrait";
type CarouselEffect = "none" | "fade" | "scale";
type CarouselSize = "sm" | "md" | "lg";
type CarouselGap = "none" | "sm" | "md" | "lg";
/**
 * Why a slide moved.
 *
 * A bare `(value) => void` cannot express this, and the difference is one an analytics caller needs:
 * a swipe is a user telling you something, an autoplay tick is not. Without it, the only way to tell
 * them apart would be engine access — which is the door `setApi` opens and this closes.
 */
type CarouselChangeReason = "drag" | "arrow" | "indicator" | "keyboard" | "autoplay" | "api";
interface CarouselItem<V extends string = string> {
    /** Stable id, and the carousel's `value`. Slides are keyed by this, never by index: Embla's snap
     *  list is not its slide list once `slides.perView > 1`, so an index means two different things
     *  depending on `align` and `step` — and it breaks under the append `onReachEnd` invites. */
    value: V;
    /** The slide. A **function is evaluated lazily**, once the slide has entered view (or immediately
     *  under `keepMounted`) — the same category as `TabItem.content`. */
    content: React.ReactNode | (() => React.ReactNode);
    /** Overrides this slide's accessible name. Defaults to the labels table's "N of M". */
    ariaLabel?: string;
    /** This slide's node in the thumbnail strip. Omit on every item and no strip renders. */
    thumb?: React.ReactNode;
    /** Keep THIS slide's content mounted when out of view — overrides the root prop. */
    keepMounted?: boolean;
    /** Layout/spacing for THIS slide only (`basis-auto w-72`). This is how a variable-width rail is
     *  expressed, which is why there is no `variableWidths` prop. Merged via `cn()`. */
    className?: string;
}
interface CarouselAutoplayOptions {
    /** Dwell time per slide, ms. @default 5000 */
    delay?: number;
    /** Pause while the pointer is over the carousel. @default true */
    pauseOnHover?: boolean;
    /** Pause while focus is inside it. @default true */
    pauseOnFocus?: boolean;
    /** Stop for good on a deliberate interaction (drag, arrow, indicator). Hover and focus never
     *  latch — they resume. @default false */
    stopOnInteraction?: boolean;
    /** The WCAG 2.2.2 pause affordance. `"none"` is legal only when you render your own control; a
     *  dev warning says so, because the type cannot check that you did. @default "button" */
    control?: "button" | "none";
}
interface CarouselSlidesOptions {
    /** Slides visible at once. @default 1 */
    perView?: number;
    /** Slides advanced per arrow press or snap. **Pinned to `perView` under `effect="fade"`**, which
     *  cross-fades a whole page and so needs every snap group to BE a whole page.
     *  @default = perView (a page at a time) */
    step?: number;
    /** Show a sliver of the neighbouring slide, so the overflow is self-evident. **Which edge it shows
     *  on is `align`'s** — `start` spends the whole sliver on the right, `end` on the left, and
     *  `center` splits it across both, but only at an INTERIOR snap: a sliding rail runs on
     *  `containScroll: "trimSnaps"`, so the first and last snap sit flush against their own edge.
     *  **Ignored under `effect="fade"`** — the neighbour it would reveal is at `opacity: 0`, so the
     *  sliver would be blank paper promising a card that never slides in. @default false */
    peek?: boolean;
    /** Gutter between slides — 8px · 16px · 24px, paid out of each slide's own box. @default "sm" */
    gap?: CarouselGap;
}
interface CarouselThumbnailsOptions {
    /** Thumbs visible at once in the strip. @default 6 */
    perView?: number;
    /** The strip's own frame ratio. @default "video" */
    aspect?: Exclude<CarouselAspect, "auto">;
}
/**
 * A grouped switch travels as ONE object (AGENTS §11), and `AtLeastOne` makes `{}` a type error —
 * an empty object is a second spelling of "on with defaults". `false` stays spellable so a
 * conditional reads naturally: `autoplay={isVisible && { delay: 4000 }}`.
 */
type CarouselAutoplay = false | AtLeastOne<CarouselAutoplayOptions>;
type CarouselSlides = false | AtLeastOne<CarouselSlidesOptions>;
type CarouselThumbnails = false | AtLeastOne<CarouselThumbnailsOptions>;

/**
 * `<Carousel>` — a slide track over a contained Embla engine.
 *
 * Flat and data-first (AGENTS §11): one `items` array plus bounded props. There are no public parts,
 * no `opts`/`plugins`/`setApi` passthrough, and no `useCarousel()` hook — see `docs/components/carousel.md`
 * § Fixed by design for the argument, including the trigger that would make a hook honest.
 *
 * Everything that names the engine lives in `./engine`. This file may not import `embla-carousel*`,
 * and `pnpm engine:check` proves it.
 */

interface CarouselProps<V extends string = string> {
    /** The slides, in order. */
    items: readonly CarouselItem<V>[];
    /** Controlled active slide. Checked against `items`. */
    value?: NoInfer<V>;
    /** Initial active slide (uncontrolled). @default the first item's value */
    defaultValue?: NoInfer<V>;
    /** Fires in BOTH modes, carrying WHY the slide moved. */
    onValueChange?: (value: V, reason: CarouselChangeReason) => void;
    /** Where the prev/next controls sit, and whether they exist. @default "overlay" */
    arrows?: CarouselArrows;
    /** The position readout. Carousel-owned — `<Pagination>` deliberately has no dot/line variant. @default "dot" */
    indicator?: CarouselIndicator;
    /** Where the indicator sits. `"overlay"` also draws the framed pill. @default "outside" */
    indicatorPlacement?: CarouselIndicatorPlacement;
    /** Auto-advance and every setting it owns, as one object. @default false */
    autoplay?: CarouselAutoplay;
    /** Multi-slide layout and every setting it owns, as one object. @default false */
    slides?: CarouselSlides;
    /** A synced thumbnail strip, driven by each item's `thumb`. @default false */
    thumbnails?: CarouselThumbnails;
    /** Scroll axis. @default "horizontal" */
    orientation?: CarouselOrientation;
    /** Where the active slide rests. No visible effect at one slide per view. @default "start" */
    align?: CarouselAlign;
    /** Wrap past the ends. @default false */
    loop?: boolean;
    /** Pointer behaviour. @default "snap" */
    drag?: CarouselDrag;
    /** What sets the viewport height. `"auto"` tracks the ACTIVE slide. @default "auto" */
    aspect?: CarouselAspect;
    /** Transition treatment. `"fade"` cross-fades a whole PAGE — a rail is supported, every column of a
     *  ragged last page is filled, and nothing in a turn MOVES: the page being left and the page arriving
     *  are two layers on one ramp, so the window carries the same ink at every instant. It pins
     *  `slides.step` to `slides.perView` and ignores `slides.peek`. @default "none" */
    effect?: CarouselEffect;
    /** Arrow, indicator and strip scale. @default "md" */
    size?: CarouselSize;
    /** Keep every slide's content mounted when out of view. A per-item `keepMounted` wins. @default false */
    keepMounted?: boolean;
    /** Fires once when the last slide comes into view. Append to `items`; we hold no shadow copy. */
    onReachEnd?: () => void;
    /** The region's name. Provide this or `aria-labelledby`. */
    "aria-label"?: string;
    "aria-labelledby"?: string;
    /** Per-instance copy overrides. Cascades under `<JenosizeUIProvider labels>`. */
    labels?: CarouselLabels;
    /** Layout/spacing for the root only, merged via `cn()`. */
    className?: string;
}
declare function Carousel<V extends string = string>(props: CarouselProps<V>): React.JSX.Element | null;
declare namespace Carousel {
    var displayName: string;
}

export { Carousel, type CarouselAlign, type CarouselArrows, type CarouselAspect, type CarouselAutoplay, type CarouselAutoplayOptions, type CarouselChangeReason, type CarouselDrag, type CarouselEffect, type CarouselGap, type CarouselIndicator, type CarouselIndicatorPlacement, type CarouselItem, CarouselLabels, type CarouselOrientation, type CarouselProps, type CarouselSize, type CarouselSlides, type CarouselSlidesOptions, type CarouselThumbnails, type CarouselThumbnailsOptions };
