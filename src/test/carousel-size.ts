/**
 * The jsdom sizing stub for the Carousel suite — **and the reason it is scoped, not global**, which
 * is the same reason `chart-size.ts` gives.
 *
 * Embla measures the viewport, the container and every slide with **`offsetWidth` / `offsetHeight` /
 * `offsetLeft` / `offsetTop`** (`NodeRects.measure`), not with `getBoundingClientRect()` — which is
 * worth writing down, because the first version of this stub patched the rect method and produced a
 * carousel that looked measured and was not. jsdom reports 0 for all four, so without this the engine
 * initialises into a degenerate state: one snap point, `canScrollNext()` false, `slidesInView()`
 * empty. Every assertion about arrows, bounds, in-view tracking and lazy mounting would then pass or
 * fail for a reason that has nothing to do with the component — the worst kind of green.
 *
 * The stub keys off the `data-carousel` attributes the component already emits (they are there for
 * the Playwright specs too, not invented for this file), so a blanket override is avoided: every
 * other element in the tree keeps jsdom's honest 0×0, which is what stops it perturbing anything a
 * carousel happens to contain.
 *
 * What it does NOT give you is layout: no reflow, no scrolling, no transitions. Geometry claims —
 * that a drag advances a slide, that the page still scrolls vertically during a horizontal drag —
 * belong in `tests/visual/carousel-*.spec.ts`, where a real browser can answer them.
 */
/* eslint-disable unicorn/no-this-outside-of-class --
 * This file's whole job is replacing a PROTOTYPE method; the element is reachable only as the
 * receiver. Same waiver, same reason, as `chart-size.ts`. */

const SLIDE_WIDTH = 600;
const SLIDE_HEIGHT = 400;

/** The four properties `NodeRects.measure` reads, and the only four this stub owns. */
const OFFSETS = ["offsetWidth", "offsetHeight", "offsetLeft", "offsetTop"] as const;

/**
 * …plus `getBoundingClientRect`, for the ONE reader that cannot use the four above.
 *
 * The note at the top of this file still holds: Embla measures with `offset*`, and patching the rect
 * INSTEAD produced a carousel that looked measured and was not. This is patched AS WELL, and only for
 * the same `data-carousel` nodes, because `effect="fade"`'s page layout needs FRACTIONAL sizes —
 * a slide's basis is `100% / perView`, so its box is 226.66px and `offsetWidth` rounds it to 227.
 * Accumulating those integers landed a page's third card 1px off its natural pitch: a visible seam
 * between two cards, and noise in every baseline that holds a rail. Nothing Embla reads changes.
 */
const RECT = "getBoundingClientRect" as const;

type Offsets = { width: number; height: number; left: number; top: number };

function offsetsFor(el: HTMLElement, perView: number): Offsets | null {
  switch (el.dataset.carousel) {
    case "viewport": {
      return { width: SLIDE_WIDTH * perView, height: SLIDE_HEIGHT, left: 0, top: 0 };
    }
    case "container": {
      /* The VIEWPORT's width, not the track's — and this is the trap the whole stub exists around.
       * Embla derives `viewSize` from the CONTAINER rect (`Engine`: `axis.measureSize(containerRect)`),
       * not from the root, because in real layout the container is a block-level flex row that fills
       * the viewport while its slides overflow it. Reporting the summed track width here makes
       * `viewSize === contentSize`, which yields exactly ONE snap point — a carousel that measures
       * fine, renders fine, and can never scroll. */
      return { width: SLIDE_WIDTH * perView, height: SLIDE_HEIGHT, left: 0, top: 0 };
    }
    case "slide": {
      const index = Math.max(0, [...(el.parentElement?.children ?? [])].indexOf(el));
      return { width: SLIDE_WIDTH, height: SLIDE_HEIGHT, left: SLIDE_WIDTH * index, top: 0 };
    }
    default: {
      return null;
    }
  }
}

/**
 * Give the carousel's own boxes a real size for the duration of a test. Returns the restore
 * function — call it in `afterEach`, beside the `cleanup()` that tears the engine down.
 *
 * @param perView how many slides the viewport shows at once, so a rail can be measured too. Pass it:
 *   the default of 1 makes a page and a slide the same thing, and every claim about pages, snap
 *   counts and the in-view window is then true for a reason that has nothing to do with the code.
 */
export function stubCarouselSize(perView = 1): () => void {
  const originals = new Map<string, PropertyDescriptor>();

  /* `IntersectionObserver` belongs HERE and not in `src/test/setup.ts`, and the reason is a test that
   * already existed: `KanbanBoard.test.tsx` asserts `globalThis.IntersectionObserver` is undefined,
   * because its loader sentinel is a real button precisely so that paging degrades to the affordance
   * a keyboard reader was always going to use. A global stub silently deleted that proof. The engine
   * THROWS without the constructor rather than degrading, so the carousel genuinely needs one — but
   * only for its own files, and only for as long as its own test runs.
   *
   * The stub observes nothing: `slidesInView()` stays empty, which is what the component's derived
   * in-view window (`visibleIndexes` over the engine's snap registry) exists to cover — in a real
   * browser that window is also what the first frame paints from, before the observer's first
   * callback. */
  const hadObserver = "IntersectionObserver" in globalThis;
  if (!hadObserver) {
    globalThis.IntersectionObserver = class {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds: readonly number[] = [];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
  }

  for (const name of OFFSETS) {
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
    if (original) originals.set(name, original);
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        const offsets = offsetsFor(this, perView);
        if (!offsets) return original?.get?.call(this) ?? 0;
        if (name === "offsetWidth") return offsets.width;
        if (name === "offsetHeight") return offsets.height;
        if (name === "offsetLeft") return offsets.left;
        return offsets.top;
      },
    });
  }

  const originalRect = Object.getOwnPropertyDescriptor(HTMLElement.prototype, RECT);
  Object.defineProperty(HTMLElement.prototype, RECT, {
    configurable: true,
    writable: true,
    value(this: HTMLElement) {
      const offsets = offsetsFor(this, perView);
      if (!offsets) return (originalRect?.value as () => DOMRect).call(this);
      const { width, height, left: x, top: y } = offsets;
      return { x, y, width, height, top: y, left: x, right: x + width, bottom: y + height, toJSON: () => ({}) } as DOMRect;
    },
  });

  return () => {
    if (!hadObserver) Reflect.deleteProperty(globalThis, "IntersectionObserver");
    if (originalRect) Object.defineProperty(HTMLElement.prototype, RECT, originalRect);
    for (const name of OFFSETS) {
      const original = originals.get(name);
      if (original) Object.defineProperty(HTMLElement.prototype, name, original);
      else Reflect.deleteProperty(HTMLElement.prototype, name);
    }
  };
}
