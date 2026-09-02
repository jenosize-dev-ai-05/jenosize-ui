"use client";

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
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn, warnNeedsName, warnPositiveInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { useControllable } from "../../lib/use-controllable";
import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";
import { useReducedMotion } from "../../lib/use-reduced-motion";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, PauseIcon, PlayIcon } from "../icons/core";

import {
  estimateSnapCount,
  estimateSnapForIndex,
  identitySnapRegistry,
  indexForSnap,
  readSnapRegistry,
  snapForIndex,
  toEngineOptions,
  toEnginePlugins,
  useCarouselEngine,
  visibleIndexes,
  type CarouselEngine,
} from "./engine";
import {
  ARROW_BOX,
  ARROW_CHIP,
  ARROW_GLYPH,
  ARROW_INSET,
  ARROW_INSET_Y,
  ARROW_SIZE,
  BAR_SIZE,
  BAR_SIZE_Y,
  DOT_SIZE,
  PIP,
  PIP_ACTIVE,
  PIP_IDLE,
  STRIP,
  STRIP_FRAMED,
  STRIP_FRAMED_LINE_H,
  STRIP_FRAMED_LINE_W,
  STRIP_FRAMED_PAD,
  STRIP_GAP,
  STRIP_GAP_LINE,
  STRIP_Y,
} from "./indicator";
import { CAROUSEL_LABELS, type CarouselLabels } from "./labels";
import { CarouselThumbnailStrip } from "./thumbnails";

import type {
  CarouselAlign,
  CarouselArrows,
  CarouselAspect,
  CarouselAutoplay,
  CarouselChangeReason,
  CarouselDrag,
  CarouselEffect,
  CarouselIndicator,
  CarouselIndicatorPlacement,
  CarouselItem,
  CarouselOrientation,
  CarouselSize,
  CarouselSlides,
  CarouselThumbnails,
} from "./types";

export type * from "./types";
export type { CarouselLabels } from "./labels";

/* ── geometry tables ──────────────────────────────────────────────────────────────────────────── */

/** Every ratio EXCEPT `auto`, which is measured rather than declared. `wide` and `portrait` are
 *  arbitrary values because Tailwind ships no name for 21/9 or 3/4 — literals, so the scanner sees
 *  them (an interpolated class is invisible to Tailwind v4). */
const ASPECT: Record<Exclude<CarouselAspect, "auto">, string> = {
  square: "aspect-square",
  video: "aspect-video",
  /* 8/5 = 1.6, the frame Untitled UI's own carousel demos use (`aspect-[1.6]`). It is a demo frame
     there rather than a named variant, so the NAME is ours; the ratio is theirs. */
  banner: "aspect-[8/5]",
  wide: "aspect-[21/9]",
  portrait: "aspect-[3/4]",
};

/**
 * The slide gutter, and it is **the slide's own padding — never a flex `gap` on the container.**
 *
 * A `gap-2` is the obvious spelling and it is wrong twice, both times by exactly one gap:
 *
 *  1. **The track outgrows the window.** `--carousel-basis` is `100% / perView`, so three slides plus
 *     two gaps is `100% + 2 × gap` — measured on the kitchen sink at `perView: 3`, a 672px viewport
 *     carrying a 688px track, and the third card clipped 16px on its right at every snap.
 *  2. **A looped slide lands one gap early.** Embla shifts a wrapped slide by `contentSize`, and
 *     `contentSize` is the sum of `slideSizesWithGaps`, whose LAST entry reads the trailing gap from
 *     `getComputedStyle(lastSlide)["margin-right"]` (`SlideSizes.measureEndGap`, embla-carousel
 *     8.6.0). A container `gap` sets no margin on anything, so that read is `0`: the wrap was 920px
 *     where the pitch says 928, and slide 4 butted flush against slide 1 with its rounded corners
 *     touching — reported as "the corner is cut".
 *
 * Embla's own recipe fixes both at once, and the arithmetic is why: the container takes a NEGATIVE
 * margin and each slide pads the same amount back, so a slide's flex box IS one pitch (`border-box`,
 * from preflight) and the gutter is inside it. The container's auto width then grows by exactly the
 * negative margin, so `100% / perView` of it resolves to `(view + gap) / perView` — the pitch that
 * makes `perView` cards plus their gutters fill the window edge to edge. Nothing is left for
 * `measureEndGap` to miss, because there is no gap outside a slide to read.
 *
 * **The gutter is SPLIT — half on each side — and that half is load-bearing.** Embla decides which
 * slides are "in view" with an `IntersectionObserver` over the PITCH boxes (`SlidesInView`), and
 * `isIntersecting` ignores the threshold once the rect is non-empty. Put the whole gutter on one edge
 * and the next slide's box starts EXACTLY at the window edge, where a fractional basis turns a
 * zero-area touch into a 0.03px overlap — so a card entirely off-screen counted as visible, lost its
 * `inert`, and put a focusable control in the tab order (`tests/visual/carousel-gestures.spec.ts`'s
 * Tab test read 2 reachable buttons where 1 is the contract). Splitting it leaves half a gutter of
 * clearance on BOTH sides, which no sub-pixel can close.
 *
 * Vertical cannot ride the auto width: the container is `h-full`, and `100%` of the viewport does not
 * grow with a negative margin the way `width: auto` does — so the cross-axis map spells the same sum
 * out (`h-[calc(100%+…)]`). Literals, because Tailwind v4 scans source text and an interpolated class
 * is invisible to it.
 *
 * The consequence for the DOM: the flex item is the PITCH box and the visual card is one element
 * inside it (`SLIDE_BOX`). A `rounded-xl` on the pitch box would round the gutter.
 */
const GAP_X: Record<NonNullable<CarouselSlidesResolved["gap"]>, string> = {
  none: "",
  sm: "-mx-1",
  md: "-mx-2",
  lg: "-mx-3",
};

const GAP_Y: Record<NonNullable<CarouselSlidesResolved["gap"]>, string> = {
  none: "h-full",
  sm: "-my-1 h-[calc(100%+0.5rem)]",
  md: "-my-2 h-[calc(100%+1rem)]",
  lg: "-my-3 h-[calc(100%+1.5rem)]",
};

const PAD_X: Record<NonNullable<CarouselSlidesResolved["gap"]>, string> = {
  none: "",
  sm: "px-1",
  md: "px-2",
  lg: "px-3",
};

const PAD_Y: Record<NonNullable<CarouselSlidesResolved["gap"]>, string> = {
  none: "",
  sm: "py-1",
  md: "py-2",
  lg: "py-3",
};

/** The visual card, one element inside the pitch box. It carries the corner, the clip and the
 *  `effect="scale"` transform — the scale reads a custom property published on its PARENT (the node
 *  Embla hands back from `slideNodes()`), which inherits, so scaling the card leaves the gutter
 *  alone instead of animating the space between two cards. */
const SLIDE_BOX = "h-full overflow-hidden rounded-xl";

/** The strip's own vertical rhythm below the viewport, per size. */
const STRIP_MARGIN: Record<CarouselSize, string> = { sm: "mt-3", md: "mt-4", lg: "mt-5" };

/** The same rhythm on the other axis, for the vertical carousel's side column — the strip mirrors the
 *  travel, so `outside` is a column to the RIGHT of the media rather than a row under it, and the air
 *  it needs is a left margin. */
const STRIP_MARGIN_X: Record<CarouselSize, string> = { sm: "ml-3", md: "ml-4", lg: "ml-5" };

/** `arrows="outside"` pads the ROOT and parks the buttons in the gutters, so nothing covers the
 *  media — the rail case, where a slide is a card the reader is meant to read. One step wider than
 *  the button so the gutter is not flush. */
const OUTSIDE_PAD: Record<CarouselSize, string> = { sm: "px-10", md: "px-12", lg: "px-14" };

/** Its vertical twin. `outside` on a vertical axis parks the buttons ABOVE and BELOW the media, so
 *  the gutter it needs is a `py-*` — the flat `px-*` padded the two edges the arrows never touch and
 *  left them sitting on the media, which is the same "nothing moved" report `orientation` collects
 *  every time a geometry table is written for one axis only. */
const OUTSIDE_PAD_Y: Record<CarouselSize, string> = { sm: "py-10", md: "py-12", lg: "py-14" };

/** How much of ONE page the `effect="scale"` ramp takes to reach its floor. Deliberately short of a
 *  whole one: at 1.0 a resting off-page slide lands EXACTLY on the clamp boundary, and an exact fit
 *  has nothing to give — the engine's measured snaps are a float short of even spacing, so the floor
 *  came out as 0.9201529… instead of 0.92 on a three-slide rail. Saturating early makes every
 *  at-rest value one of two literals, which is what a pixel baseline needs. */
const RAMP = 0.8;

/** How close to a page boundary counts as BEING there, for `effect="fade"`. See its `ratio`. */
const REST_EPSILON = 0.005;

