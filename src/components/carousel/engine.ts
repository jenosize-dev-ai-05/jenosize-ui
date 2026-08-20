/**
 * **The only file in `src/` allowed to name `embla-carousel*`.**
 *
 * The same posture `src/components/date-picker/day-picker.tsx` holds with react-day-picker,
 * `src/components/table/use-table.ts` with @tanstack/react-table, `src/components/chart/primitives.ts`
 * with recharts, and `src/components/rich-text-editor/engine.ts` with Tiptap: a real dependency does
 * the behaviour, and none of its vocabulary reaches a public type, a prop, a doc example or a
 * playground snippet. The gate:
 *
 * ```bash
 * grep -rn "embla-carousel" src/ --include='*.ts' --include='*.tsx' \
 *   | grep -v "src/components/carousel/engine.ts"
 * # must return nothing but comments
 * ```
 *
 * `pnpm engine:check` runs that grep with ONE matcher for the whole `embla-carousel*` family, which
 * is deliberate breadth: five of Embla's official plugins are refused below, and a per-package
 * matcher would let one of them be added in `Carousel.tsx` tomorrow and still tick green.
 *
 * ## Why a dependency here does NOT contradict `src/lib/drag.ts`
 *
 * `src/lib/drag.ts` opens by rejecting dnd-kit and Pragmatic, and reads like a blanket "no drag
 * libraries" ban. It is not one. What it rejects is a **drag-and-drop** layer for the calendar and
 * the tree: continuous domain-unit dragging with droppable collision, whose recorded defect is that
 * "the ghost snaps in pixels while `onDragEnd` reports raw delta, so the domain value gets computed
 * twice". A carousel drag has **no drop target, no domain unit and no collision** — it is 1-D
 * inertial scrolling with snap physics, momentum and rubber-banding.
 *
 * Two different problems, two layers, and the invariant is mutual: **`drag.ts` must not learn
 * carousel physics, and this file must not reimplement anything `drag.ts` covers.**
 *
 * `drag.ts`'s `touch-action` reasoning is the reason to trust Embla here rather than a reason to
 * avoid it: a horizontal carousel must set `touch-action: pan-y` so vertical page scroll survives,
 * and a vertical one `pan-x`. Embla does exactly that, per axis. `Carousel.test.tsx` asserts it,
 * because getting it wrong is invisible on a desktop mouse and fatal on a phone.
 *
 * ## What we take, and why
 *
 * - `useEmblaCarousel` — the instance. Returns `[viewportRef, api | undefined]`; the `undefined` is
 *   load-bearing under React 19 StrictMode, where the engine is created, destroyed and re-created, so
 *   every consumer here is null-safe by construction.
 * - `Fade` (`embla-carousel-fade`) — `effect="fade"`. This is the ONE plugin we take, because fade
 *   genuinely **replaces** the engine's translate; a hand-rolled cross-fade fights the engine instead
 *   of riding it. `effect="scale"` by contrast is one CSS custom property written from a `scroll`
 *   subscription, so it needs no package.
 *
 * ## What we deliberately DECLINED, so nobody "restores" it
 *
 * - `embla-carousel-autoplay` — we own autoplay. WCAG 2.2.2 needs a visible, keyboard-operable,
 *   resumable pause whose label reflects the true play state; it must yield to
 *   `prefers-reduced-motion`, to hover, to focus-within and to a hidden tab; and it must be
 *   deterministic under `pnpm test:visual`. The plugin's `play`/`stop`/`isPlaying` would then be
 *   shadowed into React state — a second state machine our button has to stay in sync with.
 * - `embla-carousel-auto-height` — `aspect="auto"` is a `ResizeObserver` on the active slide, ~12
 *   lines against a dependency and a lockstep version pin.
 * - `embla-carousel-class-names` — it exists to attach arbitrary classes to internal slide elements
 *   by state, i.e. a per-internal `className` hook, which AGENTS §4 forbids outright.
 * - `embla-carousel-wheel-gestures` — hijacking the wheel over a page that also scrolls is
 *   scroll-jacking and breaks trackpad paging.
 * - `embla-carousel-auto-scroll` — a continuous marquee has no snap, so there is no current slide to
 *   announce, no indicator state and no rest position for a pixel baseline.
 * - `embla-carousel-ssr` — it fakes the transform for variable widths. Our server HTML is already
 *   correct without measurement (see `Carousel.tsx`: the viewport clips, the container is a plain
 *   flex, and each slide's basis is a CLASS from a closed map), so there is nothing to fake.
 *
 * Nothing from this module may be re-exported by `src/entries/carousel.ts`. `dist-types:check` is
 * what would catch a leaked `EmblaOptionsType` in a public prop type — something `pnpm typecheck`
 * structurally cannot see.
 */
