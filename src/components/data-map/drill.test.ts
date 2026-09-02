/**
 * The drill-down invariants — the Phase 1 spike's seven assertions, now against `src/`.
 *
 * The reducer is pure and the cache has no React in it, so all of this is provable with no engine
 * present. Three of these are the whole argument for the component existing: a hand-rolled dashboard
 * version fails the same three.
 */
import { describe, expect, it } from "vitest";

import { LevelCache, backTarget, cacheKey, drillPath, drillReducer, initialDrillState, settledFrame, tipFrame } from "./drill";

import type { DrillAction, DrillState, LevelData } from "./drill";

const collection = (...ids: string[]): LevelData => ({
  type: "FeatureCollection",
  features: ids.map((code) => ({ properties: { code } })),
});

const PROVINCES = collection("P1", "P2", "P3");
const DISTRICTS_P1 = collection("D11", "D12", "D13");
const DISTRICTS_P2 = collection("D21", "D22");
const SUBDISTRICTS_D11 = collection("S111", "S112");

function run(state: DrillState, ...actions: DrillAction[]): DrillState {
  let next = state;
  for (const action of actions) next = drillReducer(next, action);
  return next;
}

const root = () => initialDrillState("province");

/** A settled root, as every scenario starts. */
const atRoot = () => run(root(), { type: "resolved", generation: 0, data: PROVINCES });

describe("1 · drilling down", () => {
  it("stacks three frames with the right trail", () => {
    const state = run(
      atRoot(),
      { type: "drill", level: "district", parentId: "P1", parentLabel: "North", parentBounds: [0, 10, 10, 20] },
      { type: "resolved", generation: 1, data: DISTRICTS_P1 },
      { type: "drill", level: "subdistrict", parentId: "D11", parentLabel: "North A" },
      { type: "resolved", generation: 2, data: SUBDISTRICTS_D11 }
    );

    expect(state.stack).toHaveLength(3);
    expect(tipFrame(state).level).toBe("subdistrict");
    expect(state.stack.map((f) => f.parentLabel ?? f.level)).toEqual(["province", "North", "North A"]);
    expect(drillPath(state)).toEqual(["P1", "D11"]);
    expect(state.data).toBe(SUBDISTRICTS_D11);
    expect(state.status).toBe("idle");
  });

  it("captures the parent's label and bounds AT DRILL TIME", () => {
    // Once we are a level down, the parent's collection may be evicted, so nothing can answer these
    // retroactively. Record the fact when you have it.
    const state = run(atRoot(), {
      type: "drill",
      level: "district",
      parentId: "P1",
      parentLabel: "North",
      parentBounds: [0, 10, 10, 20],
    });
    expect(state.stack[1]).toMatchObject({ parentLabel: "North", parentBounds: [0, 10, 10, 20] });
  });
});

describe("2 · going back", () => {
  it("never enters a loading state on a cache hit", () => {
    // Not "a fast loading state" — none. A spinner that strobes on every back-navigation conveys
    // nothing, and a flash that conveys nothing is worse than no flash.
    const deep = run(
      atRoot(),
      { type: "drill", level: "district", parentId: "P1", parentLabel: "North" },
      { type: "resolved", generation: 1, data: DISTRICTS_P1 }
    );
    const back = drillReducer(deep, { type: "back", cached: PROVINCES });
    expect(back.status).toBe("idle");
    expect(back.data).toBe(PROVINCES);
    expect(back.stack).toHaveLength(1);
    expect(back.settledDepth).toBe(0);
  });

  it("enters loading only on a cache MISS", () => {
    const deep = run(
      atRoot(),
      { type: "drill", level: "district", parentId: "P1", parentLabel: "North" },
      { type: "resolved", generation: 1, data: DISTRICTS_P1 }
    );
    expect(drillReducer(deep, { type: "back" }).status).toBe("loading");
  });

  it("is a no-op at the root", () => {
    const state = atRoot();
    expect(drillReducer(state, { type: "back" })).toBe(state);
  });
});

