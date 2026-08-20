"use client";

/**
 * The synced thumbnail strip — INTERNAL. Not exported from `src/entries/carousel.ts`, not part of the
 * public surface, and deliberately not a `<CarouselThumbnails>` a caller could place elsewhere.
 *
 * That last point is the whole reason `<Carousel>` needs no `useCarousel()` hook. Embla's own
 * thumbnail example wires two `useEmblaCarousel` instances together in userland, which is why it
 * looks like a case for a shared instance. It is not: this strip derives everything it needs from
 * the SAME `items` array and the SAME active index the main carousel already has, so the second
 * engine is a private implementation detail rather than a second source of truth. The day someone
 * needs this strip in a page header — a different subtree from the carousel — is the day a hook
 * becomes honest, and `docs/components/carousel.md` records that trigger.
 */
import * as React from "react";

import { cn } from "../../lib/cn";

import { toEngineOptions, useCarouselEngine, type CarouselEngine } from "./engine";

import type { CarouselAspect, CarouselItem, CarouselSize } from "./types";

const THUMB_ASPECT: Record<Exclude<CarouselAspect, "auto">, string> = {
  square: "aspect-square",
  video: "aspect-video",
  banner: "aspect-[8/5]",
  wide: "aspect-[21/9]",
  portrait: "aspect-[3/4]",
};

const THUMB_GAP: Record<CarouselSize, string> = { sm: "gap-1.5", md: "gap-2", lg: "gap-3" };

/** The active thumb is marked by a brand ring INSIDE its box — a ring, never a border, so the
 *  selected thumb does not grow 2px and shove its neighbours (the defect `src/lib/surface.ts`
 *  records). The idle ring is transparent rather than absent, so nothing moves on selection. */
const THUMB =
  "relative shrink-0 grow-0 cursor-pointer overflow-hidden rounded-lg " +
  "ring-2 ring-inset ring-transparent transition-[--tw-ring-color] duration-100 ease-linear " +
  "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "[&_img]:size-full [&_img]:object-cover";

const THUMB_ACTIVE = "ring-brand";

export interface CarouselThumbnailStripProps<V extends string> {
  items: readonly CarouselItem<V>[];
  activeIndex: number;
  perView: number;
  aspect: Exclude<CarouselAspect, "auto">;
  size: CarouselSize;
  groupLabel: string;
  slideLabel: (index: number) => string;
  onSelect: (index: number) => void;
}

export function CarouselThumbnailStrip<V extends string>(props: CarouselThumbnailStripProps<V>) {
  const { items, activeIndex, perView, aspect, size, groupLabel, slideLabel, onSelect } = props;

  const [viewportRef, engine] = useCarouselEngine(
    toEngineOptions({
      orientation: "horizontal",
      align: "start",
      loop: false,
      /* Free drag, because a thumb strip is a scroller rather than a set of destinations — snapping
       * it would fight the finger and would fight the auto-scroll below. */
      drag: "free",
      slides: { perView, step: 1 },
      startIndex: activeIndex,
      reducedMotion: false,
    })
  );

  const [api, setApi] = React.useState<CarouselEngine | null>(null);
  React.useEffect(() => setApi(engine ?? null), [engine]);

  /* The one piece of wiring this component owns: keep the ACTIVE thumb in view as the main carousel
   * moves. Without it the strip silently falls out of sync on slide four and the reader loses the
   * only affordance telling them where they are. */
  React.useEffect(() => {
    if (!api) return;
    api.scrollTo(activeIndex);
  }, [api, activeIndex]);

  const basis = `${100 / perView}%`;

  return (
    <div ref={viewportRef} className="mt-3 overflow-hidden">
      <div role="group" aria-label={groupLabel} className={cn("flex", THUMB_GAP[size])} style={{ ["--carousel-thumb-basis" as string]: basis }}>
        {items.map((item, index) => (
          <button
            key={item.value}
            type="button"
            data-carousel-control=""
            aria-label={slideLabel(index + 1)}
            aria-current={index === activeIndex ? "true" : undefined}
            onClick={() => onSelect(index)}
            className={cn(THUMB, THUMB_ASPECT[aspect], "basis-[var(--carousel-thumb-basis)]", index === activeIndex && THUMB_ACTIVE)}
          >
            {item.thumb}
          </button>
        ))}
      </div>
    </div>
  );
}

CarouselThumbnailStrip.displayName = "CarouselThumbnailStrip";