import Fade from "embla-carousel-fade";
import { type UseEmblaCarouselType } from "embla-carousel-react";

import type { CarouselAlign, CarouselDrag, CarouselEffect, CarouselOrientation, CarouselSlidesOptions } from "./types";
import type useEmblaCarousel from "embla-carousel-react";

/* The three engine types are DERIVED from the hook rather than imported from `embla-carousel`.
 * That is not stylistic: `embla-carousel` is a transitive dependency of `embla-carousel-react`, so
 * under pnpm's strict layout it is not resolvable from `src/` at all — importing its types would
 * mean adding a third direct dependency whose only job is to be typed. Deriving costs three
 * conditional types and keeps the dependency list honest at two. */

/** The engine instance. An INTERNAL alias — it must never appear in a public prop type. */
export type CarouselEngine = NonNullable<UseEmblaCarouselType[1]>;

/** Options handed to the engine. Built only by {@link toEngineOptions}. */
export type CarouselEngineOptions = NonNullable<Parameters<typeof useEmblaCarousel>[0]>;

/** The plugin list. Built only by {@link toEnginePlugins}. */
export type CarouselEnginePlugins = NonNullable<Parameters<typeof useEmblaCarousel>[1]>;

/** How long a programmatic scroll takes, in Embla's own unitless scale. One house constant: motion
 *  timing is ours (AGENTS §4 — no arbitrary style props), so there is no `duration` prop. */
const DURATION = 25;

/**
 * The ONE translation from house props to engine options. Nothing else may build these.
 *
 * `containScroll` is pinned to `"trimSnaps"` rather than exposed. The visible defect of leaving it
 * unset is a rail that scrolls into empty space past the last card — a snap point that shows nothing.
 * `"trimSnaps"` drops exactly those, which is the only behaviour a house-opinionated carousel wants.
 * It is what makes a ragged last page OVERLAP its predecessor instead of trailing a hole, and that
 * overlap is load-bearing for both effects: `scale` reads it as "shown by two pages, owned by one",
 * and `fade` lays a page out from the same window (see `Carousel.tsx` § effect: "fade").
 *
 * `breakpoints`, `skipSnaps`, `duration` and `direction` are deliberately absent. The first is a
 * media-query→options map, i.e. an arbitrary CSS grammar that would have to surface in a public type;
 * the caller drives `slides.perView` from their own media query instead and the engine re-initialises
 * on option change. `skipSnaps` makes the announced position unpredictable. `direction` is RTL, which
 * is a library-wide pass and not a carousel feature — there is not one `rtl:` variant in `src/`.
 */
export function toEngineOptions(config: {
  orientation: CarouselOrientation;
  align: CarouselAlign;
  loop: boolean;
  drag: CarouselDrag;
  slides: Required<Pick<CarouselSlidesOptions, "perView" | "step">>;
  startIndex: number;
  /** True ⇒ `duration: 0`, a jump cut rather than a slow crawl. */
  reducedMotion: boolean;
}): CarouselEngineOptions {
  return {
    axis: config.orientation === "vertical" ? "y" : "x",
    align: config.align,
    loop: config.loop,
    dragFree: config.drag === "free",
    watchDrag: config.drag !== "none",
    slidesToScroll: Math.max(1, Math.round(config.slides.step)),
    startIndex: config.startIndex,
    containScroll: "trimSnaps",
    duration: config.reducedMotion ? 0 : DURATION,
  };
}