describe("3 · cancellation — the invariant that matters most", () => {
  it("applies the SECOND drill's data when the FIRST resolves last", () => {
    // Click P1, then P2 before P1 lands. P1's response arrives afterwards and must be discarded, or
    // the map shows P2 in the breadcrumb and P1's districts on the canvas — joined against P2's rows,
    // so the colours belong to neither.
    let state = atRoot();
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });
    const staleGeneration = state.generation;
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P2", parentLabel: "Central" });

    state = drillReducer(state, { type: "resolved", generation: state.generation, data: DISTRICTS_P2 });
    state = drillReducer(state, { type: "resolved", generation: staleGeneration, data: DISTRICTS_P1 });

    expect(state.data).toBe(DISTRICTS_P2);
    expect(tipFrame(state).parentId).toBe("P2");
    expect(state.stack).toHaveLength(2); // no phantom frame from the discarded drill
  });

  it("returns the SAME state object for a stale result, so React bails out", () => {
    const state = run(atRoot(), { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });
    const after = drillReducer(state, { type: "resolved", generation: 0, data: DISTRICTS_P1 });
    expect(after).toBe(state);
  });

  it("discards a stale FAILURE too", () => {
    // Otherwise "failed to load Nakhon Sawan" renders while the user is looking at Chiang Mai.
    let state = atRoot();
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });
    const staleGeneration = state.generation;
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P2", parentLabel: "Central" });
    state = drillReducer(state, { type: "resolved", generation: state.generation, data: DISTRICTS_P2 });
    state = drillReducer(state, { type: "failed", generation: staleGeneration, error: new Error("network") });

    expect(state.status).toBe("idle");
    expect(state.error).toBeUndefined();
    expect(state.data).toBe(DISTRICTS_P2);
  });

  it("surfaces a CURRENT failure", () => {
    let state = atRoot();
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });
    state = drillReducer(state, { type: "failed", generation: state.generation, error: new Error("network") });
    expect(state.status).toBe("error");
    expect(state.error).toBeInstanceOf(Error);
  });

  it("bumps the generation on `back`, so a pending forward request cannot land after it", () => {
    let state = atRoot();
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });
    const pending = state.generation;
    state = drillReducer(state, { type: "back", cached: PROVINCES });
    state = drillReducer(state, { type: "resolved", generation: pending, data: DISTRICTS_P1 });
    expect(state.data).toBe(PROVINCES);
    expect(state.stack).toHaveLength(1);
  });
});

describe("7 · the speculative tip — the defect the spike FOUND", () => {
  it("treats a drill issued mid-flight as a SIBLING, not a child", () => {
    // Without `settledDepth` this drilled two levels down, because the child level was derived from
    // the frame the first click had already pushed.
    let state = atRoot();
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });

    expect(state.settledDepth).toBe(0);
    expect(settledFrame(state).level).toBe("province"); // the canvas
    expect(tipFrame(state).level).toBe("district"); // the breadcrumb

    // The caller derives the child level from `settledFrame`, so the level is "district" again.
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P2", parentLabel: "Central" });
    expect(state.stack).toHaveLength(2); // REPLACED, not nested
    expect(tipFrame(state).parentId).toBe("P2");

    state = drillReducer(state, { type: "resolved", generation: state.generation, data: DISTRICTS_P2 });
    expect(state.settledDepth).toBe(1);
  });

  it("lands `back` on the settled frame while a drill is speculative", () => {
    let state = atRoot();
    state = drillReducer(state, { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });
    expect(backTarget(state)).toBe(0);
    state = drillReducer(state, { type: "back", cached: PROVINCES });
    expect(state.stack).toHaveLength(1);
    expect(tipFrame(state).level).toBe("province");
  });

  it("keeps the previously painted data while a new level loads", () => {
    // Otherwise the canvas goes blank for the duration of the fetch, which reads as a broken map
    // rather than a loading one.
    const state = run(atRoot(), { type: "drill", level: "district", parentId: "P1", parentLabel: "North" });
    expect(state.status).toBe("loading");
    expect(state.data).toBe(PROVINCES);
  });
});

describe("the cache", () => {
  it("keys on level AND parent", () => {
    // Keying on level alone is a real bug: two provinces' district sets are both "district".
    expect(cacheKey("district", "P1")).not.toBe(cacheKey("district", "P2"));
    expect(cacheKey("province")).toBe("province:*");
  });

  it("evicts least-recently-USED, not least-recently-added", () => {
    const cache = new LevelCache(2);
    cache.set(cacheKey("a"), PROVINCES);
    cache.set(cacheKey("b"), DISTRICTS_P1);
    cache.get(cacheKey("a")); // touch a
    cache.set(cacheKey("c"), DISTRICTS_P2); // evicts b, not a

    expect(cache.get(cacheKey("a"))).toBe(PROVINCES);
    expect(cache.get(cacheKey("b"))).toBeUndefined();
    expect(cache.get(cacheKey("c"))).toBe(DISTRICTS_P2);
  });

  it("stays bounded", () => {
    const cache = new LevelCache(3);
    for (let i = 0; i < 30; i++) cache.set(cacheKey(`level${i}`), PROVINCES);
    expect(cache.size).toBe(3);
  });

  it("overwrites without growing", () => {
    const cache = new LevelCache(2);
    cache.set(cacheKey("a"), PROVINCES);
    cache.set(cacheKey("a"), DISTRICTS_P1);
    expect(cache.size).toBe(1);
    expect(cache.get(cacheKey("a"))).toBe(DISTRICTS_P1);
  });
});
