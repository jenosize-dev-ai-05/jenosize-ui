import { describe, expect, it } from "vitest";

import { clusterPoints } from "./cluster";

const point = (id: string, x: number, y: number) => ({ id, x, y });

/** Sorted as a STATEMENT on a fresh copy — `toSorted` is ES2023 and outside this tsconfig's lib. */
function sortedIds(values: readonly string[]): string[] {
  const copy = [...values];
  copy.sort((a, b) => a.localeCompare(b));
  return copy;
}

describe("grid clustering", () => {
  it("merges points inside one cell and keeps distant ones apart", () => {
    const clusters = clusterPoints([point("a", 10, 10), point("b", 20, 20), point("z", 500, 500)], 6, { radius: 48 });
    expect(clusters).toHaveLength(2);
    const merged = clusters.find((c) => c.members.length > 1);
    expect(sortedIds(merged?.members.map((m) => m.id) ?? [])).toEqual(["a", "b"]);
  });

  it("gives a lone point its OWN id, not a `1` bubble", () => {
    // A cell holding one point must render as that point, or a single pin's popup identity changes
    // on every pan.
    const [only] = clusterPoints([point("a", 10, 10)], 6);
    expect(only?.id).toBe("a");
    expect(only?.members).toHaveLength(1);
  });

  it("stops clustering past maxZoom", () => {
    // The reader zoomed in to see individuals; merging them there is the map refusing the request.
    const points = [point("a", 10, 10), point("b", 12, 12)];
    expect(clusterPoints(points, 20, { maxZoom: 14 })).toHaveLength(2);
    expect(clusterPoints(points, 10, { maxZoom: 14 })).toHaveLength(1);
  });

  it("is ORDER-INDEPENDENT — the same points cluster the same way however they arrive", () => {
    // The reason for a grid rather than agglomeration: agglomerative output depends on array order,
    // so a re-render with re-sorted rows visibly reshuffles the map.
    const points = [point("a", 10, 10), point("b", 20, 20), point("c", 30, 30)];
    const backwards = [...points];
    backwards.reverse();
    const forward = clusterPoints(points, 6);
    const reversed = clusterPoints(backwards, 6);
    expect(sortedIds(forward.map((c) => c.id))).toEqual(sortedIds(reversed.map((c) => c.id)));
  });

  it("gives a cluster a STABLE id across a re-cluster", () => {
    // Derived from the members, not from an index or a cell key — either would change on every pan
    // and React would remount every bubble.
    const first = clusterPoints([point("a", 10, 10), point("b", 20, 20)], 6);
    const second = clusterPoints([point("b", 22, 22), point("a", 12, 12)], 6);
    expect(first[0]?.id).toBe(second[0]?.id);
  });

  it("places a cluster at the mean of its members", () => {
    const [merged] = clusterPoints([point("a", 10, 10), point("b", 30, 30)], 6);
    expect(merged?.x).toBe(20);
    expect(merged?.y).toBe(20);
  });

  it("returns every point individually when the radius is 0", () => {
    expect(clusterPoints([point("a", 1, 1), point("b", 2, 2)], 6, { radius: 0 })).toHaveLength(2);
  });

  it("handles an empty input", () => {
    expect(clusterPoints([], 6)).toEqual([]);
  });
});

/**
 * The de-overlap pass — the half the grid cannot do.
 *
 * The grid promises that two points in one cell merge. It promises nothing about the MARKS: a cluster
 * draws at its members' centroid, and two adjacent cells can put their centroids a few pixels apart
 * while carrying bubbles up to 56 px across. On the showcase's kitchen sink several counts were
 * entirely hidden behind a neighbour — a bubble encoding nothing.
 */
/** One point, positioned. Hoisted out of the `describe` because the lint rule is right that a helper
 *  used by four tests is not a closure over any of them. */
const at = (id: string, x: number, y: number) => ({ id, x, y });

describe("de-overlap", () => {
  it("merges two clusters whose bubbles would sit on top of each other", () => {
    /* Two cells, each with two points, whose CENTROIDS land 8 px apart — legal for the grid (they are
     * in different cells) and unreadable on screen. */
    const points = [at("a", 47, 50), at("b", 47.5, 50), at("c", 55, 50), at("d", 55.5, 50)];
    const out = clusterPoints(points, 6, { radius: 48 });
    expect(out).toHaveLength(1);
    expect(out[0]?.members).toHaveLength(4);
  });

  it("leaves clusters further apart than the radius alone", () => {
    const points = [at("a", 10, 10), at("b", 11, 10), at("c", 300, 300), at("d", 301, 300)];
    const out = clusterPoints(points, 6, { radius: 48 });
    expect(out).toHaveLength(2);
    expect(out.map((c) => c.members.length)).toEqual([2, 2]);
  });

  it("is DETERMINISTIC under a re-ordered input — the pixel gate screenshots this", () => {
    const points = [at("a", 47, 50), at("b", 47.5, 50), at("c", 55, 51), at("d", 55.5, 51), at("e", 400, 400)];
    const forward = clusterPoints(points, 6, { radius: 48 });
    const backward = clusterPoints(
      Array.from(points, (_, i) => points[points.length - 1 - i]!),
      6,
      { radius: 48 }
    );
    expect(backward.map((c) => c.id)).toEqual(forward.map((c) => c.id));
    expect(backward.map((c) => [c.x, c.y])).toEqual(forward.map((c) => [c.x, c.y]));
  });

  it("TERMINATES when merging keeps creating new overlaps — a merge moves a centroid", () => {
    // A dense chain: every merge shifts a centre toward the next neighbour. Unbounded, this is how the
    // pass fails to return; `DEOVERLAP_PASSES` is the budget that stops it.
    const points = Array.from({ length: 40 }, (_, i) => at(`p${i}`, i * 6, 100));
    const out = clusterPoints(points, 6, { radius: 48 });
    expect(out.length).toBeGreaterThan(0);
    expect(out.reduce((n, c) => n + c.members.length, 0)).toBe(40);
  });
});