/** The plugin list for a given effect. `fade` replaces the translate; everything else is CSS. */
export function toEnginePlugins(effect: CarouselEffect): CarouselEnginePlugins {
  return effect === "fade" ? [Fade()] : [];
}

/* ── the snap ↔ item map ──────────────────────────────────────────────────────────────────────── */

/**
 * Snap → the item indices that snap OWNS.
 *
 * **A snap index is not a slide index**, and the two stop agreeing the moment `slides.perView > 1`
 * or `slides.step > 1`. At `perView: 3` over four slides the engine has TWO scroll positions, not
 * four, because `containScroll: "trimSnaps"` drops the one that would scroll into empty space — so
 * every index that reaches `scrollTo` / `selectedScrollSnap` / the indicator strip has to be
 * translated, and this is the table that does it. Without it the strip drew one dot per ITEM: the
 * last two of four were unreachable (`scrollTo(2)` and `scrollTo(3)` both clamp to the same snap)
 * and neither could ever take `aria-current`.
 *
 * It is the ENGINE's own table rather than arithmetic of ours, which is the whole point.
 * `internalEngine().slideRegistry` already folds the slides `trimSnaps` dropped into the first and
 * last groups (five slides at `perView: 3`, `step: 1` → `[[0],[1],[2,3,4]]`) and collapses to one
 * group holding everything when there is a single snap. Re-deriving that from `align`, `step`,
 * `peek` and the measured widths is precisely the arithmetic that shipped the dead dots.
 *
 * `internalEngine()` is Embla's escape hatch and carries no compatibility promise, so the read is
 * DEFENSIVE: anything but a non-empty array of non-empty arrays falls back to the identity registry
 * (one snap per slide), which is what the component assumed before this existed. A private field
 * that changes shape must degrade the mapping, never blank the indicator.
 */
export function readSnapRegistry(api: CarouselEngine): readonly (readonly number[])[] {
  const identity = () => Array.from({ length: api.slideNodes().length }, (_, index) => [index]);
  const registry: readonly (readonly number[])[] | undefined = api.internalEngine().slideRegistry;
  if (!Array.isArray(registry) || registry.length === 0) return identity();
  if (registry.some((group) => !Array.isArray(group) || group.length === 0)) return identity();
  return registry;
}

/** The identity registry — one snap per item. What an unmeasured engine effectively has. */
export function identitySnapRegistry(total: number): readonly (readonly number[])[] {
  return Array.from({ length: Math.max(0, total) }, (_, index) => [index]);
}

/** The snap that OWNS an item. An index no group claims is out of range, so it clamps to an end. */
export function snapForIndex(registry: readonly (readonly number[])[], index: number): number {
  const found = registry.findIndex((group) => group.includes(index));
  if (found !== -1) return found;
  return index <= 0 ? 0 : Math.max(0, registry.length - 1);
}

/** The item a snap LEADS with — `registry[snap][0]`. The carousel's `value` on that page. */
export function indexForSnap(registry: readonly (readonly number[])[], snap: number): number {
  const bounded = Math.min(Math.max(snap, 0), Math.max(0, registry.length - 1));
  return registry[bounded]?.[0] ?? 0;
}

