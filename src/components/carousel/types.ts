/**
 * The Carousel's public vocabulary, in one file so that `engine.ts` can read it without importing
 * the component (and creating a cycle). `Carousel.tsx` re-exports every name here, so a consumer
 * still writes `import type { CarouselItem } from "jenosize-ui"`.
 */
import type { AtLeastOne } from "../../lib/at-least-one";
import type * as React from "react";

export type CarouselArrows = "overlay" | "outside" | "below" | "none";
export type CarouselIndicator = "dot" | "line" | "none";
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
export type CarouselIndicatorPlacement = "outside" | "overlay";
export type CarouselOrientation = "horizontal" | "vertical";
export type CarouselAlign = "start" | "center" | "end";
export type CarouselDrag = "snap" | "free" | "none";
export type CarouselAspect = "auto" | "square" | "video" | "banner" | "wide" | "portrait";
export type CarouselEffect = "none" | "fade" | "scale";
export type CarouselSize = "sm" | "md" | "lg";
export type CarouselGap = "none" | "sm" | "md" | "lg";

/**
 * Why a slide moved.
 *
 * A bare `(value) => void` cannot express this, and the difference is one an analytics caller needs:
 * a swipe is a user telling you something, an autoplay tick is not. Without it, the only way to tell
 * them apart would be engine access — which is the door `setApi` opens and this closes.
 */
export type CarouselChangeReason = "drag" | "arrow" | "indicator" | "keyboard" | "autoplay" | "api";

export interface CarouselItem<V extends string = string> {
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

export interface CarouselAutoplayOptions {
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

export interface CarouselSlidesOptions {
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

export interface CarouselThumbnailsOptions {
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
export type CarouselAutoplay = false | AtLeastOne<CarouselAutoplayOptions>;
export type CarouselSlides = false | AtLeastOne<CarouselSlidesOptions>;
export type CarouselThumbnails = false | AtLeastOne<CarouselThumbnailsOptions>;
