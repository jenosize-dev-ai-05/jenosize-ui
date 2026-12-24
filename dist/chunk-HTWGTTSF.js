import { useControllable } from './chunk-WJB5GWAZ.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { PauseIcon, PlayIcon, ChevronDownIcon, ChevronRightIcon, ChevronUpIcon, ChevronLeftIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnNeedsName, warnPositiveInt, devWarn } from './chunk-SF3HCW4G.js';
import * as React3 from 'react';
import Fade from 'embla-carousel-fade';
import default2 from 'embla-carousel-react';
import { jsx, jsxs } from 'react/jsx-runtime';

var QUERY = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  const [reduced, setReduced] = React3.useState(false);
  React3.useEffect(() => {
    if (typeof window === "undefined" || typeof globalThis.matchMedia !== "function") return;
    const mq = globalThis.matchMedia(QUERY);
    setReduced(mq.matches);
    const onChange = (event) => setReduced(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}
var DURATION = 25;
function toEngineOptions(config) {
  return {
    axis: config.orientation === "vertical" ? "y" : "x",
    align: config.align,
    loop: config.loop,
    dragFree: config.drag === "free",
    watchDrag: config.drag !== "none",
    slidesToScroll: Math.max(1, Math.round(config.slides.step)),
    startIndex: config.startIndex,
    containScroll: "trimSnaps",
    duration: config.reducedMotion ? 0 : DURATION
  };
}
function toEnginePlugins(effect) {
  return effect === "fade" ? [Fade()] : [];
}
function readSnapRegistry(api) {
  const identity = () => Array.from({ length: api.slideNodes().length }, (_, index) => [index]);
  const registry = api.internalEngine().slideRegistry;
  if (!Array.isArray(registry) || registry.length === 0) return identity();
  if (registry.some((group) => !Array.isArray(group) || group.length === 0)) return identity();
  return registry;
}
function identitySnapRegistry(total) {
  return Array.from({ length: Math.max(0, total) }, (_, index) => [index]);
}
function snapForIndex(registry, index) {
  const found = registry.findIndex((group) => group.includes(index));
  if (found !== -1) return found;
  return index <= 0 ? 0 : Math.max(0, registry.length - 1);
}
function indexForSnap(registry, snap) {
  const bounded = Math.min(Math.max(snap, 0), Math.max(0, registry.length - 1));
  return registry[bounded]?.[0] ?? 0;
}
function visibleIndexes(config) {
  const { registry, snap, perView, total, loop = false } = config;
  if (total <= 0) return [];
  const raw = indexForSnap(registry, snap);
  if (loop) return Array.from({ length: Math.min(perView, total) }, (_, offset) => (raw + offset) % total);
  const lead = Math.max(0, Math.min(raw, total - perView));
  return Array.from({ length: perView }, (_, offset) => lead + offset).filter((index) => index < total);
}
function estimateSnapForIndex(config) {
  const { index, step, snapCount } = config;
  const page = Math.floor(index / Math.max(1, step));
  const last = Math.max(0, snapCount - 1);
  return Math.min(Math.max(0, page), last);
}
function estimateSnapCount(config) {
  const { total, perView, step, loop } = config;
  if (total <= 0) return 0;
  const groups = Math.ceil(total / step);
  if (loop) return groups;
  return Math.max(1, Math.min(groups, Math.ceil((total - perView) / step) + 1));
}

// src/components/carousel/indicator.ts
var STRIP = "flex h-max items-center";
var STRIP_Y = "flex w-max flex-col items-center";
var STRIP_GAP = {
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4"
};
var STRIP_GAP_LINE = {
  sm: "gap-1.5",
  md: "gap-2",
  lg: "gap-3"
};
var STRIP_FRAMED = "rounded-full bg-on-color backdrop-blur";
var STRIP_FRAMED_PAD = {
  sm: "p-1.5",
  md: "p-2",
  lg: "p-3"
};
var STRIP_FRAMED_LINE_W = {
  sm: "w-36",
  md: "w-40",
  lg: "w-44"
};
var STRIP_FRAMED_LINE_H = {
  sm: "h-36",
  md: "h-40",
  lg: "h-44"
};
var PIP = "relative cursor-pointer rounded-full transition-colors duration-100 ease-linear after:absolute outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var DOT_SIZE = {
  sm: "size-1.5 after:-inset-x-2 after:-inset-y-2.5",
  md: "size-2 after:-inset-x-1.5 after:-inset-y-2",
  lg: "size-2.5 after:-inset-x-2 after:-inset-y-3"
};
var BAR_SIZE = {
  sm: "h-1 flex-1 after:-inset-x-1 after:-inset-y-2.5",
  md: "h-1.5 flex-1 after:-inset-x-1.5 after:-inset-y-2",
  lg: "h-2 flex-1 after:-inset-x-2 after:-inset-y-3"
};
var BAR_SIZE_Y = {
  sm: "w-1 flex-1 after:-inset-y-1 after:-inset-x-2.5",
  md: "w-1.5 flex-1 after:-inset-y-1.5 after:-inset-x-2",
  lg: "w-2 flex-1 after:-inset-y-2 after:-inset-x-3"
};
var PIP_IDLE = "bg-quaternary hover:bg-fg-quaternary_hover";
var PIP_ACTIVE = "bg-fg-brand-primary_alt";
var ARROW_CHIP = "flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-on-color text-fg-secondary backdrop-blur-xs outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
var ARROW_BOX = "flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-fg-secondary shadow-skeuomorphic ring-1 ring-inset ring-primary outline-focus-ring transition duration-100 ease-linear hover:bg-secondary hover:text-fg-secondary_hover focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:text-fg-disabled disabled:shadow-xs";
var ARROW_SIZE = {
  sm: "size-8 [&>svg]:size-4",
  md: "size-9 [&>svg]:size-5",
  lg: "size-11 [&>svg]:size-6"
};
var ARROW_INSET = {
  sm: "px-3",
  md: "px-4",
  lg: "px-5"
};
var ARROW_INSET_Y = {
  sm: "py-3",
  md: "py-4",
  lg: "py-5"
};
var ARROW_GLYPH = "[&>svg]:shrink-0 [&>svg]:pointer-events-none";

// src/components/carousel/labels.ts
var CAROUSEL_LABELS = {
  /** The region's `aria-roledescription`. A screen reader reads it after the name, so a site that
   *  ships a Thai UI says "แกลเลอรี" rather than the English word. */
  roleDescription: "carousel",
  /** Each slide's `aria-roledescription`. */
  slideRoleDescription: "slide",
  previous: "Previous slide",
  next: "Next slide",
  /**
   * The live region's text, and each slide's fallback accessible name.
   *
   * `index` is 1-based and `total` is the slide count — both already decided by the component, which
   * is what a ctx carries: formatted display values, never an engine index. A language that puts the
   * total first overrides the whole function rather than fighting the word order.
   */
  slideOf: (ctx) => `${ctx.index} of ${ctx.total}`,
  /** Each indicator button, and each thumbnail. Deliberately not just "Slide 3" — the position is the
   *  whole information a dot carries, and "3" alone does not say how far there is to go. */
  goToSlide: (ctx) => `Go to slide ${ctx.index} of ${ctx.total}`,
  /**
   * Each indicator button once one press moves SEVERAL slides — `slides.perView > 1` or `step > 1`.
   *
   * A second key rather than a re-numbered `goToSlide`, because the component now has two countable
   * things and they do not agree: the pips count PAGES (four items three-per-view is two pages, and
   * `containScroll: "trimSnaps"` is what drops the third), while the thumbnail strip stays one thumb
   * per SLIDE — a picture of slide 3 is not a picture of page 2. `goToSlide` keeps the strip and every
   * ungrouped carousel's pips, so the default English of a one-slide-per-view carousel is unchanged.
   */
  goToPage: (ctx) => `Go to page ${ctx.index} of ${ctx.total}`,
  /** The indicator strip's group name. */
  slides: "Slides",
  /** The thumbnail strip's group name. */
  thumbnails: "Slide thumbnails",
  /** The autoplay toggle, whose LABEL is the state (there is no `aria-pressed` — a toggle that
   *  changes both announces twice). */
  pause: "Pause",
  play: "Play",
  /** Announced when the toggle is used. */
  paused: "Autoplay paused",
  playing: "Autoplay resumed"
};
var THUMB_ASPECT = {
  square: "aspect-square",
  video: "aspect-video",
  banner: "aspect-[8/5]",
  wide: "aspect-[21/9]",
  portrait: "aspect-[3/4]"
};
var THUMB_GAP = { sm: "gap-1.5", md: "gap-2", lg: "gap-3" };
var THUMB = "relative shrink-0 grow-0 cursor-pointer overflow-hidden rounded-lg ring-2 ring-inset ring-transparent transition-[--tw-ring-color] duration-100 ease-linear outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 [&_img]:size-full [&_img]:object-cover";
var THUMB_ACTIVE = "ring-brand";
function CarouselThumbnailStrip(props) {
  const { items, activeIndex, perView, aspect, size, groupLabel, slideLabel, onSelect } = props;
  const [viewportRef, engine] = default2(
    toEngineOptions({
      orientation: "horizontal",
      align: "start",
      loop: false,
      /* Free drag, because a thumb strip is a scroller rather than a set of destinations — snapping
       * it would fight the finger and would fight the auto-scroll below. */
      drag: "free",
      slides: { perView, step: 1 },
      startIndex: activeIndex,
      reducedMotion: false
    })
  );
  const [api, setApi] = React3.useState(null);
  React3.useEffect(() => setApi(engine ?? null), [engine]);
  React3.useEffect(() => {
    if (!api) return;
    api.scrollTo(activeIndex);
  }, [api, activeIndex]);
  const basis = `${100 / perView}%`;
  return /* @__PURE__ */ jsx("div", { ref: viewportRef, className: "mt-3 overflow-hidden", children: /* @__PURE__ */ jsx("div", { role: "group", "aria-label": groupLabel, className: cn("flex", THUMB_GAP[size]), style: { ["--carousel-thumb-basis"]: basis }, children: items.map((item, index) => /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      "data-carousel-control": "",
      "aria-label": slideLabel(index + 1),
      "aria-current": index === activeIndex ? "true" : void 0,
      onClick: () => onSelect(index),
      className: cn(THUMB, THUMB_ASPECT[aspect], "basis-[var(--carousel-thumb-basis)]", index === activeIndex && THUMB_ACTIVE),
      children: item.thumb
    },
    item.value
  )) }) });
}
CarouselThumbnailStrip.displayName = "CarouselThumbnailStrip";
var ASPECT = {
  square: "aspect-square",
  video: "aspect-video",
  /* 8/5 = 1.6, the frame Untitled UI's own carousel demos use (`aspect-[1.6]`). It is a demo frame
     there rather than a named variant, so the NAME is ours; the ratio is theirs. */
  banner: "aspect-[8/5]",
  wide: "aspect-[21/9]",
  portrait: "aspect-[3/4]"
};
var GAP_X = {
  none: "",
  sm: "-mx-1",
  md: "-mx-2",
  lg: "-mx-3"
};
var GAP_Y = {
  none: "h-full",
  sm: "-my-1 h-[calc(100%+0.5rem)]",
  md: "-my-2 h-[calc(100%+1rem)]",
  lg: "-my-3 h-[calc(100%+1.5rem)]"
};
var PAD_X = {
  none: "",
  sm: "px-1",
  md: "px-2",
  lg: "px-3"
};
var PAD_Y = {
  none: "",
  sm: "py-1",
  md: "py-2",
  lg: "py-3"
};
var SLIDE_BOX = "h-full overflow-hidden rounded-xl";
var STRIP_MARGIN = { sm: "mt-3", md: "mt-4", lg: "mt-5" };
var STRIP_MARGIN_X = { sm: "ml-3", md: "ml-4", lg: "ml-5" };
var OUTSIDE_PAD = { sm: "px-10", md: "px-12", lg: "px-14" };
var OUTSIDE_PAD_Y = { sm: "py-10", md: "py-12", lg: "py-14" };
var RAMP = 0.8;
var REST_EPSILON = 5e-3;
var PEEK_FACTOR = 0.88;
function resolveSlides(slides, effect) {
  const o = slides === false || slides === void 0 ? {} : slides;
  const fade = effect === "fade";
  const perView = Math.max(1, Math.round(o.perView ?? 1));
  return {
    perView,
    step: fade ? perView : Math.max(1, Math.round(o.step ?? perView)),
    peek: fade ? false : o.peek ?? false,
    gap: o.gap ?? "sm"
  };
}
function resolveAutoplay(autoplay) {
  if (autoplay === false || autoplay === void 0) return null;
  return {
    delay: autoplay.delay ?? 5e3,
    pauseOnHover: autoplay.pauseOnHover ?? true,
    pauseOnFocus: autoplay.pauseOnFocus ?? true,
    stopOnInteraction: autoplay.stopOnInteraction ?? false,
    control: autoplay.control ?? "button"
  };
}
function resolveThumbnails(thumbnails) {
  if (thumbnails === false || thumbnails === void 0) return null;
  return { perView: Math.max(1, Math.round(thumbnails.perView ?? 6)), aspect: thumbnails.aspect ?? "video" };
}
function Carousel(props) {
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
    className
  } = props;
  const t = useLabels("carousel", CAROUSEL_LABELS, labels);
  const reducedMotion = useReducedMotion();
  const slides = resolveSlides(slidesProp, effect);
  const autoplay = resolveAutoplay(autoplayProp);
  const thumbs = resolveThumbnails(thumbnailsProp);
  const vertical = orientation === "vertical";
  const total = items.length;
  const firstValue = items[0]?.value;
  const [value, setValueRaw] = useControllable(valueProp, defaultValue ?? firstValue, void 0);
  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.value === value)
  );
  const reasonRef = React3.useRef(null);
  const onValueChangeRef = React3.useRef(onValueChange);
  onValueChangeRef.current = onValueChange;
  const commit = React3.useCallback(
    (next, reason) => {
      setValueRaw(next);
      onValueChangeRef.current?.(next, reason);
    },
    [setValueRaw]
  );
  const [api, setApi] = React3.useState(null);
  const startIndexRef = React3.useRef(
    estimateSnapForIndex({
      index: activeIndex,
      step: slides.step,
      snapCount: estimateSnapCount({ total, perView: slides.perView, step: slides.step, loop })
    })
  );
  const [viewportRef, engine] = default2(
    toEngineOptions({
      orientation,
      align,
      loop,
      drag,
      slides: { perView: slides.perView, step: slides.step },
      startIndex: startIndexRef.current,
      reducedMotion
    }),
    toEnginePlugins(effect)
  );
  React3.useEffect(() => setApi(engine ?? null), [engine]);
  const itemsRef = React3.useRef(items);
  itemsRef.current = items;
  const activeIndexRef = React3.useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const perViewRef = React3.useRef(slides.perView);
  perViewRef.current = slides.perView;
  const commitRef = React3.useRef(commit);
  commitRef.current = commit;
  const [bounds, setBounds] = React3.useState({ prev: false, next: false });
  const [snaps, setSnaps] = React3.useState(null);
  React3.useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const registry2 = readSnapRegistry(api);
      const snap = api.selectedScrollSnap();
      setBounds({ prev: api.canScrollPrev(), next: api.canScrollNext() });
      const reason = reasonRef.current ?? "drag";
      reasonRef.current = null;
      if (snapForIndex(registry2, activeIndexRef.current) === snap) return;
      const next = itemsRef.current[indexForSnap(registry2, snap)];
      if (!next) return;
      commitRef.current(next.value, reason);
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
  const registry = snaps?.registry ?? identitySnapRegistry(total);
  const snapCount = snaps?.count ?? estimateSnapCount({ total, perView: slides.perView, step: slides.step, loop });
  const activeSnap = Math.min(snapForIndex(registry, activeIndex), Math.max(0, snapCount - 1));
  React3.useEffect(() => {
    if (!api) return;
    const target = snapForIndex(readSnapRegistry(api), activeIndex);
    if (api.selectedScrollSnap() === target) return;
    reasonRef.current ??= "api";
    api.scrollTo(target);
  }, [api, activeIndex]);
  const [inView, setInView] = React3.useState([0]);
  const seenRef = React3.useRef(/* @__PURE__ */ new Set([0]));
  const [, forceSeen] = React3.useReducer((n) => n + 1, 0);
  React3.useEffect(() => {
    if (!api) return;
    const read = () => {
      const reported = api.slidesInView();
      const derived = visibleIndexes({
        registry: readSnapRegistry(api),
        snap: api.selectedScrollSnap(),
        perView: perViewRef.current,
        total: itemsRef.current.length,
        loop
      });
      const visible = reported.length > 0 ? reported : derived;
      setInView(visible);
      let grew = false;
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
  }, [api, loop]);
  const onReachEndRef = React3.useRef(onReachEnd);
  onReachEndRef.current = onReachEnd;
  const reachedRef = React3.useRef(-1);
  React3.useEffect(() => {
    if (!onReachEndRef.current || total === 0) return;
    if (!inView.includes(total - 1)) return;
    if (reachedRef.current === total) return;
    reachedRef.current = total;
    onReachEndRef.current();
  }, [inView, total]);
  const [wanted, setWanted] = React3.useState(false);
  const [announcedAutoplay, setAnnouncedAutoplay] = React3.useState(void 0);
  const [hovered, setHovered] = React3.useState(false);
  const [focused, setFocused] = React3.useState(false);
  const [hidden, setHidden] = React3.useState(false);
  useIsomorphicLayoutEffect(() => {
    setWanted(autoplay !== null && !reducedMotion);
  }, [autoplay !== null, reducedMotion]);
  React3.useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  const suspended = autoplay?.pauseOnHover !== false && hovered || autoplay?.pauseOnFocus !== false && focused || hidden;
  const playing = autoplay !== null && wanted && !suspended && !reducedMotion;
  React3.useEffect(() => {
    if (!api || !playing || !autoplay || total < 2) return;
    const id = globalThis.setTimeout(() => {
      reasonRef.current = "autoplay";
      if (api.canScrollNext()) api.scrollNext();
      else api.scrollTo(0);
    }, autoplay.delay);
    return () => globalThis.clearTimeout(id);
  }, [api, playing, autoplay?.delay, activeIndex, total]);
  const [autoHeight, setAutoHeight] = React3.useState(null);
  useIsomorphicLayoutEffect(() => {
    if (!api || aspect !== "auto") return;
    const nodes = api.slideNodes();
    const node = nodes[activeIndex];
    if (!node || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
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
  const perView = slides.perView;
  React3.useEffect(() => {
    if (!api || effect !== "fade" || perView < 2 || loop) return;
    let windows = [];
    let offsets = [];
    let natural = [];
    let boxes = [];
    let origin = { x: 0, y: 0 };
    const axis = vertical ? "Y" : "X";
    const root = api.rootNode();
    const layer = document.createElement("div");
    layer.dataset.carousel = "fade-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.setAttribute("inert", "");
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none;";
    const ghosts = /* @__PURE__ */ new Map();
    let pair = "";
    const clearGhosts = () => {
      for (const ghost of ghosts.values()) ghost.remove();
      ghosts.clear();
      layer.remove();
      pair = "";
    };
    const measure = () => {
      const registry2 = readSnapRegistry(api);
      const nodes = api.slideNodes();
      const total2 = nodes.length;
      const rootRect = root.getBoundingClientRect();
      const containerRect = api.containerNode().getBoundingClientRect();
      origin = { x: containerRect.left - rootRect.left, y: containerRect.top - rootRect.top };
      boxes = nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return vertical ? { main: rect.height, cross: rect.width } : { main: rect.width, cross: rect.height };
      });
      natural = boxes.map((_, index) => boxes.slice(0, index).reduce((sum, box) => sum + box.main, 0));
      windows = api.scrollSnapList().map((_, snap) => new Set(visibleIndexes({ registry: registry2, snap, perView, total: total2, loop: false })));
      offsets = windows.map((shown) => -(natural[[...shown][0] ?? 0] ?? 0));
    };
    const buildGhost = (index, snap) => {
      const source = api.slideNodes()[index];
      const box = boxes[index];
      if (!source || !box) return null;
      const ghost = source.cloneNode(true);
      ghost.dataset.carousel = "slide-ghost";
      ghost.dataset.carouselGhostFor = String(index);
      for (const name of ["role", "aria-roledescription", "aria-label", "inert", "id"]) ghost.removeAttribute(name);
      for (const owner of ghost.querySelectorAll("[id]")) owner.removeAttribute("id");
      const sources = source.querySelectorAll("canvas");
      for (const [i, canvas] of [...ghost.querySelectorAll("canvas")].entries()) {
        const original = sources[i];
        if (!original || original.width === 0 || original.height === 0) continue;
        try {
          canvas.getContext("2d")?.drawImage(original, 0, 0);
        } catch {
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
    const write = (node, opacity, offset, additive) => {
      node.style.opacity = String(Math.round(opacity * 100) / 100);
      node.style.transform = `translate${axis}(${Math.round(offset * 100) / 100}px)`;
      node.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
      node.style.mixBlendMode = additive ? "plus-lighter" : "";
    };
    const paint = () => {
      const pages = windows.length;
      if (pages === 0) return;
      const at = Math.min(Math.max(api.scrollProgress() * Math.max(1, pages - 1), 0), pages - 1);
      const from = Math.floor(at);
      const to = Math.min(from + 1, pages - 1);
      const raw = at - from;
      const ratio = raw < REST_EPSILON ? 0 : raw > 1 - REST_EPSILON ? 1 : raw;
      const turning = ratio > 0 && ratio < 1;
      const settledOn = ratio === 1 ? to : from;
      if (!turning) clearGhosts();
      else {
        const key = `${from}>${to}`;
        if (key !== pair) {
          clearGhosts();
          pair = key;
        }
      }
      root.style.isolation = turning ? "isolate" : "";
      for (const [index, node] of api.slideNodes().entries()) {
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
            ghost = buildGhost(index, to) ?? void 0;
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
      clearGhosts();
      measure();
      layer.style.transform = `translate(${Math.round(origin.x * 100) / 100}px, ${Math.round(origin.y * 100) / 100}px)`;
      paint();
    };
    relayout();
    api.on("scroll", paint).on("select", paint).on("settle", paint).on("reInit", relayout);
    return () => {
      api.off("scroll", paint).off("select", paint).off("settle", paint).off("reInit", relayout);
      clearGhosts();
      root.style.isolation = "";
      for (const node of api.slideNodes()) {
        node.style.opacity = "";
        node.style.transform = "";
        node.style.pointerEvents = "";
        node.style.mixBlendMode = "";
      }
    };
  }, [api, effect, loop, perView, vertical]);
  React3.useEffect(() => {
    if (!api || effect !== "scale") return;
    let arcs = [];
    let rate = 1;
    const measure = () => {
      const snaps2 = api.scrollSnapList();
      const registry2 = readSnapRegistry(api);
      const total2 = api.slideNodes().length;
      rate = Math.max(1, snaps2.length - 1) / RAMP;
      const showing = Array.from({ length: total2 }, () => []);
      for (const [snap, at] of snaps2.entries()) {
        const shown = visibleIndexes({ registry: registry2, snap, perView, total: total2, loop });
        for (const index of shown) showing[index]?.push(at);
      }
      arcs = showing.map((pages, index) => {
        const at = pages.length > 0 ? [...pages].sort((a, b) => a - b) : [snaps2[snapForIndex(registry2, index)] ?? 0];
        const first = at[0] ?? 0;
        const last = at.at(-1) ?? first;
        if (!loop) return [first, last - first];
        if (at.length >= snaps2.length) return [0, 1];
        let gapAt = 0;
        let widest = first + 1 - last;
        for (const [i, value2] of at.entries()) {
          const previous = at[i - 1];
          if (previous !== void 0 && value2 - previous > widest) {
            widest = value2 - previous;
            gapAt = i;
          }
        }
        const from = at[gapAt] ?? first;
        return [from, 1 - widest];
      });
    };
    const paint = () => {
      const progress = api.scrollProgress();
      for (const [index, node] of api.slideNodes().entries()) {
        const [from, span] = arcs[index] ?? [0, 0];
        const r = loop ? progress - from - Math.floor(progress - from) : progress - from;
        let delta = 0;
        if (r < 0) delta = -r;
        else if (r > span) delta = loop ? Math.min(r - span, 1 - r) : r - span;
        const distance = Math.min(1, delta * rate);
        node.style.setProperty("--carousel-scale", String(1 - distance * 0.08));
      }
    };
    const relayout = () => {
      measure();
      paint();
    };
    relayout();
    api.on("scroll", paint).on("select", paint).on("reInit", relayout);
    return () => {
      api.off("scroll", paint).off("select", paint).off("reInit", relayout);
    };
  }, [api, effect, loop, perView]);
  const rootRef = React3.useRef(null);
  const viewportElRef = React3.useRef(null);
  const setViewport = React3.useCallback(
    (node) => {
      viewportElRef.current = node;
      viewportRef(node);
    },
    [viewportRef]
  );
  const step = React3.useCallback(
    (direction, reason) => {
      if (!api) return;
      reasonRef.current = reason;
      if (direction === 1) api.scrollNext();
      else api.scrollPrev();
      if (autoplay?.stopOnInteraction) setWanted(false);
    },
    [api, autoplay?.stopOnInteraction]
  );
  const onKeyDown = (event) => {
    const target = event.target;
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
    }
  };
  const hasName = Boolean(props["aria-label"] ?? props["aria-labelledby"]);
  warnNeedsName("Carousel", hasName, "`aria-label` or `aria-labelledby`");
  warnPositiveInt("Carousel", "slides.perView", slidesProp === false ? void 0 : slidesProp?.perView);
  warnPositiveInt("Carousel", "slides.step", slidesProp === false ? void 0 : slidesProp?.step);
  warnPositiveInt("Carousel", "thumbnails.perView", thumbnailsProp === false ? void 0 : thumbnailsProp?.perView);
  if (process.env.NODE_ENV !== "production") {
    const asked = slidesProp === false || slidesProp === void 0 ? null : slidesProp;
    if (effect === "fade" && asked !== null && (asked.peek === true || asked.step !== void 0 && Math.round(asked.step) !== slides.perView)) {
      devWarn(
        'Carousel: `effect="fade"` cross-fades a whole PAGE, so a page must be whole \u2014 `slides.step` is pinned to `slides.perView` and `slides.peek` is ignored. A rail itself is fine.'
      );
    }
    if (effect === "fade" && loop && slides.perView > 1 && total % slides.perView !== 0) {
      devWarn(
        'Carousel: `effect="fade"` with `loop` and `slides.perView > 1` shows a PARTIAL last page when `items.length` is not a multiple of `slides.perView` \u2014 the wrapped window is the plugin\'s to paint, not ours. Drop `loop`, or make the count divide.'
      );
    }
    if (autoplay && autoplay.control === "none") {
      devWarn(
        'Carousel: `autoplay.control="none"` removes the pause button. WCAG 2.2.2 requires a pause mechanism for content that moves for more than 5s, so render your own \u2014 hover and focus pausing do not discharge it.'
      );
    }
    if (thumbs && items.every((i) => i.thumb === void 0)) {
      devWarn("Carousel: `thumbnails` is set but no item carries a `thumb`, so the strip renders nothing.");
    }
  }
  if (total === 0) return null;
  const single = snapCount <= 1;
  const showArrows = arrows !== "none" && !single;
  const showIndicator = indicator !== "none" && !single;
  const grouped = snapCount !== total;
  const canPrev = api ? bounds.prev : loop || activeSnap > 0;
  const canNext = api ? bounds.next : loop || activeSnap < snapCount - 1;
  const basis = `${100 / slides.perView * (slides.peek ? PEEK_FACTOR : 1)}%`;
  const PrevIcon = vertical ? ChevronUpIcon : ChevronLeftIcon;
  const NextIcon = vertical ? ChevronDownIcon : ChevronRightIcon;
  const overlayIndicator = indicatorPlacement === "overlay";
  const railed = vertical && overlayIndicator;
  const onMedia = arrows === "overlay";
  const arrowBox = onMedia ? ARROW_CHIP : ARROW_BOX;
  const arrowButton = (direction) => {
    const isNext = direction === 1;
    return /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "data-carousel-control": "",
        "aria-label": isNext ? t.next : t.previous,
        disabled: isNext ? !canNext : !canPrev,
        onClick: () => step(direction, "arrow"),
        className: cn(arrowBox, ARROW_SIZE[size], ARROW_GLYPH),
        children: isNext ? /* @__PURE__ */ jsx(NextIcon, { "aria-hidden": "true" }) : /* @__PURE__ */ jsx(PrevIcon, { "aria-hidden": "true" })
      }
    );
  };
  const indicatorStrip = /* @__PURE__ */ jsx(
    "div",
    {
      role: "group",
      "aria-label": t.slides,
      className: cn(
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
        indicator === "line" && (vertical ? overlayIndicator ? STRIP_FRAMED_LINE_H[size] : "h-full" : overlayIndicator ? STRIP_FRAMED_LINE_W[size] : "w-full"),
        overlayIndicator && [STRIP_FRAMED, STRIP_FRAMED_PAD[size]]
      ),
      children: Array.from({ length: snapCount }, (_, snap) => {
        const lead = indexForSnap(registry, snap);
        return /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "data-carousel-control": "",
            "aria-label": grouped ? t.goToPage({ index: snap + 1, total: snapCount }) : t.goToSlide({ index: snap + 1, total }),
            "aria-current": snap === activeSnap ? "true" : void 0,
            onClick: () => {
              reasonRef.current = "indicator";
              api?.scrollTo(snap);
              if (autoplay?.stopOnInteraction) setWanted(false);
            },
            className: cn(
              PIP,
              indicator === "line" ? vertical ? BAR_SIZE_Y[size] : BAR_SIZE[size] : DOT_SIZE[size],
              snap === activeSnap ? PIP_ACTIVE : PIP_IDLE
            )
          },
          items[lead]?.value ?? snap
        );
      })
    }
  );
  const floatingArrows = showArrows && (arrows === "overlay" || arrows === "outside");
  const inlineArrows = showArrows && arrows === "below";
  const footerRow = inlineArrows || showIndicator && !overlayIndicator;
  const pager = footerRow ? /* @__PURE__ */ jsxs("div", { className: cn("flex justify-center gap-4", vertical ? ["flex-col items-center", STRIP_MARGIN_X[size]] : ["items-center", STRIP_MARGIN[size]]), children: [
    inlineArrows && arrowButton(-1),
    showIndicator && !overlayIndicator && indicatorStrip,
    inlineArrows && arrowButton(1)
  ] }) : null;
  const sideBySide = vertical && pager !== null;
  return /* @__PURE__ */ jsxs(
    "section",
    {
      ref: rootRef,
      "aria-roledescription": t.roleDescription,
      "aria-label": props["aria-label"],
      "aria-labelledby": props["aria-labelledby"],
      onKeyDown,
      onPointerEnter: () => setHovered(true),
      onPointerLeave: () => setHovered(false),
      onFocus: () => setFocused(true),
      onBlur: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
      className: cn("relative w-full", className),
      children: [
        /* @__PURE__ */ jsx("div", { "data-carousel-live": "slide", "aria-live": playing ? "off" : "polite", "aria-atomic": "true", className: "sr-only", children: t.slideOf({ index: activeIndex + 1, total }) }),
        /* @__PURE__ */ jsx("div", { "data-carousel-live": "autoplay", "aria-live": "polite", "aria-atomic": "true", className: "sr-only", children: announcedAutoplay === void 0 ? "" : announcedAutoplay ? t.playing : t.paused }),
        /* @__PURE__ */ jsxs("div", { className: cn(sideBySide && "flex items-stretch"), children: [
          /* @__PURE__ */ jsxs(
            "div",
            {
              className: cn("relative", sideBySide && "min-w-0 flex-1", arrows === "outside" && !single && (vertical ? OUTSIDE_PAD_Y[size] : OUTSIDE_PAD[size])),
              children: [
                floatingArrows && /* @__PURE__ */ jsxs(
                  "div",
                  {
                    className: cn(
                      "pointer-events-none absolute inset-0 z-1 flex items-center justify-between [&>*]:pointer-events-auto",
                      vertical && "flex-col",
                      arrows === "overlay" && (vertical ? ARROW_INSET_Y[size] : ARROW_INSET[size])
                    ),
                    children: [
                      arrowButton(-1),
                      arrowButton(1)
                    ]
                  }
                ),
                /* @__PURE__ */ jsxs("div", { className: "relative", children: [
                  autoplay?.control === "button" && /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      "data-carousel-control": "",
                      "aria-label": playing ? t.pause : t.play,
                      onClick: () => {
                        setWanted((w) => {
                          setAnnouncedAutoplay(!w);
                          return !w;
                        });
                      },
                      className: cn(arrowBox, ARROW_SIZE[size], ARROW_GLYPH, "absolute top-3 right-3 z-2"),
                      children: playing ? /* @__PURE__ */ jsx(PauseIcon, { "aria-hidden": "true" }) : /* @__PURE__ */ jsx(PlayIcon, { "aria-hidden": "true" })
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "div",
                    {
                      ref: setViewport,
                      "data-carousel": "viewport",
                      tabIndex: 0,
                      className: cn(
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
                      ),
                      style: aspect === "auto" && autoHeight !== null ? { height: autoHeight } : void 0,
                      children: /* @__PURE__ */ jsx(
                        "div",
                        {
                          "data-carousel": "container",
                          className: cn("flex", vertical ? ["flex-col", GAP_Y[slides.gap]] : ["h-full", GAP_X[slides.gap]], aspect === "auto" && "items-start"),
                          style: { ["--carousel-basis"]: basis },
                          children: items.map((item, index) => {
                            const mounted = keepMounted || item.keepMounted || seenRef.current.has(index);
                            const visible = inView.includes(index);
                            return /* @__PURE__ */ jsx(
                              "div",
                              {
                                "data-carousel": "slide",
                                role: "group",
                                "aria-roledescription": t.slideRoleDescription,
                                "aria-label": item.ariaLabel ?? t.slideOf({ index: index + 1, total }),
                                inert: !visible ? true : void 0,
                                className: cn(
                                  "min-h-0 min-w-0 shrink-0 grow-0 basis-[var(--carousel-basis)]",
                                  vertical ? PAD_Y[slides.gap] : PAD_X[slides.gap],
                                  item.className
                                ),
                                children: /* @__PURE__ */ jsx(
                                  "div",
                                  {
                                    "data-carousel": "slide-box",
                                    className: cn(SLIDE_BOX, effect === "scale" && "scale-[var(--carousel-scale,1)] transition-transform duration-100 ease-linear"),
                                    children: mounted ? typeof item.content === "function" ? item.content() : item.content : null
                                  }
                                )
                              },
                              item.value
                            );
                          })
                        }
                      )
                    }
                  ),
                  showIndicator && overlayIndicator && /* @__PURE__ */ jsx(
                    "div",
                    {
                      className: cn(
                        "pointer-events-none absolute z-1 flex justify-center [&>*]:pointer-events-auto",
                        /* Railed, the strip is centred DOWN the right edge; otherwise it is centred across the
                        bottom, which is where it has always sat. */
                        railed ? "inset-y-0 right-4 flex-col" : "inset-x-0 bottom-4"
                      ),
                      children: indicatorStrip
                    }
                  )
                ] })
              ]
            }
          ),
          sideBySide && pager
        ] }),
        thumbs && items.some((i) => i.thumb !== void 0) && /* @__PURE__ */ jsx(
          CarouselThumbnailStrip,
          {
            items,
            activeIndex,
            perView: thumbs.perView,
            aspect: thumbs.aspect,
            size,
            groupLabel: t.thumbnails,
            slideLabel: (index) => t.goToSlide({ index, total }),
            onSelect: (index) => {
              reasonRef.current = "indicator";
              api?.scrollTo(snapForIndex(registry, index));
              if (autoplay?.stopOnInteraction) setWanted(false);
            }
          }
        ),
        !sideBySide && pager
      ]
    }
  );
}
Carousel.displayName = "Carousel";

export { Carousel };
//# sourceMappingURL=chunk-HTWGTTSF.js.map
//# sourceMappingURL=chunk-HTWGTTSF.js.map