/** How far a peeking neighbour intrudes: a slide keeps 88% of its share, so 12% of the next one
 *  shows. One constant rather than a prop — `peek` is a boolean answer to "is the overflow
 *  self-evident", and the amount is the house's. */
const PEEK_FACTOR = 0.88;

/* ── resolved config ──────────────────────────────────────────────────────────────────────────── */

interface CarouselSlidesResolved {
  perView: number;
  step: number;
  peek: boolean;
  gap: "none" | "sm" | "md" | "lg";
}

interface CarouselAutoplayResolved {
  delay: number;
  pauseOnHover: boolean;
  pauseOnFocus: boolean;
  stopOnInteraction: boolean;
  control: "button" | "none";
}

interface CarouselThumbnailsResolved {
  perView: number;
  aspect: Exclude<CarouselAspect, "auto">;
}

/**
 * `slides`, with the two settings `effect="fade"` cannot honour PINNED rather than merely warned
 * about — a promise nothing performs is a defect the type cannot catch.
 *
 * **A fade CAN carry a rail**, which is the thing to get right first: the plugin fades a snap GROUP,
 * translating every slide in it by that group's own offset, so six slides three-at-a-time cross-fade
 * three cards to three cards (measured: page 2 is slides 3·4·5, all at `translateX(-1800)` in an
 * 1800px window). What it cannot do is fade a group that is not a whole page — and `step` is exactly
 * what decides that:
 *
 *  - **`step` is pinned to `perView`.** At `perView: 3, step: 1` the registry is `[[0],[1],[2,3,4]]`,
 *    so the first group holds ONE slide: page 1 rendered a single card with two thirds of the window
 *    empty and five slides at `opacity: 0`. Every other `step` splits the same way. This is the one
 *    prop where sliding and fading genuinely disagree — a sliding rail advancing one card at a time
 *    is the normal case, and it is why the pin is per effect rather than a rule about `step`.
 *  - **`peek` is pinned off.** A sliver of the next card is a rail affordance that promises "this
 *    scrolls"; under a fade the neighbour is at `opacity: 0` and the sliver would be blank paper,
 *    narrowing every slide's basis to advertise something that never arrives.
 *
 * `perView` itself is untouched, and the ragged last page a non-multiple leaves is handled at the
 * engine boundary — see `toEngineOptions`' `containScroll` note.
 */
function resolveSlides(slides: CarouselSlides | undefined, effect: CarouselEffect): CarouselSlidesResolved {
  const o: Partial<CarouselSlidesResolved> = slides === false || slides === undefined ? {} : slides;
  const fade = effect === "fade";
  const perView = Math.max(1, Math.round(o.perView ?? 1));
  /* `sm` (8px) is Untitled UI's `gap-2` — the only slide gap the reference states. It is invisible
     at `perView: 1` except mid-drag; a rail that wants more air passes `gap` explicitly. */
  return {
    perView,
    step: fade ? perView : Math.max(1, Math.round(o.step ?? perView)),
    peek: fade ? false : (o.peek ?? false),
    gap: o.gap ?? "sm",
  };
}

function resolveAutoplay(autoplay: CarouselAutoplay | undefined): CarouselAutoplayResolved | null {
  if (autoplay === false || autoplay === undefined) return null;
  return {
    delay: autoplay.delay ?? 5000,
    pauseOnHover: autoplay.pauseOnHover ?? true,
    pauseOnFocus: autoplay.pauseOnFocus ?? true,
    stopOnInteraction: autoplay.stopOnInteraction ?? false,
    control: autoplay.control ?? "button",
  };
}

function resolveThumbnails(thumbnails: CarouselThumbnails | undefined): CarouselThumbnailsResolved | null {
  if (thumbnails === false || thumbnails === undefined) return null;
  return { perView: Math.max(1, Math.round(thumbnails.perView ?? 6)), aspect: thumbnails.aspect ?? "video" };
}

/* ── props ────────────────────────────────────────────────────────────────────────────────────── */

