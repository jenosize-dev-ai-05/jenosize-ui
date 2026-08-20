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
  DOT_SIZE,
  PIP,
  PIP_ACTIVE,
  PIP_IDLE,
  STRIP,
  STRIP_FRAMED,
  STRIP_FRAMED_LINE_W,
  STRIP_FRAMED_PAD,
  STRIP_GAP,
  STRIP_GAP_LINE,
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

const GAP: Record<NonNullable<CarouselSlidesResolved["gap"]>, string> = {
  none: "gap-0",
  sm: "gap-2",
  md: "gap-4",
  lg: "gap-6",
};

/** The strip's own vertical rhythm below the viewport, per size. */
const STRIP_MARGIN: Record<CarouselSize, string> = { sm: "mt-3", md: "mt-4", lg: "mt-5" };

/** `arrows="outside"` pads the ROOT and parks the buttons in the gutters, so nothing covers the
 *  media — the rail case, where a slide is a card the reader is meant to read. One step wider than
 *  the button so the gutter is not flush. */
const OUTSIDE_PAD: Record<CarouselSize, string> = { sm: "px-10", md: "px-12", lg: "px-14" };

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

function resolveSlides(slides: CarouselSlides | undefined): CarouselSlidesResolved {
  const o: Partial<CarouselSlidesResolved> = slides === false || slides === undefined ? {} : slides;
  const perView = Math.max(1, Math.round(o.perView ?? 1));
  /* `sm` (8px) is Untitled UI's `gap-2` — the only slide gap the reference states. It is invisible
     at `perView: 1` except mid-drag; a rail that wants more air passes `gap` explicitly. */
  return { perView, step: Math.max(1, Math.round(o.step ?? perView)), peek: o.peek ?? false, gap: o.gap ?? "sm" };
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
  /** Where the indicator sits. `"overlay"` also draws the framed pill. @default "below" */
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
  /** Transition treatment. `"fade"` implies one slide per view. @default "none" */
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
    indicatorPlacement = "below",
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
  const slides = resolveSlides(slidesProp);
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
  }, [api]);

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

  /* ── effect: "scale" ────────────────────────────────────────────────────────────────────────── */

  React.useEffect(() => {
    if (!api || effect !== "scale") return;
    const paint = () => {
      const progress = api.scrollProgress();
      const snaps = api.scrollSnapList();
      for (const [index, node] of api.slideNodes().entries()) {
        const snap = snaps[index] ?? 0;
        const distance = Math.min(1, Math.abs(snap - progress) * snaps.length);
        /* The FINAL scale is computed here, not in CSS: `abs()` in a `calc()` is too new to rely on,
         * and a var carrying a signed offset would need it. One number, one plain `scale-[var(…)]`. */
        node.style.setProperty("--carousel-scale", String(1 - distance * 0.08));
      }
    };
    /* `select` and `reInit` as well as `scroll`, and all of them synchronous, so the FIRST paint is
     * already the final one — a pixel baseline is taken at rest and must not catch a mid-tween frame. */
    paint();
    api.on("scroll", paint).on("select", paint).on("reInit", paint);
    return () => {
      api.off("scroll", paint).off("select", paint).off("reInit", paint);
    };
  }, [api, effect]);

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
    if (effect === "fade" && slides.perView > 1) {
      devWarn('Carousel: `effect="fade"` cross-fades slides in place, so it cannot show more than one at a time — `slides.perView` is ignored.');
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
  const basis = `${(100 / slides.perView) * (slides.peek ? PEEK_FACTOR : 1)}%`;
  const PrevIcon = vertical ? ChevronUpIcon : ChevronLeftIcon;
  const NextIcon = vertical ? ChevronDownIcon : ChevronRightIcon;
  const overlayIndicator = indicatorPlacement === "overlay";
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
        STRIP,
        indicator === "line" ? STRIP_GAP_LINE[size] : STRIP_GAP[size],
        /* A bar strip divides its host evenly, so BELOW it takes the media's full width. Framed it
           must not: `w-full` made the pill paint edge-to-edge and `line + overlay` read as `line +
           below`. Bounded, it floats — which is UUI's construction and the fix for the defect the
           owner reported. */
        indicator === "line" && (overlayIndicator ? STRIP_FRAMED_LINE_W[size] : "w-full"),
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
            className={cn(PIP, indicator === "line" ? BAR_SIZE[size] : DOT_SIZE[size], snap === activeSnap ? PIP_ACTIVE : PIP_IDLE)}
          />
        );
      })}
    </div>
  );

  const floatingArrows = showArrows && (arrows === "overlay" || arrows === "outside");
  const inlineArrows = showArrows && arrows === "below";
  const footerRow = inlineArrows || (showIndicator && !overlayIndicator);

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
      className={cn("relative w-full", arrows === "outside" && !single && OUTSIDE_PAD[size], className)}
    >
      {/* The live region is a SIBLING of the viewport, so an announcement does not scroll away with
          the slide it describes. `off` while playing: APG forbids announcing every auto-rotation. */}
      <div aria-live={playing ? "off" : "polite"} aria-atomic="true" className="sr-only">
        {t.slideOf({ index: activeIndex + 1, total })}
      </div>

      {/* Controls come BEFORE the viewport in the DOM even when they are painted over it — APG's own
          arrangement, and what keeps the reading order meaningful under `arrows="overlay"`. */}
      {autoplay?.control === "button" && (
        <button
          type="button"
          data-carousel-control=""
          aria-label={playing ? t.pause : t.play}
          onClick={() => setWanted((w) => !w)}
          className={cn(arrowBox, ARROW_SIZE[size], ARROW_GLYPH, "absolute top-3 right-3 z-2")}
        >
          {playing ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
        </button>
      )}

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

      <div
        ref={setViewport}
        data-carousel="viewport"
        tabIndex={0}
        className={cn(
          /* `overflow-hidden` only — the CORNER lives on the slide now. Untitled UI rounds each
             `Carousel.Item`, not the window: with a gap between slides that is the difference
             between four rounded cards and one rounded window full of square ones. */
          "overflow-hidden outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
          vertical ? "touch-pan-x" : "touch-pan-y",
          aspect !== "auto" && ASPECT[aspect]
        )}
        style={aspect === "auto" && autoHeight !== null ? { height: autoHeight } : undefined}
      >
        <div
          data-carousel="container"
          className={cn("flex h-full", vertical && "flex-col", aspect === "auto" && "items-start", GAP[slides.gap])}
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
                className={cn(
                  "min-w-0 shrink-0 grow-0 basis-[var(--carousel-basis)] overflow-hidden rounded-xl",
                  effect === "scale" && "scale-[var(--carousel-scale,1)] transition-transform duration-100 ease-linear",
                  item.className
                )}
              >
                {mounted ? (typeof item.content === "function" ? item.content() : item.content) : null}
              </div>
            );
          })}
        </div>
      </div>

      {showIndicator && overlayIndicator && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-1 flex justify-center [&>*]:pointer-events-auto">{indicatorStrip}</div>
      )}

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

      {footerRow && (
        <div className={cn("flex items-center justify-center gap-4", STRIP_MARGIN[size])}>
          {inlineArrows && arrowButton(-1)}
          {showIndicator && !overlayIndicator && indicatorStrip}
          {inlineArrows && arrowButton(1)}
        </div>
      )}
    </section>
  );
}

Carousel.displayName = "Carousel";
