import { describe, expect, it } from "vitest";

import { estimateSnapCount, estimateSnapForIndex, identitySnapRegistry, indexForSnap, snapForIndex, visibleIndexes } from "./engine";

/* The three registries every assertion below is written against are the ENGINE's own output, recorded
 * from `embla-carousel@8.6.0` at `containScroll: "trimSnaps"`. Keeping them here as data is what makes
 * these tests worth having: the pure helpers can be checked without a measured DOM, and if a future
 * Embla changes the shape of `slideRegistry` the geometry tests in `Carousel.test.tsx` are what fail. */
const FOUR_BY_THREE = [[0, 1, 2], [3]]; // 4 items, perView 3, step 3 → 2 pages
const FIVE_BY_THREE = [[0], [1], [2, 3, 4]]; // 5 items, perView 3, step 1 → 3 pages
const SEVEN_BY_THREE = [[0, 1, 2], [3, 4, 5], [6]]; // 7 items, perView 3, step 3 → 3 pages

describe("snapForIndex", () => {
  it("finds the page that owns an item", () => {
    expect([0, 1, 2, 3].map((i) => snapForIndex(FOUR_BY_THREE, i))).toEqual([0, 0, 0, 1]);
    expect([0, 1, 2, 3, 4].map((i) => snapForIndex(FIVE_BY_THREE, i))).toEqual([0, 1, 2, 2, 2]);
    expect([0, 3, 6].map((i) => snapForIndex(SEVEN_BY_THREE, i))).toEqual([0, 1, 2]);
  });

  it("clamps an item no page claims to the nearest end", () => {
    expect(snapForIndex(FOUR_BY_THREE, -1)).toBe(0);
    expect(snapForIndex(FOUR_BY_THREE, 99)).toBe(1);
  });
});

describe("indexForSnap", () => {
  it("gives the item a page leads with — the carousel's `value` on that page", () => {
    expect([0, 1].map((s) => indexForSnap(FOUR_BY_THREE, s))).toEqual([0, 3]);
    expect([0, 1, 2].map((s) => indexForSnap(FIVE_BY_THREE, s))).toEqual([0, 1, 2]);
    expect([0, 1, 2].map((s) => indexForSnap(SEVEN_BY_THREE, s))).toEqual([0, 3, 6]);
  });

  it("round-trips with snapForIndex, which is why `value` can name a page at all", () => {
    for (const registry of [FOUR_BY_THREE, FIVE_BY_THREE, SEVEN_BY_THREE]) {
      for (const [snap] of registry.entries()) expect(snapForIndex(registry, indexForSnap(registry, snap))).toBe(snap);
    }
  });

  it("clamps out of range rather than reading past the table", () => {
    expect(indexForSnap(FOUR_BY_THREE, 9)).toBe(3);
    expect(indexForSnap(FOUR_BY_THREE, -3)).toBe(0);
    expect(indexForSnap([], 0)).toBe(0);
  });
});