export interface CarouselProps<V extends string = string> {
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

/* ── component ────────────────────────────────────────────────────────────────────────────────── */

export function Carousel<V extends string = string>(props: CarouselProps<V>) {
  const {
    items,
    value: valueProp,
    defaultValue,
    onValueChange,
    arrows = "overlay",
    indicator = "dot",
    indicatorPlacement = "outside",
    autoplay: autoplayProp,
    slides: slidesProp,
    thumbnails: thumbnailsProp,
    orientation = "horizontal",
    align = "start",
    loop = false,
    drag = "snap",
    aspect = "auto",
    effect = "none",
    size = "md",
    keepMounted = false,
    onReachEnd,
    labels,
    className,
  } = props;

  const t = useLabels("carousel", CAROUSEL_LABELS, labels);
  const reducedMotion = useReducedMotion();
  const slides = resolveSlides(slidesProp, effect);
  const autoplay = resolveAutoplay(autoplayProp);
  const thumbs = resolveThumbnails(thumbnailsProp);
  const vertical = orientation === "vertical";
  const total = items.length;

  const firstValue = items[0]?.value;
  const [value, setValueRaw] = useControllable<V | undefined>(valueProp, defaultValue ?? firstValue, undefined);
  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.value === value)
  );

  /* The reason travels on a ref rather than through the setter's arguments, because the engine's
   * `select` event is what actually commits every move — a drag, an arrow press and an autoplay tick
   * all arrive at the same listener. Whoever initiated the move stamps the ref first; `select` reads
   * and clears it, defaulting to "drag" because that is the only mover that never announces itself. */
  const reasonRef = React.useRef<CarouselChangeReason | null>(null);
  const onValueChangeRef = React.useRef(onValueChange);
  onValueChangeRef.current = onValueChange;

  const commit = React.useCallback(
    (next: V, reason: CarouselChangeReason) => {
      setValueRaw(next);
      onValueChangeRef.current?.(next, reason);
    },
    [setValueRaw]
  );

  const [api, setApi] = React.useState<CarouselEngine | null>(null);
  /* `startIndex` is a PAGE index, and `activeIndex` is an item's. It is the one site that cannot ask
   * the registry — the option is what the engine is built FROM — so it goes through the estimate. */
  const startIndexRef = React.useRef(
    estimateSnapForIndex({
      index: activeIndex,
      step: slides.step,
      snapCount: estimateSnapCount({ total, perView: slides.perView, step: slides.step, loop }),
    })
  );
  const [viewportRef, engine] = useCarouselEngine(
    toEngineOptions({
      orientation,
      align,
      loop,
      drag,
      slides: { perView: slides.perView, step: slides.step },
      startIndex: startIndexRef.current,
      reducedMotion,
    }),
    toEnginePlugins(effect)
  );

  /* StrictMode creates → destroys → re-creates the engine, so `engine` is `undefined` for at least
   * one render on every mount. Mirroring it into state is what lets every effect below take it as a
   * dependency and re-subscribe against the LIVE instance rather than a dead one. */
  React.useEffect(() => setApi(engine ?? null), [engine]);

  /* ── engine → value ─────────────────────────────────────────────────────────────────────────── */

  const itemsRef = React.useRef(items);
  itemsRef.current = items;
  const activeIndexRef = React.useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const perViewRef = React.useRef(slides.perView);
  perViewRef.current = slides.perView;

  const commitRef = React.useRef(commit);
  commitRef.current = commit;

  /* Whether the engine can still scroll each way. STATE, not a render-time `api.canScrollNext()`:
   * that reads a mutable object during render, so an arrow would keep whatever enabled-ness it had
   * at the last unrelated re-render. Under `loop` both are always true; at `perView > 1` the index
   * arithmetic a naive check would use is wrong anyway, because the last snap shows several slides. */
  const [bounds, setBounds] = React.useState({ prev: false, next: false });

  /* The engine's snap table, mirrored into state for the same reason `bounds` is. A snap is a PAGE,
   * and at `perView > 1` there are fewer pages than items — `readSnapRegistry` is what says which
   * items each page owns. Refreshed on `reInit`, which the engine fires whenever the options or the
   * measured widths change, i.e. whenever the table itself can move. */
  const [snaps, setSnaps] = React.useState<{ count: number; registry: readonly (readonly number[])[] } | null>(null);

  React.useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      /* `selectedScrollSnap()` is a PAGE index, so it must be translated before it can index `items`.
       * Reading the registry here rather than off `snaps` keeps this listener independent of the render
       * that stored it: `select` can fire in the same tick as the `reInit` that changed the table, and
       * a stale table would commit the wrong item's value. */
      const registry = readSnapRegistry(api);
      const snap = api.selectedScrollSnap();
      setBounds({ prev: api.canScrollPrev(), next: api.canScrollNext() });
      const reason = reasonRef.current ?? "drag";
      reasonRef.current = null;
      /* A page holds several slides, so the value the caller already holds may ALREADY name this page —
       * and then there is nothing to report. Without this, the same request settled two different ways:
       * `value="bravo"` from page 1 moved the track, so `select` fired and overwrote the caller's own
       * choice with the page's leading slide, while `value="bravo"` from page 0 needed no move and was
       * left alone. A controlled carousel keeps the precise slide it was given; only a move to a
       * DIFFERENT page reports one, and then it reports that page's leader. */
      if (snapForIndex(registry, activeIndexRef.current) === snap) return;
      const next = itemsRef.current[indexForSnap(registry, snap)];
      if (!next) return;
      commitRef.current(next.value as V, reason);
    };
    const onReInit = () => {
      setBounds({ prev: api.canScrollPrev(), next: api.canScrollNext() });
      setSnaps({ count: api.scrollSnapList().length, registry: readSnapRegistry(api) });
    };
    onReInit();
    api.on("select", onSelect).on("reInit", onReInit);
    return () => {
      api.off("select", onSelect).off("reInit", onReInit);
    };
  }, [api]);

  /* ── pages: the snap table, and the two indexes that read it ────────────────────────────────── */

  /* `snapCount` is the number of PAGES, and it is what the indicator draws — never `items.length`.
   * The two agree only at `perView: 1` with `step: 1`: `containScroll: "trimSnaps"` drops the pages
   * that would scroll into empty space, so four items three-per-view is TWO pages, and drawing four
   * dots there put two of them beyond anything `scrollTo` could reach. `estimateSnapCount` covers the
   * renders before the engine has measured — the whole server render, plus one per mount under
   * StrictMode — and the engine wins the instant it reports. */
  const registry = snaps?.registry ?? identitySnapRegistry(total);
  const snapCount = snaps?.count ?? estimateSnapCount({ total, perView: slides.perView, step: slides.step, loop });
  /* Clamped, because the identity registry the estimate stands on maps an item to itself: without it
   * the last item of an unmeasured 4-item/`perView: 3` carousel would name page 3 of 2. */
  const activeSnap = Math.min(snapForIndex(registry, activeIndex), Math.max(0, snapCount - 1));

  /* ── value → engine ─────────────────────────────────────────────────────────────────────────── */

  React.useEffect(() => {
    if (!api) return;
    /* `scrollTo` takes a PAGE index and `activeIndex` is an ITEM index. Handing one straight to the
     * other is what made `value` unreachable past the first page: at `perView: 3` over four items
     * there are two pages, so `scrollTo(3)` clamped to page 1 and the value the engine then reported
     * back was not the one that had been requested. */
    const target = snapForIndex(readSnapRegistry(api), activeIndex);
    if (api.selectedScrollSnap() === target) return;
    reasonRef.current ??= "api";
    api.scrollTo(target);
  }, [api, activeIndex]);

  /* ── in-view tracking: `inert`, lazy content, and the end seam ──────────────────────────────── */

  const [inView, setInView] = React.useState<readonly number[]>([0]);
  const seenRef = React.useRef<Set<number>>(new Set([0]));
  const [, forceSeen] = React.useReducer((n: number) => n + 1, 0);

  React.useEffect(() => {
    if (!api) return;
    const read = () => {
      const reported = api.slidesInView();
      /* The FALLBACK is not a test affordance — `slidesInView()` is driven by an IntersectionObserver,
       * so it is empty until the observer's first callback, which is at least one frame after mount in
       * a real browser too. Deriving the window from the selected page means the first paint already
       * has the right slides interactive and the right ones `inert`, instead of a frame where
       * everything but slide 0 is unreachable.
       *
       * It goes through the registry because `selectedScrollSnap() + offset` added an item offset to a
       * PAGE index, which only agrees while the two count the same: seven items three-per-view
       * reported `[2, 3, 4]` on the last page where `[4, 5, 6]` are on screen — so the wrong slides
       * were `inert` and the wrong ones mounted. */
      const derived = visibleIndexes({
        registry: readSnapRegistry(api),
        snap: api.selectedScrollSnap(),
        perView: perViewRef.current,
        total: itemsRef.current.length,
        loop,
      });
      const visible = reported.length > 0 ? reported : derived;
      setInView(visible);
      /* One slide of BUFFER on each side, so a drag never starts in an empty box: by the time a
       * neighbour is visible enough to be dragged onto, its content has already mounted. */
      let grew = false;
      /* Flattened to ONE loop rather than a nested pair, so the buffer widths stay a data decision:
       * `-1, 0, +1` is the buffer, and a change to it is a change to that array. */
      const withBuffer = visible.flatMap((index) => [index - 1, index, index + 1]);
      for (const near of withBuffer) {
        if (near < 0 || seenRef.current.has(near)) continue;
        seenRef.current.add(near);
        grew = true;
      }
      if (grew) forceSeen();
    };
    read();
    api.on("slidesInView", read).on("reInit", read).on("select", read);
    return () => {
      api.off("slidesInView", read).off("reInit", read).off("select", read);
    };
    /* `loop` is a DEP rather than a ref like `perView` beside it, because it is the one input here
     * that changes what a page SHOWS without changing what it owns — a stale read would keep the
     * clamped (trimmed) window on a rail that now wraps, and the fallback is only ever consulted in
     * the frame before the observer reports, i.e. exactly when a ref would still be catching up. */
  }, [api, loop]);

  const onReachEndRef = React.useRef(onReachEnd);
  onReachEndRef.current = onReachEnd;
  const reachedRef = React.useRef(-1);
  React.useEffect(() => {
    if (!onReachEndRef.current || total === 0) return;
    if (!inView.includes(total - 1)) return;
    if (reachedRef.current === total) return;
    reachedRef.current = total;
    onReachEndRef.current();
  }, [inView, total]);

  /* ── autoplay ───────────────────────────────────────────────────────────────────────────────── */

  /* `wanted` is the user's setting; `playing` is what is actually running. They are separate because
   * hover, focus and a hidden tab suspend WITHOUT clearing the setting, while the pause button and
   * `stopOnInteraction` clear it. Collapsing them into one flag is how a carousel forgets to resume. */
  const [wanted, setWanted] = React.useState(false);
  /* What the autoplay live region says, and `undefined` means "nothing yet".
   *
   * The user's own SETTING rather than `playing`, because `playing` also drops on hover, on focus and
   * on a hidden tab — announcing "autoplay paused" because a pointer crossed the slide would be three
   * false announcements per sweep. Only the button and `stopOnInteraction` write this. */
  const [announcedAutoplay, setAnnouncedAutoplay] = React.useState<boolean | undefined>(undefined);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);

  useIsomorphicLayoutEffect(() => {
    setWanted(autoplay !== null && !reducedMotion);
  }, [autoplay !== null, reducedMotion]);

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const suspended = (autoplay?.pauseOnHover !== false && hovered) || (autoplay?.pauseOnFocus !== false && focused) || hidden;
  const playing = autoplay !== null && wanted && !suspended && !reducedMotion;

  React.useEffect(() => {
    if (!api || !playing || !autoplay || total < 2) return;
    const id = globalThis.setTimeout(() => {
      reasonRef.current = "autoplay";
      if (api.canScrollNext()) api.scrollNext();
      else api.scrollTo(0);
    }, autoplay.delay);
    return () => globalThis.clearTimeout(id);
  }, [api, playing, autoplay?.delay, activeIndex, total]);

  /* ── aspect: "auto" ─────────────────────────────────────────────────────────────────────────── */

  const [autoHeight, setAutoHeight] = React.useState<number | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!api || aspect !== "auto") return;
    const nodes = api.slideNodes();
    const node = nodes[activeIndex];
    if (!node || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      /* rAF-guarded because mounting a slide's content changes its height, which re-measures, which
       * can `reInit` the engine, which re-measures again. Without the guard that is a loop. */
      frame = requestAnimationFrame(() => setAutoHeight(node.offsetHeight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [api, aspect, activeIndex, inView]);

  /* ── effect: "fade" ─────────────────────────────────────────────────────────────────────────── */

  const perView = slides.perView;

  /**
   * A fading RAIL lays its own page out, because the plugin paints what a page OWNS and a page is
   * defined by what it SHOWS. Same split `effect="scale"` had, one site further on.
   *
   * `embla-carousel-fade`'s `setOpacity` iterates `slideRegistry[snap]`, so the ragged last page of
   * seven slides three-at-a-time — registry `[6]`, window `[4,5,6]` — lit ONE card and left two
   * thirds of the window bare, with the `arrows="overlay"` chip stranded on the page background
   * beside it. Trimming or not trimming the snap only chose which edge the hole sat on (measured at
   * 4/3 in an 1800px window: the card at x 1200 trimmed, x 0 untrimmed). Neither fills it, because
   * filling it means showing `[4,5,6]` while page 2 showed `[3,4,5]` — an OVERLAP, which a sliding
   * track serves by carrying card 4 from column 1 to column 0 and a cross-fade has no motion to
   * serve at all.
   *
   * **A turn cross-fades two LAYERS, not N slides.** The page being left is painted at `1 - r`, the
   * page arriving at `r`, each at its own offset, and every element on screen rides that one ramp —
   * so a viewer reads ONE dissolve, nothing moves, and which cards the two pages happen to share
   * stays an implementation detail nobody can count.
   *
   * Two things make it exact rather than merely even, and both are load-bearing:
   *
   *  1. **A card shown by both pages gets a STAND-IN.** One DOM node cannot be in two columns at
   *     once, so the arriving half of a carried card is a `cloneNode(true)` living in an `inert`
   *     overlay (`data-carousel="fade-layer"`), positioned at the column it is arriving AT while the
   *     real node fades out where it stands. The real node changes column in the single frame `r`
   *     reaches 1 — where the stand-in it replaces is pixel-identical to it, so the swap has nothing
   *     to see — and the stand-in is removed in that same frame. The stand-in is the ARRIVING half on
   *     purpose: it is therefore created at `opacity: 0`, so its appearance can never pop, and at
   *     rest there are zero of them and no overlay in the DOM at all — a pixel baseline, and a
   *     consumer's snapshot, sees exactly the markup that shipped before this existed.
   *  2. **The two layers composite ADDITIVELY** (`mix-blend-mode: plus-lighter` on every
   *     participant, inside an `isolation: isolate` viewport), because two stacked elements at
   *     complementary opacity do NOT make a cross-fade: source-over gives
   *     `αo = r + (1 - r)²`, which is 0.75 at the midpoint — the page background comes through 25%
   *     and the whole window washes out and back. `plus-lighter` is CSS's spelling of the Porter-Duff
   *     PLUS operator, so it adds premultiplied colour AND alpha: `αo = min(1, r + (1 - r)) = 1`,
   *     i.e. the composite is `r·B + (1 - r)·A` exactly, at every pixel and every frame. `isolate` is
   *     not optional beside it — without a group to add INTO, the cards would add to the page itself
   *     and the whole viewport would bloom. A browser too old for the value ignores the declaration
   *     and gets the 25% dip, which is what every other cross-fade on the web already does.
   *
   * What this replaces, and why — a `|1 - 2r|` double half-fade on the carried cards, so that they
   * "did what both pages do". It reads as a blink, and the trace says why (sink at `perView: 3`,
   * seven items, the `[3,4,5]` → `[4,5,6]` turn, one arrow press, per frame):
   *
   * ```
   * f 0  ink=3.00   —     —     —    1.00  1.00  1.00   0     rest
   * f12  ink=1.02   —     —     —    0.51  0.01  0.01  0.49   the window is a THIRD full
   * f13  ink=1.18   —     —     —    0.45  0.09  0.09  0.55   227px column jump, at 9% not 0%
   * f50  ink=3.00   —     —     —    0.00  1.00  1.00  1.00   rest
   * ```
   *
   * Three separate defects in one expression: the window nearly EMPTIED mid-turn (3.00 → 1.02 of
   * ink, reported 2026-08-20 as "sometimes flashing"); the ramps were out of PHASE — at f12 the
   * leaving card was 0.51 and the arriving one 0.49, a correct cross-fade, while the two carried
   * cards had already finished a whole out-and-in ("fade of each item is not fire at the same
   * time"); and the halves were ASYMMETRIC, because `|1 - 2r|` doubles the rate of a ramp that is
   * itself ease-out — 12 frames out against 38 back. The column switch was meant to hide in the
   * zero crossing and did not: the ramp moves ~0.09 per frame there, so the jump landed at 9%
   * opacity, which is a faint card sliding sideways — the exact thing `|1 - 2r|` existed to remove.
   * (The shape BEFORE that one glided the shared cards at `opacity: 1`, and lost to what the turn
   * looked like: "2 move and only 1 fade". Nothing here brings that back — no participant moves.)
   *
   * Three things it deliberately does NOT do:
   *
   *  - **It does not read the plugin's opacities back off the DOM.** That was the first shape, and it
   *    feeds back: a slide shown by two pages gets our MAX written onto it, and the moment the engine
   *    settles the plugin stops writing, so the next read takes our own value for the page's and the
   *    whole first page lights up. Everything here is derived from `api.scrollProgress()` — which the
   *    plugin itself overrides to its own page-space progress, so a drag drives this as well as a
   *    press does.
   *  - **It does not re-derive the geometry.** A slide's column is the cumulative width of the slides
   *    before it in the window, so a variable-width rail (`item.className="basis-auto w-72"`) lands
   *    right for the same reason a uniform one does, and there is no pitch constant to keep in step
   *    with `--carousel-basis`. The stand-in is sized from the same measurement, which is why it
   *    needs no second layout pass to sit exactly where its card sat. The one thing that measurement
   *    does NOT carry is its own origin — it is container-relative and the overlay hangs off the
   *    viewport — so the delta between the two boxes is measured once and rides the layer (`origin`).
   *  - **It does not touch a slide no page is showing.** Those stay parked where the plugin put them
   *    (`containerRect.width + 2`, at `opacity: 0`), which is also what keeps this a patch over the
   *    plugin rather than a second copy of it: the engine translate stays parked by `disableScroll`,
   *    and the drag physics and the settle test stay the plugin's.
   *
   * `loop` is out of scope here and keeps the plugin's own paint — a wrapped window (`[6,0,1]`) needs
   * the loop shift the plugin's `disableScroll` has already cleared out of `slideLooper`, which is a
   * third layout to get right rather than a branch. The dev warning says so; a looped rail whose
   * items divide by `perView` has no ragged page and never notices. `perView: 1` is out of scope for
   * the opposite reason: its pages are always disjoint, so there is nothing to carry and no defect to
   * fix — it keeps the plugin's stacked pair, and therefore the classic 25% midpoint dip that (2)
   * removes above one slide per view.
   */
  React.useEffect(() => {
    if (!api || effect !== "fade" || perView < 2 || loop) return;
    /** Per page, the slides it SHOWS — a Set, because every read of it is a membership test. */
    let windows: Set<number>[] = [];
    /** Per page, the translate that brings its window's LEAD slide to the leading edge. ONE value for
     *  the whole page: translating every slide of a window by the same amount preserves the pitch the
     *  browser already laid out, which is what makes this exact for a variable-width rail too. */
    let offsets: number[] = [];
    /** Per slide, where the flex layout put it and how big its box is — everything a stand-in needs to
     *  stand exactly where its card stands, without a second layout pass. */
    let natural: number[] = [];
    let boxes: { main: number; cross: number }[] = [];
    /** The container's origin, relative to the overlay's containing block (the viewport). They are
     *  NOT the same box, and that is what put every stand-in one half-gutter off its column: the
     *  geometry above is the FLEX layout's, i.e. measured in container space, while the overlay is
     *  positioned against the viewport — and `GAP_X`/`GAP_Y` inset the container by the half-gutter
     *  each slide's own `px-*`/`py-*` pays back. Measured: a ghost at x 404.00 for a card that comes
     *  to rest at 400.01, so the middle column carried its leaving card and the arriving stand-in
     *  4px apart under `plus-lighter` — read (correctly) as the column's width flashing, since what
     *  walks is its EDGES. Zero at `gap: "none"`, which is why it went unseen for so long, and zero
     *  in jsdom, where the stub reports `left: 0` for both boxes — so no unit test can ever hold
     *  this. It rides the LAYER rather than each ghost's `position`: one site, both axes, and the
     *  container arithmetic stays honest in the space it was measured in. */
    let origin = { x: 0, y: 0 };

    const axis = vertical ? "Y" : "X";
    const root = api.rootNode();
    /* The stand-ins' overlay. Built here and appended only when a turn needs it, so the resting DOM is
       byte-identical to what shipped before stand-ins existed. `inert` covers the whole subtree, which
       is what keeps a clone out of the tab order and out of the accessibility tree — the two things a
       duplicated card must never be in. */
    const layer = document.createElement("div");
    layer.dataset.carousel = "fade-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.setAttribute("inert", "");
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none;";
    const ghosts = new Map<number, HTMLElement>();
    /** The `from → to` pair the current stand-ins were built for; a turn that changes pairs mid-flight
     *  (a second press, a drag reversed) rebuilds them rather than repositioning them. */
    let pair = "";

    const clearGhosts = () => {
      for (const ghost of ghosts.values()) ghost.remove();
      ghosts.clear();
      layer.remove();
      pair = "";
    };

    const measure = () => {
      const registry = readSnapRegistry(api);
      const nodes = api.slideNodes();
      const total = nodes.length;
      /* A rect delta, not a constant off the gap map: it is exact, it is fractional, and it covers
         both axes and any future inset without a second table to keep in step. Safe to read here
         for the same reason the boxes are — the container is never transformed on this path
         (`disableScroll` parks the engine translate, and `loop` is out of scope above). */
      const rootRect = root.getBoundingClientRect();
      const containerRect = api.containerNode().getBoundingClientRect();
      origin = { x: containerRect.left - rootRect.left, y: containerRect.top - rootRect.top };
      /* FRACTIONAL sizes, from the rect — not `offsetWidth`. A slide's basis is `100% / perView`, so
         at three-per-view its box is 226.66px and every integer read of it drifts: the first shape of
         this accumulated `offsetWidth` and landed a page's third card 1px off its natural pitch, which
         is a visible seam between two cards AND 126 pixel baselines' worth of noise. A translate does
         not change a rect's WIDTH, so these are safe to read while our own transforms are applied. */
      boxes = nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return vertical ? { main: rect.height, cross: rect.width } : { main: rect.width, cross: rect.height };
      });
      /* Cumulative sizes ARE the flex layout: a row of items is placed at the running sum of the ones
         before it, so this reproduces the browser's own fractional positions without reading them. */
      natural = boxes.map((_, index) => boxes.slice(0, index).reduce((sum, box) => sum + box.main, 0));
      windows = api.scrollSnapList().map((_, snap) => new Set(visibleIndexes({ registry, snap, perView, total, loop: false })));
      offsets = windows.map((shown) => -(natural[[...shown][0] ?? 0] ?? 0));
    };

    /** A stand-in for one carried card, at the column it is arriving at. */
    const buildGhost = (index: number, snap: number): HTMLElement | null => {
      const source = api.slideNodes()[index];
      const box = boxes[index];
      if (!source || !box) return null;
      const ghost = source.cloneNode(true) as HTMLElement;
      /* NOT `data-carousel="slide"` — a stand-in must not answer a query for the real thing, ours or a
         consumer's — and none of the slide's a11y furniture comes with it: the `inert` layer already
         hides the subtree, and a second element announcing "slide 5 of 7" is worse than silence. */
      ghost.dataset.carousel = "slide-ghost";
      /* Which card it stands in for. Not needed to paint — it is what lets the pixel gate pair a
         stand-in with the real node's resting rect without re-deriving the window, and what makes
         the overlay readable in devtools. */
      ghost.dataset.carouselGhostFor = String(index);
      for (const name of ["role", "aria-roledescription", "aria-label", "inert", "id"]) ghost.removeAttribute(name);
      /* Every id INSIDE it, gone, and that is not tidiness: `getElementById` and every
         `aria-labelledby`/`for`/`aria-controls` in the document resolve to the FIRST match in tree
         order, so a slide carrying a Field would spend the turn pointing its real label, and its real
         error message, at a clone. */
      for (const owner of ghost.querySelectorAll("[id]")) owner.removeAttribute("id");
      /* A clone copies ATTRIBUTES, not live state, so a `<canvas>` arrives blank — a chart card would
         dissolve into an empty box. Copying the bitmap is three lines. A WebGL surface without
         `preserveDrawingBuffer` still reads blank; that is the plugin's limit too, and not worth a
         second renderer. */
      const sources = source.querySelectorAll("canvas");
      for (const [i, canvas] of [...ghost.querySelectorAll("canvas")].entries()) {
        const original = sources[i];
        if (!original || original.width === 0 || original.height === 0) continue;
        try {
          canvas.getContext("2d")?.drawImage(original, 0, 0);
        } catch {
          /* A tainted or context-less canvas: leave the clone as it came. */
        }
      }
      const position = (natural[index] ?? 0) + (offsets[snap] ?? 0);
      ghost.style.position = "absolute";
      ghost.style.left = "0";
      ghost.style.top = "0";
      ghost.style.width = `${vertical ? box.cross : box.main}px`;
      ghost.style.height = `${vertical ? box.main : box.cross}px`;
      ghost.style.transform = `translate${axis}(${Math.round(position * 100) / 100}px)`;
      ghost.style.opacity = "0";
      ghost.style.mixBlendMode = "plus-lighter";
      ghost.style.pointerEvents = "none";
      return ghost;
    };

    const write = (node: HTMLElement, opacity: number, offset: number, additive: boolean) => {
      node.style.opacity = String(Math.round(opacity * 100) / 100);
      node.style.transform = `translate${axis}(${Math.round(offset * 100) / 100}px)`;
      /* The plugin's own threshold, kept verbatim: a card past half opacity takes the pointer, and
         the one dissolving behind it must not. */
      node.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
      node.style.mixBlendMode = additive ? "plus-lighter" : "";
    };

    const paint = () => {
      const pages = windows.length;
      if (pages === 0) return;
      /* Page-space position of the travel. The plugin publishes progress across `pages - 1` gaps, so
         multiplying by that count reads it back as "which pair of pages are we between, and how far".
         A single page has no gap and no travel — `at` pins to 0 and every ratio below is that page's. */
      const at = Math.min(Math.max(api.scrollProgress() * Math.max(1, pages - 1), 0), pages - 1);
      const from = Math.floor(at);
      const to = Math.min(from + 1, pages - 1);
      /* SNAPPED to the ends, because the plugin's ramp is asymptotic — it settles at 0.999, never at 1
         (`fadeVelocity *= fadeFriction` every frame). Left raw, a resting page carries that residue
         into the geometry as well as the paint: the carried cards came to rest 0.6px short of their
         column and every off-page slide held `opacity: 0.01`. Neither is defensible in a baseline
         taken at rest. */
      const raw = at - from;
      const ratio = raw < REST_EPSILON ? 0 : raw > 1 - REST_EPSILON ? 1 : raw;
      const turning = ratio > 0 && ratio < 1;
      /* `ratio === 1` is the turn's LAST frame, not a state of its own: it is painted as rest on the
         page arrived at, which is what moves a carried card to its new column and drops its stand-in
         in one frame. `settle` lands the same state from the other side, so a run whose ramp never
         crosses `1 - ε` finishes just as square. */
      const settledOn = ratio === 1 ? to : from;

      if (!turning) clearGhosts();
      else {
        const key = `${from}>${to}`;
        if (key !== pair) {
          clearGhosts();
          pair = key;
        }
      }
      /* The group the two layers add INTO, and only while there are two. Without it `plus-lighter`
         adds to the page instead and the window blooms. */
      root.style.isolation = turning ? "isolate" : "";

      for (const [index, node] of api.slideNodes().entries()) {
        /* The additive group comes off EVERY slide at rest, before the membership test below — a slide
           that has left the two windows is skipped from here on, and the plugin, which owns its opacity
           and its transform from then on, has never heard of `mix-blend-mode`. So this is the one
           declaration of ours that cannot heal itself: measured after an interrupted turn (out to the
           ragged page, back, forward again), THREE slides came to rest still carrying it. Harmless at
           `opacity: 0` and lethal the moment anything paints them, and it made the resting DOM stop
           being byte-identical to the one that shipped before stand-ins existed — which is a claim the
           baselines rest on. */
        if (!turning) node.style.mixBlendMode = "";
        const leaving = windows[from]?.has(index) ?? false;
        const arriving = windows[to]?.has(index) ?? false;
        if (!leaving && !arriving) continue;

        if (!turning) {
          const shown = windows[settledOn]?.has(index) ?? false;
          write(node, shown ? 1 : 0, offsets[shown ? settledOn : leaving ? from : to] ?? 0, false);
          continue;
        }

        if (leaving && arriving) {
          let ghost = ghosts.get(index);
          if (!ghost) {
            ghost = buildGhost(index, to) ?? undefined;
            if (ghost) {
              ghosts.set(index, ghost);
              if (!layer.isConnected) root.append(layer);
              layer.append(ghost);
            }
          }
          if (ghost) ghost.style.opacity = String(Math.round(ratio * 100) / 100);
        }
        write(node, leaving ? 1 - ratio : ratio, offsets[leaving ? from : to] ?? 0, true);
      }
    };

    const relayout = () => {
      /* A remeasure invalidates every stand-in's column and box, so they go rather than move: `reInit`
         is a resize or a new item list, not a frame of a turn. */
      clearGhosts();
      measure();
      /* Applied here rather than in `buildGhost`, so a ghost's `position` stays a pure statement
         about the flex layout and there is exactly one place the two coordinate spaces meet. */
      layer.style.transform = `translate(${Math.round(origin.x * 100) / 100}px, ${Math.round(origin.y * 100) / 100}px)`;
      paint();
    };
    /* Synchronous first paint, like the scale ramp: a pixel baseline is taken at rest and must never
       catch the frame before this ran. */
    relayout();
    /* `settle` as well as `scroll`, because the ramp is asymptotic and the engine stops its loop the
       frame it decides it has arrived — without it the LAST paint can be the one before rest, and that
       is the frame a pixel baseline would catch. */
    api.on("scroll", paint).on("select", paint).on("settle", paint).on("reInit", relayout);
    return () => {
      api.off("scroll", paint).off("select", paint).off("settle", paint).off("reInit", relayout);
      clearGhosts();
      root.style.isolation = "";
      /* Hand the slides back. Switching `effect` away rebuilds the engine, and the plugin's own
         `destroy` clears the styles it wrote — but ours were written after it, so on that frame they
         would be the ones left behind: every off-page slide stuck at `opacity: 0`. */
      for (const node of api.slideNodes()) {
        node.style.opacity = "";
        node.style.transform = "";
        node.style.pointerEvents = "";
        node.style.mixBlendMode = "";
      }
    };
  }, [api, effect, loop, perView, vertical]);

  /* ── effect: "scale" ────────────────────────────────────────────────────────────────────────── */

  React.useEffect(() => {
    if (!api || effect !== "scale") return;
    /* The depth cue is per PAGE, not per slide: every slide the current page SHOWS is full size and
     * everything off-page is shrunk. That distinction only exists above `perView: 1`, and getting it
     * wrong was silent — this read `scrollSnapList()[slideIndex]`, indexing a SNAP table by a SLIDE
     * index (see engine.ts § the snap ↔ item map). Two ways it went wrong at `perView: 2`, both live
     * on the Testimonials story: an index past the last page fell back to `?? 0` and so scaled with
     * page 1 FOREVER, and an in-range one read its neighbour's page. Measured at rest over three
     * quotes it published 1 · 0.92 · 1 — the card ON SCREEN beside the active one shrunk, the
     * OFF-SCREEN one full size, i.e. exactly inverted.
     *
     * SHOWS, not OWNS, and the two are different tables: `registry[0]` is `[0]` while three slides
     * are on screen, so scaling by ownership renders a page with one full-size card and two shrunk
     * ones. `containScroll: "trimSnaps"` is what separates them — the last page overlaps its
     * predecessor rather than scrolling into empty space, so its slides are shown by two pages and
     * owned by one. `visibleIndexes` is the engine-backed answer the in-view window already uses.
     *
     * And a LOOPING page's window is that same table read the other way: it WRAPS instead of being
     * clamped, so four slides three-at-a-time show `[3, 0, 1]` on page 2. Reading the clamped window
     * there put slide 0 off-page and the off-screen slide 2 on it, and published 1 · 0.95 · 1 across
     * a page whose middle card IS slide 0 — the reported "why is the middle one smaller". That is
     * `visibleIndexes`' job now (it takes `loop`), not something to re-derive here. */
    let arcs: (readonly [number, number])[] = [];
    let rate = 1;
    const measure = () => {
      const snaps = api.scrollSnapList();
      const registry = readSnapRegistry(api);
      const total = api.slideNodes().length;
      /* Progress → ramp position. Progress spans 0…1 across the whole track, so ONE page is
       * `1 / (snaps - 1)` of it and that reciprocal is what turns a progress delta into "pages away".
       * The old multiplier was `snaps.length`, one MORE than that, so a neighbouring page was already
       * past the clamp before the drag began and the ramp only ever rendered its two endpoints. */
      rate = Math.max(1, snaps.length - 1) / RAMP;
      /* Slide → the ARC of progress over which it is on screen, as `[start, span]`. Not a SET of the
       * pages that show it: a slide shown by two consecutive pages is on screen for the whole travel
       * BETWEEN them, and taking the nearest page instead makes it dip and recover mid-turn — 1 → 0.95
       * → 1 on a card that never left the window, reported as "blue and green scale back and forth
       * one time". The run of pages showing a slide is contiguous by construction, so the arc is what
       * that run spans and everything inside it is distance ZERO. */
      const showing = Array.from({ length: total }, (): number[] => []);
      for (const [snap, at] of snaps.entries()) {
        const shown = visibleIndexes({ registry, snap, perView, total, loop });
        for (const index of shown) showing[index]?.push(at);
      }
      arcs = showing.map((pages, index) => {
        /* A slide no page claims cannot happen through `visibleIndexes`, but a defensive registry read
         * can degrade to the identity one — so fall back to the page that OWNS it rather than to an
         * empty list, which would read as "always on screen" and never shrink. */
        // eslint-disable-next-line unicorn/no-array-sort -- `toSorted` needs ES2023; the lib target is ES2021. The spread already copies, so `sort` mutates nothing.
        const at = pages.length > 0 ? [...pages].sort((a: number, b: number) => a - b) : [snaps[snapForIndex(registry, index)] ?? 0];
        const first = at[0] ?? 0;
        const last = at.at(-1) ?? first;
        /* Looping, the run can WRAP — a slide shown by the last page and the first two has progresses
         * like 0.9, 0, 0.1, whose min and max are the two ends of the hole rather than of the arc. The
         * arc is therefore whatever is left after the widest gap is removed, and the widest gap on a
         * non-wrapping run is always the one that closes the circle, so this reduces to `[first, last]`
         * on its own — no branch needed. */
        if (!loop) return [first, last - first] as const;
        /* Shown by EVERY page ⇒ never off screen, so the arc is the whole track. Only reachable while
         * looping (`perView >= total`, or a short rail at `step: 1`): un-looped, such a run already
         * spans every snap and the arithmetic below is never asked. Without it the wrap SEAM — the
         * travel from the last page back to the first — reads as the widest gap and shrinks a card
         * that never left the window. */
        if (at.length >= snaps.length) return [0, 1] as const;
        let gapAt = 0;
        let widest = first + 1 - last;
        for (const [i, value] of at.entries()) {
          const previous = at[i - 1];
          if (previous !== undefined && value - previous > widest) {
            widest = value - previous;
            gapAt = i;
          }
        }
        const from = at[gapAt] ?? first;
        return [from, 1 - widest] as const;
      });
    };
    const paint = () => {
      const progress = api.scrollProgress();
      for (const [index, node] of api.slideNodes().entries()) {
        const [from, span] = arcs[index] ?? [0, 0];
        /* Distance from the ARC, not from a page: zero anywhere inside it, and outside it whichever
         * end is nearer. Looping, `1 - r` is the way round the back — the first page sits at 0 while
         * the engine reads ~0.98 approaching it from the last, so a straight subtraction calls the
         * page under the cursor a whole track away and the rail goes lopsided about its own centre. */
        const r = loop ? progress - from - Math.floor(progress - from) : progress - from;
        let delta = 0;
        if (r < 0) delta = -r;
        else if (r > span) delta = loop ? Math.min(r - span, 1 - r) : r - span;
        const distance = Math.min(1, delta * rate);
        /* The FINAL scale is computed here, not in CSS: `abs()` in a `calc()` is too new to rely on,
         * and a var carrying a signed offset would need it. One number, one plain `scale-[var(…)]`. */
        node.style.setProperty("--carousel-scale", String(1 - distance * 0.08));
      }
    };
    /* `reInit` is the only one that can change the PAGE map (a resize, a new `perView`, appended
     * items); `scroll` and `select` only move within it, so they repaint against the built table. */
    const relayout = () => {
      measure();
      paint();
    };
    /* `select` and `reInit` as well as `scroll`, and all of them synchronous, so the FIRST paint is
     * already the final one — a pixel baseline is taken at rest and must not catch a mid-tween frame. */
    relayout();
    api.on("scroll", paint).on("select", paint).on("reInit", relayout);
    return () => {
      api.off("scroll", paint).off("select", paint).off("reInit", relayout);
    };
    /* `slides.perView` is a DEP rather than a ref read, unlike everywhere else in this file: it is a
     * CSS basis and not an engine option, so changing it alone fires no `reInit` and the page map
     * would silently keep the old window. */
  }, [api, effect, loop, perView]);

  /* ── keyboard ───────────────────────────────────────────────────────────────────────────────── */

  const rootRef = React.useRef<HTMLElement | null>(null);
  const viewportElRef = React.useRef<HTMLDivElement | null>(null);

  const setViewport = React.useCallback(
    (node: HTMLDivElement | null) => {
      viewportElRef.current = node;
      viewportRef(node);
    },
    [viewportRef]
  );

  const step = React.useCallback(
    (direction: 1 | -1, reason: CarouselChangeReason) => {
      if (!api) return;
      reasonRef.current = reason;
      if (direction === 1) api.scrollNext();
      else api.scrollPrev();
      if (autoplay?.stopOnInteraction) setWanted(false);
    },
    [api, autoplay?.stopOnInteraction]
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    /* Only when the key ORIGINATES on the viewport or on one of our own controls. The reference
     * captures on the root, which steals ArrowLeft/Right from any `<input>`, `<select>` or
     * contenteditable a slide happens to contain. */
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const owned = target === viewportElRef.current || target.closest("[data-carousel-control]") !== null;
    if (!owned) return;

    const prevKey = vertical ? "ArrowUp" : "ArrowLeft";
    const nextKey = vertical ? "ArrowDown" : "ArrowRight";
    switch (event.key) {
      case prevKey: {
        event.preventDefault();
        step(-1, "keyboard");

        break;
      }
      case nextKey: {
        event.preventDefault();
        step(1, "keyboard");

        break;
      }
      case "Home": {
        event.preventDefault();
        reasonRef.current = "keyboard";
        api?.scrollTo(0);

        break;
      }
      case "End": {
        event.preventDefault();
        reasonRef.current = "keyboard";
        api?.scrollTo(snapCount - 1);

        break;
      }
      // No default
    }
  };

  /* ── dev warnings ───────────────────────────────────────────────────────────────────────────── */

  const hasName = Boolean(props["aria-label"] ?? props["aria-labelledby"]);
  warnNeedsName("Carousel", hasName, "`aria-label` or `aria-labelledby`");
  warnPositiveInt("Carousel", "slides.perView", slidesProp === false ? undefined : slidesProp?.perView);
  warnPositiveInt("Carousel", "slides.step", slidesProp === false ? undefined : slidesProp?.step);
  warnPositiveInt("Carousel", "thumbnails.perView", thumbnailsProp === false ? undefined : thumbnailsProp?.perView);
  if (process.env.NODE_ENV !== "production") {
    /* Read from the PROP, not from `slides` — `resolveSlides` has already pinned the resolved values,
       so a warning that tested those could never fire again. The warning reports what the CALLER
       asked for; the pin is what the component did about it. A ragged last page (`items.length` not a
       multiple of `perView`) is deliberately NOT warned: it is defined behaviour — the tail cards sit
       flush at the leading edge — and `items` grows at runtime through `onReachEnd`, so a warning
       there would blink on and off with the data rather than reporting a mistake. */
    const asked = slidesProp === false || slidesProp === undefined ? null : slidesProp;
    if (effect === "fade" && asked !== null && (asked.peek === true || (asked.step !== undefined && Math.round(asked.step) !== slides.perView))) {
      devWarn(
        'Carousel: `effect="fade"` cross-fades a whole PAGE, so a page must be whole — `slides.step` is pinned to `slides.perView` and `slides.peek` is ignored. A rail itself is fine.'
      );
    }
    /* The one fading-rail shape still painted by the plugin alone, so the one that can still show a
       partial page. A LOOPED window wraps (`[6,0,1]`) and needs the loop shift the plugin has already
       cleared out of `slideLooper` — a third layout rather than a branch. Divisible items have no
       ragged page, so the warning is scoped to the case that actually renders wrong. */
    if (effect === "fade" && loop && slides.perView > 1 && total % slides.perView !== 0) {
      devWarn(
        'Carousel: `effect="fade"` with `loop` and `slides.perView > 1` shows a PARTIAL last page when `items.length` is not a multiple of `slides.perView` — the wrapped window is the plugin\'s to paint, not ours. Drop `loop`, or make the count divide.'
      );
    }
    if (autoplay && autoplay.control === "none") {
      devWarn(
        'Carousel: `autoplay.control="none"` removes the pause button. WCAG 2.2.2 requires a pause mechanism for content that moves for more than 5s, so render your own — hover and focus pausing do not discharge it.'
      );
    }
    if (thumbs && items.every((i) => i.thumb === undefined)) {
      devWarn("Carousel: `thumbnails` is set but no item carries a `thumb`, so the strip renders nothing.");
    }
  }

  if (total === 0) return null;

  /* ── derived render config ──────────────────────────────────────────────────────────────────── */

  /* One PAGE means nothing can move, which is not the same as one item: three items three-per-view
   * is a single page, and it used to draw three dots and two permanently dead arrows. */
  const single = snapCount <= 1;
  const showArrows = arrows !== "none" && !single;
  const showIndicator = indicator !== "none" && !single;
  /* Whether the pips are pages or slides. Only the COPY turns on it — the count is `snapCount` either
   * way — because a pip that steps three slides at a time is not "slide 2 of 4" to anybody. */
  const grouped = snapCount !== total;
  const canPrev = api ? bounds.prev : loop || activeSnap > 0;
  const canNext = api ? bounds.next : loop || activeSnap < snapCount - 1;
  /* A share of the CONTAINER, which is one gutter wider than the window — so this is a share of
     `view + gap`, i.e. exactly one pitch. See `GAP_X`: the gutter is inside the slide, so nothing is
     subtracted here and the sum of `perView` slides fills the window edge to edge. */
  const basis = `${(100 / slides.perView) * (slides.peek ? PEEK_FACTOR : 1)}%`;
  const PrevIcon = vertical ? ChevronUpIcon : ChevronLeftIcon;
  const NextIcon = vertical ? ChevronDownIcon : ChevronRightIcon;
  const overlayIndicator = indicatorPlacement === "overlay";
  /* The RAILED strip: vertical travel plus an overlay strip is the one combination where the pips
     and the `next` arrow are pinned to the same point, so the strip moves to the right edge and
     stacks. See `STRIP_Y` for why the strip is what yields. */
  const railed = vertical && overlayIndicator;
  /* Which arrow box every control on this carousel wears, decided once. `overlay` is the only
     placement that puts a control over the caller's media, and the on-media chip is a 90%-opaque
     surface — on a page background it is an invisible smudge. See `indicator.ts`'s ARROW note. */
  const onMedia = arrows === "overlay";
  const arrowBox = onMedia ? ARROW_CHIP : ARROW_BOX;

  const arrowButton = (direction: 1 | -1) => {
    const isNext = direction === 1;
    return (
      <button
        type="button"
        data-carousel-control=""
        aria-label={isNext ? t.next : t.previous}
        disabled={isNext ? !canNext : !canPrev}
        onClick={() => step(direction, "arrow")}
        className={cn(arrowBox, ARROW_SIZE[size], ARROW_GLYPH)}
      >
        {isNext ? <NextIcon aria-hidden="true" /> : <PrevIcon aria-hidden="true" />}
      </button>
    );
  };

  const indicatorStrip = (
    <div
      role="group"
      aria-label={t.slides}
      className={cn(
        /* The strip mirrors the axis it reports on, at BOTH placements — a dot row read left to right
           under a track that travels top to bottom describes the wrong journey, and `line`'s bars are
           worse than wrong: a bar NAMES the axis it divides, so horizontal ones under a vertical
           carousel divide a width nothing scrolls along. Where the column then SITS is
           `indicatorPlacement`'s business and nothing else's. */
        vertical ? STRIP_Y : STRIP,
        indicator === "line" ? STRIP_GAP_LINE[size] : STRIP_GAP[size],
        /* A bar strip divides its host evenly, so BELOW it takes the media's full width. Framed it
           must not: `w-full` made the pill paint edge-to-edge and `line + overlay` read as `line +
           below`. Bounded, it floats — which is UUI's construction and the fix for the defect the
           owner reported. */
        indicator === "line" &&
          (vertical ? (overlayIndicator ? STRIP_FRAMED_LINE_H[size] : "h-full") : overlayIndicator ? STRIP_FRAMED_LINE_W[size] : "w-full"),
        overlayIndicator && [STRIP_FRAMED, STRIP_FRAMED_PAD[size]]
      )}
    >
      {Array.from({ length: snapCount }, (_, snap) => {
        /* Keyed by the item the page LEADS with rather than by `snap`, so appending to `items` (which
         * `onReachEnd` invites) re-keys the pips the same way it re-keys the slides. */
        const lead = indexForSnap(registry, snap);
        return (
          <button
            key={items[lead]?.value ?? snap}
            type="button"
            data-carousel-control=""
            aria-label={grouped ? t.goToPage({ index: snap + 1, total: snapCount }) : t.goToSlide({ index: snap + 1, total })}
            aria-current={snap === activeSnap ? "true" : undefined}
            onClick={() => {
              reasonRef.current = "indicator";
              api?.scrollTo(snap);
              if (autoplay?.stopOnInteraction) setWanted(false);
            }}
            className={cn(
              PIP,
              indicator === "line" ? (vertical ? BAR_SIZE_Y[size] : BAR_SIZE[size]) : DOT_SIZE[size],
              snap === activeSnap ? PIP_ACTIVE : PIP_IDLE
            )}
          />
        );
      })}
    </div>
  );

  const floatingArrows = showArrows && (arrows === "overlay" || arrows === "outside");
  const inlineArrows = showArrows && arrows === "below";
  const footerRow = inlineArrows || (showIndicator && !overlayIndicator);
  /* The pager — the `outside` strip plus, when `arrows="below"`, the two inline arrows around it.
   * ONE node rendered in one of two places, because a vertical carousel's is not a footer: the strip
   * follows the travel, so the whole group becomes a COLUMN beside the media and the arrows stack
   * with it (up · dots · down), which is the same row read on the other axis. */
  const pager = footerRow ? (
    <div className={cn("flex justify-center gap-4", vertical ? ["flex-col items-center", STRIP_MARGIN_X[size]] : ["items-center", STRIP_MARGIN[size]])}>
      {inlineArrows && arrowButton(-1)}
      {showIndicator && !overlayIndicator && indicatorStrip}
      {inlineArrows && arrowButton(1)}
    </div>
  ) : null;
  /* Whether the media and the pager sit side by side. `items-stretch` on the row is what centres the
   * column on the MEDIA rather than on its own content. */
  const sideBySide = vertical && pager !== null;

  return (
    <section
      ref={rootRef}
      aria-roledescription={t.roleDescription}
      aria-label={props["aria-label"]}
      aria-labelledby={props["aria-labelledby"]}
      onKeyDown={onKeyDown}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      className={cn("relative w-full", className)}
    >
      {/* The live region is a SIBLING of the viewport, so an announcement does not scroll away with
          the slide it describes. `off` while playing: APG forbids announcing every auto-rotation. */}
      <div data-carousel-live="slide" aria-live={playing ? "off" : "polite"} aria-atomic="true" className="sr-only">
        {t.slideOf({ index: activeIndex + 1, total })}
      </div>

      {/* Autoplay's own state, in its OWN region — and wiring it is a bug fix.
          
          `t.paused` / `t.playing` shipped under the comment "announced when the toggle is used" and
          were read by nothing, so pressing pause changed an `aria-label` and announced no outcome: a
          screen-reader user heard the button's new name only if they happened to be on it. Found by
          `pnpm i18n:check`'s dead-key rule.
          
          A SECOND region rather than a line in the one above, because that one is `aria-live="off"`
          while playing — which is APG's rule for slide changes and exactly wrong for the event that
          says autoplay has resumed. `atomic` so the sentence is read whole. */}
      <div data-carousel-live="autoplay" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcedAutoplay === undefined ? "" : announcedAutoplay ? t.playing : t.paused}
      </div>

      {/*
        TWO nested positioning boxes, because there are two different frames a floating control can
        want, and the `<section>` is neither of them: it also holds the thumbnail strip and the footer
        row, so anything measured against IT is measured against the media PLUS whatever sits under
        the media. Both halves of the 2026-08-20 report are that one mistake — `items-center` put the
        overlay arrows half the footer's height below the media's centre (subtle horizontally, ~15px),
        and `justify-between` on the vertical axis pushed the `next` arrow clean out of the media and
        onto the dot strip. No inset fixes either: the footer's height is a number CSS cannot name.

        THE ARROW FRAME — media ＋ the `outside` gutter. It CARRIES that gutter rather than the root,
        which is what makes the vertical case work: an absolutely positioned child's containing block
        is the padding box, so `inset-0` here already spans the gutter and the arrows land in it with
        no negative offset at all — while the footer row, an in-flow SIBLING of this box, comes after
        the gutter instead of underneath the arrow that is standing in it.
      */}
      <div className={cn(sideBySide && "flex items-stretch")}>
        <div
          className={cn("relative", sideBySide && "min-w-0 flex-1", arrows === "outside" && !single && (vertical ? OUTSIDE_PAD_Y[size] : OUTSIDE_PAD[size]))}
        >
          {floatingArrows && (
            <div
              className={cn(
                "pointer-events-none absolute inset-0 z-1 flex items-center justify-between [&>*]:pointer-events-auto",
                vertical && "flex-col",
                arrows === "overlay" && (vertical ? ARROW_INSET_Y[size] : ARROW_INSET[size])
              )}
            >
              {arrowButton(-1)}
              {arrowButton(1)}
            </div>
          )}

          {/*
          THE MEDIA BOX — the media and nothing else, for the controls that must sit ON it: the
          autoplay toggle and the framed indicator pill. Both would otherwise inherit the frame's
          `outside` gutter and float in empty page beside the slides.
        */}
          <div className="relative">
            {/* Controls come BEFORE the viewport in the DOM even when they are painted over it — APG's
              own arrangement, and what keeps the reading order meaningful under `arrows="overlay"`. */}
            {autoplay?.control === "button" && (
              <button
                type="button"
                data-carousel-control=""
                aria-label={playing ? t.pause : t.play}
                onClick={() => {
                  setWanted((w) => {
                    setAnnouncedAutoplay(!w);
                    return !w;
                  });
                }}
                className={cn(arrowBox, ARROW_SIZE[size], ARROW_GLYPH, "absolute top-3 right-3 z-2")}
              >
                {playing ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
              </button>
            )}

            <div
              ref={setViewport}
              data-carousel="viewport"
              tabIndex={0}
              className={cn(
                /* `overflow-hidden` only — the CORNER lives on the slide BOX now. Untitled UI rounds each
               `Carousel.Item`, not the window: with a gap between slides that is the difference
               between four rounded cards and one rounded window full of square ones.

               `relative` is not layout: it is the containing block a fading rail's stand-in overlay
               (§ effect: "fade") is positioned against, and the group `plus-lighter` adds into. With
               no offsets of its own and no `z-index`, it creates no stacking context, so the arrows
               and the indicator — siblings OUTSIDE this box, at `z-1`/`z-2` — still paint over it. */
                "relative overflow-hidden outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                vertical ? "touch-pan-x" : "touch-pan-y",
                aspect !== "auto" && ASPECT[aspect]
              )}
              style={aspect === "auto" && autoHeight !== null ? { height: autoHeight } : undefined}
            >
              <div
                data-carousel="container"
                className={cn("flex", vertical ? ["flex-col", GAP_Y[slides.gap]] : ["h-full", GAP_X[slides.gap]], aspect === "auto" && "items-start")}
                style={{ ["--carousel-basis" as string]: basis }}
              >
                {items.map((item, index) => {
                  const mounted = keepMounted || item.keepMounted || seenRef.current.has(index);
                  const visible = inView.includes(index);
                  return (
                    <div
                      key={item.value}
                      data-carousel="slide"
                      role="group"
                      aria-roledescription={t.slideRoleDescription}
                      aria-label={item.ariaLabel ?? t.slideOf({ index: index + 1, total })}
                      /* `inert`, NOT `aria-hidden`: the latter breaks announcement of a partially visible
                     slide and does nothing about focus. This is what stops Tab escaping into an
                     off-screen slide's link. */
                      inert={!visible ? true : undefined}
                      /* The PITCH box: one slide's whole share of the track, gutter included. `item.className`
                     belongs here and nowhere else — its documented job is to size a variable-width rail
                     (`basis-auto w-72`), which only a flex ITEM can do. */
                      /* `min-h-0` beside `min-w-0`, because a flex item's automatic minimum applies to the
                     MAIN axis and vertical's main axis is the height: a card whose min-content height
                     exceeded its share floored the pitch (measured 88px against a 86.67px share at
                     `perView: 3`, so the third card overshot the window by 4px). Neither is a
                     no-op — each covers the axis the other cannot. */
                      className={cn(
                        "min-h-0 min-w-0 shrink-0 grow-0 basis-[var(--carousel-basis)]",
                        vertical ? PAD_Y[slides.gap] : PAD_X[slides.gap],
                        item.className
                      )}
                    >
                      <div
                        data-carousel="slide-box"
                        className={cn(SLIDE_BOX, effect === "scale" && "scale-[var(--carousel-scale,1)] transition-transform duration-100 ease-linear")}
                      >
                        {mounted ? (typeof item.content === "function" ? item.content() : item.content) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {showIndicator && overlayIndicator && (
              <div
                className={cn(
                  "pointer-events-none absolute z-1 flex justify-center [&>*]:pointer-events-auto",
                  /* Railed, the strip is centred DOWN the right edge; otherwise it is centred across the
                 bottom, which is where it has always sat. */
                  railed ? "inset-y-0 right-4 flex-col" : "inset-x-0 bottom-4"
                )}
              >
                {indicatorStrip}
              </div>
            )}
          </div>
        </div>
        {sideBySide && pager}
      </div>

      {thumbs && items.some((i) => i.thumb !== undefined) && (
        <CarouselThumbnailStrip
          items={items}
          activeIndex={activeIndex}
          perView={thumbs.perView}
          aspect={thumbs.aspect}
          size={size}
          groupLabel={t.thumbnails}
          slideLabel={(index) => t.goToSlide({ index, total })}
          onSelect={(index) => {
            reasonRef.current = "indicator";
            /* A thumb is one per ITEM — a picture of slide 3, not of page 2 — so it keeps `goToSlide`
             * and its index has to be translated to the page that owns it. */
            api?.scrollTo(snapForIndex(registry, index));
            if (autoplay?.stopOnInteraction) setWanted(false);
          }}
        />
      )}

      {!sideBySide && pager}
    </section>
  );
}

Carousel.displayName = "Carousel";