/**
 * The items a snap SHOWS, which is not the same question as which it owns: `registry[0]` is `[0]`
 * while three slides are on screen. Start-aligned, the leading slide is the group's own lead pushed
 * back by however much the last page had to overlap to avoid empty space — i.e. clamped to
 * `total - perView`.
 *
 * **That clamp is the `trimSnaps` rule, and a LOOPING track never trims — it WRAPS.** The last page
 * of a looping rail does not overlap its predecessor to avoid empty space; it runs off the end and
 * comes back at slide 0, so its window is contiguous MODULO `total`, not clamped. Four slides
 * three-at-a-time, looping: page 2 shows `[3, 0, 1]` and the clamp claimed `[1, 2, 3]` — one slide on
 * screen missing from the answer and one off-screen slide invented. Silent everywhere it is a
 * fallback (the in-view window is overridden by the engine's own `slidesInView()` a frame later) and
 * VISIBLE in `effect="scale"`, which has no second source: slide 0's arc was built from page 1 alone,
 * so the middle card of the wrapped page rendered at 0.95 while its two neighbours stayed at 1.
 */
export function visibleIndexes(config: { registry: readonly (readonly number[])[]; snap: number; perView: number; total: number; loop?: boolean }): number[] {
  const { registry, snap, perView, total, loop = false } = config;
  if (total <= 0) return [];
  const raw = indexForSnap(registry, snap);
  /* Looping, a window WIDER than the track would name a slide twice (`% total` folds it back), so the
   * length is capped at `total` — the same thing the `< total` filter does on the trimmed path. */
  if (loop) return Array.from({ length: Math.min(perView, total) }, (_, offset) => (raw + offset) % total);
  const lead = Math.max(0, Math.min(raw, total - perView));
  return Array.from({ length: perView }, (_, offset) => lead + offset).filter((index) => index < total);
}

/**
 * The page that owns an item BEFORE the engine has measured anything — the estimate's counterpart to
 * {@link snapForIndex}, and the only thing `startIndex` can be built from: the engine is handed that
 * option in order to be CONSTRUCTED, so there is no registry to ask yet.
 *
 * Passing the raw item index instead is wrong in one direction only, and silently: Embla clamps, so
 * an out-of-range page becomes the LAST page. Seven items three-at-a-time with `value` on the fourth
 * asked for page 3 of 3 and should have opened page 2 — the carousel then committed the last item's
 * value and the caller's own `value` changed under it on mount.
 */
export function estimateSnapForIndex(config: { index: number; step: number; snapCount: number }): number {
  const { index, step, snapCount } = config;
  const page = Math.floor(index / Math.max(1, step));
  const last = Math.max(0, snapCount - 1);
  return Math.min(Math.max(0, page), last);
}

/**
 * The snap count BEFORE the engine has measured anything.
 *
 * Not a convenience: `api` is `undefined` for at least one render on every mount (StrictMode) and for
 * the whole server render, and a strip that draws `items.length` pips and then collapses to the real
 * count is a visible flicker AND a pixel-baseline hazard. This reproduces what `ScrollContain` +
 * `SlidesToScroll` compute — verified exact for 4/3/3 → 2, 5/3/1 → 3, 7/3/3 → 3, 3/3/3 → 1,
 * 8/1/1 → 8.
 *
 * The engine is the authority the instant it reports; this only has to be right for the first paint,
 * and it is deliberately BLIND to two things measurement is the only way to know. **`slides.gap`
 * shifts the count** — a gap makes the track longer than `total / perView` viewports, which can buy a
 * whole extra resting position (four slides three-per-view is 2 pages flush and 3 with the default
 * gap), and the gap is a class in px against a container width nothing knows yet. Per-item widths
 * (`basis-auto w-72`) are unknowable for the same reason. Both settle on the first `reInit`, which is
 * a re-render of the strip and not a hydration mismatch, because the pips carry no text.
 */
export function estimateSnapCount(config: { total: number; perView: number; step: number; loop: boolean }): number {
  const { total, perView, step, loop } = config;
  if (total <= 0) return 0;
  const groups = Math.ceil(total / step);
  if (loop) return groups;
  return Math.max(1, Math.min(groups, Math.ceil((total - perView) / step) + 1));
}

export { default as useCarouselEngine } from "embla-carousel-react";