describe("visibleIndexes", () => {
  it("is the SHOWN window, not the owned one", () => {
    /* The distinction the old `selectedScrollSnap() + offset` arithmetic collapsed. Page 0 owns only
       item 0 in the five-item rail, yet three slides are on screen; the last page of the seven-item
       one owns only item 6, and the two slides before it are what fill the viewport. */
    expect(visibleIndexes({ registry: FIVE_BY_THREE, snap: 0, perView: 3, total: 5 })).toEqual([0, 1, 2]);
    expect(visibleIndexes({ registry: FIVE_BY_THREE, snap: 2, perView: 3, total: 5 })).toEqual([2, 3, 4]);
    expect(visibleIndexes({ registry: SEVEN_BY_THREE, snap: 2, perView: 3, total: 7 })).toEqual([4, 5, 6]);
    expect(visibleIndexes({ registry: FOUR_BY_THREE, snap: 1, perView: 3, total: 4 })).toEqual([1, 2, 3]);
  });

  it("never runs off either end", () => {
    expect(visibleIndexes({ registry: identitySnapRegistry(2), snap: 1, perView: 3, total: 2 })).toEqual([0, 1]);
    expect(visibleIndexes({ registry: identitySnapRegistry(1), snap: 0, perView: 1, total: 1 })).toEqual([0]);
  });

  it("WRAPS while looping instead of clamping — a looping rail never trims", () => {
    /* The registry is the SAME table (`loop` does not regroup: 4 items, step 3 → `[[0,1,2],[3]]`
       either way), so the only thing that changes is what the last page is understood to SHOW. Page 2
       of a looping four-item rail leads with slide 3 and runs off the end into 0 and 1; clamped, it
       claimed `[1, 2, 3]` — inventing the one slide that is off screen and dropping the one in the
       MIDDLE of the window. Visible only through `effect="scale"`, which has no second source. */
    expect(visibleIndexes({ registry: FOUR_BY_THREE, snap: 1, perView: 3, total: 4, loop: true })).toEqual([3, 0, 1]);
    expect(visibleIndexes({ registry: FOUR_BY_THREE, snap: 0, perView: 3, total: 4, loop: true })).toEqual([0, 1, 2]);
    expect(visibleIndexes({ registry: SEVEN_BY_THREE, snap: 2, perView: 3, total: 7, loop: true })).toEqual([6, 0, 1]);
    /* `loop` defaults false, so every un-looped caller and every assertion above is untouched. */
    expect(visibleIndexes({ registry: FOUR_BY_THREE, snap: 1, perView: 3, total: 4 })).toEqual([1, 2, 3]);
  });

  it("names no slide twice, even where the window is wider than the track", () => {
    /* `% total` would fold a 4-wide window over 3 slides back onto slide 0, i.e. report it as both the
       first and the last card on screen — and the scale pass indexes `showing` by slide, so a repeat
       is a slide pushed onto its own arc twice. Capped instead, which is what the `< total` filter
       already does on the trimmed path. */
    expect(visibleIndexes({ registry: identitySnapRegistry(3), snap: 0, perView: 4, total: 3, loop: true })).toEqual([0, 1, 2]);
    expect(visibleIndexes({ registry: identitySnapRegistry(2), snap: 1, perView: 3, total: 2, loop: true })).toEqual([1, 0]);
    expect(visibleIndexes({ registry: [], snap: 0, perView: 3, total: 0, loop: true })).toEqual([]);
  });
});

describe("estimateSnapCount", () => {
  it("reproduces what the engine measures, for the renders before it has", () => {
    expect(estimateSnapCount({ total: 4, perView: 3, step: 3, loop: false })).toBe(FOUR_BY_THREE.length);
    expect(estimateSnapCount({ total: 5, perView: 3, step: 1, loop: false })).toBe(FIVE_BY_THREE.length);
    expect(estimateSnapCount({ total: 7, perView: 3, step: 3, loop: false })).toBe(SEVEN_BY_THREE.length);
    expect(estimateSnapCount({ total: 3, perView: 3, step: 3, loop: false })).toBe(1);
    expect(estimateSnapCount({ total: 8, perView: 1, step: 1, loop: false })).toBe(8);
  });

  it("stops trimming under `loop`, where there is no end to scroll past", () => {
    expect(estimateSnapCount({ total: 4, perView: 3, step: 3, loop: true })).toBe(2);
    expect(estimateSnapCount({ total: 5, perView: 3, step: 1, loop: true })).toBe(5);
  });

  it("is 0 for no items and never negative", () => {
    expect(estimateSnapCount({ total: 0, perView: 3, step: 3, loop: false })).toBe(0);
    expect(estimateSnapCount({ total: 2, perView: 9, step: 1, loop: false })).toBe(1);
  });
});

describe("estimateSnapForIndex", () => {
  it("agrees with the registry wherever the engine has one", () => {
    const cases = [
      { registry: FOUR_BY_THREE, step: 3, total: 4 },
      { registry: FIVE_BY_THREE, step: 1, total: 5 },
      { registry: SEVEN_BY_THREE, step: 3, total: 7 },
    ];
    for (const { registry, step, total } of cases) {
      for (let index = 0; index < total; index++) {
        expect(estimateSnapForIndex({ index, step, snapCount: registry.length })).toBe(snapForIndex(registry, index));
      }
    }
  });

  it("clamps instead of pointing past the last page", () => {
    expect(estimateSnapForIndex({ index: 99, step: 1, snapCount: 3 })).toBe(2);
    expect(estimateSnapForIndex({ index: -4, step: 1, snapCount: 3 })).toBe(0);
    expect(estimateSnapForIndex({ index: 2, step: 0, snapCount: 9 })).toBe(2);
  });
});

describe("identitySnapRegistry", () => {
  it("is one page per item — what an unmeasured engine effectively has", () => {
    expect(identitySnapRegistry(3)).toEqual([[0], [1], [2]]);
    expect(identitySnapRegistry(0)).toEqual([]);
    expect(identitySnapRegistry(-2)).toEqual([]);
  });
});
